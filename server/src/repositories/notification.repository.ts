import { db } from "./db.ts";

export type NewNotification = { title: string; body: string; businessId?: number; key?: string };

export const notificationRepository = {
  /** Me `key`, përdoruesi që e ka marrë një herë anashkalohet. */
  createMany: (userIds: number[], data: NewNotification) => db.notification.createMany({ data: userIds.map((userId) => ({ ...data, userId })), skipDuplicates: true }),
  list: (userId: number, take: number) => db.notification.findMany({ where: { userId }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take }),
  countUnread: (userId: number) => db.notification.count({ where: { userId, readAt: null } }),
  /** Vetëm deri te njoftimi i fundit që përdoruesi pa; ato që vijnë ndërkohë mbeten të palexuara. */
  markRead: (userId: number, upToId: number) =>
    db.notification.updateMany({ where: { userId, readAt: null, id: { lte: upToId } }, data: { readAt: new Date() } }),
};
