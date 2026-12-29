import { Plus } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useApi } from "../api";
import { GrantModal } from "../components/GrantModal";
import { count, date, daysUntil, euro, shortDate, SIZE } from "../labels";
import type { Grant } from "../types";
import { Empty, Loading, PageHead } from "../ui";

type Row = Grant & { eligible: number; applied: number; untapped: number };

/** Horizonti: çdo thirrje është një shirit që zgjat deri te afati i saj. */
export function Grants() {
  const navigate = useNavigate();
  const { data, error, reload } = useApi<Row[]>("/crm/grants");
  const [adding, setAdding] = useState(false);
  if (!data) return <Loading error={error} retry={reload} />;
  const open = data.filter((g) => new Date(g.deadline) >= new Date()), closed = data.filter((g) => new Date(g.deadline) < new Date());
  const span = Math.max(30, ...open.map((g) => daysUntil(g.deadline))) * 1.02;
  const step = span > 150 ? 60 : span > 70 ? 30 : 14;
  const ticks = Array.from({ length: Math.floor(span / step) }, (_, i) => (i + 1) * step);
  const left = (days: number) => `${(days / span) * 100}%`;
  const day = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return shortDate(d.toISOString()); };
  const next = open[0];
  return (
    <>
      <PageHead art="growth" title={next ? <>E para që mbyllet: {next.title}, <mark>{daysUntil(next.deadline) === 0 ? "sot" : `për ${count(daysUntil(next.deadline), "ditë", "ditë")}`}</mark></> : "Tani nuk ka thirrje të hapura"} sub="Shiriti tregon kohën që ka mbetur. Çdo katror është një biznes i përshtatshëm; ai i artë ende nuk ka aplikuar.">
        <button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={16} />Shto thirrje</button>
      </PageHead>
      {open.length ? <div className="card p-5 sm:p-7">
        <div aria-hidden className="relative h-8 border-b border-line text-[0.8125rem] text-muted"><span className="absolute left-0 font-bold text-ink">Sot</span>{ticks.map((t) => <span key={t} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: left(t) }}>{day(t)}</span>)}</div>
        <ul className="relative">
          <span aria-hidden className="pointer-events-none absolute inset-0">{ticks.map((t) => <span key={t} className="absolute inset-y-0 w-px bg-line" style={{ left: left(t) }} />)}</span>
          {open.map((g) => (
            <li key={g.id} className="relative border-b border-line py-6 last:border-0">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <Link className="name bg-white pr-2 text-xl font-extrabold tracking-tight" to={`/grantet/${g.id}`}>{g.title}</Link>
                <span className="bg-white font-semibold sm:pl-2">{euro(g.minAmount)} – {euro(g.maxAmount)}</span>
              </div>
              <p className="mt-0.5 w-fit max-w-full bg-white pr-2 text-sm text-muted">{g.institution}. {g.sectors.join(", ") || "Të gjithë sektorët"}, {g.sizes.map((s) => SIZE[s].toLowerCase()).join(", ") || "të gjitha madhësitë"}.</p>
              <div className="mt-3 h-4 rounded-full bg-linear-to-r from-[#17624a] to-[#7fcf7f]" style={{ width: left(Math.max(daysUntil(g.deadline), 1)) }} />
              {g.eligible > 0 && g.eligible <= 60 && <span aria-hidden className="mt-3 flex w-fit flex-wrap gap-1 bg-white pr-2">{Array.from({ length: g.eligible }, (_, i) => <span key={i} className={`size-6 rounded-lg ${i < g.eligible - g.untapped ? "bg-forest" : "bg-gold"}`} />)}</span>}
              <p className="mt-2 w-fit bg-white pr-2 text-sm"><b>{g.untapped} nga {g.eligible}</b> të përshtatshme pa aplikim. {count(g.applied, "aplikim", "aplikime")}. Mbyllet më {date(g.deadline)}.</p>
            </li>
          ))}
        </ul>
      </div> : <Empty>Shto një thirrje dhe sistemi gjen menjëherë bizneset që i përshtaten.</Empty>}
      {closed.length > 0 && <details className="card mt-5 p-5"><summary className="font-bold">Arkivi: {count(closed.length, "thirrje e mbyllur", "thirrje të mbyllura")}</summary><ul className="mt-2 divide-y divide-line">{closed.map((g) => <li key={g.id} className="flex justify-between gap-4 py-3 text-sm"><Link className="link" to={`/grantet/${g.id}`}>{g.title}</Link><span className="text-muted">U mbyll më {date(g.deadline)}</span></li>)}</ul></details>}
      {adding && <GrantModal onClose={() => setAdding(false)} onSaved={(g) => navigate(`/grantet/${g.id}`)} />}
    </>
  );
}
