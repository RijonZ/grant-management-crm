import { SIZE_LABEL, SOURCE_LABEL, STAGE_LABEL, STATUS_LABEL } from "./labels.ts";

const text = (v: unknown) => (v === null || v === "" ? "–" : String(v));
const from = (labels: Record<string, string>) => (v: unknown) => labels[String(v)] ?? text(v);
const yesNo = (v: unknown) => (v ? "po" : "jo");
const list = (v: unknown) => (Array.isArray(v) && v.length ? v.join(", ") : "–");
const same = (a: unknown, b: unknown) => a === b || (Array.isArray(a) && Array.isArray(b) && [...a].sort().join() === [...b].sort().join());
const FIELDS: Record<string, [label: string, format: (v: unknown) => string]> = {
  stage: ["Faza", from(STAGE_LABEL)], status: ["Statusi", from(STATUS_LABEL)], name: ["Emri", text], nui: ["NUI", text],
  sector: ["Sektori", text], municipality: ["Komuna", text], size: ["Madhësia", from(SIZE_LABEL)], source: ["Burimi", from(SOURCE_LABEL)],
  activity: ["Aktiviteti", text], investmentNeed: ["Nevoja", text], investmentAmount: ["Investimi", (v) => (v === null ? "–" : `${v} €`)],
  interests: ["Interesimet", list], unsubscribed: ["Çregjistruar nga marketingu", yesNo], shareWithPartner: ["Qasja e partnerit", yesNo], owner: ["Përgjegjës", text],
};

/** Përshkruan vetëm fushat që ndryshojnë vërtet, p.sh. "Sektori: TIK → Tregti". Bosh = asnjë ndryshim. */
export const describeChanges = (before: Record<string, unknown>, after: Record<string, unknown>) =>
  Object.entries(FIELDS)
    .filter(([key]) => after[key] !== undefined && !same(after[key], before[key]))
    .map(([key, [label, format]]) => `${label}: ${format(before[key])} → ${format(after[key])}`)
    .join("; ");
