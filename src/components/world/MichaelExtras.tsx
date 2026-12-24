import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { PlayerAvatar3D, avatarUrlFor } from "@/components/game/PlayerAvatar3D";
import { npcAvatarUrl } from "@/lib/characters";
import { playerPos } from "./playerPos";
import { VIL_COMPOUNDS } from "./village";
import { WB_SHIFTS } from "./villageClone";
import { GlbModel, GLB_BUILDINGS } from "./GlbModel";
import { ISLANDS, LAVA_R, islandHeight, islandD, islandWalkable, islandSlope, flatness } from "./islands";
import { MARKET_STALLS, MARKET_ANNEX_STALLS } from "./marketGeo";
import { michaelStarterHomes, michaelEstateHomes, MC_ROADS, michaelCanStand, michaelTerrain, michaelWorldPoint, getMichaelLandmark, landmarkAt, type MichaelLandmark } from "./michaelCityLayout";

// ---------------------------------------------------------------------------------------------------
// Electric (LED) billboards by the roadside
// ---------------------------------------------------------------------------------------------------
const ADS: { top: string; sub: string; a: string; b: string }[] = [
  { top: "TALK MORE", sub: "Oasis Telecom · 5G now live", a: "#ff3d71", b: "#7a1d4a" },
  { top: "SAVE SMART", sub: "Eko Bank · open an account on your phone", a: "#18c37d", b: "#0a4a35" },
  { top: "JOLLOF KING", sub: "Fresh · Hot · Every day", a: "#ffb020", b: "#7a4a05" },
  { top: "CITY EXPO 2026", sub: "Oasis City · Fri to Sun", a: "#3d8bff", b: "#0f2f6a" },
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
  return <group position={[x, .14, z]} rotation={[0, lm.yaw + facing, 0]}><PlayerAvatar3D url={npcAvatarUrl(name+i,p.gender,/officer|police|cop\b|inspector|sergeant|constable|guard|warden/i.test(name+lm.slug)?"cop":"citizen")} gender={p.gender} name={name} animation={anim} style={{ shirt: p.shirt }} scale={.72} /></group>;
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
  return <group ref={g}><PlayerAvatar3D url={npcAvatarUrl(name,p.gender)} gender={p.gender} name={name} animation="walk" speedRef={sp} style={{ shirt: p.shirt }} scale={.72} /></group>;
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
    const ALL = [...MARKET_STALLS, ...MARKET_ANNEX_STALLS], sellers = ALL.map(st => ({ lx: st.lx, lz: st.lz - .35 })), buyers = ALL.filter((_, i) => i % 2 === 0).map((st, i) => ({ lx: st.lx + (i % 2 ? .8 : -.8), lz: st.lz + 2.3 }));
    const aisles = [{ z: -15, x0: -26, x1: -8 }, { z: -9.8, x0: -26, x1: -8 }, { z: -4.6, x0: -26, x1: 26 }, { z: -15, x0: 8, x1: 18 }, { z: -9.8, x0: 8, x1: 18 }, { z: -22.6, x0: -8, x1: 8 }, { z: 6, x0: -4, x1: 8 }, { z: -9.2, x0: -58, x1: -30 }, { z: -15.8, x0: -58, x1: -30 }];
    return { sellers, buyers, aisles };
  }, [lm]);
  if (!lm || !plan || !near) return null;
  const nS = lite ? 6 : 14, nB = lite ? 4 : 9, nW = lite ? 4 : 12;
  return <>
    {plan.sellers.filter((_, i) => i % Math.ceil(plan.sellers.length / nS) === 0).slice(0, nS).map((s, i) => <Standing key={"s" + i} lm={lm} lx={s.lx} lz={s.lz} facing={0} i={i} name="Seller" />)}
    {plan.buyers.slice(0, nB).map((b, i) => <Standing key={"b" + i} lm={lm} lx={b.lx} lz={b.lz} facing={Math.PI} i={i + 5} name="Buyer" />)}
    {Array.from({ length: nW }, (_, i) => { const a = plan.aisles[i % plan.aisles.length]!; return <Walker key={"w" + i} lm={lm} z={a.z} x0={a.x0} x1={a.x1} phase={(i * .37) % 1} speed={.9 + (i % 3) * .25} i={i + 9} name={i % 3 ? "Shopper" : "Passer-by"} />; })}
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
export function Placed({ url, x, z, yaw, fit, label, fallback, paint }: { paint?: Record<string, string>; url: string; x: number; z: number; yaw: number; fit: { x?: number; y?: number; z?: number }; label: string; fallback: ReactNode }) {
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

/** The village family homes: the same imported house models as the city, mounted while the player is within ~300 m. */
export function VillageHouses({ lite }: { lite: boolean }) {
  // key = index in VIL_COMPOUNDS (+1000 for the Westbrook copy, which has the same houses at stretched positions)
  const homes = useMemo(() => [...VIL_COMPOUNDS.map((c, i) => ({ c, i, key: i, x: c.x, z: c.z })), ...VIL_COMPOUNDS.map((c, i) => { const [dx, dz] = WB_SHIFTS.compound(c); return { c, i, key: i + 1000, x: c.x + dx, z: c.z + dz }; })].filter(o => o.c.kind !== "mud"), []);
  const [on, setOn] = useState<number[]>([]);
  useEffect(() => {
    const tick = () => {
      const d = homes.map(o => ({ i: o.key, d: Math.hypot(playerPos.x - o.x, playerPos.z - o.z) })).filter(o => o.d < (lite ? 200 : 300)).sort((a, b) => a.d - b.d).slice(0, lite ? 8 : 16).map(o => o.i).sort((a, b) => a - b);
      setOn(p => (p.join() === d.join() ? p : d));
    };
    tick(); const id = window.setInterval(tick, 900); return () => window.clearInterval(id);
  }, [homes, lite]);
  return <group>{on.map(key => {
    const o = homes.find(h => h.key === key)!, i = o.i, c = o.c, url = c.kind === "storey" ? GLB_BUILDINGS.two : c.kind === "bungalow" ? GLB_BUILDINGS.houseA : GLB_BUILDINGS.houseB;
    const s = Math.sin(c.yaw), co = Math.cos(c.yaw), lz = -2, w = c.kind === "storey" ? 12 : c.kind === "family" ? 13 : 11;
    return <Placed key={key} url={url} x={o.x + lz * s} z={o.z + lz * co} yaw={c.yaw} fit={{ x: w }} label="village house" {...(c.kind === "storey" ? { paint: ESTATE_PAINT[(i * 5 + (i >> 1)) % ESTATE_PAINT.length]! } : {})} fallback={<PlaceholderHouse w={w} h={c.kind === "storey" ? 6.6 : 3.7} roof="#a5523a" wall="#e8d7b4" />} />;
  })}</group>;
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
      const sc = 7 + k * 32; m.scale.setScalar(sc);
      (m.material as THREE.MeshBasicMaterial).opacity = Math.sin(Math.min(1, k * 1.15) * Math.PI) * .62;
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
    {Array.from({ length: puffs }).map((_, i) => <mesh key={"s" + i} ref={el => { smoke.current[i] = el; }}><icosahedronGeometry args={[1, 1]} /><meshBasicMaterial color={i % 3 ? "#1d1917" : "#2e2825"} transparent opacity={.5} depthWrite={false} fog /></mesh>)}
    {Array.from({ length: embers }).map((_, i) => <mesh key={"e" + i} ref={el => { spark.current[i] = el; }}><sphereGeometry args={[1, 5, 4]} /><meshBasicMaterial color="#ffb347" toneMapped={false} /></mesh>)}
  </group>;
}


// ---------------------------------------------------------------------------------------------------
// Island weather: Ember Island is hot, ashy and choked with black smoke; Summit Island is white, foggy and snowing.
// The fog colour / distance blends in smoothly as the camera approaches each island.
// ---------------------------------------------------------------------------------------------------
const sstep = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function IslandWeather({ horizon, lite }: { horizon: string; lite: boolean }) {
  const { scene, camera } = useThree();
  const base = useMemo(() => new THREE.Color(horizon), [horizon]);
  const ashTint = useMemo(() => new THREE.Color("#2b1a15"), []), snowTint = useMemo(() => new THREE.Color("#dfe8ee"), []);
  const tmp = useMemo(() => new THREE.Color(), []);
  const N = lite ? 260 : 700, M = ISLANDS[0]!, V = ISLANDS[1]!;
  const snowGeo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3).map(() => Math.random() * 60 - 30), 3)); return g; }, [N]);
  const ashGeo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3).map(() => Math.random() * 60 - 30), 3)); return g; }, [N]);
  const snow = useRef<THREE.Points>(null), ash = useRef<THREE.Points>(null), clouds = useRef<THREE.Group>(null);
  const cloudSeeds = useMemo(() => Array.from({ length: lite ? 7 : 14 }, (_, i) => ({ a: i * 2.399, r: 10 + (i * 37) % 70, h: 26 + (i * 13) % 34, s: 14 + (i * 7) % 16 })), [lite]);
  const drift = (pts: THREE.Points | null, w: number, fall: number, dt: number, t: number) => {
    if (!pts) return; pts.visible = w > .03; if (!pts.visible) return;
    (pts.material as THREE.PointsMaterial).opacity = Math.min(1, w * 1.4);
    const a = pts.geometry.getAttribute("position") as THREE.BufferAttribute, c = camera.position;
    for (let i = 0; i < N; i++) {
      let x = a.getX(i), y = a.getY(i), z = a.getZ(i);
      y -= fall * dt; x += Math.sin(t * .6 + i) * dt * 1.2; z += Math.cos(t * .5 + i * 1.3) * dt * 1.2;
      if (y < c.y - 20 || y > c.y + 30) y = c.y + 28 - Math.random() * 3;
      if (Math.abs(x - c.x) > 32) x = c.x + (Math.random() - .5) * 60;
      if (Math.abs(z - c.z) > 32) z = c.z + (Math.random() - .5) * 60;
      a.setXYZ(i, x, y, z);
    }
    a.needsUpdate = true;
  };
  useFrame(({ clock }, dtRaw) => {
    const dt = Math.min(dtRaw, .05), t = clock.elapsedTime, c = camera.position;
    const wm = 1 - sstep(.95, 1.45, islandD(M, c.x, c.z)), wv = 1 - sstep(.95, 1.45, islandD(V, c.x, c.z));
    const fog = scene.fog as THREE.Fog | null;
    if (fog) {
      tmp.copy(base).lerp(snowTint, wm).lerp(ashTint, wv);
      fog.color.copy(tmp); if (scene.background instanceof THREE.Color) scene.background.copy(tmp);
      const w = Math.max(wm, wv); fog.near = 230 + (24 - 230) * w; fog.far = 640 + ((wv > wm ? 150 : 170) - 640) * w;
    }
    drift(snow.current, wm, 4.2, dt, t); drift(ash.current, wv, -1.2, dt, t);
    if (clouds.current) clouds.current.children.forEach((m, i) => { const s = cloudSeeds[i]!, isV = i % 2 === 1, I = isV ? V : M, a = s.a + t * (.012 + i * .0006); m.position.set(I.px + Math.cos(a) * s.r, (isV ? 40 : 0) + s.h + I.peak * .45, I.pz + Math.sin(a) * s.r); });
  });
  return <group>
    <points ref={snow} geometry={snowGeo} visible={false} frustumCulled={false}><pointsMaterial color="#ffffff" size={.34} transparent opacity={0} depthWrite={false} sizeAttenuation /></points>
    <points ref={ash} geometry={ashGeo} visible={false} frustumCulled={false}><pointsMaterial color="#ff8a3d" size={.22} transparent opacity={0} depthWrite={false} sizeAttenuation /></points>
    <group ref={clouds}>{cloudSeeds.map((s, i) => <mesh key={i} scale={[s.s * 1.6, s.s * .5, s.s]}><icosahedronGeometry args={[1, 1]} /><meshBasicMaterial color={i % 2 ? "#1b1716" : "#f4f8fb"} transparent opacity={i % 2 ? .6 : .55} depthWrite={false} fog /></mesh>)}</group>
  </group>;
}


// Camp tents scattered over both islands (procedural; the supplied tent.blend can't be read without Blender)
type Tent = { x: number; z: number; y: number; yaw: number; color: string; s: number; fire: boolean };
const TENTS: Tent[] = (() => {
  const out: Tent[] = [], cols = ["#d9622b", "#2f6fb5", "#e0b43a", "#3f8f5a", "#b5413a", "#6b4fa8"];
  ISLANDS.forEach((I, ii) => {
    let k = 0, tries = 0;
    while (k < 9 && tries < 600) {
      tries++;
      const a = tries * 2.399 + ii, r = 14 + ((tries * 7.3) % (I.R * 1.3));
      const x = I.px + Math.cos(a) * r, z = I.pz + Math.sin(a) * r;
      if (!islandWalkable(x, z) || islandSlope(x, z) > .5 || flatness(x, z) > .02) continue;
      if (out.some(t => Math.hypot(t.x - x, t.z - z) < 16)) continue;
      out.push({ x, z, y: islandHeight(x, z) ?? 0, yaw: a * 1.7, color: cols[(k + ii * 2) % cols.length]!, s: .9 + (k % 3) * .18, fire: k % 2 === 0 }); k++;
    }
  });
  return out;
})();
export function IslandTents({ lite }: { lite: boolean }) {
  const list = lite ? TENTS.filter((_, i) => i % 2 === 0) : TENTS;
  return <group>{list.map((t, i) => <group key={i} position={[t.x, t.y, t.z]} rotation={[0, t.yaw, 0]} scale={t.s}>
    <mesh position={[0, 1.15, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[2.3, 2.3, 4]} /><meshStandardMaterial color={t.color} roughness={.9} /></mesh>
    <mesh position={[0, .55, 1.62]} rotation={[.55, 0, 0]}><planeGeometry args={[.95, 1.15]} /><meshStandardMaterial color="#201a17" side={THREE.DoubleSide} /></mesh>
    {t.fire && <group position={[3, 0, 1.2]}><mesh position={[0, .12, 0]}><cylinderGeometry args={[.45, .55, .24, 8]} /><meshStandardMaterial color="#4a4541" /></mesh><mesh position={[0, .42, 0]}><coneGeometry args={[.28, .7, 6]} /><meshBasicMaterial color="#ff8a2a" toneMapped={false} /></mesh></group>}
  </group>)}</group>;
}
