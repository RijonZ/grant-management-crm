import { APPLICATION_LABEL, SOURCE_LABEL, STAGE_LABEL } from "./labels.ts";
import type { Match } from "./matching.ts";

/**
 * Radha e punës: çfarë duhet bërë sot dhe pse. Rregulla të hapura, pa "kuti të zezë":
 * çdo pikë ka një arsye që i shfaqet konsulentit.
 */
export type Reason = { label: string; points: number };
export type Kind = "TASK" | "APPLICATION" | "REQUEST" | "MESSAGE" | "OPPORTUNITY" | "FIRST_CONTACT" | "SILENCE";
export type Action = {
  key: string; kind: Kind; title: string; detail: string; score: number; why: Reason[];
  /** ID-ja e detyrës, e kërkesës ose e grantit, sipas llojit. */
  refId: number | null; business: { id: number; name: string } | null;
};
export type Subject = {
  id: number; name: string; stage: keyof typeof STAGE_LABEL; source: keyof typeof SOURCE_LABEL; unsubscribed: boolean;
  createdAt: Date; lastContactAt: Date | null; hasPlannedTask: boolean;
  applications: { grantId: number; title: string; status: keyof typeof APPLICATION_LABEL; deadline: Date }[];
  requests: { id: number; service: string; message: string; createdAt: Date }[];
  /** Mesazhi i fundit në portal, vetëm kur e ka dërguar klienti dhe pret përgjigje. */
  waiting: { text: string; createdAt: Date } | null;
  /** Thirrjet e hapura që ia plotësojnë kriteret, më e mira e para. */
  fits: { grantId: number; title: string; deadline: Date; match: Match }[];
};
export type LateTask = { id: number; title: string; dueAt: Date; assignee: string; business: { id: number; name: string } | null };

/** Ditë kalendarike nga `a` te `b`. */
export function daysBetween(a: Date, b: Date) {
  const x = new Date(a), y = new Date(b);
  x.setHours(0, 0, 0, 0); y.setHours(0, 0, 0, 0);
  return Math.round((y.getTime() - x.getTime()) / 86_400_000);
}
const ago = (n: number) => (n <= 0 ? "sot" : n === 1 ? "dje" : `para ${n} ditësh`);
const left = (n: number) => (n <= 0 ? "sot" : n === 1 ? "nesër" : `për ${n} ditë`);
const action = (a: Omit<Action, "score" | "why">, why: Reason[]): Action =>
  ({ ...a, why: why.filter((r) => r.points > 0), score: why.reduce((s, r) => s + r.points, 0) });

function forBusiness(b: Subject, now: Date): Action[] {
  const business = { id: b.id, name: b.name };
  const out: Action[] = [];
  for (const a of b.applications) {
    const days = daysBetween(now, a.deadline);
    if (!["INTERESTED", "PREPARING"].includes(a.status) || a.deadline < now || days > 21) continue;
    out.push(action({ key: `a${b.id}-${a.grantId}`, kind: "APPLICATION", refId: a.grantId, business, title: `Dorëzo aplikimin: ${a.title}`, detail: `Statusi është "${APPLICATION_LABEL[a.status]}". Thirrja mbyllet ${left(days)}.` },
      [{ label: "Aplikim i nisur, por i padorëzuar", points: 40 }, { label: `Thirrja mbyllet ${left(days)}`, points: (21 - days) * 2 }]));
  }
  for (const r of b.requests) {
    const days = daysBetween(r.createdAt, now);
    out.push(action({ key: `r${r.id}`, kind: "REQUEST", refId: r.id, business, title: `Përgjigju kërkesës: ${r.service}`, detail: r.message },
      [{ label: "Klienti pret përgjigje", points: 45 }, { label: `Kërkesa u dërgua ${ago(days)}`, points: Math.min(days * 5, 25) }]));
  }
  if (b.waiting) {
    const days = daysBetween(b.waiting.createdAt, now);
    out.push(action({ key: `m${b.id}`, kind: "MESSAGE", refId: null, business, title: "Përgjigju mesazhit në portal", detail: b.waiting.text },
      [{ label: "Klienti pret përgjigje", points: 45 }, { label: `Mesazhi erdhi ${ago(days)}`, points: Math.min(days * 5, 25) }]));
  }
  if (b.stage === "LOST") return out;

  const quiet = b.lastContactAt ? daysBetween(b.lastContactAt, now) : null;
  // Një detyrë e planifikuar do të thotë se dikush e ka marrë përsipër; mos e kujto dy herë.
  if (b.hasPlannedTask) return out;
  const fit = b.fits.find((f) => !b.applications.some((a) => a.grantId === f.grantId));
  if (fit && !b.unsubscribed && (quiet === null || quiet >= 3)) {
    const days = daysBetween(now, fit.deadline);
    out.push(action({ key: `o${b.id}-${fit.grantId}`, kind: "OPPORTUNITY", refId: fit.grantId, business, title: `Ofroji thirrjen: ${fit.title}`, detail: `I plotëson të gjitha kriteret dhe ende nuk ka aplikuar. Thirrja mbyllet ${left(days)}.` },
      [{ label: "I plotëson kriteret, pa aplikim", points: 25 }, { label: `Thirrja mbyllet ${left(days)}`, points: Math.max(0, 30 - days) }, { label: "Investimi është brenda shumës së grantit", points: fit.match.amountFits ? 15 : 0 }]));
  }
  const age = daysBetween(b.createdAt, now);
  if (quiet === null && b.stage === "NEW" && age >= 1)
    out.push(action({ key: `f${b.id}`, kind: "FIRST_CONTACT", refId: null, business, title: "Bëje kontaktin e parë", detail: `U regjistrua ${ago(age)}. Burimi: ${SOURCE_LABEL[b.source]}.` },
      [{ label: "Askush nuk e ka kontaktuar ende", points: 30 }, { label: `U regjistrua ${ago(age)}`, points: Math.min(age * 4, 20) }]));
  if (quiet !== null && quiet >= 7 && ["CONTACTED", "MEETING", "OFFER"].includes(b.stage))
    out.push(action({ key: `s${b.id}`, kind: "SILENCE", refId: null, business, title: "Rifillo bisedën", detail: `Komunikimi i fundit ishte ${ago(quiet)}. Faza: ${STAGE_LABEL[b.stage]}.` },
      [{ label: "Bisedë e lënë në mes", points: 20 }, { label: `${quiet} ditë pa komunikim`, points: Math.min(quiet, 25) }, { label: `Faza "${STAGE_LABEL[b.stage]}" është afër kontratës`, points: b.stage === "OFFER" ? 15 : b.stage === "MEETING" ? 8 : 0 }]));
  return out;
}

/** Një rresht për biznes: veprimi më i ngutshëm del i pari, të tjerët përmenden te `also`. */
export function workQueue(subjects: Subject[], late: LateTask[], now: Date) {
  const all = [
    ...subjects.flatMap((b) => forBusiness(b, now)),
    ...late.map((t) => {
      const days = daysBetween(t.dueAt, now);
      return action({ key: `t${t.id}`, kind: "TASK", refId: t.id, business: t.business, title: t.title, detail: `Afati ishte ${ago(days)}. Përgjegjës: ${t.assignee}.` },
        [{ label: "Detyrë e premtuar, por e papërfunduar", points: 50 }, { label: `Afati ishte ${ago(days)}`, points: Math.min(days * 5, 25) }]);
    }),
  ].sort((a, b) => b.score - a.score || a.key.localeCompare(b.key));
  const rows = new Map<string, Action & { also: string[] }>();
  for (const a of all) {
    const key = a.business ? `b${a.business.id}` : a.key;
    const first = rows.get(key);
    if (first) first.also.push(a.title); else rows.set(key, { ...a, also: [] });
  }
  return [...rows.values()];
}
