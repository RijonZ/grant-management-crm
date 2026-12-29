import { Building2, CalendarDays, HandCoins, Handshake, LogOut, Sun, TrendingUp } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Navigate, NavLink, Outlet, Route, Routes } from "react-router-dom";
import { api } from "./api";
import { Bell } from "./components/Bell";
import { Logo } from "./components/Logo";
import { Avatar } from "./components/Marks";
import { Finder } from "./components/Finder";
import { ROLE } from "./labels";
import { BusinessDetail } from "./pages/BusinessDetail";
import { Businesses } from "./pages/Businesses";
import { ClientPortal } from "./pages/ClientPortal";
import { GrantDetail } from "./pages/GrantDetail";
import { Grants } from "./pages/Grants";
import { Login } from "./pages/Login";
import { Partners } from "./pages/Partners";
import { PartnerPortal } from "./pages/PartnerPortal";
import { Pipeline } from "./pages/Pipeline";
import { Register } from "./pages/Register";
import { Tasks } from "./pages/Tasks";
import { Today } from "./pages/Today";
import { SessionContext, useSession } from "./session";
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
    <SessionContext.Provider value={{ user, options, logout }}>
      <Routes>
        {user.role === "CLIENT" ? <Route element={<PortalLayout title="Portali i klientit" />}><Route path="/" element={<ClientPortal />} /></Route>
          : user.role === "PARTNER" ? <Route element={<PortalLayout title="Portali i partnerit" />}><Route path="/" element={<PartnerPortal />} /></Route>
          : (
            <Route element={<StaffLayout />}>
              <Route path="/" element={<Today />} />
              <Route path="/bizneset" element={<Businesses />} />
              <Route path="/bizneset/:id" element={<BusinessDetail />} />
              <Route path="/shitjet" element={<Pipeline />} />
              <Route path="/detyrat" element={<Tasks />} />
              <Route path="/grantet" element={<Grants />} />
              <Route path="/grantet/:id" element={<GrantDetail />} />
              <Route path="/partneret" element={<Partners />} />
            </Route>
          )}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </SessionContext.Provider>
  );
}

const NAV = [["/", "Sot", Sun], ["/bizneset", "Bizneset", Building2], ["/shitjet", "Shitjet", TrendingUp], ["/detyrat", "Java", CalendarDays], ["/grantet", "Grantet", HandCoins], ["/partneret", "Partnerët", Handshake]] as const;

function Account() {
  const { user, logout } = useSession();
  return (
    <>
      <span className="ml-1 hidden items-center gap-2.5 sm:flex"><Avatar name={user.name} size="size-10 text-sm" /><span className="hidden text-sm leading-tight xl:block"><b className="block font-bold">{user.name}</b><span className="text-[0.8125rem] text-muted">{ROLE[user.role]}</span></span></span>
      <button onClick={logout} aria-label="Dil" title="Dil" className="grid size-11 place-items-center rounded-full transition hover:bg-field"><LogOut size={19} aria-hidden /></button>
    </>
  );
}
const PANEL = "inset-x-4 top-18 sm:left-auto sm:w-96";

function StaffLayout() {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[84rem] flex-wrap items-center gap-x-4 px-4 sm:px-6 lg:h-18 lg:flex-nowrap xl:gap-x-8">
          <Logo className="py-3" />
          <nav aria-label="Kryesore" className="order-last flex w-full justify-between pb-2 lg:order-none lg:w-auto lg:justify-start lg:gap-1 lg:pb-0">
            {NAV.map(([to, label, Icon]) => (
              <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => `flex min-h-11 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-xs font-bold transition sm:text-sm lg:flex-none lg:flex-row lg:gap-2 lg:px-3.5 ${isActive ? "bg-night text-white [&>svg]:text-marker" : "text-muted hover:bg-field hover:text-ink"}`}><Icon size={18} aria-hidden />{label}</NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center"><Finder /><Bell panel={PANEL} /><Account /></div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[84rem] px-4 pt-5 pb-20 sm:px-6 sm:pt-7"><Outlet /></main>
    </>
  );
}

function PortalLayout({ title }: { title: string }) {
  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-4"><Logo /><span className="hidden text-sm text-muted sm:inline">{title}</span></div>
          <div className="flex items-center"><Bell panel={PANEL} /><Account /></div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pt-5 pb-20 sm:px-6 sm:pt-7"><Outlet /></main>
    </>
  );
}
