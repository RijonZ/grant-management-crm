import type { Business, Grant } from "@prisma/client";
import { SIZE_LABEL } from "./labels.ts";

export type Check = { label: string; ok: boolean; detail: string };
export type B = Pick<Business, "sector" | "municipality" | "size" | "investmentAmount">;
export type G = Pick<Grant, "sectors" | "municipalities" | "sizes" | "minAmount" | "maxAmount">;

/**
 * Përputhje me rregulla të thjeshta e të verifikueshme. Sektori, komuna dhe madhësia
 * janë kritere të detyrueshme; shuma e investimit është vetëm këshilluese.
 */
export function matchGrant(b: B, g: G) {
  const checks: Check[] = [
    {
      label: "Sektori", ok: !g.sectors.length || g.sectors.includes(b.sector),
      detail: g.sectors.length ? `${b.sector} (kërkohet: ${g.sectors.join(", ")})` : "Të gjithë sektorët",
    },
    {
      label: "Komuna", ok: !g.municipalities.length || g.municipalities.includes(b.municipality),
      detail: g.municipalities.length ? `${b.municipality} (kërkohet: ${g.municipalities.join(", ")})` : "Të gjitha komunat",
    },
    {
      label: "Madhësia", ok: !g.sizes.length || g.sizes.includes(b.size),
      detail: g.sizes.length
        ? `${SIZE_LABEL[b.size]} (kërkohet: ${g.sizes.map((s) => SIZE_LABEL[s]).join(", ")})`
        : "Të gjitha madhësitë",
    },
  ];
  const amount = b.investmentAmount;
  const amountFits = amount != null && amount >= g.minAmount && amount <= g.maxAmount;
  return {
    eligible: checks.every((c) => c.ok),
    passed: checks.filter((c) => c.ok).length,
    checks,
    amountFits,
    amountNote: amount == null
      ? "Shuma e investimit nuk është regjistruar"
      : amountFits ? "Investimi i planifikuar është brenda shumës së grantit" : "Investimi i planifikuar është jashtë shumës së grantit",
  };
}
export type Match = ReturnType<typeof matchGrant>;

/** Të përshtatshmet së pari, pastaj ato ku përputhet edhe shuma. */
export const byBestMatch = (a: { match: Match }, b: { match: Match }) =>
  b.match.passed - a.match.passed || Number(b.match.amountFits) - Number(a.match.amountFits);

/** Sita: sa biznese mbeten pas çdo kriteri dhe kush bie te secili. */
export function sieve<T extends B & { id: number; name: string }>(businesses: T[], grant: G) {
  let remaining = businesses.map((b) => ({ b, match: matchGrant(b, grant) }));
  const step = (label: string, keep: (m: Match) => boolean, reason: (m: Match) => string) => {
    const dropped = remaining.filter((r) => !keep(r.match));
    remaining = remaining.filter((r) => keep(r.match));
    return { label, left: remaining.length, dropped: dropped.map(({ b, match }) => ({ id: b.id, name: b.name, reason: reason(match) })) };
  };
  return {
    total: businesses.length,
    steps: [
      ...["Sektori", "Komuna", "Madhësia"].map((label, i) => step(label, (m) => m.checks[i].ok, (m) => m.checks[i].detail)),
      step("Shuma", (m) => m.amountFits, (m) => m.amountNote),
    ],
  };
}
