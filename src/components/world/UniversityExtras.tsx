import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getMichaelLandmark } from "@/components/world/michaelCityLayout";
import { UNI_SIGNS, UNI_LAMPS, UNI_FOUNTAIN, type UniSign } from "@/components/world/universityGeo";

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

/** Dynamic parts of the University campus: lettered signs, the fountain jets and night-time lamp glow. */
export function UniversityExtras({ night, lite }: { night: number; lite: boolean }) {
  const l = getMichaelLandmark("michael-university");
  const signs = useMemo(() => UNI_SIGNS.map(s => ({ s, tex: signTexture(s) })), []);
  useEffect(() => () => signs.forEach(x => x.tex.dispose()), [signs]);
  const jets = useRef<(THREE.Mesh | null)[]>([]);
  const lampMat = useRef<THREE.MeshStandardMaterial>(null), poolGlow = useRef<THREE.MeshBasicMaterial>(null);
  const lampsRef = useRef<THREE.InstancedMesh>(null);
  const jetDefs = useMemo(() => [...Array.from({ length: 10 }, (_, i) => ({ x: Math.cos(i / 10 * Math.PI * 2) * 5, z: Math.sin(i / 10 * Math.PI * 2) * 5, h: 3, y: .7 })), ...Array.from({ length: 6 }, (_, i) => ({ x: Math.cos(i / 6 * Math.PI * 2) * 2.2, z: Math.sin(i / 6 * Math.PI * 2) * 2.2, h: 2.2, y: 2.7 }))], []);
  useEffect(() => {
    const d = new THREE.Object3D();
    UNI_LAMPS.forEach(([x, z], i) => { d.position.set(x, 5.3, z); d.updateMatrix(); lampsRef.current?.setMatrixAt(i, d.matrix); });
    if (lampsRef.current) lampsRef.current.instanceMatrix.needsUpdate = true;
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (!lite) jets.current.forEach((m, i) => { if (!m) return; const d = jetDefs[i]!, k = .65 + .35 * Math.sin(t * 3.1 + i * 1.7); m.scale.set(1, k, 1); m.position.y = d.y + d.h * k / 2; });
    if (lampMat.current) lampMat.current.emissiveIntensity = night * 3.4;
    if (poolGlow.current) poolGlow.current.opacity = night * .6;
  });
  if (!l) return null;
  return <group position={[l.cx, 0, l.cz]} rotation={[0, l.yaw, 0]}>
    {signs.map(({ s, tex }, i) => <mesh key={i} position={[s.x, s.y, s.z]} rotation={[0, s.ry, 0]}><planeGeometry args={[s.w, s.h]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>)}
    <group position={[UNI_FOUNTAIN.x, 0, UNI_FOUNTAIN.z]}>
      {jetDefs.map((d, i) => <mesh key={i} ref={el => { jets.current[i] = el; }} position={[d.x, d.y + d.h / 2, d.z]}><cylinderGeometry args={[.05, .16, d.h, 8, 1, true]} /><meshBasicMaterial color="#dff4ff" transparent opacity={.55} depthWrite={false} side={THREE.DoubleSide} /></mesh>)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .64, 0]}><circleGeometry args={[6.8, 36]} /><meshBasicMaterial ref={poolGlow} color="#5fd0ff" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
    </group>
    <instancedMesh ref={lampsRef} args={[undefined, undefined, UNI_LAMPS.length]} frustumCulled={false}><sphereGeometry args={[.3, 8, 6]} /><meshStandardMaterial ref={lampMat} color="#f4ead2" emissive="#ffcf8a" emissiveIntensity={0} toneMapped={false} /></instancedMesh>
  </group>;
}
