import { HttpError } from "../domain/errors.ts";
import { APPLICATION_LABEL } from "../domain/labels.ts";
import { byBestMatch, matchGrant, sieve } from "../domain/matching.ts";
import type { SessionUser } from "../domain/roles.ts";
import { businessRepository } from "../repositories/business.repository.ts";
import { applicationRepository, grantRepository } from "../repositories/grant.repository.ts";
import type { ApplicationStatusInput, CheckInput, CriteriaInput, GrantInput } from "../validation/schemas.ts";
import { notificationService } from "./notification.service.ts";

export const grantService = {
  async list() {
    const [grants, businesses] = await Promise.all([grantRepository.list(), businessRepository.listMatchable()]);
    return grants.map(({ applications, ...g }) => {
      const eligible = businesses.filter((b) => matchGrant(b, g).eligible);
      const applied = new Set(applications.map((a) => a.businessId));
      return { ...g, applied: applied.size, eligible: eligible.length, untapped: eligible.filter((b) => !applied.has(b.id)).length };
    });
  },
  /** Sa biznese do të kapte thirrja me këto kritere, para se të ruhet. */
  async preview(criteria: CriteriaInput) {
    const { total, steps } = sieve(await businessRepository.listMatchable(), criteria);
    return { total, eligible: steps[2].left, amountFits: steps[3].left };
  },
  /** Kontrolli publik: vetëm të dhëna të thirrjeve, asgjë për bizneset e regjistruara. */
  async check(profile: CheckInput) {
    const open = await grantRepository.listOpen();
    return {
      open: open.length,
      calls: open.filter((g) => matchGrant({ ...profile, investmentAmount: null }, g).eligible)
        .map(({ id, title, institution, deadline, minAmount, maxAmount }) => ({ id, title, institution, deadline, minAmount, maxAmount })),
    };
  },
  async create(data: GrantInput) {
    const grant = await grantRepository.create(data);
    if (grant.deadline > new Date()) {
      // Bizneset e çregjistruara nga marketingu nuk njoftohen.
      const eligible = (await businessRepository.listMatchable()).filter((b) => !b.unsubscribed && matchGrant(b, grant).eligible);
      await notificationService.toClients(eligible.map((b) => b.id), "Grant i ri për biznesin tënd", `${grant.title}, nga ${grant.institution}.`);
    }
    return grant;
  },
  update: (id: number, data: GrantInput) => grantRepository.update(id, data),
  async detail(id: number) {
    const found = await grantRepository.findWithApplications(id);
    if (!found) throw new HttpError(404, "Thirrja nuk u gjet.");
    const { applications, ...grant } = found;
    const businesses = await businessRepository.listMatchable();
    const matches = businesses
      .map((b) => ({
        id: b.id, name: b.name, sector: b.sector, municipality: b.municipality, unsubscribed: b.unsubscribed,
        application: applications.find((a) => a.businessId === b.id)?.status ?? null, match: matchGrant(b, grant),
      }))
      // Nga sektori i duhur shfaqen edhe ata që u mungon vetëm një kriter, që konsulenti të shohë pse.
      .filter((m) => m.match.eligible || m.application || (m.match.passed === 2 && m.match.checks[0].ok)).sort(byBestMatch);
    return { ...grant, matches, sieve: sieve(businesses, grant) };
  },
  async setApplication(grantId: number, businessId: number, status: ApplicationStatusInput, user: SessionUser) {
    const [grant, before] = await Promise.all([grantRepository.findById(grantId), applicationRepository.find(businessId, grantId)]);
    if (!grant) throw new HttpError(404, "Thirrja nuk u gjet.");
    if (before?.status === status) return before;
    const label = APPLICATION_LABEL[status];
    const application = await applicationRepository.setStatus(businessId, grantId, status, user.id,
      `Aplikimi "${grant.title}": ${before ? APPLICATION_LABEL[before.status] : "Pa aplikim"} → ${label}`);
    await notificationService.toClients([businessId], "Statusi i aplikimit ndryshoi", `${grant.title}: ${label}.`);
    return application;
  },
};
