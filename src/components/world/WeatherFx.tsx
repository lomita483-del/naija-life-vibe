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

/** Harmattan: wind-blown dust specks drifting sideways past the camera, with gusts. `amount` 0..1 sets how many are drawn. */
export function DustFx({ amount, lite }: { amount: number; lite: boolean }) {
  const N = lite ? 260 : 900, { camera } = useThree(), ref = useRef<THREE.Points>(null);
  const [geo, seeds] = useMemo(() => {
    const g = new THREE.BufferGeometry(), p = new Float32Array(N * 3), s = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { p.set([(Math.random() - .5) * 80, Math.random() * 18, (Math.random() - .5) * 80], i * 3); s[i * 2] = 2.5 + Math.random() * 4; s[i * 2 + 1] = Math.random() * 6.28; }
    g.setAttribute("position", new THREE.BufferAttribute(p, 3)); return [g, s] as const;
  }, [N]);
  const tex = useMemo(() => { const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d")!, gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "rgba(225,200,150,.9)"); gr.addColorStop(1, "rgba(225,200,150,0)"); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); }, []);
  useFrame(({ clock }, dt) => {
    const o = ref.current; if (!o) return; dt = Math.min(dt, .05);
    const t = clock.elapsedTime, gust = 1 + .8 * Math.max(0, Math.sin(t * .35)) ** 2, a = geo.getAttribute("position") as THREE.BufferAttribute;
    o.position.set(camera.position.x, Math.max(0, camera.position.y - 4), camera.position.z);
    for (let i = 0; i < N; i++) {
      let x = a.getX(i) + seeds[i * 2]! * gust * dt * 1.6, y = a.getY(i) + Math.sin(t * .8 + seeds[i * 2 + 1]!) * dt * .5, z = a.getZ(i) + Math.sin(t * .4 + seeds[i * 2 + 1]!) * dt * .8;
      if (x > 40) { x = -40; z = (Math.random() - .5) * 80; y = Math.random() * 18; }
      a.setXYZ(i, x, y, z);
    }
    a.needsUpdate = true; geo.setDrawRange(0, Math.max(40, Math.floor(N * Math.min(1, amount))));
  });
  return <points ref={ref} geometry={geo} frustumCulled={false}><pointsMaterial map={tex} size={lite ? .7 : .55} sizeAttenuation transparent depthWrite={false} opacity={.55} color="#e6cf9f" /></points>;
}
