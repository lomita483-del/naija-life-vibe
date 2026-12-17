import { useEffect, useState } from "react";
import { toast } from "sonner";
import { rp } from "@/lib/civic";
import { playEmote, stopEmote } from "@/lib/emote";
import { setHomeLook, useHomeLook, type Lights, type Bright } from "@/lib/homeLook";
import { STATIONS, playStation, radioNow, onRadio } from "@/lib/homeRadio";

type Yard = { has_home: boolean; balance: number; garden_in: number; dishes_in: number; pet_fee: number; pet: null | { kind: string; name: string; fed_in: number; play_in: number; hungry: boolean } };
const wait = (m: number) => m > 0 ? ` · ${m >= 60 ? Math.ceil(m / 60) + "h" : m + "m"}` : "";
const Seg = <T extends string>({ value, opts, on }: { value: T; opts: [T, string][]; on: (v: T) => void }) =>
  <div className="flex gap-1 rounded-lg bg-white/10 p-0.5">{opts.map(([v, l]) => <button key={v} onClick={() => on(v)} className={"flex-1 rounded-md px-2 py-1 text-[10px] font-bold " + (value === v ? "bg-emerald-400 text-black" : "text-white/70")}>{l}</button>)}</div>;

/** The "⋯" menu inside a home: lights, brightness, radio, yard, graphics, go outside. */
export function HomeMenu({ onClose, onExit, onYard }: { onClose: () => void; onExit: () => void; onYard: () => void }) {
  const look = useHomeLook();
  const [st, setSt] = useState<string | null>(radioNow());
  useEffect(() => onRadio(() => setSt(radioNow())), []);
  const gfx = (() => { try { return String(JSON.parse(localStorage.getItem("phoneSettings") || "{}").graphics || "auto"); } catch { return "auto"; } })();
  const setGfx = (g: string) => { try { const s = JSON.parse(localStorage.getItem("phoneSettings") || "{}"); s.graphics = g; localStorage.setItem("phoneSettings", JSON.stringify(s)); toast.success("Graphics saved. Re-enter your home to apply."); } catch { /* optional */ } onClose(); };
  return <div className="absolute right-2 top-12 z-[70] w-[min(300px,calc(100%-16px))] space-y-2 rounded-2xl border border-white/15 bg-[#0b1417]/95 p-3 text-white shadow-2xl backdrop-blur-xl">
    <div className="flex items-center justify-between"><b className="text-xs">Home menu</b><button onClick={onClose}>✕</button></div>
    <button onClick={() => { onClose(); onExit(); }} className="w-full rounded-lg bg-white/10 px-3 py-2 text-left text-xs font-bold">🚪 Go outside</button>
    <button onClick={() => { onClose(); onYard(); }} className="w-full rounded-lg bg-white/10 px-3 py-2 text-left text-xs font-bold">🌿 Your yard <span className="font-normal text-white/50">· garden, pets, dishes</span></button>
    <div><div className="mb-1 text-[10px] font-bold text-white/60">💡 Lights</div><Seg<Lights> value={look.lights} opts={[["auto", "Auto"], ["on", "On"], ["off", "Off"]]} on={v => setHomeLook({ lights: v })} /></div>
    <div><div className="mb-1 text-[10px] font-bold text-white/60">☀️ Brightness</div><Seg<Bright> value={look.bright} opts={[["dim", "Dim"], ["normal", "Normal"], ["bright", "Bright"]]} on={v => setHomeLook({ bright: v })} /></div>
    <div><div className="mb-1 text-[10px] font-bold text-white/60">📻 Radio</div>
      <div className="space-y-1">{STATIONS.map(s => <button key={s.id} onClick={() => playStation(st === s.id ? null : s.id)} className={"flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs font-bold " + (st === s.id ? "bg-emerald-400 text-black" : "bg-white/10")}><span>{s.icon} {s.name}</span><span>{st === s.id ? "■ Stop" : "▶"}</span></button>)}</div></div>
    <div><div className="mb-1 text-[10px] font-bold text-white/60">✨ Graphics</div><Seg value={gfx} opts={[["auto", "Auto"], ["high", "High"], ["low", "Lite"]]} on={setGfx} /></div>
  </div>;
}

/** Yard panel: garden, dishes and a pet. */
export function YardPanel({ onClose }: { onClose: () => void }) {
  const [y, setY] = useState<Yard | null>(null);
  const [kind, setKind] = useState<"dog" | "cat">("dog");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () => { rp<Yard>("yard_state").then(setY).catch(e => toast.error(e instanceof Error ? e.message : "Could not load your yard.")); };
  useEffect(load, []);
  const run = async (fn: string, args: Record<string, unknown>) => {
    setBusy(true);
    try { const r = await rp<{ message?: string }>(fn, args); if (r?.message) toast.success(r.message);
      const em = fn === "yard_chore" ? (args._kind === "garden" ? "UAL_Farm_Watering" : "UAL_Interact") : args._action === "play" ? "UAL_Jump_Loop" : args._action === "feed" ? "UAL_PickUp_Table" : null;
      if (em) { playEmote(em); window.setTimeout(() => stopEmote(), 3500); }
      window.dispatchEvent(new CustomEvent("lagos-refresh-player")); load(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Something went wrong."); }
    finally { setBusy(false); }
  };
  const btn = "rounded-lg px-3 py-2 text-xs font-bold disabled:opacity-40 ";
  return <div className="absolute inset-x-2 top-12 z-[70] mx-auto max-w-sm space-y-2 rounded-2xl border border-emerald-300/20 bg-[#0b1715]/95 p-3 text-white shadow-2xl backdrop-blur-xl">
    <div className="flex items-center justify-between"><b className="text-xs">🌿 Your yard</b><button onClick={onClose}>✕</button></div>
    {!y ? <div className="p-3 text-center text-xs text-white/50">Loading…</div> : <>
      <div className="flex items-center justify-between rounded-xl bg-white/10 p-2"><div className="text-xs"><b>🌷 Garden</b><div className="text-[10px] text-white/50">Water the flowers: +fun, +₦500</div></div>
        <button disabled={busy || y.garden_in > 0} onClick={() => void run("yard_chore", { _kind: "garden" })} className={btn + "bg-emerald-500 text-black"}>{y.garden_in > 0 ? "Watered" + wait(y.garden_in) : "Water"}</button></div>
      <div className="flex items-center justify-between rounded-xl bg-white/10 p-2"><div className="text-xs"><b>🍽️ Dishes</b><div className="text-[10px] text-white/50">Wash up: +fun, +hygiene, +₦300</div></div>
        <button disabled={busy || y.dishes_in > 0} onClick={() => void run("yard_chore", { _kind: "dishes" })} className={btn + "bg-sky-400 text-black"}>{y.dishes_in > 0 ? "Clean" + wait(y.dishes_in) : "Wash"}</button></div>
      {y.pet ? <div className="rounded-xl bg-white/10 p-2"><div className="text-xs"><b>{y.pet.kind === "dog" ? "🐕" : "🐈"} {y.pet.name}</b>{y.pet.hungry && <span className="ml-1 text-amber-300">is hungry!</span>}</div>
        <div className="mt-2 flex gap-2"><button disabled={busy || y.pet.fed_in > 0} onClick={() => void run("pet_care", { _action: "feed" })} className={btn + "flex-1 bg-amber-400 text-black"}>{y.pet.fed_in > 0 ? "Fed" + wait(y.pet.fed_in) : "Feed ₦500"}</button>
          <button disabled={busy || y.pet.play_in > 0} onClick={() => void run("pet_care", { _action: "play" })} className={btn + "flex-1 bg-violet-400 text-black"}>{y.pet.play_in > 0 ? "Resting" + wait(y.pet.play_in) : "Play"}</button></div></div>
      : <div className="rounded-xl bg-white/10 p-2"><div className="text-xs"><b>🐾 Adopt a pet</b> <span className="text-white/50">₦{y.pet_fee.toLocaleString()}</span></div>
        <div className="mt-2 flex gap-2"><button onClick={() => setKind("dog")} className={btn + (kind === "dog" ? "bg-emerald-400 text-black" : "bg-white/10")}>🐕 Dog</button><button onClick={() => setKind("cat")} className={btn + (kind === "cat" ? "bg-emerald-400 text-black" : "bg-white/10")}>🐈 Cat</button>
          <input value={name} maxLength={20} onChange={e => setName(e.target.value)} placeholder="Name" className="min-w-0 flex-1 rounded-lg bg-white/15 px-2 text-xs outline-none placeholder:text-white/40" /></div>
        <button disabled={busy || !y.has_home} onClick={() => void run("pet_adopt", { _kind: kind, _name: name })} className={btn + "mt-2 w-full bg-emerald-500 text-black"}>{y.has_home ? "Adopt" : "You need a home"}</button></div>}
    </>}
  </div>;
}
