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
  const jetDefs = useMemo(() => [{ x: 0, z: 0, h: 3.8 }, ...Array.from({ length: 8 }, (_, i) => ({ x: Math.cos(i / 8 * Math.PI * 2) * 2.1, z: Math.sin(i / 8 * Math.PI * 2) * 2.1, h: 2.2 }))], []);
  useEffect(() => {
    const d = new THREE.Object3D();
    GOV_LAMPS.forEach(([x, z], i) => { d.position.set(x, 5.3, z); d.updateMatrix(); lampsRef.current?.setMatrixAt(i, d.matrix); });
    if (lampsRef.current) lampsRef.current.instanceMatrix.needsUpdate = true;
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    jets.current.forEach((m, i) => { if (!m) return; const d = jetDefs[i]!, k = .65 + .35 * Math.sin(t * 3.1 + i * 1.7); m.scale.set(1, k, 1); m.position.y = .5 + d.h * k / 2; });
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
      {jetDefs.map((d, i) => <mesh key={i} ref={el => { jets.current[i] = el; }} position={[d.x, .5 + d.h / 2, d.z]}><cylinderGeometry args={[.05, .16, d.h, 8, 1, true]} /><meshBasicMaterial color="#dff4ff" transparent opacity={.55} depthWrite={false} side={THREE.DoubleSide} /></mesh>)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .56, 0]}><circleGeometry args={[3, 28]} /><meshBasicMaterial ref={poolGlow} color="#5fd0ff" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
    </group>
    {/* night: glowing lamp heads, lit glass, column up-lights */}
    <instancedMesh ref={lampsRef} args={[undefined, undefined, GOV_LAMPS.length]} frustumCulled={false}><sphereGeometry args={[.3, 8, 6]} /><meshStandardMaterial ref={lampMat} color="#f4ead2" emissive="#ffcf8a" emissiveIntensity={0} toneMapped={false} /></instancedMesh>
    <group>
      <mesh position={[0, 7.7, -3.38]}><planeGeometry args={[9.4, 12.4]} /><primitive object={glowMat} attach="material" /></mesh>
      {[-1, 1].map(s => <group key={s}>
        {[2.8, 7.7].map(y => <mesh key={y} position={[s * 10.85, y, -4.38]}><planeGeometry args={[7.2, 3]} /><primitive object={glowMat} attach="material" /></mesh>)}
        <mesh position={[s * 17, 6.7, -3.4]}><planeGeometry args={[2.6, 10.2]} /><primitive object={glowMat} attach="material" /></mesh>
      </group>)}
      {[-5.5, -3.3, -1.1, 1.1, 3.3, 5.5].map(x => <mesh key={x} position={[x, .8, -1.1]}><boxGeometry args={[.35, .2, .35]} /><meshBasicMaterial color={night > .15 ? "#ffd58a" : "#8a8575"} toneMapped={false} /></mesh>)}
    </group>
    {!lite && <>
      <pointLight ref={L1} position={[0, 6, 1.5]} color="#ffd9a0" intensity={0} distance={30} decay={1.6} />
      <pointLight ref={L2} position={[GOV_FOUNTAIN.x, 3, GOV_FOUNTAIN.z]} color="#9fdcff" intensity={0} distance={16} decay={1.6} />
      <pointLight ref={L3} position={[0, 5.5, 19.5]} color="#ffd9a0" intensity={0} distance={18} decay={1.6} />
    </>}
  </group>;
}
