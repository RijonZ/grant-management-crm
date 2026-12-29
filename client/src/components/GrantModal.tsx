import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import { SIZE } from "../labels";
import { useSession } from "../session";
import type { Grant } from "../types";
import { Field, Form, Modal } from "../ui";

const Checks = ({ name, title, options, selected = [] }: { name: string; title: string; options: [string, string][]; selected?: string[] }) => (
  <fieldset className="sm:col-span-2"><legend className="mb-1 text-sm font-medium">{title} <span className="font-normal text-muted">(pa zgjedhje = të gjitha)</span></legend>
    <div className="flex flex-wrap gap-2 text-sm">{options.map(([v, l]) => <label key={v} className="flex min-h-9 items-center gap-2 rounded-full border border-line px-3 transition has-checked:border-pen has-checked:bg-marker-soft"><input type="checkbox" name={name} value={v} defaultChecked={selected.includes(v)} className="size-4 accent-forest" />{l}</label>)}</div>
  </fieldset>
);
const dateInput = (v: string) => { const d = new Date(v), p = (n: number) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

type Preview = { total: number; eligible: number; amountFits: number; amountKnown: boolean };
/** Sa biznese kap thirrja, ndërsa kriteret ende po zgjidhen. */
function Catch({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [p, setP] = useState<Preview | null>(null);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let live = true;
    const timer = setTimeout(() => {
      const f = new FormData(root.current!.closest("form")!);
      const amount = (k: string) => Math.max(0, Math.trunc(Number(f.get(k)) || 0));
      api<Omit<Preview, "amountKnown">>("/crm/grants/preview", "POST", { sectors: f.getAll("sectors"), municipalities: f.getAll("municipalities"), sizes: f.getAll("sizes"), minAmount: amount("minAmount"), maxAmount: amount("maxAmount") })
        .then((r) => { if (live) setP({ ...r, amountKnown: amount("maxAmount") > 0 }); }, () => { if (live) setP(null); });
    }, 200);
    return () => { live = false; clearTimeout(timer); };
  }, [version]);
  return (
    <div ref={root} className="contents" onChange={() => setVersion((v) => v + 1)}>
      {children}
      <p aria-live="polite" className="min-h-18 rounded-xl bg-marker-soft p-4 sm:col-span-2">{p ? <>Këto kritere kapin <b>{p.eligible} nga {p.total}</b> biznese. {p.amountKnown ? `Te ${p.amountFits} prej tyre përputhet edhe shuma e investimit.` : "Shkruaj shumat për të parë sa prej tyre i mbulon granti."}</> : "Duke numëruar bizneset…"}</p>
    </div>
  );
}

/** Shton thirrje të re ose ndryshon atë që jepet te `grant`. */
export function GrantModal({ grant: g, onClose, onSaved }: { grant?: Grant; onClose: () => void; onSaved: (g: Grant) => void }) {
  const { options } = useSession();
  return (
    <Modal title={g ? "Ndrysho thirrjen" : "Shto thirrje për grant"} onClose={onClose}>
      <Form submit={g ? "Ruaj ndryshimet" : "Ruaj dhe gjej bizneset"} onSubmit={async (v, f) => {
        // Kur data nuk preket, ruhet edhe ora origjinale e afatit.
        const deadline = g && v.deadline === dateInput(g.deadline) ? g.deadline : new Date(`${v.deadline}T23:59:00`).toISOString();
        onSaved(await api<Grant>(g ? `/crm/grants/${g.id}` : "/crm/grants", g ? "PUT" : "POST", {
          title: v.title, institution: v.institution, description: v.description, minAmount: Number(v.minAmount), maxAmount: Number(v.maxAmount),
          deadline, sectors: f.getAll("sectors"), municipalities: f.getAll("municipalities"), sizes: f.getAll("sizes"),
        }));
      }}>
        <Catch>
        <Field label="Titulli" wide><input className="input" name="title" defaultValue={g?.title} required autoFocus /></Field>
        <Field label="Institucioni financues"><input className="input" name="institution" defaultValue={g?.institution} required /></Field>
        <Field label="Afati"><input className="input" name="deadline" type="date" defaultValue={g && dateInput(g.deadline)} required /></Field>
        <Field label="Shuma minimale (€)"><input className="input" name="minAmount" type="number" min={0} defaultValue={g?.minAmount} required /></Field>
        <Field label="Shuma maksimale (€)"><input className="input" name="maxAmount" type="number" min={1} defaultValue={g?.maxAmount} required /></Field>
        <Field label="Përshkrimi" wide><textarea className="input" name="description" rows={2} defaultValue={g?.description} /></Field>
        <Checks name="sectors" title="Sektorët" options={options.sectors.map((s) => [s, s])} selected={g?.sectors} />
        <Checks name="sizes" title="Madhësia" options={Object.entries(SIZE)} selected={g?.sizes} />
        <Checks name="municipalities" title="Komunat" options={options.municipalities.map((s) => [s, s])} selected={g?.municipalities} />
        </Catch>
      </Form>
    </Modal>
  );
}
