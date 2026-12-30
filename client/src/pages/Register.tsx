import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { Logo } from "../components/Logo";
import { SIZE } from "../labels";
import type { Options } from "../types";
import { Checks, Field, Form, PageHead, Select } from "../ui";

export function Register({ options, onDone }: { options: Options; onDone: () => Promise<void> }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:py-12">
      <Logo />
      <div className="mt-6"><PageHead art="farm" title="Regjistro biznesin" sub="Pas regjistrimit i sheh menjëherë grantet që i përshtaten biznesit tënd." /></div>
      <div className="card p-5 sm:p-8">
        <Form submit="Krijo llogarinë" onSubmit={async (v, f) => {
          await api("/auth/register", "POST", { ...v, code: v.code || undefined, interests: f.getAll("interests") });
          navigate("/", { replace: true });
          await onDone();
        }}>
          <Field label="Emri i biznesit"><input className="input" name="businessName" required /></Field>
          <Field label="NUI" hint="9 shifra"><input className="input" name="nui" inputMode="numeric" pattern="\d{9}" title="9 shifra" required /></Field>
          <Field label="Sektori"><Select name="sector" options={options.sectors} defaultValue={params.get("sector") ?? undefined} /></Field>
          <Field label="Komuna"><Select name="municipality" options={options.municipalities} defaultValue={params.get("municipality") ?? undefined} /></Field>
          <Field label="Madhësia"><Select name="size" options={SIZE} defaultValue={params.get("size") ?? undefined} /></Field>
          <Field label="Telefoni"><input className="input" name="phone" type="tel" autoComplete="tel" /></Field>
          <Field label="Emri dhe mbiemri"><input className="input" name="name" autoComplete="name" required /></Field>
          <Field label="Email"><input className="input" name="email" type="email" autoComplete="email" required /></Field>
          <Field label="Fjalëkalimi" hint="Së paku 8 karaktere"><input className="input" name="password" type="password" minLength={8} autoComplete="new-password" required /></Field>
          <Field label="Kodi i referimit" hint="Nëse të ka ftuar një partner"><input className="input" name="code" defaultValue={params.get("ref") ?? ""} /></Field>
          <Checks name="interests" title="Çfarë të intereson?" note="mund ta ndryshosh më vonë" options={options.interests.map((v) => [v, v])} />
        </Form>
      </div>
      <p className="mt-4 text-sm"><Link className="link" to="/">Kthehu te kyçja</Link></p>
    </main>
  );
}
