import { date } from "../labels";

export type Moment = { at: string; label: string; strong?: boolean };
const DAY = 86_400_000;

/** Lumi i kohës: çfarë ka ndodhur majtas, çfarë vjen djathtas, "Sot" ndërmjet. Një shkallë e vetme për të gjitha. */
export function River({ rows }: { rows: { name: string; moments: Moment[] }[] }) {
  const now = Date.now();
  const all = rows.flatMap((r) => r.moments.map((m) => new Date(m.at).getTime()));
  const from = Math.min(now - 10 * DAY, ...all) - 2 * DAY, to = Math.max(now + 20 * DAY, ...all) + 3 * DAY;
  const x = (t: number) => ((t - from) / (to - from)) * 100;
  return (
    <figure className="relative">
      <div className="relative ml-20 h-8 text-[0.8125rem] sm:ml-28">
        <span className="absolute left-0 text-muted">{x(now) > 28 && date(new Date(from).toISOString())}</span>
        <span className="absolute -translate-x-1/2 font-bold" style={{ left: `${x(now)}%` }}><span className="rounded-full bg-coral px-2.5 py-1 text-ink">Sot</span></span>
        <span className="absolute right-0 text-muted">{x(now) < 72 && date(new Date(to).toISOString())}</span>
      </div>
      <ul>
        {rows.map((r) => (
          <li key={r.name} className="flex h-11 items-center border-t border-line text-sm">
            <span className="w-20 shrink-0 text-muted sm:w-28">{r.name}</span>
            <span className="relative h-full flex-1">
              <span aria-hidden className="absolute inset-y-0 w-0.5 bg-coral" style={{ left: `${x(now)}%` }} />
              {r.moments.map((m, i) => (
                <span key={i} tabIndex={0} role="img" aria-label={`${date(m.at)}: ${m.label}`} className="group absolute top-1/2 grid size-6 -translate-1/2 place-items-center hover:z-20 focus:z-20" style={{ left: `${x(new Date(m.at).getTime())}%` }}>
                  <span className={`block rounded-full ring-2 ring-white ${m.strong ? "size-5 bg-gold" : "size-3.5 bg-[#2b8a66]"}`} />
                  <span aria-hidden className={`pointer-events-none absolute bottom-full hidden w-56 rounded-xl bg-night p-3 text-[0.8125rem] leading-snug text-white group-hover:block group-focus:block ${x(new Date(m.at).getTime()) > 50 ? "right-0" : "left-0"}`}><b>{date(m.at)}</b><br />{m.label}</span>
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
