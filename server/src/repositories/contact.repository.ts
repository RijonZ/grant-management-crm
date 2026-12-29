import type { ContactInput } from "../validation/schemas.ts";
import { db } from "./db.ts";

const note = (businessId: number, userId: number, summary: string) => db.activity.create({ data: { businessId, userId, type: "SYSTEM", summary } });
const fields = { id: true, name: true, position: true, phone: true, email: true } as const;

/** Çdo ndryshim kërkon edhe `businessId`, që një kontakt të mos preket nga biznes tjetër. */
export const contactRepository = {
  list: (businessId: number) => db.contact.findMany({ where: { businessId }, orderBy: { id: "asc" }, select: fields }),
  create: async (businessId: number, userId: number, data: ContactInput, summary: string) =>
    (await db.$transaction([db.contact.create({ data: { ...data, businessId }, select: fields }), note(businessId, userId, summary)]))[0],
  update: async (id: number, businessId: number, userId: number, data: ContactInput, summary: string) =>
    (await db.$transaction([db.contact.update({ where: { id, businessId }, data, select: fields }), note(businessId, userId, summary)]))[0],
  remove: (id: number, businessId: number, userId: number, summary: string) =>
    db.$transaction([db.contact.delete({ where: { id, businessId } }), note(businessId, userId, summary)]),
};
