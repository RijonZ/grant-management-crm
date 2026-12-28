import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { SectorMark } from "./Marks";
import { date, euro } from "../labels";
import type { Business, Grant, Match } from "../types";
import { ErrorText, MatchChecks, Modal, Track } from "../ui";

export type Cell = { grantId: number; status: string | null; match: Match };

/** Takimi i një biznesi me një thirrje: pse përshtatet dhe ku ka arritur aplikimi. */
export function FitSheet({ business: b, grant: g, cell: c, onClose, onChange }: {
  business: Business; grant: Pick<Grant, "id" | "title" | "deadline" | "minAmount" | "maxAmount">; cell: Cell; onClose: () => void; onChange: () => Promise<void>;
}) {
  const [error, setError] = useState("");
  const set = (status: string) => { setError(""); api(`/crm/grants/${g.id}/applications/${b.id}`, "PUT", { status }).then(onChange, (e: Error) => setError(e.message)); };
  return (
    <Modal title={b.name} onClose={onClose}>
      <div className="mb-4"><SectorMark sector={b.sector} large /></div><p className="text-lg font-bold">{g.title}</p>
      <p className="text-muted">{euro(g.minAmount)} – {euro(g.maxAmount)}, mbyllet më {date(g.deadline)}</p>
      <div className="my-6 rounded-2xl bg-field p-5"><MatchChecks match={c.match} />{b.investmentAmount != null && <p className="mt-3 text-sm">Investimi i planifikuar: <b>{euro(b.investmentAmount)}</b></p>}{b.unsubscribed && <p className="mt-3 text-sm text-late">Biznesi nuk dëshiron komunikim marketingu.</p>}</div>
      {c.status ? <><h3 className="mb-3 font-bold">Aplikimi</h3><Track name={g.title} value={c.status} onSet={set} /></>
        : c.match.eligible && b.status !== "INACTIVE" ? <button className="btn btn-primary" onClick={() => set("INTERESTED")}>Regjistro interesimin</button>
        : <p>{b.status === "INACTIVE" ? "Biznesi është joaktiv, prandaj nuk propozohet për thirrje." : "Kriteret nuk plotësohen, prandaj aplikimi nuk propozohet."}</p>}
      <div className="mt-4 empty:hidden"><ErrorText>{error}</ErrorText></div>
      <p className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm"><Link className="link" to={`/bizneset/${b.id}`}>Hap dosjen e biznesit</Link><Link className="link" to={`/grantet/${g.id}`}>Hap thirrjen</Link></p>
    </Modal>
  );
}
