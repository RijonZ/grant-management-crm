import { useState } from "react";
import { euro } from "../labels";
import type { Grant } from "../types";

/** Klienti lëviz shumën e investimit dhe sheh në çast cilat thirrje e mbulojnë. */
export function MoneyScale({ grants, saved, onSave }: { grants: Grant[]; saved: number | null; onSave: (amount: number) => Promise<void> }) {
  const [amount, setAmount] = useState(saved ?? 0);
  const [busy, setBusy] = useState(false);
  const top = Math.ceil((Math.max(saved ?? 0, ...grants.map((g) => g.maxAmount)) * 1.05) / 1000) * 1000;
  const x = (v: number) => `${(v / top) * 100}%`;
  const fits = (g: Grant) => amount >= g.minAmount && amount <= g.maxAmount;
  const n = grants.filter(fits).length;
  return (
    <section className="card p-5 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <label htmlFor="shuma" className="font-semibold text-muted">Sa mendon të investosh?<output className="mt-1 block text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">{euro(amount)}</output></label>
        <p aria-live="polite" className="font-semibold">{n ? <mark>{n === 1 ? "1 thirrje e mbulon" : `${n} thirrje e mbulojnë`} këtë shumë</mark> : "Asnjë thirrje nuk e mbulon këtë shumë"}</p>
      </div>
      <input id="shuma" type="range" min={0} max={top} step={1000} value={amount} aria-valuetext={euro(amount)} onChange={(e) => setAmount(Number(e.target.value))} className="mt-5 h-11 w-full accent-forest" />
      <ul className="relative mt-1 flex flex-col gap-4">
        {grants.map((g) => (
          <li key={g.id}><p className="flex flex-wrap justify-between gap-x-4 text-sm"><span className="font-semibold">{g.title}</span><span className="text-muted">{euro(g.minAmount)} – {euro(g.maxAmount)}{fits(g) ? ", të mbulon" : amount > g.maxAmount ? ", shuma jote është më e madhe" : ", shuma jote është më e vogël"}</span></p>
            <span className="relative mt-1.5 block h-6 rounded-full bg-field"><span className={`absolute inset-y-0 rounded-full ${fits(g) ? "bg-linear-to-r from-[#46a873] to-marker" : "bg-[#c9d6cb]"}`} style={{ left: x(g.minAmount), width: x(g.maxAmount - g.minAmount) }} /><span aria-hidden className="absolute -inset-y-1 w-1.5 -translate-x-1/2 rounded-full bg-coral ring-2 ring-white" style={{ left: x(amount) }} /></span></li>
        ))}
      </ul>
      {amount !== (saved ?? 0) && <button className="btn btn-primary mt-5" disabled={busy} onClick={() => { setBusy(true); void onSave(amount).finally(() => setBusy(false)); }}>Ruaje në profilin tim</button>}
    </section>
  );
}
