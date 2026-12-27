import { randomInt } from "node:crypto";
import type { Stage } from "@prisma/client";
import { HttpError } from "../domain/errors.ts";
import type { SessionUser } from "../domain/roles.ts";
import { businessRepository } from "../repositories/business.repository.ts";
import { partnerRepository } from "../repositories/partner.repository.ts";
import { userRepository } from "../repositories/user.repository.ts";
import type { PartnerInput, ReferralInput } from "../validation/schemas.ts";
import { hashPassword } from "./auth.service.ts";
import { notificationService } from "./notification.service.ts";

function ownPartner(user: SessionUser) {
  if (!user.partnerId) throw new HttpError(403, "Llogaria nuk është e lidhur me një partner.");
  return user.partnerId;
}
/** Statusi i kufizuar: partneri nuk e sheh fazën e brendshme të shitjes. */
const limitedStatus = (stage: Stage) =>
  stage === "CONTRACTED" ? "CLIENT" : stage === "LOST" ? "CLOSED" : stage === "NEW" ? "REGISTERED" : "IN_PROGRESS";

/** P.sh. "Kontabiliteti Demo" → KONTAB4821. */
function newCode(name: string) {
  const letters = name.normalize("NFD").replace(/[^a-z]/gi, "").toUpperCase().slice(0, 6) || "PARTNER";
  return `${letters}${randomInt(1000, 10_000)}`;
}

export const partnerService = {
  async list() {
    return (await partnerRepository.list()).map(({ referrals, users, ...p }) => ({
      ...p, contact: users[0] ?? null, referrals: referrals.length, clients: referrals.filter((r) => r.stage === "CONTRACTED").length,
    }));
  },
  async create({ contactName, email, password, ...data }: PartnerInput) {
    if (await userRepository.findCredentials(email)) throw new HttpError(409, "Ky email përdoret nga një llogari tjetër.");
    let code = newCode(data.name);
    while (await partnerRepository.findByCode(code)) code = newCode(data.name);
    return partnerRepository.create({ ...data, code }, { name: contactName, email, passwordHash: await hashPassword(password) });
  },

  async overview(user: SessionUser) {
    const partner = await partnerRepository.findWithReferrals(ownPartner(user));
    return {
      name: partner.name, category: partner.category, code: partner.code,
      referrals: partner.referrals.map((r) => ({
        id: r.id, name: r.name, createdAt: r.createdAt, status: limitedStatus(r.stage), authorized: r.shareWithPartner,
        // Referimi nuk krijon vetvetiu të drejtë mbi të dhënat: detajet dalin vetëm me autorizimin e klientit.
        details: r.shareWithPartner
          ? { sector: r.sector, municipality: r.municipality, applications: r.applications.map((a) => ({ title: a.grant.title, status: a.status })) }
          : null,
      })),
    };
  },
  async refer(user: SessionUser, { contactName, phone, ...business }: ReferralInput) {
    const referredById = ownPartner(user);
    if (await businessRepository.existsByNui(business.nui)) throw new HttpError(409, "Ky biznes nuk mund të referohet. Kontakto ekipin tonë.");
    const created = await businessRepository.create({ ...business, source: "PARTNER", referredById },
      { type: "SYSTEM", summary: "U referua nga partneri", userId: user.id }, { name: contactName, phone });
    await notificationService.toStaff(created.id, "Referim i ri", `${created.name} u referua nga një partner.`);
  },
};
