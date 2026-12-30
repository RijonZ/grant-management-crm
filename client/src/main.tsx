import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { DEMO } from "./api";
import { App } from "./App";
import "./index.css";

function DemoNote() {
  return <p className="pointer-events-none fixed inset-x-0 bottom-3 z-20 mx-auto w-fit max-w-[calc(100%-1.5rem)] rounded-full bg-night px-4 py-2 text-center text-[0.8125rem] font-semibold text-white shadow-lift">Version demonstrues. Ndryshimet nuk ruhen.</p>;
}

createRoot(document.getElementById("root")!).render(<StrictMode><BrowserRouter><App />{DEMO && <DemoNote />}</BrowserRouter></StrictMode>);
