import { Plus } from "lucide-react";
import { useState } from "react";
import { api, useApi } from "../api";
import { CopyLink } from "../components/CopyLink";
import { Avatar } from "../components/Marks";
import { count } from "../labels";
import { isAdmin, useSession } from "../session";
import { Empty, Field, Form, Loading, Modal, PageHead, Select } from "../ui";

type Partner = { id: number; name: string; category: string; code: string; contact: { name: string; email: string } | null; referrals: number; clients: number };

export function Partners() {
  const { user, options } = useSession();
  const { data, error, reload } = useApi<Partner[]>("/crm/partners");
  const [adding, setAdding] = useState(false);
  const [created, setCreated] = useState<{ name: string; code: string; email: string } | null>(null);
  if (!data) return <Loading error={error} retry={reload} />;
  const close = () => { setAdding(false); setCreated(null); };
  const brought = data.reduce((s, p) => s + p.referrals, 0), won = data.reduce((s, p) => s + p.clients, 0);
  const max = Math.max(1, ...data.map((p) => p.referrals));
  return (
    <>
      <PageHead art="bridge" title={<>{count(data.length, "partner solli", "partnerë sollën")} <mark>{count(brought, "biznes", "biznese")}</mark>, {won} u {won === 1 ? "bë klient" : "bënë klientë"}</>} sub="Çdo partner ka kodin e vet dhe sheh vetëm klientët që ka referuar. Një katror është një biznes i referuar; i errët, kur u bë klient.">
        {isAdmin(user) && <button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={16} />Shto partner</button>}
      </PageHead>
      {data.length ? (
        <ul className="space-y-3">
          {[...data].sort((a, b) => b.referrals - a.referrals).map((p) => (
            <li key={p.id} className="grid gap-x-8 gap-y-4 card lift p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_12rem] md:items-center">
              <div className="flex items-center gap-4"><Avatar name={p.name} size="size-13 text-base" /><div className="min-w-0"><p className="text-lg font-extrabold tracking-tight">{p.name}</p><p className="text-sm text-muted">{p.category}. {p.contact ? <>{p.contact.name}, <a className="link break-words" href={`mailto:${p.contact.email}`}>{p.contact.email}</a></> : "Pa llogari"}</p></div></div>
              <div>
                <span aria-hidden className="flex flex-wrap gap-1">{max <= 40 && Array.from({ length: p.referrals }, (_, i) => <span key={i} className={`size-7 rounded-lg ${i < p.clients ? "bg-forest" : "bg-[#cfe8d6]"}`} />)}</span>
                <p className="mt-1.5 text-sm"><b>{count(p.referrals, "referim", "referime")}</b>, {count(p.clients, "klient", "klientë")}</p>
              </div>
              <p className="w-fit rounded-xl border-2 border-dashed border-[#8fb59f] bg-marker-soft px-4 py-2 text-lg md:justify-self-end font-bold tracking-wide"><span className="sr-only">Kodi: </span>{p.code}</p>
            </li>
          ))}
        </ul>
      ) : <Empty>Ende nuk ka partnerë.</Empty>}
      {(adding || created) && (
        <Modal title={created ? "Partneri u shtua" : "Shto partner"} onClose={close}>
          {created ? (
            <div className="space-y-4 text-sm">
              <p><b className="font-semibold">{created.name}</b> mund të kyçet me <b className="font-semibold">{created.email}</b> dhe fjalëkalimin që caktove. Dërgoja këtë lidhje referimi:</p>
              <CopyLink code={created.code} />
              <button className="btn btn-primary" onClick={close}>Mbyll</button>
            </div>
          ) : (
            <Form submit="Krijo partnerin" onSubmit={async (v) => {
              const p = await api<Partner>("/crm/partners", "POST", v);
              setCreated({ name: p.name, code: p.code, email: v.email });
              await reload();
            }}>
              <Field label="Emri i partnerit"><input className="input" name="name" required autoFocus /></Field>
              <Field label="Kategoria"><Select name="category" options={options.partnerCategories} /></Field>
              <Field label="Personi kontaktues"><input className="input" name="contactName" required /></Field>
              <Field label="Email për kyçje"><input className="input" name="email" type="email" autoComplete="off" required /></Field>
              <Field label="Fjalëkalimi fillestar" hint="Së paku 8 karaktere. Jepja partnerit në mënyrë të sigurt." wide><input className="input" name="password" type="password" minLength={8} autoComplete="new-password" required /></Field>
            </Form>
          )}
        </Modal>
      )}
    </>
  );
}
