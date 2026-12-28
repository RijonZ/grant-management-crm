import { shortDate } from "../labels";

/** Komunikimet për javë. Çdo kolonë ka vlerën në majë, prandaj nuk duhet bosht y. */
export function WeekChart({ weeks }: { weeks: { from: string; count: number }[] }) {
  const max = Math.max(1, ...weeks.map((w) => w.count));
  return (
    <ul className="flex h-60 gap-2">
      {weeks.map((w, i) => (
        <li key={w.from} aria-label={`Java nga ${shortDate(w.from)}: ${w.count} komunikime`} className="flex min-w-0 flex-1 flex-col">
          <span className="flex flex-1 flex-col items-center justify-end border-b border-line">
            <span className="mb-1 text-sm font-bold">{w.count}</span>
            <span className={`w-full max-w-9 rounded-t-lg ${i === weeks.length - 1 ? "bg-gold" : "bg-[#2b8a66]"}`} style={{ height: `${(w.count / max) * 78}%` }} />
          </span>
          <span className={`mt-2 h-4 text-center text-[0.8125rem] whitespace-nowrap text-muted ${i % 2 ? "invisible" : ""}`}>{shortDate(w.from)}</span>
        </li>
      ))}
    </ul>
  );
}
