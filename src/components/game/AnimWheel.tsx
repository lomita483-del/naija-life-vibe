import { useEffect, useState } from "react";
import { getEmote } from "@/lib/emote";
import { moveInput, playerPos } from "@/components/world/playerPos";
import { EMOTES, EMOTE_CATS, playEmote, stopEmote, useEmote, type EmoteCat } from "@/lib/emote";

const CAT_ICON: Record<EmoteCat, string> = { Social: "💬", Moves: "🏃", Rest: "🛋️", Activity: "🛠️", Fun: "🎉", Fight: "🥊" };

const FIDGETS = ["UAL_Idle_FoldArms_Loop", "UAL_Idle_TalkingPhone_Loop", "UAL_Idle_Talking_Loop"];

/** Round "Anim" button. Tap it for a categorised animation panel; tap one to see the player perform it. */
export function AnimWheel() {
  const [open, setOpen] = useState(false);
  const [cat, setCat] = useState<EmoteCat>("Social");
  const active = useEmote();
  const list = EMOTES.filter(e => e.cat === cat);
  // idle fidgets: stand still for a while and the character folds their arms, checks their phone or chats to themselves
  useEffect(() => {
    let idle = 0;
    const t = window.setInterval(() => {
      const still = Math.abs(moveInput.fwd) < .05 && Math.abs(moveInput.turn) < .05 && !playerPos.inCar && !document.hidden;
      const cur = getEmote();
      if (!still) { idle = 0; if (cur && FIDGETS.includes(cur)) stopEmote(); return; }
      if (cur) { if (!FIDGETS.includes(cur)) idle = 0; return; }
      idle += 1;
      if (idle >= 14) { idle = 0; const pick = FIDGETS[Math.floor(Math.random() * FIDGETS.length)]!; playEmote(pick); window.setTimeout(() => { if (getEmote() === pick) stopEmote(); }, 6000); }
    }, 1000);
    return () => window.clearInterval(t);
  }, []);
  return <>
    <button onClick={() => setOpen(o => !o)} aria-label="Animations"
      style={{ right: "calc(12px + var(--mm,156px) + 52px)", top: "calc(14px + env(safe-area-inset-top))" }} className="fixed z-[178] grid h-9 w-9 place-items-center rounded-full border border-amber-300/40 bg-[#1b2a22]/95 text-[11px] font-black text-amber-200 shadow-xl backdrop-blur active:scale-95">Anim</button>
    {open && <div className="fixed right-2 top-1/2 z-[179] w-[min(320px,calc(100vw-16px))] -translate-y-1/2 select-none rounded-2xl border border-amber-300/25 bg-[#0b120f]/90 p-2 text-white shadow-2xl backdrop-blur-md">
      <div className="mb-2 flex items-center gap-1">
        <div className="flex flex-1 gap-1 overflow-x-auto">{EMOTE_CATS.map(c => <button key={c} onClick={() => setCat(c)} className={"shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold " + (cat === c ? "bg-amber-300 text-black" : "bg-white/10")}>{CAT_ICON[c]} {c}</button>)}</div>
        <button onClick={() => stopEmote()} className="rounded-full bg-red-500/85 px-2.5 py-1 text-[10px] font-black">Stop</button>
        <button onClick={() => setOpen(false)} aria-label="Close" className="grid h-6 w-6 place-items-center rounded-full bg-white/15 text-xs">✕</button>
      </div>
      <div className="grid max-h-[55vh] grid-cols-4 gap-1.5 overflow-y-auto">
        {list.map(e => <button key={e.key} onClick={() => playEmote(e.key)} className={"flex flex-col items-center gap-0.5 rounded-xl border px-1 py-2 text-center transition active:scale-95 " + (active === e.key ? "border-amber-300 bg-amber-300 text-black" : "border-white/10 bg-white/5")}><span className="text-xl leading-none">{e.icon}</span><span className="text-[9px] font-bold leading-tight">{e.label}</span></button>)}
      </div>
    </div>}
  </>;
}
