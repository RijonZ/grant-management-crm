import { Check, Clock, Minus, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Scene, type Art } from "./components/Scene";
import { APPLICATION, deadline, daysUntil, tone, type Tone } from "./labels";
import type { Match } from "./types";

const TONE: Record<Tone, string> = {
  neutral: "bg-[#e8eee6] text-[#4a5b51]", blue: "bg-[#dcebfb] text-[#1d5a91]", green: "bg-[#d9f3e1] text-[#115e39]",
  amber: "bg-[#ffeec5] text-[#744c00]", red: "bg-[#fde4dc] text-[#9b3420]",
};
/** Statusi shkruhet gjithmonë me fjalë, jo vetëm me ngjyrë. */
export const Badge = ({ t = "neutral", children }: { t?: Tone; children: ReactNode }) => (
  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[0.8125rem] font-bold whitespace-nowrap ${TONE[t]}`}><span aria-hidden className="size-1.5 rounded-full bg-current" />{children}</span>
);
export const Status = ({ value, labels }: { value: string; labels: Record<string, string> }) => <Badge t={tone(value)}>{labels[value]}</Badge>;
export const Deadline = ({ value }: { value: string }) => {
  const closed = new Date(value) < new Date();
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[0.8125rem] font-bold whitespace-nowrap ${closed ? TONE.neutral : daysUntil(value) <= 14 ? TONE.amber : TONE.green}`}><Clock size={13} aria-hidden />{deadline(value)}</span>;
};

export const PageHead = ({ title, sub, children, art = "farm", lead }: { title: ReactNode; sub?: ReactNode; children?: ReactNode; art?: Art; lead?: ReactNode }) => (
  <div className="hero relative mb-7 overflow-hidden rounded-3xl shadow-lift">
    <Scene art={art} className="absolute right-0 bottom-0 hidden h-full max-h-72 w-[46%] md:block" />
    <div className="relative flex min-h-56 flex-col justify-center p-6 sm:p-9 md:w-[60%]">
      {lead}
      <h1 className="title">{title}</h1>
      {sub && <div className="mt-3 max-w-xl leading-relaxed text-muted">{sub}</div>}
      {children && <div className="mt-6 flex flex-wrap gap-2.5">{children}</div>}
    </div>
  </div>
);

export const Section = ({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) => (
  <section className="card min-w-0 p-5 sm:p-6">
    <div className="mb-5 flex items-center justify-between gap-3">
      <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>
      {action && <div className="shrink-0">{action}</div>}
    </div>
    {children}
  </section>
);

export const Empty = ({ children }: { children: ReactNode }) => <p className="py-2 text-muted">{children}</p>;
export const ErrorText = ({ children }: { children: ReactNode }) =>
  children ? <p role="alert" className="rounded-xl bg-[#fde4dc] px-4 py-3 font-medium text-sm text-late">{children}</p> : null;
export const Loading = ({ error, retry }: { error: string; retry: () => void }) =>
  error ? (
    <div className="space-y-3"><ErrorText>{error}</ErrorText><button className="btn btn-quiet" onClick={retry}>Provo përsëri</button></div>
  ) : (
    <div role="status" className="animate-pulse space-y-4"><span className="sr-only">Duke ngarkuar…</span>
      <div className="h-56 rounded-3xl bg-[#d6e4d6]" /><div className="grid gap-5 sm:grid-cols-3"><div className="h-36 rounded-2xl bg-white" /><div className="h-36 rounded-2xl bg-white" /><div className="h-36 rounded-2xl bg-white" /></div></div>
  );

export const Field = ({ label, hint, children, wide }: { label: string; hint?: string; children: ReactNode; wide?: boolean }) => (
  <label className={`block ${wide ? "sm:col-span-2" : ""}`}>
    <span className="mb-1 block text-sm font-semibold">{label}</span>
    {children}
    {hint && <span className="mt-1 block text-[0.8125rem] text-muted">{hint}</span>}
  </label>
);

type SelectProps = { name?: string; value?: string; defaultValue?: string; onChange?: (v: string) => void; options: string[] | Record<string, string>; placeholder?: string; label?: string; className?: string };
export function Select({ options, placeholder, onChange, label, className = "input", ...rest }: SelectProps) {
  const entries = Array.isArray(options) ? options.map((o) => [o, o]) : Object.entries(options);
  return (
    <select aria-label={label} className={className} onChange={onChange && ((e) => onChange(e.target.value))} {...rest}>
      {placeholder != null && <option value="">{placeholder}</option>}
      {entries.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
}

export const Checks = ({ name, title, note, options, selected = [] }: { name: string; title: string; note?: string; options: [string, string][]; selected?: string[] }) => (
  <fieldset className="sm:col-span-2"><legend className="mb-1 text-sm font-semibold">{title}{note && <span className="font-normal text-muted"> ({note})</span>}</legend>
    <div className="flex flex-wrap gap-2 text-sm">{options.map(([v, l]) => <label key={v} className="flex min-h-9 items-center gap-2 rounded-full border border-line px-3 transition has-checked:border-pen has-checked:bg-marker-soft"><input type="checkbox" name={name} value={v} defaultChecked={selected.includes(v)} className="size-4 accent-forest" />{l}</label>)}</div>
  </fieldset>
);

/** Fletë anësore: faqja poshtë mbetet e dukshme, që konteksti të mos humbasë. */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="mr-0 ml-auto h-dvh max-h-none w-[min(35rem,100vw)] max-w-none overflow-y-auto bg-white text-ink shadow-lift sm:rounded-l-3xl">
      <div className="min-h-full p-5 sm:p-8">
        <div className="mb-6 flex items-start justify-between gap-4">
          <h2 className="text-2xl leading-tight font-extrabold tracking-tight">{title}</h2>
          <button type="button" aria-label="Mbyll" className="-m-1 grid size-11 shrink-0 place-items-center rounded-full bg-field transition hover:bg-marker" onClick={onClose}><X size={22} /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/** Formular me gjendje dërgimi dhe gabim; vlerat lexohen nga FormData. */
export function Form({ onSubmit, submit, children, className = "grid gap-4 sm:grid-cols-2", reset }: {
  onSubmit: (values: Record<string, string>, form: FormData) => Promise<unknown>; submit: string; children: ReactNode; className?: string; reset?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function handle(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setBusy(true); setError("");
    try {
      await onSubmit(Object.fromEntries(data) as Record<string, string>, data);
      if (reset) form.reset();
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={handle}>
      <div className={className}>{children}</div>
      <div className="mt-4 space-y-3">
        <ErrorText>{error}</ErrorText>
        <button className="btn btn-primary" disabled={busy}>{busy ? "Duke ruajtur…" : submit}</button>
      </div>
    </form>
  );
}

export const MatchChecks = ({ match }: { match: Match }) => (
  <ul className="space-y-1.5 text-sm">
    {match.checks.map((c) => (
      <li key={c.label} className="flex gap-2">
        {c.ok ? <Check size={18} strokeWidth={3} className="mt-px shrink-0 rounded-full bg-[#d9f3e1] p-0.5 text-won" aria-label="Plotësohet" /> : <X size={18} strokeWidth={3} className="mt-px shrink-0 rounded-full bg-[#fde4dc] p-0.5 text-late" aria-label="Nuk plotësohet" />}
        <span><span className="font-semibold">{c.label}:</span> <span className="text-muted">{c.detail}</span></span>
      </li>
    ))}
    <li className="flex gap-2">
      {match.amountFits ? <Check size={18} strokeWidth={3} className="mt-px shrink-0 rounded-full bg-[#d9f3e1] p-0.5 text-won" aria-label="Përputhet" /> : <Minus size={18} strokeWidth={3} className="mt-px shrink-0 rounded-full bg-field p-0.5 text-muted" aria-label="Këshilluese" />}
      <span className="text-muted">{match.amountNote}</span>
    </li>
  </ul>
);

const PATH = ["INTERESTED", "PREPARING", "SUBMITTED"];
/** Rruga e aplikimit në katër hapa. Me `onSet` hapat klikohen; pa të, vetëm lexohen. */
export function Track({ value, onSet, name }: { value: string; onSet?: (status: string) => void; name: string }) {
  const rejected = value === "REJECTED";
  const at = PATH.includes(value) ? PATH.indexOf(value) : 3;
  const steps = [...PATH, rejected ? "REJECTED" : "APPROVED"];
  return (
    <div>
      <ol aria-label={`Rruga e aplikimit: ${name}`} className="grid grid-cols-4">
        {steps.map((s, i) => {
          const done = i < at || (i === 3 && at === 3), now = i === at && !done;
          const dot = i === 3 && at === 3 ? (rejected ? "bg-late text-white" : "bg-won text-white") : done ? "bg-forest text-white" : now ? "bg-marker text-ink ring-4 ring-marker-soft" : "border-2 border-[#c5d5c8] bg-white text-muted";
          const text = <><span className={`relative z-10 mx-auto grid size-8 place-items-center rounded-full text-xs font-extrabold transition ${dot}`}>{done ? (rejected && i === 3 ? <X size={16} aria-hidden /> : <Check size={16} aria-hidden />) : i + 1}</span><span className={`mt-2 block text-center text-[0.8125rem] leading-tight ${i === at ? "font-bold" : "text-muted"}`}>{i === 3 && at < 3 && !onSet ? "Rezultati" : APPLICATION[s]}</span></>;
          return <li key={s} aria-current={i === at ? "step" : undefined} className="relative">{i > 0 && <span aria-hidden className={`absolute top-[0.9rem] right-1/2 h-1 w-full ${i <= at ? "bg-forest" : "bg-line"}`} />}{onSet ? <button type="button" disabled={i === at} onClick={() => onSet(s)} className="block w-full rounded-lg enabled:hover:[&>span:first-child]:bg-marker enabled:hover:[&>span:first-child]:text-ink">{text}</button> : text}</li>;
        })}
      </ol>
      {onSet && !rejected && <button type="button" className="mt-3 min-h-8 text-[0.8125rem] text-muted underline underline-offset-2 hover:text-late" onClick={() => onSet("REJECTED")}>Shëno si të refuzuar</button>}
    </div>
  );
}
