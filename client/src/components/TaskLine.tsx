import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { date, daysUntil, TASK, time } from "../labels";
import type { Task } from "../types";

/** Data e re ruan orën e detyrës. */
export function movedTo(t: Task, day: Date) {
  const due = new Date(t.dueAt), next = new Date(day);
  next.setHours(due.getHours(), due.getMinutes(), 0, 0);
  return next.toISOString();
}

export function TaskLine({ task: t, onChange, hideBusiness, compact }: { task: Task; onChange: () => void; hideBusiness?: boolean; compact?: boolean }) {
  const [error, setError] = useState("");
  const days = daysUntil(t.dueAt), late = !t.done && days < 0;
  const patch = (body: unknown) => { setError(""); api(`/crm/tasks/${t.id}`, "PATCH", body).then(onChange, (x: Error) => setError(x.message)); };
  const postpone = () => { const d = new Date(); d.setDate(d.getDate() + Math.max(days, -1) + 1); patch({ dueAt: movedTo(t, d) }); };
  return (
    <div className="flex items-start gap-2.5 text-sm">
      <input type="checkbox" checked={t.done} aria-label={`Përfundo: ${t.title}`} className="mt-0.5 size-5 shrink-0 accent-forest" onChange={(e) => patch({ done: e.target.checked })} />
      <div className="min-w-0 flex-1">
        <p className={`leading-snug font-bold ${t.done ? "text-muted line-through" : ""}`}>{t.title}</p>
        {!hideBusiness && t.business && <Link draggable={false} className="link" to={`/bizneset/${t.business.id}`}>{t.business.name}</Link>}
        <p className="text-muted">{TASK[t.type]}, <span className={late ? "font-semibold text-late" : ""}>{compact && !late ? time(t.dueAt) : `${date(t.dueAt)}, ${time(t.dueAt)}`}</span>{!compact && `, ${t.assignee.name}`}</p>
        {compact && <p className="text-muted">{t.assignee.name}</p>}
        {!t.done && <button className="min-h-7 text-[0.8125rem] text-muted underline underline-offset-2 hover:text-pen" onClick={postpone}>{late ? "Sille te sot" : "Shtyje një ditë"}</button>}
        {error && <p role="alert" className="text-late">{error}</p>}
      </div>
    </div>
  );
}
