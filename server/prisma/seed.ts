// Të dhëna krejtësisht fiktive për demonstrim. Fshin çdo gjë dhe e rikthen gjendjen fillestare.
import type { ActivityType, BusinessSize, Source, Stage } from "@prisma/client";
import bcrypt from "bcryptjs";
import { config } from "../src/config.ts";
import { db } from "../src/repositories/db.ts";

if (!/@(localhost|127\.0\.0\.1):/.test(config.DATABASE_URL)) throw new Error("Seed lejohet vetëm në databazën lokale.");

const day = 86_400_000;
const at = (days: number, hour = 10) => { const d = new Date(Date.now() + days * day); d.setHours(hour, 0, 0, 0); return d; };

await db.$executeRaw`TRUNCATE "User","Partner","Business","Contact","Activity","Task","Grant","Application","ServiceRequest" RESTART IDENTITY CASCADE`;

const passwordHash = await bcrypt.hash("Demo2026!", 10);
const user = (name: string, email: string, role: any, extra = {}) => db.user.create({ data: { name, email, role, passwordHash, ...extra } });

await user("Super Administrator", "super@demo.test", "SUPER_ADMIN");
const admin = await user("Arta Demo", "admin@demo.test", "ADMIN");
const blerim = await user("Blerim Demo", "konsulent@demo.test", "CONSULTANT");
const drita = await user("Drita Demo", "drita@demo.test", "CONSULTANT");
const staff = [blerim, drita, admin];

const partners = [
  await db.partner.create({ data: { name: "Kontabiliteti Demo Plus", category: "Kontabilist", code: "KONTAB24" } }),
  await db.partner.create({ data: { name: "AgroMakina Demo", category: "Furnitor makinerish", code: "AGRO24" } }),
];
await user("Partneri Demo", "partner@demo.test", "PARTNER", { partnerId: partners[0].id });
await user("Partneri Agro", "agro@demo.test", "PARTNER", { partnerId: partners[1].id });

type Row = [name: string, sector: string, municipality: string, activity: string, size: BusinessSize, stage: Stage, source: Source, need: string, amount: number | null, daysAgo: number, partner?: 0 | 1];
const rows: Row[] = [
  ["Ferma e Gjelbër", "Bujqësi", "Rahovec", "Kultivim i rrushit dhe pemëve", "SMALL", "CONTRACTED", "PARTNER", "Sistem ujitjeje dhe depo ftohëse", 45000, 52, 0],
  ["Qumështorja Lugina", "Bujqësi", "Podujevë", "Përpunim i qumështit", "MEDIUM", "OFFER", "PARTNER", "Linjë e re paketimi", 120000, 40, 1],
  ["Mjedra Kosova Demo", "Bujqësi", "Suharekë", "Prodhim i mjedrës", "MICRO", "MEETING", "PARTNER", "Serë dhe rrjete mbrojtëse", 18000, 25, 1],
  ["DruForm", "Prodhim", "Ferizaj", "Prodhim i mobiljeve", "SMALL", "CONTRACTED", "RECOMMENDATION", "Makineri CNC", 85000, 61],
  ["MetalPro Demo", "Prodhim", "Mitrovicë", "Konstruksione metalike", "MEDIUM", "OFFER", "PHONE", "Zgjerim i punishtes", 150000, 33],
  ["Tekstil Dukagjini", "Prodhim", "Pejë", "Qepje e uniformave", "SMALL", "CONTACTED", "CAMPAIGN", "Makina qepëse industriale", 32000, 14],
  ["PlastPack", "Prodhim", "Gjilan", "Ambalazhe plastike", "MEDIUM", "NEW", "WEB", "Panele solare", 95000, 4],
  ["KodLab", "TIK", "Prishtinë", "Zhvillim softueri", "SMALL", "CONTRACTED", "SOCIAL", "Zhvillim produkti dhe trajnime", 40000, 47],
  ["Pikseli Studio", "TIK", "Prishtinë", "Dizajn dhe marketing digjital", "MICRO", "MEETING", "SOCIAL", "Pajisje kompjuterike", 12000, 19],
  ["DataNis", "TIK", "Prizren", "Analizë e të dhënave", "MICRO", "NEW", "PARTNER", "Certifikim ISO", 9000, 3, 0],
  ["NdërtoMirë", "Ndërtim", "Lipjan", "Ndërtim objektesh banimi", "MEDIUM", "CONTACTED", "PHONE", "Makineri ndërtimi", 200000, 16],
  ["Izolimi Pro", "Ndërtim", "Vushtrri", "Izolim termik", "SMALL", "NEW", "SMS", "", null, 5],
  ["Market Drini", "Tregti", "Prizren", "Shitje me pakicë", "SMALL", "CONTACTED", "CAMPAIGN", "Frigoriferë me efikasitet energjie", 28000, 21],
  ["AutoPjesë Demo", "Tregti", "Gjakovë", "Pjesë këmbimi për vetura", "MICRO", "LOST", "PHONE", "", null, 44],
  ["Hotel Rugova Demo", "Turizëm", "Pejë", "Akomodim dhe restorant", "SMALL", "OFFER", "RECOMMENDATION", "Renovim i dhomave", 70000, 29],
  ["Bujtina Sharri", "Turizëm", "Prizren", "Turizëm malor", "MICRO", "MEETING", "PARTNER", "Shtigje dhe bujtinë e re", 25000, 12, 0],
  ["Klinika Dentare Demo", "Shërbime", "Gjilan", "Shërbime stomatologjike", "MICRO", "CONTACTED", "SOCIAL", "Pajisje mjekësore", 30000, 9],
  ["LogjiTrans", "Shërbime", "Ferizaj", "Transport dhe logjistikë", "MEDIUM", "LOST", "CAMPAIGN", "Kamionë elektrikë", 180000, 55],
  ["Pastrimi Eko", "Shërbime", "Prishtinë", "Pastrim industrial", "SMALL", "NEW", "WEB", "", null, 1],
  ["Bletari Demo", "Bujqësi", "Gjakovë", "Prodhim i mjaltit", "MICRO", "NEW", "PARTNER", "Koshere dhe laborator i vogël", 15000, 2, 0],
];
const talk: [ActivityType, string][] = [
  ["CALL", "Bisedë telefonike për nevojat e biznesit dhe planet për këtë vit."],
  ["EMAIL", "U dërgua prezantimi i shërbimeve dhe lista e dokumenteve."],
  ["MEETING", "Takim në zyrë: u diskutua buxheti dhe afatet."],
  ["VIBER", "Klienti konfirmoi interesimin dhe kërkoi ofertë."],
  ["NOTE", "Duhet verifikuar bilanci i vitit të kaluar."],
];
const names = ["Agron", "Besa", "Driton", "Elira", "Fatmir", "Gresa", "Ilir", "Jeta", "Kushtrim", "Liridona"];
const depth: Record<Stage, number> = { NEW: 0, CONTACTED: 1, MEETING: 3, OFFER: 4, CONTRACTED: 5, LOST: 2 };

// Disa biseda lihen qëllimisht pa vazhdim, që radha e punës dhe faqja e shitjeve të kenë çfarë të tregojnë.
const SILENT: Record<string, number> = { "Hotel Rugova Demo": 17, "Qumështorja Lugina": 32, "Market Drini": 15 };

// Kanali ku nisi biseda, për bizneset që erdhën nga rrjetet sociale.
const FIRST_TALK: Record<string, ActivityType> = { KodLab: "LINKEDIN", "Pikseli Studio": "INSTAGRAM", "Klinika Dentare Demo": "MESSENGER" };
const FIRST_TEXT = "Shkroi për të pyetur cilat grante janë të hapura.";
/** Interesimet sipas profilit, që filtri të ketë çfarë të ndajë. */
const interestsOf = (sector: string, amount: number | null) => [
  ...(amount ? ["Grante"] : ["Konsulencë"]), ...((amount ?? 0) >= 40000 ? ["Investime"] : []), ...((amount ?? 0) >= 100000 ? ["Financim"] : []), ...(sector === "TIK" ? ["Trajnime"] : []),
];

const businesses: { id: number; name: string }[] = [];
for (const [i, r] of rows.entries()) {
  const [name, sector, municipality, activity, size, stage, source, investmentNeed, investmentAmount, daysAgo, partner] = r;
  const owner = staff[i % 3];
  const steps = depth[stage];
  const gap = SILENT[name] ? (daysAgo - SILENT[name]) / steps : daysAgo / (steps + 1);
  businesses.push(await db.business.create({
    data: {
      name, sector, municipality, activity, size, stage, source, investmentNeed, investmentAmount, interests: interestsOf(sector, investmentAmount),
      nui: String(990000101 + i), createdAt: at(-daysAgo),
      status: stage === "CONTRACTED" ? "ACTIVE" : stage === "LOST" ? "INACTIVE" : "POTENTIAL",
      ownerId: owner.id, referredById: partner == null ? null : partners[partner].id,
      unsubscribed: name === "Market Drini",
      contacts: { create: [{ name: `${names[i % 10]} Demo`, position: "Pronar/e", phone: `+383 44 000 ${100 + i}`, email: `kontakt${i + 1}@demo.test` }] },
      activities: {
        create: [
          { type: "SYSTEM" as const, summary: "Biznesi u regjistrua", createdAt: at(-daysAgo) },
          ...talk.slice(0, steps).map(([type, summary], k) => ({
            ...(k === 0 && FIRST_TALK[name] ? { type: FIRST_TALK[name], summary: FIRST_TEXT } : { type, summary }), userId: owner.id, createdAt: at(-daysAgo + (k + 1) * gap, 9 + k),
          })),
        ],
      },
    },
  }));
}
const biz = (name: string) => businesses.find((b) => b.name === name)!.id;

const client = await user("Klienti Demo", "klient@demo.test", "CLIENT", { businessId: biz("Ferma e Gjelbër") });

await db.contact.create({ data: { name: "Mimoza Demo", position: "Financa", phone: "+383 44 000 200", email: "financa@demo.test", businessId: biz("Ferma e Gjelbër") } });
await db.activity.createMany({
  data: [
    { type: "PORTAL", userId: client.id, summary: "Përshëndetje! Cilat dokumente na duhen për dosjen e depos ftohëse?", businessId: biz("Ferma e Gjelbër"), createdAt: at(-2, 9) },
    { type: "PORTAL", userId: blerim.id, summary: "Bilanci i vitit të kaluar, certifikata e biznesit dhe dy oferta nga furnitorët.", businessId: biz("Ferma e Gjelbër"), createdAt: at(-2, 11) },
    { type: "PORTAL", userId: client.id, summary: "Ofertat i kam gati. A mjafton bilanci nga kontabilisti?", businessId: biz("Ferma e Gjelbër"), createdAt: at(-1, 15) },
  ],
});

// Një nga një, që ID-të të jenë të njëjta në çdo rikthim.
const grants: { id: number }[] = [];
for (const data of [
  { title: "Mbështetje për modernizimin e fermave", institution: "Fondi Demo për Bujqësi", description: "Bashkëfinancim për ujitje, depo ftohëse dhe makineri bujqësore.", sectors: ["Bujqësi"], municipalities: [], sizes: ["MICRO", "SMALL"], minAmount: 10000, maxAmount: 60000, deadline: at(18, 16) },
  { title: "Digjitalizimi i ndërmarrjeve", institution: "Agjencia Demo për Inovacion", description: "Grante për softuer, pajisje dhe trajnim të stafit.", sectors: ["TIK", "Shërbime", "Tregti"], municipalities: [], sizes: ["MICRO", "SMALL", "MEDIUM"], minAmount: 5000, maxAmount: 50000, deadline: at(9, 16) },
  { title: "Efiçienca e energjisë për NVM", institution: "Fondi Demo i Gjelbër", description: "Subvencion për panele solare, izolim dhe pajisje efikase.", sectors: [], municipalities: [], sizes: ["SMALL", "MEDIUM"], minAmount: 20000, maxAmount: 150000, deadline: at(35, 16) },
  { title: "Zhvillimi i turizmit malor", institution: "Programi Demo Rajonal", description: "Investime në akomodim dhe infrastrukturë turistike.", sectors: ["Turizëm"], municipalities: ["Pejë", "Prizren", "Gjakovë"], sizes: ["MICRO", "SMALL"], minAmount: 10000, maxAmount: 80000, deadline: at(26, 16) },
  { title: "Rritja e kapaciteteve prodhuese", institution: "Ministria Demo e Industrisë", description: "Blerje e makinerive për ndërmarrjet prodhuese.", sectors: ["Prodhim"], municipalities: [], sizes: ["SMALL", "MEDIUM"], minAmount: 30000, maxAmount: 200000, deadline: at(48, 16) },
  { title: "Vetëpunësimi 2026", institution: "Programi Demo për Punësim", description: "Thirrje e mbyllur, e ruajtur për arkiv.", sectors: [], municipalities: [], sizes: ["MICRO"], minAmount: 3000, maxAmount: 10000, deadline: at(-12, 16) },
]) grants.push(await db.grant.create({ data: data as any }));
const [agro, digital, energy, , production] = grants;

await db.application.createMany({
  data: [
    { businessId: biz("Ferma e Gjelbër"), grantId: agro.id, status: "PREPARING" },
    { businessId: biz("KodLab"), grantId: digital.id, status: "SUBMITTED" },
    { businessId: biz("DruForm"), grantId: production.id, status: "APPROVED" },
    { businessId: biz("DruForm"), grantId: energy.id, status: "INTERESTED" },
    { businessId: biz("Pikseli Studio"), grantId: digital.id, status: "INTERESTED" },
  ],
});
await db.serviceRequest.createMany({
  data: [
    { businessId: biz("Ferma e Gjelbër"), service: "Plan biznesi", message: "Na duhet plan biznesi për depon ftohëse.", status: "IN_PROGRESS", createdAt: at(-6) },
    { businessId: biz("KodLab"), service: "Konsulencë financiare", message: "Dëshirojmë këshillë për strukturën e buxhetit.", createdAt: at(-1) },
  ],
});
await db.task.createMany({
  data: [
    { title: "Telefono për dokumentet e bilancit", type: "FOLLOW_UP", dueAt: at(-1, 11), businessId: biz("Qumështorja Lugina"), assigneeId: drita.id },
    { title: "Dërgo ofertën e përditësuar", type: "TASK", dueAt: at(-2, 14), businessId: biz("MetalPro Demo"), assigneeId: blerim.id },
    { title: "Takim për buxhetin e projektit", type: "MEETING", dueAt: at(0, 23), businessId: biz("Pikseli Studio"), assigneeId: blerim.id },
    { title: "Përgatit dosjen e aplikimit", type: "TASK", dueAt: at(3, 12), businessId: biz("Ferma e Gjelbër"), assigneeId: blerim.id },
    { title: "Vizitë në terren", type: "MEETING", dueAt: at(5, 10), businessId: biz("Mjedra Kosova Demo"), assigneeId: admin.id },
    { title: "Kontakti i parë", type: "FOLLOW_UP", dueAt: at(1, 9), businessId: biz("PlastPack"), assigneeId: blerim.id },
    { title: "Kontrollo kriteret e thirrjes së energjisë", type: "TASK", dueAt: at(8, 13), assigneeId: admin.id },
    { title: "Mblidh ofertat e furnitorëve", type: "TASK", dueAt: at(-7, 13), done: true, businessId: biz("DruForm"), assigneeId: blerim.id },
  ],
});
await db.notification.createMany({
  data: [
    { userId: client.id, title: "Statusi i aplikimit ndryshoi", body: "Mbështetje për modernizimin e fermave: Në përgatitje.", createdAt: at(-3) },
    { userId: admin.id, title: "Referim i ri", body: "Bletari Demo u referua nga një partner.", businessId: biz("Bletari Demo"), createdAt: at(-2), readAt: at(-1) },
    { userId: admin.id, title: "Kërkesë e re nga klienti", body: "Konsulencë financiare: Dëshirojmë këshillë për strukturën e buxhetit.", businessId: biz("KodLab"), createdAt: at(-1) },
  ],
});
console.log(`Gati: ${businesses.length} biznese, 6 thirrje. Fjalëkalimi i llogarive demo: Demo2026!`);
await db.$disconnect();
