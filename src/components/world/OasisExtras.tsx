import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { OASIS_ROADS, POOL, TOWER, MANSION, PLATEAU_Y, LAWN_Y, W } from "@/components/world/oasisIsland";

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
  const lampRef = useRef<THREE.InstancedMesh>(null), lampMat = useRef<THREE.MeshStandardMaterial>(null);
  const poolMat = useRef<THREE.MeshBasicMaterial>(null), beam = useRef<THREE.Group>(null), beamMat = useRef<THREE.MeshBasicMaterial>(null), facade = useRef<THREE.MeshBasicMaterial>(null);
  useEffect(() => {
    const d = new THREE.Object3D();
    lamps.forEach(([x, y, z], i) => { d.position.set(x, y + 4.2, z); d.updateMatrix(); lampRef.current?.setMatrixAt(i, d.matrix); });
    if (lampRef.current) lampRef.current.instanceMatrix.needsUpdate = true;
  }, [lamps]);
  useFrame(({ clock }) => {
    if (lampMat.current) lampMat.current.emissiveIntensity = night * 3.2;
    if (poolMat.current) poolMat.current.opacity = night * .75;
    if (facade.current) facade.current.opacity = night * .55;
    if (beam.current) { beam.current.rotation.y = clock.elapsedTime * .6; beam.current.visible = night > .15; }
    if (beamMat.current) beamMat.current.opacity = night * .3;
  });
  const [px, pz] = W(POOL.a, POOL.b), [tx, tz] = W(TOWER.a, TOWER.b), [mx, mz] = W(MANSION.a - MANSION.w / 2 - .2, MANSION.b);
  return <group>
    {lamps.length > 0 && <instancedMesh ref={lampRef} args={[undefined, undefined, lamps.length]} frustumCulled={false}><sphereGeometry args={[.32, 8, 6]} /><meshStandardMaterial ref={lampMat} color="#f4ead2" emissive="#ffcf8a" emissiveIntensity={0} toneMapped={false} /></instancedMesh>}
    <mesh position={[px, PLATEAU_Y + .06, pz]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[POOL.w - 1, POOL.d - 1]} /><meshBasicMaterial ref={poolMat} color="#5fe0ff" transparent opacity={0} depthWrite={false} /></mesh>
    <mesh position={[mx, PLATEAU_Y + 6, mz]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[MANSION.d * .8, 9]} /><meshBasicMaterial ref={facade} color="#ffd98a" transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} /></mesh>
    <mesh position={[tx, PLATEAU_Y + TOWER.h + 1.2, tz]}><sphereGeometry args={[.9, 10, 8]} /><meshBasicMaterial color="#ff4a3a" toneMapped={false} /></mesh>
    {!lite && <group ref={beam} position={[tx, PLATEAU_Y + TOWER.h, tz]} visible={false}><mesh position={[16, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[5, 32, 12, 1, true]} /><meshBasicMaterial ref={beamMat} color="#fff1c8" transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} /></mesh></group>}
  </group>;
}
