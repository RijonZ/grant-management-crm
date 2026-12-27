import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import { config } from "../config.ts";
import { HttpError } from "../domain/errors.ts";
import { tokenRepository } from "../repositories/token.repository.ts";

export type Tokens = { access: string; refresh: string };
const EXPIRED = "Sesioni ka skaduar. Kyçu përsëri.";
/** Dy skeda mund ta rinovojnë sesionin në të njëjtin çast; brenda këtij afati nuk quhet keqpërdorim. */
const GRACE_MS = 10_000;

async function issue(userId: number, familyId: string): Promise<Tokens> {
  const id = randomUUID();
  await tokenRepository.create({ id, familyId, userId, expiresAt: new Date(Date.now() + config.REFRESH_TOKEN_DAYS * 86_400_000) });
  const subject = String(userId);
  return {
    access: jwt.sign({}, config.JWT_ACCESS_SECRET, { subject, algorithm: "HS256", expiresIn: config.ACCESS_TOKEN_MINUTES * 60 }),
    refresh: jwt.sign({}, config.JWT_REFRESH_SECRET, { subject, jwtid: id, algorithm: "HS256", expiresIn: config.REFRESH_TOKEN_DAYS * 86_400 }),
  };
}

async function findRefresh(token: string) {
  try {
    const { jti } = jwt.verify(token, config.JWT_REFRESH_SECRET, { algorithms: ["HS256"] }) as jwt.JwtPayload;
    return jti ? await tokenRepository.findById(jti) : null;
  } catch (e) {
    if (e instanceof jwt.JsonWebTokenError) return null;
    throw e;
  }
}

export const tokenService = {
  async start(userId: number) {
    await tokenRepository.deleteExpired(userId);
    return issue(userId, randomUUID());
  },
  verifyAccess(token: string) {
    try {
      return Number(jwt.verify(token, config.JWT_ACCESS_SECRET, { algorithms: ["HS256"] }).sub);
    } catch {
      throw new HttpError(401, "Duhet të kyçesh.");
    }
  },
  /** Çdo refresh token përdoret një herë. Ripërdorimi i vonuar tregon vjedhje, ndaj mbyllet gjithë sesioni. */
  async rotate(token: string) {
    const stored = await findRefresh(token);
    if (!stored || stored.expiresAt < new Date()) throw new HttpError(401, EXPIRED);
    if (!(await tokenRepository.markRotated(stored.id))) {
      const latest = await tokenRepository.findById(stored.id);
      if (!latest?.rotatedAt) throw new HttpError(401, EXPIRED);
      if (Date.now() - latest.rotatedAt.getTime() > GRACE_MS) {
        await tokenRepository.deleteFamily(stored.familyId);
        throw new HttpError(401, EXPIRED);
      }
    }
    return issue(stored.userId, stored.familyId);
  },
  async revoke(token: string) {
    const stored = await findRefresh(token);
    if (stored) await tokenRepository.deleteFamily(stored.familyId);
  },
};
