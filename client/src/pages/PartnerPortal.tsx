import { Lock, Plus } from "lucide-react";
import { useState } from "react";
import { api, useApi } from "../api";
import { useOnNotification } from "../components/Bell";
import { CopyLink } from "../components/CopyLink";
import { APPLICATION, count, date, REFERRAL, SIZE } from "../labels";
import { useSession } from "../session";
import { Empty, Field, Form, Loading, Modal, PageHead, Section, Select, Status } from "../ui";

type Data = {
  name: string; category: string; code: string;
  referrals: { id: number; name: string; createdAt: string; status: string; details: null | { sector: string; municipality: string; applications: { title: string; status: string }[] } }[];
};

export function PartnerPortal() {
  const { options } = useSession();
  const { data: p, error, reload } = useApi<Data>("/partner/overview");
  useOnNotification(reload);
  const [adding, setAdding] = useState(false);
  if (!p) return <Loading error={error} retry={reload} />;
  const won = p.referrals.filter((r) => r.status === "CLIENT").length;
  return (
    <>
      <PageHead art="bridge" title={p.referrals.length ? <>Ke sjellë <mark>{count(p.referrals.length, "biznes", "biznese")}</mark>. {won === 0 ? "Asnjëri nuk është ende klient" : won === 1 ? "Njëri është bërë klient" : `${won} janë bërë klientë`}.</> : "Sill biznesin e parë"} sub={`${p.name}, ${p.category.toLowerCase()}`} />
      <section className="card relative mb-5 grid overflow-hidden md:grid-cols-[auto_minmax(0,1fr)]">
        <div className="border-b-2 border-dashed border-[#8fb59f] bg-marker p-6 sm:p-8 md:border-r-2 md:border-b-0"><p className="text-sm font-semibold">Kodi yt i ftesës</p><p className="mt-1 text-4xl font-extrabold tracking-tight sm:text-5xl">{p.code}</p></div>
        <div className="p-6 sm:p-8"><h2 className="mb-3 font-extrabold">Dërgoja këtë lidhje një biznesi. Regjistrimi i tij lidhet vetvetiu me ty.</h2><CopyLink code={p.code} /></div>
      </section>
      <Section title="Rruga e çdo referimi" action={<button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={16} />Refero klient</button>}>
        {p.referrals.length ? <ul className="divide-y divide-line">{p.referrals.map((r) => (
          <li key={r.id} className="grid gap-x-10 gap-y-3 py-6 first:pt-2 last:pb-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1.2fr)]">
            <div><p className="text-lg font-bold">{r.name}</p><p className="text-sm text-muted">Referuar më {date(r.createdAt)}</p></div>
            <Journey status={r.status} name={r.name} />
            {r.details ? <div className="text-sm"><p>{r.details.sector}, {r.details.municipality}</p>{r.details.applications.map((a) => <p key={a.title} className="mt-1">{a.title} <Status value={a.status} labels={APPLICATION} /></p>)}</div>
              : <p className="flex items-start gap-2 text-sm text-muted"><Lock size={14} aria-hidden className="mt-0.5 shrink-0" />Detajet hapen vetëm kur klienti jep leje</p>}
          </li>))}</ul> : <Empty>Ende nuk ke referime. Ndaje lidhjen me biznesin e parë.</Empty>}
      </Section>
      {adding && <Modal title="Refero klient" onClose={() => setAdding(false)}><Form submit="Dërgo referimin" onSubmit={async (v) => { await api("/partner/referrals", "POST", v); setAdding(false); await reload(); }}>
        <Field label="Emri i biznesit"><input className="input" name="name" required autoFocus /></Field><Field label="NUI" hint="9 shifra"><input className="input" name="nui" inputMode="numeric" pattern="\d{9}" title="9 shifra" required /></Field>
        <Field label="Sektori"><Select name="sector" options={options.sectors} /></Field><Field label="Komuna"><Select name="municipality" options={options.municipalities} /></Field>
        <Field label="Madhësia"><Select name="size" options={SIZE} /></Field><Field label="Personi kontaktues"><input className="input" name="contactName" required /></Field><Field label="Telefoni"><input className="input" name="phone" type="tel" minLength={6} required /></Field>
      </Form></Modal>}
    </>
  );
}

const STEPS = ["REGISTERED", "IN_PROGRESS", "CLIENT"];
function Journey({ status, name }: { status: string; name: string }) {
  if (status === "CLOSED") return <p className="text-sm text-muted">Biseda u mbyll pa kontratë.</p>;
  const at = STEPS.indexOf(status);
  return <ol aria-label={`Rruga e ${name}`} className="grid grid-cols-3 gap-1">{STEPS.map((s, i) => <li key={s} aria-current={i === at ? "step" : undefined}><span className={`mb-1.5 block h-2.5 rounded-full ${i > at ? "bg-line" : i === 2 ? "bg-gold" : "bg-[#2b8a66]"}`} /><span className={`text-[0.8125rem] ${i === at ? "font-bold" : "text-muted"}`}>{REFERRAL[s]}</span></li>)}</ol>;
}
