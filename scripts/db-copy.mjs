// Bart databazën mes kompjuterëve: "save" e ruan në një skedar, "load" e vendos në vend të asaj ekzistuese.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const [action, file = "databaza/grant-crm.sql"] = process.argv.slice(2);
const stop = (message) => { console.error(message); process.exit(1); };
if (action !== "save" && action !== "load") stop("Përdorimi: npm run db:save ose npm run db:load");

/** Ekzekuton brenda kontejnerit; emri dhe përdoruesi i databazës merren nga vetë kontejneri. */
function inDatabase(command, input) {
  const r = spawnSync("docker", ["compose", "--env-file", "server/.env", "exec", "-T", "db", "sh", "-c", command], { cwd: root, input, maxBuffer: 1024 ** 3 });
  if (r.error || r.status !== 0) stop(`Databaza nuk u përgjigj. A është i hapur Docker Desktop?\n${r.error?.message ?? r.stderr}`);
  return r.stdout;
}
// Sesionet e kyçjes nuk barten: çdo kompjuter ka sekretet e veta.
const dump = () => inDatabase(`pg_dump --no-owner --no-privileges --exclude-table-data='public."RefreshToken"' -U "$POSTGRES_USER" -d "$POSTGRES_DB"`);
const path = resolve(root, file);
mkdirSync(resolve(root, "databaza"), { recursive: true });

if (action === "save") {
  writeFileSync(path, dump());
  console.log(`Databaza u ruajt te ${path}`);
} else {
  if (!existsSync(path)) stop(`Skedari nuk u gjet: ${path}`);
  const sql = readFileSync(path);
  if (!sql.includes("PostgreSQL database dump complete") || !sql.includes('public."Business"')) stop("Skedari nuk është kopje e plotë e kësaj databaze.");
  const backup = resolve(root, `databaza/para-ngarkimit-${new Date().toISOString().replace(/\D/g, "").slice(0, 14)}.sql`);
  writeFileSync(backup, dump());
  // Një transaksion i vetëm: nëse diçka dështon, databaza mbetet siç ishte.
  inDatabase('psql -q -v ON_ERROR_STOP=1 --single-transaction -U "$POSTGRES_USER" -d "$POSTGRES_DB"',
    Buffer.concat([Buffer.from("DROP SCHEMA public CASCADE;\nCREATE SCHEMA public;\n"), sql]));
  console.log(`Databaza u ngarkua. Gjendja e mëparshme u ruajt te ${backup}`);
}
