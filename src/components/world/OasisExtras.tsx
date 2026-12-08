import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { OASIS, OASIS_ROADS, POOL, TOWER, MANSION, HELIPAD, PLATEAU_Y, LAWN_Y, W, oasisHeight } from "@/components/world/oasisIsland";

/** Slowly turning main rotor of the executive helicopter on the helipad (matches the static fuselage in oasisIslandGeo). */
function HeliRotor() {
  const g = useRef<THREE.Group>(null);
  const [x, z] = W(HELIPAD.a, HELIPAD.b + .6), y = LAWN_Y + .2 + 3.72;
  useFrame((_, dt) => { if (g.current) g.current.rotation.y += Math.min(dt, .1) * 9; });
  return <group ref={g} position={[x, y, z]}>
    {[0, Math.PI / 2].map(r => <mesh key={r} rotation={[0, r, 0]}><boxGeometry args={[11.2, .06, .42]} /><meshStandardMaterial color="#1c1d20" roughness={.6} /></mesh>)}
  </group>;
}

/** Dynamic OASIS ISLAND parts: road lamps and pool/facade glow that come on at night, a sweeping tower beacon. `lite` drops the beam. */
export function OasisExtras({ night, lite }: { night: number; lite?: boolean }) {
  const lamps = useMemo(() => {
    const out: [number, number, number][] = [];
    for (const r of OASIS_ROADS) {
      if (r.id !== "main" && r.id !== "circle") continue;
      let acc = 0;
      for (let i = 1; i < r.pts.length; i++) {
        const a = r.pts[i - 1]!, b = r.pts[i]!, seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
        acc += seg; if (acc < 22) continue; acc = 0;
        const nx = -(b[1] - a[1]) / (seg || 1), nz = (b[0] - a[0]) / (seg || 1), [wx, wz] = W(b[0] + nx * (r.w / 2 + 1.2), b[1] + nz * (r.w / 2 + 1.2));
        out.push([wx, b[2] ?? LAWN_Y, wz]);
      }
    }
    return out;
  }, []);
  // shoreline foam: a ribbon that follows the waterline (height crossing ~0) all the way round the island
  const foam = useMemo(() => {
    const pts: [number, number][] = [];
    for (let k = 0; k < 160; k++) { const t = k / 160 * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t); let r = 1.25; for (; r > .6; r -= .01) { const h = oasisHeight(OASIS.cx + c * OASIS.rx * r, OASIS.cz + sn * OASIS.rz * r); if (h !== null && h > -.05) break; } pts.push([OASIS.cx + c * OASIS.rx * r, OASIS.cz + sn * OASIS.rz * r]); }
    const pos: number[] = [], idx: number[] = [];
    pts.forEach(([x, z], i) => { const dx = x - OASIS.cx, dz = z - OASIS.cz, l = Math.hypot(dx, dz) || 1, nx = dx / l, nz = dz / l; pos.push(x - nx * .6, -.3, z - nz * .6, x + nx * 2.6, -.3, z + nz * 2.6); const j = i * 2, n = (i + 1) % pts.length * 2; idx.push(j, j + 1, n, j + 1, n + 1, n); });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
  }, []);
  useEffect(() => () => foam.dispose(), [foam]);
  const lampRef = useRef<THREE.InstancedMesh>(null), lampMat = useRef<THREE.MeshStandardMaterial>(null);
  const winMat = useRef<THREE.MeshBasicMaterial>(null), foamMat = useRef<THREE.MeshBasicMaterial>(null), poolMat = useRef<THREE.MeshBasicMaterial>(null), beam = useRef<THREE.Group>(null), beamMat = useRef<THREE.MeshBasicMaterial>(null), facade = useRef<THREE.MeshBasicMaterial>(null);
  useEffect(() => {
    const d = new THREE.Object3D();
    lamps.forEach(([x, y, z], i) => { d.position.set(x, y + 4.2, z); d.updateMatrix(); lampRef.current?.setMatrixAt(i, d.matrix); });
    if (lampRef.current) lampRef.current.instanceMatrix.needsUpdate = true;
  }, [lamps]);
  useFrame(({ clock }) => {
    if (lampMat.current) lampMat.current.emissiveIntensity = night * 3.2;
    if (winMat.current) winMat.current.opacity = .15 + night * .75;
    if (foamMat.current) foamMat.current.opacity = .42 + Math.sin(clock.elapsedTime * 1.3) * .14;
    if (poolMat.current) poolMat.current.opacity = night * .75;
    if (facade.current) facade.current.opacity = night * .55;
    if (beam.current) { beam.current.rotation.y = clock.elapsedTime * .6; beam.current.visible = night > .15; }
    if (beamMat.current) beamMat.current.opacity = night * .3;
  });
  const [px, pz] = W(POOL.a, POOL.b), [tx, tz] = W(TOWER.a, TOWER.b), [mx, mz] = W(MANSION.a - MANSION.w / 2 - .2, MANSION.b);
  return <group>
    <HeliRotor />
    {lamps.length > 0 && <instancedMesh ref={lampRef} args={[undefined, undefined, lamps.length]} frustumCulled={false}><sphereGeometry args={[.32, 8, 6]} /><meshStandardMaterial ref={lampMat} color="#f4ead2" emissive="#ffcf8a" emissiveIntensity={0} toneMapped={false} /></instancedMesh>}
    <mesh position={[px, PLATEAU_Y + .06, pz]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[POOL.w - 1, POOL.d - 1]} /><meshBasicMaterial ref={poolMat} color="#5fe0ff" transparent opacity={0} depthWrite={false} /></mesh>
    <mesh position={[mx, PLATEAU_Y + 6, mz]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[MANSION.d * .8, 9]} /><meshBasicMaterial ref={facade} color="#ffd98a" transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={foam} frustumCulled={false}><meshBasicMaterial ref={foamMat} color="#ffffff" transparent opacity={.4} depthWrite={false} side={THREE.DoubleSide} /></mesh>
    {([[2.6, -6.3, 20], [7.4, 2.8, 60], [12.2, 5.8, 44]] as const).map(([y, off, len], i) => <mesh key={i} position={[mx + .2 + off, PLATEAU_Y + y + .9, mz]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[len, i === 0 ? 7 : 2.4]} /><meshBasicMaterial {...(i === 0 ? { ref: winMat } : {})} color="#ffc66b" transparent opacity={.3} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} /></mesh>)}
    <mesh position={[tx, PLATEAU_Y + TOWER.h + 1.2, tz]}><sphereGeometry args={[.9, 10, 8]} /><meshBasicMaterial color="#ff4a3a" toneMapped={false} /></mesh>
    {!lite && <group ref={beam} position={[tx, PLATEAU_Y + TOWER.h, tz]} visible={false}><mesh position={[16, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[5, 32, 12, 1, true]} /><meshBasicMaterial ref={beamMat} color="#fff1c8" transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} /></mesh></group>}
  </group>;
}
