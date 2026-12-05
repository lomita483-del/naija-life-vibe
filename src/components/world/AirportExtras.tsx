import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getMichaelLandmark } from "@/components/world/michaelCityLayout";
import { AIRPORT_SIGNS, AIRPORT_LAMPS, AIRPORT_RUNWAY } from "@/components/world/airportGeo";
import type { UniSign } from "@/components/world/universityGeo";

function signTexture(s: UniSign) {
  const W = 1024, H = Math.max(96, Math.round(W * s.h / s.w)), c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = s.bg; g.fillRect(0, 0, W, H);
  const lw = Math.max(4, H * .035);
  g.strokeStyle = "#d9b04c"; g.lineWidth = lw; g.strokeRect(lw, lw, W - lw * 2, H - lw * 2);
  g.fillStyle = s.fg; g.textAlign = "center"; g.textBaseline = "middle";
  let big = s.sub ? H * .5 : H * .62;
  g.font = `800 ${big}px system-ui, Arial, sans-serif`;
  while (g.measureText(s.text).width > W * .88 && big > 18) { big *= .92; g.font = `800 ${big}px system-ui, Arial, sans-serif`; }
  g.fillText(s.text, W / 2, s.sub ? H * .38 : H * .53);
  if (s.sub) { let sm = H * .2; g.font = `700 ${sm}px system-ui, Arial, sans-serif`; while (g.measureText(s.sub).width > W * .86 && sm > 14) { sm *= .92; g.font = `700 ${sm}px system-ui, Arial, sans-serif`; } g.fillText(s.sub, W / 2, H * .8); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t;
}

const CYCLE = 120;
/** A scenic airliner (not tied to booked flights): lands, rolls out, idles, then takes off again. */
function Plane({ phase }: { phase: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const o = g.current; if (!o) return;
    const t = (clock.elapsedTime + phase) % CYCLE, Z = AIRPORT_RUNWAY.z, X0 = AIRPORT_RUNWAY.x0, X1 = AIRPORT_RUNWAY.x1;
    let x = 0, y = 0, pitch = 0, vis = true; const z = Z;
    if (t < 24) { x = 340 - t * 10; y = .9 + Math.max(0, x - 100) * .22; pitch = x > 100 ? .06 : 0; }                    // final approach and touchdown
    else if (t < 40) { const u = (t - 24) / 16; x = 100 - u * u * 150; y = .9; }       // roll-out (decelerating)
    else if (t < 78) { vis = false; }                                                    // parked / taxied away
    else if (t < 96) { const u = (t - 78) / 18; x = X0 + u * u * 160; y = .9; }       // take-off roll
    else { const u = (t - 96) / 24; x = X0 + 160 + u * 260; y = .9 + u * u * 70; pitch = .2; }
    o.visible = vis; o.position.set(x, y, z); o.rotation.set(0, t < 60 ? Math.PI : 0, 0);
    o.children[0]!.rotation.z = pitch;
  });
  return <group ref={g}><group>
    <mesh position={[0, 3.4, 0]}><boxGeometry args={[34, 3.2, 3.2]} /><meshStandardMaterial color="#f1f4f6" /></mesh>
    <mesh position={[18.5, 3.4, 0]}><boxGeometry args={[4, 2.3, 2.3]} /><meshStandardMaterial color="#f1f4f6" /></mesh>
    <mesh position={[-18.2, 3.6, 0]}><boxGeometry args={[4, 2.0, 2.0]} /><meshStandardMaterial color="#f1f4f6" /></mesh>
    <mesh position={[-1, 3.0, 0]}><boxGeometry args={[7, .3, 34]} /><meshStandardMaterial color="#c4ccd2" /></mesh>
    <mesh position={[-16, 7.4, 0]}><boxGeometry args={[4.5, 6, .4]} /><meshStandardMaterial color="#1e5a9a" /></mesh>
    <mesh position={[-16.5, 4.6, 0]}><boxGeometry args={[4, .25, 11]} /><meshStandardMaterial color="#c4ccd2" /></mesh>
    <mesh position={[0, 3.55, 0]}><boxGeometry args={[27, .4, 3.3]} /><meshStandardMaterial color="#1e5a9a" /></mesh>
    {[-1, 1].map(s => <mesh key={s} position={[2, 2.2, s * 8]}><boxGeometry args={[4, 1.7, 1.7]} /><meshStandardMaterial color="#9aa5ad" /></mesh>)}
  </group></group>;
}

/** Lettered signs, apron floodlights and airside beacons for the Oasis International Airport. */
export function AirportExtras({ night, lite }: { night: number; lite?: boolean }) {
  const l = getMichaelLandmark("michael-airport");
  const signs = useMemo(() => AIRPORT_SIGNS.map(s => ({ s, tex: signTexture(s) })), []);
  useEffect(() => () => signs.forEach(x => x.tex.dispose()), [signs]);
  const lampMat = useRef<THREE.MeshStandardMaterial>(null), lampsRef = useRef<THREE.InstancedMesh>(null), beacon = useRef<THREE.MeshBasicMaterial>(null);
  useEffect(() => {
    const d = new THREE.Object3D();
    AIRPORT_LAMPS.forEach(([x, z], i) => { d.position.set(x, 6.4, z); d.updateMatrix(); lampsRef.current?.setMatrixAt(i, d.matrix); });
    if (lampsRef.current) lampsRef.current.instanceMatrix.needsUpdate = true;
  }, []);
  useFrame(({ clock }) => {
    if (lampMat.current) lampMat.current.emissiveIntensity = night * 3.2;
    if (beacon.current) beacon.current.opacity = (Math.sin(clock.elapsedTime * 3) > .4 ? .95 : .15) * (.4 + night * .6);
  });
  if (!l) return null;
  return <group position={[l.cx, 0, l.cz]} rotation={[0, l.yaw, 0]}>
    {signs.map(({ s, tex }, i) => <mesh key={i} position={[s.x, s.y, s.z]} rotation={[0, s.ry, 0]}><planeGeometry args={[s.w, s.h]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>)}
    <instancedMesh ref={lampsRef} args={[undefined, undefined, AIRPORT_LAMPS.length]} frustumCulled={false}><sphereGeometry args={[.4, 8, 6]} /><meshStandardMaterial ref={lampMat} color="#f4ead2" emissive="#ffe9a8" emissiveIntensity={0} /></instancedMesh>
    <mesh position={[82, 41.6, 36]}><sphereGeometry args={[.5, 8, 6]} /><meshBasicMaterial ref={beacon} color="#ff3030" transparent opacity={0} /></mesh>
    <Plane phase={0} />
    {!lite && <Plane phase={60} />}
  </group>;
}
