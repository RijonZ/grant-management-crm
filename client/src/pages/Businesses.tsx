import { Check, Download, Plus, Search, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, download, useApi } from "../api";
import { ImportModal } from "../components/ImportModal";
import { Avatar, SectorMark } from "../components/Marks";
import { FitSheet, type Cell } from "../components/FitSheet";
import { APPLICATION, count, daysUntil, euro, SIZE, SOURCE, STAGE, STATUS } from "../labels";
import { isAdmin, useSession } from "../session";
import type { Business, Grant } from "../types";
import { Checks, Empty, ErrorText, Field, Form, Loading, Modal, PageHead, Select } from "../ui";

type Row = Business & { cells: Cell[] };
type Call = Pick<Grant, "id" | "title" | "deadline" | "minAmount" | "maxAmount">;
type Data = { total: number; pageSize: number; items: Row[]; grants: Call[] };

/** Një qelizë = një biznes përballë një thirrjeje. Ngjyra lime do të thotë: mundësi që askush nuk e ka prekur. */
function FitCell({ cell: c, off, onClick, label }: { cell: Cell; off: boolean; onClick: () => void; label: string }) {
  const missing = c.match.checks.filter((x) => !x.ok).map((x) => x.label.toLowerCase());
  const [text, style] = c.status ? [APPLICATION[c.status], c.status === "APPROVED" ? "bg-won font-bold text-white" : c.status === "REJECTED" ? "bg-[#fde4dc] font-bold text-[#9b3420]" : "bg-night font-bold text-white"]
    : off ? ["Joaktiv", "text-muted"]
    : c.match.eligible ? (c.match.amountFits ? ["Përshtatet", "bg-marker font-bold"] : ["Shuma jashtë", "bg-marker-soft font-semibold ring-1 ring-inset ring-[#d5ec9c]"])
    : [`Jo: ${missing.join(", ")}`, "text-muted"];
  return <button onClick={onClick} aria-label={`${label}: ${text}`} className={`flex min-h-12 w-full items-center gap-1.5 rounded-xl px-3 text-left text-[0.8125rem] leading-tight transition hover:shadow-soft hover:ring-2 hover:ring-pen ${style}`}>{text === "Përshtatet" && <Check size={15} strokeWidth={3} aria-hidden className="shrink-0" />}{text}</button>;
}

export function Businesses() {
  const { user, options } = useSession();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState(params.get("q") ?? "");
  const [failed, setFailed] = useState("");
  const [open, setOpen] = useState<{ business: number; grant: number } | null>(null);
  const [modal, setModal] = useState<"new" | "import" | null>(null);
  const { data, error, reload } = useApi<Data>(`/crm/businesses?${params}`);

  // Filtrat ruhen në URL, që lista të mbetet e njëjtë kur kthehesh nga profili.
  const set = (key: string, value: string) => setParams((old) => {
    const p = new URLSearchParams(old);
    if (value) p.set(key, value); else p.delete(key);
    if (key !== "page") p.delete("page");
    return p;
  }, { replace: true });
  useEffect(() => {
    if (text === (params.get("q") ?? "")) return;
    const t = setTimeout(() => set("q", text), 250);
    return () => clearTimeout(t);
  });
  const exportParams = new URLSearchParams(params);
  exportParams.delete("page");
  const page = Number(params.get("page") ?? 1);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const filter = (key: string, label: string, opts: string[] | Record<string, string>) =>
    <Select label={label} value={params.get(key) ?? ""} onChange={(v) => set(key, v)} options={opts} placeholder={label} />;

  const row = open && data?.items.find((b) => b.id === open.business);
  const call = open && data?.grants.find((g) => g.id === open.grant);
  const isOff = (b: Row) => b.status === "INACTIVE";
  const cellOf = (b: Row, g: Call) => b.cells.find((c) => c.grantId === g.id)!;
  const untouched = data ? data.items.filter((b) => !isOff(b)).reduce((s, b) => s + b.cells.filter((c) => !c.status && c.match.eligible && c.match.amountFits).length, 0) : 0;

  return (
    <>
      <PageHead art="city" title={data ? <>{count(data.total, "biznes", "biznese")} përballë {count(data.grants.length, "thirrjeje", "thirrjeve")} të hapura</> : "Bizneset"}
        sub={data && <>Në këtë faqe ka <mark className="font-semibold text-ink">{count(untouched, "mundësi", "mundësi")}</mark> ku përshtaten kriteret dhe shuma, por askush nuk ka aplikuar. Kliko një qelizë për të parë pse.</>}>
        {isAdmin(user) && <>
          <button className="btn btn-quiet" disabled={!data?.total} title="Eksporton bizneset sipas filtrave të zgjedhur"
            onClick={() => { setFailed(""); download(`/crm/businesses/export?${exportParams}`).catch((e: Error) => setFailed(e.message)); }}><Download size={16} />Eksporto CSV</button>
          <button className="btn btn-quiet" onClick={() => setModal("import")}><Upload size={16} />Importo CSV</button>
        </>}
        <button className="btn btn-primary" onClick={() => setModal("new")}><Plus size={16} />Shto biznes</button>
      </PageHead>
      <div className="mb-4 empty:hidden"><ErrorText>{failed}</ErrorText></div>
      <div className="card mb-5 grid grid-cols-2 gap-2 p-3 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr] max-lg:[&>:last-child]:col-span-2">
        <div className="relative col-span-2 lg:col-span-1">
          <Search size={16} aria-hidden className="absolute top-3.5 left-3 text-muted" />
          <input className="input pl-9" type="search" aria-label="Kërko" placeholder="Emri, NUI, aktiviteti ose kontakti" value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        {filter("sector", "Sektori", options.sectors)}
        {filter("municipality", "Komuna", options.municipalities)}
        {filter("size", "Madhësia", SIZE)}
        {filter("interest", "Interesimi", options.interests)}
        {filter("status", "Statusi", STATUS)}
      </div>
      {error || !data ? <Loading error={error} retry={reload} /> : data.items.length === 0 ? (
        <div className="card p-6"><Empty>Asnjë biznes nuk përputhet me këta filtra.</Empty>
          <button className="btn btn-quiet" onClick={() => { setText(""); setParams({}); }}>Pastro filtrat</button></div>
      ) : (
        <>
          <ul className="space-y-3 lg:hidden">
            {data.items.map((b) => {
              const shown = data.grants.filter((g) => { const c = cellOf(b, g); return c.status || (c.match.eligible && !isOff(b)); });
              return (
                <li key={b.id} className="card p-4"><div className="flex gap-3"><SectorMark sector={b.sector} /><div className="min-w-0"><Link className="name text-lg" to={`/bizneset/${b.id}`}>{b.name}</Link>
                  <p className="text-sm text-muted">{b.sector}, {b.municipality}, {SIZE[b.size]}. {STAGE[b.stage]}</p></div></div>
                  {shown.length ? <ul className="mt-2 space-y-1">{shown.map((g) => <li key={g.id} className="grid grid-cols-[minmax(0,1fr)_8rem] items-center gap-3 text-sm"><span>{g.title}</span><FitCell cell={cellOf(b, g)} off={isOff(b)} label={`${b.name}, ${g.title}`} onClick={() => setOpen({ business: b.id, grant: g.id })} /></li>)}</ul> : <p className="mt-2 text-sm">Asnjë thirrje e hapur nuk i përshtatet.</p>}
                </li>
              );
            })}
          </ul>
          <div className="card hidden overflow-x-auto p-4 lg:block">
            <table className="w-full border-separate border-spacing-1 text-left">
              <thead><tr className="align-bottom"><th className="min-w-56 pb-2 text-sm">Biznesi</th><th className="min-w-28 pb-2 text-sm">Faza</th>
                {data.grants.map((g) => <th key={g.id} className="w-36 min-w-32 px-2.5 pb-2 text-[0.8125rem] leading-tight font-bold"><Link className="hover:text-pen hover:underline" to={`/grantet/${g.id}`}>{g.title}</Link><span className="mt-1 block font-normal text-muted">{daysUntil(g.deadline)} ditë, deri {euro(g.maxAmount)}</span></th>)}</tr></thead>
              <tbody>
                {data.items.map((b) => (
                  <tr key={b.id}>
                    <th scope="row" className="border-t border-line py-2.5 pr-3 font-normal"><div className="flex items-center gap-3"><SectorMark sector={b.sector} /><div><Link className="name" to={`/bizneset/${b.id}`}>{b.name}</Link><span className="block text-[0.8125rem] text-muted">{b.sector}, {b.municipality}, {SIZE[b.size].toLowerCase()}</span></div></div></th>
                    <td className="border-t border-line text-sm"><div className="flex items-center gap-2">{b.owner && <Avatar name={b.owner.name} />}<div><b className="font-bold">{STAGE[b.stage]}</b><span className="block text-[0.8125rem] text-muted">{b.owner?.name ?? "Pa përgjegjës"}</span></div></div></td>
                    {data.grants.map((g) => <td key={g.id} className="border-t border-line p-0 pt-1"><FitCell cell={cellOf(b, g)} off={isOff(b)} label={`${b.name}, ${g.title}`} onClick={() => setOpen({ business: b.id, grant: g.id })} /></td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <div className="mt-4 flex items-center justify-end gap-3 text-sm">
              <span className="text-muted">Faqja {page} nga {pages}</span>
              <button className="btn btn-quiet" disabled={page <= 1} onClick={() => set("page", String(page - 1))}>Mbrapa</button>
              <button className="btn btn-quiet" disabled={page >= pages} onClick={() => set("page", String(page + 1))}>Para</button>
            </div>
          )}
        </>
      )}
      {row && call && <FitSheet business={row} grant={call} cell={cellOf(row, call)} onClose={() => setOpen(null)} onChange={reload} />}
      {modal === "import" && <ImportModal onClose={() => setModal(null)} onDone={reload} />}
      {modal === "new" && (
        <Modal title="Shto biznes" onClose={() => setModal(null)}>
          <Form submit="Ruaj biznesin" onSubmit={async (v, f) => {
            const b = await api<Business>("/crm/businesses", "POST", { ...v, investmentAmount: v.investmentAmount ? Number(v.investmentAmount) : null, interests: f.getAll("interests") });
            navigate(`/bizneset/${b.id}`);
          }}>
            <Field label="Emri"><input className="input" name="name" required autoFocus /></Field>
            <Field label="NUI" hint="9 shifra"><input className="input" name="nui" inputMode="numeric" pattern="\d{9}" title="9 shifra" required /></Field>
            <Field label="Sektori"><Select name="sector" options={options.sectors} /></Field>
            <Field label="Komuna"><Select name="municipality" options={options.municipalities} /></Field>
            <Field label="Madhësia"><Select name="size" options={SIZE} /></Field>
            <Field label="Burimi"><Select name="source" options={SOURCE} defaultValue="PHONE" /></Field>
            <Field label="Aktiviteti ekonomik" wide><input className="input" name="activity" /></Field>
            <Field label="Nevoja për investim"><input className="input" name="investmentNeed" /></Field>
            <Field label="Shuma e planifikuar (€)"><input className="input" name="investmentAmount" type="number" min={0} step={1} /></Field>
            <Checks name="interests" title="Interesimet" options={options.interests.map((v) => [v, v])} />
          </Form>
        </Modal>
      )}
    </>
  );
}
