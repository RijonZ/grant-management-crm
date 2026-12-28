import { ArrowRight, Building2, Handshake, ShieldCheck, UserRound } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api, useApi } from "../api";
import { Logo } from "../components/Logo";
import { Scene } from "../components/Scene";
import { count, euro } from "../labels";
import type { Grant, Options } from "../types";
import { Deadline, ErrorText, Field, Form, Select } from "../ui";

const DEMO = [
  ["admin@demo.test", "Administrator", "Gjithë ekipi", ShieldCheck, "bg-[#d9f0e3] text-[#0f5f42]"], ["konsulent@demo.test", "Konsulent", "Puna e vet", UserRound, "bg-[#dcebfb] text-[#1d5a91]"],
  ["klient@demo.test", "Klient", "Biznesi i vet", Building2, "bg-[#ffeec5] text-[#805400]"], ["partner@demo.test", "Partner", "Referimet e veta", Handshake, "bg-[#fde4dc] text-[#a13f26]"],
] as const;
type Check = { open: number; calls: Pick<Grant, "id" | "title" | "institution" | "deadline" | "minAmount" | "maxAmount">[] };

/** Faqja e parë punon para se të kyçesh: një fjali që tregon a ka grant për biznesin. */
export function Login({ options, onDone }: { options: Options; onDone: () => Promise<void> }) {
  const [error, setError] = useState("");
  const [size, setSize] = useState("SMALL");
  const [sector, setSector] = useState("Bujqësi");
  const [municipality, setMunicipality] = useState("Rahovec");
  const profile = new URLSearchParams({ sector, municipality, size });
  const { data, error: checkError } = useApi<Check>(`/check?${profile}`);
  const signIn = async (email: string, password: string) => { await api("/auth/login", "POST", { email, password }); await onDone(); };
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_31rem]">
      <section className="hero relative flex flex-col overflow-hidden px-5 pt-6 pb-44 sm:px-10 sm:pb-64 lg:px-14 lg:pt-9">
        <Scene art="all" wide className="absolute inset-x-0 bottom-0 h-auto w-full" />
        <div className="relative flex items-center justify-between"><Logo /><a className="link flex min-h-11 items-center text-sm lg:hidden" href="#kycu">Kyçu</a></div>
        <div className="relative mt-10 max-w-3xl lg:mt-14">
          <h1 className="font-semibold text-muted">A ka grant për biznesin tim?</h1>
          <p className="mt-3 text-[clamp(1.6rem,3.3vw,2.7rem)] leading-[1.45] font-extrabold tracking-[-0.03em]">
            Biznesi im është{" "}<Select label="Madhësia" className="inline-pick" value={size} onChange={setSize} options={{ MICRO: "mikro", SMALL: "i vogël", MEDIUM: "i mesëm", LARGE: "i madh" }} />, merret me{" "}
            <Select label="Sektori" className="inline-pick" value={sector} onChange={setSector} options={Object.fromEntries(options.sectors.map((s) => [s, s === "TIK" ? s : s.toLowerCase()]))} />{" "}dhe ndodhet në{" "}
            <Select label="Komuna" className="inline-pick" value={municipality} onChange={setMunicipality} options={options.municipalities} />.
          </p>
        </div>
        <div aria-live="polite" className="relative mt-8 max-w-3xl">
          <ErrorText>{checkError}</ErrorText>
          {data && <div className="rounded-3xl bg-white p-5 text-[#14291f] shadow-lift [--color-ink:#14291f] [--color-muted:#55675d] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold tracking-tight">{data.calls.length ? `${count(data.calls.length, "thirrje e hapur", "thirrje të hapura")} për këtë profil` : "Tani nuk ka thirrje të hapur për këtë profil"}</h2>
              <Link className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-forest px-4 text-sm font-bold text-white transition hover:bg-night" to={`/regjistrohu?${profile}`}>Regjistro këtë biznes<ArrowRight size={16} aria-hidden /></Link>
            </div>
            {data.calls.length ? <ul className="mt-4 space-y-2">{data.calls.map((g) => (
              <li key={g.id} className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 rounded-2xl bg-field px-4 py-3"><span className="min-w-0 flex-1 basis-56"><span className="block font-bold">{g.title}</span><span className="text-sm text-muted">{g.institution}</span></span><span className="font-extrabold">deri {euro(g.maxAmount)}</span><Deadline value={g.deadline} /></li>
            ))}</ul> : <p className="mt-2 text-muted">Regjistrohu dhe do të njoftohesh kur të hapet një thirrje që i përshtatet.</p>}
          </div>}
        </div>
      </section>
      <main id="kycu" className="flex flex-col justify-center bg-white px-5 py-10 sm:px-10">
        <h2 className="text-2xl font-extrabold tracking-tight">Mirë se erdhe</h2>
        <p className="mt-1 text-muted">Zgjidh një rol dhe provo sistemin. Të dhënat janë fiktive.</p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {DEMO.map(([email, role, note, Icon, tint]) => <li key={email}><button className="card lift flex h-full w-full items-center gap-3 p-3.5 text-left hover:border-pen" onClick={() => { setError(""); signIn(email, "Demo2026!").catch((e: Error) => setError(e.message)); }}>
            <span aria-hidden className={`order-first grid size-11 shrink-0 place-items-center rounded-xl ${tint}`}><Icon size={21} /></span><span className="min-w-0"><span className="block font-bold">{role}</span><span className="block text-[0.8125rem] text-muted">{note}</span></span></button></li>)}
        </ul>
        <div className="mt-3 empty:hidden"><ErrorText>{error}</ErrorText></div>
        <div className="my-8 flex items-center gap-4 text-sm text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">ose kyçu me llogari</div>
        <Form submit="Kyçu" className="grid gap-4" onSubmit={(v) => signIn(v.email, v.password)}>
          <Field label="Email"><input className="input" name="email" type="email" autoComplete="username" required /></Field>
          <Field label="Fjalëkalimi"><input className="input" name="password" type="password" autoComplete="current-password" required /></Field>
        </Form>
      </main>
    </div>
  );
}
