type Labels = Record<string, string>;
export const ROLE: Labels = { SUPER_ADMIN: "Super Administrator", ADMIN: "Administrator", CONSULTANT: "Konsulent", CLIENT: "Klient", PARTNER: "Partner" };
export const SIZE: Labels = { MICRO: "Mikro", SMALL: "I vogël", MEDIUM: "I mesëm", LARGE: "I madh" };
export const STATUS: Labels = { POTENTIAL: "Potencial", ACTIVE: "Aktiv", INACTIVE: "Joaktiv" };
export const STAGE: Labels = { NEW: "I ri", CONTACTED: "Kontaktuar", MEETING: "Takim", OFFER: "Ofertë", CONTRACTED: "Kontraktuar", LOST: "Humbur" };
export const SOURCE: Labels = { PARTNER: "Partner", PHONE: "Telefonatë", SMS: "SMS", SOCIAL: "Rrjete sociale", CAMPAIGN: "Fushatë", RECOMMENDATION: "Rekomandim", IMPORT: "Importim", WEB: "Portali" };
export const CHANNEL: Labels = { CALL: "Telefonatë", EMAIL: "Email", SMS: "SMS", VIBER: "Viber", WHATSAPP: "WhatsApp", MESSENGER: "Messenger", INSTAGRAM: "Instagram", LINKEDIN: "LinkedIn", SOCIAL: "Rrjet tjetër social", MEETING: "Takim", NOTE: "Shënim" };
/** Emri i çdo aktiviteti. Mesazhet e portalit ruhen vetvetiu, prandaj nuk zgjidhen te CHANNEL. */
export const ACTIVITY: Labels = { ...CHANNEL, PORTAL: "Portali" };
export const TASK: Labels = { TASK: "Detyrë", MEETING: "Takim", FOLLOW_UP: "Ndjekje" };
export const APPLICATION: Labels = { INTERESTED: "I interesuar", PREPARING: "Në përgatitje", SUBMITTED: "Dorëzuar", APPROVED: "Aprovuar", REJECTED: "Refuzuar" };
export const REQUEST: Labels = { NEW: "E re", IN_PROGRESS: "Në proces", DONE: "Përfunduar" };
export const REFERRAL: Labels = { REGISTERED: "Regjistruar", IN_PROGRESS: "Në proces", CLIENT: "Klient", CLOSED: "Mbyllur" };

export type Tone = "neutral" | "blue" | "green" | "amber" | "red";
const TONES: Record<string, Tone> = {
  ACTIVE: "green", APPROVED: "green", CONTRACTED: "green", CLIENT: "green", DONE: "green",
  POTENTIAL: "blue", SUBMITTED: "blue", OFFER: "blue", IN_PROGRESS: "blue",
  PREPARING: "amber", NEW: "amber", REJECTED: "red", LOST: "red",
};
export const tone = (key: string): Tone => TONES[key] ?? "neutral";

const MONTHS = ["jan", "shk", "mar", "pri", "maj", "qer", "korr", "gush", "sht", "tet", "nën", "dhj"];
export const date = (v: string) => { const d = new Date(v); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
export const shortDate = (v: string) => { const d = new Date(v); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; };
export const time = (v: string) => { const d = new Date(v); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
const DAYS = ["E diel", "E hënë", "E martë", "E mërkurë", "E enjte", "E premte", "E shtunë"];
export const weekday = (v: Date) => DAYS[v.getDay()];
/** "1 biznes", "3 biznese". */
export const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export const euro = (n: number | null) => (n == null ? "–" : `${String(n).replace(/\B(?=(\d{3})+$)/g, ".")}\u00a0€`);
/** Ditë kalendarike nga sot; negative = ka kaluar. */
export function daysUntil(v: string) {
  const a = new Date(v), b = new Date();
  a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0);
  return Math.round((a.getTime() - b.getTime()) / 86_400_000);
}
export const deadline = (v: string) => {
  if (new Date(v) < new Date()) return "Mbyllur";
  const d = daysUntil(v);
  return d === 0 ? "Mbyllet sot" : d === 1 ? "Edhe 1 ditë" : `Edhe ${d} ditë`;
};
