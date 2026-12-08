import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getMichaelLandmark } from "@/components/world/michaelCityLayout";
import { COURT_SIGNS, COURT_LAMPS, COURT_UPLIGHTS } from "@/components/world/courtGeo";
import type { UniSign } from "@/components/world/universityGeo";

function signTexture(s: UniSign) {
  const W = 1024, H = Math.max(96, Math.round(W * s.h / s.w)), c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = s.bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = "#c9a64b"; g.lineWidth = Math.max(4, H * .04); g.strokeRect(g.lineWidth, g.lineWidth, W - g.lineWidth * 2, H - g.lineWidth * 2);
  g.fillStyle = s.fg; g.textAlign = "center"; g.textBaseline = "middle";
  let big = s.sub ? H * .42 : H * .56;
  g.font = `800 ${big}px system-ui, Arial, sans-serif`;
  while (g.measureText(s.text).width > W * .84 && big > 20) { big *= .92; g.font = `800 ${big}px system-ui, Arial, sans-serif`; }
  g.fillText(s.text, W / 2, s.sub ? H * .36 : H * .52);
  if (s.sub) { g.font = `700 ${H * .22}px system-ui, Arial, sans-serif`; g.fillText(s.sub, W / 2, H * .72); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Dynamic parts of the High Court compound: lettered signs, street-lamp glow and golden facade up-lighting at night. */
export function CourtExtras({ night }: { night: number; lite?: boolean }) {
  const l = getMichaelLandmark("michael-high-court");
  const signs = useMemo(() => COURT_SIGNS.map(s => ({ s, tex: signTexture(s) })), []);
  useEffect(() => () => signs.forEach(x => x.tex.dispose()), [signs]);
  const lampMat = useRef<THREE.MeshStandardMaterial>(null), lampsRef = useRef<THREE.InstancedMesh>(null);
  const upMat = useRef<THREE.MeshBasicMaterial>(null);
  useEffect(() => {
    const d = new THREE.Object3D();
    COURT_LAMPS.forEach(([x, z], i) => { d.position.set(x, 5.5, z); d.updateMatrix(); lampsRef.current?.setMatrixAt(i, d.matrix); });
    if (lampsRef.current) lampsRef.current.instanceMatrix.needsUpdate = true;
  }, []);
  useFrame(() => { if (lampMat.current) lampMat.current.emissiveIntensity = night * 3.4; if (upMat.current) upMat.current.opacity = night * .5; });
  if (!l) return null;
  return <group position={[l.cx, 0, l.cz]} rotation={[0, l.yaw, 0]}>
    {signs.map(({ s, tex }, i) => <mesh key={i} position={[s.x, s.y, s.z]} rotation={[0, s.ry, 0]}><planeGeometry args={[s.w, s.h]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>)}
    <instancedMesh ref={lampsRef} args={[undefined, undefined, COURT_LAMPS.length]} frustumCulled={false}><sphereGeometry args={[.3, 8, 6]} /><meshStandardMaterial ref={lampMat} color="#f4ead2" emissive="#ffcf8a" emissiveIntensity={0} toneMapped={false} /></instancedMesh>
    {COURT_UPLIGHTS.map(([x, z], i) => <mesh key={"u" + i} position={[x, 5.6, z - 1.2]}><planeGeometry args={[5, 11]} /><meshBasicMaterial {...(i === 0 ? { ref: upMat } : {})} color="#ffd27a" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} /></mesh>)}
  </group>;
}
