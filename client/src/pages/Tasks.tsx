import { Plus } from "lucide-react";
import { useState } from "react";
import { api, useApi } from "../api";
import { movedTo, TaskLine } from "../components/TaskLine";
import { TaskModal } from "../components/TaskModal";
import { count, daysUntil, shortDate, weekday } from "../labels";
import { isAdmin, useSession } from "../session";
import type { Task } from "../types";
import { Empty, ErrorText, Loading, PageHead, Section } from "../ui";

/** Shtatë ditët që vijnë, nga sot. Detyra tërhiqet te dita e re dhe ruan orën. */
export function Tasks() {
  const { user } = useSession();
  const { data, error, reload } = useApi<Task[]>("/crm/tasks");
  const [adding, setAdding] = useState(false);
  const [who, setWho] = useState<number | null>(null);
  const [over, setOver] = useState(-1);
  const [failed, setFailed] = useState("");
  if (!data) return <Loading error={error} retry={reload} />;
  const open = data.filter((t) => !t.done);
  const people = [...new Map(open.map((t) => [t.assignee.id, t.assignee])).values()].sort((a, b) => a.name.localeCompare(b.name));
  const mine = (t: Task) => who === null || t.assignee.id === who;
  const shown = open.filter(mine), done = data.filter((t) => t.done && mine(t)).reverse();
  const late = shown.filter((t) => daysUntil(t.dueAt) < 0), later = shown.filter((t) => daysUntil(t.dueAt) > 6);
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return { d, tasks: shown.filter((t) => daysUntil(t.dueAt) === i) }; });
  const drop = (id: number, day: Date) => {
    const t = data.find((x) => x.id === id);
    if (!t) return;
    setFailed("");
    api(`/crm/tasks/${id}`, "PATCH", { dueAt: movedTo(t, day) }).then(reload, (e: Error) => setFailed(e.message));
  };
  const card = (t: Task) => <li key={t.id} draggable onDragStart={(e) => { e.dataTransfer.setData("text/plain", String(t.id)); e.dataTransfer.effectAllowed = "move"; }} className="card lift cursor-grab rounded-xl! p-3"><TaskLine task={t} onChange={reload} compact /></li>;
  const pick = (id: number | null, label: string, n: number) => <button key={label} aria-pressed={who === id} onClick={() => setWho(id)} className={`min-h-11 rounded-full px-4 text-sm font-bold transition ${who === id ? "bg-night text-white" : "border border-line bg-white text-muted hover:text-ink"}`}>{label} ({n})</button>;
  return (
    <>
      <PageHead art="calendar" title={late.length ? <>Java jote, me <mark>{count(late.length, "detyrë", "detyra")} të vonuar{late.length > 1 && "a"}</mark></> : "Java jote, pa asnjë vonesë"} sub="Tërhiqe detyrën te një ditë tjetër për ta zhvendosur. Ora mbetet e njëjtë.">
        <button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={16} />Shto detyrë</button>
      </PageHead>
      {isAdmin(user) && people.length > 1 && <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Sipas personit">{pick(null, "I gjithë ekipi", open.length)}{people.map((p) => pick(p.id, p.name, open.filter((t) => t.assignee.id === p.id).length))}</div>}
      <div className="mb-4 empty:hidden"><ErrorText>{failed}</ErrorText></div>
      {late.length > 0 && <section className="mb-5 rounded-2xl border border-[#f6c9bb] bg-[#fdeee9] p-4 sm:p-5"><h2 className="mb-3 text-lg font-extrabold tracking-tight text-late">Kanë kaluar afatin</h2><ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{late.map(card)}</ul></section>}
      <div className="grid gap-2 lg:grid-cols-7">
        {days.map(({ d, tasks }, i) => (
          <section key={i} onDragOver={(e) => { e.preventDefault(); setOver(i); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(-1); }} onDrop={(e) => { e.preventDefault(); setOver(-1); drop(Number(e.dataTransfer.getData("text/plain")), d); }}
            className={`rounded-2xl border p-2 transition lg:min-h-80 ${over === i ? "border-pen bg-marker-soft" : i === 0 ? "border-[#bfe26a] bg-marker-soft" : d.getDay() % 6 === 0 ? "border-line bg-[#e8efe4]" : "border-line bg-white/70"}`}>
            <h2 className="mb-2 flex items-baseline justify-between gap-2 px-1 pt-1 text-sm lg:block"><b className="font-extrabold lg:block">{i === 0 ? "Sot" : weekday(d)}</b><span className="text-muted">{shortDate(d.toISOString())}</span></h2>
            <ul className="space-y-2">{tasks.map(card)}</ul>
          </section>
        ))}
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Section title="Pas kësaj jave">{later.length ? <ul className="space-y-4">{later.map((t) => <li key={t.id}><TaskLine task={t} onChange={reload} /></li>)}</ul> : <Empty>Ende asgjë e planifikuar.</Empty>}</Section>
        <Section title="Të kryera">{done.length ? <ul className="space-y-4">{done.map((t) => <li key={t.id}><TaskLine task={t} onChange={reload} /></li>)}</ul> : <Empty>Ende asnjë detyrë e kryer.</Empty>}</Section>
      </div>
      {adding && <TaskModal onClose={() => setAdding(false)} onDone={reload} />}
    </>
  );
}
