import { HttpError } from "../domain/errors.ts";
import { businessRepository } from "../repositories/business.repository.ts";
import { messageRepository } from "../repositories/message.repository.ts";
import { userRepository } from "../repositories/user.repository.ts";
import type { SessionUser } from "../domain/roles.ts";
import { notificationService } from "./notification.service.ts";

const short = (text: string) => (text.length > 120 ? `${text.slice(0, 117)}…` : text);
const list = async (businessId: number) => (await messageRepository.list(businessId)).reverse()
  .map(({ user, summary, ...m }) => ({ ...m, text: summary, author: user?.name ?? "Ekipi", fromClient: user?.role === "CLIENT" }));

/** Biseda në portal. Mesazhet ruhen në historikun e biznesit, prandaj numërohen si çdo komunikim tjetër. */
export const messageService = {
  list,
  async forStaff(businessId: number) {
    const [messages, clients] = await Promise.all([list(businessId), userRepository.listClientIds([businessId])]);
    return { messages, hasClient: clients.length > 0 };
  },
  async fromStaff(businessId: number, text: string, user: SessionUser) {
    if (!(await userRepository.listClientIds([businessId])).length) throw new HttpError(400, "Ky biznes nuk ka ende llogari në portal.");
    await messageRepository.create(businessId, user.id, text);
    await notificationService.toClients([businessId], `Mesazh nga ${user.name}`, short(text));
  },
  async fromClient(businessId: number, text: string, user: SessionUser) {
    const { name } = await businessRepository.findClientView(businessId);
    await messageRepository.create(businessId, user.id, text);
    await notificationService.toStaff(businessId, "Mesazh nga klienti", `${name}: ${short(text)}`);
  },
};
