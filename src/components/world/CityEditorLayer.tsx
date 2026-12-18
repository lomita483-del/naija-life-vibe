import { Suspense, memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useThree } from "@react-three/fiber";
import { orbitLock } from "@/components/world/playerPos";
import { toast } from "sonner";
import * as THREE from "three";
import { Html, Line } from "@react-three/drei";
import { loadEdits, saveEdit, useEditor, edState, curvePts, landOutline, setPicked, setPinEdit, setMcRoadPts, setMcEdit, setSelPiece, snapPiece, hideUnder, draftAdd, setLastTap } from "@/lib/cityEditor";
import { pieceEnd } from "@/lib/bridgeCatalog";
import { EDGES } from "@/components/world/worldData";
import { HIDDEN_EDGES } from "@/components/world/roadHide";
import { nearestBuiltinRoad, michaelRoadPts, michaelRoadWidth as MC_W, setEditorBridgeRoutes } from "@/components/world/michaelCityLayout";
import { nearestOnLine, insertPinAt, resamplePts, type P } from "@/lib/roadTools";
import { bridgeSamples, landY, rebuildSurfaces, SKIRT, type Sample } from "@/lib/editGeo";
import { useGLTF } from "@react-three/drei";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { pieceById } from "@/lib/bridgeCatalog";
import { PlayerAvatar3D, avatarUrlFor } from "@/components/game/PlayerAvatar3D";

/** Admin-made roads, cars, NPCs and construction sites (City Editor). Everyone sees them; only admins can change them. */
export function CityEditorLayer({ cityId, surfaceY, renderCar }: { cityId: string; surfaceY: (x: number, z: number) => number; renderCar: (color: string) => ReactNode }) {
  const ed = useEditor();
  useEffect(() => { void loadEdits(cityId); const t = window.setInterval(() => void loadEdits(cityId), 45000); return () => window.clearInterval(t); }, [cityId]);
  useEffect(() => { rebuildSurfaces(ed.edits, surfaceY); return () => rebuildSurfaces([], surfaceY); }, [ed.edits, surfaceY]);
  // admin-built bridges become part of the road network so rides, taxis and the GPS route over them
  useEffect(() => {
    setEditorBridgeRoutes(ed.edits.filter(e => e.kind === "bridge").map(e => bridgeSamples(e.data ?? {}, surfaceY).map(p => [p.x, p.z] as [number, number])));
    return () => setEditorBridgeRoutes([]);
  }, [ed.edits, surfaceY]);
  return <group>
    {ed.edits.map(e => {
      const d = e.data ?? {};
      if (e.kind === "road") return <PlacedRoad key={e.id} d={d} surfaceY={surfaceY} />;
      if (e.kind === "land") return <Land key={e.id} d={d} surfaceY={surfaceY} />;
      if (e.kind === "bridge") return <Bridge key={e.id} d={d} surfaceY={surfaceY} />;
      if (e.kind === "model") return <Suspense key={e.id} fallback={null}><Piece d={d} surfaceY={surfaceY} /></Suspense>;
      if (e.kind === "car") return <group key={e.id} position={[Number(d.x), surfaceY(Number(d.x), Number(d.z)) + .1, Number(d.z)]} rotation={[0, Number(d.yaw) || 0, 0]}>{renderCar(String(d.color || "#d9d9d4"))}</group>;
      if (e.kind === "npc") return <group key={e.id} position={[Number(d.x), surfaceY(Number(d.x), Number(d.z)), Number(d.z)]} rotation={[0, Number(d.yaw) || 0, 0]}>
        <Suspense fallback={null}><PlayerAvatar3D url={avatarUrlFor(d.gender)} gender={d.gender} name={String(d.name || "Citizen")} animation="idle" scale={.85} style={{ skin: d.skin, shirt: d.shirt || "#3b6ea5" }} /></Suspense></group>;
      if (e.kind === "construction") return <Site key={e.id} d={d} y={surfaceY(Number(d.x), Number(d.z))} />;
      return null;
    })}
    {ed.edits.filter(e => e.id === ed.pinEdit).map(e => <PinHandles key={e.id} edit={e} cityId={cityId} surfaceY={surfaceY} />)}
    {ed.admin && ed.selPiece && ed.edits.filter(e => e.id === ed.selPiece && e.kind === "model").map(e => <PieceHandles key={e.id} edit={e} cityId={cityId} surfaceY={surfaceY} />)}
    {ed.admin && ed.mcEdit !== null && <McPins i={ed.mcEdit} v={ed.v} cityId={cityId} surfaceY={surfaceY} />}
    {ed.admin && ed.roadPick && <RoadPicker cityId={cityId} surfaceY={surfaceY} />}
    {ed.admin && ed.tapAdd && <TapAdd surfaceY={surfaceY} />}
    {ed.draft.length > 0 && <>{ed.draft.map((p, i) => <mesh key={i} position={[p[0], surfaceY(p[0], p[1]) + .5, p[1]]}><sphereGeometry args={[.6, 10, 8]} /><meshBasicMaterial color="#fbbf24" /></mesh>)}
      {ed.draft.length > 1 && <AdminRoad pts={ed.curveDraft ? curvePts(ed.draft) : ed.draft} w={6} surfaceY={surfaceY} ghost />}</>}
  </group>;
}

/** A saved road. The curved outline is computed once per edit; building it inline made a new array every render, so every road's mesh was rebuilt on every UI change (the stutter/hang). */
const PlacedRoad = memo(function PlacedRoad({ d, surfaceY }: { d: any; surfaceY: (x: number, z: number) => number }) {
  const pts = useMemo(() => (d.curve ? curvePts(d.pts ?? []) : d.pts ?? []) as [number, number][], [d.curve, d.pts]);
  return <AdminRoad pts={pts} w={Number(d.w) || 8} surfaceY={surfaceY} />;
});

function AdminRoad({ pts, w, surfaceY, ghost }: { pts: [number, number][]; w: number; surfaceY: (x: number, z: number) => number; ghost?: boolean }) {
  const geos = useMemo(() => {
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
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    // dashed centre line (3 m dash, 4.5 m gap) like the built-in roads
    let dash: THREE.BufferGeometry | null = null;
    if (!ghost && w >= 5) {
      const D: { x: number; z: number; tx: number; tz: number; s: number }[] = []; let acc = 0;
      for (let i = 1; i < P.length; i++) { const a = P[i - 1]!, b = P[i]!, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = Math.max(1, Math.ceil(L / 1.5)); for (let k = i === 1 ? 0 : 1; k <= n; k++) D.push({ x: a[0] + (b[0] - a[0]) * k / n, z: a[1] + (b[1] - a[1]) * k / n, tx: (b[0] - a[0]) / L, tz: (b[1] - a[1]) / L, s: acc + L * k / n }); acc += L; }
      const dp: number[] = [], di: number[] = [], hw = .13, period = 7.5, len = 3;
      for (let i = 1; i < D.length; i++) {
        const p0 = D[i - 1]!, p1 = D[i]!, m = (p0.s + p1.s) / 2 + 2; if (m % period > len || p1.s < 2 || p1.s > acc - 2) continue;
        const k = dp.length / 3;
        for (const q of [p0, p1]) { const y = surfaceY(q.x, q.z) + .12; dp.push(q.x - q.tz * hw, y, q.z + q.tx * hw, q.x + q.tz * hw, y, q.z - q.tx * hw); }
        di.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
      if (dp.length) { dash = new THREE.BufferGeometry(); dash.setAttribute("position", new THREE.Float32BufferAttribute(dp, 3)); dash.setIndex(di); dash.computeVertexNormals(); }
    }
    return { g, dash };
  }, [pts, w, surfaceY, ghost]);
  useEffect(() => () => { geos?.g.dispose(); geos?.dash?.dispose(); }, [geos]);
  if (!geos) return null;
  return <group>
    <mesh geometry={geos.g} receiveShadow><meshStandardMaterial color={ghost ? "#fbbf24" : "#3a3d42"} roughness={.95} transparent={!!ghost} opacity={ghost ? .5 : 1} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} /></mesh>
    {geos.dash && <mesh geometry={geos.dash}><meshStandardMaterial color="#f4f1e6" roughness={.9} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-3} /></mesh>}
  </group>;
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

const LABEL_STYLE = { whiteSpace: "nowrap", background: "rgba(14,50,34,.9)", color: "#f2d98a", font: "900 12px system-ui", padding: "2px 8px", borderRadius: 6 } as const;
function noiseTex(base: string, kind: string) {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!; g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  const col = new THREE.Color(base);
  for (let i = 0; i < 900; i++) { const k = .85 + Math.random() * .3, r = kind === "grass" ? 1 + Math.random() * 1.6 : 1 + Math.random() * 2.2; g.fillStyle = "#" + col.clone().multiplyScalar(k).getHexString() + "cc"; g.fillRect(Math.random() * 128, Math.random() * 128, kind === "grass" ? 1 : r, r); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export const LAND_KINDS: Record<string, { label: string; color: string; kind: string }> = { grass: { label: "Grass", color: "#6f9f4a", kind: "grass" }, sand: { label: "Sand", color: "#d8c28a", kind: "sand" }, soil: { label: "Soil", color: "#8a6a4a", kind: "soil" }, concrete: { label: "Concrete", color: "#a9a9a4", kind: "concrete" }, park: { label: "Park", color: "#4f8f45", kind: "grass" } };

function Land({ d, surfaceY }: { d: any; surfaceY: (x: number, z: number) => number }) {
  const o = useMemo(() => landOutline(d), [d]);
  const spec = LAND_KINDS[String(d.surface || "grass")] ?? LAND_KINDS["grass"]!;
  const tex = useMemo(() => { const t = noiseTex(spec.color, spec.kind); t.repeat.set(1 / 5, 1 / 5); return t; }, [spec.color, spec.kind]);
  const { top, skirt, y, cx, cz } = useMemo(() => {
    if (o.length < 3) return { top: null, skirt: null, y: 0, cx: 0, cz: 0 };
    const cx = o.reduce((a, p) => a + p[0], 0) / o.length, cz = o.reduce((a, p) => a + p[1], 0) / o.length, y = landY(d, o, surfaceY);
    const top = new THREE.ShapeGeometry(new THREE.Shape(o.map(p => new THREE.Vector2(p[0], -p[1]))));
    top.rotateX(-Math.PI / 2); // x stays, shape y (-z) becomes z
    const uv = top.getAttribute("uv"), pos = top.getAttribute("position"); for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i), pos.getZ(i));
    // sloping embankment so the land blends into the ground instead of floating as a slab
    let area = 0; for (let i = 0; i < o.length; i++) { const a = o[i]!, b = o[(i + 1) % o.length]!; area += a[0] * b[1] - b[0] * a[1]; }
    const sg = area > 0 ? 1 : -1, P: number[] = [], I: number[] = [];
    for (let i = 0; i < o.length; i++) {
      const a = o[i]!, b = o[(i + 1) % o.length]!, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = sg * dz / l * SKIRT, nz = -sg * dx / l * SKIRT;
      const ga = Math.min(y, surfaceY(a[0] + nx, a[1] + nz)) - .05, gb = Math.min(y, surfaceY(b[0] + nx, b[1] + nz)) - .05, k = P.length / 3;
      P.push(a[0], y, a[1], b[0], y, b[1], a[0] + nx, ga, a[1] + nz, b[0] + nx, gb, b[1] + nz); I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
    const skirt = new THREE.BufferGeometry(); skirt.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); skirt.setIndex(I); skirt.computeVertexNormals();
    return { top, skirt, y, cx, cz };
  }, [o, d, surfaceY]);
  if (!top) return null;
  return <group>
    <mesh geometry={top} position={[0, y, 0]} receiveShadow><meshStandardMaterial map={tex} roughness={1} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-2} /></mesh>
    {skirt && <mesh geometry={skirt} receiveShadow><meshStandardMaterial color={spec.kind === "concrete" ? "#8d8d88" : "#7a5f43"} roughness={1} side={THREE.DoubleSide} /></mesh>}
    {d.name && <Html position={[cx, y + 3, cz]} center distanceFactor={40} style={{ pointerEvents: "none" }}><div style={LABEL_STYLE}>📍 {String(d.name)}</div></Html>}
  </group>;
}

/** Sweep a box (lateral lat0..lat1, height y0..y1 relative to the centre line) along the sampled path. */
function sweepBox(S: Sample[], lat0: number, lat1: number, y0: number, y1: number) {
  const P: number[] = [], I: number[] = [], prof: [number, number][] = [[lat0, y1], [lat1, y1], [lat1, y0], [lat0, y0]];
  S.forEach(s => { const nx = -s.tz, nz = s.tx; prof.forEach(([l, h]) => P.push(s.x + nx * l, s.y + h, s.z + nz * l)); });
  for (let i = 1; i < S.length; i++) for (let f = 0; f < 4; f++) { const a = (i - 1) * 4 + f, b = (i - 1) * 4 + (f + 1) % 4, c = i * 4 + f, e = i * 4 + (f + 1) % 4; I.push(a, c, b, b, c, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

function Bridge({ d, surfaceY }: { d: any; surfaceY: (x: number, z: number) => number }) {
  const S = useMemo(() => bridgeSamples(d, surfaceY), [d, surfaceY]);
  const w = Number(d.w) || 8, g = useMemo(() => S.length < 2 ? null : ({
    deck: sweepBox(S, -w / 2, w / 2, -.5, 0), railL: sweepBox(S, -w / 2, -w / 2 + .3, 0, 1), railR: sweepBox(S, w / 2 - .3, w / 2, 0, 1), line: sweepBox(S, -.07, .07, 0, .02),
  }), [S, w]);
  if (!g) return null;
  const piers = S.filter((_, i) => i % 6 === 3 && i > 3 && i < S.length - 3).map(s => ({ s, base: surfaceY(s.x, s.z) - 2 })).filter(p => p.s.y - .5 - p.base > 1.2);
  const mid = S[Math.floor(S.length / 2)]!;
  return <group>
    <mesh geometry={g.deck} castShadow receiveShadow><meshStandardMaterial color="#3a3d42" roughness={.9} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={g.railL} castShadow><meshStandardMaterial color="#c9c9c4" side={THREE.DoubleSide} /></mesh>
    <mesh geometry={g.railR} castShadow><meshStandardMaterial color="#c9c9c4" side={THREE.DoubleSide} /></mesh>
    <mesh geometry={g.line}><meshBasicMaterial color="#f2d94a" /></mesh>
    {piers.map((p, i) => <mesh key={i} position={[p.s.x, (p.s.y - .5 + p.base) / 2, p.s.z]} rotation={[0, Math.atan2(p.s.tx, p.s.tz), 0]} castShadow><boxGeometry args={[w * .5, p.s.y - .5 - p.base, 1.4]} /><meshStandardMaterial color="#9a9a94" /></mesh>)}
    {d.name && <Html position={[mid.x, mid.y + 3, mid.z]} center distanceFactor={40} style={{ pointerEvents: "none" }}><div style={LABEL_STYLE}>🌉 {String(d.name)}</div></Html>}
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
    {d.name && <Html position={[0, (p.size[1] + 2), 0]} center distanceFactor={40} style={{ pointerEvents: "none" }}><div style={LABEL_STYLE}>🌉 {String(d.name)}</div></Html>}
  </group>;
}

/**
 * The skeleton of a placed road / land / bridge: every control point is a pin the admin can drag along the ground (like pulling a point on a 3D
 * sketch). Cyan pins halfway along each segment add a new pin when dragged; double-tap a pin to remove it. With "Curve" on, the road bends smoothly
 * through the pins, so moving one pin reshapes the curve. Released pins are saved for everyone.
 */
function PinHandles({ edit, cityId, surfaceY, onSave }: { edit: { id: string; kind: any; data: any }; cityId: string; surfaceY: (x: number, z: number) => number; onSave?: (p: [number, number][]) => void }) {
  const { gl, camera, raycaster } = useThree();
  const [pts, setPts] = useState<[number, number][]>(() => (edit.data.pts ?? []).map((p: number[]) => [p[0]!, p[1]!] as [number, number]));
  const live = useRef(pts); live.current = pts;
  const drag = useRef<number | null>(null);
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  useEffect(() => { if (drag.current === null) setPts((edit.data.pts ?? []).map((p: number[]) => [p[0]!, p[1]!] as [number, number])); }, [edit]);
  const save = (p: [number, number][]) => { if (onSave) { onSave(p); return; } if (edit.kind === "road" && cityId !== "michael_city") void hideUnder(edit.data.curve ? curvePts(p) : p, Number(edit.data.w) || 8).then(n => { if (n) toast.message(n + " old road piece(s) under it removed; reload to see"); }).catch(() => undefined); void saveEdit(edit.kind, { ...edit.data, pts: p.map(q => [+q[0].toFixed(2), +q[1].toFixed(2)]) }, cityId, edit.id).catch((e: Error) => toast.error(e.message)); };
  const ground = (ev: PointerEvent) => {
    const r = gl.domElement.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), camera);
    const v = new THREE.Vector3(); return raycaster.ray.intersectPlane(plane, v) ? v : null;
  };
  const begin = (i: number) => {
    drag.current = i; orbitLock.on = true; plane.constant = -(surfaceY(live.current[i]![0], live.current[i]![1]) + .6);
    let raf = 0, last: PointerEvent | null = null;
    const move = (ev: PointerEvent) => { last = ev; if (raf) return; raf = requestAnimationFrame(() => { raf = 0; const h = last && ground(last); if (h && drag.current !== null) setPts(old => old.map((q, k) => k === drag.current ? [h.x, h.z] as [number, number] : q)); }); };
    const up = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; const h = last && ground(last); if (h && drag.current !== null) live.current = live.current.map((q, k) => k === drag.current ? [h.x, h.z] as [number, number] : q); } window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); drag.current = null; window.setTimeout(() => { orbitLock.on = false; }, 50); save(live.current); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
  };
  const addAt = (i: number) => { const a = live.current[i]!, b = live.current[i + 1]!; const n = [...live.current.slice(0, i + 1), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as [number, number], ...live.current.slice(i + 1)]; live.current = n; setPts(n); begin(i + 1); };
  const remove = (i: number) => { if (live.current.length <= 2) { toast.error("A road needs at least 2 pins."); return; } const n = live.current.filter((_, k) => k !== i); setPts(n); save(n); };
  const skeleton = useMemo(() => pts.map(p => new THREE.Vector3(p[0], surfaceY(p[0], p[1]) + .6, p[1])), [pts, surfaceY]);
  const preview = edit.data.curve && edit.kind !== "land" ? curvePts(pts) : pts;
  return <group>
    {pts.length > 1 && edit.kind === "road" && <AdminRoad pts={preview} w={Number(edit.data.w) || 8} surfaceY={surfaceY} ghost />}
    {skeleton.length > 1 && <Line points={skeleton} color="#fbbf24" lineWidth={2} depthTest={false} renderOrder={998} />}
    {pts.slice(0, -1).map((a, i) => { const b = pts[i + 1]!; return <mesh key={"m" + i} position={[(a[0] + b[0]) / 2, surfaceY((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) + .6, (a[1] + b[1]) / 2]} renderOrder={999}
      onPointerDown={e => { e.stopPropagation(); addAt(i); }}><sphereGeometry args={[.7, 10, 8]} /><meshBasicMaterial color="#22d3ee" depthTest={false} transparent opacity={.85} /></mesh>; })}
    {pts.map((p, i) => <mesh key={i} position={[p[0], surfaceY(p[0], p[1]) + .6, p[1]]} renderOrder={1000}
      onPointerDown={e => { e.stopPropagation(); begin(i); }} onDoubleClick={e => { e.stopPropagation(); remove(i); }}>
      <sphereGeometry args={[1.3, 14, 10]} /><meshBasicMaterial color={i === 0 ? "#34d399" : i === pts.length - 1 ? "#f87171" : "#fbbf24"} depthTest={false} /></mesh>)}
  </group>;
}

/** Tap-to-select: while "Tap a road" is on, a tap on the ground picks the nearest road (admin-made, built-in Oasis, or built-in Oasis City). */
function RoadPicker({ cityId, surfaceY }: { cityId: string; surfaceY: (x: number, z: number) => number }) {
  const ed = useEditor();
  const pick = (x: number, z: number) => {
    // a tap right on the road being edited adds a pin there, so any stretch can be reached
    if (edState.mcEdit !== null) {
      const cur = (michaelRoadPts(edState.mcEdit) ?? []) as P[];
      if (cur.length > 1 && nearestOnLine(cur, x, z).d < 6) { void setMcRoadPts(edState.mcEdit, insertPinAt(cur, x, z)).catch((e: Error) => toast.error(e.message)); return; }
    }
    const ped = edState.edits.find(e => e.id === edState.pinEdit && e.kind === "road");
    if (ped && (ped.data.pts?.length ?? 0) > 1 && !ped.data.curve && nearestOnLine(ped.data.pts, x, z).d < 6) {
      void saveEdit("road", { ...ped.data, pts: insertPinAt(ped.data.pts, x, z).map(q => [+q[0].toFixed(2), +q[1].toFixed(2)]) }, cityId, ped.id).catch((e: Error) => toast.error(e.message)); return;
    }
    let best: { d: number; run: () => void } | null = null;
    for (const e of edState.edits) if (e.kind === "model") {
      const en = pieceEnd({ ...e.data, piece: e.data.piece }); if (!en) continue;
      const d = nearestOnLine([[Number(e.data.x), Number(e.data.z)], [en.x, en.z]], x, z).d - Math.max(3, 4 * (Number(e.data.sw) || 1));
      if (!best || d < best.d) best = { d, run: () => { setPicked(null); setMcEdit(null); setSelPiece(e.id); toast.success("Piece selected: drag the blue dot to move it, the orange dot to turn it; it snaps to other pieces"); } };
    }
    for (const e of edState.edits) if (e.kind === "road" && (e.data.pts?.length ?? 0) > 1) {
      const n = nearestOnLine(e.data.curve ? curvePts(e.data.pts) : e.data.pts, x, z), d = n.d - (Number(e.data.w) || 8) / 2;
      if (!best || d < best.d) best = { d, run: () => { setPicked(null); if (edState.pinEdit !== e.id) setPinEdit(e.id); toast.success("Road selected: drag its pins"); } };
    }
    if (cityId !== "michael_city") for (const e of EDGES) {
      if (HIDDEN_EDGES.has(e.id) || e.kind === "bridge" || e.kind === "flyover") continue;
      const d = nearestOnLine(e.pts, x, z).d - e.width / 2;
      if (!best || d < best.d) best = { d, run: () => { setPinEdit(null); setPicked({ kind: "edge", id: e.id }); } };
    } else { const h = nearestBuiltinRoad(x, z); if (h && (!best || h.d < best.d)) best = { d: h.d, run: () => { setPinEdit(null); setPicked({ kind: "mc", i: h.i }); const pts = (michaelRoadPts(h.i) ?? []) as P[]; let mx = 0; for (let k = 1; k < pts.length; k++) mx = Math.max(mx, Math.hypot(pts[k]![0] - pts[k - 1]![0], pts[k]![1] - pts[k - 1]![1])); if (pts.length > 1 && mx > 16) void setMcRoadPts(h.i, resamplePts(pts, 12)).catch(() => undefined); setMcEdit(h.i); toast.success("Road selected: drag the pins, tap the line to add one"); } }; }
    if (best && best.d < 12) best.run(); else toast.message("No road near that spot");
  };
  const picked = ed.picked;
  const edge = picked?.kind === "edge" ? EDGES.find(e => e.id === picked.id) : null;
  const mc = ed.picked?.kind === "mc" ? michaelRoadPts(ed.picked.i) : null;
  const line = edge ? edge.pts : mc;
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .05, 0]} onClick={e => { e.stopPropagation(); pick(e.point.x, e.point.z); }} renderOrder={5}>
      <planeGeometry args={[6000, 6000]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    {line && line.length > 1 && <Line points={line.map(p => new THREE.Vector3(p[0], surfaceY(p[0], p[1]) + .9, p[1]))} color="#22d3ee" lineWidth={4} depthTest={false} renderOrder={997} />}
  </group>;
}

/** Pins on a built-in Oasis City road. Edits the road's own points, so junction links, traffic and collision follow. */
function McPins({ i, v, cityId, surfaceY }: { i: number; v: number; cityId: string; surfaceY: (x: number, z: number) => number }) {
  const edit = useMemo(() => ({ id: "mc" + i, kind: "road", data: { pts: michaelRoadPts(i) ?? [], w: MC_W(i), curve: false } }), [i, v]); // eslint-disable-line react-hooks/exhaustive-deps
  return <PinHandles key={"mc" + i} edit={edit} cityId={cityId} surfaceY={surfaceY} onSave={p => void setMcRoadPts(i, p).catch((e: Error) => toast.error(e.message))} />;
}

/** Handles on a selected kit piece: blue dot moves it (snapping to the end of a neighbouring piece), orange dot turns it. Saved when released. */
function PieceHandles({ edit, cityId, surfaceY }: { edit: { id: string; kind: any; data: any }; cityId: string; surfaceY: (x: number, z: number) => number }) {
  const { gl, camera, raycaster } = useThree();
  const [st, setSt] = useState({ x: Number(edit.data.x), z: Number(edit.data.z), yaw: Number(edit.data.yaw) || 0 });
  const live = useRef(st); live.current = st;
  const busy = useRef(false);
  useEffect(() => { if (!busy.current) setSt({ x: Number(edit.data.x), z: Number(edit.data.z), yaw: Number(edit.data.yaw) || 0 }); }, [edit]);
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  const ground = (ev: PointerEvent) => { const r = gl.domElement.getBoundingClientRect(); raycaster.setFromCamera(new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), camera); const v = new THREE.Vector3(); return raycaster.ray.intersectPlane(plane, v) ? v : null; };
  const begin = (mode: "move" | "turn") => {
    busy.current = true; orbitLock.on = true; plane.constant = -(surfaceY(live.current.x, live.current.z) + .8);
    let raf = 0, last: PointerEvent | null = null;
    const apply = () => {
      const h = last && ground(last); if (!h) return;
      if (mode === "move") { const sn = snapPiece(edit.id, { ...edit.data, x: h.x, z: h.z, yaw: live.current.yaw }, edState.edits); setSt(o => sn ? { x: sn.x, z: sn.z, yaw: sn.yaw } : { ...o, x: h.x, z: h.z }); }
      else setSt(o => ({ ...o, yaw: Math.atan2(-(h.z - o.z), h.x - o.x) }));
    };
    const move = (ev: PointerEvent) => { last = ev; if (!raf) raf = requestAnimationFrame(() => { raf = 0; apply(); }); };
    const up = () => {
      if (raf) { cancelAnimationFrame(raf); raf = 0; } apply();
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
      window.setTimeout(() => { orbitLock.on = false; busy.current = false; }, 50);
      const v = live.current, d = { ...edit.data, x: +v.x.toFixed(2), z: +v.z.toFixed(2), yaw: +v.yaw.toFixed(4) };
      void saveEdit("model", d, cityId, edit.id).catch((e: Error) => toast.error(e.message));
      if (cityId !== "michael_city") { const en = pieceEnd(d); if (en) void hideUnder([[d.x, d.z], [en.x, en.z]], 6 * (Number(d.sw) || 1)).catch(() => undefined); }
    };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
  };
  const en = pieceEnd({ ...edit.data, x: st.x, z: st.z, yaw: st.yaw });
  const y0 = surfaceY(st.x, st.z) + .8, fx = st.x + Math.cos(st.yaw) * 7, fz = st.z - Math.sin(st.yaw) * 7;
  return <group>
    <Line points={[new THREE.Vector3(st.x, y0, st.z), new THREE.Vector3(en ? en.x : fx, y0, en ? en.z : fz)]} color="#22d3ee" lineWidth={3} depthTest={false} renderOrder={998} />
    <mesh position={[st.x, y0, st.z]} renderOrder={1000} onPointerDown={e => { e.stopPropagation(); begin("move"); }}><sphereGeometry args={[1.5, 14, 10]} /><meshBasicMaterial color="#22d3ee" depthTest={false} /></mesh>
    <mesh position={[fx, y0, fz]} renderOrder={1000} onPointerDown={e => { e.stopPropagation(); begin("turn"); }}><sphereGeometry args={[1.2, 14, 10]} /><meshBasicMaterial color="#fb923c" depthTest={false} /></mesh>
    {en && <mesh position={[en.x, y0, en.z]} renderOrder={1000}><sphereGeometry args={[.9, 12, 8]} /><meshBasicMaterial color="#f87171" depthTest={false} /></mesh>}
  </group>;
}

/** Admin tap mode: from the overview camera, tap the ground to drop a build point (or mark the spot the next "Place here" uses). */
function TapAdd({ surfaceY }: { surfaceY: (x: number, z: number) => number }) {
  const ed = useEditor();
  const at = ed.lastTap;
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .05, 0]} renderOrder={4}
      onClick={e => { e.stopPropagation(); const x = +e.point.x.toFixed(2), z = +e.point.z.toFixed(2); setLastTap([x, z]); draftAdd([x, z]); }}>
      <planeGeometry args={[6000, 6000]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    {at && <group position={[at[0], surfaceY(at[0], at[1]) + .3, at[1]]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.4, 2, 28]} /><meshBasicMaterial color="#22d3ee" depthTest={false} transparent opacity={.95} /></mesh>
      <mesh position={[0, 1.2, 0]}><coneGeometry args={[.7, 2, 12]} /><meshBasicMaterial color="#22d3ee" depthTest={false} /></mesh></group>}
  </group>;
}
