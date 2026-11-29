// Michael City roads rebuilt from the supplied "Road Bits" tile set (straight, junction, T-split, crossing).
// Tiles are instanced on top of the plain asphalt strip, which stays underneath to hide gaps on tight bends.
import { useEffect, useMemo, useRef } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { EDGES, NODES, edgeY, type Edge, type RNode } from "@/components/world/worldData";
import { HIDDEN_EDGES } from "@/components/world/roadHide";
import { polyAt } from "@/components/world/geom";

export const ROAD_TILES_URL = "/models/roads/road_bits.glb";
const LIFT = 0.075;           // above the baked asphalt (ROAD_Y .04) and its markings
const OVER = 1.03;            // tiles overlap slightly so bends never show seams

type Piece = { m: THREE.Matrix4 };
type Kind = "road_straight" | "road_straight_crossing" | "road_junction" | "road_tsplit";

function tileMatrix(x: number, y: number, z: number, yaw: number, k: number, sy = k) {
  const m = new THREE.Matrix4();
  m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(k, sy, k));
  return m;
}

/** Walks every road and returns where each tile type goes. */
export function planRoadTiles() {
  const out: Record<Kind, Piece[]> = { road_straight: [], road_straight_crossing: [], road_junction: [], road_tsplit: [] };
  const flat = (e: Edge) => !HIDDEN_EDGES.has(e.id) && e.kind !== "bridge" && e.kind !== "flyover" && e.kind !== "dirt";
  for (const e of EDGES) {
    if (!flat(e)) continue;
    const k = (e.width + 0.3) / 2;        // tile is 2 m wide
    const len = 2 * k * OVER, s0 = e.trimA, s1 = e.poly.len - e.trimB, span = s1 - s0;
    if (span < len * 0.6) continue;
    const n = Math.max(1, Math.round(span / (2 * k)));
    const step = span / n;
    for (let i = 0; i < n; i++) {
      const s = s0 + (i + 0.5) * step, a = polyAt(e.poly, s);
      const kk = (step * OVER) / 2;       // stretch a little so n tiles exactly fill the span
      out.road_straight.push({ m: tileMatrix(a.x, edgeY(e, s) + LIFT, a.z, Math.atan2(a.tx, a.tz), k).multiply(new THREE.Matrix4().makeScale(1, 1, kk / k)) });
    }
  }
  for (const nd of Object.values(NODES) as RNode[]) {
    if (nd.kind === "ring" || nd.edges.length < 3) continue;
    const es = nd.edges.map(id => EDGES.find(q => q.id === id)!).filter(e => e && flat(e));
    if (es.length < 3) continue;
    const dirs = es.map(e => {
      const atA = e.a === nd.id, a = polyAt(e.poly, atA ? Math.min(6, e.poly.len) : Math.max(0, e.poly.len - 6));
      const dx = a.x - nd.x, dz = a.z - nd.z, l = Math.hypot(dx, dz) || 1;
      return [dx / l, dz / l] as [number, number];
    });
    const w = Math.max(...es.map(e => e.width)), k = (w + 0.6) / 2, y = LIFT + 0.004;
    if (es.length >= 4) { out.road_junction.push({ m: tileMatrix(nd.x, y, nd.z, 0, k) }); continue; }
    // T: the two most opposite roads form the bar, the third is the stem (tile stem points +x, bar runs along z)
    let best = 0, bi = 0, bj = 1;
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { const d = -(dirs[i]![0] * dirs[j]![0] + dirs[i]![1] * dirs[j]![1]); if (d > best) { best = d; bi = i; bj = j; } }
    const st = dirs[[0, 1, 2].find(q => q !== bi && q !== bj)!]!;
    out.road_tsplit.push({ m: tileMatrix(nd.x, y, nd.z, Math.atan2(-st[1], st[0]), k) });
    void bj;
  }
  return out;
}

function Layer({ geo, mat, pieces }: { geo: THREE.BufferGeometry; mat: THREE.Material; pieces: Piece[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const im = ref.current; if (!im) return;
    pieces.forEach((p, i) => im.setMatrixAt(i, p.m));
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
  }, [pieces]);
  if (!pieces.length) return null;
  return <instancedMesh ref={ref} args={[geo, mat, pieces.length]} receiveShadow frustumCulled={false} />;
}

export default function OasisRoadTiles() {
  const gltf = useGLTF(ROAD_TILES_URL);
  const plan = useMemo(planRoadTiles, []);
  const parts = useMemo(() => {
    const r: Partial<Record<Kind, { geo: THREE.BufferGeometry; mat: THREE.Material }>> = {};
    gltf.scene.traverse(o => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || !(mesh.name in plan)) return;
      // keep the tile's own rotation + scale (raw mesh is a 0.02 m plane scaled x100), drop its position in the sample sheet
      const geo = mesh.geometry.clone();
      geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(), mesh.quaternion, mesh.scale));
      const mat = (Array.isArray(mesh.material) ? mesh.material[0]! : mesh.material).clone();
      (mat as THREE.MeshStandardMaterial).roughness = 0.9; (mat as THREE.MeshStandardMaterial).metalness = 0;
      (mat as THREE.MeshStandardMaterial).polygonOffset = true; (mat as THREE.MeshStandardMaterial).polygonOffsetFactor = -2;
      r[mesh.name as Kind] = { geo, mat };
    });
    return r;
  }, [gltf, plan]);
  return <group>{(Object.keys(plan) as Kind[]).map(k => parts[k] ? <Layer key={k} geo={parts[k]!.geo} mat={parts[k]!.mat} pieces={plan[k]} /> : null)}</group>;
}
