import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { rp } from "@/lib/civic";
import { michaelRoute } from "@/components/world/michaelCityLayout";

/** The ambulance you called drives from the hospital gate to you along the city roads (server ETA decides when it arrives; the hospital then admits you). */
const GATE: [number, number] = [60.8, -9.6];
type Mine = { id: string; eta: number; remaining: number } | null;

export function AmbulanceResponse({ focus, lite }: { focus: RefObject<THREE.Vector3>; lite: boolean }) {
  const [mine, setMine] = useState<Mine>(null);
  const t0 = useRef(0), base = useRef<Mine>(null);
  useEffect(() => {
    let alive = true;
    const go = () => void rp<{ mine: Mine }>("hosp_ambulance_status").then(r => { if (!alive) return; const m = r?.mine ?? null; base.current = m; t0.current = performance.now(); setMine(p => (p?.id === m?.id ? p : m)); }).catch(() => {});
    go(); const t = window.setInterval(go, 2500); return () => { alive = false; window.clearInterval(t); };
  }, []);
  const target = useRef<[number, number]>([0, 0]);
  const route = useMemo(() => {
    if (!mine) return null;
    const f = focus.current; target.current = [f?.x ?? GATE[0], f?.z ?? GATE[1]];
    const pts = michaelRoute(GATE, target.current), cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
    return { pts, cum, total: cum[cum.length - 1] || 1 };
  }, [mine?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const g = useRef<THREE.Group>(null), red = useRef<THREE.MeshStandardMaterial>(null), blue = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => {
    if (!mine || !route || !g.current || !base.current) return;
    const left = Math.max(0, base.current.remaining - (performance.now() - t0.current) / 1000), prog = Math.min(1, Math.max(0, 1 - left / Math.max(1, base.current.eta))), d = prog * route.total;
    let i = 1; while (i < route.cum.length - 1 && route.cum[i]! < d) i++;
    const a = route.pts[i - 1]!, b = route.pts[i]!, seg = Math.max(.001, route.cum[i]! - route.cum[i - 1]!), t = Math.min(1, Math.max(0, (d - route.cum[i - 1]!) / seg));
    g.current.position.set(a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t); g.current.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
    const f = Math.floor(clock.elapsedTime * 6) % 2 === 0; if (red.current) red.current.emissiveIntensity = f ? 2.4 : .15; if (blue.current) blue.current.emissiveIntensity = f ? .15 : 2.4;
  });
  if (!mine || !route) return null;
  return <group ref={g}>
    <mesh position={[0, 1.15, 0]}><boxGeometry args={[2.1, 1.9, 5.2]} /><meshStandardMaterial color="#f6f6f2" roughness={.5} /></mesh>
    <mesh position={[0, 1.2, 2.7]}><boxGeometry args={[2, 1.4, .3]} /><meshStandardMaterial color="#cfe3f2" roughness={.2} /></mesh>
    <mesh position={[0, .9, 0]}><boxGeometry args={[2.14, .35, 5.24]} /><meshStandardMaterial color="#d63a3a" /></mesh>
    <mesh position={[1.07, 1.5, -.8]}><boxGeometry args={[.05, .9, .9]} /><meshStandardMaterial color="#d63a3a" /></mesh><mesh position={[-1.07, 1.5, -.8]}><boxGeometry args={[.05, .9, .9]} /><meshStandardMaterial color="#d63a3a" /></mesh>
    <mesh position={[-.5, 2.2, 1.6]}><boxGeometry args={[.7, .22, .35]} /><meshStandardMaterial ref={red} color="#ff2a2a" emissive="#ff2a2a" emissiveIntensity={2} /></mesh>
    <mesh position={[.5, 2.2, 1.6]}><boxGeometry args={[.7, .22, .35]} /><meshStandardMaterial ref={blue} color="#2a6aff" emissive="#2a6aff" emissiveIntensity={2} /></mesh>
    {[[-1, 1.8], [1, 1.8], [-1, -1.8], [1, -1.8]].map(([x, z], k) => <mesh key={k} position={[x! * 1.05, .42, z!]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[.42, .42, .3, 10]} /><meshStandardMaterial color="#1b1b1b" /></mesh>)}
    {!lite && <pointLight position={[0, 3, 1.6]} intensity={40} distance={14} color="#ff4a4a" />}
  </group>;
}
