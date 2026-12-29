import { daysBetween } from "./priority.ts";

/** Sa ditë para mbylljes kujtohet klienti: tri herë për çdo thirrje, kurrë më shumë. */
const STEPS = [2, 7, 21];

export type Reminder = { key: string; title: string; body: string; businessIds: number[] };
type Call = { id: number; title: string; deadline: Date };

/**
 * Rikujtimet për një thirrje të hapur. `started` janë bizneset me aplikim të nisur e të padorëzuar,
 * `untouched` ato që i plotësojnë kriteret, por nuk kanë aplikuar.
 * `key` e lidh rikujtimin me afatin dhe hapin, që i njëjti të mos dërgohet dy herë.
 */
export function deadlineReminders(call: Call, started: number[], untouched: number[], now: Date): Reminder[] {
  const days = daysBetween(now, call.deadline);
  const step = STEPS.find((s) => days <= s);
  if (step === undefined || call.deadline < now) return [];
  const d = call.deadline;
  const date = `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
  const key = `afati:${call.id}:${date}:${step}`;
  return [
    { key, title: "Afati i aplikimit po afrohet", body: `${call.title}: dosja duhet dorëzuar deri më ${date}.`, businessIds: started },
    { key, title: "Një thirrje mbyllet së shpejti", body: `${call.title}: mund të shprehësh interesim deri më ${date}.`, businessIds: untouched },
  ].filter((r) => r.businessIds.length > 0);
}
