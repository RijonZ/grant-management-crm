import type { ActivityType, Prisma } from "@prisma/client";
import type { ActivityInput, BusinessQuery, ContactInput, ImportRow } from "../validation/schemas.ts";
import { db, person } from "./db.ts";

type NewActivity = { type: ActivityType; summary: string; userId?: number };

// Fushat që klienti lejohet të shohë. Faza, burimi, historiku dhe detyrat e brendshme nuk përfshihen.
const clientView = {
  id: true, name: true, nui: true, sector: true, municipality: true, size: true, activity: true,
  investmentNeed: true, investmentAmount: true, interests: true, shareWithPartner: true,
  referredBy: { select: { name: true } }, owner: { select: { name: true, email: true } },
} as const;

function toWhere({ q, interest, ...filters }: Omit<BusinessQuery, "page">): Prisma.BusinessWhereInput {
  return {
    ...filters,
    ...(interest && { interests: { has: interest } }),
    ...(q && {
      OR: [
        { name: { contains: q, mode: "insensitive" } }, { nui: { contains: q } },
        { activity: { contains: q, mode: "insensitive" } }, { contacts: { some: { name: { contains: q, mode: "insensitive" } } } },
      ],
    }),
  };
}

export const businessRepository = {
  listForExport: (filters: Omit<BusinessQuery, "page">) => db.business.findMany({
    where: toWhere(filters), orderBy: { name: "asc" }, include: { owner: person, contacts: { orderBy: { id: "asc" }, take: 1 } },
  }),
  async search({ page, ...filters }: BusinessQuery, pageSize: number) {
    const where = toWhere(filters);
    const [total, items] = await Promise.all([
      db.business.count({ where }),
      db.business.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * pageSize, take: pageSize, include: { owner: person, applications: { select: { grantId: true, status: true } } } }),
    ]);
    return { total, items };
  },
  listPipeline: () => db.business.findMany({
    where: { OR: [{ status: { not: "INACTIVE" } }, { stage: "LOST" }] }, orderBy: { createdAt: "desc" },
    select: { id: true, name: true, sector: true, municipality: true, stage: true, createdAt: true, investmentAmount: true, owner: person, referredBy: person },
  }),
  /** Bizneset që marrin pjesë në përputhjen me grante. */
  listMatchable: () => db.business.findMany({ where: { status: { not: "INACTIVE" } }, orderBy: { name: "asc" } }),
  findById: (id: number) => db.business.findUnique({ where: { id }, include: { owner: person } }),
  findDetail: (id: number) => db.business.findUnique({
    where: { id },
    include: {
      owner: person, referredBy: person,
      contacts: { orderBy: { id: "asc" } },
      activities: { orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 50, include: { user: person } },
      tasks: { orderBy: [{ done: "asc" }, { dueAt: "asc" }], include: { assignee: person } },
      applications: { orderBy: { createdAt: "desc" }, include: { grant: { select: { id: true, title: true, deadline: true } } } },
      requests: { orderBy: { createdAt: "desc" } },
    },
  }),
  findClientView: (id: number) => db.business.findUniqueOrThrow({ where: { id }, select: clientView }),
  updateClientView: (id: number, data: Prisma.BusinessUpdateInput, activity?: NewActivity) =>
    db.business.update({ where: { id }, data: { ...data, ...(activity && { activities: { create: activity } }) }, select: clientView }),
  existsByNui: async (nui: string) => (await db.business.count({ where: { nui } })) > 0,
  findByNuis: (nuis: string[]) => db.business.findMany({ where: { nui: { in: nuis } } }),

  create: (data: Prisma.BusinessUncheckedCreateInput, activity: NewActivity, contact?: { name: string; phone: string }) =>
    db.business.create({ data: { ...data, activities: { create: activity }, ...(contact && { contacts: { create: contact } }) } }),
  /** Ndryshimi dhe shënimi në historik ruhen bashkë ose aspak. */
  update: (id: number, data: Prisma.BusinessUncheckedUpdateInput, activity?: NewActivity) =>
    db.business.update({ where: { id }, data: { ...data, ...(activity && { activities: { create: activity } }) } }),
  /** `changes` mban për çdo NUI ekzistues përshkrimin e ndryshimeve; pa ndryshime, historiku nuk preket. */
  importMany: (rows: ImportRow[], changes: Map<string, string>, userId: number) => db.$transaction(rows.map((r) => {
    const summary = changes.get(r.nui);
    return db.business.upsert({
      where: { nui: r.nui },
      update: { ...r, ...(summary && { activities: { create: { type: "SYSTEM", summary: `Nga CSV: ${summary}`, userId } } }) },
      create: { ...r, source: "IMPORT", activities: { create: { type: "SYSTEM", summary: "U importua nga CSV", userId } } },
    });
  })),
  addContact: (businessId: number, data: ContactInput) => db.contact.create({ data: { ...data, businessId } }),
  addActivity: (businessId: number, userId: number, data: ActivityInput) => db.activity.create({ data: { ...data, businessId, userId } }),

  /** Kontakti i fundit me njeri për çdo biznes; shënimet e sistemit nuk numërohen. */
  lastContacts: async () => new Map(
    (await db.activity.groupBy({ by: ["businessId"], where: { type: { not: "SYSTEM" } }, _max: { createdAt: true } })).map((a) => [a.businessId, a._max.createdAt!]),
  ),
  /** Gjithçka që duhet për radhën e punës. `ownerId` i papërcaktuar = i gjithë ekipi. */
  listForQueue: (from: Date, ownerId?: number) => db.business.findMany({
    where: { ownerId, OR: [{ status: { not: "INACTIVE" } }, { requests: { some: { status: "NEW" } } }, { activities: { some: { type: "PORTAL" } } }] },
    include: {
      contacts: { orderBy: { id: "asc" }, take: 1, select: { name: true, phone: true } },
      applications: { include: { grant: { select: { title: true, deadline: true } } } },
      activities: { where: { type: "PORTAL" }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 1, select: { summary: true, createdAt: true, user: { select: { role: true } } } },
      requests: { where: { status: "NEW" } }, tasks: { where: { done: false, dueAt: { gte: from } }, take: 1, select: { id: true } },
    },
  }),

  countByStatus: () => db.business.groupBy({ by: ["status"], _count: true }),
  countByStage: () => db.business.groupBy({ by: ["stage"], _count: true }),
  countBySource: () => db.business.groupBy({ by: ["source"], _count: true }),
  totalInvestment: async () => (await db.business.aggregate({ _sum: { investmentAmount: true } }))._sum.investmentAmount ?? 0,
  communicationDatesSince: async (since: Date) =>
    (await db.activity.findMany({ where: { createdAt: { gte: since }, type: { not: "SYSTEM" } }, select: { createdAt: true } })).map((a) => a.createdAt),
};
