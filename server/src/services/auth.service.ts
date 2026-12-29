import bcrypt from "bcryptjs";
import { HttpError } from "../domain/errors.ts";
import { isUniqueViolation } from "../repositories/db.ts";
import { partnerRepository } from "../repositories/partner.repository.ts";
import { userRepository } from "../repositories/user.repository.ts";
import type { RegisterInput } from "../validation/schemas.ts";
import { notificationService } from "./notification.service.ts";
import { tokenService } from "./token.service.ts";

const HASH_ROUNDS = 10;
// Krahasohet edhe kur emaili nuk ekziston, që koha e përgjigjes të mos e zbulojë.
const DUMMY_HASH = bcrypt.hashSync("nuk-perdoret", HASH_ROUNDS);

export const hashPassword = (password: string) => bcrypt.hash(password, HASH_ROUNDS);

export const authService = {
  async login(email: string, password: string) {
    const user = await userRepository.findCredentials(email);
    const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !valid) throw new HttpError(401, "Emaili ose fjalëkalimi nuk është i saktë.");
    return tokenService.start(user.id);
  },
  async currentUser(accessToken: string) {
    // Lexohet nga databaza në çdo kërkesë, që ndryshimi i rolit të vlejë menjëherë.
    const user = await userRepository.findById(tokenService.verifyAccess(accessToken));
    if (!user) throw new HttpError(401, "Duhet të kyçesh.");
    return user;
  },
  async register(d: RegisterInput) {
    const partner = d.code ? await partnerRepository.findByCode(d.code) : null;
    if (d.code && !partner) throw new HttpError(400, "Kodi i referimit nuk ekziston.");
    const passwordHash = await hashPassword(d.password);
    try {
      const user = await userRepository.createClient({ name: d.name, email: d.email, passwordHash }, {
        name: d.businessName, nui: d.nui, sector: d.sector, municipality: d.municipality, size: d.size, interests: d.interests,
        source: partner ? "PARTNER" : "WEB",
        ...(partner && { referredBy: { connect: { id: partner.id } } }),
        contacts: { create: { name: d.name, phone: d.phone, email: d.email } },
        activities: { create: { type: "SYSTEM", summary: partner ? `Klienti u regjistrua me kodin e partnerit ${partner.name}` : "Klienti u regjistrua në portal" } },
      });
      if (user.businessId) await notificationService.toStaff(user.businessId, "Klient i ri", `${d.businessName} u regjistrua${partner ? ` përmes ${partner.name}` : " në portal"}.`);
      return await tokenService.start(user.id);
    } catch (e) {
      // Biznesi ekzistues nuk merret dot përmes regjistrimit: stafi duhet ta verifikojë.
      if (isUniqueViolation(e)) throw new HttpError(409, "Biznesi ose emaili është i regjistruar tashmë. Kontakto ekipin tonë për qasje.");
      throw e;
    }
  },
};
