import assert from "node:assert/strict";
import { test } from "node:test";
import { matchGrant, sieve } from "../src/domain/matching.ts";
import { deadlineReminders } from "../src/domain/reminders.ts";
import { workQueue, type Subject } from "../src/domain/priority.ts";

const now = new Date(2026, 5, 15, 12);
const day = (n: number) => new Date(2026, 5, 15 + n, 12);
const base: Subject = { id: 1, name: "Prova", stage: "OFFER", source: "PHONE", unsubscribed: false, createdAt: day(-40), lastContactAt: day(-10), hasPlannedTask: false, applications: [], requests: [], waiting: null, fits: [] };
const grant = { sectors: ["TIK"], municipalities: [], sizes: [], minAmount: 1000, maxAmount: 9000 };
const profile = { sector: "TIK", municipality: "Pejë", size: "MICRO", investmentAmount: 5000 } as const;
const fit = { grantId: 7, title: "Thirrja", deadline: day(9), match: matchGrant(profile, grant) };

test("pikët janë shuma e arsyeve që shfaqen", () => {
  for (const a of workQueue([{ ...base, fits: [fit] }], [], now)) assert.equal(a.score, a.why.reduce((s, r) => s + r.points, 0));
});
test("një rresht për biznes: më i ngutshmi del i pari, tjetri përmendet", () => {
  const late = { id: 3, title: "Dërgo ofertën", dueAt: day(-2), assignee: "Arta", business: { id: 1, name: "Prova" } };
  const queue = workQueue([base], [late], now);
  assert.equal(queue.length, 1);
  assert.deepEqual([queue[0].kind, queue[0].score, queue[0].also], ["TASK", 60, ["Rifillo bisedën"]]);
});
test("detyra e planifikuar, çregjistrimi dhe biseda e freskët e heqin nga radha", () => {
  const b = { ...base, stage: "NEW" as const, fits: [fit] };
  assert.equal(workQueue([b], [], now)[0].kind, "OPPORTUNITY");
  assert.equal(workQueue([{ ...b, hasPlannedTask: true }], [], now).length, 0);
  assert.equal(workQueue([{ ...b, unsubscribed: true }], [], now).length, 0);
  assert.equal(workQueue([{ ...b, lastContactAt: day(-1) }], [], now).length, 0);
  assert.equal(workQueue([{ ...b, applications: [{ grantId: 7, title: "Thirrja", status: "SUBMITTED", deadline: day(9) }] }], [], now).length, 0);
});
test("sita tregon te cili kriter bie secili biznes", () => {
  const r = sieve([{ ...profile, id: 1, name: "A" }, { ...profile, id: 2, name: "B", sector: "Tregti" }, { ...profile, id: 3, name: "C", investmentAmount: 50 }], grant);
  assert.deepEqual([r.total, ...r.steps.map((s) => s.left)], [3, 2, 2, 2, 1]);
  assert.deepEqual([r.steps[0].dropped[0].name, r.steps[3].dropped[0].name], ["B", "C"]);
});
test("mesazhi pa përgjigje hyn në radhë edhe kur ka detyrë të planifikuar", () => {
  const [a] = workQueue([{ ...base, hasPlannedTask: true, waiting: { text: "Kur dorëzohet?", createdAt: day(-2) } }], [], now);
  assert.deepEqual([a.kind, a.score, a.detail], ["MESSAGE", 55, "Kur dorëzohet?"]);
});
test("rikujtimi del në tri hapa, me çelës që nuk përsëritet brenda hapit", () => {
  const at = (n: number) => deadlineReminders({ id: 4, title: "Thirrja", deadline: day(n) }, [1], [2], now);
  assert.deepEqual([at(22).length, at(-1).length], [0, 0]);
  assert.deepEqual([21, 7, 2, 0].map((n) => at(n)[0].key.split(":").at(-1)), ["21", "7", "2", "2"]);
  const on = (d: number) => deadlineReminders({ id: 4, title: "Thirrja", deadline: day(20) }, [1], [], day(d))[0];
  assert.equal(on(0).key, on(5).key);
  assert.notEqual(on(0).key, on(14).key);
  assert.equal(on(0).body, "Thirrja: dosja duhet dorëzuar deri më 5.7.2026.");
});
