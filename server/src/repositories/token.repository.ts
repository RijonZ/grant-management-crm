import { db } from "./db.ts";

export const tokenRepository = {
  create: (data: { id: string; familyId: string; userId: number; expiresAt: Date }) => db.refreshToken.create({ data }),
  findById: (id: string) => db.refreshToken.findUnique({ where: { id } }),
  /** Atomike: nga dy kërkesa njëkohësisht, vetëm njëra merr `true`. */
  markRotated: async (id: string) =>
    (await db.refreshToken.updateMany({ where: { id, rotatedAt: null }, data: { rotatedAt: new Date() } })).count === 1,
  deleteFamily: (familyId: string) => db.refreshToken.deleteMany({ where: { familyId } }),
  deleteExpired: (userId: number) => db.refreshToken.deleteMany({ where: { userId, expiresAt: { lt: new Date() } } }),
};
