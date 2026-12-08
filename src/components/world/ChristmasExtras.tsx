import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { loadSettings } from "@/lib/phoneApps";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { COLORS, rnd } from "@/components/world/ChristmasLayer";
import { COMPOUNDS, ESTATE_FENCE } from "@/components/world/islands";
import { MICHAEL_LANDMARKS, MC_ROADS, landmarkAt, michaelBlockBuildings, michaelCanStand, michaelGroundY, michaelRoadClearance, michaelWorldPoint } from "@/components/world/michaelCityLayout";

export type P = { x: number; y: number; z: number; c?: number };
export type It = { x: number; y: number; z: number; sx: number; sy: number; sz: number; ry?: number; c?: string };
const SNOW = "#f6f9fc";
/** Models whose plot is open ground (no main building to put a roof on). */
export const OPEN_MODELS = new Set<string>(["casino", "campus", "high_court", "market", "food_stalls", "black_market", "park", "beach", "island", "estates", "residential", "roundabout", "seaport", "police_station", "stadium", "airport", "polling", "market_square", "market_part", "busstop", "carpark"]);

/** Instanced shapes (snow piles, bows, gifts...). */
export function Inst({ items, geo = "box", color = SNOW, rough = 1, emissive, tone = true }: { items: It[]; geo?: "box" | "sphere" | "cone" | "cyl" | "oct"; color?: string; rough?: number; emissive?: number; tone?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const r = ref.current; if (!r) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
    items.forEach((it, i) => { q.setFromAxisAngle(up, it.ry ?? 0); m.compose(v.set(it.x, it.y, it.z), q, s.set(it.sx, it.sy, it.sz)); r.setMatrixAt(i, m); if (it.c) r.setColorAt(i, c.set(it.c)); });
    r.count = items.length; r.instanceMatrix.needsUpdate = true; if (r.instanceColor) r.instanceColor.needsUpdate = true;
  }, [items]);
  const n = Math.max(1, items.length);
  return <instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false} key={n}>
    {geo === "box" ? <boxGeometry args={[1, 1, 1]} /> : geo === "sphere" ? <sphereGeometry args={[1, 8, 6]} /> : geo === "cone" ? <coneGeometry args={[1, 1, 8]} /> : geo === "cyl" ? <cylinderGeometry args={[1, 1, 1, 14]} /> : <octahedronGeometry args={[1, 0]} />}
    <meshStandardMaterial color={color} roughness={rough} emissive={emissive ? color : "#000"} emissiveIntensity={emissive ?? 0} toneMapped={tone} />
  </instancedMesh>;
}

/** Twinkling coloured bulbs (four colours, each twinkles on its own phase). */
export function Bulbs({ pts, size = .13, night = 0 }: { pts: P[]; size?: number; night?: number }) {
  const groups = useMemo(() => COLORS.map((_, k) => pts.filter((p, i) => ((p.c ?? i) % COLORS.length) === k)), [pts]);
  const refs = [useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null)];
  const mats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const base = useMemo(() => COLORS.map(c => new THREE.Color(c)), []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    groups.forEach((g, k) => { const r = refs[k]!.current; if (!r) return; g.forEach((p, i) => { m.makeScale(size, size, size).setPosition(p.x, p.y, p.z); r.setMatrixAt(i, m); }); r.count = g.length; r.instanceMatrix.needsUpdate = true; });
  }, [groups, size]); // eslint-disable-line react-hooks/exhaustive-deps
  useFrame(({ clock }) => { const t = clock.elapsedTime; mats.current.forEach((mm, k) => { if (mm) mm.color.copy(base[k]!).multiplyScalar((.55 + .35 * night) * (.6 + .4 * Math.sin(t * 2.3 + k * 1.7)) + .35); });});
  return <>{groups.map((g, k) => <instancedMesh key={k + ":" + g.length} ref={refs[k]!} args={[undefined, undefined, Math.max(1, g.length)]} frustumCulled={false}><sphereGeometry args={[1, 6, 4]} /><meshBasicMaterial ref={el => { mats.current[k] = el; }} color={COLORS[k] ?? SNOW} toneMapped={false} /></instancedMesh>)}</>;
}

// ---------------------------------------------------------------------------------------------------
// The City Tower on the roundabout
// ---------------------------------------------------------------------------------------------------
export function XmasTower({ night, lite }: { night: number; lite: boolean }) {
  const [cx, cz] = useMemo(() => michaelWorldPoint(808 / 15.36, 431 / 10.24), []);
  const Y = .16, ST = 1.129;
  const D = useMemo(() => {
    const bulbs: P[] = [], gifts: It[] = [], snow: It[] = [];
    const dens = lite ? .6 : 1;
    // helix of lights climbing the shaft
    const n = Math.round(150 * dens);
    for (let i = 0; i < n; i++) { const t = i / (n - 1), a = t * Math.PI * 2 * 8, y = Y + 8.2 + t * 16.2; bulbs.push({ x: Math.cos(a) * 3, y, z: Math.sin(a) * 3, c: i }); }
    // rings on the gold bands (r + .45), the drum, the deck underside and the deck rim
    const ring = (r: number, y: number, k: number, off = 0) => { for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2 + off; bulbs.push({ x: Math.cos(a) * r, y: Y + y, z: Math.sin(a) * r, c: i + (y | 0) }); } };
    ring(2.75, 10.3, Math.round(22 * dens)); ring(2.45, 15.3, Math.round(20 * dens)); ring(2.15, 20.3, Math.round(18 * dens));
    ring(3.55, 7.9, Math.round(26 * dens)); ring(4.95, 25.55, Math.round(34 * dens)); ring(5.3, 27.9, Math.round(40 * dens)); ring(5.3, 28.5, Math.round(40 * dens), .08);
    // the lit "tree": strands from the spire down to the deck rim, and from under the deck down to the ground ring
    const S1 = 14, S2 = 20;
    for (let k = 0; k < S1; k++) { const a = k / S1 * Math.PI * 2; for (let j = 1; j <= Math.round(9 * dens); j++) { const t = j / Math.round(9 * dens), r = 5.3 * t, y = Y + 41 - 12.8 * t; bulbs.push({ x: Math.cos(a) * r, y, z: Math.sin(a) * r, c: k + j }); } }
    for (let k = 0; k < S2; k++) { const a = k / S2 * Math.PI * 2 + .1; for (let j = 0; j <= Math.round(13 * dens); j++) { const t = j / Math.round(13 * dens), r = 4.95 + 3.45 * t, y = Y + 25.3 - 24.4 * t; bulbs.push({ x: Math.cos(a) * r, y: y + .2, z: Math.sin(a) * r, c: k + j }); } }
    // gifts on the lawn around the foot
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2 + .2, r = 9.4 + (k % 3) * .6, s = .7 + rnd(k + 71) * .6; gifts.push({ x: Math.cos(a) * r, y: .6 + s / 2, z: Math.sin(a) * r * ST, sx: s, sy: s, sz: s, ry: a, c: COLORS[k % 4]! }); }
    // snow: steps, deck roof, cap, spire collar
    snow.push({ x: 0, y: Y + .95, z: 0, sx: 6.35, sy: .12, sz: 6.35 }, { x: 0, y: Y + 1.75, z: 0, sx: 5.05, sy: .1, sz: 5.05 }, { x: 0, y: Y + 28.33, z: 0, sx: 4.95, sy: .26, sz: 4.95 }, { x: 0, y: Y + 31.65, z: 0, sx: 1.1, sy: .26, sz: 1.1 }, { x: 0, y: Y + 8.1, z: 0, sx: 3.3, sy: .1, sz: 3.3 });
    return { bulbs, gifts, snow };
  }, [lite]);
  const star = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (star.current) { star.current.rotation.y = clock.elapsedTime * .8; star.current.scale.setScalar(1.05 + Math.sin(clock.elapsedTime * 2.2) * .12); } });
  return <group position={[cx, 0, cz]}>
    <Bulbs pts={D.bulbs} size={.17} night={night} />
    <Inst items={D.snow} geo="cyl" />
    <Inst items={D.gifts} geo="box" />
    {/* green garlands with red bows on the drum, the deck rim and the lowest gold band */}
    {([[3.65, 7.95], [5.45, 27.95], [2.5, 10.05]] as [number, number][]).map(([r, y], i) => <mesh key={i} position={[0, Y + y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[r, .2, 6, 48]} /><meshStandardMaterial color="#1f6b3a" roughness={.9} /></mesh>)}
    {Array.from({ length: 16 }, (_, k) => { const a = k / 16 * Math.PI * 2, r = 5.5; return <mesh key={k} position={[Math.cos(a) * r, Y + 27.95, Math.sin(a) * r]}><sphereGeometry args={[.34, 8, 6]} /><meshStandardMaterial color="#d62839" roughness={.5} /></mesh>; })}
    {Array.from({ length: 8 }, (_, k) => { const a = k / 8 * Math.PI * 2 + .2, r = 3.85; return <mesh key={k} position={[Math.cos(a) * r, Y + 7.95, Math.sin(a) * r]}><sphereGeometry args={[.28, 8, 6]} /><meshStandardMaterial color="#d62839" roughness={.5} /></mesh>; })}
    {/* a giant wreath on the shaft facing the avenue */}
    <mesh position={[0, Y + 17.5, 2.3]} rotation={[.12, 0, 0]}><torusGeometry args={[1.05, .28, 8, 24]} /><meshStandardMaterial color="#1f6b3a" roughness={.9} /></mesh>
    <mesh position={[0, Y + 16.35, 2.55]}><sphereGeometry args={[.32, 8, 6]} /><meshStandardMaterial color="#d62839" roughness={.5} /></mesh>
    {/* star on the spire */}
    <mesh ref={star} position={[0, Y + 42.4, 0]}><octahedronGeometry args={[1.1, 0]} /><meshBasicMaterial color="#ffe066" toneMapped={false} /></mesh>
    <pointLight position={[0, Y + 41, 0]} color="#ffd36b" intensity={.6 + night * 4} distance={46} decay={1.6} />
    <pointLight position={[0, Y + 6, 0]} color="#ff9d6b" intensity={night * 2.4} distance={30} decay={1.6} />
  </group>;
}

// ---------------------------------------------------------------------------------------------------
// Fences: walls of the compounds, estate and hospital
// ---------------------------------------------------------------------------------------------------
type Run = { x0: number; z0: number; x1: number; z1: number; top: number; gaps?: [number, number][] };
function runItems(runs: Run[], lite: boolean) {
  const bulbs: P[] = [], caps: It[] = [], bows: It[] = [];
  const per = lite ? 2.4 : 1.2;
  runs.forEach((r, ri) => {
    const L = Math.hypot(r.x1 - r.x0, r.z1 - r.z0); if (L < 1) return;
    const ux = (r.x1 - r.x0) / L, uz = (r.z1 - r.z0) / L, nx = -uz, nz = ux, ry = -Math.atan2(uz, ux), gaps = r.gaps ?? [];
    const inGap = (u: number, pad = 0) => gaps.some(([a, b]) => u > a - pad && u < b + pad);
    // snow capping the wall, in pieces so the gate gaps stay open
    const pieces = Math.max(1, Math.round(L / 6));
    for (let i = 0; i < pieces; i++) { const u0 = L * i / pieces, u1 = L * (i + 1) / pieces, um = (u0 + u1) / 2; if (inGap(um)) continue; caps.push({ x: r.x0 + ux * um, y: r.top + .07, z: r.z0 + uz * um, sx: (u1 - u0) * .5 + .02, sy: .09, sz: .42, ry }); }
    // swags of lights on both faces, a bow on each post
    const swag = 6;
    for (let u = .4; u < L - .2; u += per) {
      if (inGap(u)) continue;
      const f = (u % swag) / swag, y = r.top - .22 - Math.sin(f * Math.PI) * .55;
      for (const side of [-1, 1]) bulbs.push({ x: r.x0 + ux * u + nx * .34 * side, y, z: r.z0 + uz * u + nz * .34 * side, c: Math.round(u / per) + ri + (side > 0 ? 2 : 0) });
    }
    for (let u = 0; u <= L + .1; u += swag) { if (inGap(u, .2)) continue; for (const side of [-1, 1]) bows.push({ x: r.x0 + ux * Math.min(u, L) + nx * .36 * side, y: r.top - .2, z: r.z0 + uz * Math.min(u, L) + nz * .36 * side, sx: .2, sy: .2, sz: .2 }); }
  });
  return { bulbs, caps, bows };
}
function rect(x0: number, x1: number, z0: number, z1: number, top: number): Run[] {
  return [{ x0, z0, x1, z1: z0, top }, { x0, z0: z1, x1, z1, top }, { x0, z0, x1: x0, z1, top }, { x0: x1, z0, x1, z1, top }];
}
export function XmasFences({ night, lite }: { night: number; lite: boolean }) {
  const D = useMemo(() => {
    const runs: Run[] = [];
    for (const c of COMPOUNDS) {
      if (c.id === "casino" || c.id === "airport") continue;
      const F = c.fence, G = c.gate, pad = 20, gap: [number, number] = [G.at - G.w / 2 - pad, G.at + G.w / 2 + pad];
      const top = c.id === "gov" ? 2.5 : 2.75;
      const R = rect(F.x0, F.x1, F.z0, F.z1, top);
      // R[0]: north (z0) along x, R[1]: south (z1), R[2]: west (x0) along z, R[3]: east (x1) along z
      const idx = G.side === "N" ? 0 : G.side === "E" ? 3 : G.side === "W" ? 2 : 1;
      if (G.side === "N" || G.side === "E" || G.side === "W") R[idx]!.gaps = [[gap[0] - (idx < 2 ? F.x0 : F.z0), gap[1] - (idx < 2 ? F.x0 : F.z0)]];
      // government House's gate faces world -z (local +z), which is the compound's z0 side
      runs.push(...R);
    }
    // the estate
    { const F = ESTATE_FENCE, R = rect(F.x0, F.x1, F.z0, F.z1, 2.7); R[3]!.gaps = [[F.gateZ - F.gateW / 2 - 4 - F.z0, F.gateZ + F.gateW / 2 + 4 - F.z0]]; runs.push(...R); }
    // the hospital (local frame: width along x, front at +z)
    const h = MICHAEL_LANDMARKS.find(l => l.slug === "michael-hospital");
    if (h) {
      const sw = h.slotW, sd = h.slotD, fw = sw / 2 - .35, fy = sd / 2 - .5, bk = -sd / 2 + .4, ex = (sw - 2) / 2 - 3.75;
      const W = (a: number, b: number) => landmarkAt(h, a, b);
      const mk = (a: [number, number], b: [number, number], gaps?: [number, number][]): Run => { const p = W(...a), q = W(...b); return { x0: p[0], z0: p[1], x1: q[0], z1: q[1], top: 2.45, ...(gaps ? { gaps } : {}) }; };
      runs.push(mk([-fw, fy], [fw, fy], [[-4.6 + fw, 4.6 + fw], [ex - 2.2 + fw, ex + 2.2 + fw]]), mk([-fw, bk], [fw, bk]), mk([-fw, bk], [-fw, fy]), mk([fw, bk], [fw, fy]));
    }
    return runItems(runs, lite);
  }, [lite]);
  return <>
    <Bulbs pts={D.bulbs} size={.1} night={night} />
    <Inst items={D.caps} geo="box" />
    <Inst items={D.bows} geo="sphere" color="#d62839" rough={.5} />
  </>;
}

// ---------------------------------------------------------------------------------------------------
// Roadside snow banks, snow piled on block-building roofs, facade lights and door wreaths
// ---------------------------------------------------------------------------------------------------
export function XmasStreetSnow({ night, lite }: { night: number; lite: boolean }) {
  const D = useMemo(() => {
    const banks: It[] = [], drifts: It[] = [], roofs: It[] = [], bulbs: P[] = [], wreaths: { x: number; y: number; z: number; ry: number }[] = [], bows: It[] = [];
    // snow banks lining both kerbs
    const step = lite ? 15 : 8.5; let n = 0;
    MC_ROADS.forEach(r => {
      if (r.kind === "pier" || r.kind === "bridge") return;
      let acc = 2;
      for (let i = 1; i < r.pts.length; i++) {
        const a = r.pts[i - 1]!, b = r.pts[i]!, seg = Math.hypot(b[0] - a[0], b[1] - a[1]); if (seg < 1e-3) { continue; }
        const hx = (b[0] - a[0]) / seg, hz = (b[1] - a[1]) / seg, off = r.w / 2 + .55;
        while (acc < seg) {
          for (const side of [-1, 1]) {
            const x = a[0] + hx * acc - hz * off * side, z = a[1] + hz * acc + hx * off * side; n++;
            if (michaelRoadClearance(x, z) < .25 || !michaelCanStand(x, z, .2)) continue;
            const h = .22 + rnd(n) * .16;
            banks.push({ x, y: michaelGroundY(x, z) + .02, z, sx: step * .44 + rnd(n + 3) * 1.2, sy: h, sz: .5 + rnd(n + 7) * .22, ry: -Math.atan2(hz, hx) });
          }
          acc += step * (.9 + rnd(n + 11) * .2);
        }
        acc -= seg;
      }
    });
    // roofs of the block buildings: a snow blanket, drifts along the edges, lights on every third
    const bb = michaelBlockBuildings();
    bb.forEach((b, i) => {
      const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
      { const km = Math.max(2, Math.min(5, Math.round(b.w * b.d / 40))); for (let j = 0; j < km; j++) { const rx = .9 + rnd(i * 17 + j) * 1.2, rz = .9 + rnd(i * 19 + j + 3) * 1; roofs.push({ x: b.x + ((rnd(i * 23 + j + 5) - .5) * Math.max(0, b.w - rx * 2.4)) * c + ((rnd(i * 29 + j + 7) - .5) * Math.max(0, b.d - rz * 2.4)) * s, y: b.h + .04, z: b.z - ((rnd(i * 23 + j + 5) - .5) * Math.max(0, b.w - rx * 2.4)) * s + ((rnd(i * 29 + j + 7) - .5) * Math.max(0, b.d - rz * 2.4)) * c, sx: rx, sy: .2 + rnd(i + j) * .22, sz: rz, ry: b.yaw }); } }
      const W = (u: number, v: number): [number, number] => [b.x + u * c + v * s, b.z - u * s + v * c];
      const k = Math.max(2, Math.round(b.w / (lite ? 4 : 2.6)));
      for (let j = 0; j < k; j++) { const u = -b.w / 2 + b.w * (j + .5) / k; for (const v of [-b.d / 2 - .05, b.d / 2 + .05]) { const p = W(u, v); drifts.push({ x: p[0], y: b.h + .18, z: p[1], sx: b.w / k * .62, sy: .24 + rnd(i * 7 + j) * .18, sz: .5, ry: b.yaw }); } }
      if (i % 3 === 0) { const kk = Math.max(3, Math.round(b.w / 1.5)); for (let j = 0; j < kk; j++) { const u = -b.w / 2 + b.w * (j + .5) / kk, p = W(u, b.d / 2 + .25); bulbs.push({ x: p[0], y: b.h - .35 - Math.sin(j / kk * Math.PI * 3) * .12, z: p[1], c: i + j }); } }
    });
    // landmarks: drifts along the parapet, a garland of lights across the facade, a wreath on the door
    MICHAEL_LANDMARKS.forEach((l, i) => {
      if (OPEN_MODELS.has(l.model)) return;
      const c = Math.cos(l.yaw), s = Math.sin(l.yaw), hw = l.bw / 2, hd = l.bd / 2, H = Math.max(2.5, l.height);
      const W = (u: number, v: number): [number, number] => [l.bx + u * c + v * s, l.bz - u * s + v * c];
      const k = Math.max(3, Math.round(l.bw / (lite ? 4 : 2.6)));
      for (let j = 0; j < k; j++) { const u = -hw + l.bw * (j + .5) / k; for (const v of [-hd, hd]) { const p = W(u, v); drifts.push({ x: p[0], y: H + .2, z: p[1], sx: l.bw / k * .6, sy: .26 + rnd(i * 13 + j) * .2, sz: .55, ry: l.yaw }); } }
      if (rnd(i + 401) > .35 && H > 5) {
        const y0 = Math.min(3.6, H * .45), kk = Math.max(5, Math.round(l.bw / 1.1));
        for (let j = 0; j <= kk; j++) { const t = j / kk, p = W(-hw + l.bw * t, hd + .12); bulbs.push({ x: p[0], y: y0 - Math.sin(t * Math.PI * Math.max(2, Math.round(l.bw / 6))) ** 2 * .35 , z: p[1], c: i + j }); }
      }
      if (rnd(i + 811) > .3) { const p = W(0, hd + .14); wreaths.push({ x: p[0], y: 2.9, z: p[1], ry: l.yaw }); bows.push({ x: p[0] + s * .06, y: 2.28, z: p[1] + c * .06, sx: .2, sy: .2, sz: .2 }); }
    });
    return { banks, drifts, roofs, bulbs, wreaths, bows };
  }, [lite]);
  return <>
    <Inst items={D.banks} geo="sphere" />
    <Inst items={D.roofs} geo="sphere" />
    <Inst items={D.drifts} geo="sphere" />
    <Bulbs pts={D.bulbs} size={.1} night={night} />
    <Inst items={D.bows} geo="sphere" color="#d62839" rough={.5} />
    {D.wreaths.map((w, i) => <mesh key={i} position={[w.x, w.y, w.z]} rotation={[0, w.ry, 0]}><torusGeometry args={[.6, .15, 6, 18]} /><meshStandardMaterial color="#1f6b3a" roughness={.9} /></mesh>)}
  </>;
}

// ---------------------------------------------------------------------------------------------------
// Interiors: a tree, string lights round the walls, gifts, garland and a snowy window
// ---------------------------------------------------------------------------------------------------
/** Decorates a rectangular room centred at (cx, cz) with floor at y0. Pass the *inner* size of the room. */
export function XmasInterior({ cx = 0, cz = 0, y0 = 0, w, d, h = 3.2, night = 0, seed = 1, trees = 2 }: { cx?: number; cz?: number; y0?: number; w: number; d: number; h?: number; night?: number; seed?: number; trees?: number }) {
  const D = useMemo(() => {
    const bulbs: P[] = [], gifts: It[] = [], tiers: It[] = [], caps: It[] = [], baubles: It[] = [], trunks: It[] = [];
    const hw = w / 2 - .12, hd = d / 2 - .12, y = y0 + Math.min(h, 3.6) - .35;
    // swags of lights round the top of the walls
    const edge = (x0: number, z0: number, x1: number, z1: number, k: number) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / .55)); for (let i = 0; i < n; i++) { const t = i / n, f = (t * L) % 3 / 3; bulbs.push({ x: cx + x0 + (x1 - x0) * t, y: y - Math.sin(f * Math.PI) * .32, z: cz + z0 + (z1 - z0) * t, c: i + k }); } };
    edge(-hw, -hd, hw, -hd, 0); edge(hw, -hd, hw, hd, 1); edge(hw, hd, -hw, hd, 2); edge(-hw, hd, -hw, -hd, 3);
    // trees in the corners with gifts underneath
    const spots: [number, number][] = [[-hw + 1.3, -hd + 1.3], [hw - 1.3, -hd + 1.3], [-hw + 1.3, hd - 1.3], [hw - 1.3, hd - 1.3]];
    for (let t = 0; t < Math.min(trees, 4); t++) {
      const [tx, tz] = spots[(t + seed) % 4]!, s = Math.min(1.25, Math.max(.7, Math.min(w, d) / 7)), X = cx + tx, Z = cz + tz;
      trunks.push({ x: X, y: y0 + .3 * s, z: Z, sx: .25 * s, sy: .6 * s, sz: .25 * s });
      for (let k = 0; k < 3; k++) { const ry = [1.0, .75, .5][k]! * s, hh = [1.1, 1, .9][k]! * s, yy = y0 + (.6 + k * .8) * s + hh / 2; tiers.push({ x: X, y: yy, z: Z, sx: ry, sy: hh, sz: ry }); caps.push({ x: X, y: yy + hh * .18, z: Z, sx: ry * .62, sy: hh * .5, sz: ry * .62 }); }
      for (let k = 0; k < 9; k++) { const a = k * 2.4 + t, hy = (.8 + (k % 5) * .42) * s, rr = Math.max(.15, .85 - hy / s * .25) * s * .9; baubles.push({ x: X + Math.cos(a) * rr, y: y0 + hy, z: Z + Math.sin(a) * rr, sx: .09 * s, sy: .09 * s, sz: .09 * s, c: COLORS[(k + t) % 4]! }); bulbs.push({ x: X + Math.cos(a + 1) * rr * .9, y: y0 + hy + .2, z: Z + Math.sin(a + 1) * rr * .9, c: k }); }
      for (let g = 0; g < 4; g++) { const a = g * 1.7 + t, gs = (.28 + rnd(g + t * 5 + seed) * .22) * s; gifts.push({ x: X + Math.cos(a) * 1.2 * s, y: y0 + gs / 2, z: Z + Math.sin(a) * 1.2 * s, sx: gs, sy: gs, sz: gs, ry: a, c: COLORS[(g + t) % 4]! }); }
      baubles.push({ x: X, y: y0 + 3.05 * s, z: Z, sx: .16 * s, sy: .16 * s, sz: .16 * s, c: "#ffe066" });
    }
    return { bulbs, gifts, tiers, caps, baubles, trunks };
  }, [cx, cz, y0, w, d, h, seed, trees]);
  const lightPos = useMemo(() => [cx, y0 + 2.6, cz] as [number, number, number], [cx, cz, y0]);
  return <group>
    <Bulbs pts={D.bulbs} size={.055} night={night + .5} />
    <Inst items={D.trunks} geo="cyl" color="#5a3b22" />
    <Inst items={D.tiers} geo="cone" color="#14663a" rough={.9} />
    <Inst items={D.caps} geo="cone" color={SNOW} />
    <Inst items={D.baubles} geo="sphere" rough={.3} />
    <Inst items={D.gifts} geo="box" rough={.5} />
    <pointLight position={lightPos} color="#ffcf8f" intensity={.5} distance={Math.max(w, d) * .9} decay={1.6} />
  </group>;
}

/** Live value of the Phone -> Settings -> Season switch. */
export function useXmas(): boolean {
  const [on, set] = useState(() => { try { return loadSettings().christmas !== false; } catch { return true; } });
  useEffect(() => { const f = () => { try { set(loadSettings().christmas !== false); } catch { /* ignore */ } }; window.addEventListener("phone-settings-changed", f); return () => window.removeEventListener("phone-settings-changed", f); }, []);
  return on;
}

/** Player home yard: snow on the grass and roof, trees, fence lights, snowmen and gifts. Matches HomeYard's layout. */
export function XmasYard({ lite = false }: { lite?: boolean }) {
  const D = useMemo(() => {
    const runs: Run[] = [
      { x0: -20, z0: -16, x1: -20, z1: 18, top: 2 }, { x0: 20, z0: -16, x1: 20, z1: 18, top: 2 }, { x0: -20, z0: -17, x1: 20, z1: -17, top: 1.12 },
      { x0: -20, z0: 19, x1: -2, z1: 19, top: 2.2 }, { x0: 2, z0: 19, x1: 20, z1: 19, top: 2.2 },
    ];
    const r = runItems(runs, lite);
    const bulbs = [...r.bulbs], mounds: It[] = [], tiers: It[] = [], caps: It[] = [], trunks: It[] = [], gifts: It[] = [], baubles: It[] = [];
    // roofline lights and snow on the house roof (box 19.6 x 8.5 at y 5.25 centred (0,-10))
    for (let i = 0; i < 28; i++) { const x = -9.8 + 19.6 * i / 27; bulbs.push({ x, y: 4.85, z: -5.7, c: i }); }
    for (let j = 0; j < 7; j++) { mounds.push({ x: -7.5 + j * 2.5, y: 5.5, z: -10 + Math.sin(j * 2.3) * 2.2, sx: 1.5 + rnd(j) * .9, sy: .3 + rnd(j + 4) * .22, sz: 1.3 + rnd(j + 9) * .9 }); }
    for (let j = 0; j < 8; j++) mounds.push({ x: -9.2 + j * 2.6, y: 5.45, z: -5.9, sx: 1.2, sy: .28, sz: .55 });
    // snow drifts on the grass and fence tops
    for (let j = 0; j < 22; j++) mounds.push({ x: (rnd(j + 20) - .5) * 36, y: -.1, z: -15 + rnd(j + 50) * 32, sx: 1.2 + rnd(j + 80) * 2.2, sy: .12 + rnd(j + 5) * .1, sz: 1 + rnd(j + 30) * 1.8 });
    // trees
    const spots: [number, number, number][] = [[-12, -3, 1.6], [12, -3, 1.6], [-14, 12, 1.3], [14, 12, 1.3], [-17, -12, 1.1], [17, -12, 1.1], [-5, 8, 1], [5, 8, 1]];
    spots.forEach(([x, z, sc], t) => {
      trunks.push({ x, y: .5 * sc, z, sx: .3 * sc, sy: 1 * sc, sz: .3 * sc });
      for (let k = 0; k < 3; k++) { const rr = [1.7, 1.3, .9][k]! * sc, hh = [1.7, 1.5, 1.3][k]! * sc, yy = (1 + k * 1.2) * sc + hh / 2; tiers.push({ x, y: yy, z, sx: rr, sy: hh, sz: rr }); caps.push({ x, y: yy + hh * .2, z, sx: rr * .65, sy: hh * .5, sz: rr * .65 }); }
      for (let k = 0; k < 16; k++) { const a = k * 2.4 + t, hy = (1.4 + (k % 7) * .45) * sc, rr = Math.max(.2, 1.5 - hy / sc * .3) * sc * .9; bulbs.push({ x: x + Math.cos(a) * rr, y: hy, z: z + Math.sin(a) * rr, c: k + t }); if (k % 3 === 0) baubles.push({ x: x + Math.cos(a + 1) * rr, y: hy + .1, z: z + Math.sin(a + 1) * rr, sx: .13 * sc, sy: .13 * sc, sz: .13 * sc, c: COLORS[(k + t) % 4]! }); }
      baubles.push({ x, y: 4.8 * sc, z, sx: .25 * sc, sy: .25 * sc, sz: .25 * sc, c: "#ffe066" });
      for (let g = 0; g < 3; g++) { const a = g * 2.1 + t, gs = (.4 + rnd(g + t * 3) * .3) * sc; gifts.push({ x: x + Math.cos(a) * 1.6 * sc, y: gs / 2, z: z + Math.sin(a) * 1.6 * sc, sx: gs, sy: gs, sz: gs, ry: a, c: COLORS[(g + t) % 4]! }); }
    });
    // snowmen by the path
    const men: [number, number][] = [[-4.5, 3], [4.5, 5]];
    men.forEach(([x, z]) => { mounds.push({ x, y: .5, z, sx: .65, sy: .65, sz: .65 }, { x, y: 1.4, z, sx: .48, sy: .48, sz: .48 }, { x, y: 2.05, z, sx: .34, sy: .34, sz: .34 }); });
    return { bulbs, caps: r.caps, bows: r.bows, mounds, tiers, tcaps: caps, trunks, gifts, baubles };
  }, [lite]);
  return <group>
    <Bulbs pts={D.bulbs} size={.075} night={1} />
    <Inst items={D.caps} geo="box" />
    <Inst items={D.bows} geo="sphere" color="#d62839" rough={.5} />
    <Inst items={D.mounds} geo="sphere" />
    <Inst items={D.trunks} geo="cyl" color="#5a3b22" />
    <Inst items={D.tiers} geo="cone" color="#14663a" rough={.9} />
    <Inst items={D.tcaps} geo="cone" />
    <Inst items={D.baubles} geo="sphere" rough={.3} />
    <Inst items={D.gifts} geo="box" rough={.5} />
    <mesh position={[0, 2.8, -5.7]}><torusGeometry args={[.7, .17, 6, 20]} /><meshStandardMaterial color="#1f6b3a" roughness={.9} /></mesh>
    <mesh position={[0, 2.05, -5.65]}><sphereGeometry args={[.22, 8, 6]} /><meshStandardMaterial color="#d62839" /></mesh>
  </group>;
}
