import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PlayerAvatar3D, avatarUrlFor } from "@/components/game/PlayerAvatar3D";
import { playerPos } from "./playerPos";
import { GlbModel, GLB_BUILDINGS } from "./GlbModel";
import { ISLANDS, LAVA_R, islandHeight } from "./islands";
import { michaelStarterHomes, michaelEstateHomes, MC_ROADS, michaelCanStand, michaelTerrain, michaelWorldPoint, getMichaelLandmark, landmarkAt, marketGrid, type MichaelLandmark } from "./michaelCityLayout";

// ---------------------------------------------------------------------------------------------------
// Electric (LED) billboards by the roadside
// ---------------------------------------------------------------------------------------------------
const ADS: { top: string; sub: string; a: string; b: string }[] = [
  { top: "TALK MORE", sub: "Oasis Telecom · 5G now live", a: "#ff3d71", b: "#7a1d4a" },
  { top: "SAVE SMART", sub: "Eko Bank · open an account on your phone", a: "#18c37d", b: "#0a4a35" },
  { top: "JOLLOF KING", sub: "Fresh · Hot · Every day", a: "#ffb020", b: "#7a4a05" },
  { top: "CITY EXPO 2026", sub: "Michael City · Fri to Sun", a: "#3d8bff", b: "#0f2f6a" },
  { top: "DRIVE SAFE", sub: "Traffic lights are life", a: "#ff4040", b: "#5a1010" },
  { top: "OWN A HOME", sub: "Estates now selling · call today", a: "#b86bff", b: "#3a1a6a" },
  { top: "STUDY HARD", sub: "University of Lagos · admissions open", a: "#25c9d6", b: "#0b4a52" },
];
function adTexture(ad: (typeof ADS)[number]) {
  const W = 1024, H = 410, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, ad.b); gr.addColorStop(1, "#05070d"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = "rgba(0,0,0,.28)"; for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 2);   // LED scan lines
  g.fillStyle = ad.a; g.fillRect(0, 0, W, 14); g.fillRect(0, H - 14, W, 14);
  g.textAlign = "center"; g.textBaseline = "middle";
  let size = 150; g.font = `900 ${size}px "Arial Black", Impact, Arial, sans-serif`;
  const w = g.measureText(ad.top).width; if (w > W * .88) { size *= W * .88 / w; g.font = `900 ${size}px "Arial Black", Impact, Arial, sans-serif`; }
  g.shadowColor = ad.a; g.shadowBlur = 28; g.fillStyle = "#fff"; g.fillText(ad.top, W / 2, H * .42);
  g.shadowBlur = 0; g.fillStyle = ad.a; g.font = `700 46px Arial, sans-serif`; g.fillText(ad.sub, W / 2, H * .76);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function MichaelBillboards({ night, lite }: { night: number; lite: boolean }) {
  const spots = useMemo(() => {
    const out: { x: number; z: number; yaw: number; off: number }[] = [];
    const roads = MC_ROADS.filter(r => r.kind !== "pier" && r.kind !== "bridge" && r.pts.length > 3);
    let k = 0;
    for (const r of roads) {
      const mid = Math.floor(r.pts.length / 2), a = r.pts[mid - 1]!, b = r.pts[mid]!;
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) continue;
      const hx = (b[0] - a[0]) / L, hz = (b[1] - a[1]) / L, side = k % 2 ? 1 : -1, off = r.w / 2 + 8;
      const x = b[0] + hz * off * side, z = b[1] - hx * off * side;
      if (michaelTerrain(x, z) !== 1 || !michaelCanStand(x, z, 4)) continue;
      if (out.some(o => Math.hypot(o.x - x, o.z - z) < 140)) continue;
      // face the road: direction from the board to the road centre
      out.push({ x, z, yaw: Math.atan2(-hz * side, hx * side), off }); k++;
      if (out.length >= (lite ? 4 : 8)) break;
    }
    return out;
  }, [lite]);
  const texs = useMemo(() => ADS.map(adTexture), []);
  return <>{spots.map((s, i) => <Billboard key={i} s={s} i={i} texs={texs} night={night} />)}</>;
}
function Billboard({ s, i, texs, night }: { s: { x: number; z: number; yaw: number }; i: number; texs: THREE.Texture[]; night: number }) {
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => {
    const m = mat.current; if (!m) return;
    const idx = (Math.floor(clock.elapsedTime / 5) + i * 2) % texs.length;
    if (m.map !== texs[idx]) { m.map = texs[idx]!; m.emissiveMap = texs[idx]!; m.needsUpdate = true; }
    m.emissiveIntensity = .55 + night * .9;
  });
  return (
    <group position={[s.x, 0, s.z]} rotation={[0, s.yaw, 0]}>
      {[-4.2, 4.2].map(x => <mesh key={x} position={[x, 4, 0]}><cylinderGeometry args={[.28, .36, 8, 8]} /><meshStandardMaterial color="#3a3f46" metalness={.5} roughness={.5} /></mesh>)}
      <mesh position={[0, 9.6, 0]}><boxGeometry args={[12.6, 5.2, .5]} /><meshStandardMaterial color="#1b1e23" metalness={.6} roughness={.45} /></mesh>
      <mesh position={[0, 9.6, .27]}><planeGeometry args={[12, 4.6]} /><meshStandardMaterial ref={mat} map={texs[i % texs.length]!} emissiveMap={texs[i % texs.length]!} emissive="#ffffff" emissiveIntensity={.8} toneMapped={false} /></mesh>
      <mesh position={[0, 12.5, .1]}><boxGeometry args={[12.6, .25, 1.2]} /><meshStandardMaterial color="#2a2e34" /></mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------------------------------
// City Tower lighting: pulsing beacon on the spire and a warm glow on the observation deck
// ---------------------------------------------------------------------------------------------------
export function MichaelTowerLights({ night }: { night: number }) {
  const [x, z] = useMemo(() => michaelWorldPoint(808 / 15.36, 431 / 10.24), []);
  const beacon = useRef<THREE.MeshStandardMaterial>(null), deck = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => {
    if (beacon.current) beacon.current.emissiveIntensity = 1.2 + Math.max(0, Math.sin(clock.elapsedTime * 2.4)) * 3;
    if (deck.current) deck.current.emissiveIntensity = .2 + night * 1.6;
  });
  const y0 = .16;
  return <group position={[x, 0, z]}>
    <mesh position={[0, y0 + 40.9, 0]}><sphereGeometry args={[.55, 12, 10]} /><meshStandardMaterial ref={beacon} color="#ff3b30" emissive="#ff2a20" toneMapped={false} /></mesh>
    <pointLight position={[0, y0 + 41, 0]} color="#ff4a3a" intensity={night * 2.5} distance={40} />
    <mesh position={[0, y0 + 26.7, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[4.75, .09, 6, 40]} /><meshStandardMaterial ref={deck} color="#ffe2a0" emissive="#ffcf70" toneMapped={false} /></mesh>
  </group>;
}

// ---------------------------------------------------------------------------------------------------
// Market Square crowd: sellers behind stalls, buyers at the counters, shoppers and passers-by walking
// ---------------------------------------------------------------------------------------------------
const TONES = ["#c55a45", "#d6a13f", "#4775a0", "#4d9367", "#8c4db0", "#d28b37", "#467e82", "#8e6849", "#b8456a", "#2f6f9f", "#7d8f3a", "#a0522d"];
type Person = { gender: "male" | "female"; shirt: string };
const person = (i: number): Person => ({ gender: i % 3 === 1 ? "male" : i % 2 ? "female" : "male", shirt: TONES[i % TONES.length]! });

function Standing({ lm, lx, lz, facing, i, anim = "idle", name }: { lm: MichaelLandmark; lx: number; lz: number; facing: number; i: number; anim?: string; name: string }) {
  const p = person(i), [x, z] = landmarkAt(lm, lx, lz);
  return <group position={[x, .14, z]} rotation={[0, lm.yaw + facing, 0]}><PlayerAvatar3D url={avatarUrlFor(p.gender)} gender={p.gender} name={name} animation={anim} style={{ shirt: p.shirt }} scale={.72} /></group>;
}
function Walker({ lm, z, x0, x1, phase, speed, i, name }: { lm: MichaelLandmark; z: number; x0: number; x1: number; phase: number; speed: number; i: number; name: string }) {
  const g = useRef<THREE.Group>(null), sp = useRef(1.2), p = person(i);
  const len = Math.abs(x1 - x0);
  useFrame(({ clock }) => {
    const o = g.current; if (!o) return;
    const u = ((clock.elapsedTime * speed + phase * len * 2) % (len * 2)), fwd = u < len, lx = fwd ? x0 + u : x1 - (u - len);
    const [x, zz] = landmarkAt(lm, lx, z + Math.sin(clock.elapsedTime * .7 + phase * 9) * .5);
    o.position.set(x, .14, zz); o.rotation.y = lm.yaw + (fwd ? Math.PI / 2 : -Math.PI / 2);
  });
  return <group ref={g}><PlayerAvatar3D url={avatarUrlFor(p.gender)} gender={p.gender} name={name} animation="walk" speedRef={sp} style={{ shirt: p.shirt }} scale={.72} /></group>;
}

export function MichaelMarketCrowd({ lite }: { lite: boolean }) {
  const lm = getMichaelLandmark("michael-market-square");
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!lm) return;
    const id = window.setInterval(() => setNear(Math.hypot(playerPos.x - lm.cx, playerPos.z - lm.cz) < 160), 700);
    return () => window.clearInterval(id);
  }, [lm]);
  const plan = useMemo(() => {
    if (!lm) return null;
    const g = marketGrid(lm.slotW, lm.slotD), sellers: { lx: number; lz: number }[] = [], buyers: { lx: number; lz: number }[] = [];
    for (let i = 0; i < g.n; i++) {
      const lx = g.x0 + (i % g.per) * g.dx, lz = g.z0 + Math.floor(i / g.per) * g.dz;
      sellers.push({ lx, lz: lz - 1.75 });
      if (i % 2 === 0) buyers.push({ lx: lx + (i % 4 ? .8 : -.8), lz: lz + 2.4 });
    }
    const aisles: number[] = []; for (let r = 0; r <= g.rows; r++) aisles.push(g.z0 + r * g.dz - g.dz / 2 + (r === g.rows ? g.dz * .35 : 0));
    return { g, sellers, buyers, aisles, half: lm.slotW / 2 - 3 };
  }, [lm]);
  if (!lm || !plan || !near) return null;
  const nS = lite ? 5 : 10, nB = lite ? 3 : 7, nW = lite ? 3 : 9;
  return <>
    {plan.sellers.filter((_, i) => i % Math.ceil(plan.sellers.length / nS) === 0).slice(0, nS).map((s, i) => <Standing key={"s" + i} lm={lm} lx={s.lx} lz={s.lz} facing={0} i={i} name="Seller" />)}
    {plan.buyers.slice(0, nB).map((b, i) => <Standing key={"b" + i} lm={lm} lx={b.lx} lz={b.lz} facing={Math.PI} i={i + 5} name="Buyer" />)}
    {Array.from({ length: nW }, (_, i) => <Walker key={"w" + i} lm={lm} z={plan.aisles[i % plan.aisles.length]!} x0={-plan.half} x1={plan.half} phase={(i * .37) % 1} speed={.9 + (i % 3) * .25} i={i + 9} name={i % 3 ? "Shopper" : "Passer-by"} />)}
  </>;
}


// ---------------------------------------------------------------------------------------------------
// Imported GLB buildings: hospital, harbour apartments and the starter (Big Building) homes
// ---------------------------------------------------------------------------------------------------
/** Each imported building has its own error boundary so one bad file can never hide the others; a plain placeholder house shows instead. */
class BuildingBoundary extends Component<{ fallback: ReactNode; label: string; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override componentDidCatch(e: unknown) { console.error("Building model failed to load:", this.props.label, e); }
  override render() { return this.state.failed ? this.props.fallback : this.props.children; }
}
function PlaceholderHouse({ w, h, roof, wall }: { w: number; h: number; roof: string; wall: string }) {
  return <group>
    <mesh position={[0, h / 2, 0]} castShadow><boxGeometry args={[w, h, w]} /><meshStandardMaterial color={wall} /></mesh>
    <mesh position={[0, h + w * .16, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[w * .78, w * .32, 4]} /><meshStandardMaterial color={roof} /></mesh>
  </group>;
}
/** Realistic estate colourways: painted walls, tiled roofs, white trim, dark doors. */
const ESTATE_PAINT = [
  { _defaultMat: "#efe8d8", roof: "#a5523a", border: "#f5f2ea", door: "#4a3426" },
  { _defaultMat: "#e4d6b8", roof: "#4a4f56", border: "#f5f2ea", door: "#2f3d52" },
  { _defaultMat: "#dcdcd6", roof: "#6b4a3a", border: "#fafafa", door: "#3a2a20" },
  { _defaultMat: "#ead3bd", roof: "#8a3f2e", border: "#f2ede2", door: "#2f4a3a" },
  { _defaultMat: "#f2efe6", roof: "#58606a", border: "#d9d4c6", door: "#5b3a24" },
];
function Placed({ url, x, z, yaw, fit, label, fallback, paint }: { paint?: Record<string, string>; url: string; x: number; z: number; yaw: number; fit: { x?: number; y?: number; z?: number }; label: string; fallback: ReactNode }) {
  return <group position={[x, 0.05, z]} rotation={[0, yaw, 0]}>
    <BuildingBoundary label={label} fallback={fallback}><Suspense fallback={fallback}><GlbModel url={url} fit={fit} flip {...(paint ? { paint } : {})} /></Suspense></BuildingBoundary>
  </group>;
}
export function MichaelGlbBuildings() {
  const apt = getMichaelLandmark("michael-apartments");
  const homes = useMemo(() => michaelStarterHomes(), []);
  const estate = useMemo(() => michaelEstateHomes(), []);
  return <group>
    {apt && <Placed url={GLB_BUILDINGS.apartment} x={apt.bx} z={apt.bz} yaw={apt.yaw} fit={{ y: 30 }} label="apartments" fallback={null} />}
    {homes.map((h, i) => <Placed key={"r" + i} url={h.kind === "a" ? GLB_BUILDINGS.houseA : GLB_BUILDINGS.houseB} x={h.x} z={h.z} yaw={h.yaw} fit={{ x: h.w }} label="residential house"
      fallback={<PlaceholderHouse w={h.w} h={4} roof="#4f9d86" wall="#e7d9bd" />} />)}
    {estate.map((h, i) => <Placed key={"e" + i} paint={ESTATE_PAINT[(i * 7 + (i >> 2)) % ESTATE_PAINT.length]!} url={GLB_BUILDINGS.two} x={h.x} z={h.z} yaw={h.yaw} fit={{ x: h.w }} label="estate house"
      fallback={<PlaceholderHouse w={h.w} h={6} roof="#a5523a" wall="#efe8d8" />} />)}
  </group>;
}

// ---------------------------------------------------------------------------------------------------
// Ember Island volcano: glowing lava lake, rising smoke plume, drifting embers
// ---------------------------------------------------------------------------------------------------
export function VolcanoFx({ night, lite }: { night: number; lite: boolean }) {
  const v = ISLANDS[1]!;
  const floor = (islandHeight(v.px, v.pz) ?? 41) + .35;
  const puffs = lite ? 9 : 18, embers = lite ? 0 : 26;
  const smoke = useRef<(THREE.Mesh | null)[]>([]), spark = useRef<(THREE.Mesh | null)[]>([]), lava = useRef<THREE.Mesh>(null), glow = useRef<THREE.PointLight>(null);
  const seeds = useMemo(() => Array.from({ length: Math.max(puffs, embers) }, (_, i) => ({ a: (i * 2.399) % (Math.PI * 2), p: (i * .6180339) % 1 })), [puffs, embers]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    smoke.current.forEach((m, i) => {
      if (!m) return; const s = seeds[i]!, k = (t * .045 + s.p) % 1, h = k * 120;
      m.position.set(v.px + Math.sin(s.a) * 3 * k + k * k * 26, v.peak + 2 + h, v.pz + Math.cos(s.a) * 3 * k + k * 9);
      const sc = 5 + k * 22; m.scale.setScalar(sc);
      (m.material as THREE.MeshBasicMaterial).opacity = Math.sin(Math.min(1, k * 1.15) * Math.PI) * .42;
    });
    spark.current.forEach((m, i) => {
      if (!m) return; const s = seeds[i]!, k = (t * .12 + s.p) % 1;
      m.position.set(v.px + Math.cos(s.a) * (2 + k * 6), floor + k * 38, v.pz + Math.sin(s.a) * (2 + k * 6));
      m.scale.setScalar(.45 * (1 - k)); m.visible = true;
    });
    const pulse = .85 + Math.sin(t * 2.1) * .1 + Math.sin(t * 5.3) * .05;
    if (lava.current) (lava.current.material as THREE.MeshBasicMaterial).color.setRGB(1, .32 * pulse + .1, .04);
    if (glow.current) glow.current.intensity = (60 + night * 260) * pulse;
  });
  return <group>
    <mesh ref={lava} position={[v.px, floor, v.pz]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[LAVA_R, 28]} /><meshBasicMaterial color="#ff5a0a" toneMapped={false} /></mesh>
    <pointLight ref={glow} position={[v.px, floor + 5, v.pz]} color="#ff6a1f" intensity={90} distance={lite ? 70 : 150} decay={1.6} />
    {Array.from({ length: puffs }).map((_, i) => <mesh key={"s" + i} ref={el => { smoke.current[i] = el; }}><icosahedronGeometry args={[1, 1]} /><meshBasicMaterial color={i % 3 ? "#5d5754" : "#7a716c"} transparent opacity={.3} depthWrite={false} fog /></mesh>)}
    {Array.from({ length: embers }).map((_, i) => <mesh key={"e" + i} ref={el => { spark.current[i] = el; }}><sphereGeometry args={[1, 5, 4]} /><meshBasicMaterial color="#ffb347" toneMapped={false} /></mesh>)}
  </group>;
}
