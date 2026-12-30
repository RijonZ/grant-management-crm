import type { Business, Contact, Grant, Options } from "../types";
import raw from "./data.json";

/**
 * Zëvendëson serverin në versionin demonstrues (`vite --mode demo`). Leximet vijnë nga data.json,
 * që krijohet me `npm run demo:data`; ndryshimet refuzohen me një mesazh të qartë.
 */
const READ_ONLY = "Ky është version demonstrues: ndryshimet nuk ruhen.";
const SESSION = "crm:demo";
const DAY = 86_400_000;

type Json = Record<string, unknown>;
type Row = Business & { cells: unknown[] };
type Snapshot = {
  options: Options; businesses: { total: number; pageSize: number; items: Row[] } & Json; staff: Json; roles: Record<string, Json>;
};

const midnight = (v?: string) => { const d = v ? new Date(v) : new Date(); return d.setHours(0, 0, 0, 0); };
const days = Math.round((midnight() - midnight(raw.takenAt)) / DAY);
const pad = (n: number) => String(n).padStart(2, "0");
/** Datat lëvizin me aq ditë sa kanë kaluar, që afatet dhe "sot" të mbeten të sakta sa herë që hapet faqja. */
const fresh = JSON.parse(JSON.stringify(raw), (_key, v) => {
  if (typeof v !== "string" || !days) return v;
  if (/^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(v)) { const d = new Date(v); d.setDate(d.getDate() + days); return d.toISOString(); }
  if (/^\d{4}-\d\d-\d\d$/.test(v)) { const d = new Date(`${v}T12:00:00`); d.setDate(d.getDate() + days); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
  return v.replace(/\b(\d{1,2})\.(\d{1,2})\.(20\d\d)\b/g, (_m, d, m, y) => { const t = new Date(+y, +m - 1, +d + days); return `${t.getDate()}.${t.getMonth() + 1}.${t.getFullYear()}`; });
}) as Snapshot;

const allows = (list: string[], v: string) => !list.length || list.includes(v);
type Criteria = Pick<Grant, "sectors" | "municipalities" | "sizes" | "minAmount" | "maxAmount">;
const eligible = (b: Pick<Business, "sector" | "municipality" | "size">, g: Criteria) => allows(g.sectors, b.sector) && allows(g.municipalities, b.municipality) && allows(g.sizes, b.size);

/** I njëjti kontroll publik si në server: cilat thirrje të hapura i përshtaten profilit. */
function check(q: URLSearchParams) {
  const profile = { sector: q.get("sector") ?? "", municipality: q.get("municipality") ?? "", size: q.get("size") ?? "" };
  const open = (fresh.staff["/crm/grants"] as Grant[]).filter((g) => new Date(g.deadline) > new Date()).sort((a, b) => a.deadline.localeCompare(b.deadline));
  return { open: open.length, calls: open.filter((g) => eligible(profile, g)) };
}

function search(q: URLSearchParams) {
  const { items, pageSize, ...rest } = fresh.businesses;
  const text = (q.get("q") ?? "").trim().toLowerCase();
  const found = items.filter((b) => (["sector", "municipality", "size", "status"] as const).every((k) => !q.get(k) || b[k] === q.get(k))
    && (!q.get("interest") || b.interests.includes(q.get("interest")!))
    && (!text || [b.name, b.nui, b.activity, ...(fresh.staff[`/crm/businesses/${b.id}`] as { contacts: Contact[] }).contacts.map((c) => c.name)].some((v) => v.toLowerCase().includes(text))));
  const start = (Number(q.get("page") ?? 1) - 1) * pageSize;
  return { ...rest, pageSize, total: found.length, items: found.slice(start, start + pageSize) };
}

function preview(g: Criteria) {
  const all = fresh.businesses.items.filter((b) => b.status !== "INACTIVE"), fit = all.filter((b) => eligible(b, g));
  return { total: all.length, eligible: fit.length, amountFits: fit.filter((b) => b.investmentAmount != null && b.investmentAmount >= g.minAmount && b.investmentAmount <= g.maxAmount).length };
}

function read(path: string, query: URLSearchParams, own?: Json) {
  if (path === "/auth/options") return fresh.options;
  if (path === "/check") return check(query);
  if (!own) throw new Error("Nuk je i kyçur.");
  if (path in own) return own[path];
  if ("/crm/today" in own) {
    if (path === "/crm/businesses") return search(query);
    if (path === "/crm/businesses/export") throw new Error("Eksportimi punon vetëm në sistemin e plotë.");
    if (path in fresh.staff) return fresh.staff[path];
  }
  throw new Error("Nuk u gjet.");
}

export function demoRequest(url: string, method: string, body?: unknown): Response {
  const [path, query] = url.split("?");
  const email = sessionStorage.getItem(SESSION) ?? "", own = fresh.roles[email];
  if (method === "GET") return Response.json(read(path, new URLSearchParams(query), own));
  if (path === "/auth/login") {
    const next = (body as { email: string }).email.trim().toLowerCase();
    if (!(next in fresh.roles)) throw new Error("Në versionin demonstrues hyhet duke zgjedhur një nga katër rolet më sipër.");
    sessionStorage.setItem(SESSION, next);
    return Response.json({ ok: true });
  }
  if (path === "/auth/logout") { sessionStorage.removeItem(SESSION); return Response.json({ ok: true }); }
  if (path === "/crm/grants/preview" && own) return Response.json(preview(body as Criteria));
  if (path === "/notifications/read" && own) {
    const list = own["/notifications"] as { unread: number; items: { readAt: string | null }[] };
    own["/notifications"] = { unread: 0, items: list.items.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })) };
    return Response.json({ ok: true });
  }
  throw new Error(READ_ONLY);
}
