import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getMichaelLandmark } from "@/components/world/michaelCityLayout";
import { CIVIC_SIGNS, CIVIC_LAMPS, civicPlan, type CivicSign } from "@/components/world/civicComplexGeo";
import { playerPos } from "@/components/world/playerPos";

function signTexture(s: CivicSign) {
  const W = 1024, H = Math.max(96, Math.round(W * s.h / s.w)), c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = s.bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = s.neon ? s.fg : "#d9b04c"; g.lineWidth = Math.max(4, H * .045); g.strokeRect(g.lineWidth, g.lineWidth, W - g.lineWidth * 2, H - g.lineWidth * 2);
  g.fillStyle = s.fg; g.textAlign = "center"; g.textBaseline = "middle";
  const x0 = s.crest ? W * .56 : W / 2, maxW = s.crest ? W * .62 : W * .84;
  if (s.crest) {   // Nigerian crest: gold disc, green-white-green shield, black bar
    const r = H * .34, cx = W * .16, cy = H * .5;
    g.fillStyle = "#d9b04c"; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#0a7a3e"; g.fillRect(cx - r * .55, cy - r * .55, r * .36, r * 1.1); g.fillRect(cx + r * .19, cy - r * .55, r * .36, r * 1.1);
    g.fillStyle = "#f4f2ea"; g.fillRect(cx - r * .19, cy - r * .55, r * .38, r * 1.1);
    g.fillStyle = "#15161a"; g.fillRect(cx - r * .55, cy - r * .12, r * 1.1, r * .24);
    g.fillStyle = s.fg;
  }
  let big = s.sub ? H * .44 : H * .58;
  g.font = `800 ${big}px system-ui, Arial, sans-serif`;
  while (g.measureText(s.text).width > maxW && big > 16) { big *= .92; g.font = `800 ${big}px system-ui, Arial, sans-serif`; }
  if (s.neon) { g.shadowColor = s.fg; g.shadowBlur = H * .18; }
  g.fillText(s.text, x0, s.sub ? H * .36 : H * .52);
  g.shadowBlur = 0;
  if (s.sub) { g.font = `700 ${H * .2}px system-ui, Arial, sans-serif`; g.fillText(s.sub, x0, H * .74); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t;
}


/** Bar-gate leaf texture (cream plinth, black bars, gold rails); transparent between the bars. */
function leafTexture(lw: number) {
  const PX = 64, W = Math.max(64, Math.round(lw * PX)), H = Math.round(3.0 * PX), c = document.createElement("canvas");
  c.width = W; c.height = H; const g = c.getContext("2d")!;
  g.clearRect(0, 0, W, H);
  g.fillStyle = "#e9dfc6"; g.fillRect(0, H - .55 * PX, W, .55 * PX);
  g.fillStyle = "#15161a"; for (let x = .12 * PX; x < W - 2; x += .28 * PX) g.fillRect(x, .12 * PX, .06 * PX, H - .66 * PX);
  g.fillStyle = "#d9b04c"; g.fillRect(0, 0, W, .14 * PX); g.fillRect(0, H * .45, W, .08 * PX); g.fillRect(0, H - .6 * PX, W, .08 * PX);
  for (let x = .15 * PX; x < W - 2; x += .28 * PX * 2) g.fillRect(x - .02 * PX, 0, .1 * PX, .22 * PX);
  g.fillStyle = "#15161a"; g.fillRect(0, 0, .08 * PX, H); g.fillRect(W - .08 * PX, 0, .08 * PX, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** Automatic sliding gates of the City Hall wall: the two leaves part when the player walks up (or drives up fast) and close behind. Collision gaps are always open, so a leaf never blocks anyone. */
function CivicGates() {
  const l = getMichaelLandmark("michael-city-hall");
  const plan = useMemo(() => l ? civicPlan(l.slotW, l.slotD, l.bd, l.bz - l.cz) : null, [l]);
  const gates = useMemo(() => plan?.gates ?? [], [plan]);
  const lampMats = useMemo(() => gates.map(() => new THREE.MeshBasicMaterial({ color: "#ff4a3a", toneMapped: false })), [gates]);
  useEffect(() => () => lampMats.forEach(m => m.dispose()), [lampMats]);
  const texs = useMemo(() => { const m = new Map<number, THREE.CanvasTexture>(); for (const g of gates) { const k = g.w / 2 + .05; if (!m.has(k)) m.set(k, leafTexture(k)); } return m; }, [gates]);
  useEffect(() => () => texs.forEach(t => t.dispose()), [texs]);
  const left = useRef<(THREE.Group | null)[]>([]), right = useRef<(THREE.Group | null)[]>([]);
  const st = useRef(gates.map(() => ({ o: 0, want: false })));
  const last = useRef({ x: playerPos.x, z: playerPos.z, v: 0 });
  useFrame((_, dt0) => {
    if (!l) return; const dt = Math.min(dt0, .1);
    const L = last.current, inst = Math.hypot(playerPos.x - L.x, playerPos.z - L.z) / Math.max(dt, .001);
    L.v += (Math.min(inst, 40) - L.v) * Math.min(1, dt * 6); L.x = playerPos.x; L.z = playerPos.z;
    const here = playerPos.city === "michael_city";
    gates.forEach((g, i) => {
      const s = st.current[i]!, d = Math.hypot(playerPos.x - (l.cx + g.x), playerPos.z - (l.cz + g.z));
      const r = playerPos.inCar ? 13 + L.v * 1.5 : (g.ped ? 6 : 8) + L.v * .6;
      s.want = here && (s.want ? d < r + 5 : d < r);
      s.o = Math.max(0, Math.min(1, s.o + (s.want ? 1 : -1) * dt * 1.2));
      const shift = g.w / 4 + s.o * (g.w / 2 + .1);
      if (left.current[i]) left.current[i]!.position.x = -shift;
      if (right.current[i]) right.current[i]!.position.x = shift;
      lampMats[i]?.color.set(s.o > .5 ? "#35e07a" : "#ff4a3a");
    });
  });
  if (!l) return null;
  return <group position={[l.cx, 0, l.cz]}>
    {gates.map((g, i) => { const lw = g.w / 2 + .05, tex = texs.get(lw)!;
      return <group key={i} position={[g.x, 0, g.z - .3]}>
        <group ref={el => { left.current[i] = el; }} position={[-g.w / 4, 0, 0]}><mesh position={[0, 1.5, 0]}><planeGeometry args={[lw, 3]} /><meshStandardMaterial map={tex} alphaTest={.5} side={THREE.DoubleSide} roughness={.7} /></mesh></group>
        <group ref={el => { right.current[i] = el; }} position={[g.w / 4, 0, 0]}><mesh position={[0, 1.5, 0]}><planeGeometry args={[lw, 3]} /><meshStandardMaterial map={tex} alphaTest={.5} side={THREE.DoubleSide} roughness={.7} /></mesh></group>
        {[-1, 1].map(sx => <mesh key={sx} position={[sx * g.w / 2, g.w >= 6 ? 4.4 : 3.5, .8]} material={lampMats[i]!}><boxGeometry args={[.22, .22, .1]} /></mesh>)}
      </group>; })}
  </group>;
}

/** Lettered signs and warm lamp glow of the Civic Centre (City Hall) and Premium Lounge Bar compounds. */
export function CivicComplexExtras({ night }: { night: number; lite?: boolean }) {
  const slugs = ["michael-city-hall"] as const;
  const signs = useMemo(() => CIVIC_SIGNS.map(s => ({ s, tex: signTexture(s) })), []);
  useEffect(() => () => signs.forEach(x => x.tex.dispose()), [signs]);
  const lampMat = useRef<THREE.MeshStandardMaterial>(null), lampsRef = useRef<THREE.InstancedMesh>(null);
  const lamps = useMemo(() => CIVIC_LAMPS.map(([slug, x, z]) => ({ slug, x, z })), []);
  useEffect(() => {
    const d = new THREE.Object3D();
    lamps.forEach((q, i) => { const l = getMichaelLandmark(q.slug); if (!l) return; d.position.set(l.cx + q.x, 5.0, l.cz + q.z); d.updateMatrix(); lampsRef.current?.setMatrixAt(i, d.matrix); });
    if (lampsRef.current) lampsRef.current.instanceMatrix.needsUpdate = true;
  }, [lamps]);
  useFrame(() => { if (lampMat.current) lampMat.current.emissiveIntensity = night * 3.2; });
  return <>
    <CivicGates />
    {slugs.map(slug => { const l = getMichaelLandmark(slug); if (!l) return null;
      return <group key={slug} position={[l.cx, 0, l.cz]} rotation={[0, l.yaw, 0]}>
        {signs.filter(x => x.s.slug === slug).map(({ s, tex }, i) => <mesh key={i} position={[s.x, s.y, s.z]} rotation={[0, s.ry, 0]}><planeGeometry args={[s.w, s.h]} /><meshBasicMaterial map={tex} toneMapped={false} side={THREE.DoubleSide} /></mesh>)}
      </group>; })}
    <instancedMesh ref={lampsRef} args={[undefined, undefined, Math.max(1, lamps.length)]} frustumCulled={false}><sphereGeometry args={[.3, 8, 6]} /><meshStandardMaterial ref={lampMat} color="#f4ead2" emissive="#ffd9a0" emissiveIntensity={0} toneMapped={false} /></instancedMesh>
  </>;
}
