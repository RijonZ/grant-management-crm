// Teste mbi databazën lokale të demos. Të dhënat që krijohen këtu fshihen në fund.
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { app } from "../src/app.ts";
import { db } from "../src/repositories/db.ts";
import { toCsv } from "../src/domain/csv.ts";
import { reminderService } from "../src/services/reminder.service.ts";
import { matchGrant } from "../src/domain/matching.ts";

let base = "";
let server: ReturnType<typeof app.listen>;
const NUIS = ["880000001", "880000002", "880000003", "880000004", "880000005", "880000006"];
async function cleanup() {
  await db.business.deleteMany({ where: { nui: { in: NUIS } } });
  await db.grant.deleteMany({ where: { title: { startsWith: "TEST " } } });
  await db.partner.deleteMany({ where: { name: { startsWith: "TEST " } } });
}

before(async () => {
  await cleanup();
  server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
});
after(async () => { await cleanup(); server.close(); await db.$disconnect(); });

async function call(path: string, cookie = "", method = "GET", body?: unknown, headers = {}) {
  const res = await fetch(base + path, { method, headers: { cookie, "content-type": "application/json", ...headers }, body: body ? JSON.stringify(body) : undefined });
  const setCookies = res.headers.getSetCookie();
  return { status: res.status, headers: res.headers, setCookies, cookie: setCookies.map((c) => c.split(";")[0]).join("; "), data: await res.json().catch(() => null) as any };
}
const login = async (who: string) => (await call("/auth/login", "", "POST", { email: `${who}@demo.test`, password: "Demo2026!" })).cookie;

test("përputhja kërkon sektorin, komunën dhe madhësinë", () => {
  const b = { sector: "Bujqësi", municipality: "Pejë", size: "MICRO", investmentAmount: 5000 } as const;
  const g = { sectors: ["Bujqësi"], municipalities: [], sizes: [], minAmount: 10000, maxAmount: 20000 };
  assert.equal(matchGrant(b, g).eligible, true);
  assert.equal(matchGrant(b, g).amountFits, false);
  assert.equal(matchGrant(b, { ...g, municipalities: ["Prizren"] }).eligible, false);
  assert.equal(matchGrant(b, { ...g, sectors: ["TIK"] }).passed, 2);
});

test("secili rol hyn vetëm në hapësirën e vet", async () => {
  const [staff, client, partner] = await Promise.all([login("konsulent"), login("klient"), login("partner")]);
  assert.equal((await call("/crm/businesses")).status, 401);
  for (const [cookie, ok] of [[staff, "/crm/businesses"], [client, "/client/overview"], [partner, "/partner/overview"]])
    for (const path of ["/crm/businesses", "/client/overview", "/partner/overview"])
      assert.equal((await call(path, cookie)).status, path === ok ? 200 : 403, path);
});

test("fjalëkalimi i gabuar refuzohet", async () => {
  assert.equal((await call("/auth/login", "", "POST", { email: "admin@demo.test", password: "gabim" })).status, 401);
});

test("klienti nuk sheh fazën apo historikun e brendshëm", async () => {
  const { data } = await call("/client/overview", await login("klient"));
  for (const key of ["stage", "activities", "tasks", "source"]) assert.equal(key in data.business, false, key);
});

test("lidhja e referimit: partneri sheh detaje vetëm pas autorizimit", async () => {
  const reg = await call("/auth/register", "", "POST", {
    businessName: "Test Referimi", nui: NUIS[0], sector: "TIK", municipality: "Prishtinë", size: "MICRO",
    name: "Test Klient", email: "test.referimi@demo.test", password: "Test12345", code: "kontab24",
  });
  assert.equal(reg.status, 201);
  const partner = await login("partner");
  const find = async (cookie: string) => (await call("/partner/overview", cookie)).data.referrals.find((r: any) => r.name === "Test Referimi");
  const hidden = await find(partner);
  assert.equal(hidden.details, null);
  assert.equal("stage" in hidden, false);
  await call("/client/profile", reg.cookie, "PATCH", { shareWithPartner: true });
  assert.equal((await find(partner)).details.sector, "TIK");
  assert.equal(await find(await login("agro")), undefined);
});

test("importi krijon, përditëson pa ndryshuar fazën dhe raporton gabimet", async () => {
  const [admin, staff] = await Promise.all([login("admin"), login("konsulent")]);
  const row = { name: "Test Import", nui: NUIS[1], sector: "Tregti", municipality: "Pejë", size: "SMALL" };
  assert.equal((await call("/crm/businesses/import", staff, "POST", { rows: [row] })).status, 403);
  const first = await call("/crm/businesses/import", admin, "POST", { rows: [row, row, { ...row, nui: "12" }] });
  assert.deepEqual([first.data.created, first.data.updated, first.data.errors.length], [1, 0, 2]);
  const { id } = await db.business.findUniqueOrThrow({ where: { nui: NUIS[1] } });
  await call(`/crm/businesses/${id}`, admin, "PATCH", { stage: "OFFER" });
  const second = await call("/crm/businesses/import", admin, "POST", { rows: [{ ...row, name: "Test Import 2" }] });
  assert.equal(second.data.updated, 1);
  const after = await db.business.findUniqueOrThrow({ where: { id } });
  assert.deepEqual([after.name, after.stage], ["Test Import 2", "OFFER"]);
});

test("ndryshimi i fazës ruhet në historik dhe ruan fushat e tjera", async () => {
  const staff = await login("konsulent");
  const { data: b } = await call("/crm/businesses", staff, "POST", {
    name: "Test Faza", nui: NUIS[2], sector: "TIK", municipality: "Pejë", size: "MICRO", source: "PHONE", activity: "Provë", investmentAmount: 7000,
  });
  const { data } = await call(`/crm/businesses/${b.id}`, staff, "PATCH", { stage: "CONTRACTED" });
  assert.deepEqual([data.status, data.activity, data.investmentAmount], ["ACTIVE", "Provë", 7000]);
  const detail = await call(`/crm/businesses/${b.id}`, staff);
  assert.match(detail.data.activities[0].summary, /I ri → Kontraktuar/);
});

test("konsulenti sheh vetëm detyrat e veta", async () => {
  const { data } = await call("/crm/tasks", await login("konsulent"));
  assert.ok(data.length > 0);
  assert.ok(data.every((t: any) => t.assignee.name === "Blerim Demo"));
});

const only = (cookie: string, name: string) => cookie.split("; ").find((c) => c.startsWith(`${name}=`))!;

test("access dhe refresh token janë të ndarë dhe httpOnly", async () => {
  const { setCookies, cookie } = await call("/auth/login", "", "POST", { email: "admin@demo.test", password: "Demo2026!" });
  assert.equal(setCookies.length, 2);
  assert.ok(setCookies.every((c) => /HttpOnly/i.test(c) && /SameSite=Lax/i.test(c)));
  // Refresh token nuk pranohet në vend të access token.
  const swapped = only(cookie, "crm_refresh").replace("crm_refresh", "crm_access");
  assert.equal((await call("/auth/me", swapped)).status, 401);
});

test("refresh token rinovohet dhe ripërdorimi i vonuar mbyll sesionin", async () => {
  const first = only(await login("admin"), "crm_refresh");
  const second = await call("/auth/refresh", first, "POST");
  assert.equal(second.status, 200);
  assert.equal((await call("/auth/me", second.cookie)).status, 200);
  // Dy skeda njëkohësisht: lejohet brenda afatit të shkurtër.
  assert.equal((await call("/auth/refresh", first, "POST")).status, 200);
  const { jti } = JSON.parse(Buffer.from(first.split(".")[1], "base64url").toString());
  await db.refreshToken.update({ where: { id: jti }, data: { rotatedAt: new Date(Date.now() - 60_000) } });
  assert.equal((await call("/auth/refresh", first, "POST")).status, 401);
  assert.equal((await call("/auth/refresh", second.cookie, "POST")).status, 401);
});

test("dalja e zhvlerëson refresh token", async () => {
  const cookie = await login("admin");
  assert.equal((await call("/auth/logout", cookie, "POST")).status, 200);
  assert.equal((await call("/auth/refresh", cookie, "POST")).status, 401);
});

test("CORS lejon vetëm origjinat e autorizuara", async () => {
  const ok = await call("/auth/options", "", "GET", undefined, { origin: "http://localhost:5173" });
  assert.equal(ok.headers.get("access-control-allow-origin"), "http://localhost:5173");
  const bad = await call("/auth/options", "", "GET", undefined, { origin: "https://keqdashes.example" });
  assert.deepEqual([bad.status, bad.headers.get("access-control-allow-origin")], [403, null]);
});

test("fjalëkalimet ruhen vetëm si hash dhe nuk dalin nga API", async () => {
  const users = await db.user.findMany({ select: { passwordHash: true } });
  assert.ok(users.every((u) => /^\$2[aby]\$\d\d\$/.test(u.passwordHash)));
  assert.equal("passwordHash" in (await call("/auth/me", await login("admin"))).data, false);
});

test("SQL injection trajtohet si tekst i zakonshëm", async () => {
  const staff = await login("konsulent");
  const before = await db.business.count();
  const attack = await call(`/crm/businesses?q=${encodeURIComponent(`' OR 1=1; DROP TABLE "Business"; --`)}`, staff);
  assert.deepEqual([attack.status, attack.data.total], [200, 0]);
  assert.equal(await db.business.count(), before);
  assert.equal((await call("/crm/businesses/1%20OR%201=1", staff)).status, 400);
  assert.equal((await call("/crm/businesses?q=%00", staff)).status, 400);
  assert.equal((await call("/auth/login", "", "POST", { email: "' OR '1'='1", password: "x" })).status, 401);
});

test("njoftimet, historiku dhe ndryshimi i grantit gjatë gjithë rrjedhës", async () => {
  const [admin, staff] = await Promise.all([login("admin"), login("konsulent")]);
  assert.equal((await call("/crm/partners", staff, "POST", {})).status, 403);
  const partner = await call("/crm/partners", admin, "POST", {
    name: "TEST Partneri", category: "Konsulent", contactName: "Test Partner", email: "test.partner@demo.test", password: "Partner123",
  });
  assert.equal(partner.status, 201);
  assert.equal("passwordHash" in partner.data, false);
  const partnerCookie = (await call("/auth/login", "", "POST", { email: "test.partner@demo.test", password: "Partner123" })).cookie;
  const client = (await call("/auth/register", "", "POST", {
    businessName: "Test Njoftimi", nui: NUIS[3], sector: "Turizëm", municipality: "Lipjan", size: "LARGE",
    name: "Test Klient", email: "test.njoftimi@demo.test", password: "Test12345", code: partner.data.code,
  })).cookie;
  const inbox = async (cookie: string) => (await call("/notifications", cookie)).data;
  assert.match((await inbox(admin)).items[0].body, /Test Njoftimi u regjistrua përmes TEST Partneri/);

  // Kriteret janë të tilla që asnjë klient demo të mos njoftohet nga testi.
  const grant = { title: "TEST Grant", institution: "Test", sectors: ["Turizëm"], municipalities: ["Lipjan"], sizes: ["LARGE"], minAmount: 1, maxAmount: 10, deadline: new Date(Date.now() + 86_400_000) };
  const created = await call("/crm/grants", staff, "POST", grant);
  const news = await inbox(client);
  assert.deepEqual([news.unread, news.items[0].title], [1, "Grant i ri për biznesin tënd"]);
  const edited = await call(`/crm/grants/${created.data.id}`, staff, "PUT", { ...grant, maxAmount: 99 });
  assert.equal(edited.data.maxAmount, 99);

  const { id } = await db.business.findUniqueOrThrow({ where: { nui: NUIS[3] } });
  await call(`/crm/grants/${created.data.id}/applications/${id}`, staff, "PUT", { status: "SUBMITTED" });
  await call(`/crm/businesses/${id}`, staff, "PATCH", { sector: "TIK", municipality: "Lipjan" });
  await call(`/crm/businesses/${id}`, staff, "PATCH", { sector: "TIK" });
  await call(`/crm/businesses/${id}`, staff, "PATCH", { stage: "CONTRACTED" });
  const history = (await call(`/crm/businesses/${id}`, staff)).data.activities.map((a: any) => a.summary);
  assert.deepEqual(history.slice(0, 3), [
    "Faza: I ri → Kontraktuar; Statusi: Potencial → Aktiv", "Sektori: Turizëm → TIK", 'Aplikimi "TEST Grant": Pa aplikim → Dorëzuar',
  ]);
  assert.equal((await inbox(partnerCookie)).items[0].body, "Test Njoftimi u bë klient.");

  const before = await inbox(client);
  assert.equal(before.unread, 2);
  await call("/notifications/read", client, "POST", { upToId: before.items[1].id });
  assert.equal((await inbox(client)).unread, 1);
});

test("eksporti respekton rolin dhe filtrat, dhe neutralizon formulat", async () => {
  const [admin, staff] = await Promise.all([login("admin"), login("konsulent")]);
  assert.equal((await call("/crm/businesses/export", staff)).status, 403);
  const res = await fetch(`${base}/crm/businesses/export?sector=TIK&municipality=Prizren`, { headers: { cookie: admin } });
  const csv = Buffer.from(await res.arrayBuffer()).toString("utf8");
  assert.match(res.headers.get("content-type")!, /text\/csv/);
  assert.ok(csv.startsWith("\uFEFFEmri,NUI,"));
  assert.match(csv, /DataNis/);
  assert.doesNotMatch(csv, /Ferma e Gjelbër/);
  assert.equal(toCsv([["=1+1", "+383 44 000", 'a"b', null]]), `\uFEFF'=1+1,+383 44 000,"a""b",\r\n`);
});

test("kontrolli publik jep vetëm thirrjet, dhe radha e punës është vetëm për stafin", async () => {
  const check = await call(`/check?${new URLSearchParams({ sector: "TIK", municipality: "Pejë", size: "MICRO" })}`);
  assert.equal(check.status, 200);
  assert.deepEqual(Object.keys(check.data), ["open", "calls"]);
  assert.ok(check.data.calls.length > 0);
  assert.equal((await call("/check?sector=X&municipality=Y&size=Z")).status, 400);
  assert.equal((await call("/crm/today")).status, 401);
  assert.equal((await call("/crm/today", await login("klient"))).status, 403);
  const { data } = await call("/crm/today", await login("admin"));
  const ids = data.queue.filter((a: any) => a.business).map((a: any) => a.business.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("zhvendosja e detyrës ruan rolin dhe refuzon ndryshimin bosh", async () => {
  const [admin, staff] = await Promise.all([login("admin"), login("konsulent")]);
  const { data: me } = await call("/auth/me", admin);
  const { data: task } = await call("/crm/tasks", admin, "POST", { title: "TEST zhvendosje", type: "TASK", dueAt: new Date(), assigneeId: me.id });
  try {
    const dueAt = new Date(Date.now() + 3 * 86_400_000).toISOString();
    assert.equal((await call(`/crm/tasks/${task.id}`, staff, "PATCH", { dueAt })).status, 404);
    assert.equal((await call(`/crm/tasks/${task.id}`, admin, "PATCH", {})).status, 400);
    assert.equal((await call(`/crm/tasks/${task.id}`, admin, "PATCH", { dueAt })).status, 200);
    assert.equal((await db.task.findUniqueOrThrow({ where: { id: task.id } })).dueAt.toISOString(), dueAt);
  } finally { await db.task.delete({ where: { id: task.id } }); }
});

const register = async (nui: string, email: string, extra = {}) => (await call("/auth/register", "", "POST", {
  businessName: `Test ${nui}`, nui, sector: "Turizëm", municipality: "Lipjan", size: "LARGE", name: "Test Klient", email, password: "Test12345", ...extra,
})).cookie;

test("klienti i ndryshon vetëm kontaktet e veta dhe i fundit nuk hiqet", async () => {
  const [mine, other, staff] = await Promise.all([register(NUIS[4], "test.kontakt1@demo.test"), register(NUIS[5], "test.kontakt2@demo.test"), login("konsulent")]);
  const list = async (cookie: string) => (await call("/client/overview", cookie)).data.contacts;
  const [first] = await list(mine);
  assert.equal((await call(`/client/contacts/${first.id}`, mine, "DELETE")).status, 400);
  const added = await call("/client/contacts", mine, "POST", { name: "Kontakt i Dytë", phone: "+383 44 111 222" });
  assert.equal(added.status, 201);
  const path = `/client/contacts/${added.data.id}`;
  assert.equal((await call(path, other, "PUT", { name: "I huaj" })).status, 404);
  assert.equal((await call(path, other, "DELETE")).status, 404);
  assert.equal((await call(path, mine, "PUT", { name: "Emër i Ri", email: "gabim" })).status, 400);
  assert.equal((await call(path, mine, "PUT", { name: "Emër i Ri" })).data.name, "Emër i Ri");
  assert.equal((await call(path, mine, "DELETE")).status, 200);
  assert.equal((await list(mine)).length, 1);
  const { id } = await db.business.findUniqueOrThrow({ where: { nui: NUIS[4] } });
  assert.match((await call(`/crm/businesses/${id}`, staff)).data.activities[0].summary, /u hoq kontakti Emër i Ri/);
});

test("biseda arrin te ana tjetër, njofton dhe nuk zbulon historikun e brendshëm", async () => {
  await db.business.deleteMany({ where: { nui: NUIS[4] } });
  const [client, partner, admin] = await Promise.all([register(NUIS[4], "test.biseda@demo.test"), login("partner"), login("admin")]);
  const { id } = await db.business.findUniqueOrThrow({ where: { nui: NUIS[4] } });
  const staffPath = `/crm/businesses/${id}/messages`;
  assert.deepEqual([(await call(staffPath, client)).status, (await call(staffPath, partner)).status, (await call("/client/messages", partner)).status], [403, 403, 403]);
  assert.equal((await call("/client/messages", client, "POST", { text: "   " })).status, 400);
  assert.equal((await call("/client/messages", client, "POST", { text: "Kur mbyllet thirrja?" })).status, 201);
  await call(`/crm/businesses/${id}/activities`, admin, "POST", { type: "NOTE", summary: "Shënim i brendshëm" });
  const inQueue = async () => (await call("/crm/today", admin)).data.queue.find((a: any) => a.business?.id === id && a.kind === "MESSAGE");
  assert.equal((await inQueue()).detail, "Kur mbyllet thirrja?");
  assert.equal((await call(staffPath, admin, "POST", { text: "Nesër." })).status, 201);
  assert.equal(await inQueue(), undefined);
  const { data } = await call("/client/messages", client);
  assert.deepEqual(data.messages.map((m: any) => [m.text, m.fromClient]), [["Kur mbyllet thirrja?", true], ["Nesër.", false]]);
  assert.equal((await call("/notifications", client)).data.items[0].body, "Nesër.");
  const silent = await db.business.findFirstOrThrow({ where: { users: { none: {} } } });
  assert.equal((await call(`/crm/businesses/${silent.id}/messages`, admin, "POST", { text: "Alo" })).status, 400);
});

test("rikujtimi për afatin dërgohet një herë dhe respekton çregjistrimin", async () => {
  await db.business.deleteMany({ where: { nui: { in: [NUIS[4], NUIS[5]] } } });
  const [open, quiet] = await Promise.all([register(NUIS[4], "test.afati1@demo.test"), register(NUIS[5], "test.afati2@demo.test")]);
  await db.business.update({ where: { nui: NUIS[5] }, data: { unsubscribed: true } });
  const deadline = new Date(Date.now() + 5 * 86_400_000);
  const grant = await db.grant.create({ data: { title: "TEST Afati", institution: "Test", description: "", sectors: ["Turizëm"], municipalities: ["Lipjan"], sizes: ["LARGE"], minAmount: 1, maxAmount: 10, deadline } });
  const about = async (cookie: string) => (await call("/notifications", cookie)).data.items.filter((n: any) => n.body.startsWith("TEST Afati:")).map((n: any) => n.title);
  await reminderService.run();
  await reminderService.run();
  assert.deepEqual([await about(open), await about(quiet)], [["Një thirrje mbyllet së shpejti"], []]);
  // Aplikimi i nisur kujtohet edhe pa marketing.
  const { id } = await db.business.findUniqueOrThrow({ where: { nui: NUIS[5] } });
  await db.application.create({ data: { businessId: id, grantId: grant.id, status: "PREPARING" } });
  await reminderService.run();
  assert.deepEqual(await about(quiet), ["Afati i aplikimit po afrohet"]);
});

test("interesimi filtrohet, ruhet në historik dhe importi pa kolonë nuk e prek", async () => {
  const admin = await login("admin");
  const row = { name: "Test Import", nui: NUIS[1], sector: "Tregti", municipality: "Pejë", size: "SMALL" };
  await call("/crm/businesses/import", admin, "POST", { rows: [{ ...row, interests: ["Trajnime"] }] });
  const { id } = await db.business.findUniqueOrThrow({ where: { nui: NUIS[1] } });
  const found = async (interest: string) => (await call(`/crm/businesses?q=${NUIS[1]}&interest=${encodeURIComponent(interest)}`, admin)).data.total;
  await call("/crm/businesses/import", admin, "POST", { rows: [row] });
  assert.deepEqual([await found("Trajnime"), await found("Financim")], [1, 0]);
  await call(`/crm/businesses/${id}`, admin, "PATCH", { interests: ["Financim", "Grante"] });
  assert.deepEqual([await found("Trajnime"), await found("Financim")], [0, 1]);
  assert.match((await call(`/crm/businesses/${id}`, admin)).data.activities[0].summary, /Interesimet: Trajnime → Financim, Grante/);
  assert.equal((await call("/crm/businesses?interest=Tjetër", admin)).status, 400);
  assert.equal((await call(`/crm/businesses/${id}/activities`, admin, "POST", { type: "LINKEDIN", summary: "Bisedë" })).status, 201);
  assert.equal((await call(`/crm/businesses/${id}/activities`, admin, "POST", { type: "PORTAL", summary: "Bisedë" })).status, 400);
});
