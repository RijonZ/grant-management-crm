const FILL = ["#17624a", "#2b8a66", "#46a873", "#7cc48f", "#ffd062", "#f2795b"];
/** Vlera dhe përqindja shkruhen gjithmonë. `stages` u jep hapave ngjyra sipas radhës. */
export function BarList({ rows, total, stages }: { rows: { label: string; count: number }[]; total: number; stages?: boolean }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <ul className="space-y-3.5">
      {rows.map((r, i) => (
        <li key={r.label} className="text-sm">
          <span className="flex justify-between gap-3"><span className="font-medium">{r.label}</span><span className="tabular-nums"><b>{r.count}</b> <span className="text-muted">({total ? Math.round((r.count / total) * 100) : 0}%)</span></span></span>
          <span className="mt-1.5 block h-2.5 overflow-hidden rounded-full bg-field"><span className="block h-full rounded-full" style={{ width: `${(r.count / max) * 100}%`, background: stages ? FILL[i] : "#2b8a66" }} /></span>
        </li>
      ))}
    </ul>
  );
}
