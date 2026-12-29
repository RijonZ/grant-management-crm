import { HttpError } from "../domain/errors.ts";
import { describeChanges } from "../domain/changes.ts";
import { toCsv } from "../domain/csv.ts";
import { SIZE_LABEL, SOURCE_LABEL, STAGE_LABEL, STATUS_LABEL } from "../domain/labels.ts";
import { byBestMatch, matchGrant } from "../domain/matching.ts";
import { STAFF, type SessionUser } from "../domain/roles.ts";
import { businessRepository } from "../repositories/business.repository.ts";
import { grantRepository } from "../repositories/grant.repository.ts";
import { userRepository } from "../repositories/user.repository.ts";
import { notificationService } from "./notification.service.ts";
import { importRowSchema, type ActivityInput, type BusinessInput, type BusinessPatch, type BusinessQuery, type ContactInput, type ImportRow } from "../validation/schemas.ts";

const PAGE_SIZE = 12;
// Shtatë kolonat e para janë ato që pranon importimi, ndaj skedari mund të rikthehet në sistem.
const CSV_HEADER = ["Emri", "NUI", "Sektori", "Komuna", "Aktiviteti", "Madhësia", "Interesimet", "Statusi", "Faza", "Burimi", "Nevoja për investim", "Investimi (€)", "Kontakti", "Telefoni", "Email", "Përgjegjës"];

export const businessService = {
  /** Çdo biznes kthehet bashkë me përputhjen e tij me secilën thirrje të hapur. */
  async search(query: BusinessQuery) {
    const [{ total, items }, grants] = await Promise.all([businessRepository.search(query, PAGE_SIZE), grantRepository.listOpen()]);
    return {
      total, pageSize: PAGE_SIZE, grants: grants.map(({ id, title, deadline, minAmount, maxAmount }) => ({ id, title, deadline, minAmount, maxAmount })),
      items: items.map(({ applications, ...b }) => ({
        ...b, cells: grants.map((g) => ({ grantId: g.id, status: applications.find((a) => a.grantId === g.id)?.status ?? null, match: matchGrant(b, g) })),
      })),
    };
  },
  async pipeline() {
    const [items, contacts] = await Promise.all([businessRepository.listPipeline(), businessRepository.lastContacts()]);
    return items.map((b) => ({ ...b, lastContactAt: contacts.get(b.id) ?? null }));
  },

  async exportCsv({ page: _page, ...filters }: BusinessQuery) {
    const rows = await businessRepository.listForExport(filters);
    return toCsv([CSV_HEADER, ...rows.map((b) => [
      b.name, b.nui, b.sector, b.municipality, b.activity, SIZE_LABEL[b.size], b.interests.join("; "), STATUS_LABEL[b.status], STAGE_LABEL[b.stage], SOURCE_LABEL[b.source],
      b.investmentNeed, b.investmentAmount, b.contacts[0]?.name, b.contacts[0]?.phone, b.contacts[0]?.email, b.owner?.name,
    ])]);
  },

  async detail(id: number) {
    const business = await businessRepository.findDetail(id);
    if (!business) throw new HttpError(404, "Biznesi nuk u gjet.");
    const matches = (await grantRepository.listOpen())
      .map((g) => ({ id: g.id, title: g.title, deadline: g.deadline, match: matchGrant(business, g) }))
      .filter((g) => g.match.eligible).sort(byBestMatch);
    return { ...business, matches };
  },

  create: (data: BusinessInput, user: SessionUser) =>
    businessRepository.create({ ...data, ownerId: user.id }, { type: "SYSTEM", summary: "Biznesi u regjistrua", userId: user.id }),

  async update(id: number, patch: BusinessPatch, user: SessionUser) {
    const newOwner = patch.ownerId ? await userRepository.findById(patch.ownerId) : null;
    if (patch.ownerId && (!newOwner || !STAFF.includes(newOwner.role))) throw new HttpError(400, "Personi përgjegjës duhet të jetë nga stafi.");
    const before = await businessRepository.findById(id);
    if (!before) throw new HttpError(404, "Biznesi nuk u gjet.");
    const contracted = patch.stage === "CONTRACTED" && before.stage !== "CONTRACTED";
    // Kontraktimi e bën biznesin klient aktiv.
    const data: BusinessPatch = contracted ? { ...patch, status: "ACTIVE" } : patch;
    const summary = describeChanges(
      { ...before, owner: before.owner?.name ?? null },
      { ...data, owner: patch.ownerId === undefined ? undefined : newOwner?.name ?? null },
    );
    const updated = await businessRepository.update(id, data, summary ? { type: "SYSTEM", userId: user.id, summary } : undefined);
    if (contracted && before.referredById)
      await notificationService.toPartner(before.referredById, "Referim i suksesshëm", `${updated.name} u bë klient.`);
    return updated;
  },

  /** Krijon biznese të reja dhe përditëson ekzistueset sipas NUI, pa prekur fazën e shitjes. */
  async import(rows: Record<string, unknown>[], user: SessionUser) {
    const errors: { row: number; message: string }[] = [];
    const valid = new Map<string, ImportRow>();
    rows.forEach((row, i) => {
      const r = importRowSchema.safeParse(row);
      if (!r.success) errors.push({ row: i + 1, message: `Kontrollo: ${[...new Set(r.error.issues.map((x) => x.path[0]))].join(", ")}` });
      else if (valid.has(r.data.nui)) errors.push({ row: i + 1, message: `NUI ${r.data.nui} përsëritet në skedar` });
      else valid.set(r.data.nui, r.data);
    });
    const existing = await businessRepository.findByNuis([...valid.keys()]);
    const changes = new Map(existing.map((b) => [b.nui, describeChanges(b, valid.get(b.nui)!)]));
    await businessRepository.importMany([...valid.values()], changes, user.id);
    return { created: valid.size - existing.length, updated: existing.length, errors };
  },

  addContact: (id: number, data: ContactInput) => businessRepository.addContact(id, data),
  addActivity: (id: number, data: ActivityInput, user: SessionUser) => businessRepository.addActivity(id, user.id, data),
};
