import { useState } from "react";
import { EMOTES, playEmote, stopEmote, useEmote } from "@/lib/emote";

/** Round "Anim" button. Tap it and a wheel with every imported animation pops out; tap one to see the player perform it. */
export function AnimWheel() {
  const [open, setOpen] = useState(false);
  const active = useEmote();
  const outer = EMOTES.slice(0, 18), inner = EMOTES.slice(18);
  const ring = (list: typeof EMOTES, radius: number, offset: number) => list.map((e, i) => {
    const a = (i / list.length) * Math.PI * 2 - Math.PI / 2 + offset;
    return <button key={e.key} title={e.label} onClick={() => playEmote(e.key)}
      className={"absolute grid h-[38px] w-[38px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border text-base shadow-lg transition active:scale-90 " + (active === e.key ? "border-amber-300 bg-amber-300 text-black" : "border-white/20 bg-[#16201c]/95 text-white")}
      style={{ left: 150 + Math.cos(a) * radius, top: 150 + Math.sin(a) * radius }}>{e.icon}</button>;
  });
  return <>
    <button onClick={() => setOpen(o => !o)} aria-label="Animations"
      style={{ right: "calc(12px + var(--mm,156px) + 52px)", top: "calc(14px + env(safe-area-inset-top))" }} className="fixed z-[178] grid h-9 w-9 place-items-center rounded-full border border-amber-300/40 bg-[#1b2a22]/95 text-[11px] font-black text-amber-200 shadow-xl backdrop-blur active:scale-95">Anim</button>
    {open && <div className="fixed right-2 top-1/2 z-[179] h-[300px] w-[300px] -translate-y-1/2 select-none rounded-full border border-amber-300/25 bg-[#0b120f]/80 shadow-2xl backdrop-blur-md">
      {ring(outer, 122, 0)}{ring(inner, 70, .26)}
      <button onClick={() => { stopEmote(); }} className="absolute left-1/2 top-1/2 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-red-500/85 text-[10px] font-black text-white shadow-lg active:scale-95">Stop</button>
      <button onClick={() => setOpen(false)} aria-label="Close" className="absolute -right-1 -top-1 grid h-8 w-8 place-items-center rounded-full bg-white/15 text-sm text-white">✕</button>
      {active && <div className="pointer-events-none absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/70 px-3 py-1 text-[10px] font-bold text-amber-200">{EMOTES.find(e => e.key === active)?.label}</div>}
    </div>}
  </>;
}
