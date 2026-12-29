import { describeChanges } from "../domain/changes.ts";
import { HttpError } from "../domain/errors.ts";
import { byBestMatch, matchGrant } from "../domain/matching.ts";
import type { SessionUser } from "../domain/roles.ts";
import { businessRepository } from "../repositories/business.repository.ts";
import { contactRepository } from "../repositories/contact.repository.ts";
import { applicationRepository, grantRepository } from "../repositories/grant.repository.ts";
import { requestRepository } from "../repositories/request.repository.ts";
import type { ClientProfileInput, ContactInput, ServiceRequestInput } from "../validation/schemas.ts";
import { messageService } from "./message.service.ts";
import { notificationService } from "./notification.service.ts";

/** ID-ja e biznesit merret gjithmonë nga sesioni, kurrë nga kërkesa. */
function ownBusiness(user: SessionUser) {
  if (!user.businessId) throw new HttpError(403, "Llogaria nuk është e lidhur me një biznes.");
  return user.businessId;
}

export const clientService = {
  async overview(user: SessionUser) {
    const id = ownBusiness(user);
    const [business, open, applications, requests, contacts] = await Promise.all([
      businessRepository.findClientView(id), grantRepository.listOpen(), applicationRepository.listForBusiness(id), requestRepository.listForBusiness(id), contactRepository.list(id),
    ]);
    const grants = open.map((g) => ({ ...g, match: matchGrant(business, g) })).filter((g) => g.match.eligible).sort(byBestMatch);
    return { business, grants, applications, requests, contacts };
  },
  async updateProfile(user: SessionUser, data: ClientProfileInput) {
    const id = ownBusiness(user);
    const summary = describeChanges(await businessRepository.findClientView(id), data);
    return businessRepository.updateClientView(id, data, summary ? { type: "SYSTEM", userId: user.id, summary: `Nga klienti: ${summary}` } : undefined);
  },
  addContact: (user: SessionUser, data: ContactInput) =>
    contactRepository.create(ownBusiness(user), user.id, data, `Nga klienti: u shtua kontakti ${data.name}`),
  updateContact: (user: SessionUser, contactId: number, data: ContactInput) =>
    contactRepository.update(contactId, ownBusiness(user), user.id, data, `Nga klienti: u ndryshua kontakti ${data.name}`),
  async removeContact(user: SessionUser, contactId: number) {
    const id = ownBusiness(user);
    const contacts = await contactRepository.list(id);
    const contact = contacts.find((c) => c.id === contactId);
    if (!contact) throw new HttpError(404, "Kontakti nuk u gjet.");
    if (contacts.length === 1) throw new HttpError(400, "Duhet të mbetet së paku një kontakt, që konsulenti të të gjejë.");
    await contactRepository.remove(contactId, id, user.id, `Nga klienti: u hoq kontakti ${contact.name}`);
  },
  messages: (user: SessionUser) => messageService.list(ownBusiness(user)),
  sendMessage: (user: SessionUser, text: string) => messageService.fromClient(ownBusiness(user), text, user),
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
