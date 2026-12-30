export type Person = { id: number; name: string };
export type User = Person & { email: string; role: "SUPER_ADMIN" | "ADMIN" | "CONSULTANT" | "CLIENT" | "PARTNER" };
export type Options = { sectors: string[]; municipalities: string[]; services: string[]; interests: string[]; partnerCategories: string[] };
export type Match = {
  eligible: boolean; passed: number; amountFits: boolean; amountNote: string;
  checks: { label: string; ok: boolean; detail: string }[];
};
export type Business = {
  id: number; name: string; nui: string; sector: string; municipality: string; activity: string; size: string;
  status: string; stage: string; source: string; investmentNeed: string; investmentAmount: number | null; interests: string[];
  unsubscribed: boolean; lastContactAt?: string | null; owner: Person | null; referredBy: Person | null; createdAt: string;
};
export type Contact = Person & { position: string; phone: string; email: string };
export type Task = {
  id: number; title: string; type: string; dueAt: string; done: boolean; business: Person | null; assignee: Person;
};
export type Grant = {
  id: number; title: string; institution: string; description: string; sectors: string[]; municipalities: string[];
  sizes: string[]; minAmount: number; maxAmount: number; deadline: string;
};
export type ServiceRequest = { id: number; service: string; message: string; status: string; createdAt: string };
