import { STAGES } from "../domain/options.ts";
import { businessRepository } from "../repositories/business.repository.ts";
import { applicationRepository } from "../repositories/grant.repository.ts";

const WEEKS = 8;
const addDays = (d: Date, days: number) => { const next = new Date(d); next.setDate(next.getDate() + days); return next; };

export const dashboardService = {
  async overview() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = addDays(today, -((today.getDay() + 6) % 7) - (WEEKS - 1) * 7); // e hëna, 8 javë me këtë

    const [statuses, stages, sources, investment, openApplications, communications] = await Promise.all([
      businessRepository.countByStatus(), businessRepository.countByStage(), businessRepository.countBySource(), businessRepository.totalInvestment(),
      applicationRepository.countOpen(), businessRepository.communicationDatesSince(start),
    ]);
    const status = (s: string) => statuses.find((r) => r.status === s)?._count ?? 0;
    const stage = (s: string) => stages.find((r) => r.stage === s)?._count ?? 0;
    return {
      total: statuses.reduce((sum, r) => sum + r._count, 0), active: status("ACTIVE"), potential: status("POTENTIAL"),
      // Konvertimi = të kontraktuar nga ata që kanë një rezultat përfundimtar.
      contracted: stage("CONTRACTED"), closed: stage("CONTRACTED") + stage("LOST"),
      openApplications, investment,
      stages: STAGES.map((s) => ({ stage: s, count: stage(s) })),
      sources: sources.map((r) => ({ source: r.source, count: r._count })).sort((a, b) => b.count - a.count),
      weeks: Array.from({ length: WEEKS }, (_, i) => {
        const from = addDays(start, i * 7), to = addDays(from, 7);
        return { from, count: communications.filter((d) => d >= from && d < to).length };
      }),
    };
  },
};
