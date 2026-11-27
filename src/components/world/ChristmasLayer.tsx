import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { OPEN_MODELS } from "@/components/world/ChristmasExtras";
import { MICHAEL_LANDMARKS, MC_ROADS, michaelGroundY, michaelRoadClearance, michaelCanStand } from "@/components/world/michaelCityLayout";

export const COLORS = ["#e11d48", "#16a34a", "#facc15", "#38bdf8"];
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Falling snow in a box that follows the camera. */
export function Snow({ lite, density = 1 }: { lite: boolean; density?: number }) {
  const N = lite ? 700 : 2200, { camera } = useThree();
  const ref = useRef<THREE.Points>(null);
  const [pos, seed] = useMemo(() => { const p = new Float32Array(N * 3), s = new Float32Array(N * 2); for (let i = 0; i < N; i++) { p[i * 3] = (rnd(i) - .5) * 90; p[i * 3 + 1] = rnd(i + 999) * 45; p[i * 3 + 2] = (rnd(i + 5000) - .5) * 90; s[i * 2] = .8 + rnd(i + 17) * 1.4; s[i * 2 + 1] = rnd(i + 33) * 6.28; } return [p, s] as const; }, [N]);
  const geo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos.slice(), 3)); return g; }, [pos]);
  const tex = useMemo(() => { const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d")!, gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "#fff"); gr.addColorStop(.5, "rgba(255,255,255,.7)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); }, []);
  useFrame(({ clock }, dt) => {
    const p = ref.current; if (!p) return; dt = Math.min(dt, .05);
    const a = geo.getAttribute("position") as THREE.BufferAttribute, t = clock.elapsedTime, cx = camera.position.x, cz = camera.position.z, cy = camera.position.y;
    const base = Math.max(0, cy - 22);
    p.position.set(cx, base, cz);
    for (let i = 0; i < N; i++) {
      let y = a.getY(i) - seed[i * 2]! * dt * 2.4; if (y < -2) y += 46;
      a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(t * .7 + seed[i * 2 + 1]!) * dt * .8); a.setZ(i, a.getZ(i) + Math.cos(t * .5 + seed[i * 2 + 1]!) * dt * .5 + dt * .6);
      if (a.getX(i) > 45) a.setX(i, -45); if (a.getX(i) < -45) a.setX(i, 45); if (a.getZ(i) > 45) a.setZ(i, -45);
    }
    a.needsUpdate = true;
    geo.setDrawRange(0, Math.max(60, Math.floor(N * Math.max(0, Math.min(1, density)))));
  });
  return <points ref={ref} geometry={geo} frustumCulled={false}><pointsMaterial map={tex} size={.45} sizeAttenuation transparent depthWrite={false} opacity={.9} color="#ffffff" /></points>;
}

type Spot = { x: number; z: number; y: number; s: number };
/** Trees, lights, gifts, snowmen and snow on every roof across Michael City. */
export function ChristmasDecor({ lite, night }: { lite: boolean; night: number }) {
  const D = useMemo(() => {
    const trees: Spot[] = [], gifts: (Spot & { c: number })[] = [], men: Spot[] = [], bulbs: { x: number; y: number; z: number; c: number }[] = [], roofs: { x: number; y: number; z: number; w: number; d: number }[] = [];
    const ok = (x: number, z: number) => michaelCanStand(x, z, .6);
    let n = 0;
    for (const l of MICHAEL_LANDMARKS) {
      const [dx, dz] = l.door, c = Math.cos(l.yaw), s = Math.sin(l.yaw);
      // two trees flanking each entrance, a gift pile and (sometimes) a snowman
      for (const side of [-1, 1]) { const x = dx + c * 3.2 * side, z = dz - s * 3.2 * side; if (ok(x, z)) trees.push({ x, z, y: michaelGroundY(x, z), s: 1 + rnd(n++) * .35 }); }
      for (let g = 0; g < 3; g++) { const x = dx + c * (1.6 + g * .5) - s * 1.2, z = dz - s * (1.6 + g * .5) - c * 1.2; if (ok(x, z)) gifts.push({ x, z, y: michaelGroundY(x, z), s: .5 + rnd(n++) * .35, c: Math.floor(rnd(n++) * COLORS.length) }); }
      if (rnd(n++) > .55) { const x = dx - c * 5, z = dz + s * 5; if (ok(x, z)) men.push({ x, z, y: michaelGroundY(x, z), s: 1 }); }
      if (OPEN_MODELS.has(l.model)) continue;
      // snow on the roof and a string of lights round the roofline
      roofs.push({ x: l.bx, y: l.height, z: l.bz, w: l.bw, d: l.bd });
      const per = lite ? 2.8 : 1.6, hy = Math.max(2.5, l.height) - .1;
      const edge = (x0: number, z0: number, x1: number, z1: number) => { const len = Math.hypot(x1 - x0, z1 - z0), k = Math.max(1, Math.floor(len / per)); for (let i = 0; i < k; i++) { const t = i / k; bulbs.push({ x: x0 + (x1 - x0) * t, y: hy + Math.sin(t * Math.PI * 4) * .12, z: z0 + (z1 - z0) * t, c: (i + bulbs.length) % COLORS.length }); } };
      const hw = l.bw / 2 + .15, hd = l.bd / 2 + .15;
      edge(l.bx - hw, l.bz - hd, l.bx + hw, l.bz - hd); edge(l.bx + hw, l.bz - hd, l.bx + hw, l.bz + hd); edge(l.bx + hw, l.bz + hd, l.bx - hw, l.bz + hd); edge(l.bx - hw, l.bz + hd, l.bx - hw, l.bz - hd);
    }
    // along the avenues: a decorated tree about every 55 m
    MC_ROADS.forEach(r => {
      if (r.kind === "pier" || r.kind === "bridge" || (r.kind === "street" && r.w < 5)) return;
      let acc = 25, side = 1;
      for (let i = 1; i < r.pts.length; i++) {
        const a = r.pts[i - 1]!, b = r.pts[i]!, seg = Math.hypot(b[0] - a[0], b[1] - a[1]); if (seg < 1e-3) continue;
        const hx = (b[0] - a[0]) / seg, hz = (b[1] - a[1]) / seg, off = r.w / 2 + 2.6;
        while (acc < seg) { const t = acc / seg; side = -side; const x = a[0] + (b[0] - a[0]) * t - hz * off * side, z = a[1] + (b[1] - a[1]) * t + hx * off * side; if (michaelRoadClearance(x, z) > .5 && ok(x, z)) trees.push({ x, z, y: michaelGroundY(x, z), s: .9 + rnd(n++) * .3 }); acc += lite ? 90 : 55; }
        acc -= seg;
      }
    });
    // the big one on the roundabout
    const rb = MICHAEL_LANDMARKS.find(l => l.slug === "michael-city-roundabout");
    const mounds: { x: number; y: number; z: number; rx: number; ry: number; rz: number; a: number }[] = [];
    roofs.forEach((r, i) => { const k = Math.max(2, Math.min(9, Math.round(r.w * r.d / 45))); for (let j = 0; j < k; j++) { const rx = 1 + rnd(i * 31 + j) * 1.5, rz = 1 + rnd(i * 37 + j + 5) * 1.4; mounds.push({ x: r.x + (rnd(i * 41 + j + 9) - .5) * Math.max(0, r.w - rx * 2.4), y: r.y + .05, z: r.z + (rnd(i * 43 + j + 13) - .5) * Math.max(0, r.d - rz * 2.4), rx, ry: .22 + rnd(i * 47 + j) * .28, rz, a: rnd(i + j) * 3 }); } });
    return { trees, gifts, men, bulbs, roofs, mounds, big: null as null | { x: number; z: number; y: number } };
  }, [lite]);

  const tierRef = useRef<THREE.InstancedMesh>(null), capRef = useRef<THREE.InstancedMesh>(null), trunkRef = useRef<THREE.InstancedMesh>(null), starRef = useRef<THREE.InstancedMesh>(null), giftRef = useRef<THREE.InstancedMesh>(null), roofRef = useRef<THREE.InstancedMesh>(null), baubleRef = useRef<THREE.InstancedMesh>(null);
  const bulbRefs = [useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null)];
  const mats = useRef<THREE.MeshStandardMaterial[]>([]);
  const m = useMemo(() => new THREE.Matrix4(), []), q = useMemo(() => new THREE.Quaternion(), []), v = useMemo(() => new THREE.Vector3(), []), sc = useMemo(() => new THREE.Vector3(), []), col = useMemo(() => new THREE.Color(), []);
  const put = (r: THREE.InstancedMesh | null, i: number, x: number, y: number, z: number, sx: number, sy = sx, sz = sx, ry = 0) => { if (!r) return; q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry); m.compose(v.set(x, y, z), q, sc.set(sx, sy, sz)); r.setMatrixAt(i, m); };
  useEffect(() => {
    const all = D.big ? [...D.trees, { ...D.big, s: 4.2 }] : D.trees;
    all.forEach((t, i) => {
      put(trunkRef.current, i, t.x, t.y + .5 * t.s, t.z, .35 * t.s, 1 * t.s, .35 * t.s);
      put(tierRef.current, i * 3, t.x, t.y + 1.6 * t.s, t.z, 1.7 * t.s, 1.6 * t.s, 1.7 * t.s); put(tierRef.current, i * 3 + 1, t.x, t.y + 2.8 * t.s, t.z, 1.3 * t.s, 1.5 * t.s, 1.3 * t.s); put(tierRef.current, i * 3 + 2, t.x, t.y + 3.9 * t.s, t.z, .9 * t.s, 1.3 * t.s, .9 * t.s);
      put(capRef.current, i * 3, t.x, t.y + 2.1 * t.s, t.z, 1.15 * t.s, .55 * t.s, 1.15 * t.s); put(capRef.current, i * 3 + 1, t.x, t.y + 3.3 * t.s, t.z, .85 * t.s, .5 * t.s, .85 * t.s); put(capRef.current, i * 3 + 2, t.x, t.y + 4.4 * t.s, t.z, .6 * t.s, .45 * t.s, .6 * t.s);
      put(starRef.current, i, t.x, t.y + 4.95 * t.s, t.z, .32 * t.s);
      for (let k = 0; k < 6; k++) { const a = k * 2.1 + i, h = .9 + k * .55, rr = Math.max(.25, 1.35 - k * .2) * t.s * .85; put(baubleRef.current, i * 6 + k, t.x + Math.cos(a) * rr, t.y + h * t.s + .6 * t.s, t.z + Math.sin(a) * rr, .14 * t.s); baubleRef.current?.setColorAt(i * 6 + k, col.set(COLORS[(i + k) % 4]!)); }
    });
    [tierRef, capRef, trunkRef, starRef, baubleRef].forEach(r => { if (r.current) { r.current.instanceMatrix.needsUpdate = true; if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true; } });
    D.gifts.forEach((g, i) => { put(giftRef.current, i, g.x, g.y + g.s / 2, g.z, g.s, g.s, g.s, rnd(i) * 3); giftRef.current?.setColorAt(i, col.set(COLORS[g.c]!)); });
    if (giftRef.current) { giftRef.current.instanceMatrix.needsUpdate = true; if (giftRef.current.instanceColor) giftRef.current.instanceColor.needsUpdate = true; }
    D.mounds.forEach((m, i) => put(roofRef.current, i, m.x, m.y, m.z, m.rx, m.ry, m.rz, m.a));
    if (roofRef.current) roofRef.current.instanceMatrix.needsUpdate = true;
    COLORS.forEach((_, c) => { const list = D.bulbs.filter(b => b.c === c), r = bulbRefs[c]!.current; list.forEach((b, i) => put(r, i, b.x, b.y, b.z, .16)); if (r) { r.count = list.length; r.instanceMatrix.needsUpdate = true; } });
  }, [D]); // eslint-disable-line react-hooks/exhaustive-deps
  useFrame(({ clock }) => { const t = clock.elapsedTime; mats.current.forEach((mm, i) => { if (mm) mm.emissiveIntensity = (.9 + night * 2.4) * (.55 + .45 * Math.sin(t * 2.2 + i * 1.7)); }); });
  const nTree = D.trees.length + (D.big ? 1 : 0), cnt = (n: number) => Math.max(1, n);
  return <group>
    <instancedMesh ref={trunkRef} args={[undefined, undefined, cnt(nTree)]}><cylinderGeometry args={[.5, .6, 1, 6]} /><meshStandardMaterial color="#5a3b22" /></instancedMesh>
    <instancedMesh ref={tierRef} args={[undefined, undefined, cnt(nTree * 3)]} castShadow={!lite}><coneGeometry args={[1, 1.6, 9]} /><meshStandardMaterial color="#14663a" roughness={.9} /></instancedMesh>
    <instancedMesh ref={capRef} args={[undefined, undefined, cnt(nTree * 3)]}><coneGeometry args={[1, 1, 9]} /><meshStandardMaterial color="#f4f8fc" roughness={1} /></instancedMesh>
    <instancedMesh ref={starRef} args={[undefined, undefined, cnt(nTree)]}><octahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#fde047" emissive="#facc15" emissiveIntensity={2} ref={(r: any) => { if (r) mats.current[9] = r; }} /></instancedMesh>
    <instancedMesh ref={baubleRef} args={[undefined, undefined, cnt(nTree * 6)]}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color="#ffffff" metalness={.4} roughness={.3} /></instancedMesh>
    <instancedMesh ref={giftRef} args={[undefined, undefined, cnt(D.gifts.length)]}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial roughness={.5} /></instancedMesh>
    <instancedMesh ref={roofRef} args={[undefined, undefined, cnt(D.mounds.length)]}><sphereGeometry args={[1, 8, 5]} /><meshStandardMaterial color="#f7fafc" roughness={1} /></instancedMesh>
    {COLORS.map((c, i) => <instancedMesh key={c} ref={bulbRefs[i]!} args={[undefined, undefined, cnt(D.bulbs.filter(b => b.c === i).length)]}><sphereGeometry args={[1, 6, 4]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.5} ref={(r: any) => { if (r) mats.current[i] = r; }} /></instancedMesh>)}
    {D.men.map((s, i) => <group key={i} position={[s.x, s.y, s.z]}><mesh position={[0, .55, 0]}><sphereGeometry args={[.6, 10, 8]} /><meshStandardMaterial color="#f7fafc" /></mesh><mesh position={[0, 1.4, 0]}><sphereGeometry args={[.45, 10, 8]} /><meshStandardMaterial color="#f7fafc" /></mesh><mesh position={[0, 2.05, 0]}><sphereGeometry args={[.32, 10, 8]} /><meshStandardMaterial color="#f7fafc" /></mesh><mesh position={[0, 2.05, .3]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[.06, .3, 6]} /><meshStandardMaterial color="#f97316" /></mesh><mesh position={[0, 2.4, 0]}><cylinderGeometry args={[.22, .26, .3, 8]} /><meshStandardMaterial color="#1f2937" /></mesh></group>)}
  </group>;
}
