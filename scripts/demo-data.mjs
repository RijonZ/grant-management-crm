// Krijon client/src/demo/data.json: përgjigjet e vërteta të API-së, me të dhëna krejt fiktive.
// Përdor një databazë të përkohshme, prandaj databaza e punës nuk lexohet dhe nuk preket.
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";

process.loadEnvFile("server/.env");
const NAME = "grant_crm_demo_tmp", PORT = "4199", ROOT = `http://127.0.0.1:${PORT}/api`;
const url = new URL(process.env.DATABASE_URL);
url.pathname = `/${NAME}`;
const env = { ...process.env, DATABASE_URL: url.href, PORT };
const sql = (q) => execFileSync("docker", ["compose", "--env-file", "server/.env", "exec", "-T", "db", "sh", "-c", 'psql -v ON_ERROR_STOP=1 -q -U "$POSTGRES_USER" -d "$POSTGRES_DB"'], { input: q });
const node = (...args) => execFileSync(process.execPath, args, { cwd: "server", env, stdio: ["ignore", "ignore", "inherit"] });

async function as(email) {
  let cookie = "";
  if (email) {
    const res = await fetch(`${ROOT}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password: "Demo2026!" }) });
    if (!res.ok) throw new Error(`Kyçja dështoi: ${email}`);
    cookie = res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  }
  return async (path) => {
    const res = await fetch(ROOT + path, { headers: { cookie } });
    if (!res.ok) throw new Error(`${path}: ${res.status}`);
    return res.json();
  };
}
const collect = async (get, paths) => Object.fromEntries(await Promise.all(paths.map(async (p) => [p, await get(p)])));

let server;
sql(`DROP DATABASE IF EXISTS ${NAME};\nCREATE DATABASE ${NAME};`);
try {
  node("../node_modules/prisma/build/index.js", "migrate", "deploy");
  node("--import", "tsx", "prisma/seed.ts");
  server = spawn(process.execPath, ["--import", "tsx", "src/index.ts"], { cwd: "server", env, stdio: ["ignore", "ignore", "inherit"] });
  for (let i = 0; ; i++) {
    if (await fetch(`${ROOT}/auth/options`).then((r) => r.ok, () => false)) break;
    if (i > 60) throw new Error("Serveri i përkohshëm nuk u nis.");
    await new Promise((r) => setTimeout(r, 500));
  }
  await new Promise((r) => setTimeout(r, 1500)); // rikujtimet e afateve dërgohen sapo niset serveri

  const admin = await as("admin@demo.test"), consultant = await as("konsulent@demo.test");
  const first = await admin("/crm/businesses"), items = [...first.items];
  for (let page = 2; items.length < first.total; page++) items.push(...(await admin(`/crm/businesses?page=${page}`)).items);
  const grants = await admin("/crm/grants");
  const common = ["/crm/staff", "/crm/pipeline", "/crm/grants", "/crm/partners",
    ...items.flatMap((b) => [`/crm/businesses/${b.id}`, `/crm/businesses/${b.id}/messages`]), ...grants.map((g) => `/crm/grants/${g.id}`)];
  const staff = await collect(admin, common);
  if (!isDeepStrictEqual(staff, await collect(consultant, common))) throw new Error("Administratori dhe konsulenti nuk marrin të njëjtat të dhëna.");

  const own = ["/auth/me", "/notifications"], work = [...own, "/crm/today", "/crm/dashboard", "/crm/tasks"];
  const data = {
    takenAt: new Date().toISOString(),
    options: await (await as())("/auth/options"),
    businesses: { ...first, items },
    staff,
    roles: {
      "admin@demo.test": await collect(admin, work),
      "konsulent@demo.test": await collect(consultant, work),
      "klient@demo.test": await collect(await as("klient@demo.test"), [...own, "/client/overview", "/client/messages"]),
      "partner@demo.test": await collect(await as("partner@demo.test"), [...own, "/partner/overview"]),
    },
  };
  mkdirSync("client/src/demo", { recursive: true });
  writeFileSync("client/src/demo/data.json", JSON.stringify(data));
  console.log(`U ruajt client/src/demo/data.json: ${items.length} biznese, ${grants.length} thirrje.`);
} finally {
  if (server) { const gone = new Promise((r) => server.once("exit", r)); if (server.kill()) await gone; }
  sql(`DROP DATABASE IF EXISTS ${NAME} WITH (FORCE);`);
}
