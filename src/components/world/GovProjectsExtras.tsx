import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { rp } from "@/lib/civic";
import { MC_ROADS, michaelTerrain } from "@/components/world/michaelCityLayout";

type Site = { code: string; kind: "road" | "plot"; x: number; z: number; yaw: number; road: number | null; category: string; status: string; progress: number; title: string };
const COL: Record<string, string> = { hospital: "#f4f6f8", university: "#c9b79c", school: "#e8c46a", housing: "#d9a066", park: "#4f9a52", sports: "#5aa0d8", govt_building: "#d8d2c4", electricity: "#8a8f98", water: "#4f8fc9", terminal: "#7d8aa0", market: "#d97a4a", recreation: "#b06ad8", environment: "#6aa56a" };
const H: Record<string, number> = { hospital: 16, university: 14, school: 9, housing: 12, park: 1.2, sports: 10, govt_building: 12, electricity: 14, water: 10, terminal: 7, market: 6, recreation: 5, environment: 2 };

/** Public works commissioned through Government House: hoardings while building, a finished prefab when commissioned, lamp posts + marker on upgraded roads. */
export function GovProjectsExtras({ night }: { night: number; lite?: boolean }) {
  const [sites, setSites] = useState<Site[]>([]);
  useEffect(() => {
    let live = true;
    const load = () => { void rp<Site[]>("gov_world_sites").then(s => { if (live && Array.isArray(s)) setSites(s); }).catch(() => undefined); };
    load(); const t = window.setInterval(load, 30000);
    return () => { live = false; window.clearInterval(t); };
  }, []);
  return <group>{sites.map(s => s.kind === "plot" ? <PlotSite key={s.code} s={s} night={night} /> : <RoadSite key={s.code} s={s} night={night} />)}</group>;
}

function PlotSite({ s, night }: { s: Site; night: number }) {
  const y = michaelTerrain(Number(s.x), Number(s.z));
  const done = s.status === "commissioned";
  const h = H[s.category] ?? 8, col = COL[s.category] ?? "#cccccc";
  const grown = done ? 1 : Math.max(.15, Math.min(.9, s.progress / 100));
  return <group position={[Number(s.x), y, Number(s.z)]} rotation={[0, Number(s.yaw) || 0, 0]}>
    <mesh position={[0, .05, 0]} receiveShadow><boxGeometry args={[28, .1, 22]} /><meshStandardMaterial color={done ? "#9aa09a" : "#8b7b5a"} /></mesh>
    {!done && <>
      {([[-14, -11], [14, -11], [-14, 11], [14, 11]] as const).map(([x, z], i) => <mesh key={i} position={[x, 1.6, z]}><boxGeometry args={[.4, 3.2, .4]} /><meshStandardMaterial color="#f5c400" /></mesh>)}
      <mesh position={[0, 1.2, 11]}><boxGeometry args={[28, 2.4, .2]} /><meshStandardMaterial color="#f5c400" /></mesh>
      <mesh position={[0, 1.2, -11]}><boxGeometry args={[28, 2.4, .2]} /><meshStandardMaterial color="#f5c400" /></mesh>
      <mesh position={[-14, 1.2, 0]}><boxGeometry args={[.2, 2.4, 22]} /><meshStandardMaterial color="#f5c400" /></mesh>
      <mesh position={[14, 1.2, 0]}><boxGeometry args={[.2, 2.4, 22]} /><meshStandardMaterial color="#f5c400" /></mesh>
      <mesh position={[0, h * grown * .5 + .1, 0]} castShadow><boxGeometry args={[16, h * grown, 12]} /><meshStandardMaterial color={col} transparent opacity={.55} /></mesh>
    </>}
    {done && <>
      <mesh position={[0, h / 2 + .1, 0]} castShadow><boxGeometry args={[18, h, 14]} /><meshStandardMaterial color={col} roughness={.7} /></mesh>
      <mesh position={[0, h + .6, 0]}><boxGeometry args={[19.5, 1.2, 15.5]} /><meshStandardMaterial color="#5b5f66" /></mesh>
      <mesh position={[0, Math.min(3, h * .35), 7.05]}><boxGeometry args={[3.2, Math.min(5, h * .6), .2]} /><meshStandardMaterial color="#2c3a44" emissive="#ffd98a" emissiveIntensity={night > .4 ? .6 : 0} /></mesh>
    </>}
  </group>;
}

function RoadSite({ s, night }: { s: Site; night: number }) {
  const road = s.road != null ? MC_ROADS[s.road] : undefined;
  const lamps = useMemo(() => {
    if (!road || s.status !== "commissioned") return [] as [number, number, number][];
    const out: [number, number, number][] = []; let acc = 0;
    const pts: any[] = (road as any).pts ?? [];
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i]; const d = Math.hypot(bx - ax, bz - az); if (d < .01) continue;
      acc += d; if (acc < 28) continue; acc = 0;
      const nx = -(bz - az) / d, nz = (bx - ax) / d, off = ((road as any).w ?? 8) / 2 + 1.2;
      out.push([bx + nx * off, bz + nz * off, 0]);
    }
    return out.slice(0, 120);
  }, [road, s.status]);
  if (!road || s.status !== "commissioned") return null;
  return <group>{lamps.map(([x, z], i) => { const y = michaelTerrain(x, z);
    return <group key={i} position={[x, y, z]}><mesh position={[0, 3, 0]}><cylinderGeometry args={[.08, .1, 6, 6]} /><meshStandardMaterial color="#2f3338" /></mesh>
      <mesh position={[0, 6.1, 0]}><sphereGeometry args={[.28, 8, 6]} /><meshStandardMaterial color="#fff3c4" emissive="#ffd98a" emissiveIntensity={night > .3 ? 1.6 : .1} /></mesh></group>; })}</group>;
}
