import * as THREE from "three";
import { Html } from "@react-three/drei";
import { useMemo, type ReactNode } from "react";

/**
 * Realistic finishing for the box-built public interiors: textured floors, panelled walls with skirting and crown
 * moulding, windows, ceiling grid and light panels, plants, clocks, flags and category-specific décor.
 * Everything here is wall-mounted or tucked into corners so it never changes where players can walk.
 */
export type FloorKind = "tile" | "wood" | "carpet" | "marble" | "concrete" | "rubber";
export type Skin = {
  floor: FloorKind; floorA: string; floorB: string;
  wall: string; wainscot: string; trim: string; accent: string;
  windows: boolean; theme: "hospital" | "justice" | "civic" | "campus" | "retail" | "night" | "gym" | "transit" | "auction" | "garage" | "plain";
};

const S = (floor: FloorKind, floorA: string, floorB: string, wall: string, wainscot: string, trim: string, accent: string, theme: Skin["theme"], windows = true): Skin =>
  ({ floor, floorA, floorB, wall, wainscot, trim, accent, theme, windows });

export function skinFor(model: string | undefined): Skin {
  switch (model) {
    case "hospital": return S("tile", "#e8eeee", "#d3dede", "#f1f5f4", "#cfe6dc", "#ffffff", "#2fa05a", "hospital");
    case "pharmacy": return S("tile", "#eef1ee", "#dde5e0", "#f4f7f4", "#d2e9dc", "#ffffff", "#2fa05a", "hospital");
    case "court": return S("wood", "#7b5636", "#6a4a2e", "#e4dccb", "#5a3b24", "#3e281a", "#c9a64b", "justice");
    case "police_station": case "police_outpost": case "efcc": return S("tile", "#aeb4b5", "#9aa1a3", "#dfe4e6", "#2e4561", "#1d2d44", "#d9b44a", "justice");
    case "government": case "city_hall": return S("marble", "#e6e1d6", "#cfc7b6", "#ece5d2", "#8a6e46", "#5a4630", "#c9a64b", "civic");
    case "license": case "employment": case "job_board": case "office": return S("carpet", "#4d6479", "#455a6e", "#e3e8ea", "#6d8497", "#f2f4f4", "#3b82c4", "civic");
    case "campus": return S("tile", "#d8d2c4", "#c6bfae", "#efe8d8", "#7b2d3a", "#4e1b26", "#e0b94f", "campus");
    case "cinema": return S("carpet", "#4a1d2b", "#3d1722", "#2a1c24", "#3b1522", "#1c0f15", "#e04a6a", "night", false);
    case "casino": return S("carpet", "#5a1424", "#4a1020", "#1f1519", "#3a0f1a", "#c9a64b", "#c9a64b", "night", false);
    case "lounge": case "bar": case "club": case "nightlife": return S("wood", "#3a2a22", "#30221b", "#231a22", "#2d1d2b", "#150e14", "#b05cff", "night", false);
    case "market": case "food_stalls": case "black_market": case "retail": case "boutique": case "grocery": case "convenience":
      return S("tile", "#d9d5cb", "#c9c4b8", "#f0ece0", "#c9a07a", "#ffffff", "#e08a3b", "retail");
    case "dealership": case "gas": return S("concrete", "#9a9d9e", "#8d9091", "#e6e8e8", "#3b4046", "#22262a", "#d94a3b", "garage");
    case "airport": case "transit": case "train": case "seaport": return S("tile", "#d3d6d4", "#c0c4c2", "#eef0ee", "#3f6b86", "#2a4a5e", "#3f9ad0", "transit");
    case "gym": return S("rubber", "#2b2f33", "#25282c", "#d8dde0", "#2f3a44", "#14181c", "#e8502f", "gym");
    case "apartments": return S("wood", "#a98660", "#9a7853", "#efe6d6", "#d9cdb6", "#fffaf0", "#c9a64b", "plain");
    case "auction": return S("marble", "#e8e2d3", "#d2c9b4", "#efe7d4", "#6b4a2a", "#3e2a16", "#d4af37", "auction");
    default: return S("tile", "#cfcfc2", "#bfbfb0", "#d9ddd6", "#a7ada6", "#f0f0e8", "#c9a64b", "plain");
  }
}

const cache = new Map<string, THREE.CanvasTexture>();
function floorTexture(kind: FloorKind, a: string, b: string, w: number, d: number): THREE.CanvasTexture {
  const key = [kind, a, b, w, d].join("|");
  const hit = cache.get(key);
  if (hit) return hit;
  const N = 256, cv = document.createElement("canvas"); cv.width = cv.height = N;
  const g = cv.getContext("2d")!;
  g.fillStyle = a; g.fillRect(0, 0, N, N);
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  if (kind === "tile" || kind === "marble") {
    const n = 4, c = N / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? b : a; g.fillRect(i * c, j * c, c, c); }
    if (kind === "marble") { g.strokeStyle = "rgba(90,80,70,.18)"; g.lineWidth = 1; for (let k = 0; k < 40; k++) { g.beginPath(); const x = rnd() * N, y = rnd() * N; g.moveTo(x, y); g.bezierCurveTo(x + 30, y + 10, x + 10, y + 40, x + 50 * (rnd() - .5), y + 60); g.stroke(); } }
    g.strokeStyle = "rgba(0,0,0,.28)"; g.lineWidth = 2;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * c, 0); g.lineTo(i * c, N); g.stroke(); g.beginPath(); g.moveTo(0, i * c); g.lineTo(N, i * c); g.stroke(); }
  } else if (kind === "wood") {
    const pw = N / 8;
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? a : b; g.fillRect(i * pw, 0, pw, N);
      g.strokeStyle = "rgba(0,0,0,.22)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(i * pw, 0); g.lineTo(i * pw, N); g.stroke();
      g.strokeStyle = "rgba(0,0,0,.08)"; for (let k = 0; k < 9; k++) { const x = i * pw + rnd() * pw; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (rnd() - .5) * 4, N); g.stroke(); }
      const cut = rnd() * N; g.strokeStyle = "rgba(0,0,0,.2)"; g.beginPath(); g.moveTo(i * pw, cut); g.lineTo((i + 1) * pw, cut); g.stroke();
    }
  } else {
    for (let k = 0; k < 2600; k++) { g.fillStyle = rnd() > .5 ? b : "rgba(255,255,255,.05)"; g.fillRect(rnd() * N, rnd() * N, 2, 2); }
    if (kind === "rubber") { g.strokeStyle = "rgba(255,255,255,.08)"; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * N / 4, 0); g.lineTo(i * N / 4, N); g.stroke(); g.beginPath(); g.moveTo(0, i * N / 4); g.lineTo(N, i * N / 4); g.stroke(); } }
    if (kind === "concrete") { g.strokeStyle = "rgba(0,0,0,.14)"; g.lineWidth = 2; g.strokeRect(1, 1, N - 2, N - 2); }
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 3.2, d / 3.2); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, t);
  return t;
}

export function TexturedFloor({ skin, w, d, y = 0, x = 0, z = 0, onClick }: { skin: Skin; w: number; d: number; y?: number; x?: number; z?: number; onClick?: (e: any) => void }) {
  const t = useMemo(() => floorTexture(skin.floor, skin.floorA, skin.floorB, w, d), [skin.floor, skin.floorA, skin.floorB, w, d]);
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, y, z]} receiveShadow {...(onClick ? { onClick } : {})}>
    <planeGeometry args={[w, d]} /><meshStandardMaterial map={t} roughness={skin.floor === "marble" || skin.floor === "tile" ? .35 : .85} metalness={skin.floor === "marble" ? .08 : 0} />
  </mesh>;
}

const B = ({ p, s, c, glow, i = .9, o }: { p: [number, number, number]; s: [number, number, number]; c: string; glow?: boolean; i?: number; o?: number }) =>
  <mesh position={p}><boxGeometry args={s} /><meshStandardMaterial color={c} roughness={.6} {...(glow ? { emissive: c, emissiveIntensity: i } : {})} {...(o !== undefined ? { transparent: true, opacity: o } : {})} /></mesh>;

function Plant({ x, z }: { x: number; z: number }) {
  return <group position={[x, 0, z]}>
    <mesh position={[0, .35, 0]}><cylinderGeometry args={[.32, .26, .7, 12]} /><meshStandardMaterial color="#7a5a45" roughness={.8} /></mesh>
    {[[0, 1.1, 0, .5], [.2, 1.5, .1, .38], [-.2, 1.35, -.1, .38]].map(([a, b, c, r], i) => <mesh key={i} position={[a!, b!, c!]}><icosahedronGeometry args={[r!, 0]} /><meshStandardMaterial color={i === 1 ? "#2f7d45" : "#276b3a"} roughness={.8} flatShading /></mesh>)}
  </group>;
}
function Clock({ x, y, z }: { x: number; y: number; z: number }) {
  return <group position={[x, y, z]}>
    <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[.5, .5, .08, 24]} /><meshStandardMaterial color="#f4f1e8" /></mesh>
    <mesh position={[0, 0, .05]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[.5, .05, 6, 24]} /><meshStandardMaterial color="#2b2b2b" /></mesh>
    <B p={[0, .15, .06]} s={[.05, .3, .02]} c="#222" /><B p={[.1, 0, .06]} s={[.22, .04, .02]} c="#222" />
  </group>;
}
function Flag({ x, y, z, ry = 0 }: { x: number; y: number; z: number; ry?: number }) {
  return <group position={[x, y, z]} rotation={[0, ry, 0]}>
    <B p={[0, 0, 0]} s={[.07, 3.2, .07]} c="#8a7a55" />
    <B p={[.55, .95, 0]} s={[.36, 1, .04]} c="#1e8a4c" /><B p={[.91, .95, 0]} s={[.36, 1, .04]} c="#f4f4f0" /><B p={[1.27, .95, 0]} s={[.36, 1, .04]} c="#1e8a4c" />
  </group>;
}
const Frame = ({ x, y, z, ry = 0, w = 1.1, h = 1.4, pic = "#c9bda4" }: { x: number; y: number; z: number; ry?: number; w?: number; h?: number; pic?: string }) =>
  <group position={[x, y, z]} rotation={[0, ry, 0]}><B p={[0, 0, 0]} s={[w + .2, h + .2, .08]} c="#3a2a1a" /><B p={[0, 0, .05]} s={[w, h, .02]} c={pic} /></group>;
const Exit = ({ x, z, ry }: { x: number; z: number; ry: number }) =>
  <group position={[x, 4.1, z]} rotation={[0, ry, 0]}><B p={[0, 0, 0]} s={[.9, .3, .1]} c="#1fcf6a" glow i={1.2} /></group>;

/** Theme-specific wall dressing, all on the walls. back = z -9, sides = x ±12.5. */
function ThemeDecor({ skin, title }: { skin: Skin; title: string }) {
  switch (skin.theme) {
    case "hospital": return <>
      <B p={[0, 1.7, -8.93]} s={[25, .22, .06]} c={skin.accent} /><B p={[-12.43, 1.7, 0]} s={[.06, .22, 18]} c={skin.accent} /><B p={[12.43, 1.7, 0]} s={[.06, .22, 18]} c={skin.accent} />
      <group position={[-10, 4.4, -8.9]}><B p={[0, 0, 0]} s={[1.5, 1.5, .08]} c="#fafafa" /><B p={[0, 0, .05]} s={[1.1, .34, .04]} c="#d63a3a" /><B p={[0, 0, .05]} s={[.34, 1.1, .04]} c="#d63a3a" /></group>
      {[-8, -3.5, 3.5, 8].map(x => <B key={x} p={[x, 2.4, -8.88]} s={[1.6, .9, .05]} c="#cfe3dc" />)}
    </>;
    case "justice": return <>
      <Flag x={-11.6} y={1.7} z={-8.5} /><Flag x={11.6} y={1.7} z={-8.5} ry={Math.PI} />
      <group position={[-5.2, 4.3, -8.88]} rotation={[Math.PI / 2, 0, 0]}><mesh><cylinderGeometry args={[.7, .7, .08, 28]} /><meshStandardMaterial color={skin.accent} metalness={.6} roughness={.35} /></mesh></group>
      {[-8, 8].map(x => <Frame key={x} x={x} y={3.3} z={-8.85} pic="#b9b2a0" />)}
    </>;
    case "civic": return <>
      <Flag x={-11.6} y={1.7} z={-8.5} /><Flag x={11.6} y={1.7} z={-8.5} ry={Math.PI} />
      {[-8.6, -5, 5, 8.6].map(x => <Frame key={x} x={x} y={3.6} z={-8.85} pic="#cdbf9f" />)}
      <B p={[-12.4, 3.2, 3]} s={[.06, 1.3, 2.4]} c="#6d4c2f" /><B p={[-12.36, 3.2, 3]} s={[.04, 1.1, 2.2]} c="#e8e2c9" />
    </>;
    case "campus": return <>
      {[-7, 0, 7].map(x => <group key={x} position={[x, 3.6, -8.88]}><B p={[0, 0, 0]} s={[1.3, 2.4, .05]} c={skin.wainscot} /><B p={[0, .9, .03]} s={[1.1, .4, .02]} c={skin.accent} /></group>)}
      <B p={[12.4, 3, -3]} s={[.06, 1.5, 3]} c="#7a5a3a" /><B p={[12.36, 3, -3]} s={[.04, 1.3, 2.8]} c="#e8e4d2" />
    </>;
    case "retail": return <>
      <B p={[0, 4.6, -8.88]} s={[7, .8, .08]} c={skin.accent} glow i={.35} />
      {[-9, 9].map(x => <B key={x} p={[x, 3.2, -8.9]} s={[2.4, 1.8, .06]} c="#f3ead4" />)}
    </>;
    case "night": return <>
      <B p={[0, 5.4, -8.9]} s={[25, .12, .08]} c={skin.accent} glow i={1.4} /><B p={[-12.4, 5.4, 0]} s={[.08, .12, 18]} c={skin.accent} glow i={1.4} /><B p={[12.4, 5.4, 0]} s={[.08, .12, 18]} c={skin.accent} glow i={1.4} />
      {[-9, -4.5, 0, 4.5, 9].map((x, i) => <B key={x} p={[x, 3, -8.88]} s={[1.6, 2.2, .06]} c={i % 2 ? "#2b1a2e" : "#1b1f33"} />)}
    </>;
    case "gym": return <>
      <B p={[0, 2.6, -8.9]} s={[16, 2.6, .05]} c="#9fc6d3" o={.4} />
      <B p={[0, 5.2, -8.88]} s={[8, .6, .06]} c={skin.accent} glow i={.7} />
    </>;
    case "transit": return <>
      <B p={[0, 4.9, -8.88]} s={[10, .7, .06]} c={skin.accent} glow i={.5} />
    </>;
    case "auction": return <>
      <B p={[0, 4.9, -8.88]} s={[8, 1, .08]} c={skin.accent} glow i={.35} />
      {[-9, 9].map(x => <Frame key={x} x={x} y={3.5} z={-8.85} pic="#d9c58f" />)}
    </>;
    case "garage": return <>
      <B p={[0, 3.4, -8.9]} s={[24, .35, .06]} c="#d94a3b" /><B p={[0, 4.2, -8.9]} s={[24, .35, .06]} c="#f2f2ef" />
    </>;
    default: return null;
  }
}

/** Dress a 25 × 18 box room. `overview` is the cut-away camera view (low walls, no ceiling). */
export function RoomDressing({ skin, title, overview = false }: { skin: Skin; title: string; overview?: boolean }): ReactNode {
  return <group>
    {/* skirting boards and wainscot panelling */}
    <B p={[0, .14, -8.93]} s={[25, .28, .08]} c={skin.trim} /><B p={[-12.46, .14, 0]} s={[.08, .28, 18.4]} c={skin.trim} /><B p={[12.46, .14, 0]} s={[.08, .28, 18.4]} c={skin.trim} />
    <B p={[0, .65, -8.94]} s={[25, 1.3, .1]} c={skin.wainscot} /><B p={[-12.45, .65, 0]} s={[.1, 1.3, 18.4]} c={skin.wainscot} /><B p={[12.45, .65, 0]} s={[.1, 1.3, 18.4]} c={skin.wainscot} />
    <B p={[0, 1.34, -8.92]} s={[25, .09, .14]} c={skin.trim} /><B p={[-12.44, 1.34, 0]} s={[.14, .09, 18.4]} c={skin.trim} /><B p={[12.44, 1.34, 0]} s={[.14, .09, 18.4]} c={skin.trim} />
    {/* wall colour above the panelling */}
    {!overview && <>
      <B p={[0, 3.7, -8.96]} s={[25, 4.6, .06]} c={skin.wall} /><B p={[-12.47, 3.7, 0]} s={[.06, 4.6, 18.4]} c={skin.wall} /><B p={[12.47, 3.7, 0]} s={[.06, 4.6, 18.4]} c={skin.wall} />
      <B p={[0, 5.88, -8.9]} s={[25, .16, .2]} c={skin.trim} /><B p={[-12.4, 5.88, 0]} s={[.2, .16, 18.4]} c={skin.trim} /><B p={[12.4, 5.88, 0]} s={[.2, .16, 18.4]} c={skin.trim} />
    </>}
    {!overview && <>
      {/* windows on the side walls */}
      {skin.windows && [-5.5, 0, 5.5].map(z => [-1, 1].map(sx => <group key={z + "_" + sx} position={[sx * 12.4, 3.5, z]}>
        <B p={[0, 0, 0]} s={[.1, 2.3, 2.5]} c={skin.trim} />
        <B p={[-sx * .02, 0, 0]} s={[.06, 2, 2.2]} c="#cfe9ff" glow i={.55} />
        <B p={[-sx * .03, 0, 0]} s={[.04, 2, .08]} c={skin.trim} /><B p={[-sx * .03, 0, 0]} s={[.04, .08, 2.2]} c={skin.trim} />
      </group>))}
      {/* ceiling grid and light panels */}
      {[-9, -3, 3, 9].map(x => <B key={"cx" + x} p={[x, 5.8, 0]} s={[.12, .1, 18]} c={skin.trim} />)}
      {[-6, 0, 6].map(z => <B key={"cz" + z} p={[0, 5.8, z]} s={[25, .1, .12]} c={skin.trim} />)}
      {[-9, -3, 3, 9].flatMap(x => [-6, 0, 6].map(z => <B key={x + "_" + z} p={[x, 5.78, z]} s={[2.4, .06, 1.1]} c="#fff6d8" glow i={skin.theme === "night" ? .25 : 1} />))}
      <pointLight position={[-6, 4.6, 0]} intensity={skin.theme === "night" ? 8 : 18} distance={16} color="#fff1d0" />
      <pointLight position={[6, 4.6, 0]} intensity={skin.theme === "night" ? 8 : 18} distance={16} color="#fff1d0" />
      <Clock x={-9.6} y={4.7} z={-8.82} />
      <Exit x={12.35} z={6.8} ry={-Math.PI / 2} /><Exit x={-12.35} z={6.8} ry={Math.PI / 2} />
      {title && <Html position={[0, 5.15, -8.8]} center distanceFactor={15} zIndexRange={[4, 0]} style={{ pointerEvents: "none" }}>
        <div style={{ whiteSpace: "nowrap", background: "rgba(14,20,18,.82)", color: "#f4e9bd", border: `2px solid ${skin.accent}`, font: "800 15px system-ui", padding: "4px 16px", borderRadius: 6, letterSpacing: ".12em", textTransform: "uppercase" }}>{title}</div>
      </Html>}
    </>}
    <ThemeDecor skin={skin} title={title} />
    {/* plants in the corners and a door mat */}
    <Plant x={-11.8} z={-8.2} /><Plant x={11.8} z={-8.2} />{!overview && <><Plant x={-11.8} z={8.2} /><Plant x={11.8} z={8.2} /></>}
    <mesh position={[0, .02, 8.2]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3.4, 1.4]} /><meshStandardMaterial color="#3a3a3a" roughness={1} /></mesh>
  </group>;
}

/** Walls, acoustic panels, neon strips and a ceiling for the open-plan nightclub floor (19 × 15). */
export function ClubDressing({ overview = false }: { overview?: boolean }) {
  const panels = [-6, -3, 0, 3, 6];
  return <group>
    <B p={[0, overview ? .75 : 2.5, -7.7]} s={[19.4, overview ? 1.5 : 5, .3]} c="#171420" /><B p={[-9.6, overview ? .75 : 2.5, 0]} s={[.3, overview ? 1.5 : 5, 15.4]} c="#171420" /><B p={[9.6, overview ? .75 : 2.5, 0]} s={[.3, overview ? 1.5 : 5, 15.4]} c="#171420" />
    {!overview && <>
    {[-1, 1].map(sx => panels.map(z => <group key={sx + "_" + z} position={[sx * 9.4, 2.2, z]}><B p={[0, 0, 0]} s={[.12, 2.2, 2]} c="#241d33" /><B p={[0, 0, 0]} s={[.14, 1.6, 1.5]} c="#2f2545" /></group>))}
    {[-6, -3, 0, 3, 6].map(x => <group key={x} position={[x, 2.3, -7.5]}><B p={[0, 0, 0]} s={[2, 2.4, .12]} c="#241d33" /><B p={[0, 0, .02]} s={[1.5, 1.8, .14]} c="#2f2545" /></group>)}
    <B p={[0, 1.2, -7.52]} s={[19, .12, .1]} c="#b05cff" glow i={1.6} /><B p={[0, 4.6, -7.52]} s={[19, .12, .1]} c="#3ee0b2" glow i={1.6} />
    <B p={[-9.4, 1.2, 0]} s={[.1, .12, 15]} c="#3ee0b2" glow i={1.4} /><B p={[9.4, 1.2, 0]} s={[.1, .12, 15]} c="#b05cff" glow i={1.4} />
    <B p={[0, 3.6, -7.45]} s={[8, 2.2, .1]} c="#0c1220" /><B p={[0, 3.6, -7.38]} s={[7.6, 1.9, .05]} c="#6a3cd0" glow i={.9} />
    </>}
    {!overview && <>
    {/* truss with stage lights */}
    <B p={[0, 5.4, -1]} s={[18, .16, .16]} c="#2a2d33" /><B p={[0, 5.4, 4]} s={[18, .16, .16]} c="#2a2d33" /><B p={[-8.8, 5.4, 1.5]} s={[.16, .16, 10]} c="#2a2d33" /><B p={[8.8, 5.4, 1.5]} s={[.16, .16, 10]} c="#2a2d33" />
    {[-7, -3.5, 0, 3.5, 7].map((x, i) => <group key={x} position={[x, 5.2, -1]}><B p={[0, 0, 0]} s={[.4, .4, .4]} c={["#ff3df2", "#3dffb0", "#ffd23d", "#3dd7ff", "#b78aff"][i]!} glow i={1} /></group>)}
    </>}
    {/* back-bar bottle shelves behind the refreshments counter */}
    <B p={[0, 1.8, 7.3]} s={[7, .1, .4]} c="#4a3626" /><B p={[0, 2.6, 7.3]} s={[7, .1, .4]} c="#4a3626" />
    {[-3, -2, -1, 0, 1, 2, 3].map(x => <group key={x}><B p={[x, 2.05, 7.3]} s={[.22, .5, .22]} c={["#3ee0b2", "#e0a23e", "#b05cff", "#d94a5a"][Math.abs(x) % 4]!} glow i={.5} /><B p={[x, 2.85, 7.3]} s={[.22, .5, .22]} c={["#d94a5a", "#3ee0b2", "#e0a23e", "#b05cff"][Math.abs(x) % 4]!} glow i={.5} /></group>)}
    {/* velvet rope posts at the entrance */}
    {[-1.6, 1.6].map(x => <group key={x} position={[x, 0, 7.4]}><mesh position={[0, .5, 0]}><cylinderGeometry args={[.05, .07, 1, 8]} /><meshStandardMaterial color="#c9a64b" metalness={.7} roughness={.3} /></mesh><mesh position={[0, 1.05, 0]}><sphereGeometry args={[.09, 8, 8]} /><meshStandardMaterial color="#c9a64b" metalness={.7} roughness={.3} /></mesh></group>)}
    {!overview && <mesh position={[0, 5.9, 0]}><boxGeometry args={[19.4, .2, 15.4]} /><meshStandardMaterial color="#0e0c14" side={THREE.BackSide} /></mesh>}
  </group>;
}
