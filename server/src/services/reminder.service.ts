import { matchGrant } from "../domain/matching.ts";
import { deadlineReminders } from "../domain/reminders.ts";
import { businessRepository } from "../repositories/business.repository.ts";
import { grantRepository } from "../repositories/grant.repository.ts";
import { notificationService } from "./notification.service.ts";

const HOUR = 3_600_000;

export const reminderService = {
  /** Kontrollon afatet e të gjitha thirrjeve të hapura. Mund të thirret sa herë të duash: rikujtimet nuk përsëriten. */
  async run(now = new Date()) {
    const [grants, businesses] = await Promise.all([grantRepository.listOpenWithApplications(), businessRepository.listMatchable()]);
    for (const { applications, ...grant } of grants) {
      const started = applications.filter((a) => a.status === "INTERESTED" || a.status === "PREPARING").map((a) => a.businessId);
      const applied = new Set(applications.map((a) => a.businessId));
      // Kush nuk do marketing merr vetëm rikujtime për aplikimin e vet.
      const untouched = businesses.filter((b) => !b.unsubscribed && !applied.has(b.id) && matchGrant(b, grant).eligible).map((b) => b.id);
      for (const r of deadlineReminders(grant, started, untouched, now)) await notificationService.toClients(r.businessIds, r.title, r.body, r.key);
    }
  },
  /** Në nisje dhe çdo orë; një dështim shënohet dhe provohet përsëri orën tjetër. */
  start() {
    const check = () => reminderService.run().catch((e) => console.error("Rikujtimet nuk u kontrolluan:", e));
    void check();
    setInterval(check, HOUR);
  },
};
