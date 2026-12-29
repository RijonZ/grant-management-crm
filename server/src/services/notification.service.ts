import type { SessionUser } from "../domain/roles.ts";
import { businessRepository } from "../repositories/business.repository.ts";
import { notificationRepository, type NewNotification } from "../repositories/notification.repository.ts";
import { userRepository } from "../repositories/user.repository.ts";

const LIST_SIZE = 20;

/** Njoftimi është pasojë e veprimit: dështimi i tij shënohet, por nuk e prish veprimin që u krye. */
async function deliver(recipients: Promise<number[]>, data: NewNotification) {
  try {
    const ids = [...new Set(await recipients)];
    if (ids.length) await notificationRepository.createMany(ids, data);
  } catch (e) {
    console.error("Njoftimi nuk u dërgua:", e);
  }
}

export const notificationService = {
  async list(user: SessionUser) {
    const [items, unread] = await Promise.all([notificationRepository.list(user.id, LIST_SIZE), notificationRepository.countUnread(user.id)]);
    return { items, unread };
  },
  markRead: (user: SessionUser, upToId: number) => notificationRepository.markRead(user.id, upToId),

  /** Personi përgjegjës i biznesit; nëse nuk ka, administratorët. */
  toStaff: (businessId: number, title: string, body: string) => deliver(
    businessRepository.findById(businessId).then((b) => (b?.ownerId ? [b.ownerId] : userRepository.listAdminIds())), { title, body, businessId }),
  toClients: (businessIds: number[], title: string, body: string, key?: string) => deliver(userRepository.listClientIds(businessIds), { title, body, key }),
  toPartner: (partnerId: number, title: string, body: string) => deliver(userRepository.listPartnerUserIds(partnerId), { title, body }),
};
