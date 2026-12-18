import { useState } from "react";
import { X } from "lucide-react";
import { Casino } from "@/components/game/CivicApps2";
import { CASINO_FLOORS, CASINO_VIP_MIN } from "@/components/game/casinoInterior";

/** Gaming spots open the real casino (existing casino_play economy, server-side payouts and limits) with the chosen game preselected. */
export function CasinoPanel({ game, vip, onClose }: { game: string; vip: boolean; onClose: () => void }) {
  return (<div className="absolute inset-0 z-[90] flex items-end justify-center bg-black/60 p-2 sm:items-center" onClick={onClose}>
    <div className="flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-3xl bg-[#f3eefb] text-[#1b1722] shadow-2xl" onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between bg-[#2a0e4a] px-4 py-3 text-[#f0cf72]"><div><div className="text-[10px] tracking-widest text-white/60">♛ OASIS GRAND CASINO</div><b className="text-sm">{game === "vip" ? "VIP membership" : ({ slots: "Slot machine", roulette: "Roulette table", dice: "Dice table", coin: "Coin table" } as Record<string, string>)[game] ?? "Gaming table"}</b></div><button onClick={onClose}><X size={18} /></button></div>
      <div className="space-y-3 overflow-y-auto p-3 pb-6">
        {game === "vip"
          ? <p className="rounded-2xl bg-white p-4 text-sm">{vip ? "✅ You hold VIP access. The private gaming rooms and the VIP lounge are open to you." : `VIP access is granted to players holding a balance of ₦${CASINO_VIP_MIN.toLocaleString("en-NG")} or more. Keep that balance and the VIP rooms, the VIP lounge level and the private tables unlock.`}</p>
          : <Casino here="michael-casino" start={game} only={["slots", "roulette", "dice", "coin"].includes(game) ? game : undefined} />}
      </div></div></div>);
}

/** Casino lift with doors and a floor indicator. Floor 2 (VIP level) needs VIP access. */
export function CasinoLift({ from, vip, onClose, onArrive }: { from: number; vip: boolean; onClose: () => void; onArrive: (floor: number) => void }) {
  const [phase, setPhase] = useState<"pick" | "closing" | "moving" | "opening">("pick");
  const [shown, setShown] = useState(from); const [denied, setDenied] = useState<string | null>(null);
  const go = (n: number) => {
    if (n === from || phase !== "pick") return; setDenied(null);
    const targetFloor = CASINO_FLOORS.find(f => f.n === n);
    if (targetFloor && "vip" in targetFloor && targetFloor.vip && !vip) { setDenied("VIP members only: a balance of ₦5,000,000 or more is required."); return; }
    setPhase("closing");
    window.setTimeout(() => {
      setPhase("moving"); const dir = n > shown ? 1 : -1; let f = shown;
      const t = window.setInterval(() => { f += dir; setShown(f); if (f === n) { window.clearInterval(t); onArrive(n); setPhase("opening"); window.setTimeout(onClose, 900); } }, 700);
    }, 800);
  };
  const open = phase === "pick" || phase === "opening";
  return (<div className="absolute inset-0 z-[90] flex items-center justify-center bg-black/60 p-3" onClick={phase === "pick" ? onClose : undefined}>
    <div className="w-full max-w-sm rounded-3xl bg-[#2a0e4a] p-4 text-white shadow-2xl" onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between"><b className="text-sm text-[#f0cf72]">♛ Casino Lift</b>{phase === "pick" && <button onClick={onClose}><X size={18} /></button>}</div>
      <div className="mt-3 flex gap-3">
        <div className="relative h-36 flex-1 overflow-hidden rounded-xl border border-[#d9b04c]/40 bg-[#241a30]">
          <div className="absolute inset-y-0 left-0 w-1/2 bg-[#c8b27a] transition-transform duration-700" style={{ transform: open ? "translateX(-100%)" : "translateX(0)" }} />
          <div className="absolute inset-y-0 right-0 w-1/2 bg-[#d6c28a] transition-transform duration-700" style={{ transform: open ? "translateX(100%)" : "translateX(0)" }} />
          <div className="absolute inset-0 flex items-center justify-center text-[11px] text-white/60">{open ? "Doors open" : phase === "closing" ? "Doors closing" : "Moving"}</div>
        </div>
        <div className="flex w-24 flex-col items-center justify-center rounded-xl bg-black/50 py-2"><div className="text-[10px] text-white/50">FLOOR</div><div className="font-mono text-4xl font-black text-[#f0cf72]">{CASINO_FLOORS[shown]?.label}</div><div className="text-center text-[10px] text-white/60">{phase === "moving" ? "▲▼" : CASINO_FLOORS[shown]?.name}</div></div>
      </div>
      <div className="mt-3 grid gap-2">
        {[...CASINO_FLOORS].reverse().map(f => { const ok = !("vip" in f && f.vip) || vip; return <button key={f.n} disabled={phase !== "pick" || f.n === from} onClick={() => go(f.n)}
          className={"rounded-xl px-3 py-3 text-left text-xs font-bold disabled:opacity-40 " + (f.n === from ? "bg-[#d9b04c]/30" : ok ? "bg-white/15" : "bg-white/5 text-white/50")}><span className="mr-2 font-mono text-base">{f.label}</span>{f.name}{!ok && " 🔒 VIP"}</button>; })}
      </div>
      {denied && <p className="mt-3 rounded-xl bg-red-500/20 p-2 text-center text-xs font-bold text-red-200">⛔ {denied}</p>}
    </div></div>);
}
