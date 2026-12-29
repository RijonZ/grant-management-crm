import type { ApplicationStatusInput, GrantInput } from "../validation/schemas.ts";
import { db } from "./db.ts";

export const grantRepository = {
  list: () => db.grant.findMany({ orderBy: { deadline: "asc" }, include: { applications: { select: { businessId: true } } } }),
  listOpen: () => db.grant.findMany({ where: { deadline: { gte: new Date() } }, orderBy: { deadline: "asc" } }),
  listOpenWithApplications: () => db.grant.findMany({ where: { deadline: { gte: new Date() } }, include: { applications: { select: { businessId: true, status: true } } } }),
  findById: (id: number) => db.grant.findUnique({ where: { id } }),
  findWithApplications: (id: number) => db.grant.findUnique({ where: { id }, include: { applications: true } }),
  create: (data: GrantInput) => db.grant.create({ data }),
  update: (id: number, data: GrantInput) => db.grant.update({ where: { id }, data }),
};

export const applicationRepository = {
  countOpen: () => db.application.count({ where: { status: { in: ["INTERESTED", "PREPARING", "SUBMITTED"] } } }),
  listForBusiness: (businessId: number) => db.application.findMany({
    where: { businessId }, orderBy: { updatedAt: "desc" },
    select: { id: true, status: true, updatedAt: true, grantId: true, grant: { select: { title: true, institution: true, deadline: true } } },
  }),
  exists: async (businessId: number, grantId: number) => (await db.application.count({ where: { businessId, grantId } })) > 0,
  find: (businessId: number, grantId: number) => db.application.findUnique({ where: { businessId_grantId: { businessId, grantId } } }),
  setStatus: async (businessId: number, grantId: number, status: ApplicationStatusInput, userId: number, summary: string) => (await db.$transaction([
    db.application.upsert({ where: { businessId_grantId: { businessId, grantId } }, create: { businessId, grantId, status }, update: { status } }),
    db.activity.create({ data: { businessId, userId, type: "SYSTEM", summary } }),
  ]))[0],
  createWithActivity: (businessId: number, grantId: number, userId: number, summary: string) => db.$transaction([
    db.application.create({ data: { businessId, grantId } }),
    db.activity.create({ data: { businessId, userId, type: "SYSTEM", summary } }),
  ]),
};
