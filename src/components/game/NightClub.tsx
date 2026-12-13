import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { toast } from "sonner";
import { naira, refreshPlayer } from "@/lib/civic";
import { NC_OCCASIONS, ncBook, ncBuy, ncElevator, ncOverview, type NcOverview } from "@/lib/nightclub";

const GOLD = "#d9b45a";

function Plant({ x, z, s = 1 }: { x: number; z: number; s?: number }) {
  return <group position={[x, 0, z]} scale={s}>
    <mesh position={[0, .35, 0]}><cylinderGeometry args={[.32, .26, .7, 12]} /><meshStandardMaterial color="#2a2530" /></mesh>
    {[0, 1, 2, 3, 4].map(i => <mesh key={i} position={[Math.cos(i * 1.26) * .25, 1.3 + (i % 2) * .25, Math.sin(i * 1.26) * .25]} rotation={[Math.sin(i) * .5, i, Math.cos(i) * .5]}><coneGeometry args={[.22, 1.3, 6]} /><meshStandardMaterial color="#2f8f4a" /></mesh>)}
  </group>;
}
function Chandelier({ x, z, y = 4.4, color = "#ffe6a8" }: { x: number; z: number; y?: number; color?: string }) {
  return <group position={[x, y, z]}>
    <mesh position={[0, .5, 0]}><cylinderGeometry args={[.02, .02, 1, 6]} /><meshStandardMaterial color={GOLD} /></mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[.7, .05, 8, 24]} /><meshStandardMaterial color={GOLD} metalness={.7} roughness={.3} /></mesh>
    {Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[Math.cos(i * .628) * .7, -.15 - (i % 2) * .15, Math.sin(i * .628) * .7]}><octahedronGeometry args={[.1]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.4} /></mesh>)}
  </group>;
}

/** Ground floor: marble lobby with the gold reception counter, ticket counter and the elevator. */
export function ReceptionRoom({ onFloorClick }: { onFloorClick?: (x: number, z: number) => void }) {
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.02, 0]} receiveShadow onClick={e => { e.stopPropagation(); onFloorClick?.(e.point.x, e.point.z); }}><planeGeometry args={[19.4, 15.4]} /><meshStandardMaterial color="#e9e3d8" roughness={.25} metalness={.15} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, .6]}><ringGeometry args={[3.2, 3.4, 48]} /><meshStandardMaterial color={GOLD} metalness={.6} roughness={.3} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, .6]}><circleGeometry args={[3.2, 48]} /><meshStandardMaterial color="#d8d0c2" roughness={.2} /></mesh>
    {/* back and left walls (the camera looks in from the front/right) */}
    <mesh position={[0, 2.6, -7.7]}><boxGeometry args={[19.6, 5.2, .3]} /><meshStandardMaterial color="#1b1530" /></mesh>
    <mesh position={[-9.7, 2.6, 0]}><boxGeometry args={[.3, 5.2, 15.4]} /><meshStandardMaterial color="#241a3d" /></mesh>
    <mesh position={[0, 4.9, -7.5]}><boxGeometry args={[19.6, .12, .12]} /><meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={.8} /></mesh>
    <mesh position={[0, .1, -7.5]}><boxGeometry args={[19.6, .2, .12]} /><meshStandardMaterial color={GOLD} metalness={.7} roughness={.3} /></mesh>
    {/* illuminated sign */}
    <mesh position={[-3.2, 3.5, -7.5]}><boxGeometry args={[7.6, 1.2, .1]} /><meshStandardMaterial color="#0c0818" emissive="#5a2cc8" emissiveIntensity={.5} /></mesh>
    <Html position={[-3.2, 3.5, -7.4]} center transform distanceFactor={9} style={{ pointerEvents: "none" }}><div style={{ fontWeight: 900, letterSpacing: ".18em", fontSize: 30, color: "#ffe9a6", textShadow: "0 0 12px #c58bff, 0 0 26px #5a8bff", whiteSpace: "nowrap" }}>OASIS NIGHT CLUB</div></Html>
    {/* reception counter, digital display */}
    <mesh position={[-4.2, .6, -4.6]}><boxGeometry args={[6.6, 1.2, 1.3]} /><meshStandardMaterial color="#2d2140" /></mesh>
    <mesh position={[-4.2, 1.24, -4.6]}><boxGeometry args={[6.8, .12, 1.45]} /><meshStandardMaterial color={GOLD} metalness={.7} roughness={.25} /></mesh>
    <mesh position={[-4.2, 2.4, -6.7]}><boxGeometry args={[5, 1.5, .1]} /><meshStandardMaterial color="#071018" emissive="#3a7bff" emissiveIntensity={.6} /></mesh>
    <Html position={[-4.2, 2.4, -6.6]} center transform distanceFactor={9} style={{ pointerEvents: "none" }}><div style={{ textAlign: "center", color: "#cfe6ff", fontWeight: 800, fontSize: 18, lineHeight: 1.3 }}>WELCOME<br /><span style={{ fontSize: 12, color: "#ffd77a" }}>TICKETS · BOOKINGS · VIP</span></div></Html>
    {/* ticket counter */}
    <mesh position={[2.4, .55, -4.6]}><boxGeometry args={[3.4, 1.1, 1.2]} /><meshStandardMaterial color="#2d2140" /></mesh>
    <mesh position={[2.4, 1.14, -4.6]}><boxGeometry args={[3.5, .1, 1.3]} /><meshStandardMaterial color={GOLD} metalness={.7} roughness={.25} /></mesh>
    <mesh position={[2.4, 1.9, -5.1]}><boxGeometry args={[2.4, .8, .08]} /><meshStandardMaterial color="#120a1e" emissive="#e0a52a" emissiveIntensity={.7} /></mesh>
    <Html position={[2.4, 1.9, -5.04]} center transform distanceFactor={9} style={{ pointerEvents: "none" }}><div style={{ color: "#ffe9a6", fontWeight: 900, fontSize: 15, whiteSpace: "nowrap" }}>🎟 TICKETS</div></Html>
    {/* elevator */}
    <mesh position={[7.2, 1.7, -7.45]}><boxGeometry args={[3.4, 3.6, .2]} /><meshStandardMaterial color={GOLD} metalness={.8} roughness={.25} /></mesh>
    {[-.8, .8].map(dx => <mesh key={dx} position={[7.2 + dx, 1.55, -7.32]}><boxGeometry args={[1.45, 3.2, .1]} /><meshStandardMaterial color="#c9ced6" metalness={.9} roughness={.2} /></mesh>)}
    <mesh position={[7.2, 3.8, -7.3]}><boxGeometry args={[1.2, .35, .08]} /><meshStandardMaterial color="#000" emissive="#ff7a45" emissiveIntensity={1.2} /></mesh>
    <Html position={[7.2, 3.8, -7.24]} center transform distanceFactor={9} style={{ pointerEvents: "none" }}><div style={{ color: "#ffb08a", fontWeight: 900, fontSize: 12 }}>G ▲ 1</div></Html>
    {/* lounge */}
    {[-6.5, 6.5].map(x => <group key={x} position={[x, 0, 3.6]}><mesh position={[0, .4, 0]}><boxGeometry args={[2.8, .8, 1.2]} /><meshStandardMaterial color="#4a3566" /></mesh><mesh position={[0, 1, .5]}><boxGeometry args={[2.8, .8, .25]} /><meshStandardMaterial color="#5d4380" /></mesh></group>)}
    <Plant x={-8.6} z={-6.4} s={1.2} /><Plant x={-8.6} z={6.4} /><Plant x={9} z={6.4} /><Plant x={4.7} z={-6.9} s={1.1} /><Plant x={9.2} z={-4.6} />
    <Chandelier x={0} z={.6} y={4.3} /><Chandelier x={-5.5} z={-1} y={4.4} /><Chandelier x={5.5} z={-1} y={4.4} />
    {/* glass entrance doors, front */}
    <mesh position={[0, 1.6, 7.6]}><boxGeometry args={[4, 3.2, .06]} /><meshStandardMaterial color="#9fd6ff" transparent opacity={.18} /></mesh>
  </group>;
}

/** Everything added on top of the existing club floor: animated LED floor, big LED screen + equalizer, pool, VIP lounge, pole stage, disco ball, chandeliers, neon. */
export function ClubExtras({ overview = false, pool = true, vip = true }: { overview?: boolean; pool?: boolean; vip?: boolean }) {
  const tiles = useMemo(() => Array.from({ length: 16 }, (_, i) => i), []);
  const mats = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const bars = useRef<(THREE.Mesh | null)[]>([]);
  const ball = useRef<THREE.Mesh>(null!);
  const screen = useRef<THREE.MeshStandardMaterial>(null!);
  const water = useRef<THREE.MeshStandardMaterial>(null!);
  const c = useMemo(() => new THREE.Color(), []);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    tiles.forEach(i => { const m = mats.current[i]; if (!m) return; const x = i % 4, y = Math.floor(i / 4); c.setHSL((t * .12 + (x + y) * .09 + Math.sin(t * 1.5 + x) * .05) % 1, .85, .45); m.color.copy(c); m.emissive.copy(c); m.emissiveIntensity = .55 + .45 * Math.sin(t * 4 + x * 1.3 + y * .7); });
    bars.current.forEach((b, i) => { if (b) { const h = .25 + Math.abs(Math.sin(t * 5 + i * .9)) * 1.1 + Math.abs(Math.sin(t * 2.3 + i)) * .5; b.scale.y = h; b.position.y = 1.7 + h * .35; } });
    if (ball.current) ball.current.rotation.y = t * .6;
    if (screen.current) { c.setHSL((t * .05) % 1, .8, .35); screen.current.emissive.copy(c); }
    if (water.current) water.current.emissiveIntensity = .35 + Math.sin(t * 1.6) * .12;
  });
  return <group>
    {tiles.map(i => <mesh key={i} position={[-3.75 + (i % 4) * 2.5, .03, -2.1 + Math.floor(i / 4) * 1.4]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[2.3, 1.25]} /><meshStandardMaterial ref={m => { mats.current[i] = m; }} color="#4a2a8a" emissive="#4a2a8a" transparent opacity={.9} /></mesh>)}
    {/* giant LED screen + equalizer */}
    <mesh position={[0, 3.6, -7.2]}><boxGeometry args={[10, 3.2, .15]} /><meshStandardMaterial ref={screen} color="#06060c" emissive="#4a2aff" emissiveIntensity={.9} /></mesh>
    {Array.from({ length: 14 }, (_, i) => <mesh key={i} ref={m => { bars.current[i] = m; }} position={[-3.9 + i * .6, 2, -7.05]}><boxGeometry args={[.4, 1, .08]} /><meshStandardMaterial color="#8ffff0" emissive="#33ffe0" emissiveIntensity={1.4} /></mesh>)}
    <Html position={[0, 4.9, -7]} center transform distanceFactor={10} style={{ pointerEvents: "none" }}><div style={{ fontWeight: 900, letterSpacing: ".2em", fontSize: 24, color: "#fff", textShadow: "0 0 10px #ff4bd8, 0 0 24px #4bd0ff", whiteSpace: "nowrap" }}>OASIS · DJ NIGHT</div></Html>
    {/* disco ball + chandeliers */}
    <group position={[0, 4.6, .2]}><mesh><cylinderGeometry args={[.015, .015, 1.2, 4]} /><meshStandardMaterial color="#999" /></mesh><mesh ref={ball} position={[0, -.8, 0]}><icosahedronGeometry args={[.5, 1]} /><meshStandardMaterial color="#e7ecf5" metalness={1} roughness={.15} flatShading emissive="#9ab" emissiveIntensity={.35} /></mesh></group>
    {!overview && <><Chandelier x={-5.8} z={-1} y={4.7} color="#ffcff5" /><Chandelier x={5.8} z={5} y={4.7} color="#cfe8ff" /></>}
    {/* pole stage */}
    <group position={[0, 0, -3.9]}><mesh position={[0, .12, 0]}><cylinderGeometry args={[1, 1.1, .24, 24]} /><meshStandardMaterial color="#1a1226" emissive="#ff3ac8" emissiveIntensity={.5} /></mesh><mesh position={[0, 1.7, 0]}><cylinderGeometry args={[.04, .04, 3.2, 8]} /><meshStandardMaterial color="#e8e8ee" metalness={1} roughness={.15} /></mesh></group>
    {/* pool, glass railing and loungers */}
    {pool && <group position={[7.1, 0, -1]}>
      <mesh position={[0, .01, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3.9, 5.7]} /><meshStandardMaterial color="#e9e3d8" /></mesh>
      <mesh position={[0, -.08, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3.2, 5]} /><meshStandardMaterial ref={water} color="#1aa8d8" emissive="#0a7fb0" emissiveIntensity={.4} transparent opacity={.82} /></mesh>
      <mesh position={[-1.95, .45, 0]}><boxGeometry args={[.04, .9, 5.7]} /><meshStandardMaterial color="#bfe8ff" transparent opacity={.25} /></mesh>
      {[-1.6, 1.6].map(z => <mesh key={z} position={[1.7, .18, z]}><boxGeometry args={[.8, .3, 1.6]} /><meshStandardMaterial color="#f4f0e8" /></mesh>)}
      <Html position={[0, 1.6, 3.1]} center transform distanceFactor={9} style={{ pointerEvents: "none" }}><div style={{ color: "#8be4ff", fontWeight: 900, fontSize: 13, textShadow: "0 0 8px #18a8d8", whiteSpace: "nowrap" }}>🏊 POOL</div></Html>
    </group>}
    {/* VIP lounge with velvet ropes and reserved tables */}
    {vip && <group position={[-7, 0, -1]}>
      <mesh position={[0, .03, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3.6, 5.7]} /><meshStandardMaterial color="#3b0f2e" emissive="#5a1245" emissiveIntensity={.5} /></mesh>
      {[-1.4, 1.4].map(z => <group key={z} position={[-.6, 0, z]}><mesh position={[0, .38, 0]}><cylinderGeometry args={[.6, .6, .76, 16]} /><meshStandardMaterial color="#1a1020" metalness={.4} /></mesh><mesh position={[0, .8, 0]}><cylinderGeometry args={[.62, .62, .05, 16]} /><meshStandardMaterial color={GOLD} metalness={.8} roughness={.25} /></mesh><mesh position={[-.9, .4, 0]}><boxGeometry args={[.5, .8, 1.5]} /><meshStandardMaterial color="#7a1f55" /></mesh></group>)}
      {[-2.6, 0, 2.6].map(z => <mesh key={z} position={[1.9, .45, z]}><cylinderGeometry args={[.05, .05, .9, 8]} /><meshStandardMaterial color={GOLD} metalness={.8} /></mesh>)}
      <Html position={[0, 1.8, 3]} center transform distanceFactor={9} style={{ pointerEvents: "none" }}><div style={{ color: "#ffd77a", fontWeight: 900, fontSize: 13, textShadow: "0 0 8px #d14aa0", whiteSpace: "nowrap" }}>👑 VIP LOUNGE</div></Html>
    </group>}
    {/* neon strips */}
    {[-8.9].map(x => <mesh key={x} position={[x, 3.4, 0]}><boxGeometry args={[.06, .12, 12]} /><meshStandardMaterial color="#ff4bd8" emissive="#ff4bd8" emissiveIntensity={1.6} /></mesh>)}
    <mesh position={[0, 4.95, 6.9]}><boxGeometry args={[14, .1, .06]} /><meshStandardMaterial color="#4bd0ff" emissive="#4bd0ff" emissiveIntensity={1.6} /></mesh>
  </group>;
}

const fmtLeft = (iso: string) => { const m = Math.max(0, Math.round((new Date(iso).getTime() - Date.now()) / 60000)); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`; };
const tomorrow = () => new Date(Date.now() + 36e5).toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });

type Sheet = null | "tickets" | "book" | "mine" | "lift";

/** Reception + elevator UI. level 0 = reception, 1 = club floor. */
export function NightClubUI({ level, goLevel }: { level: 0 | 1; goLevel: (l: 0 | 1) => void }) {
  const [ov, setOv] = useState<NcOverview | null>(null), [sheet, setSheet] = useState<Sheet>(null), [busy, setBusy] = useState(false);
  const [ride, setRide] = useState<null | { to: 0 | 1; phase: number }>(null);
  const [occ, setOcc] = useState("birthday"), [date, setDate] = useState(tomorrow()), [guests, setGuests] = useState(10), [cat, setCat] = useState("vip");
  const load = () => { void ncOverview().then(setOv).catch(() => {}); };
  useEffect(() => { load(); const t = window.setInterval(load, 30000); return () => window.clearInterval(t); }, []);
  const act = async (f: () => Promise<unknown>, ok: string) => { setBusy(true); try { await f(); toast.success(ok); refreshPlayer(); load(); } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); } };
  const takeLift = async (to: 0 | 1) => {
    if (ride) return;
    try { await ncElevator(to); } catch (e) { toast.error((e as Error).message); return; }
    setSheet(null); setRide({ to, phase: 0 });
    window.setTimeout(() => setRide({ to, phase: 1 }), 700);
    window.setTimeout(() => { goLevel(to); setRide({ to, phase: 2 }); }, 2400);
    window.setTimeout(() => setRide(null), 3300);
  };
  const types = ov?.types ?? [];
  const box = "w-full max-w-md rounded-2xl border border-amber-300/30 bg-[#140d22]/95 p-4 shadow-2xl backdrop-blur-xl";
  const btn = "rounded-xl px-3 py-2 text-[11px] font-black disabled:opacity-50";
  return <>
    <div className="absolute bottom-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-2xl border border-amber-300/30 bg-black/55 p-1.5 backdrop-blur-xl">
      {level === 0 && <>
        <button onClick={() => setSheet("tickets")} className={btn + " bg-amber-300 text-black"}>🎟 Tickets</button>
        <button onClick={() => setSheet("book")} className={btn + " bg-fuchsia-400 text-black"}>🎉 Book</button>
        <button onClick={() => setSheet("mine")} className={btn + " bg-white/15 text-white"}>📱 My ticket</button>
      </>}
      <button onClick={() => setSheet("lift")} className={btn + " bg-sky-400 text-black"}>🛗 Elevator</button>
    </div>
    {ov && !ov.open && <div className="absolute left-1/2 top-14 z-30 -translate-x-1/2 rounded-full bg-rose-500/90 px-3 py-1 text-[10px] font-black text-white">Club floor is closed right now</div>}
    {sheet && <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/70 p-3" onClick={() => setSheet(null)}>
      <div className={box + " max-h-[85%] overflow-y-auto"} onClick={e => e.stopPropagation()}>
        {sheet === "tickets" && <>
          <h2 className="text-base font-black text-amber-200">🎟 Ticket counter</h2>
          <p className="mb-2 text-[10px] text-white/60">Your ticket lets you ride the elevator to the club floor.</p>
          <div className="space-y-2">{types.map(t => <div key={t.slug} className="flex items-center gap-2 rounded-xl bg-white/5 p-2"><div className="min-w-0 flex-1"><b className="text-xs">{t.name}{t.vip && " 👑"}</b><div className="text-[9px] text-white/55">{t.blurb} · valid {Math.round(t.valid_minutes / 6) / 10}h</div></div><button disabled={busy || ov?.ticket?.type === t.slug} onClick={() => void act(() => ncBuy(t.slug), "Ticket bought. Your digital ticket is ready.")} className={btn + " shrink-0 bg-amber-300 text-black"}>{ov?.ticket?.type === t.slug ? "Owned" : naira(t.price)}</button></div>)}{!types.length && <p className="text-xs text-white/60">No tickets on sale right now.</p>}</div>
        </>}
        {sheet === "mine" && <>
          <h2 className="text-base font-black text-amber-200">📱 Digital ticket</h2>
          {ov?.ticket ? <div className="mt-2 rounded-2xl bg-gradient-to-br from-fuchsia-500/30 to-amber-300/30 p-4 text-center"><div className="text-[10px] tracking-[.3em] text-white/70">OASIS NIGHT CLUB</div><div className="mt-1 text-xl font-black">{ov.ticket.name}{ov.ticket.vip && " 👑"}</div><div className="mt-1 text-[11px] text-emerald-200">Valid · {fmtLeft(ov.ticket.expires_at)} left</div><div className="mt-2 font-mono text-[9px] text-white/50">{ov.ticket.id.slice(0, 8).toUpperCase()}</div></div> : <p className="mt-2 text-xs text-white/60">You have no valid ticket. Buy one at the ticket counter.</p>}
          {!!ov?.bookings.length && <><h3 className="mt-3 text-[11px] font-black text-white/80">Your bookings</h3><div className="mt-1 space-y-1">{ov.bookings.map(b => <div key={b.id} className="flex justify-between rounded-lg bg-white/5 px-2 py-1.5 text-[10px]"><span>{NC_OCCASIONS.find(o => o[0] === b.occasion)?.[1] ?? b.occasion} · {b.event_date} · {b.guests} guests</span><b className={b.status === "cancelled" ? "text-rose-300" : "text-emerald-300"}>{b.status}</b></div>)}</div></>}
        </>}
        {sheet === "book" && <>
          <h2 className="text-base font-black text-fuchsia-200">🎉 Book an occasion</h2>
          <div className="mt-2 grid grid-cols-2 gap-1.5">{NC_OCCASIONS.map(([k, l]) => <button key={k} onClick={() => setOcc(k)} className={btn + " " + (occ === k ? "bg-fuchsia-400 text-black" : "bg-white/10")}>{l}</button>)}</div>
          <label className="mt-2 block text-[10px] text-white/60">Event date<input type="date" value={date} min={tomorrow()} onChange={e => setDate(e.target.value)} className="mt-1 w-full rounded-lg bg-white/10 px-2 py-2 text-xs text-white" /></label>
          <label className="mt-2 block text-[10px] text-white/60">Number of guests<input type="number" min={1} max={200} value={guests} onChange={e => setGuests(Math.max(1, Math.min(200, Number(e.target.value) || 1)))} className="mt-1 w-full rounded-lg bg-white/10 px-2 py-2 text-xs text-white" /></label>
          <div className="mt-2 text-[10px] text-white/60">Reservation category</div>
          <div className="mt-1 grid grid-cols-2 gap-1.5">{types.map(t => <button key={t.slug} onClick={() => setCat(t.slug)} className={btn + " " + (cat === t.slug ? "bg-amber-300 text-black" : "bg-white/10")}>{t.name}<br /><span className="font-normal">{naira(t.price)} / guest</span></button>)}</div>
          <div className="mt-3 rounded-xl bg-black/30 p-2 text-center text-xs">Total: <b className="text-amber-200">{naira((types.find(t => t.slug === cat)?.price ?? 0) * guests)}</b></div>
          <button disabled={busy} onClick={() => void act(() => ncBook(occ, date, guests, cat), "Booking confirmed and paid.").then(() => setSheet("mine"))} className={btn + " mt-2 w-full bg-fuchsia-400 py-3 text-black"}>Pay and confirm booking</button>
        </>}
        {sheet === "lift" && <>
          <h2 className="text-base font-black text-sky-200">🛗 Elevator</h2>
          <div className="mt-2 space-y-1.5">
            <button disabled={level === 1} onClick={() => void takeLift(1)} className={btn + " w-full bg-sky-400 py-3 text-black"}>1 · Club floor {ov?.ticket ? "" : "(ticket needed)"}</button>
            <button disabled={level === 0} onClick={() => void takeLift(0)} className={btn + " w-full bg-white/15 py-3"}>G · Reception</button>
            <button disabled className={btn + " w-full bg-white/5 py-3 text-white/40"}>2 · Coming soon</button>
          </div>
        </>}
        <button onClick={() => setSheet(null)} className={btn + " mt-3 w-full bg-white/10"}>Close</button>
      </div>
    </div>}
    {ride && <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black">
      <div className="relative h-56 w-72 overflow-hidden rounded-t-3xl border-4 border-amber-300/70 bg-[#20180f]">
        <div className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-zinc-300 to-zinc-400 transition-transform duration-700" style={{ transform: ride.phase === 1 ? "translateX(0)" : ride.phase === 0 ? "translateX(-100%)" : "translateX(-100%)" }} />
        <div className="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l from-zinc-300 to-zinc-400 transition-transform duration-700" style={{ transform: ride.phase === 1 ? "translateX(0)" : "translateX(100%)" }} />
        <div className="absolute inset-0 flex items-center justify-center text-5xl">{ride.phase === 1 ? "" : ride.to === 1 ? "🎶" : "🛎"}</div>
      </div>
      <div className="mt-3 rounded-lg bg-black px-4 py-1 font-mono text-2xl font-black text-orange-400">{ride.phase === 1 ? (ride.to === 1 ? "G ▲ 1" : "1 ▼ G") : ride.to === 1 ? "1" : "G"}</div>
      <div className="mt-2 text-xs text-white/60">{ride.phase === 1 ? "Going…" : ride.phase === 2 ? "Doors opening" : "Doors closing"}</div>
    </div>}
  </>;
}
