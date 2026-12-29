import { db } from "./db.ts";

/** Mesazhet e portalit janë aktivitete të llojit PORTAL; klienti nuk merr asnjë lloj tjetër. */
export const messageRepository = {
  list: (businessId: number) => db.activity.findMany({
    where: { businessId, type: "PORTAL" }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 100,
    select: { id: true, summary: true, createdAt: true, user: { select: { name: true, role: true } } },
  }),
  create: (businessId: number, userId: number, summary: string) => db.activity.create({ data: { businessId, userId, type: "PORTAL", summary } }),
};
