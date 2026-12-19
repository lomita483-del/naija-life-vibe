import { useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";

/** Spins its children around the vertical axis while `on` (ceiling fans). */
export function Spin({ on, speed = 9, children }: { on: boolean; speed?: number; children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const v = useRef(0);
  useFrame((_, dt) => { const m = g.current; if (!m) return; v.current += ((on ? speed : 0) - v.current) * Math.min(1, dt * 1.6); m.rotation.y += v.current * dt; });
  return <group ref={g}>{children}</group>;
}

/** Light given off by a switched-on lamp or screen. `real` adds an actual point light (the scene caps how many); otherwise just a soft glow. */
export function LightFx({ kind, y, real }: { kind: "light" | "tv" | "console" | "pc" | "speaker"; y: number; real: boolean }) {
  const screen = kind !== "light" && kind !== "speaker";
  const color = screen ? "#7fb2ff" : kind === "speaker" ? "#ff7ad9" : "#ffd9a0";
  return <group position={[0, y, 0]}>
    {real && <pointLight color={color} intensity={screen ? .9 : 2.2} distance={screen ? 4.5 : 7} decay={1.6} />}
    <mesh><sphereGeometry args={[screen ? .22 : .16, 10, 8]} /><meshBasicMaterial color={color} transparent opacity={screen ? .18 : .38} depthWrite={false} /></mesh>
  </group>;
}
