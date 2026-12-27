// Ruan ndarjen në shtresa: testi dështon nëse një shtresë anashkalon tjetrën.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const src = new URL("../src/", import.meta.url);
/** Importet që mbeten në kohë ekzekutimi; `import type` nuk krijon varësi. */
const imports = (layer: string) => readdirSync(new URL(`${layer}/`, src)).flatMap((file) =>
  [...readFileSync(new URL(`${layer}/${file}`, src), "utf8").matchAll(/^import (?!type )[^;]*?from "([^"]+)"/gm)].map((m) => ({ file, from: m[1] })));
const forbid = (layer: string, pattern: RegExp) =>
  assert.deepEqual(imports(layer).filter((i) => pattern.test(i.from)), [], `${layer} ka import të palejuar`);

test("routes dhe controllers nuk prekin databazën", () => {
  forbid("routes", /repositories|services|@prisma/);
  forbid("controllers", /repositories|@prisma/);
});
test("services nuk njohin HTTP-në apo ORM-në", () => forbid("services", /express|controllers|routes|@prisma/));
test("repositories nuk varen nga shtresat e sipërme", () => forbid("repositories", /express|services|controllers|routes/));
