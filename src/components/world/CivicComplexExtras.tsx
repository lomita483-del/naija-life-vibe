import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getMichaelLandmark } from "@/components/world/michaelCityLayout";
import { CIVIC_SIGNS, CIVIC_LAMPS, type CivicSign } from "@/components/world/civicComplexGeo";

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

/** Lettered signs and warm lamp glow of the Civic Centre (City Hall) and Premium Lounge Bar compounds. */
export function CivicComplexExtras({ night }: { night: number; lite?: boolean }) {
  const slugs = ["michael-city-hall", "michael-lounge-bar"] as const;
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
    {slugs.map(slug => { const l = getMichaelLandmark(slug); if (!l) return null;
      return <group key={slug} position={[l.cx, 0, l.cz]} rotation={[0, l.yaw, 0]}>
        {signs.filter(x => x.s.slug === slug).map(({ s, tex }, i) => <mesh key={i} position={[s.x, s.y, s.z]} rotation={[0, s.ry, 0]}><planeGeometry args={[s.w, s.h]} /><meshBasicMaterial map={tex} toneMapped={false} side={THREE.DoubleSide} /></mesh>)}
      </group>; })}
    <instancedMesh ref={lampsRef} args={[undefined, undefined, Math.max(1, lamps.length)]} frustumCulled={false}><sphereGeometry args={[.3, 8, 6]} /><meshStandardMaterial ref={lampMat} color="#f4ead2" emissive="#ffd9a0" emissiveIntensity={0} toneMapped={false} /></instancedMesh>
  </>;
}
