import { useCallback, useEffect, useState } from "react";
import { Route, Routes } from "react-router-dom";
import { api } from "./api";
import { Logo } from "./components/Logo";
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";
import type { Options, User } from "./types";
import { Loading } from "./ui";

export function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [options, setOptions] = useState<Options | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      setOptions(await api<Options>("/auth/options"));
      setUser(await api<User>("/auth/me").catch(() => null));
    } catch (e) { setError((e as Error).message); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  if (!options || user === undefined) return <div className="p-8"><Loading error={error} retry={load} /></div>;
  if (!user) return (
    <Routes>
      <Route path="/regjistrohu" element={<Register options={options} onDone={load} />} />
      <Route path="*" element={<Login options={options} onDone={load} />} />
    </Routes>
  );
  const logout = async () => { await api("/auth/logout", "POST"); window.location.assign("/"); };
  return (
    <main className="mx-auto max-w-xl p-8">
      <Logo />
      <p className="my-6">Mirë se erdhe, {user.name}. Faqet do të shtohen së shpejti.</p>
      <button className="btn" onClick={logout}>Dil</button>
    </main>
  );
}
