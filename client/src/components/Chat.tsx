import { Send } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, useApi } from "../api";
import { date, daysUntil, time } from "../labels";
import { ErrorText, Section } from "../ui";

type Message = { id: number; text: string; author: string; fromClient: boolean; createdAt: string };
const day = (v: string) => { const d = daysUntil(v); return d === 0 ? "Sot" : d === -1 ? "Dje" : date(v); };

/** Biseda mes klientit dhe ekipit; e njëjta pamje në të dy anët. `client` tregon kush po shikon. */
export function Chat({ title, path, client, onSent }: { title: string; path: string; client?: boolean; onSent?: () => void }) {
  const { data, error, reload } = useApi<{ messages: Message[]; hasClient: boolean }>(path);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const list = useRef<HTMLOListElement>(null);
  const lastId = data?.messages.at(-1)?.id;

  useEffect(() => {
    const refresh = () => { if (!document.hidden) void reload(); };
    const timer = setInterval(refresh, 10_000);
    document.addEventListener("visibilitychange", refresh);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [reload]);
  // Vetëm lista lëviz te mesazhi i fundit, jo e gjithë faqja.
  useEffect(() => { if (list.current) list.current.scrollTop = list.current.scrollHeight; }, [lastId]);

  async function send(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setFailed("");
    try { await api(path, "POST", { text }); setText(""); await reload(); onSent?.(); }
    catch (x) { setFailed((x as Error).message); } finally { setBusy(false); }
  }
  const messages = data?.messages ?? [];
  return (
    <Section title={title}>
      {!data ? <p className="text-sm text-muted">{error || "Duke ngarkuar…"}</p> : !data.hasClient ? <p className="text-sm text-muted">Ky biznes nuk ka ende llogari në portal. Biseda hapet sapo klienti të regjistrohet.</p> : (
        <>
          {messages.length ? (
            <ol ref={list} tabIndex={0} aria-label="Mesazhet" aria-live="polite" className="max-h-80 space-y-3 overflow-y-auto pr-1">
              {messages.map((m, i) => {
                const mine = m.fromClient === !!client;
                return (
                  <li key={m.id}>
                    {(i === 0 || day(messages[i - 1].createdAt) !== day(m.createdAt)) && <p className="mb-3 text-center text-[0.8125rem] font-semibold text-muted">{day(m.createdAt)}</p>}
                    <div className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
                      <p className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm break-words whitespace-pre-wrap ${mine ? "rounded-br-md bg-forest text-white" : "rounded-bl-md bg-field"}`}>{m.text}</p>
                      <span className="mt-1 px-1 text-xs text-muted">{mine && client ? "Ti" : m.author}, {time(m.createdAt)}</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : <p className="text-sm text-muted">{client ? "Pyet çfarë të duhet. Konsulenti e merr mesazhin menjëherë." : "Ende nuk ka mesazhe. Klienti njoftohet në portal kur i shkruan."}</p>}
          <form onSubmit={send} className="mt-4 flex items-end gap-2">
            <textarea className="input" rows={2} maxLength={1000} required aria-label="Mesazhi" placeholder="Shkruaj mesazhin" value={text} onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (text.trim()) e.currentTarget.form?.requestSubmit(); } }} />
            <button className="btn btn-primary shrink-0" disabled={busy || !text.trim()} aria-label="Dërgo mesazhin"><Send size={17} aria-hidden /></button>
          </form>
          <div className="mt-3 empty:hidden"><ErrorText>{failed}</ErrorText></div>
        </>
      )}
    </Section>
  );
}
