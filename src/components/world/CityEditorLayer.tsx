import { Suspense, useEffect, useMemo, type ReactNode } from "react";
import * as THREE from "three";
import { Html } from "@react-three/drei";
import { loadEdits, useEditor, edState } from "@/lib/cityEditor";
import { PlayerAvatar3D, avatarUrlFor } from "@/components/game/PlayerAvatar3D";

/** Admin-made roads, cars, NPCs and construction sites (City Editor). Everyone sees them; only admins can change them. */
export function CityEditorLayer({ cityId, surfaceY, renderCar }: { cityId: string; surfaceY: (x: number, z: number) => number; renderCar: (color: string) => ReactNode }) {
  const ed = useEditor();
  useEffect(() => { void loadEdits(cityId); const t = window.setInterval(() => void loadEdits(cityId), 45000); return () => window.clearInterval(t); }, [cityId]);
  return <group>
    {ed.edits.map(e => {
      const d = e.data ?? {};
      if (e.kind === "road") return <AdminRoad key={e.id} pts={d.pts ?? []} w={Number(d.w) || 8} surfaceY={surfaceY} />;
      if (e.kind === "car") return <group key={e.id} position={[Number(d.x), surfaceY(Number(d.x), Number(d.z)) + .1, Number(d.z)]} rotation={[0, Number(d.yaw) || 0, 0]}>{renderCar(String(d.color || "#d9d9d4"))}</group>;
      if (e.kind === "npc") return <group key={e.id} position={[Number(d.x), surfaceY(Number(d.x), Number(d.z)), Number(d.z)]} rotation={[0, Number(d.yaw) || 0, 0]}>
        <Suspense fallback={null}><PlayerAvatar3D url={avatarUrlFor(d.gender)} gender={d.gender} name={String(d.name || "Citizen")} animation="idle" scale={.85} style={{ skin: d.skin, shirt: d.shirt || "#3b6ea5" }} /></Suspense></group>;
      if (e.kind === "construction") return <Site key={e.id} d={d} y={surfaceY(Number(d.x), Number(d.z))} />;
      return null;
    })}
    {ed.draft.length > 0 && <>{ed.draft.map((p, i) => <mesh key={i} position={[p[0], surfaceY(p[0], p[1]) + .5, p[1]]}><sphereGeometry args={[.6, 10, 8]} /><meshBasicMaterial color="#fbbf24" /></mesh>)}
      {ed.draft.length > 1 && <AdminRoad pts={ed.draft} w={6} surfaceY={surfaceY} ghost />}</>}
  </group>;
}

function AdminRoad({ pts, w, surfaceY, ghost }: { pts: [number, number][]; w: number; surfaceY: (x: number, z: number) => number; ghost?: boolean }) {
  const geo = useMemo(() => {
    const P = pts.filter(p => Number.isFinite(p?.[0]) && Number.isFinite(p?.[1]));
    if (P.length < 2) return null;
    const pos: number[] = [], idx: number[] = [];
    // sample along the polyline every ~4 m so the ribbon follows the terrain
    const S: [number, number][] = [];
    for (let i = 1; i < P.length; i++) { const a = P[i - 1]!, b = P[i]!, n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (let k = i === 1 ? 0 : 1; k <= n; k++) S.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    S.forEach((p, i) => {
      const a = S[Math.max(0, i - 1)]!, b = S[Math.min(S.length - 1, i + 1)]!, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2;
      pos.push(p[0] + nx, surfaceY(p[0] + nx, p[1] + nz) + .09, p[1] + nz, p[0] - nx, surfaceY(p[0] - nx, p[1] - nz) + .09, p[1] - nz);
      if (i > 0) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }, [pts, w, surfaceY]);
  if (!geo) return null;
  return <mesh geometry={geo} receiveShadow><meshStandardMaterial color={ghost ? "#fbbf24" : "#3a3d42"} roughness={.95} transparent={!!ghost} opacity={ghost ? .5 : 1} side={THREE.DoubleSide} /></mesh>;
}

function Site({ d, y }: { d: any; y: number }) {
  const w = Number(d.w) || 14, dd = Number(d.d) || 12, h = Number(d.h) || 8, done = d.done !== false;
  return <group position={[Number(d.x), y, Number(d.z)]} rotation={[0, Number(d.yaw) || 0, 0]}>
    <mesh position={[0, h / 2 + .05, 0]} castShadow receiveShadow><boxGeometry args={[w, h, dd]} /><meshStandardMaterial color={String(d.color || "#d8d2c4")} roughness={.75} transparent={!done} opacity={done ? 1 : .55} /></mesh>
    {done && <mesh position={[0, h + .4, 0]}><boxGeometry args={[w + 1, .8, dd + 1]} /><meshStandardMaterial color="#5b5f66" /></mesh>}
    {d.name && <Html position={[0, h + 2, 0]} center distanceFactor={30} style={{ pointerEvents: "none" }}><div style={{ whiteSpace: "nowrap", background: "rgba(14,50,34,.9)", color: "#f2d98a", font: "900 12px system-ui", padding: "2px 8px", borderRadius: 6 }}>{String(d.name)}</div></Html>}
  </group>;
}
export { edState };
