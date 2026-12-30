import { useCallback, useEffect, useRef, useState } from "react";

/** Versioni pa server, për publikim si faqe statike. Në ndërtimin normal kjo pjesë hiqet krejt. */
export const DEMO = import.meta.env.MODE === "demo";

async function send(path: string, method: string, body?: unknown) {
  try {
    return await fetch(`/api${path}`, {
      method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Nuk ka lidhje me serverin. Provo përsëri.");
  }
}

let refreshing: Promise<boolean> | null = null;
/** Access token skadon shpejt; kërkesat paralele presin të njëjtin rinovim. */
function refreshSession() {
  refreshing ??= send("/auth/refresh", "POST").then((r) => r.ok).finally(() => { refreshing = null; });
  return refreshing;
}

/** Dërgon kërkesën, rinovon sesionin kur duhet dhe hedh gabim me mesazhin e serverit. */
async function request(path: string, method: string, body?: unknown) {
  if (DEMO) return (await import("./demo")).demoRequest(path, method, body);
  let res = await send(path, method, body);
  const needsSession = !path.startsWith("/auth/") || path === "/auth/me";
  if (res.status === 401 && needsSession && (await refreshSession())) res = await send(path, method, body);
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    if (res.status === 401 && needsSession && path !== "/auth/me") window.location.assign("/");
    throw new Error(data?.error ?? "Serveri nuk po përgjigjet. Kontrollo nëse API është aktive.");
  }
  return res;
}

export async function api<T = unknown>(path: string, method = "GET", body?: unknown): Promise<T> {
  return (await request(path, method, body)).json();
}

/** Shkarkon një skedar; si api(), funksionon edhe kur access token ka skaduar. */
export async function download(path: string) {
  const res = await request(path, "GET");
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = /filename="?([^";]+)/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? "eksport.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Ngarkon të dhëna; gjatë ringarkimit mban pamjen e fundit që faqja të mos kërcejë. */
export function useApi<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const latest = useRef(0);
  const reload = useCallback(async () => {
    const request = ++latest.current;
    try {
      const next = await api<T>(path);
      if (request === latest.current) { setData(next); setError(""); }
    } catch (e) {
      if (request === latest.current) setError((e as Error).message);
    }
  }, [path]);
  useEffect(() => { void reload(); return () => { latest.current++; }; }, [reload]);
  return { data, setData, error, reload };
}
