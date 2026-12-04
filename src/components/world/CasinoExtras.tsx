import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getMichaelLandmark } from "@/components/world/michaelCityLayout";
import { CASINO_SIGNS, CASINO_LAMPS, CASINO_FOUNTAIN } from "@/components/world/casinoGeo";
import type { UniSign } from "@/components/world/universityGeo";

function signTexture(s: UniSign) {
  const W = 1024, H = Math.max(96, Math.round(W * s.h / s.w)), c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = s.bg; g.fillRect(0, 0, W, H);
  const lw = Math.max(4, H * .04);
  g.strokeStyle = "#e9c765"; g.lineWidth = lw; g.strokeRect(lw, lw, W - lw * 2, H - lw * 2);
  g.fillStyle = s.fg; g.textAlign = "center"; g.textBaseline = "middle";
  const tall = s.h > s.w * 1.2;
  if (tall) {   // vertical banner: crown, name on two lines, card suits
    g.fillStyle = "#e9c765"; g.font = `${W * .22}px system-ui, Arial, sans-serif`; g.fillText("♛", W / 2, H * .12);
    g.fillStyle = s.fg; g.font = `800 ${W * .17}px system-ui, Arial, sans-serif`; g.fillText("OASIS", W / 2, H * .5); g.fillText("CASINO", W / 2, H * .5 + W * .19);
    if (s.sub) { g.font = `700 ${W * .12}px system-ui, Arial, sans-serif`; g.fillText(s.sub, W / 2, H * .9); }
  } else {
    let big = s.sub ? H * .46 : H * .6;
    g.font = `800 ${big}px system-ui, Arial, sans-serif`;
    while (g.measureText(s.text).width > W * .86 && big > 20) { big *= .92; g.font = `800 ${big}px system-ui, Arial, sans-serif`; }
    g.fillText(s.text, W / 2, s.sub ? H * .36 : H * .52);
    if (s.sub) { let sm = H * .2; g.font = `700 ${sm}px system-ui, Arial, sans-serif`; while (g.measureText(s.sub).width > W * .86 && sm > 14) { sm *= .92; g.font = `700 ${sm}px system-ui, Arial, sans-serif`; } g.fillText(s.sub, W / 2, H * .76); }
  }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Dynamic parts of the Oasis Grand Casino: lettered signs (always readable, brighter at night), street-lamp glow, gold roofline pulse and the fountain jets. */
export function CasinoExtras({ night, lite }: { night: number; lite?: boolean }) {
  const l = getMichaelLandmark("michael-casino");
  const signs = useMemo(() => CASINO_SIGNS.map(s => ({ s, tex: signTexture(s) })), []);
  useEffect(() => () => signs.forEach(x => x.tex.dispose()), [signs]);
  const lampMat = useRef<THREE.MeshStandardMaterial>(null), lampsRef = useRef<THREE.InstancedMesh>(null);
  const jets = useRef<THREE.InstancedMesh>(null), glow = useRef<THREE.MeshBasicMaterial>(null), under = useRef<THREE.MeshBasicMaterial>(null);
  const N = lite ? 6 : 14;
  useEffect(() => {
    const d = new THREE.Object3D();
    CASINO_LAMPS.forEach(([x, z], i) => { d.position.set(x, 5.2, z); d.updateMatrix(); lampsRef.current?.setMatrixAt(i, d.matrix); });
    if (lampsRef.current) lampsRef.current.instanceMatrix.needsUpdate = true;
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (lampMat.current) lampMat.current.emissiveIntensity = night * 3.4;
    if (glow.current) glow.current.opacity = .12 + night * .55;
    if (under.current) under.current.opacity = .28 + night * .5 + Math.sin(t * 2) * .06;
    const m = jets.current; if (!m) return;
    const d = new THREE.Object3D(), [fx, fz] = CASINO_FOUNTAIN;
    for (let i = 0; i < N; i++) {                        // water droplets: a central column plus a ring of arcs
      const ring = i >= 4, a = (i / (N - 4)) * Math.PI * 2 + t * .15, ph = (t * (ring ? .9 : 1.3) + i * .37) % 1;
      const r = ring ? 1.2 + ph * 5.2 : .12 * Math.sin(i), h = ring ? 1.1 + Math.sin(ph * Math.PI) * 2.6 : .9 + ph * 3.6;
      d.position.set(fx + Math.cos(a) * r, .85 + h, fz + Math.sin(a) * r); d.scale.setScalar(ring ? .7 : 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  if (!l) return null;
  return <group position={[l.cx, 0, l.cz]} rotation={[0, l.yaw, 0]}>
    {signs.map(({ s, tex }, i) => <mesh key={i} position={[s.x, s.y, s.z]} rotation={[0, s.ry, 0]}><planeGeometry args={[s.w, s.h]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>)}
    <instancedMesh ref={lampsRef} args={[undefined, undefined, CASINO_LAMPS.length]} frustumCulled={false}><sphereGeometry args={[.3, 8, 6]} /><meshStandardMaterial ref={lampMat} color="#f4ead2" emissive="#ffe2a0" emissiveIntensity={0} /></instancedMesh>
    <instancedMesh ref={jets} args={[undefined, undefined, N]} frustumCulled={false}><sphereGeometry args={[.16, 6, 5]} /><meshBasicMaterial color="#bfeaff" transparent opacity={.85} /></instancedMesh>
    <mesh position={[CASINO_FOUNTAIN[0], .86, CASINO_FOUNTAIN[1]]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[8.3, 28]} /><meshBasicMaterial ref={under} color="#46d6ff" transparent opacity={.3} depthWrite={false} /></mesh>
    <mesh position={[8 + 16, 8.6, 0]}><boxGeometry args={[.1, .1, .1]} /><meshBasicMaterial ref={glow} color="#ffcf66" transparent opacity={0} /></mesh>
  </group>;
}
