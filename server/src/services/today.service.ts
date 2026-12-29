import { byBestMatch, matchGrant } from "../domain/matching.ts";
import { workQueue } from "../domain/priority.ts";
import { isAdmin, type SessionUser } from "../domain/roles.ts";
import { businessRepository } from "../repositories/business.repository.ts";
import { grantRepository } from "../repositories/grant.repository.ts";
import { taskRepository } from "../repositories/task.repository.ts";

export const todayService = {
  /** Konsulenti merr radhën e bizneseve dhe detyrave të veta; administratori të ekipit. */
  async overview(user: SessionUser) {
    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const scope = isAdmin(user) ? undefined : user.id;
    const [businesses, contacts, grants, late] = await Promise.all([
      businessRepository.listForQueue(startOfDay, scope), businessRepository.lastContacts(), grantRepository.listOpen(), taskRepository.listLate(startOfDay, scope),
    ]);
    const waiting = (b: (typeof businesses)[number]) => {
      const last = b.activities[0];
      return last?.user?.role === "CLIENT" ? { text: last.summary, createdAt: last.createdAt } : null;
    };
    // Një biznes joaktiv hyn në radhë vetëm kur klienti pret diçka nga ne.
    const subjects = businesses.filter((b) => b.status !== "INACTIVE" || b.requests.length || waiting(b)).map((b) => ({
      ...b, waiting: waiting(b), lastContactAt: contacts.get(b.id) ?? null, hasPlannedTask: b.tasks.length > 0,
      applications: b.applications.map((a) => ({ grantId: a.grantId, status: a.status, title: a.grant.title, deadline: a.grant.deadline })),
      fits: grants.map((g) => ({ grantId: g.id, title: g.title, deadline: g.deadline, match: matchGrant(b, g) })).filter((f) => f.match.eligible).sort(byBestMatch),
    }));
    const people = new Map(businesses.map((b) => [b.id, b.contacts[0]]));
    const untapped = subjects.filter((b) => b.fits.length && !b.applications.length && !b.unsubscribed && b.stage !== "LOST");
    return {
      queue: workQueue(subjects, late.map((t) => ({ ...t, assignee: t.assignee.name })), now)
        .map((a) => ({ ...a, contact: (a.business && people.get(a.business.id)) ?? null })),
      untapped: { count: untapped.length, investment: untapped.reduce((s, b) => s + (b.investmentAmount ?? 0), 0) },
      nextDeadline: grants[0] ? { id: grants[0].id, title: grants[0].title, deadline: grants[0].deadline } : null,
    };
  },
};
