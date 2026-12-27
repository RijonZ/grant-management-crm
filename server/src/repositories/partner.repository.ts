import { db } from "./db.ts";

export const partnerRepository = {
  list: () => db.partner.findMany({
    orderBy: { name: "asc" },
    include: { users: { select: { name: true, email: true } }, referrals: { select: { stage: true } } },
  }),
  create: (data: { name: string; category: string; code: string }, user: { name: string; email: string; passwordHash: string }) =>
    db.partner.create({ data: { ...data, users: { create: { ...user, role: "PARTNER" } } } }),
  findByCode: (code: string) => db.partner.findUnique({ where: { code } }),
  findWithReferrals: (id: number) => db.partner.findUniqueOrThrow({
    where: { id },
    include: {
      referrals: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true, name: true, stage: true, createdAt: true, shareWithPartner: true, sector: true, municipality: true,
          applications: { select: { status: true, grant: { select: { title: true } } } },
        },
      },
    },
  }),
};
