import type { Prisma } from "@prisma/client";
import { ADMINS, STAFF } from "../domain/roles.ts";
import { db } from "./db.ts";

const idsOf = async (where: Prisma.UserWhereInput) => (await db.user.findMany({ where, select: { id: true } })).map((u) => u.id);

export const userRepository = {
  /** E vetmja pyetje që kthen hash-in e fjalëkalimit; përdoret vetëm gjatë kyçjes. */
  findCredentials: (email: string) => db.user.findUnique({ where: { email }, select: { id: true, passwordHash: true } }),
  findById: (id: number) => db.user.findUnique({ where: { id }, omit: { passwordHash: true } }),
  listStaff: () => db.user.findMany({ where: { role: { in: STAFF } }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  isStaff: async (id: number) => (await db.user.count({ where: { id, role: { in: STAFF } } })) > 0,
  listAdminIds: () => idsOf({ role: { in: ADMINS } }),
  listClientIds: (businessIds: number[]) => idsOf({ role: "CLIENT", businessId: { in: businessIds } }),
  listPartnerUserIds: (partnerId: number) => idsOf({ role: "PARTNER", partnerId }),
  createClient: (user: { name: string; email: string; passwordHash: string }, business: Prisma.BusinessCreateWithoutUsersInput) =>
    db.user.create({ data: { ...user, role: "CLIENT", business: { create: business } }, select: { id: true, businessId: true } }),
};
