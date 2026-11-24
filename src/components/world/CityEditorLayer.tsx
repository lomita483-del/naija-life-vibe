import { Suspense, useEffect, useMemo, type ReactNode } from "react";
import * as THREE from "three";
import { Html } from "@react-three/drei";
import { loadEdits, useEditor, edState, curvePts, landOutline } from "@/lib/cityEditor";
import { useGLTF } from "@react-three/drei";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { pieceById } from "@/lib/bridgeCatalog";
import { PlayerAvatar3D, avatarUrlFor } from "@/components/game/PlayerAvatar3D";

/** Admin-made roads, cars, NPCs and construction sites (City Editor). Everyone sees them; only admins can change them. */
export function CityEditorLayer({ cityId, surfaceY, renderCar }: { cityId: string; surfaceY: (x: number, z: number) => number; renderCar: (color: string) => ReactNode }) {
  const ed = useEditor();
  useEffect(() => { void loadEdits(cityId); const t = window.setInterval(() => void loadEdits(cityId), 45000); return () => window.clearInterval(t); }, [cityId]);
  return <group>
    {ed.edits.map(e => {
      const d = e.data ?? {};
      if (e.kind === "road") return <AdminRoad key={e.id} pts={d.curve ? curvePts(d.pts ?? []) : d.pts ?? []} w={Number(d.w) || 8} surfaceY={surfaceY} />;
      if (e.kind === "land") return <Land key={e.id} d={d} surfaceY={surfaceY} />;
      if (e.kind === "bridge") return <Bridge key={e.id} d={d} surfaceY={surfaceY} />;
      if (e.kind === "model") return <Suspense key={e.id} fallback={null}><Piece d={d} surfaceY={surfaceY} /></Suspense>;
      if (e.kind === "car") return <group key={e.id} position={[Number(d.x), surfaceY(Number(d.x), Number(d.z)) + .1, Number(d.z)]} rotation={[0, Number(d.yaw) || 0, 0]}>{renderCar(String(d.color || "#d9d9d4"))}</group>;
      if (e.kind === "npc") return <group key={e.id} position={[Number(d.x), surfaceY(Number(d.x), Number(d.z)), Number(d.z)]} rotation={[0, Number(d.yaw) || 0, 0]}>
        <Suspense fallback={null}><PlayerAvatar3D url={avatarUrlFor(d.gender)} gender={d.gender} name={String(d.name || "Citizen")} animation="idle" scale={.85} style={{ skin: d.skin, shirt: d.shirt || "#3b6ea5" }} /></Suspense></group>;
      if (e.kind === "construction") return <Site key={e.id} d={d} y={surfaceY(Number(d.x), Number(d.z))} />;
      return null;
    })}
    {ed.draft.length > 0 && <>{ed.draft.map((p, i) => <mesh key={i} position={[p[0], surfaceY(p[0], p[1]) + .5, p[1]]}><sphereGeometry args={[.6, 10, 8]} /><meshBasicMaterial color="#fbbf24" /></mesh>)}
      {ed.draft.length > 1 && <AdminRoad pts={ed.curveDraft ? curvePts(ed.draft) : ed.draft} w={6} surfaceY={surfaceY} ghost />}</>}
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

function Land({ d, surfaceY }: { d: any; surfaceY: (x: number, z: number) => number }) {
  const o = useMemo(() => landOutline(d), [d]);
  const { geo, y, cx, cz } = useMemo(() => {
    if (o.length < 3) return { geo: null, y: 0, cx: 0, cz: 0 };
    const cx = o.reduce((a, p) => a + p[0], 0) / o.length, cz = o.reduce((a, p) => a + p[1], 0) / o.length;
    const y = Number.isFinite(Number(d.y)) ? Number(d.y) : Math.max(.15, ...o.map(p => surfaceY(p[0], p[1]))) + .06;
    const sh = new THREE.Shape(o.map(p => new THREE.Vector2(p[0], -p[1])));
    return { geo: new THREE.ShapeGeometry(sh), y, cx, cz };
  }, [o, d.y, surfaceY]);
  if (!geo) return null;
  return <group>
    <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow><meshStandardMaterial color={String(d.color || "#7fae5a")} roughness={1} side={THREE.DoubleSide} /></mesh>
    {d.name && <Html position={[cx, y + 3, cz]} center distanceFactor={40} style={{ pointerEvents: "none" }}><div style={{ whiteSpace: "nowrap", background: "rgba(14,50,34,.9)", color: "#f2d98a", font: "900 12px system-ui", padding: "2px 8px", borderRadius: 6 }}>📍 {String(d.name)}</div></Html>}
  </group>;
}

function Bridge({ d, surfaceY }: { d: any; surfaceY: (x: number, z: number) => number }) {
  const P: [number, number][] = d.pts ?? [];
  if (P.length < 2) return null;
  const a = P[0]!, b = P[P.length - 1]!, w = Number(d.w) || 8, len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), deckY = Math.max(surfaceY(a[0], a[1]), surfaceY(b[0], b[1]), .5) + (Number(d.h) || 1.2);
  const piers = Math.max(0, Math.floor(len / 12) - 1);
  return <group position={[(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2]} rotation={[0, yaw, 0]}>
    <mesh position={[0, deckY, 0]} castShadow receiveShadow><boxGeometry args={[w, .5, len]} /><meshStandardMaterial color="#3a3d42" roughness={.9} /></mesh>
    {[-1, 1].map(s => <mesh key={s} position={[s * (w / 2 - .15), deckY + .55, 0]}><boxGeometry args={[.25, 1, len]} /><meshStandardMaterial color="#c9c9c4" /></mesh>)}
    <mesh position={[0, deckY + .27, 0]}><boxGeometry args={[.15, .02, len]} /><meshBasicMaterial color="#f2d94a" /></mesh>
    {Array.from({ length: piers }, (_, i) => { const t = -len / 2 + (i + 1) * len / (piers + 1), top = deckY - .25, bot = -2; return <mesh key={i} position={[0, (top + bot) / 2, t]} castShadow><boxGeometry args={[w * .5, top - bot, 1.4]} /><meshStandardMaterial color="#9a9a94" /></mesh>; })}
    {d.name && <Html position={[0, deckY + 3, 0]} center distanceFactor={40} style={{ pointerEvents: "none" }}><div style={{ whiteSpace: "nowrap", background: "rgba(14,50,34,.9)", color: "#f2d98a", font: "900 12px system-ui", padding: "2px 8px", borderRadius: 6 }}>🌉 {String(d.name)}</div></Html>}
  </group>;
}

/** A Road-models piece (bridge/road GLB) with admin-set length/width/height scale, elevation and mirror. */
function Piece({ d, surfaceY }: { d: any; surfaceY: (x: number, z: number) => number }) {
  const p = pieceById(String(d.piece));
  const gltf = useGLTF(p ? "/models/bridges/" + p.file : "/models/bridges/bridge_001_column.glb");
  const scene = useMemo(() => { const s = clone(gltf.scene) as THREE.Object3D; s.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return s; }, [gltf.scene]);
  if (!p) return null;
  const x = Number(d.x), z = Number(d.z), sg = d.mir ? -1 : 1;
  return <group position={[x, surfaceY(x, z) + (Number(d.e) || 0), z]} rotation={[0, Number(d.yaw) || 0, 0]} scale={[Number(d.sl) || 1, Number(d.sh) || 1, (Number(d.sw) || 1) * sg]}>
    <group position={[0, 0, p.pz ?? 0]}><primitive object={scene} /></group>
    {d.name && <Html position={[0, (p.size[1] + 2), 0]} center distanceFactor={40} style={{ pointerEvents: "none" }}><div style={{ whiteSpace: "nowrap", background: "rgba(14,50,34,.9)", color: "#f2d98a", font: "900 12px system-ui", padding: "2px 8px", borderRadius: 6 }}>🌉 {String(d.name)}</div></Html>}
  </group>;
}
