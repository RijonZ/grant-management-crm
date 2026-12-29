import { Pencil } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, useApi } from "../api";
import { GrantModal } from "../components/GrantModal";
import { SectorMark } from "../components/Marks";
import { TaskModal } from "../components/TaskModal";
import { count, date, euro, SIZE } from "../labels";
import type { Grant, Match, Person } from "../types";
import { Badge, Deadline, Empty, ErrorText, Loading, MatchChecks, PageHead, Section, Track } from "../ui";

type Row = Person & { sector: string; municipality: string; unsubscribed: boolean; application: string | null; match: Match };
type Sieve = { total: number; steps: { label: string; left: number; dropped: (Person & { reason: string })[] }[] };

export function GrantDetail() {
  const { id } = useParams();
  const { data: g, error, reload } = useApi<Grant & { matches: Row[]; sieve: Sieve }>(`/crm/grants/${id}`);
  const [contact, setContact] = useState<Row | null>(null);
  const [failed, setFailed] = useState("");
  const [editing, setEditing] = useState(false);
  if (!g || String(g.id) !== id) return <Loading error={error} retry={reload} />;
  const eligible = g.matches.filter((m) => m.match.eligible), near = g.matches.filter((m) => !m.match.eligible);
  const waiting = eligible.filter((m) => !m.application).length;
  const isOpen = new Date(g.deadline) >= new Date();
  const setStatus = (m: Row, status: string) => {
    setFailed("");
    api(`/crm/grants/${g.id}/applications/${m.id}`, "PUT", { status }).then(reload, (e: Error) => setFailed(e.message));
  };
  const list = (rows: Row[]) => (
    <ul className="divide-y divide-line">{rows.map((m) => (
      <li key={m.id} className="grid gap-x-10 gap-y-4 py-5 first:pt-1 md:grid-cols-2">
        <div className="flex gap-4"><SectorMark sector={m.sector} /><div><p className="mb-2 flex min-h-10 flex-wrap items-center gap-2"><Link className="name text-lg" to={`/bizneset/${m.id}`}>{m.name}</Link>{m.unsubscribed && <Badge t="red">Pa marketing</Badge>}</p><MatchChecks match={m.match} /></div></div>
        <div>{m.application ? <Track name={m.name} value={m.application} onSet={(s) => setStatus(m, s)} />
          : <div className="flex flex-wrap gap-2">{m.match.eligible && isOpen && <button className="btn btn-primary" onClick={() => setStatus(m, "INTERESTED")}>Regjistro interesimin</button>}{!m.unsubscribed && isOpen && <button className="btn btn-quiet" onClick={() => setContact(m)}>Planifiko kontaktin</button>}</div>}</div>
      </li>
    ))}</ul>
  );
  return (
    <>
      <Link className="link text-sm" to="/grantet">Të gjitha thirrjet</Link>
      <div className="mt-4"><PageHead art="growth" title={g.title} sub={<><p>{g.institution}. {g.description}</p><p className="mt-3 flex flex-wrap items-center gap-2 text-ink"><b>{euro(g.minAmount)} – {euro(g.maxAmount)}</b><span>mbyllet më {date(g.deadline)}</span><Deadline value={g.deadline} /></p></>}><button className="btn btn-quiet" onClick={() => setEditing(true)}><Pencil size={16} />Ndrysho</button></PageHead></div>
      <Section title="Si u përzgjodhën bizneset"><SieveView sieve={g.sieve} criteria={[g.sectors.join(", ") || "të gjithë", g.municipalities.join(", ") || "të gjitha", g.sizes.map((s) => SIZE[s]).join(", ") || "të gjitha", `${euro(g.minAmount)} – ${euro(g.maxAmount)}`]} /></Section>
      <div className="my-5"><ErrorText>{failed}</ErrorText></div>
      <Section title={waiting ? `${count(eligible.length, "biznes i përshtatshëm", "biznese të përshtatshme")}, ${waiting} pa aplikim` : count(eligible.length, "biznes i përshtatshëm", "biznese të përshtatshme")}>{eligible.length ? list(eligible) : <Empty>Asnjë biznes nuk i plotëson të gjitha kriteret.</Empty>}</Section>
      {near.length > 0 && <details className="card mt-5 p-5 sm:p-6"><summary className="text-lg font-extrabold tracking-tight">Afër, por u mungon një kriter ({near.length})</summary><div className="mt-4">{list(near)}</div></details>}
      {editing && <GrantModal grant={g} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); void reload(); }} />}
      {contact && <TaskModal business={contact} title={`Njofto për: ${g.title}`} onClose={() => setContact(null)} onDone={reload} />}
    </>
  );
}

/** Sita: çdo kriter lë jashtë disa biznese; kliko një hap për të parë cilat dhe pse. */
function SieveView({ sieve, criteria }: { sieve: Sieve; criteria: string[] }) {
  const [open, setOpen] = useState(-1);
  const width = (n: number) => `${sieve.total ? (n / sieve.total) * 100 : 0}%`;
  return (
    <ol>
      <li className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-3 py-1 sm:grid-cols-[15rem_minmax(0,1fr)]"><span className="font-semibold">Në sistem</span><span className="flex h-10 items-center rounded-xl bg-night px-4 text-lg font-extrabold text-white">{sieve.total}</span></li>
      {sieve.steps.map((s, i) => (
        <li key={s.label}>
          <button aria-expanded={open === i} disabled={!s.dropped.length} onClick={() => setOpen(open === i ? -1 : i)} className="grid w-full grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-3 py-1 text-left rounded-xl transition enabled:hover:bg-field sm:grid-cols-[15rem_minmax(0,1fr)]">
            <span className="min-w-0 leading-tight"><span className="font-semibold">{s.label}</span><span className="block truncate text-[0.8125rem] text-muted">{criteria[i]}</span></span>
            <span className="flex h-10 items-center gap-3 whitespace-nowrap"><span className={`flex h-full min-w-11 items-center rounded-xl px-4 text-lg font-extrabold ${i > 1 ? "" : "text-white"}`} style={{ width: width(s.left), background: ["#17624a", "#22785a", "#7fcf7f", "#c9f268"][i] }}>{s.left}</span>{s.dropped.length > 0 && <span className="rounded-full bg-[#fde4dc] px-2.5 py-1 text-sm font-bold text-[#9b3420]">−{s.dropped.length}</span>}</span>
          </button>
          {open === i && <ul className="mb-3 grid gap-x-8 gap-y-2 rounded-2xl bg-field p-4 text-sm sm:ml-[15.75rem] md:grid-cols-2">{s.dropped.map((d) => <li key={d.id}><Link className="name" to={`/bizneset/${d.id}`}>{d.name}</Link><span className="block text-muted">{d.reason}</span></li>)}</ul>}
        </li>
      ))}
      <li className="mt-2 text-sm text-muted">Shuma është këshilluese: biznesi mund të aplikojë edhe kur plani i tij është jashtë kufirit.</li>
    </ol>
  );
}
