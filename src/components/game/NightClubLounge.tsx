import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";

const GOLD = "#d9b45a", GOLD2 = "#f6d98a", PURPLE = "#7c3aed", MARB = "#120c1a";

/** Night skyline painted once on a canvas: dark gradient, towers and lit windows. */
function useSkyline() {
  return useMemo(() => {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d")!;
    const bg = g.createLinearGradient(0, 0, 0, 256); bg.addColorStop(0, "#0b1030"); bg.addColorStop(.7, "#2a1458"); bg.addColorStop(1, "#5a2a8a"); g.fillStyle = bg; g.fillRect(0, 0, 512, 256);
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 70; i++) { g.fillStyle = "rgba(255,255,255," + (.3 + r() * .6) + ")"; g.fillRect(r() * 512, r() * 90, 1.5, 1.5); }
    for (let x = 0; x < 512;) { const w = 14 + r() * 30, h = 50 + r() * 150; g.fillStyle = "#0a0818"; g.fillRect(x, 256 - h, w, h);
      for (let yy = 256 - h + 5; yy < 250; yy += 8) for (let xx = x + 3; xx < x + w - 3; xx += 6) if (r() > .55) { g.fillStyle = r() > .5 ? "#ffd27a" : "#9fd0ff"; g.fillRect(xx, yy, 3, 4); }
      if (r() > .8) { g.fillStyle = "#ff4bd8"; g.fillRect(x + w / 2 - 1, 256 - h - 14, 2, 14); }
      x += w + 2 + r() * 6; }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
}

function Sofa({ x, z, ry = 0, len = 3.4, c = "#e8dcc8" }: { x: number; z: number; ry?: number; len?: number; c?: string }) {
  return <group position={[x, 0, z]} rotation={[0, ry, 0]}>
    <mesh position={[0, .4, 0]}><boxGeometry args={[len, .8, 1.3]} /><meshStandardMaterial color={c} roughness={.6} /></mesh>
    <mesh position={[0, 1, -.5]}><boxGeometry args={[len, .9, .3]} /><meshStandardMaterial color={c} roughness={.6} /></mesh>
    <mesh position={[0, .06, 0]}><boxGeometry args={[len + .05, .06, 1.35]} /><meshStandardMaterial color={GOLD} metalness={.8} roughness={.3} /></mesh>
    {[-len / 2 + .5, len / 2 - .5].map((px, i) => <mesh key={i} position={[px, .95, .05]} rotation={[0, 0, i ? -.15 : .15]}><boxGeometry args={[.5, .45, .18]} /><meshStandardMaterial color={i ? PURPLE : GOLD} roughness={.5} /></mesh>)}
  </group>;
}
function Armchair({ x, z, ry = 0 }: { x: number; z: number; ry?: number }) {
  return <group position={[x, 0, z]} rotation={[0, ry, 0]}>
    <mesh position={[0, .4, 0]}><boxGeometry args={[1.1, .8, 1.1]} /><meshStandardMaterial color="#2a1a38" roughness={.6} /></mesh>
    <mesh position={[0, .95, -.45]}><boxGeometry args={[1.1, .8, .22]} /><meshStandardMaterial color="#2a1a38" /></mesh>
    <mesh position={[0, .06, 0]}><boxGeometry args={[1.15, .05, 1.15]} /><meshStandardMaterial color={GOLD} metalness={.8} /></mesh>
  </group>;
}
function Palm({ x, z, s = 1 }: { x: number; z: number; s?: number }) {
  return <group position={[x, 0, z]} scale={s}>
    <mesh position={[0, .3, 0]}><cylinderGeometry args={[.3, .25, .6, 12]} /><meshStandardMaterial color="#1a1220" metalness={.4} /></mesh>
    {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[Math.cos(i * .9) * .35, 1.5 + (i % 3) * .2, Math.sin(i * .9) * .35]} rotation={[Math.sin(i * 1.3) * .6, i, Math.cos(i * 1.1) * .6]}><coneGeometry args={[.2, 1.8, 5]} /><meshStandardMaterial color="#2e9a52" /></mesh>)}
  </group>;
}
function CircleChandelier({ x, z, y = 4.6 }: { x: number; z: number; y?: number }) {
  return <group position={[x, y, z]}>{[1.2, .85, .5].map((r, i) => <group key={r} position={[0, -i * .4, 0]}>
    <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[r, .05, 8, 28]} /><meshStandardMaterial color={GOLD2} emissive={GOLD2} emissiveIntensity={1.2} /></mesh>
    {Array.from({ length: 12 }, (_, k) => <mesh key={k} position={[Math.cos(k * .5236) * r, -.25, Math.sin(k * .5236) * r]}><boxGeometry args={[.03, .45, .03]} /><meshStandardMaterial color="#fff3d0" emissive="#ffe6a8" emissiveIntensity={1.1} /></mesh>)}
  </group>)}</group>;
}

/** Floor 1: OASIS LOUNGE. Black marble, gold trims, purple LEDs, skyline windows, bar, VIP platform, dance floor, water feature. */
export function LoungeRoom({ onFloorClick, overview = false, vipOpen = false }: { onFloorClick?: (x: number, z: number) => void; overview?: boolean; vipOpen?: boolean }) {
  const sky = useSkyline();
  const tiles = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const water = useRef<THREE.Mesh>(null!);
  const strip = useRef<THREE.MeshStandardMaterial>(null!);
  const c = useMemo(() => new THREE.Color(), []);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    tiles.current.forEach((m, i) => { if (!m) return; const x = i % 4, y = Math.floor(i / 4); c.setHSL(.75 + Math.sin(t * .8 + x * .6 + y * .4) * .08, .85, .42); m.color.copy(c); m.emissive.copy(c); m.emissiveIntensity = .5 + .4 * Math.sin(t * 3 + x + y); });
    if (water.current) (water.current.material as THREE.MeshStandardMaterial).emissiveIntensity = .7 + Math.sin(t * 3) * .25;
    if (strip.current) strip.current.emissiveIntensity = 1.1 + Math.sin(t * 2) * .3;
  });
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.02, 0]} receiveShadow onClick={e => { e.stopPropagation(); onFloorClick?.(e.point.x, e.point.z); }}><planeGeometry args={[19.4, 15.4]} /><meshStandardMaterial color={MARB} roughness={.12} metalness={.55} /></mesh>
    {/* gold floor inlay */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-3, 0, 2.4]}><ringGeometry args={[3.5, 3.58, 48]} /><meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={.7} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-3, .005, 2.4]}><circleGeometry args={[3.5, 48]} /><meshStandardMaterial color="#1c0f2a" roughness={.9} /></mesh>
    {/* walls: back = logo wall, left = panoramic windows */}
    <mesh position={[0, 2.6, -7.7]}><boxGeometry args={[19.6, 5.2, .3]} /><meshStandardMaterial color="#1b0f2c" roughness={.25} metalness={.4} /></mesh>
    <mesh position={[-9.75, 2.6, 0]}><boxGeometry args={[.2, 5.2, 15.4]} /><meshStandardMaterial color="#090612" /></mesh>
    <mesh position={[-9.6, 2.6, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[15, 4.4]} /><meshBasicMaterial map={sky} toneMapped={false} /></mesh>
    {[-6, -2, 2, 6].map(z => <mesh key={z} position={[-9.55, 2.6, z]}><boxGeometry args={[.12, 4.6, .14]} /><meshStandardMaterial color={GOLD} metalness={.8} roughness={.3} emissive={GOLD} emissiveIntensity={.25} /></mesh>)}
    <mesh position={[0, 4.95, -7.5]}><boxGeometry args={[19.4, .12, .12]} /><meshStandardMaterial ref={strip} color={PURPLE} emissive="#a050ff" emissiveIntensity={1.2} /></mesh>
    <mesh position={[-9.5, 4.95, 0]}><boxGeometry args={[.12, .12, 15.2]} /><meshStandardMaterial color={GOLD2} emissive={GOLD2} emissiveIntensity={1} /></mesh>
    {/* logo wall */}
    <mesh position={[5.2, 2.5, -7.5]}><boxGeometry args={[7, 3.8, .1]} /><meshStandardMaterial color="#1e0e36" roughness={.2} metalness={.5} emissive="#2a0f50" emissiveIntensity={.5} /></mesh>
    <mesh position={[5.2, 4.45, -7.45]}><boxGeometry args={[7.1, .08, .1]} /><meshStandardMaterial color={GOLD2} emissive={GOLD2} emissiveIntensity={1.2} /></mesh>
    <Html position={[5.2, 2.6, -7.4]} center transform distanceFactor={9} style={{ pointerEvents: "none" }}><div style={{ textAlign: "center", whiteSpace: "nowrap" }}><div style={{ fontSize: 28 }}>👑</div><div style={{ fontWeight: 900, fontSize: 30, letterSpacing: ".08em", color: "#ffe29a", textShadow: "0 0 14px #ffbf3c" }}>OASIS LOUNGE</div><div style={{ fontStyle: "italic", fontSize: 15, color: "#e9c8ff", textShadow: "0 0 8px #b24bff" }}>Relax • Vibe • Connect</div></div></Html>
    {/* premium bar */}
    <group position={[-5.7, 0, -6]}>
      <mesh position={[0, .6, 0]}><boxGeometry args={[7, 1.2, 1]} /><meshStandardMaterial color="#2a1a10" metalness={.5} roughness={.3} /></mesh>
      <mesh position={[0, 1.25, .02]}><boxGeometry args={[7.2, .1, 1.2]} /><meshStandardMaterial color={GOLD} metalness={.8} roughness={.25} emissive={GOLD} emissiveIntensity={.25} /></mesh>
      <mesh position={[0, .15, .52]}><boxGeometry args={[7, .06, .04]} /><meshStandardMaterial color={GOLD2} emissive={GOLD2} emissiveIntensity={1.4} /></mesh>
      <mesh position={[0, 2.2, -.8]}><boxGeometry args={[6.6, 2.4, .2]} /><meshStandardMaterial color="#0e0814" /></mesh>
      {[1.4, 2.1, 2.8].map(y => <mesh key={y} position={[0, y, -.6]}><boxGeometry args={[6.4, .05, .3]} /><meshStandardMaterial color={GOLD} emissive="#ffb347" emissiveIntensity={.9} /></mesh>)}
      {Array.from({ length: 30 }, (_, i) => <mesh key={i} position={[-3 + (i % 15) * .43, 1.62 + Math.floor(i / 15) * .7, -.6]}><cylinderGeometry args={[.07, .09, .4, 8]} /><meshStandardMaterial color={["#7b3f1d", "#2b6e4f", "#a02a2a", "#d9a441", "#4a3a8a"][i % 5] ?? "#7b3f1d"} emissive="#ffb347" emissiveIntensity={.35} transparent opacity={.9} /></mesh>)}
      {[-2, 0, 2].map(x => <group key={x} position={[x, 3.4, -.7]}><mesh><boxGeometry args={[1.5, .85, .08]} /><meshStandardMaterial color="#1c0a3c" emissive="#6a2cff" emissiveIntensity={.8} /></mesh></group>)}
      <Html position={[0, 3.4, -.6]} center transform distanceFactor={9} style={{ pointerEvents: "none" }}><div style={{ color: "#ffe29a", fontWeight: 900, fontSize: 12, whiteSpace: "nowrap" }}>👑 OASIS LOUNGE</div></Html>
      {[-2.6, -1.3, 0, 1.3, 2.6].map(x => <group key={x} position={[x, 0, 1.1]}><mesh position={[0, .35, 0]}><cylinderGeometry args={[.04, .04, .7, 6]} /><meshStandardMaterial color={GOLD} metalness={.9} /></mesh><mesh position={[0, .75, 0]}><cylinderGeometry args={[.3, .28, .15, 14]} /><meshStandardMaterial color="#4a1f6e" roughness={.5} /></mesh></group>)}
    </group>
    {/* water feature */}
    <mesh position={[-.4, 1.9, -7.3]}><boxGeometry args={[1.8, 3.8, .3]} /><meshStandardMaterial color="#0a1a3c" /></mesh>
    <mesh ref={water} position={[-.4, 1.9, -7.12]}><planeGeometry args={[1.5, 3.5]} /><meshStandardMaterial color="#38b6ff" emissive="#1c9cff" emissiveIntensity={.8} transparent opacity={.75} /></mesh>
    <mesh position={[-.4, .12, -6.7]}><boxGeometry args={[2.2, .24, 1]} /><meshStandardMaterial color="#0f6aa0" emissive="#1c9cff" emissiveIntensity={.6} /></mesh>
    {/* main seating group */}
    <Sofa x={-4.4} z={4.4} len={3.6} /><Sofa x={-1.6} z={.2} ry={Math.PI} len={3.2} /><Sofa x={-6.6} z={1.1} ry={Math.PI / 2} len={2.6} c="#d8c9b0" />
    <Armchair x={-.9} z={3.3} ry={-.5} /><Armchair x={-6.3} z={4.8} ry={.4} />
    <mesh position={[-3.5, .32, 2.3]}><cylinderGeometry args={[1.05, 1.05, .64, 28]} /><meshStandardMaterial color="#0c0714" metalness={.6} roughness={.15} /></mesh>
    <mesh position={[-3.5, .66, 2.3]}><cylinderGeometry args={[1.1, 1.1, .05, 28]} /><meshStandardMaterial color={GOLD} metalness={.9} roughness={.2} emissive={GOLD} emissiveIntensity={.4} /></mesh>
    {[[-3.8, 2.1], [-3.2, 2.5], [-3.6, 2.6]].map(([x, z], i) => <mesh key={i} position={[x!, .8, z!]}><cylinderGeometry args={[.07, .07, .2, 8]} /><meshStandardMaterial color="#ffe6a8" emissive="#ffb347" emissiveIntensity={1.4} /></mesh>)}
    {/* VIP platform */}
    <group position={[5.6, 0, -4]}>
      <mesh position={[0, .12, 0]}><boxGeometry args={[6.6, .24, 5.2]} /><meshStandardMaterial color="#1a0f26" metalness={.5} roughness={.2} /></mesh>
      <mesh position={[0, .26, 2.6]}><boxGeometry args={[6.6, .05, .05]} /><meshStandardMaterial color={vipOpen ? "#6dffb0" : "#ff6b6b"} emissive={vipOpen ? "#2fe08a" : "#ff3b3b"} emissiveIntensity={1.4} /></mesh>
      {[-2, 1.2].map((x, i) => <group key={i} position={[x, .24, -.8]}><mesh position={[0, .35, 0]}><cylinderGeometry args={[.6, .6, .7, 18]} /><meshStandardMaterial color="#0c0714" metalness={.6} roughness={.15} /></mesh><mesh position={[0, .72, 0]}><cylinderGeometry args={[.64, .64, .05, 18]} /><meshStandardMaterial color={GOLD} metalness={.9} /></mesh><Sofa x={0} z={-1.3} len={2.4} c="#3a1f55" /><Sofa x={-1.7} z={.1} ry={Math.PI / 2} len={1.6} c="#3a1f55" /></group>)}
      <Html position={[0, 2.3, 2.5]} center transform distanceFactor={9} style={{ pointerEvents: "none" }}><div style={{ color: vipOpen ? "#9dffc8" : "#ffd77a", fontWeight: 900, fontSize: 13, textShadow: "0 0 8px #d14aa0", whiteSpace: "nowrap" }}>👑 VIP SECTION {vipOpen ? "· OPEN" : "· VIP ONLY"}</div></Html>
    </group>
    {/* dance floor + DJ booth */}
    {Array.from({ length: 16 }, (_, i) => <mesh key={i} position={[3.7 + (i % 4) * 1.15, .03, 1.2 + Math.floor(i / 4) * 1.15]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.1, 1.1]} /><meshStandardMaterial ref={m => { tiles.current[i] = m; }} color="#7c3aed" emissive="#7c3aed" /></mesh>)}
    <group position={[8.9, 0, 3.4]}><mesh position={[0, .55, 0]}><boxGeometry args={[.9, 1.1, 3]} /><meshStandardMaterial color="#0c0714" metalness={.5} /></mesh>{[-.7, .7].map(z => <mesh key={z} position={[-.05, 1.15, z]}><cylinderGeometry args={[.3, .3, .06, 20]} /><meshStandardMaterial color="#c7a2ff" emissive="#8b5cf6" emissiveIntensity={1.2} /></mesh>)}</group>
    <mesh position={[8.9, 3, 3.4]}><boxGeometry args={[.12, 2, 4.2]} /><meshStandardMaterial color="#06040c" emissive="#6a2cff" emissiveIntensity={.9} /></mesh>
    {/* relaxation corner */}
    <Armchair x={-8} z={5.6} ry={.5} /><Armchair x={-7.1} z={6.6} ry={-.2} /><Palm x={-8.8} z={4} /><Palm x={-8.8} z={-2.4} s={1.2} />
    {/* decor */}
    <Palm x={9} z={-7} s={1.2} /><Palm x={1.8} z={-6.7} s={1.1} /><Palm x={9} z={6.7} />
    <group position={[8.9, 0, -.4]}><mesh position={[0, .5, 0]}><boxGeometry args={[.8, 1, .8]} /><meshStandardMaterial color="#0c0714" metalness={.6} /></mesh><mesh position={[0, 1.7, 0]}><capsuleGeometry args={[.2, 1, 6, 12]} /><meshStandardMaterial color={GOLD2} metalness={1} roughness={.2} emissive={GOLD} emissiveIntensity={.25} /></mesh></group>
    {!overview && <><CircleChandelier x={-3.5} z={2.3} /><CircleChandelier x={5.8} z={3.7} y={4.4} /></>}
    <mesh position={[0, 5.1, 0]}><boxGeometry args={[19.4, .1, 15.4]} /><meshStandardMaterial color="#120a1c" transparent opacity={overview ? 0 : .0} /></mesh>
  </group>;
}

/** Floor 2: an unfinished shell. Raw concrete, columns, scaffolding, materials, plant, work lights, warning barriers and signs. */
export function ConstructionRoom({ onFloorClick }: { onFloorClick?: (x: number, z: number) => void }) {
  const lights = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  useFrame(({ clock }) => { lights.current.forEach((m, i) => { if (m) m.emissiveIntensity = 1.4 + Math.sin(clock.elapsedTime * 7 + i * 2) * .08; }); });
  const stripes = (x0: number, z: number, n: number) => Array.from({ length: n }, (_, i) => <mesh key={i} position={[x0 + i * .6, .55, z]}><boxGeometry args={[.3, 1.1, .08]} /><meshStandardMaterial color={i % 2 ? "#111" : "#f7c600"} /></mesh>);
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.02, 0]} onClick={e => { e.stopPropagation(); onFloorClick?.(e.point.x, e.point.z); }}><planeGeometry args={[19.4, 15.4]} /><meshStandardMaterial color="#8a8780" roughness={1} /></mesh>
    <mesh position={[0, 2.6, -7.7]}><boxGeometry args={[19.6, 5.2, .3]} /><meshStandardMaterial color="#a19e97" roughness={1} /></mesh>
    <mesh position={[-9.75, 2.6, 0]}><boxGeometry args={[.3, 5.2, 15.4]} /><meshStandardMaterial color="#a19e97" roughness={1} /></mesh>
    {[-6, 0, 6].flatMap(x => [-4.5, 2.5].map(z => <mesh key={x + ":" + z} position={[x, 2.6, z]}><boxGeometry args={[.7, 5.2, .7]} /><meshStandardMaterial color="#9b9890" roughness={1} /></mesh>))}
    {[-6, 0, 6].map(x => <mesh key={x} position={[x, 5.05, -1]}><boxGeometry args={[.5, .3, 16]} /><meshStandardMaterial color="#6f6c66" roughness={1} /></mesh>)}
    {[-5.5, 6.5].map(x => <group key={x} position={[x, 0, -6.2]}>{[0, 3].map(dx => [0, 1].map(dz => <mesh key={dx + ":" + dz} position={[dx, 1.9, dz * 1.2]}><cylinderGeometry args={[.05, .05, 3.8, 6]} /><meshStandardMaterial color="#a8b0ba" metalness={.7} /></mesh>))}{[.7, 1.9, 3.1].map(y => <mesh key={y} position={[1.5, y, .6]}><boxGeometry args={[3.2, .07, 1.3]} /><meshStandardMaterial color="#b58a4a" /></mesh>)}</group>)}
    {[[-3, -2.2], [-3, 4.2], [4, 4.5], [8, 1]].map(([x, z], i) => <group key={i} position={[x!, 0, z!]}>{[0, 1, 2].map(k => <mesh key={k} position={[0, .15 + k * .3, 0]}><boxGeometry args={[1.5 - k * .15, .28, .9]} /><meshStandardMaterial color={["#b9b3a6", "#8a5a3a", "#6f7f8f"][i % 3] ?? "#b9b3a6"} roughness={1} /></mesh>)}</group>)}
    <group position={[2.6, 0, 2]}>{[0, .5, 1].map(i => <mesh key={i} position={[i * .5, .3, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[.12, .12, 2.2, 8]} /><meshStandardMaterial color="#3a4a5a" metalness={.6} /></mesh>)}</group>
    <group position={[-5.6, 0, 3.6]}><mesh position={[0, .5, 0]}><boxGeometry args={[2.4, 1, 1.4]} /><meshStandardMaterial color="#f2b400" /></mesh><mesh position={[.3, 1.35, 0]}><boxGeometry args={[1, .7, 1.2]} /><meshStandardMaterial color="#f2b400" /></mesh><mesh position={[-1.8, 1.2, 0]} rotation={[0, 0, .7]}><boxGeometry args={[2.2, .18, .18]} /><meshStandardMaterial color="#c99400" /></mesh>{[-.9, .9].map(x => <mesh key={x} position={[x, .22, .8]}><cylinderGeometry args={[.3, .3, .25, 12]} /><meshStandardMaterial color="#222" /></mesh>)}</group>
    {[[-8, -1], [0, -6], [8, -5]].map(([x, z], i) => <group key={i} position={[x!, 0, z!]}><mesh position={[0, 1.4, 0]}><cylinderGeometry args={[.03, .03, 2.8, 5]} /><meshStandardMaterial color="#333" /></mesh><mesh position={[0, 2.85, 0]}><boxGeometry args={[.7, .35, .25]} /><meshStandardMaterial ref={m => { lights.current[i] = m; }} color="#fff7d6" emissive="#ffe9a0" emissiveIntensity={1.4} /></mesh></group>)}
    {[[-4, 5], [0, 5.5], [5, 6], [-8, 6], [8, 6]].map(([x, z], i) => <mesh key={i} position={[x!, .3, z!]}><coneGeometry args={[.25, .6, 10]} /><meshStandardMaterial color="#ff7a1a" /></mesh>)}
    {stripes(-8, 7.2, 10)}{stripes(2, 7.2, 10)}
    <mesh position={[0, .08, 7.2]}><boxGeometry args={[18.4, .1, .1]} /><meshStandardMaterial color="#f7c600" /></mesh>
    <Html position={[0, 2.2, -7.4]} center transform distanceFactor={9} style={{ pointerEvents: "none" }}><div style={{ background: "#f7c600", color: "#111", fontWeight: 900, padding: "10px 22px", border: "4px solid #111", textAlign: "center", whiteSpace: "nowrap" }}>🚧 UNDER CONSTRUCTION<div style={{ fontSize: 12, fontWeight: 700 }}>Floor 2 · Not yet open</div></div></Html>
  </group>;
}

/** Takes a screenshot of the 3D scene when the "nc-photo" event fires (renders then reads the canvas in the same frame). */
export function NcPhotoShooter() {
  const { gl, scene, camera } = useThree();
  const want = useRef(false);
  useEffect(() => { const f = () => { want.current = true; }; window.addEventListener("nc-photo", f); return () => window.removeEventListener("nc-photo", f); }, []);
  useFrame(() => {
    if (!want.current) return; want.current = false;
    try { gl.render(scene, camera); const url = gl.domElement.toDataURL("image/png"); window.dispatchEvent(new CustomEvent("nc-photo-ready", { detail: url })); } catch { window.dispatchEvent(new CustomEvent("nc-photo-ready", { detail: "" })); }
  });
  return null;
}
