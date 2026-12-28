import { Bell as BellIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api, useApi } from "../api";
import { date, daysUntil, shortDate, time } from "../labels";

type Item = { id: number; title: string; body: string; readAt: string | null; createdAt: string; businessId: number | null };
const when = (v: string) => (daysUntil(v) === 0 ? `Sot, ${time(v)}` : shortDate(v));

const ARRIVED = "crm:njoftim";
/** Rifreskon faqen kur vjen njoftim i ri, që statuset poshtë të përputhen me të. */
export function useOnNotification(reload: () => void) {
  useEffect(() => { window.addEventListener(ARRIVED, reload); return () => window.removeEventListener(ARRIVED, reload); }, [reload]);
}

/** Njoftimet rifreskohen çdo 30 sekonda. `panel` cakton vendin e dritares sipas faqes. */
export function Bell({ panel }: { panel: string }) {
  const { data, setData, error, reload } = useApi<{ items: Item[]; unread: number }>("/notifications");
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  const latestId = data ? data.items[0]?.id ?? 0 : null;
  const seenId = useRef<number | null>(null);
  useEffect(() => {
    if (latestId !== null && seenId.current !== null && latestId > seenId.current) window.dispatchEvent(new Event(ARRIVED));
    if (latestId !== null) seenId.current = latestId;
  }, [latestId]);
  useEffect(() => {
    if (open) return; // lista nuk ndryshon ndërsa lexohet
    const refresh = () => { if (!document.hidden) void reload(); };
    const timer = setInterval(refresh, 30_000);
    document.addEventListener("visibilitychange", refresh);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [open, reload]);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open]);

  function toggle() {
    setOpen(!open);
    if (open || !data?.unread) return;
    // Numri zerohet, por të rejat mbeten të theksuara derisa mbyllet dritarja.
    setData({ ...data, unread: 0 });
    api("/notifications/read", "POST", { upToId: data.items[0].id }).catch(() => reload());
  }
  const unread = data?.unread ?? 0;
  return (
    <div ref={root} className="relative">
      <button ref={button} onClick={toggle} aria-expanded={open} aria-label={unread ? `Njoftimet, ${unread} të palexuara` : "Njoftimet"} className="relative grid size-11 place-items-center rounded-full transition hover:bg-field">
        <BellIcon size={20} aria-hidden />
        {unread > 0 && <span aria-hidden className="absolute top-0.5 right-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-late px-1 text-xs font-bold text-white">{unread > 9 ? "9+" : unread}</span>}
      </button>
      {open && (
        <div role="region" aria-label="Njoftimet" className={`fixed z-30 max-h-[70dvh] overflow-y-auto rounded-2xl border border-line bg-white text-ink shadow-lift ${panel}`}>
          <h2 className="border-b border-line px-4 py-3 font-semibold">Njoftimet</h2>
          {!data ? <p className="p-4 text-sm text-muted">{error || "Duke ngarkuar…"}</p> : !data.items.length ? <p className="p-4 text-sm text-muted">Ende nuk ke njoftime.</p> : (
            <ul className="divide-y divide-line">
              {data.items.map((n) => {
                const content = <>
                  <span className="flex items-baseline justify-between gap-3"><span className="font-semibold">{n.title}{!n.readAt && <span className="sr-only"> (i ri)</span>}</span><time dateTime={n.createdAt} title={date(n.createdAt)} className="shrink-0 text-xs text-muted">{when(n.createdAt)}</time></span>
                  <span className="mt-0.5 block text-muted">{n.body}</span>
                </>;
                const style = `block px-4 py-3 text-sm ${n.readAt ? "" : "bg-marker-soft"}`;
                return <li key={n.id}>{n.businessId ? <Link to={`/bizneset/${n.businessId}`} onClick={() => setOpen(false)} className={`${style} hover:bg-field`}>{content}</Link> : <div className={style}>{content}</div>}</li>;
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
