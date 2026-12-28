import { useState } from "react";
import { Link } from "react-router-dom";
import { api, useApi } from "../api";
import { SectorMark } from "../components/Marks";
import { count, daysUntil, euro, STAGE } from "../labels";
import type { Business } from "../types";
import { ErrorText, Loading, PageHead, Select } from "../ui";

const SILENCE = [
  { label: "Këtë javë", max: 6, tint: "" }, { label: "7 deri 13 ditë", max: 13, tint: "" },
  { label: "14 deri 29 ditë", max: 29, tint: "bg-[#fff3d6]" }, { label: "30 ditë e më shumë", max: Infinity, tint: "bg-[#fde4dc]" },
];
const DOT: Record<string, string> = { NEW: "#9fd8b4", CONTACTED: "#58b388", MEETING: "#2b8a66", OFFER: "#17624a", CONTRACTED: "#ffd062", LOST: "#f2795b" };
const CLOSED = ["CONTRACTED", "LOST"];
/** Ditë pa komunikim; pa asnjë kontakt, numërohet nga regjistrimi. */
const quiet = (b: Business) => Math.max(0, -daysUntil(b.lastContactAt ?? b.createdAt));
const bucket = (b: Business) => SILENCE.findIndex((s) => quiet(b) <= s.max);

/** Rreshti tregon sa afër kontratës është biznesi, kolona sa gjatë ka heshtur. */
export function Pipeline() {
  const { data, setData, error, reload } = useApi<Business[]>("/crm/pipeline");
  const [over, setOver] = useState("");
  const [failed, setFailed] = useState("");
  if (!data) return <Loading error={error} retry={reload} />;

  async function move(id: number, stage: string) {
    const current = data!.find((b) => b.id === id);
    if (!current || current.stage === stage) return;
    setFailed("");
    setData((all) => all!.map((b) => (b.id === id ? { ...b, stage } : b)));
    try { await api(`/crm/businesses/${id}`, "PATCH", { stage }); }
    catch (e) { setFailed((e as Error).message); await reload(); }
  }
  const cooling = data.filter((b) => !CLOSED.includes(b.stage) && quiet(b) >= 14);
  const sum = (list: Business[]) => euro(list.reduce((s, b) => s + (b.investmentAmount ?? 0), 0));
  return (
    <>
      <PageHead art="path" title={cooling.length ? <><mark>{count(cooling.length, "bisedë po ftohet", "biseda po ftohen")}</mark></> : "Asnjë bisedë nuk po ftohet"}
        sub={<><span className="hidden lg:inline">Sa më djathtas, aq më gjatë pa komunikim. </span>{cooling.length > 0 && <>Bizneset që heshtin prej dy javësh planifikojnë investime prej <b className="font-semibold text-ink">{sum(cooling)}</b>. </>}Fazën e ndryshon duke e tërhequr biznesin në rreshtin tjetër ose nga menyja e tij.</>} />
      <div className="mb-4 empty:hidden"><ErrorText>{failed}</ErrorText></div>
      <div className="space-y-3">
      <div aria-hidden className="hidden grid-cols-[9rem_repeat(4,minmax(0,1fr))] gap-2 px-4 text-sm font-bold lg:grid"><span className="text-muted">Faza</span>{SILENCE.map((s) => <span key={s.label} className="px-2">{s.label}</span>)}</div>
      {Object.entries(STAGE).map(([stage, label]) => {
        const cards = data.filter((b) => b.stage === stage).sort((a, b) => quiet(b) - quiet(a));
        const closed = CLOSED.includes(stage);
        const card = (b: Business) => (
          <li key={b.id} draggable onDragStart={(e) => { e.dataTransfer.setData("text/plain", String(b.id)); e.dataTransfer.effectAllowed = "move"; }} className="card lift flex cursor-grab gap-2.5 rounded-xl! p-3 text-sm active:cursor-grabbing"><SectorMark sector={b.sector} /><div className="min-w-0 flex-1">
            <Link className="name block truncate" title={b.name} draggable={false} to={`/bizneset/${b.id}`}>{b.name}</Link>
            <p className="text-muted">{b.lastContactAt ? (quiet(b) ? `${count(quiet(b), "ditë", "ditë")} heshtje` : "Folët sot") : "Pa kontakt ende"}</p>
            <div className="mt-1 flex items-center justify-between gap-2"><b className="font-bold whitespace-nowrap">{b.investmentAmount ? euro(b.investmentAmount) : "Pa shumë"}</b>
              <Select label={`Faza e ${b.name}`} value={stage} onChange={(v) => move(b.id, v)} options={STAGE} className="min-h-8 min-w-0 rounded-full bg-field px-2 text-[0.8125rem] font-semibold text-muted transition hover:bg-marker-soft [field-sizing:content]" /></div></div>
          </li>
        );
        return (
          <section key={stage} aria-label={label} onDragOver={(e) => { e.preventDefault(); setOver(stage); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(""); }}
            onDrop={(e) => { e.preventDefault(); setOver(""); void move(Number(e.dataTransfer.getData("text/plain")), stage); }}
            className={`card grid gap-2 p-4 transition lg:grid-cols-[9rem_repeat(4,minmax(0,1fr))] ${over === stage ? "border-pen! ring-4 ring-marker" : ""}`}>
            <div className="py-2 pr-3"><h2 className="flex items-center gap-2 text-lg font-extrabold tracking-tight"><span aria-hidden className="size-3 rounded-full" style={{ background: DOT[stage] }} />{label}</h2><p className="text-sm text-muted">{count(cards.length, "biznes", "biznese")}<br />{sum(cards)}</p></div>
            {closed ? <ul className="flex flex-wrap items-start gap-2 p-1.5 lg:col-span-4 [&>li]:w-full sm:[&>li]:w-72">{cards.map(card)}</ul>
              : SILENCE.map((s, i) => { const list = cards.filter((b) => bucket(b) === i); return (
                <div key={s.label} className={`${list.length ? "" : "hidden lg:block"} min-h-20 rounded-xl p-1.5 ${list.length ? s.tint : "bg-canvas/60"}`}><p className="mb-1 text-sm font-semibold lg:sr-only">{s.label}</p><ul className="space-y-1.5">{list.map(card)}</ul></div>
              ); })}
          </section>
        );
      })}
      </div>
    </>
  );
}
