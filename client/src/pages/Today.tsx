import { ArrowRight, Building2, CalendarClock, FileText, HandCoins, MessageCircle, MessageSquareText, MessagesSquare, Percent, Phone, Send, UserPlus, Wallet, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api, useApi } from "../api";
import { BarList } from "../components/BarList";
import { useOnNotification } from "../components/Bell";
import { Stat } from "../components/Marks";
import { WeekChart } from "../components/WeekChart";
import { CHANNEL, count, euro, SOURCE, STAGE } from "../labels";
import { useSession } from "../session";
import type { Person } from "../types";
import { Deadline, Empty, ErrorText, Form, Loading, PageHead, Section, Select } from "../ui";

type Action = {
  key: string; kind: "TASK" | "APPLICATION" | "REQUEST" | "MESSAGE" | "OPPORTUNITY" | "FIRST_CONTACT" | "SILENCE"; title: string; detail: string; score: number;
  why: { label: string; points: number }[]; also: string[]; refId: number | null; business: Person | null; contact: { name: string; phone: string } | null;
};
type Data = { queue: Action[]; untapped: { count: number; investment: number }; nextDeadline: { id: number; title: string; deadline: string } | null };
type Numbers = {
  total: number; active: number; potential: number; contracted: number; closed: number; openApplications: number; investment: number;
  stages: { stage: string; count: number }[]; sources: { source: string; count: number }[]; weeks: { from: string; count: number }[];
};

/** Veprimi kryesor për çdo lloj; kontaktet zgjidhen duke shënuar bisedën. */
const RESOLVE: Partial<Record<Action["kind"], [label: string, run: (a: Action) => Promise<unknown>]>> = {
  TASK: ["U krye", (a) => api(`/crm/tasks/${a.refId}`, "PATCH", { done: true })],
  APPLICATION: ["Shëno si të dorëzuar", (a) => api(`/crm/grants/${a.refId}/applications/${a.business!.id}`, "PUT", { status: "SUBMITTED" })],
  REQUEST: ["Merre në punë", (a) => api(`/crm/requests/${a.refId}`, "PATCH", { status: "IN_PROGRESS" })],
  OPPORTUNITY: ["Regjistro interesimin", (a) => api(`/crm/grants/${a.refId}/applications/${a.business!.id}`, "PUT", { status: "INTERESTED" })],
};
const KIND: Record<Action["kind"], [LucideIcon, string, string]> = {
  TASK: [CalendarClock, "bg-[#fde4dc] text-[#a13f26]", "Detyrë me vonesë"], APPLICATION: [Send, "bg-[#dcebfb] text-[#1d5a91]", "Aplikim për dorëzim"], REQUEST: [MessageSquareText, "bg-[#e8e5fa] text-[#50449c]", "Kërkesë nga klienti"], MESSAGE: [MessagesSquare, "bg-[#e8e5fa] text-[#50449c]", "Mesazh nga klienti"],
  OPPORTUNITY: [HandCoins, "bg-[#e3f4cf] text-[#41691a]", "Mundësi për grant"], FIRST_CONTACT: [UserPlus, "bg-[#d5f2ea] text-[#0d6656]", "Kontakt i parë"], SILENCE: [MessageCircle, "bg-[#ffeec5] text-[#805400]", "Bisedë e ndalur"],
};
const CAN_WAIT = ["OPPORTUNITY", "FIRST_CONTACT", "SILENCE"];

export function Today() {
  const { user } = useSession();
  const { data, error, reload } = useApi<Data>("/crm/today");
  const { data: n, reload: reloadNumbers } = useApi<Numbers>("/crm/dashboard");
  useOnNotification(reload);
  const [picked, setPicked] = useState("");
  const [saved, setSaved] = useState("");
  if (!data) return <Loading error={error} retry={reload} />;
  const { queue, untapped } = data;
  const now = queue.find((a) => a.key === picked) ?? queue[0];
  const done = async (message: string) => { setSaved(message); setPicked(""); await Promise.all([reload(), reloadNumbers()]); };
  return (
    <>
      <PageHead art="farm" title={queue.length ? <>{user.name.split(" ")[0]}, sot {queue.length === 1 ? "të pret" : "të presin"} <mark>{count(queue.length, "punë", "punë")}</mark>.</> : <>{user.name.split(" ")[0]}, për sot je në rregull.</>}
        sub={untapped.count > 0 && <>{count(untapped.count, "biznes i plotëson", "biznese i plotësojnë")} kriteret e një thirrjeje të hapur, por ende nuk {untapped.count === 1 ? "ka" : "kanë"} aplikuar. Investimet e tyre të planifikuara janë <b className="font-semibold text-ink">{euro(untapped.investment)}</b>.</>} />
      <p role="status" className="mb-4 rounded-xl bg-[#d9f3e1] px-4 py-3 text-sm font-bold text-[#115e39] empty:hidden">{saved}</p>
      {n && <div className="mb-7 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        <Stat icon={Building2} tint="bg-[#d9f0e3] text-[#0f5f42]" label="Biznese" value={n.total} note={`${n.active} aktive, ${n.potential} potenciale`} />
        <Stat icon={Wallet} tint="bg-[#ffeec5] text-[#805400]" label="Investime të planifikuara" value={euro(n.investment)} note="Nga të gjitha bizneset" />
        <Stat icon={FileText} tint="bg-[#dcebfb] text-[#1d5a91]" label="Aplikime në proces" value={n.openApplications} note="Ende pa vendim" />
        <Stat icon={Percent} tint="bg-[#fde4dc] text-[#a13f26]" label="Biseda që u bënë kontratë" value={n.closed ? `${Math.round((n.contracted / n.closed) * 100)}%` : "–"} note={`${n.contracted} nga ${n.closed} të mbyllura`} />
      </div>}
      {now ? (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <Focus key={now.key} action={now} first={now === queue[0]} onDone={done} />
          <section className="card min-w-0 p-3 sm:p-4">
            <h2 className="mb-3 px-2 pt-1 text-lg font-extrabold tracking-tight">Radha, sipas ngutshmërisë</h2>
            <ol className="max-h-[31rem] space-y-1 overflow-y-auto">
              {queue.map((a) => { const [Icon, tint] = KIND[a.kind]; return (
                <li key={a.key}><button aria-pressed={a === now} aria-label={`${a.business?.name ?? "Punë e brendshme"}: ${a.title}`} onClick={() => { setPicked(a.key); setSaved(""); }} className={`flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition ${a === now ? "bg-marker-soft ring-1 ring-[#bfe26a]" : "hover:bg-field"}`}>
                  <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-xl ${tint}`}><Icon size={18} /></span>
                  <span className="min-w-0 flex-1"><span className="block truncate font-bold">{a.business?.name ?? "Punë e brendshme"}</span><span className="block truncate text-sm text-muted">{a.title}</span></span>
                  <span className="rounded-full bg-field px-2.5 py-1 text-[0.8125rem] font-bold tabular-nums" title="Pikët e ngutshmërisë">{a.score}</span>
                </button></li>
              ); })}
            </ol>
          </section>
        </div>
      ) : <Empty>Asnjë afat, kërkesë apo bisedë nuk pret sot. Shiko te <Link className="link" to="/grantet">Grantet</Link> thirrjet që vijnë.</Empty>}

      {n && <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Section title="Ku ndodhen bizneset" action={<Link className="link text-sm" to="/shitjet">Shitjet</Link>}><BarList stages total={n.total} rows={n.stages.map((s) => ({ label: STAGE[s.stage], count: s.count }))} /></Section>
        <Section title="Nga vijnë"><BarList total={n.total} rows={n.sources.map((s) => ({ label: SOURCE[s.source], count: s.count }))} /></Section>
        <Section title="Komunikimet për javë"><WeekChart weeks={n.weeks} />
          {data.nextDeadline && <div className="mt-5 rounded-2xl bg-field p-4 text-sm"><p className="text-muted">Afati i parë që vjen</p><p className="mt-1 mb-2"><Link className="name" to={`/grantet/${data.nextDeadline.id}`}>{data.nextDeadline.title}</Link></p><Deadline value={data.nextDeadline.deadline} /></div>}</Section>
      </div>}
    </>
  );
}

function Focus({ action: a, first, onDone }: { action: Action; first: boolean; onDone: (message: string) => Promise<void> }) {
  const { user } = useSession();
  const resolve = RESOLVE[a.kind];
  const [talking, setTalking] = useState(!resolve);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (message: string, work: () => Promise<unknown>) => {
    setBusy(true); setError("");
    try { await work(); await onDone(message); } catch (e) { setError((e as Error).message); setBusy(false); }
  };
  const postpone = () => {
    const due = new Date(); due.setDate(due.getDate() + 3); due.setHours(10, 0, 0, 0);
    return api("/crm/tasks", "POST", { title: a.title.slice(0, 160), type: "FOLLOW_UP", dueAt: due.toISOString(), assigneeId: user.id, businessId: a.business!.id });
  };
  const [Icon, tint, kind] = KIND[a.kind], reply = a.kind === "MESSAGE";
  const who = a.business?.name ?? "Punë e brendshme";
  return (
    <article className="card min-w-0 overflow-hidden">
      <div className="relative bg-linear-to-br from-marker-soft to-[#dcf3c0] p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4"><span aria-hidden className={`grid size-14 shrink-0 place-items-center rounded-2xl shadow-soft ${tint}`}><Icon size={26} /></span>
            <div className="min-w-0"><p className="text-sm font-bold text-pen">{first ? "Fillo këtu" : kind}</p><h2 className="text-2xl leading-tight font-extrabold tracking-tight sm:text-3xl">{a.business ? <Link className="underline-offset-4 hover:underline" to={`/bizneset/${a.business.id}`}>{who}</Link> : who}</h2></div></div>
          <div className="shrink-0 rounded-2xl bg-white px-4 py-2 text-center shadow-soft"><b className="block text-2xl font-extrabold tabular-nums">{a.score}</b><span className="text-xs text-muted">pikë</span></div>
        </div>
      </div>
      <div className="p-5 sm:p-7">
      <p className="text-xl font-bold tracking-tight">{a.title}</p>
      <p className="mt-1.5 max-w-prose text-muted">{a.detail}</p>
      {a.contact?.phone && <a href={`tel:${a.contact.phone.replace(/\s/g, "")}`} className="mt-4 flex w-fit min-h-12 items-center gap-3 rounded-xl bg-field py-2 pr-4 pl-2 text-sm font-bold transition hover:bg-marker-soft"><span aria-hidden className="grid size-9 place-items-center rounded-lg bg-white text-pen"><Phone size={17} /></span>{a.contact.name}, {a.contact.phone}</a>}
      <div className="mt-5 flex flex-wrap gap-2.5">
        {resolve && <button className="btn btn-primary" disabled={busy} onClick={() => run(`${resolve[0]}: ${who}.`, () => resolve[1](a))}>{resolve[0]}<ArrowRight size={16} aria-hidden /></button>}
        {a.business && resolve && <button className="btn btn-quiet" aria-expanded={talking} onClick={() => setTalking(!talking)}>Shëno bisedën</button>}
        {CAN_WAIT.includes(a.kind) && <button className="btn btn-quiet" disabled={busy} onClick={() => run(`U shty për tri ditë: ${who}. E gjen te Java.`, postpone)}>Shtyje tri ditë</button>}
      </div>
      <div className="mt-3 empty:hidden"><ErrorText>{error}</ErrorText></div>
      {reply && <div className="mt-5 rounded-2xl bg-field p-4"><Form submit="Dërgo përgjigjen" className="grid" onSubmit={async (v) => { await api(`/crm/businesses/${a.business!.id}/messages`, "POST", v); await onDone(`Përgjigjja iu dërgua klientit: ${who}.`); }}>
        <textarea className="input" name="text" rows={3} maxLength={1000} aria-label="Përgjigjja" placeholder="Shkruaj përgjigjen" required />
      </Form></div>}
      {talking && !reply && a.business && <div className="mt-5 rounded-2xl bg-field p-4"><Form submit="Ruaj bisedën" className="grid gap-3 sm:grid-cols-[10rem_1fr]" onSubmit={async (v) => { await api(`/crm/businesses/${a.business!.id}/activities`, "POST", v); await onDone(`Biseda u ruajt në historikun e ${who}.`); }}>
        <Select label="Kanali" name="type" options={CHANNEL} /><input className="input" name="summary" aria-label="Përmbledhja" placeholder="Çfarë u tha?" required minLength={2} />
      </Form></div>}
      <div className="mt-7 border-t border-line pt-5 text-sm">
        <h3 className="font-extrabold">{first ? "Pse kjo e para?" : "Pse është në radhë?"}</h3>
        <ul className="mt-3 space-y-3">{a.why.map((w) => <li key={w.label}><span className="flex justify-between gap-4"><span>{w.label}</span><b className="tabular-nums">+{w.points}</b></span><span aria-hidden className="mt-1.5 block h-2 rounded-full bg-field"><span className="block h-full rounded-full bg-linear-to-r from-[#2b8a66] to-[#8fd46a]" style={{ width: `${(w.points / a.score) * 100}%` }} /></span></li>)}</ul>
        {a.also.length > 0 && <p className="mt-4 text-muted">Për të njëjtin biznes presin edhe: {a.also.join("; ")}.</p>}
      </div>
      </div>
    </article>
  );
}
