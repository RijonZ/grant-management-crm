import { Mail, Pencil, Phone, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { api, useApi } from "../api";
import { useOnNotification } from "../components/Bell";
import { Chat } from "../components/Chat";
import { ContactModal } from "../components/ContactModal";
import { MoneyScale } from "../components/MoneyScale";
import { APPLICATION, count, date, daysUntil, euro, REQUEST, SIZE } from "../labels";
import { useSession } from "../session";
import type { Business, Contact, Grant, Match, ServiceRequest } from "../types";
import { Checks, Deadline, Empty, ErrorText, Field, Form, Loading, MatchChecks, Modal, PageHead, Section, Select, Status, Track } from "../ui";

type Data = {
  business: Business & { shareWithPartner: boolean; owner: { name: string; email: string } | null };
  grants: (Grant & { match: Match })[]; requests: ServiceRequest[]; contacts: Contact[];
  applications: { id: number; grantId: number; status: string; updatedAt: string; grant: { title: string; institution: string; deadline: string } }[];
};

export function ClientPortal() {
  const { options } = useSession();
  const { data, error, reload } = useApi<Data>("/client/overview");
  useOnNotification(reload);
  const [editing, setEditing] = useState(false);
  const [contact, setContact] = useState<Contact | "new" | null>(null);
  const [failed, setFailed] = useState("");
  if (!data) return <Loading error={error} retry={reload} />;
  const { business: b, grants, applications, requests, contacts } = data;
  const run = async (path: string, method: string, body?: unknown) => {
    setFailed("");
    try { await api(path, method, body); } catch (e) { setFailed((e as Error).message); }
    await reload();
  };
  const free = grants.filter((g) => !applications.some((a) => a.grantId === g.id));
  const preparing = applications.find((a) => a.status === "PREPARING" && new Date(a.grant.deadline) >= new Date());
  // Një fjali e vetme: çfarë po ndodh dhe kush e ka radhën.
  const next = preparing ? `Konsulenti po e përgatit dosjen për "${preparing.grant.title}". Dorëzimi duhet bërë për ${count(daysUntil(preparing.grant.deadline), "ditë", "ditë")}.`
    : applications.some((a) => a.status === "INTERESTED") ? "Interesimi yt u regjistrua. Konsulenti do të të kontaktojë për dokumentet."
    : applications.some((a) => a.status === "SUBMITTED") ? "Aplikimi yt është dorëzuar. Tani pritet vendimi i financuesit."
    : free.length ? "Zgjidh një thirrje më poshtë dhe konsulenti merr njoftim menjëherë." : "Kur të hapet një thirrje që të përshtatet, do të njoftohesh këtu.";
  return (
    <>
      <PageHead art="farm" title={grants.length ? <><mark>{count(grants.length, "thirrje e hapur", "thirrje të hapura")}</mark> për {b.name}</> : <>{b.name}, tani nuk ka thirrje të hapur për ty</>} sub={<p className="text-lg text-ink">{next}</p>} />
      <div className="mb-6 empty:hidden"><ErrorText>{failed}</ErrorText></div>
      {grants.length > 0 && <MoneyScale key={b.investmentAmount} grants={grants} saved={b.investmentAmount} onSave={(investmentAmount) => run("/client/profile", "PATCH", { investmentAmount })} />}
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-5">
          <Section title="Aplikimet e mia">
            {applications.length ? <ul className="space-y-7">{applications.map((a) => <li key={a.id}><div className="mb-3 flex flex-wrap items-baseline justify-between gap-2"><span className="text-lg font-semibold">{a.grant.title}</span><span className="text-sm text-muted">{APPLICATION[a.status]}, përditësuar më {date(a.updatedAt)}</span></div><Track name={a.grant.title} value={a.status} /></li>)}</ul> : <Empty>Ende nuk ke aplikime.</Empty>}
          </Section>
          <Section title="Thirrje ku mund të aplikosh">
            {free.length ? <ul className="divide-y divide-line">{free.map((g) => (
              <li key={g.id} className="py-6 first:pt-1 last:pb-0"><div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="text-lg font-semibold">{g.title}</h3><Deadline value={g.deadline} /></div>
                <p className="text-sm text-muted">{g.institution}, {euro(g.minAmount)} – {euro(g.maxAmount)}</p><p className="my-3">{g.description}</p><MatchChecks match={g.match} />
                <button className="btn btn-primary mt-4" onClick={() => run(`/client/grants/${g.id}/interest`, "POST")}>Jam i interesuar</button></li>
            ))}</ul> : <Empty>Nuk ka thirrje të tjera të hapura për profilin tënd.</Empty>}
          </Section>
          <Section title="Kërko një shërbim">
            <Form reset submit="Dërgo kërkesën" className="grid gap-3" onSubmit={async (v) => { await api("/client/requests", "POST", v); await reload(); }}>
              <Field label="Shërbimi"><Select name="service" options={options.services} /></Field><Field label="Përshkrimi"><textarea className="input" name="message" rows={3} minLength={5} required /></Field>
            </Form>
            {requests.length > 0 && <ul className="mt-5 divide-y divide-line border-t border-line">{requests.map((r) => <li key={r.id} className="flex items-start justify-between gap-3 py-3 text-sm last:pb-0"><span><span className="block font-medium">{r.service}</span><span className="text-muted">{r.message}</span></span><Status value={r.status} labels={REQUEST} /></li>)}</ul>}
          </Section>
        </div>
        <div className="space-y-5">
          <Chat client title="Biseda me konsulentin" path="/client/messages" />
          <Section title="Profili i biznesit" action={<button className="link text-sm" onClick={() => setEditing(true)}>Ndrysho</button>}>
            <dl className="grid grid-cols-[7rem_1fr] gap-y-2 text-sm [&_dt]:text-muted"><dt>Aktiviteti</dt><dd>{b.activity || "–"}</dd><dt>Madhësia</dt><dd>{SIZE[b.size]}</dd><dt>Nevoja</dt><dd>{b.investmentNeed || "–"}</dd><dt>Investimi</dt><dd>{euro(b.investmentAmount)}</dd><dt>Interesimet</dt><dd>{b.interests.join(", ") || "–"}</dd><dt>Konsulenti</dt><dd>{b.owner ? <a className="link" href={`mailto:${b.owner.email}`}>{b.owner.name}</a> : "Do të caktohet së shpejti"}</dd></dl>
          </Section>
          <Section title="Kontaktet e autorizuara" action={<button className="link flex items-center gap-1 text-sm" onClick={() => setContact("new")}><Plus size={15} aria-hidden />Shto</button>}>
            {contacts.length ? <ul className="divide-y divide-line text-sm">{contacts.map((c) => (
              <li key={c.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"><div className="min-w-0"><p className="font-semibold">{c.name}{c.position && <span className="font-normal text-muted">, {c.position}</span>}</p>
                {c.phone && <p className="mt-1 flex items-center gap-2 text-muted"><Phone size={14} aria-hidden />{c.phone}</p>}{c.email && <p className="mt-1 flex items-center gap-2 break-all text-muted"><Mail size={14} aria-hidden className="shrink-0" />{c.email}</p>}</div>
                <div className="flex shrink-0"><button className="grid size-10 place-items-center rounded-full transition hover:bg-field" aria-label={`Ndrysho kontaktin ${c.name}`} title="Ndrysho" onClick={() => setContact(c)}><Pencil size={16} aria-hidden /></button>
                  {contacts.length > 1 && <button className="grid size-10 place-items-center rounded-full text-late transition hover:bg-field" aria-label={`Hiq kontaktin ${c.name}`} title="Hiq" onClick={() => { if (window.confirm(`Ta heqim kontaktin ${c.name}?`)) void run(`/client/contacts/${c.id}`, "DELETE"); }}><Trash2 size={16} aria-hidden /></button>}</div></li>
            ))}</ul> : <Empty>Shto personin që duhet të kontaktojë konsulenti.</Empty>}
          </Section>
          {b.referredBy && <Section title="Qasja e partnerit">
            <label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={b.shareWithPartner} className="mt-0.5 size-5 shrink-0 accent-forest" onChange={(e) => run("/client/profile", "PATCH", { shareWithPartner: e.target.checked })} />
              <span>Lejo që <b className="font-semibold">{b.referredBy.name}</b> të shohë sektorin, komunën dhe statusin e aplikimeve të mia.<span className="mt-1 block text-muted">Pa këtë leje, partneri sheh vetëm emrin e biznesit, datën dhe statusin e përgjithshëm. Mund ta heqësh kurdo.</span></span></label>
          </Section>}
        </div>
      </div>
      {editing && <Modal title="Ndrysho profilin" onClose={() => setEditing(false)}><Form submit="Ruaj ndryshimet" className="grid gap-4" onSubmit={async (v, f) => { await api("/client/profile", "PATCH", { ...v, investmentAmount: v.investmentAmount ? Number(v.investmentAmount) : null, interests: f.getAll("interests") }); setEditing(false); await reload(); }}>
        <Field label="Aktiviteti ekonomik"><input className="input" name="activity" defaultValue={b.activity} /></Field><Field label="Nevoja për investim"><input className="input" name="investmentNeed" defaultValue={b.investmentNeed} /></Field><Field label="Shuma e planifikuar (€)"><input className="input" name="investmentAmount" type="number" min={0} defaultValue={b.investmentAmount ?? ""} /></Field>
        <Checks name="interests" title="Interesimet" options={options.interests.map((v) => [v, v])} selected={b.interests} />
      </Form></Modal>}
      {contact && <ContactModal path="/client/contacts" contact={contact === "new" ? undefined : contact} onClose={() => setContact(null)} onDone={reload} />}
    </>
  );
}
