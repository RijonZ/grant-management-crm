import type { ReactNode } from "react";

export type Art = "farm" | "city" | "path" | "calendar" | "growth" | "bridge" | "all";

const Tree = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><rect x="-2" y="-14" width="4" height="16" rx="2" fill="#0d3a2b" /><ellipse cy="-28" rx="13" ry="18" fill="#58b368" /><path d="M0-46a13 18 0 0 1 0 36Z" fill="#3f9a5a" /></g>
);
const House = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><rect x="-32" y="-38" width="64" height="40" fill="#fff6e3" /><rect x="8" y="-38" width="24" height="40" fill="#f0dfbd" /><path d="M-40-36 0-66 40-36Z" fill="#f2795b" /><path d="M0-66 40-36H8Z" fill="#d8603f" /><rect x="-22" y="-26" width="13" height="13" rx="2" fill="#2a7d61" /><rect x="-3" y="-22" width="13" height="24" rx="2" fill="#17624a" /></g>
);
const Tower = ({ x, y, w, h, c, d }: { x: number; y: number; w: number; h: number; c: string; d: string }) => (
  <g transform={`translate(${x} ${y})`}><rect width={w} height={h} y={-h} rx="4" fill={c} /><path d={`M${w * .68} ${-h}h${w * .32 - 4}q4 0 4 4V0h${-w * .32}Z`} fill={d} />
    {Array.from({ length: Math.floor((h - 14) / 20) }, (_, r) => [0, 1].map((k) => <rect key={`${r}${k}`} x={w * .14 + k * w * .27} y={-h + 12 + r * 20} width={w * .16} height="10" rx="1.5" fill={(r + k) % 3 ? "#ffe6a3" : "#1b6b51"} />))}</g>
);
const Coins = ({ x, y, n }: { x: number; y: number; n: number }) => (
  <g>{Array.from({ length: n }, (_, i) => <g key={i} transform={`translate(${x} ${y - i * 11})`}><path d="M-26-5v8a26 8 0 0 0 52 0v-8Z" fill="#dc9f2c" /><ellipse cy="-5" rx="26" ry="8" fill="#ffd062" /><ellipse cy="-5" rx="17" ry="4.6" fill="none" stroke="#dc9f2c" strokeWidth="2" /></g>)}</g>
);

const MOTIF: Record<Art, ReactNode> = {
  farm: <><Tree x={352} y={246} s={1.1} /><g transform="translate(486 240)"><rect x="-13" y="-72" width="26" height="74" fill="#cfe0d5" /><rect x="3" y="-72" width="10" height="74" fill="#a9c4b4" /><path d="M-13-71a13 13 0 0 1 26 0Z" fill="#ffd062" /></g><House x={424} y={244} s={1.2} /><Tree x={548} y={250} s={1.25} /><Tree x={578} y={254} s={0.85} /></>,
  city: <><Tower x={350} y={256} w={44} h={82} c="#9ed3b4" d="#7dbb99" /><Tower x={402} y={252} w={52} h={138} c="#fff6e3" d="#ecd9b3" /><Tower x={462} y={252} w={46} h={104} c="#f2795b" d="#d8603f" /><Tower x={516} y={256} w={54} h={76} c="#ffd062" d="#e3ac3c" /><Tree x={336} y={258} s={0.8} /><Tree x={592} y={262} /></>,
  path: <><path d="M330 322C420 306 556 300 508 268s-128-24-92-54 92-14 98-36" fill="none" stroke="#f7ecd0" strokeWidth="15" strokeLinecap="round" /><path d="M330 322C420 306 556 300 508 268s-128-24-92-54 92-14 98-36" fill="none" stroke="#d9b56a" strokeWidth="2" strokeDasharray="7 9" />
    {[[514, 176, "#c9f268", 1.15], [410, 218, "#ffd062", .9], [522, 276, "#f2795b", 1]].map(([x, y, c, s]) => <g key={String(x)} transform={`translate(${x} ${y}) scale(${s})`}><rect x="-2" y="-52" width="4" height="54" rx="2" fill="#fff" /><path d="M2-52h34l-9 11 9 11H2Z" fill={String(c)} /></g>)}<Tree x={350} y={256} /><Tree x={588} y={262} s={1.1} /></>,
  calendar: <><Tree x={352} y={254} s={1.1} /><g transform="translate(396 112)"><rect y="6" width="164" height="146" rx="16" fill="#09281e" opacity=".3" /><rect width="164" height="146" rx="16" fill="#fff" /><path d="M0 16A16 16 0 0 1 16 0h132a16 16 0 0 1 16 16v22H0Z" fill="#f2795b" /><rect x="36" y="-9" width="9" height="24" rx="4.5" fill="#ffd062" /><rect x="119" y="-9" width="9" height="24" rx="4.5" fill="#ffd062" />
    {Array.from({ length: 15 }, (_, i) => <rect key={i} x={15 + (i % 5) * 28} y={52 + Math.floor(i / 5) * 29} width="21" height="21" rx="6" fill={i === 7 ? "#17624a" : [1, 5, 12].includes(i) ? "#c9f268" : "#e6efe2"} />)}<path d="m76 91 5 5 9-10" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></g><Tree x={590} y={262} /></>,
  growth: <><Coins x={376} y={258} n={2} /><Coins x={442} y={256} n={5} /><Coins x={508} y={258} n={8} /><g transform="translate(508 166)"><path d="M0 0C0-26 2-38 0-62" fill="none" stroke="#8fd46a" strokeWidth="5" strokeLinecap="round" /><path d="M0-24c-30 2-38-14-40-30 26-2 38 10 40 30Z" fill="#c9f268" /><path d="M1-42c28 0 38-14 40-32-26-2-40 10-40 32Z" fill="#8fd46a" /></g><Tree x={584} y={262} s={1.05} /></>,
  bridge: <><House x={362} y={254} s={0.95} /><path d="M396 246Q460 150 526 246" fill="none" stroke="#ffd062" strokeWidth="7" strokeLinecap="round" />{[418, 440, 461, 482, 504].map((x, i) => <path key={x} d={`M${x} ${[221, 203, 198, 203, 221][i]}V250`} stroke="#ffd062" strokeWidth="3" />)}<rect x="388" y="244" width="146" height="10" rx="5" fill="#fff6e3" /><Tower x={530} y={256} w={50} h={92} c="#9ed3b4" d="#7dbb99" /><Tree x={600} y={264} s={0.9} /></>,
  all: <><Tower x={404} y={234} w={38} h={72} c="#9ed3b4" d="#7dbb99" /><Tower x={446} y={232} w={42} h={112} c="#fff6e3" d="#ecd9b3" /><Tower x={492} y={236} w={38} h={82} c="#ffd062" d="#e3ac3c" /><House x={190} y={262} s={1.15} /><Tree x={118} y={268} s={1.2} /><Tree x={250} y={266} s={0.9} /><Tree x={378} y={246} s={0.8} /><Tree x={556} y={250} s={1.1} /><Tree x={590} y={258} s={0.8} /></>,
};

/** Peizazh i qetë: diell, male, kodra dhe një motiv që i takon faqes. */
export const Scene = ({ art, className = "", wide }: { art: Art; className?: string; wide?: boolean }) => (
  <svg aria-hidden viewBox="0 0 640 320" preserveAspectRatio={wide ? "xMidYMax slice" : "xMaxYMax meet"} className={`pointer-events-none ${className}`}>
    <circle cx="566" cy="84" r="58" fill="#ffd062" opacity=".14" /><circle cx="566" cy="84" r="36" fill="#ffd062" />
    <path d={wide ? "M0 236 90 160Q112 142 134 160L196 206 292 118Q314 98 336 118L424 196 500 150Q520 138 540 150L640 220V320H0Z" : "M170 320 306 164Q324 146 342 164L396 214 468 136Q486 118 504 136L640 252V320Z"} fill="#1d6a51" />
    <path d={wide ? "M0 250C120 206 250 220 350 246S560 250 640 214V320H0Z" : "M120 320C240 236 350 232 440 246S580 254 640 226V320Z"} fill="#2b8a66" />
    {MOTIF[art]}
    <path d={wide ? "M0 270C150 250 330 292 640 256V320H0Z" : "M60 320C240 262 440 284 640 258V320Z"} fill="#46a873" />
    {[0, 1, 2, 3].map((i) => <path key={i} d={`M${(wide ? 40 : 250) + i * 105} 320q${14 + i * 4}-22 ${64 + i * 6}-${38 - i * 2}`} fill="none" stroke="#7fcf7f" strokeWidth="4" strokeLinecap="round" opacity=".6" />)}
  </svg>
);
