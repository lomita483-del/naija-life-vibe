import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getMichaelLandmark } from "@/components/world/michaelCityLayout";
import { GOV_SIGNS, GOV_LAMPS, GOV_FOUNTAIN, type GovSign } from "@/components/world/governmentGeo";

function signTexture(s: GovSign) {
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

/** Dynamic parts of the Government House compound: lettered signs, animated fountain jets and the night-time lighting. */
export function GovernmentExtras({ night, lite }: { night: number; lite: boolean }) {
  const l = getMichaelLandmark("michael-government");
  const signs = useMemo(() => GOV_SIGNS.map(s => ({ s, tex: signTexture(s) })), []);
  useEffect(() => () => signs.forEach(x => x.tex.dispose()), [signs]);
  const jets = useRef<(THREE.Mesh | null)[]>([]);
  const glowMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffe2a0", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), []);
  const lampMat = useRef<THREE.MeshStandardMaterial>(null), poolGlow = useRef<THREE.MeshBasicMaterial>(null);
  const lampsRef = useRef<THREE.InstancedMesh>(null);
  const L1 = useRef<THREE.PointLight>(null), L2 = useRef<THREE.PointLight>(null), L3 = useRef<THREE.PointLight>(null);
  const jetDefs = useMemo(() => [...Array.from({ length: 8 }, (_, i) => ({ x: Math.cos(i / 8 * Math.PI * 2) * 5.5, z: Math.sin(i / 8 * Math.PI * 2) * 5.5, h: 3.2, y: .6 })), ...Array.from({ length: 6 }, (_, i) => ({ x: Math.cos(i / 6 * Math.PI * 2) * 2.3, z: Math.sin(i / 6 * Math.PI * 2) * 2.3, h: 2.2, y: 2.6 }))], []);
  useEffect(() => {
    const d = new THREE.Object3D();
    GOV_LAMPS.forEach(([x, z], i) => { d.position.set(x, 5.3, z); d.updateMatrix(); lampsRef.current?.setMatrixAt(i, d.matrix); });
    if (lampsRef.current) lampsRef.current.instanceMatrix.needsUpdate = true;
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    jets.current.forEach((m, i) => { if (!m) return; const d = jetDefs[i]!, k = .65 + .35 * Math.sin(t * 3.1 + i * 1.7); m.scale.set(1, k, 1); m.position.y = d.y + d.h * k / 2; });
    if (lampMat.current) lampMat.current.emissiveIntensity = night * 3.4;
    glowMat.opacity = night * .5;
    if (poolGlow.current) poolGlow.current.opacity = night * .6;
    if (L1.current) L1.current.intensity = night * 55; if (L2.current) L2.current.intensity = night * 30; if (L3.current) L3.current.intensity = night * 30;
  });
  if (!l) return null;
  return <group position={[l.cx, 0, l.cz]} rotation={[0, l.yaw, 0]}>
    {signs.map(({ s, tex }, i) => <mesh key={i} position={[s.x, s.y, s.z]} rotation={[0, s.ry, 0]}><planeGeometry args={[s.w, s.h]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>)}
    {/* fountain jets */}
    <group position={[GOV_FOUNTAIN.x, 0, GOV_FOUNTAIN.z]}>
      {jetDefs.map((d, i) => <mesh key={i} ref={el => { jets.current[i] = el; }} position={[d.x, d.y + d.h / 2, d.z]}><cylinderGeometry args={[.05, .16, d.h, 8, 1, true]} /><meshBasicMaterial color="#dff4ff" transparent opacity={.55} depthWrite={false} side={THREE.DoubleSide} /></mesh>)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .64, 0]}><circleGeometry args={[8, 40]} /><meshBasicMaterial ref={poolGlow} color="#5fd0ff" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
    </group>
    {/* night: glowing lamp heads, lit glass, column up-lights */}
    <instancedMesh ref={lampsRef} args={[undefined, undefined, GOV_LAMPS.length]} frustumCulled={false}><sphereGeometry args={[.3, 8, 6]} /><meshStandardMaterial ref={lampMat} color="#f4ead2" emissive="#ffcf8a" emissiveIntensity={0} toneMapped={false} /></instancedMesh>
    <group>
      <mesh position={[0, 9.5, -3.84]}><planeGeometry args={[19.6, 16.4]} /><primitive object={glowMat} attach="material" /></mesh>
      {[-1, 1].map(s => <group key={s}>
        {[3.0, 7.6, 12.2].map(y => <mesh key={y} position={[s * 22, y, -3.86]}><planeGeometry args={[16.6, 3]} /><primitive object={glowMat} attach="material" /></mesh>)}
        <mesh position={[s * 35.5, 8.8, -3.86]}><planeGeometry args={[8.2, 14.4]} /><primitive object={glowMat} attach="material" /></mesh>
      </group>)}
      {[-9.8, -7, -4.2, 4.2, 7, 9.8].map(x => <mesh key={x} position={[x, .9, -.2]}><boxGeometry args={[.4, .22, .4]} /><meshBasicMaterial color={night > .15 ? "#ffd58a" : "#8a8575"} toneMapped={false} /></mesh>)}
    </group>
    {!lite && <>
      <pointLight ref={L1} position={[0, 8, 6]} color="#ffd9a0" intensity={0} distance={46} decay={1.6} />
      <pointLight ref={L2} position={[GOV_FOUNTAIN.x, 4, GOV_FOUNTAIN.z]} color="#9fdcff" intensity={0} distance={26} decay={1.6} />
      <pointLight ref={L3} position={[0, 5, 74]} color="#ffd9a0" intensity={0} distance={26} decay={1.6} />
    </>}
  </group>;
}
