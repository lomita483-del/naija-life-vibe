import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { serverNow } from "@/lib/serverClock";
import { flashAt } from "@/lib/weather";

/** Streaks of rain falling around the camera. `amount` 0..1 sets how many drops are drawn. */
export function RainFx({ amount, storm, lite }: { amount: number; storm: number; lite: boolean }) {
  const N = lite ? 450 : 1500, { camera } = useThree(), ref = useRef<THREE.LineSegments>(null);
  const [geo, seeds] = useMemo(() => {
    const g = new THREE.BufferGeometry(), p = new Float32Array(N * 6), s = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { const x = (Math.random() - .5) * 70, y = Math.random() * 40, z = (Math.random() - .5) * 70; p.set([x, y, z, x, y - 1.3, z], i * 6); s[i * 2] = 28 + Math.random() * 14; s[i * 2 + 1] = Math.random(); }
    g.setAttribute("position", new THREE.BufferAttribute(p, 3)); return [g, s] as const;
  }, [N]);
  useFrame((_, dt) => {
    const o = ref.current; if (!o) return; dt = Math.min(dt, .05);
    const a = geo.getAttribute("position") as THREE.BufferAttribute, wind = .18 + storm * .35, base = Math.max(0, camera.position.y - 22);
    o.position.set(camera.position.x, base, camera.position.z);
    for (let i = 0; i < N; i++) {
      const v = seeds[i * 2]!, dy = v * dt;
      let y = a.getY(i * 2) - dy, x = a.getX(i * 2) + dy * wind;
      if (y < -1) { y += 41; x = (Math.random() - .5) * 70; a.setZ(i * 2, (Math.random() - .5) * 70); }
      a.setXYZ(i * 2, x, y, a.getZ(i * 2)); a.setXYZ(i * 2 + 1, x - wind * 1.3, y - 1.3 - storm * .5, a.getZ(i * 2));
    }
    a.needsUpdate = true;
    geo.setDrawRange(0, Math.floor(N * Math.min(1, amount)) * 2);
  });
  return <lineSegments ref={ref} geometry={geo} frustumCulled={false}><lineBasicMaterial color="#c4d4e4" transparent opacity={.42} depthWrite={false} /></lineSegments>;
}

/** Lightning: brief, bluish flashes of ambient light at times that every player shares. */
export function StormFlash({ storm }: { storm: number }) {
  const light = useRef<THREE.AmbientLight>(null);
  useFrame(() => { const l = light.current; if (l) l.intensity = flashAt(serverNow(), storm) * 2.6; });
  return <ambientLight ref={light} color="#d6e4ff" intensity={0} />;
}
