import { Copy } from "lucide-react";
import { useState } from "react";

export function CopyLink({ code }: { code: string }) {
  const [status, setStatus] = useState("");
  const link = `${window.location.origin}/regjistrohu?ref=${code}`;
  return (
    <div className="flex gap-2">
      <input className="input" readOnly value={link} aria-label="Lidhja e referimit" onFocus={(e) => e.target.select()} />
      <button type="button" className="btn btn-quiet" onClick={() => navigator.clipboard.writeText(link).then(() => setStatus("U kopjua"), () => setStatus("Kopjoje me dorë"))}><Copy size={16} aria-hidden /><span aria-live="polite">{status || "Kopjo"}</span></button>
    </div>
  );
}
