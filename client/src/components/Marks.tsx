import { Briefcase, Cpu, Factory, HardHat, Mountain, ShoppingBag, Wheat, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

const SECTOR: Record<string, [LucideIcon, string]> = {
  "Bujqësi": [Wheat, "bg-[#e3f4cf] text-[#41691a]"], Prodhim: [Factory, "bg-[#fde4dc] text-[#a13f26]"], TIK: [Cpu, "bg-[#dcebfb] text-[#1d5a91]"],
  "Ndërtim": [HardHat, "bg-[#ffeec5] text-[#805400]"], Tregti: [ShoppingBag, "bg-[#f8e0ee] text-[#8d2d68]"], "Turizëm": [Mountain, "bg-[#d5f2ea] text-[#0d6656]"], "Shërbime": [Briefcase, "bg-[#e8e5fa] text-[#50449c]"],
};
/** Ikona e sektorit; emri i sektorit shkruhet gjithmonë edhe si tekst. */
export function SectorMark({ sector, large }: { sector: string; large?: boolean }) {
  const [Icon, colors] = SECTOR[sector] ?? [Briefcase, "bg-field text-muted"];
  return <span aria-hidden className={`grid shrink-0 place-items-center ${large ? "size-16 rounded-2xl" : "size-10 rounded-xl"} ${colors}`}><Icon size={large ? 30 : 19} /></span>;
}

const TINTS = ["bg-[#d9f0e3] text-[#0f5f42]", "bg-[#fde4dc] text-[#a13f26]", "bg-[#dcebfb] text-[#1d5a91]", "bg-[#ffeec5] text-[#805400]", "bg-[#e8e5fa] text-[#50449c]"];
export const Avatar = ({ name, size = "size-8 text-xs" }: { name: string; size?: string }) => (
  <span aria-hidden className={`grid shrink-0 place-items-center rounded-full font-bold ${size} ${TINTS[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % TINTS.length]}`}>{name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
);

export const Stat = ({ icon: Icon, tint, label, value, note }: { icon: LucideIcon; tint: string; label: string; value: ReactNode; note?: ReactNode }) => (
  <div className="card lift flex flex-col gap-3 p-5"><span aria-hidden className={`grid size-11 place-items-center rounded-xl ${tint}`}><Icon size={21} /></span>
    <div><p className="text-sm text-muted">{label}</p><p className="mt-0.5 text-2xl font-extrabold tracking-tight whitespace-nowrap xl:text-3xl">{value}</p>{note && <p className="mt-1 text-[0.8125rem] text-muted">{note}</p>}</div></div>
);
