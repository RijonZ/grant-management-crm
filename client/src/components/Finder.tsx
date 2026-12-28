import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApi } from "../api";
import { STAGE } from "../labels";
import type { Business, Grant } from "../types";

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Kërkim i shpejtë nga çdo faqe: Ctrl+K, shkruaj, Enter. Punon edhe pa ë dhe ç. */
export function Finder() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen(true); } };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <>
      <button onClick={() => setOpen(true)} aria-label="Gjej biznes ose thirrje" title="Ctrl+K" className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full px-3 text-sm text-muted transition hover:bg-field hover:text-ink xl:border xl:border-line xl:bg-field"><Search size={19} aria-hidden /><span className="hidden xl:inline">Gjej <kbd className="ml-1 rounded-md bg-white px-1.5 py-0.5 font-sans text-xs">Ctrl K</kbd></span></button>
      {open && <Palette onClose={() => setOpen(false)} />}
    </>
  );
}

function Palette({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const ref = useRef<HTMLDialogElement>(null);
  const { data: businesses } = useApi<Business[]>("/crm/pipeline");
  const { data: grants } = useApi<Grant[]>("/crm/grants");
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  const hits = [
    ...(businesses ?? []).map((b) => ({ to: `/bizneset/${b.id}`, title: b.name, note: `${b.sector}, ${b.municipality}. ${STAGE[b.stage]}` })),
    ...(grants ?? []).map((g) => ({ to: `/grantet/${g.id}`, title: g.title, note: `Thirrje nga ${g.institution}` })),
  ].filter((h) => plain(`${h.title} ${h.note}`).includes(plain(q.trim()))).slice(0, 8);
  const go = (to?: string) => { if (to) { onClose(); navigate(to); } };
  return (
    <dialog ref={ref} aria-label="Gjej" onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} className="mx-auto mt-[12vh] mb-auto w-[min(38rem,calc(100vw-2rem))] overflow-hidden rounded-2xl bg-white text-ink shadow-lift">
      <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} placeholder="Emri i biznesit, komuna ose thirrja" aria-label="Gjej" role="combobox" aria-expanded aria-controls="gjetjet" aria-activedescendant={hits[at] && `gjetja-${at}`}
        className="h-16 w-full border-b border-line px-5 text-xl font-semibold outline-none placeholder:font-normal placeholder:text-muted"
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setAt(Math.min(at + 1, hits.length - 1)); }
          if (e.key === "ArrowUp") { e.preventDefault(); setAt(Math.max(at - 1, 0)); }
          if (e.key === "Enter") { e.preventDefault(); go(hits[at]?.to); }
        }} />
      <ul id="gjetjet" role="listbox" className="max-h-[55vh] overflow-y-auto">
        {hits.map((h, i) => <li key={h.to} id={`gjetja-${i}`} role="option" aria-selected={i === at} onMouseEnter={() => setAt(i)} onClick={() => go(h.to)} className={`cursor-pointer px-5 py-3 ${i === at ? "bg-marker-soft" : ""}`}><span className="font-semibold">{h.title}</span><span className="block text-sm text-muted">{h.note}</span></li>)}
        {businesses && grants && !hits.length && <li className="px-5 py-4 text-muted">Asgjë nuk u gjet për "{q}".</li>}
      </ul>
    </dialog>
  );
}
