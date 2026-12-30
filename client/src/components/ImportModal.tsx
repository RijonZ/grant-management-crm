import Papa from "papaparse";
import { useState } from "react";
import { api } from "../api";
import { SIZE } from "../labels";
import { useSession } from "../session";
import { ErrorText, Modal } from "../ui";

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
const HEADERS: Record<string, string> = {
  emri: "name", "emri i biznesit": "name", biznesi: "name", nui: "nui", "numri unik identifikues": "nui", sektori: "sector",
  komuna: "municipality", aktiviteti: "activity", "aktiviteti ekonomik": "activity", madhesia: "size", interesimet: "interests", interesimi: "interests",
};
type Row = Record<string, string>;
type Result = { created: number; updated: number; errors: { row: number; message: string }[] };
const COLUMNS = [["name", "Emri"], ["nui", "NUI"], ["sector", "Sektori"], ["municipality", "Komuna"], ["size", "Madhësia"]] as const;
type Ready = Record<(typeof COLUMNS)[number][0], string> & { interests?: string[] };

export function ImportModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { options } = useSession();
  const [rows, setRows] = useState<Ready[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  /** Pranon shkrim pa ë/ç dhe shkronja të mëdha/vogla, p.sh. "bujqesi" → "Bujqësi". */
  const normalize = ({ interests, ...row }: Row): Ready => {
    const pick = (list: string[], v = "") => list.find((o) => plain(o) === plain(v)) ?? v;
    const size = Object.entries(SIZE).find(([k, l]) => plain(l) === plain(row.size ?? "") || k === row.size?.toUpperCase());
    return { ...row, ...(interests !== undefined && { interests: interests.split(/[;,]/).map((v) => v.trim()).filter(Boolean).map((v) => pick(options.interests, v)) }), name: row.name?.trim(), nui: row.nui?.trim(), sector: pick(options.sectors, row.sector), municipality: pick(options.municipalities, row.municipality), size: size?.[0] ?? row.size };
  };

  function read(file?: File) {
    setRows([]); setResult(null); setError("");
    if (!file) return;
    Papa.parse<Row>(file, {
      header: true, skipEmptyLines: "greedy", transformHeader: (h) => HEADERS[plain(h)] ?? plain(h),
      error: () => setError("Skedari nuk u lexua."),
      complete: ({ data, meta }) => {
        const missing = COLUMNS.filter(([k]) => !meta.fields?.includes(k)).map(([, l]) => l);
        if (missing.length) setError(`Mungojnë kolonat: ${missing.join(", ")}`);
        else if (!data.length) setError("Skedari nuk ka rreshta.");
        else if (data.length > 2000) setError("Lejohen deri në 2000 rreshta për skedar.");
        else setRows(data.map(normalize));
      },
    });
  }
  async function send() {
    setBusy(true); setError("");
    try { setResult(await api<Result>("/crm/businesses/import", "POST", { rows })); onDone(); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return (
    <Modal title="Importo biznese nga CSV" onClose={onClose}>
      {result ? (
        <div className="space-y-4 text-sm">
          <p className="text-base"><b>{result.created}</b> të reja, <b>{result.updated}</b> të përditësuara, <b>{result.errors.length}</b> të refuzuara.</p>
          {result.errors.length > 0 && <ul className="max-h-48 list-disc space-y-1 overflow-y-auto pl-5 text-late">{result.errors.map((e) => <li key={e.row}>Rreshti {e.row}: {e.message}</li>)}</ul>}
          <button className="btn btn-primary" onClick={onClose}>Mbyll</button>
        </div>
      ) : (
        <div className="space-y-4 text-sm">
          <p className="text-muted">Bizneset lidhen sipas NUI: të rejat shtohen, ekzistueset përditësohen pa ndryshuar fazën e shitjes. <a className="link" href="/biznese-shembull.csv" download>Shkarko shembullin</a></p>
          <p className="text-muted">Kolona "Interesimet" është opsionale. Disa vlera ndahen me pikëpresje: {options.interests.join("; ")}.</p>
          <input type="file" accept=".csv,text/csv" aria-label="Skedari CSV" className="block w-full file:mr-3 rounded-xl border-2 border-dashed border-[#b9cbbf] bg-field p-4 file:rounded-xl file:border-0 file:bg-forest file:px-4 file:py-2.5 file:font-semibold file:text-white" onChange={(e) => read(e.target.files?.[0])} />
          <ErrorText>{error}</ErrorText>
          {rows.length > 0 && (
            <>
              <div className="overflow-x-auto border border-line">
                <table className="w-full text-left"><thead className="border-b border-line text-muted"><tr>{COLUMNS.map(([k, l]) => <th key={k} className="px-3 py-2 font-medium">{l}</th>)}</tr></thead>
                  <tbody className="divide-y divide-line">{rows.slice(0, 5).map((r, i) => <tr key={i}>{COLUMNS.map(([k]) => <td key={k} className="px-3 py-2">{k === "size" ? SIZE[r[k]] ?? r[k] : r[k]}</td>)}</tr>)}</tbody></table>
              </div>
              {rows.length > 5 && <p className="text-muted">Dhe {rows.length - 5} rreshta të tjerë.</p>}
              <button className="btn btn-primary" disabled={busy} onClick={send}>{busy ? "Duke importuar…" : `Importo ${rows.length} rreshta`}</button>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
