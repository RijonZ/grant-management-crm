import { CalendarDays, Facebook, Instagram, Linkedin, Mail, MessageCircle, MessageSquareText, MessagesSquare, Phone, Plus, Settings2, Share2, StickyNote, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, useApi } from "../api";
import { Chat } from "../components/Chat";
import { ContactModal } from "../components/ContactModal";
import { SectorMark } from "../components/Marks";
import { River } from "../components/River";
import { Scene } from "../components/Scene";
import { TaskModal } from "../components/TaskModal";
import { TaskLine } from "../components/TaskLine";
import { ACTIVITY, CHANNEL, count, date, daysUntil, euro, REQUEST, SIZE, SOURCE, STAGE, STATUS, time } from "../labels";
import { useSession } from "../session";
import type { Business, Contact, Match, Person, ServiceRequest, Task } from "../types";
import { Badge, Checks, Deadline, Empty, ErrorText, Field, Form, Loading, MatchChecks, Modal, Section, Select, Status, Track } from "../ui";

type Detail = Business & {
  contacts: Contact[];
  activities: { id: number; type: string; summary: string; createdAt: string; user: Person | null }[];
  tasks: Task[]; requests: ServiceRequest[];
  applications: { id: number; status: string; grant: { id: number; title: string; deadline: string } }[];
  matches: { id: number; title: string; deadline: string; match: Match }[];
};

const ICON: Record<string, LucideIcon> = { CALL: Phone, EMAIL: Mail, SMS: MessageSquareText, VIBER: MessageCircle, WHATSAPP: MessageCircle, MESSENGER: Facebook, INSTAGRAM: Instagram, LINKEDIN: Linkedin, PORTAL: MessagesSquare, SOCIAL: Share2, MEETING: CalendarDays, NOTE: StickyNote };

export function BusinessDetail() {
  const { id } = useParams();
  const { options } = useSession();
  const { data: b, error, reload } = useApi<Detail>(`/crm/businesses/${id}`);
  const { data: staff } = useApi<Person[]>("/crm/staff");
  const [modal, setModal] = useState<"contact" | "task" | "edit" | null>(null);
  const [failed, setFailed] = useState("");
  if (!b || String(b.id) !== id) return <Loading error={error} retry={reload} />;
  const run = async (path: string, method: string, body: unknown) => {
    setFailed("");
    try { await api(path, method, body); } catch (e) { setFailed((e as Error).message); }
    await reload();
  };
  const patch = (body: unknown) => run(`/crm/businesses/${b.id}`, "PATCH", body);
  const close = () => setModal(null);
  const add = (label: string, kind: typeof modal) => <button className="link flex items-center gap-1 text-sm" onClick={() => setModal(kind)}><Plus size={15} />{label}</button>;

  const last = b.activities.find((a) => a.type !== "SYSTEM");
  const quiet = last ? -daysUntil(last.createdAt) : 0;
  const openCalls = b.matches.filter((g) => !b.applications.some((a) => a.grant.id === g.id));
  const setApplication = (grantId: number, status: string) => run(`/crm/grants/${grantId}/applications/${b.id}`, "PUT", { status });

  return (
    <>
      <Link className="link text-sm" to="/bizneset">Të gjitha bizneset</Link>
      <div className="hero relative mt-3 mb-5 overflow-hidden rounded-3xl p-6 shadow-lift sm:p-9">
        <Scene art={b.sector === "Bujqësi" ? "farm" : b.sector === "Turizëm" ? "path" : "city"} className="absolute right-0 bottom-0 hidden h-full max-h-72 w-[42%] md:block" />
        <div className="relative md:w-[60%]">
          <div className="mb-4"><SectorMark sector={b.sector} large /></div>
          <h1 className="title">{b.name}</h1>
          <p className="mt-3 text-lg">{b.activity || b.sector} në {b.municipality}. {b.investmentAmount ? <>Kërkon të investojë <mark className="font-bold">{euro(b.investmentAmount)}</mark>{b.investmentNeed && <> për: {b.investmentNeed.toLowerCase()}</>}.</> : "Ende pa plan investimi të regjistruar."} {last ? <>Komunikimi i fundit ishte {quiet <= 0 ? "sot" : quiet === 1 ? "dje" : quiet >= 14 ? <mark>para {quiet} ditësh</mark> : `para ${quiet} ditësh`}.</> : "Ende nuk e ka kontaktuar askush."}</p>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted"><Status value={b.status} labels={STATUS} />{b.unsubscribed && <Badge t="red">Pa komunikim marketingu</Badge>}NUI {b.nui}, regjistruar më {date(b.createdAt)}</p>
        </div>
        <div className="relative mt-6 grid max-w-md grid-cols-2 gap-3">
          <Field label="Faza"><Select value={b.stage} options={STAGE} onChange={(stage) => patch({ stage })} /></Field>
          <Field label="Përgjegjës"><Select value={String(b.owner?.id ?? "")} placeholder="Pa caktuar" options={Object.fromEntries((staff ?? []).map((s) => [s.id, s.name]))} onChange={(v) => patch({ ownerId: v ? Number(v) : null })} /></Field>
        </div>
      </div>
      <div className="mb-4 empty:hidden"><ErrorText>{failed || error}</ErrorText></div>
      <div className="card mb-5 p-5 sm:p-6"><River rows={[
        { name: "Bisedat", moments: b.activities.filter((a) => a.type !== "SYSTEM").map((a) => ({ at: a.createdAt, label: `${ACTIVITY[a.type]}: ${a.summary}` })) },
        { name: "Detyrat", moments: b.tasks.map((t) => ({ at: t.dueAt, label: `${t.title}${t.done ? " (e kryer)" : ""}` })) },
        { name: "Afatet", moments: [...b.applications.map((a) => ({ at: a.grant.deadline, label: `Afati i aplikimit: ${a.grant.title}`, strong: true })), ...openCalls.map((g) => ({ at: g.deadline, label: `Mund të aplikojë: ${g.title}` }))] },
      ]} /></div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-5">
          <Section title={b.applications.length ? count(b.applications.length, "aplikim", "aplikime") : "Aplikimet"}>
            {b.applications.length ? <ul className="space-y-7">{b.applications.map((a) => (
              <li key={a.id}><div className="mb-3 flex flex-wrap items-baseline justify-between gap-2"><Link className="name text-lg" to={`/grantet/${a.grant.id}`}>{a.grant.title}</Link><Deadline value={a.grant.deadline} /></div><Track name={a.grant.title} value={a.status} onSet={(status) => setApplication(a.grant.id, status)} /></li>
            ))}</ul> : <Empty>Ende asnjë aplikim.</Empty>}
          </Section>
          <Section title="Thirrje ku mund të aplikojë">
            {openCalls.length ? <ul className="divide-y divide-line">{openCalls.map((g) => (
              <li key={g.id} className="py-4 first:pt-0 last:pb-0"><div className="mb-2 flex flex-wrap items-baseline justify-between gap-2"><Link className="name text-lg" to={`/grantet/${g.id}`}>{g.title}</Link><Deadline value={g.deadline} /></div>
                <MatchChecks match={g.match} /><button className="btn btn-quiet mt-3" onClick={() => setApplication(g.id, "INTERESTED")}>Regjistro interesimin</button></li>
            ))}</ul> : <Empty>{b.applications.length ? "Asnjë thirrje tjetër e hapur nuk i përshtatet." : "Asnjë thirrje e hapur nuk i plotëson kriteret e këtij biznesi."}</Empty>}
          </Section>
          <Section title="Bisedat dhe historiku">
            <Form key={b.activities.length} submit="Regjistro" className="grid gap-3 sm:grid-cols-[11rem_1fr]" onSubmit={async (v) => { await api(`/crm/businesses/${b.id}/activities`, "POST", v); await reload(); }}>
              <Select label="Kanali" name="type" options={CHANNEL} />
              <input className="input" name="summary" aria-label="Përmbledhja" placeholder="Çfarë u diskutua?" required />
            </Form>
            <ol className="mt-6">
              {b.activities.map((a) => {
                const Icon = ICON[a.type] ?? Settings2;
                return (
                <li key={a.id} className="group relative flex gap-4 pb-6 text-sm last:pb-0">
                  <span aria-hidden className="absolute top-8 bottom-0 left-4 w-px bg-line group-last:hidden" />
                  <span aria-hidden className={`grid size-8 shrink-0 place-items-center ${a.type === "SYSTEM" ? "rounded-full bg-field text-muted" : "rounded-full bg-[#d9f0e3] text-[#0f5f42]"}`}><Icon size={15} /></span>
                  <span className="min-w-0 flex-1"><span className="float-right ml-3 text-muted">{date(a.createdAt)}, {time(a.createdAt)}</span>{a.type === "SYSTEM" ? <span className="text-muted">{a.summary}{a.user && ` (${a.user.name})`}</span> : <><b className="font-semibold">{ACTIVITY[a.type]}</b>{a.user && <span className="text-muted">, {a.user.name}</span>}<span className="block">{a.summary}</span></>}</span>
                </li>
              ); })}
            </ol>
          </Section>
        </div>
        <div className="space-y-5">
          <Chat title="Biseda me klientin" path={`/crm/businesses/${b.id}/messages`} onSent={reload} />
          <Section title="Profili" action={<button className="link text-sm" onClick={() => setModal("edit")}>Ndrysho</button>}>
            <dl className="grid grid-cols-[8rem_1fr] gap-y-2 text-sm [&_dt]:text-muted">
              <dt>Sektori</dt><dd>{b.sector}</dd><dt>Aktiviteti</dt><dd>{b.activity || "–"}</dd><dt>Madhësia</dt><dd>{SIZE[b.size]}</dd>
              <dt>Burimi</dt><dd>{SOURCE[b.source]}{b.referredBy && `: ${b.referredBy.name}`}</dd>
              <dt>Nevoja</dt><dd>{b.investmentNeed || "–"}</dd><dt>Investimi</dt><dd>{euro(b.investmentAmount)}</dd>
              <dt>Interesimet</dt><dd>{b.interests.join(", ") || "–"}</dd>
            </dl>
          </Section>
          <Section title="Kontaktet" action={add("Shto", "contact")}>
            {b.contacts.length ? <ul className="space-y-4 text-sm">{b.contacts.map((c) => (
              <li key={c.id}><p className="font-medium">{c.name}{c.position && <span className="font-normal text-muted">, {c.position}</span>}</p>
                {c.phone && <a className="link mt-1 flex items-center gap-2" href={`tel:${c.phone.replace(/\s/g, "")}`}><Phone size={14} />{c.phone}</a>}
                {c.email && <a className="link mt-1 flex items-center gap-2 break-all" href={`mailto:${c.email}`}><Mail size={14} />{c.email}</a>}</li>
            ))}</ul> : <Empty>Ende nuk ka kontakte.</Empty>}
          </Section>
          <Section title="Detyrat" action={add("Shto", "task")}>
            {b.tasks.length ? <ul className="space-y-4">{b.tasks.map((t) => <li key={t.id}><TaskLine task={t} onChange={reload} hideBusiness /></li>)}</ul> : <Empty>Nuk ka detyra për këtë biznes.</Empty>}
          </Section>
          {b.requests.length > 0 && <Section title="Kërkesat nga portali"><ul className="space-y-4 text-sm">{b.requests.map((r) => (
            <li key={r.id}><p className="font-medium">{r.service}</p><p className="mb-2 text-muted">{r.message}</p><Select label={`Statusi: ${r.service}`} value={r.status} options={REQUEST} onChange={(status) => run(`/crm/requests/${r.id}`, "PATCH", { status })} /></li>
          ))}</ul></Section>}
        </div>
      </div>
      {modal === "task" && <TaskModal business={b} onClose={close} onDone={reload} />}
      {modal === "contact" && <ContactModal path={`/crm/businesses/${b.id}/contacts`} onClose={close} onDone={reload} />}
      {modal === "edit" && <Modal title="Ndrysho profilin" onClose={close}><Form submit="Ruaj ndryshimet" onSubmit={async (v, f) => {
        await api(`/crm/businesses/${b.id}`, "PATCH", { ...v, investmentAmount: v.investmentAmount ? Number(v.investmentAmount) : null, unsubscribed: v.unsubscribed === "on", interests: f.getAll("interests") });
        close(); await reload();
      }}>
        <Field label="Emri"><input className="input" name="name" defaultValue={b.name} required /></Field>
        <Field label="NUI" hint="9 shifra"><input className="input" name="nui" inputMode="numeric" pattern="\d{9}" title="9 shifra" defaultValue={b.nui} required /></Field>
        <Field label="Sektori"><Select name="sector" options={options.sectors} defaultValue={b.sector} /></Field>
        <Field label="Komuna"><Select name="municipality" options={options.municipalities} defaultValue={b.municipality} /></Field>
        <Field label="Burimi" wide><Select name="source" options={SOURCE} defaultValue={b.source} /></Field>
        <Field label="Statusi"><Select name="status" options={STATUS} defaultValue={b.status} /></Field><Field label="Madhësia"><Select name="size" options={SIZE} defaultValue={b.size} /></Field>
        <Field label="Aktiviteti ekonomik" wide><input className="input" name="activity" defaultValue={b.activity} /></Field>
        <Field label="Nevoja për investim"><input className="input" name="investmentNeed" defaultValue={b.investmentNeed} /></Field>
        <Field label="Shuma e planifikuar (€)"><input className="input" name="investmentAmount" type="number" min={0} defaultValue={b.investmentAmount ?? ""} /></Field>
        <Checks name="interests" title="Interesimet" options={options.interests.map((v) => [v, v])} selected={b.interests} />
        <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="unsubscribed" defaultChecked={b.unsubscribed} className="size-4 accent-forest" />Biznesi nuk dëshiron komunikim marketingu</label>
      </Form></Modal>}
    </>
  );
}
