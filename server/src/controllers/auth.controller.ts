import type { CookieOptions, Request, Response } from "express";
import { config } from "../config.ts";
import { INTERESTS, MUNICIPALITIES, PARTNER_CATEGORIES, SECTORS, SERVICES } from "../domain/options.ts";
import { authService } from "../services/auth.service.ts";
import { tokenService, type Tokens } from "../services/token.service.ts";
import { loginSchema, registerSchema } from "../validation/schemas.ts";

export const ACCESS_COOKIE = "crm_access";
const REFRESH_COOKIE = "crm_refresh";
// Tokenët rrinë në cookie httpOnly: JavaScript-i i faqes nuk i lexon dot.
const base: CookieOptions = { httpOnly: true, sameSite: "lax", secure: config.NODE_ENV === "production" };
const access: CookieOptions = { ...base, path: "/api" };
const refresh: CookieOptions = { ...base, path: "/api/auth" };

function setTokens(res: Response, tokens: Tokens) {
  res.cookie(ACCESS_COOKIE, tokens.access, { ...access, maxAge: config.ACCESS_TOKEN_MINUTES * 60_000 });
  res.cookie(REFRESH_COOKIE, tokens.refresh, { ...refresh, maxAge: config.REFRESH_TOKEN_DAYS * 86_400_000 });
}

export const authController = {
  options(_req: Request, res: Response) {
    res.json({ sectors: SECTORS, municipalities: MUNICIPALITIES, services: SERVICES, interests: INTERESTS, partnerCategories: PARTNER_CATEGORIES });
  },
  me(req: Request, res: Response) { res.json(req.user); },
  async login(req: Request, res: Response) {
    const { email, password } = loginSchema.parse(req.body);
    setTokens(res, await authService.login(email, password));
    res.json({ ok: true });
  },
  async register(req: Request, res: Response) {
    setTokens(res, await authService.register(registerSchema.parse(req.body)));
    res.status(201).json({ ok: true });
  },
  async refresh(req: Request, res: Response) {
    setTokens(res, await tokenService.rotate(req.cookies[REFRESH_COOKIE] ?? ""));
    res.json({ ok: true });
  },
  async logout(req: Request, res: Response) {
    await tokenService.revoke(req.cookies[REFRESH_COOKIE] ?? "");
    res.clearCookie(ACCESS_COOKIE, access).clearCookie(REFRESH_COOKIE, refresh).json({ ok: true });
  },
};
