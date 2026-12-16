import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { toast } from "sonner";
import { naira, refreshPlayer } from "@/lib/civic";
import { NC_OCCASIONS, ncBook, ncBuy, ncElevator, ncOrder, ncOverview, ncReserve, ncTables, type NcOverview, type NcTable } from "@/lib/nightclub";
import { playEmote, stopEmote } from "@/lib/emote";
import { DJ, djBeat, djLevel, djSend, liftDing, liftHum, useDjSync, type DjMode } from "@/lib/djFx";

const GOLD = "#d9b45a", GOLD2 = "#f6d98a";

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
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.02, 4]} receiveShadow onClick={e => { e.stopPropagation(); onFloorClick?.(e.point.x, e.point.z); }}><planeGeometry args={[19.4, 23.4]} /><meshStandardMaterial color="#e9e3d8" roughness={.25} metalness={.15} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, .6]}><ringGeometry args={[3.2, 3.4, 48]} /><meshStandardMaterial color={GOLD} metalness={.6} roughness={.3} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, .6]}><circleGeometry args={[3.2, 48]} /><meshStandardMaterial color="#d8d0c2" roughness={.2} /></mesh>
    {/* back and left walls (the camera looks in from the front/right) */}
    <mesh position={[0, 2.6, -7.7]}><boxGeometry args={[19.6, 5.2, .3]} /><meshStandardMaterial color="#1b1530" /></mesh>
    <mesh position={[-9.7, 2.6, 4]}><boxGeometry args={[.3, 5.2, 23.4]} /><meshStandardMaterial color="#241a3d" /></mesh>
    <mesh position={[0, 4.9, -7.5]}><boxGeometry args={[19.6, .12, .12]} /><meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={.8} /></mesh>
    <mesh position={[0, .1, -7.5]}><boxGeometry args={[19.6, .2, .12]} /><meshStandardMaterial color={GOLD} metalness={.7} roughness={.3} /></mesh>
    {/* big digital display between the two desks */}
    <mesh position={[-2.3, 3.2, -7.5]}><boxGeometry args={[6.6, 2.6, .12]} /><meshStandardMaterial color="#0c0818" emissive="#5a2cc8" emissiveIntensity={.55} /></mesh>
    <mesh position={[-2.3, 3.2, -7.42]}><boxGeometry args={[6.8, 2.8, .04]} /><meshStandardMaterial color={GOLD} metalness={.8} roughness={.3} emissive={GOLD} emissiveIntensity={.35} /></mesh>
    <Html position={[-2.3, 3.2, -7.3]} center transform distanceFactor={9} style={{ pointerEvents: "none" }}><div style={{ textAlign: "center", whiteSpace: "nowrap" }}><div style={{ fontSize: 22 }}>👑</div><div style={{ fontWeight: 900, letterSpacing: ".16em", fontSize: 30, color: "#ffe9a6", textShadow: "0 0 12px #c58bff, 0 0 26px #5a8bff" }}>OASIS</div><div style={{ fontWeight: 900, letterSpacing: ".3em", fontSize: 15, color: "#d9b0ff" }}>NIGHT CLUB</div></div></Html>
    {/* LOUNGE RECEPTION (left desk) */}
    <mesh position={[-6.4, .6, -4.6]}><boxGeometry args={[4.6, 1.2, 1.3]} /><meshStandardMaterial color="#2d2140" /></mesh>
    <mesh position={[-6.4, 1.24, -4.6]}><boxGeometry args={[4.8, .12, 1.45]} /><meshStandardMaterial color={GOLD} metalness={.7} roughness={.25} /></mesh>
    <mesh position={[-6.4, .12, -3.94]}><boxGeometry args={[4.6, .06, .04]} /><meshStandardMaterial color={GOLD2} emissive={GOLD2} emissiveIntensity={1.4} /></mesh>
    <Html position={[-6.4, .65, -3.92]} center transform distanceFactor={7} style={{ pointerEvents: "none" }}><div style={{ color: "#ffe9a6", fontWeight: 900, fontSize: 14, letterSpacing: ".12em", whiteSpace: "nowrap" }}>LOUNGE RECEPTION</div></Html>
    <mesh position={[-6.4, 2.4, -7.5]}><boxGeometry args={[3.6, 1.3, .1]} /><meshStandardMaterial color="#071018" emissive="#8a4bff" emissiveIntensity={.7} /></mesh>
    <Html position={[-6.4, 2.4, -7.4]} center transform distanceFactor={9} style={{ pointerEvents: "none" }}><div style={{ textAlign: "center", color: "#e6d0ff", fontWeight: 800, fontSize: 14, lineHeight: 1.3 }}>👑 OASIS LOUNGE<br /><span style={{ fontSize: 10, color: "#ffd77a" }}>RESERVATIONS · VIP · BOOKINGS</span></div></Html>
    {/* CLUB RECEPTION (right desk) */}
    <mesh position={[2.2, .6, -4.6]}><boxGeometry args={[4.6, 1.2, 1.3]} /><meshStandardMaterial color="#241a3d" /></mesh>
    <mesh position={[2.2, 1.24, -4.6]}><boxGeometry args={[4.8, .12, 1.45]} /><meshStandardMaterial color={GOLD} metalness={.7} roughness={.25} /></mesh>
    <mesh position={[2.2, .12, -3.94]}><boxGeometry args={[4.6, .06, .04]} /><meshStandardMaterial color="#c58bff" emissive="#a45bff" emissiveIntensity={1.4} /></mesh>
    <Html position={[2.2, .65, -3.92]} center transform distanceFactor={7} style={{ pointerEvents: "none" }}><div style={{ color: "#ffe9a6", fontWeight: 900, fontSize: 14, letterSpacing: ".12em", whiteSpace: "nowrap" }}>CLUB RECEPTION</div></Html>
    <mesh position={[2.2, 2.4, -7.5]}><boxGeometry args={[3.6, 1.3, .1]} /><meshStandardMaterial color="#120a1e" emissive="#e0a52a" emissiveIntensity={.7} /></mesh>
    <Html position={[2.2, 2.4, -7.4]} center transform distanceFactor={9} style={{ pointerEvents: "none" }}><div style={{ textAlign: "center", color: "#ffe9a6", fontWeight: 800, fontSize: 14, lineHeight: 1.3 }}>🎟 NIGHT CLUB<br /><span style={{ fontSize: 10, color: "#d9b0ff" }}>TICKETS · EVENTS · ACCESS</span></div></Html>
    {/* elevator */}
    <mesh position={[7.2, 1.7, -7.45]}><boxGeometry args={[3.4, 3.6, .2]} /><meshStandardMaterial color={GOLD} metalness={.8} roughness={.25} /></mesh>
    {[-.8, .8].map(dx => <mesh key={dx} position={[7.2 + dx, 1.55, -7.32]}><boxGeometry args={[1.45, 3.2, .1]} /><meshStandardMaterial color="#c9ced6" metalness={.9} roughness={.2} /></mesh>)}
    <mesh position={[7.2, 3.8, -7.3]}><boxGeometry args={[1.2, .35, .08]} /><meshStandardMaterial color="#000" emissive="#ff7a45" emissiveIntensity={1.2} /></mesh>
    <Html position={[7.2, 3.8, -7.24]} center transform distanceFactor={9} style={{ pointerEvents: "none" }}><div style={{ color: "#ffb08a", fontWeight: 900, fontSize: 12 }}>G · 1 · 2 · 3</div></Html>
    {/* lounge */}
    {[-6.5, 6.5].map(x => <group key={x} position={[x, 0, 3.6]}><mesh position={[0, .4, 0]}><boxGeometry args={[2.8, .8, 1.2]} /><meshStandardMaterial color="#4a3566" /></mesh><mesh position={[0, 1, .5]}><boxGeometry args={[2.8, .8, .25]} /><meshStandardMaterial color="#5d4380" /></mesh></group>)}
    <Plant x={-8.6} z={-6.4} s={1.2} /><Plant x={-8.6} z={6.4} /><Plant x={9} z={6.4} /><Plant x={4.7} z={-6.9} s={1.1} /><Plant x={9.2} z={-4.6} />
    <Chandelier x={0} z={.6} y={4.3} /><Chandelier x={-5.5} z={-1} y={4.4} /><Chandelier x={5.5} z={-1} y={4.4} />
    {/* glass entrance doors, front */}
    {/* extended waiting hall: rug, two sofa groups, coffee tables, plants */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .01, 11]}><planeGeometry args={[12, 5.2]} /><meshStandardMaterial color="#2a1c45" roughness={.9} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .012, 11]}><ringGeometry args={[2.2, 2.35, 40]} /><meshStandardMaterial color={GOLD} metalness={.6} roughness={.3} /></mesh>
    {[-4.6, 4.6].map(x => <group key={x} position={[x, 0, 11]}><mesh position={[0, .35, 0]}><boxGeometry args={[1.2, .7, 3.4]} /><meshStandardMaterial color="#4a3566" /></mesh><mesh position={[x < 0 ? -.5 : .5, .95, 0]}><boxGeometry args={[.25, .8, 3.4]} /><meshStandardMaterial color="#5d4380" /></mesh></group>)}
    <mesh position={[0, .3, 11]}><cylinderGeometry args={[.9, .9, .6, 20]} /><meshStandardMaterial color="#1a1226" metalness={.4} roughness={.3} /></mesh>
    <mesh position={[0, .62, 11]}><cylinderGeometry args={[.95, .95, .06, 20]} /><meshStandardMaterial color={GOLD} metalness={.8} roughness={.25} /></mesh>
    <Plant x={-8.8} z={14.2} s={1.1} /><Plant x={8.8} z={14.2} s={1.1} /><Plant x={-8.8} z={9} /><Chandelier x={0} z={11} y={4.3} /><Chandelier x={0} z={5.6} y={4.4} />
    <mesh position={[0, 1.6, 15.6]}><boxGeometry args={[4, 3.2, .06]} /><meshStandardMaterial color="#9fd6ff" transparent opacity={.18} /></mesh>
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
  const beams = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime(), beat = djBeat(t), lv = djLevel(), strobe = DJ.mode === "strobe" ? (Math.floor(t * DJ.bpm / 30) % 2) : 0;
    beams.current.forEach((g, i) => { if (g) { const sp = DJ.mode === "rave" ? 1.8 : DJ.mode === "calm" ? .4 : 1; g.rotation.z = Math.sin(t * .8 * sp + i * 1.7) * (.45 + beat * .2); g.rotation.x = Math.cos(t * .6 * sp + i) * .4; g.visible = DJ.mode !== "off"; g.scale.setScalar(.85 + beat * .25 * lv); } });
    tiles.forEach(i => { const m = mats.current[i]; if (!m) return; const x = i % 4, y = Math.floor(i / 4); const hue = DJ.hue >= 0 ? DJ.hue / 360 : (t * .12 + (x + y) * .09 + Math.sin(t * 1.5 + x) * .05) % 1; c.setHSL(hue, .85, strobe ? .9 : .45); m.color.copy(c); m.emissive.copy(c); m.emissiveIntensity = (.35 + .35 * Math.sin(t * 4 + x * 1.3 + y * .7) + beat * .9) * lv; });
    bars.current.forEach((b, i) => { if (b) { const h = (.25 + Math.abs(Math.sin(t * 5 + i * .9)) * .8 + Math.abs(Math.sin(t * 2.3 + i)) * .4 + beat * (.5 + (i % 3) * .2)) * (DJ.mode === "off" ? .15 : 1); b.scale.y = h; b.position.y = 1.7 + h * .35; } });
    if (ball.current) ball.current.rotation.y = t * .6;
    if (screen.current) { c.setHSL(DJ.hue >= 0 ? DJ.hue / 360 : (t * .05) % 1, .8, .35); screen.current.emissive.copy(c); screen.current.emissiveIntensity = (.6 + beat * .8) * lv; }
    if (water.current) water.current.emissiveIntensity = .35 + Math.sin(t * 1.6) * .12;
  });
  return <group>
    {tiles.map(i => <mesh key={i} position={[-3.75 + (i % 4) * 2.5, .03, -2.1 + Math.floor(i / 4) * 1.4]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[2.3, 1.25]} /><meshStandardMaterial ref={m => { mats.current[i] = m; }} color="#4a2a8a" emissive="#4a2a8a" transparent opacity={.9} /></mesh>)}
    {overview ? null : [-4.5, -1.5, 1.5, 4.5].map((x, i) => <group key={i} ref={g => { beams.current[i] = g; }} position={[x, 4.9, -2]}><mesh position={[0, -2.5, 0]}><coneGeometry args={[1.1, 5, 14, 1, true]} /><meshBasicMaterial color={["#7c3aed", "#3fb6ff", "#ff4bd8", "#d9b04c"][i] ?? "#7c3aed"} transparent opacity={.13} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} /></mesh></group>)}
    {/* giant LED screen + equalizer */}
    <mesh position={[0, 3.6, -7.2]}><boxGeometry args={[10, 3.2, .15]} /><meshStandardMaterial ref={screen} color="#06060c" emissive="#4a2aff" emissiveIntensity={.9} /></mesh>
    {Array.from({ length: 14 }, (_, i) => <mesh key={i} ref={m => { bars.current[i] = m; }} position={[-3.9 + i * .6, 2, -7.05]}><boxGeometry args={[.4, 1, .08]} /><meshStandardMaterial color="#8ffff0" emissive="#33ffe0" emissiveIntensity={1.4} /></mesh>)}
    <Html position={[0, 4.9, -7]} center transform distanceFactor={10} style={{ pointerEvents: "none" }}><div style={{ fontWeight: 900, letterSpacing: ".2em", fontSize: 24, color: "#fff", textShadow: "0 0 10px #ff4bd8, 0 0 24px #4bd0ff", whiteSpace: "nowrap" }}>👑 OASIS NIGHT CLUB</div></Html>
    {/* disco ball + chandeliers */}
    <group position={[0, 4.6, .2]}><mesh><cylinderGeometry args={[.015, .015, 1.2, 4]} /><meshStandardMaterial color="#999" /></mesh><mesh ref={ball} position={[0, -.8, 0]}><icosahedronGeometry args={[.5, 1]} /><meshStandardMaterial color="#e7ecf5" metalness={1} roughness={.15} flatShading emissive="#9ab" emissiveIntensity={.35} /></mesh></group>
    {!overview && <><Chandelier x={-5.8} z={-1} y={4.7} color="#ffcff5" /><Chandelier x={5.8} z={5} y={4.7} color="#cfe8ff" /></>}
    {/* pole stage */}
    <group position={[-4.9, 0, -3.9]}><mesh position={[0, .12, 0]}><cylinderGeometry args={[.85, .95, .24, 24]} /><meshStandardMaterial color="#1a1226" emissive="#ff3ac8" emissiveIntensity={.5} /></mesh><mesh position={[0, .27, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[.85, .04, 6, 28]} /><meshStandardMaterial color="#ff5ad8" emissive="#ff3ac8" emissiveIntensity={1.8} /></mesh><mesh position={[0, 1.7, 0]}><cylinderGeometry args={[.04, .04, 3.2, 8]} /><meshStandardMaterial color="#e8e8ee" metalness={1} roughness={.15} /></mesh></group>
    {/* pool, glass railing and loungers */}
    {pool && <group position={[7.1, 0, -1]}>
      <mesh position={[0, .01, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3.9, 5.7]} /><meshStandardMaterial color="#e9e3d8" /></mesh>
      <mesh position={[0, .05, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3.2, 5]} /><meshStandardMaterial ref={water} color="#1aa8d8" emissive="#0a7fb0" emissiveIntensity={.4} transparent opacity={.82} /></mesh>
      {[[0, -2.6, 3.4, .14], [0, 2.6, 3.4, .14], [-1.65, 0, .14, 5.2], [1.65, 0, .14, 5.2]].map(([x, z, w, d], i) => <mesh key={i} position={[x!, .08, z!]}><boxGeometry args={[w!, .16, d!]} /><meshStandardMaterial color="#e9e3d8" emissive="#3fb6ff" emissiveIntensity={.35} /></mesh>)}
      {[-1.4, 1.4].map(z => <group key={z} position={[-1.62, .5, z]}><mesh rotation={[0, 0, Math.PI]}><torusGeometry args={[.28, .03, 6, 12, Math.PI]} /><meshStandardMaterial color="#d8dde6" metalness={1} roughness={.15} /></mesh></group>)}
      {[-1.6, 1.6].map(z => <mesh key={z} position={[1.7, .18, z]}><boxGeometry args={[.8, .3, 1.6]} /><meshStandardMaterial color="#f4f0e8" /></mesh>)}
      <Html position={[0, 1.6, 3.1]} center transform distanceFactor={9} style={{ pointerEvents: "none" }}><div style={{ color: "#8be4ff", fontWeight: 900, fontSize: 13, textShadow: "0 0 8px #18a8d8", whiteSpace: "nowrap" }}>🏊 POOL</div></Html>
    </group>}
    {/* VIP lounge with velvet ropes and reserved tables */}
    {vip && <group position={[-7.3, 0, -1]}>
      <mesh position={[0, .03, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3, 5.7]} /><meshStandardMaterial color="#3b0f2e" emissive="#5a1245" emissiveIntensity={.5} /></mesh>
      {[-1.4, 1.4].map(z => <group key={z} position={[-.6, 0, z]}><mesh position={[0, .38, 0]}><cylinderGeometry args={[.6, .6, .76, 16]} /><meshStandardMaterial color="#1a1020" metalness={.4} /></mesh><mesh position={[0, .8, 0]}><cylinderGeometry args={[.62, .62, .05, 16]} /><meshStandardMaterial color={GOLD} metalness={.8} roughness={.25} /></mesh><mesh position={[-.9, .4, 0]}><boxGeometry args={[.5, .8, 1.5]} /><meshStandardMaterial color="#7a1f55" /></mesh></group>)}
      {[-2.6, 0, 2.6].map(z => <mesh key={z} position={[1.5, .45, z]}><cylinderGeometry args={[.05, .05, .9, 8]} /><meshStandardMaterial color={GOLD} metalness={.8} /></mesh>)}
      <Html position={[0, 1.8, 3]} center transform distanceFactor={9} style={{ pointerEvents: "none" }}><div style={{ color: "#ffd77a", fontWeight: 900, fontSize: 13, textShadow: "0 0 8px #d14aa0", whiteSpace: "nowrap" }}>👑 VIP LOUNGE</div></Html>
    </group>}
    {/* neon strips */}
    {[-8.9].map(x => <mesh key={x} position={[x, 3.4, 0]}><boxGeometry args={[.06, .12, 12]} /><meshStandardMaterial color="#ff4bd8" emissive="#ff4bd8" emissiveIntensity={1.6} /></mesh>)}
    <mesh position={[0, 4.95, 6.9]}><boxGeometry args={[14, .1, .06]} /><meshStandardMaterial color="#4bd0ff" emissive="#4bd0ff" emissiveIntensity={1.6} /></mesh>
  </group>;
}


const fmtLeft = (iso: string) => { const m = Math.max(0, Math.round((new Date(iso).getTime() - Date.now()) / 60000)); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`; };
const tomorrow = () => new Date(Date.now() + 36e5).toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });

export type NcLevel = 0 | 1 | 2 | 3;
export const NC_SPAWN: Record<NcLevel, [number, number]> = { 0: [6.6, -5.6], 1: [1.5, -3.2], 2: [0, 3], 3: [0, 4.4] };
export const NC_FLOORS: { n: NcLevel; label: string; name: string }[] = [{ n: 0, label: "G", name: "Reception" }, { n: 1, label: "1", name: "Oasis Lounge" }, { n: 2, label: "2", name: "Under construction" }, { n: 3, label: "3", name: "Oasis Night Club" }];

type Rect = [number, number, number, number]; // cx, cz, half-w, half-d
const RECTS: Record<NcLevel, Rect[]> = {
  0: [[-6.4, -4.6, 2.4, .7], [2.2, -4.6, 2.4, .7], [-6.5, 3.6, 1.45, .65], [6.5, 3.6, 1.45, .65], [-4.6, 11, .7, 1.8], [4.6, 11, .7, 1.8], [0, 11, 1, 1]],
  1: [[-5.7, -6, 3.6, .65], [-4.4, 4.4, 1.8, .7], [-1.6, .2, 1.6, .7], [-6.6, 1.1, .7, 1.35], [-3.5, 2.3, 1.05, 1.05], [-.4, -6.8, 1.1, .5], [8.9, 3.4, .5, 1.6], [3.6, -4.8, 1.3, .6], [6.8, -4.8, 1.3, .6]],
  2: [[-4.5, -3, 1.8, .4], [.5, -3, 1.8, .4], [5.5, -3, 1.8, .4]],
  3: [[0, -6, 3.5, .9], [0, 6.5, 3.6, .6], [-5.8, 3.8, 1.5, .7], [5.8, 3.8, 1.5, .7], [-7.8, -5.4, .55, .4], [7.8, -5.4, .55, .4]],
};
/** Walkable-floor test used by the interior movement code: furniture on each tower floor blocks walking. */
/** Inside the club-floor swimming pool (water surface). Used by the movement code to put characters into swim posture. */
export const ncInPool = (x: number, z: number) => x > 5.5 && x < 8.7 && z > -3.5 && z < 1.5;
export const ncBlocked = (level: number, x: number, z: number) => (RECTS[level as NcLevel] ?? []).some(([cx, cz, hw, hd]) => Math.abs(x - cx) < hw && Math.abs(z - cz) < hd);

type Act = { id: string; lv: NcLevel[]; x: number; z: number; r: number; icon: string; label: string; kind: "desk" | "sit" | "emote" | "menu" | "tables" | "photo" | "dj" | "pool" | "info"; emote?: string; text?: string };
const ACTS: Act[] = [
  { id: "g-club", lv: [0], x: 2.2, z: -3.1, r: 2.6, icon: "🎟", label: "Club reception · tickets", kind: "desk", text: "club" },
  { id: "g-lounge", lv: [0], x: -6.4, z: -3.1, r: 2.6, icon: "👑", label: "Lounge reception", kind: "desk", text: "lounge" },
  { id: "g-book", lv: [0], x: -2.3, z: -3.6, r: 1.6, icon: "🎉", label: "Book an occasion", kind: "desk", text: "book" },
  { id: "g-lift", lv: [0], x: 7.2, z: -6, r: 2.4, icon: "🛗", label: "Call the elevator", kind: "desk", text: "lift" },
  { id: "l-bar", lv: [1], x: -5.7, z: -4.2, r: 2.3, icon: "🍸", label: "Order at the bar", kind: "menu" },
  { id: "l-sofa", lv: [1], x: -4.4, z: 3.3, r: 1.8, icon: "🛋️", label: "Sit on the sofa", kind: "sit", emote: "UAL_Sitting_Idle_Loop" },
  { id: "l-chat", lv: [1], x: -6.6, z: -.1, r: 1.5, icon: "🗣️", label: "Sit & chat", kind: "sit", emote: "UAL_Sitting_Talking_Loop" },
  { id: "l-dance", lv: [1], x: 5.2, z: 2.7, r: 2.4, icon: "💃", label: "Dance", kind: "emote", emote: "UAL_Dance_Loop" },
  { id: "l-toast", lv: [1], x: -3.5, z: .6, r: 1.6, icon: "🥂", label: "Make a toast", kind: "emote", emote: "UAL_Interact" },
  { id: "l-water", lv: [1], x: -.4, z: -5.4, r: 1.6, icon: "💧", label: "Relax by the water feature", kind: "emote", emote: "UAL_Idle_Talking_Loop" },
  { id: "l-photo", lv: [1], x: 8, z: -.4, r: 1.8, icon: "📸", label: "Pose with the golden statue", kind: "photo" },
  { id: "l-vip", lv: [1], x: 4.5, z: -1, r: 2, icon: "👑", label: "Reserve a VIP table", kind: "tables" },
  { id: "l-info", lv: [1], x: 1.5, z: -3.2, r: 1.5, icon: "ℹ️", label: "Lounge information", kind: "info", text: "OASIS LOUNGE · Relax • Vibe • Connect. Bar, sofas, dance floor, DJ booth and a VIP section. Reserve tables or buy a VIP pass at the reception desk on the ground floor." },
  { id: "c-dance", lv: [3], x: 0, z: 0, r: 3.4, icon: "🕺", label: "Dance on the LED floor", kind: "emote", emote: "UAL_Dance_Loop" },
  { id: "c-bar", lv: [3], x: 0, z: 5.5, r: 2.6, icon: "🍹", label: "Order at the bar", kind: "menu" },
  { id: "c-vip", lv: [3], x: -5.2, z: -1.2, r: 2.4, icon: "👑", label: "Reserve a VIP table", kind: "tables" },
  { id: "c-pool", lv: [3], x: 4.6, z: -1, r: 2.4, icon: "🏊", label: "Jump in & swim", kind: "pool" },
  { id: "c-pole", lv: [3], x: -4.9, z: -3.2, r: 1.8, icon: "🎤", label: "Perform on the stage", kind: "emote", emote: "dance" },
  { id: "c-dj", lv: [3], x: 0, z: -5.1, r: 2.2, icon: "🎧", label: "DJ booth", kind: "dj" },
  { id: "c-sofa", lv: [3], x: -5.8, z: 3, r: 1.7, icon: "🛋️", label: "Sit on the sofa", kind: "sit", emote: "UAL_Sitting_Idle_Loop" },
  { id: "c-photo", lv: [3], x: 0, z: 2.6, r: 1.8, icon: "📸", label: "Take a photo", kind: "photo" },
];
const VIP_ZONE: Partial<Record<NcLevel, Rect>> = { 1: [5.6, -4, 3.3, 2.6], 3: [-7.3, -1, 1.5, 2.85] };

type Sheet = null | "dj" | "tickets" | "book" | "mine" | "desk" | "lift" | "menu" | "tables" | "volume" | "info" | "photo";
type Audio = { muted: boolean; setMuted: (m: boolean) => void; volume: number; setVolume: (v: number) => void } | null;

/** Reception, lounge and club UI: desks, tickets, bookings, ticket-gated elevator, VIP tables, bar menu, activities, photo, volume. */
export function NightClubUI({ level, goLevel, position, moveTo, audio }: { level: NcLevel; goLevel: (l: NcLevel) => void; position: [number, number]; moveTo: (p: [number, number]) => void; audio: Audio }) {
  const [ov, setOv] = useState<NcOverview | null>(null), [sheet, setSheet] = useState<Sheet>(null), [busy, setBusy] = useState(false);
  const [ride, setRide] = useState<null | { to: NcLevel; phase: number }>(null);
  const [occ, setOcc] = useState("birthday"), [date, setDate] = useState(tomorrow()), [guests, setGuests] = useState(10), [cat, setCat] = useState("vip");
  const [tabs, setTabs] = useState<NcTable[]>([]), [info, setInfo] = useState(""), [photo, setPhoto] = useState("");
  useDjSync(level === 3);
  const [djMode, setDjMode] = useState<DjMode>(DJ.mode), [djBpm, setDjBpm] = useState(DJ.bpm), [djHue, setDjHue] = useState(DJ.hue);
  const load = () => { void ncOverview().then(setOv).catch(() => {}); };
  useEffect(() => { load(); const t = window.setInterval(load, 30000); return () => window.clearInterval(t); }, []);
  const tvenue = level === 3 ? "club" : "lounge";
  const loadTables = () => { void ncTables(tvenue).then(setTabs).catch(() => setTabs([])); };
  useEffect(() => { if (sheet === "tables") loadTables(); }, [sheet, tvenue]); // eslint-disable-line react-hooks/exhaustive-deps
  const act = async (f: () => Promise<unknown>, ok: string) => { setBusy(true); try { await f(); toast.success(ok); refreshPlayer(); load(); return true; } catch (e) { toast.error((e as Error).message); return false; } finally { setBusy(false); } };
  const takeLift = async (to: NcLevel) => {
    if (ride || to === level) return;
    try { await ncElevator(to); } catch (e) { toast.error((e as Error).message); return; }
    stopEmote(); setSheet(null); setRide({ to, phase: 0 }); liftDing(to > level);
    window.setTimeout(() => { setRide({ to, phase: 1 }); liftHum(1.7); }, 700);
    window.setTimeout(() => { goLevel(to); setRide({ to, phase: 2 }); liftDing(to > level); }, 2400);
    window.setTimeout(() => setRide(null), 3300);
  };
  // VIP zones are enforced: players without access are pushed back out.
  useEffect(() => {
    const z = VIP_ZONE[level]; if (!z || !ov) return;
    const ok = level === 1 ? ov.lounge_vip : !!ov.ticket?.vip || ov.dj;
    if (!ok && Math.abs(position[0] - z[0]) < z[2] && Math.abs(position[1] - z[1]) < z[3]) { moveTo(level === 1 ? [3, .2] : [-4, .2]); toast.error("VIP only. Buy a VIP pass or reserve a table at the reception desk."); }
  }, [position[0], position[1], level, ov]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const f = (e: Event) => { const url = String((e as CustomEvent).detail || ""); if (!url) { toast.error("Could not capture the photo."); return; } setPhoto(url); setSheet("photo"); }; window.addEventListener("nc-photo-ready", f); return () => window.removeEventListener("nc-photo-ready", f); }, []);
  const near = ACTS.filter(a => a.lv.includes(level) && Math.hypot(position[0] - a.x, position[1] - a.z) < a.r).sort((a, b) => Math.hypot(position[0] - a.x, position[1] - a.z) - Math.hypot(position[0] - b.x, position[1] - b.z))[0];
  const doAct = (a: Act) => {
    if (a.kind === "sit") { moveTo([a.x, a.z]); window.setTimeout(() => playEmote(a.emote!), 150); toast.success("You sat down. Walk to stand up."); }
    else if (a.kind === "emote") { playEmote(a.emote!); toast.success(a.label); }
    else if (a.kind === "desk") setSheet(a.text === "club" ? "tickets" : a.text === "lounge" ? "desk" : a.text === "book" ? "book" : "lift");
    else if (a.kind === "menu") setSheet("menu");
    else if (a.kind === "tables") setSheet("tables");
    else if (a.kind === "photo") { playEmote("UAL_Idle_Talking_Loop"); window.setTimeout(() => window.dispatchEvent(new CustomEvent("nc-photo")), 400); }
    else if (a.kind === "pool") { if (ov && !ov.config.pool_enabled) { toast.error("The pool is closed right now."); return; } moveTo([6.2, -.8]); toast.success("In the pool. Walk to swim, stop to float, walk out to leave."); }
    else if (a.kind === "dj") { if (ov?.dj) { playEmote("UAL_Interact"); toast.success("DJ mode: you control the booth. Track list is managed in Clubhouse admin."); } else toast.error("The DJ booth is for authorised DJs only."); }
    else if (a.kind === "info") { setInfo(a.text ?? ""); setSheet("info"); }
  };
  const order = async (slug: string) => {
    if (await act(() => ncOrder(slug), "Enjoy your drink.")) { playEmote("UAL_Interact"); window.setTimeout(() => stopEmote(), 2200); }
  };
  const types = ov?.types ?? [], clubTypes = types.filter(t => t.venue !== "lounge"), loungeTypes = types.filter(t => t.venue === "lounge");
  const box = "w-full max-w-md rounded-2xl border border-amber-300/30 bg-[#140d22]/95 p-4 shadow-2xl backdrop-blur-xl";
  const btn = "rounded-xl px-3 py-2 text-[11px] font-black disabled:opacity-50";
  const floorName = NC_FLOORS.find(f => f.n === level)?.name ?? "";
  return <>
    <div className="absolute left-1/2 top-14 z-30 -translate-x-1/2 rounded-full bg-black/55 px-3 py-0.5 text-[9px] font-black tracking-wider text-amber-200">{level === 0 ? "G" : level} · {floorName.toUpperCase()}</div>
    {near && !sheet && !ride && <button onClick={() => doAct(near)} className="absolute bottom-16 left-1/2 z-30 -translate-x-1/2 animate-pulse rounded-2xl border border-amber-300/60 bg-gradient-to-r from-fuchsia-500 to-amber-400 px-4 py-2.5 text-xs font-black text-black shadow-xl">{near.icon} {near.label}</button>}
    <div className="absolute bottom-3 left-1/2 z-30 flex max-w-[96vw] -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-amber-300/30 bg-black/55 p-1.5 backdrop-blur-xl">
      {level === 0 && <>
        <button onClick={() => setSheet("tickets")} className={btn + " bg-amber-300 text-black"}>🎟 Club tickets</button>
        <button onClick={() => setSheet("book")} className={btn + " bg-fuchsia-400 text-black"}>🎉 Book</button>
        <button onClick={() => setSheet("desk")} className={btn + " bg-violet-400 text-black"}>👑 Lounge desk</button>
        <button onClick={() => setSheet("mine")} className={btn + " bg-white/15 text-white"}>📱 My tickets</button>
      </>}
      {(level === 1 || level === 3) && <>
        <button onClick={() => setSheet("menu")} className={btn + " bg-amber-300 text-black"}>🍹 Menu</button>
        <button onClick={() => setSheet("tables")} className={btn + " bg-violet-400 text-black"}>👑 VIP tables</button>
        <button onClick={() => window.dispatchEvent(new CustomEvent("nc-photo"))} className={btn + " bg-white/15 text-white"}>📸</button>
        <button onClick={() => setSheet("volume")} className={btn + " bg-white/15 text-white"}>🔊</button>
        {level === 3 && ov?.dj && <button onClick={() => setSheet("dj")} className={btn + " bg-fuchsia-500 text-white"}>🎛 DJ</button>}
      </>}
      <button onClick={() => setSheet("lift")} className={btn + " bg-sky-400 text-black"}>🛗 Elevator</button>
    </div>
    {ov && level === 3 && !ov.open && <div className="absolute left-1/2 top-[4.6rem] z-30 -translate-x-1/2 rounded-full bg-rose-500/90 px-3 py-1 text-[10px] font-black text-white">Club is closed right now</div>}
    {sheet && <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/70 p-3" onClick={() => setSheet(null)}>
      <div className={box + " max-h-[85%] overflow-y-auto"} onClick={e => e.stopPropagation()}>
        {sheet === "tickets" && <>
          <h2 className="text-base font-black text-amber-200">🎟 Night Club desk</h2>
          <p className="mb-2 text-[10px] text-white/60">A club ticket unlocks the elevator to the club floor (3).</p>
          <div className="space-y-2">{clubTypes.map(t => <div key={t.slug} className="flex items-center gap-2 rounded-xl bg-white/5 p-2"><div className="min-w-0 flex-1"><b className="text-xs">{t.name}{t.vip && " 👑"}</b><div className="text-[9px] text-white/55">{t.blurb} · valid {Math.round(t.valid_minutes / 6) / 10}h</div></div><button disabled={busy || ov?.ticket?.type === t.slug} onClick={() => void act(() => ncBuy(t.slug), "Ticket bought. It is saved in your phone.")} className={btn + " shrink-0 bg-amber-300 text-black"}>{ov?.ticket?.type === t.slug ? "Owned" : naira(t.price)}</button></div>)}{!clubTypes.length && <p className="text-xs text-white/60">No tickets on sale right now.</p>}</div>
        </>}
        {sheet === "desk" && <>
          <h2 className="text-base font-black text-violet-200">👑 Oasis Lounge desk</h2>
          <p className="mb-2 text-[10px] text-white/60">Relax • Vibe • Connect. Entry to the lounge on floor 1 is open. The VIP section needs a VIP pass or a reserved table.</p>
          <div className="space-y-2">{loungeTypes.map(t => <div key={t.slug} className="flex items-center gap-2 rounded-xl bg-white/5 p-2"><div className="min-w-0 flex-1"><b className="text-xs">{t.name} 👑</b><div className="text-[9px] text-white/55">{t.blurb} · valid {Math.round(t.valid_minutes / 6) / 10}h</div></div><button disabled={busy} onClick={() => void act(() => ncBuy(t.slug), "VIP pass bought.")} className={btn + " shrink-0 bg-violet-300 text-black"}>{naira(t.price)}</button></div>)}</div>
          <button onClick={() => setSheet("tables")} className={btn + " mt-2 w-full bg-fuchsia-400 py-2.5 text-black"}>Reserve a VIP table</button>
          <p className="mt-2 text-center text-[10px] text-white/50">VIP access: {ov?.lounge_vip ? "✅ active" : "not active"}</p>
        </>}
        {sheet === "mine" && <>
          <h2 className="text-base font-black text-amber-200">📱 Digital tickets</h2>
          {ov?.ticket ? <div className="mt-2 rounded-2xl bg-gradient-to-br from-fuchsia-500/30 to-amber-300/30 p-4 text-center"><div className="text-[10px] tracking-[.3em] text-white/70">OASIS NIGHT CLUB</div><div className="mt-1 text-xl font-black">{ov.ticket.name}{ov.ticket.vip && " 👑"}</div><div className="mt-1 text-[11px] text-emerald-200">Valid · {fmtLeft(ov.ticket.expires_at)} left</div><div className="mt-2 font-mono text-[9px] text-white/50">{ov.ticket.id.slice(0, 8).toUpperCase()}</div></div> : <p className="mt-2 text-xs text-white/60">No valid club ticket. Buy one at the Night Club desk. Tickets are also in your phone (Wallet app).</p>}
          <p className="mt-2 text-[10px] text-white/60">Lounge VIP: {ov?.lounge_vip ? "✅ active" : "not active"}</p>
          {!!ov?.bookings.length && <><h3 className="mt-3 text-[11px] font-black text-white/80">Your bookings</h3><div className="mt-1 space-y-1">{ov.bookings.map(b => <div key={b.id} className="flex justify-between rounded-lg bg-white/5 px-2 py-1.5 text-[10px]"><span>{NC_OCCASIONS.find(o => o[0] === b.occasion)?.[1] ?? b.occasion} · {b.event_date} · {b.guests} guests</span><b className={b.status === "cancelled" ? "text-rose-300" : "text-emerald-300"}>{b.status}</b></div>)}</div></>}
        </>}
        {sheet === "book" && <>
          <h2 className="text-base font-black text-fuchsia-200">🎉 Book an occasion</h2>
          <div className="mt-2 grid grid-cols-2 gap-1.5">{NC_OCCASIONS.map(([k, l]) => <button key={k} onClick={() => setOcc(k)} className={btn + " " + (occ === k ? "bg-fuchsia-400 text-black" : "bg-white/10")}>{l}</button>)}</div>
          <label className="mt-2 block text-[10px] text-white/60">Event date<input type="date" value={date} min={tomorrow()} onChange={e => setDate(e.target.value)} className="mt-1 w-full rounded-lg bg-white/10 px-2 py-2 text-xs text-white" /></label>
          <label className="mt-2 block text-[10px] text-white/60">Number of guests<input type="number" min={1} max={200} value={guests} onChange={e => setGuests(Math.max(1, Math.min(200, Number(e.target.value) || 1)))} className="mt-1 w-full rounded-lg bg-white/10 px-2 py-2 text-xs text-white" /></label>
          <div className="mt-2 text-[10px] text-white/60">Reservation category</div>
          <div className="mt-1 grid grid-cols-2 gap-1.5">{clubTypes.map(t => <button key={t.slug} onClick={() => setCat(t.slug)} className={btn + " " + (cat === t.slug ? "bg-amber-300 text-black" : "bg-white/10")}>{t.name}<br /><span className="font-normal">{naira(t.price)} / guest</span></button>)}</div>
          <div className="mt-3 rounded-xl bg-black/30 p-2 text-center text-xs">Total: <b className="text-amber-200">{naira((clubTypes.find(t => t.slug === cat)?.price ?? 0) * guests)}</b></div>
          <button disabled={busy} onClick={() => void act(() => ncBook(occ, date, guests, cat), "Booking confirmed and paid.").then(ok => { if (ok) setSheet("mine"); })} className={btn + " mt-2 w-full bg-fuchsia-400 py-3 text-black"}>Pay and confirm booking</button>
        </>}
        {sheet === "menu" && <>
          <h2 className="text-base font-black text-amber-200">🍹 Bar menu</h2>
          <p className="mb-2 text-[10px] text-white/60">Paid from your wallet. The bartender serves you.</p>
          <div className="grid grid-cols-2 gap-1.5">{(ov?.menu ?? []).map(m => <button key={m.slug} disabled={busy} onClick={() => void order(m.slug)} className={btn + " bg-white/10 text-left"}>{m.emoji} {m.name}<br /><span className="font-normal text-amber-200">{naira(m.price)}</span></button>)}</div>
        </>}
        {sheet === "tables" && <>
          <h2 className="text-base font-black text-violet-200">👑 VIP tables · {tvenue === "club" ? "Night Club" : "Lounge"}</h2>
          <p className="mb-2 text-[10px] text-white/60">A reservation lasts 3 hours and opens the VIP section for you.</p>
          <div className="space-y-1.5">{tabs.map(t => <div key={t.id} className="flex items-center gap-2 rounded-xl bg-white/5 p-2"><div className="min-w-0 flex-1"><b className="text-xs">{t.name}</b><div className="text-[9px] text-white/55">{t.seats} seats{t.reserved ? ` · ${t.mine ? "yours" : "reserved by " + (t.by ?? "someone")} until ${new Date(t.until!).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" })}` : ""}</div></div><button disabled={busy || t.reserved} onClick={() => void act(() => ncReserve(t.id), "Table reserved.").then(loadTables)} className={btn + " shrink-0 bg-violet-300 text-black"}>{t.reserved ? (t.mine ? "Yours" : "Taken") : naira(t.price)}</button></div>)}{!tabs.length && <p className="text-xs text-white/60">No tables available.</p>}</div>
          <p className="mt-2 text-[9px] text-white/45">Invite friends: tell them your table name in chat; anyone standing near you can sit on the same sofas.</p>
        </>}
        {sheet === "volume" && <>
          <h2 className="text-base font-black text-sky-200">🔊 Music volume</h2>
          <input type="range" min={0} max={100} value={Math.round((audio?.volume ?? 1) * 100)} onChange={e => audio?.setVolume(Number(e.target.value) / 100)} className="mt-3 w-full" />
          <button onClick={() => audio?.setMuted(!audio.muted)} className={btn + " mt-3 w-full bg-white/15"}>{audio?.muted ? "🔇 Unmute" : "🔈 Mute music"}</button>
        </>}
        {sheet === "info" && <><h2 className="text-base font-black text-amber-200">ℹ️ Information</h2><p className="mt-2 text-xs text-white/80">{info}</p></>}
        {sheet === "photo" && <>
          <h2 className="text-base font-black text-amber-200">📸 Your photo</h2>
          {photo && <img src={photo} alt="Night out" className="mt-2 w-full rounded-xl" />}
          <a href={photo} download={`oasis-${Date.now()}.png`} className={btn + " mt-2 block w-full bg-amber-300 py-3 text-center text-black"}>Save photo</a>
        </>}
        {sheet === "dj" && <>
          <h2 className="text-base font-black text-fuchsia-200">🎛 DJ light control</h2>
          <p className="mt-1 text-[11px] text-white/60">Everyone on the floor sees what you set. Match the BPM to the track: the lights pulse on the beat you set (they do not listen to the audio).</p>
          <div className="mt-2 grid grid-cols-5 gap-1">{(["auto", "rave", "calm", "strobe", "off"] as DjMode[]).map(m => <button key={m} onClick={() => { setDjMode(m); djSend({ mode: m }); }} className={btn + " py-2 capitalize " + (djMode === m ? "bg-fuchsia-400 text-black" : "bg-white/10 text-white")}>{m}</button>)}</div>
          <div className="mt-3 text-xs text-white/70">Tempo: <b>{djBpm} BPM</b></div>
          <input type="range" min={70} max={180} value={djBpm} onChange={e => { const v = Number(e.target.value); setDjBpm(v); djSend({ bpm: v }); }} className="w-full" />
          <div className="mt-2 text-xs text-white/70">Colour: <b>{djHue < 0 ? "rainbow" : djHue + "°"}</b></div>
          <input type="range" min={-1} max={359} value={djHue} onChange={e => { const v = Number(e.target.value); setDjHue(v); djSend({ hue: v }); }} className="w-full" />
        </>}
        {sheet === "lift" && <>
          <h2 className="text-base font-black text-sky-200">🛗 Elevator</h2>
          <div className="mt-2 space-y-1.5">{[...NC_FLOORS].reverse().map(f => <button key={f.n} disabled={level === f.n} onClick={() => void takeLift(f.n)} className={btn + " w-full py-3 " + (level === f.n ? "bg-white/5 text-white/40" : f.n === 2 ? "bg-yellow-400 text-black" : "bg-sky-400 text-black")}>{f.label} · {f.name}{f.n === 3 && !ov?.ticket ? " (ticket needed)" : ""}{f.n === 2 ? " 🚧" : ""}</button>)}</div>
        </>}
        <button onClick={() => setSheet(null)} className={btn + " mt-3 w-full bg-white/10"}>Close</button>
      </div>
    </div>}
    {ride && <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black">
      <div className="relative h-56 w-72 overflow-hidden rounded-t-3xl border-4 border-amber-300/70 bg-[#20180f]">
        <div className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-zinc-300 to-zinc-400 transition-transform duration-700" style={{ transform: ride.phase === 1 ? "translateX(0)" : "translateX(-100%)" }} />
        <div className="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l from-zinc-300 to-zinc-400 transition-transform duration-700" style={{ transform: ride.phase === 1 ? "translateX(0)" : "translateX(100%)" }} />
        <div className="absolute inset-0 flex items-center justify-center text-5xl">{ride.phase === 1 ? "" : ride.to === 3 ? "🎶" : ride.to === 1 ? "👑" : ride.to === 2 ? "🚧" : "🛎"}</div>
      </div>
      <div className="mt-3 rounded-lg bg-black px-4 py-1 font-mono text-2xl font-black text-orange-400">{ride.phase === 1 ? (ride.to > level ? "▲" : "▼") : NC_FLOORS.find(f => f.n === ride.to)?.label}</div>
      <div className="mt-2 text-xs text-white/60">{ride.phase === 1 ? "Going…" : ride.phase === 2 ? "Doors opening" : "Doors closing"}</div>
    </div>}
  </>;
}
