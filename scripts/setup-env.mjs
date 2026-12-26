// Krijon server/.env ose shton vetëm variablat që mungojnë. Vlerat ekzistuese nuk ndryshohen kurrë.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

const target = new URL("../server/.env", import.meta.url);
const parse = (text) => Object.fromEntries(
  text.split(/\r?\n/).map((l) => l.match(/^([A-Z_]+)=(.*)$/)).filter(Boolean).map(([, k, v]) => [k, v.trim().replace(/^"(.*)"$/, "$1")]),
);
const defaults = parse(readFileSync(new URL("../server/.env.example", import.meta.url), "utf8"));
const text = existsSync(target) ? readFileSync(target, "utf8") : "";
const current = parse(text);

// Nëse lidhja ekziston, kredencialet e databazës merren prej saj.
const url = current.DATABASE_URL ? new URL(current.DATABASE_URL) : null;
const values = {
  ...defaults,
  POSTGRES_PASSWORD: randomBytes(18).toString("hex"),
  JWT_ACCESS_SECRET: randomBytes(32).toString("hex"),
  JWT_REFRESH_SECRET: randomBytes(32).toString("hex"),
  ...(url && {
    POSTGRES_USER: decodeURIComponent(url.username), POSTGRES_PASSWORD: decodeURIComponent(url.password),
    POSTGRES_DB: url.pathname.slice(1), POSTGRES_PORT: url.port || "5432",
  }),
  ...current,
};
values.DATABASE_URL ||= `postgresql://${values.POSTGRES_USER}:${values.POSTGRES_PASSWORD}@localhost:${values.POSTGRES_PORT}/${values.POSTGRES_DB}`;

const missing = Object.keys(defaults).filter((k) => !(k in current));
if (missing.length) {
  const start = text && !text.endsWith("\n") ? `${text}\n` : text;
  writeFileSync(target, start + missing.map((k) => `${k}=${values[k]}\n`).join(""));
  console.log(`server/.env: u shtuan ${missing.join(", ")}`);
}
