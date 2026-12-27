import { describeChanges } from "../domain/changes.ts";
import { HttpError } from "../domain/errors.ts";
import { byBestMatch, matchGrant } from "../domain/matching.ts";
import type { SessionUser } from "../domain/roles.ts";
import { businessRepository } from "../repositories/business.repository.ts";
import { applicationRepository, grantRepository } from "../repositories/grant.repository.ts";
import { requestRepository } from "../repositories/request.repository.ts";
import type { ClientProfileInput, ServiceRequestInput } from "../validation/schemas.ts";
import { notificationService } from "./notification.service.ts";

/** ID-ja e biznesit merret gjithmonë nga sesioni, kurrë nga kërkesa. */
function ownBusiness(user: SessionUser) {
  if (!user.businessId) throw new HttpError(403, "Llogaria nuk është e lidhur me një biznes.");
  return user.businessId;
}

export const clientService = {
  async overview(user: SessionUser) {
    const id = ownBusiness(user);
    const [business, open, applications, requests] = await Promise.all([
      businessRepository.findClientView(id), grantRepository.listOpen(), applicationRepository.listForBusiness(id), requestRepository.listForBusiness(id),
    ]);
    const grants = open.map((g) => ({ ...g, match: matchGrant(business, g) })).filter((g) => g.match.eligible).sort(byBestMatch);
    return { business, grants, applications, requests };
  },
  async updateProfile(user: SessionUser, data: ClientProfileInput) {
    const id = ownBusiness(user);
    const summary = describeChanges(await businessRepository.findClientView(id), data);
    return businessRepository.updateClientView(id, data, summary ? { type: "SYSTEM", userId: user.id, summary: `Nga klienti: ${summary}` } : undefined);
  },
  async expressInterest(user: SessionUser, grantId: number) {
    const id = ownBusiness(user);
    const [business, grant] = await Promise.all([businessRepository.findClientView(id), grantRepository.findById(grantId)]);
    if (!grant || grant.deadline < new Date() || !matchGrant(business, grant).eligible) throw new HttpError(400, "Kjo thirrje nuk është e hapur për biznesin tënd.");
    if (await applicationRepository.exists(id, grantId)) throw new HttpError(409, "Interesimi është regjistruar më parë.");
    await applicationRepository.createWithActivity(id, grantId, user.id, `Klienti shprehu interesim për "${grant.title}"`);
    await notificationService.toStaff(id, "Interesim për grant", `${business.name}: ${grant.title}.`);
  },
  async requestService(user: SessionUser, data: ServiceRequestInput) {
    const id = ownBusiness(user);
    const request = await requestRepository.createWithActivity(id, user.id, data, `Kërkesë e re nga portali: ${data.service}`);
    await notificationService.toStaff(id, "Kërkesë e re nga klienti", `${data.service}: ${data.message}`);
    return request;
  },
};
