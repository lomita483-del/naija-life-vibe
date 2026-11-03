import { useMemo } from "react";
import * as THREE from "three";

/** Coordinates correspond to the Oasis Event Island location row (map_x 87, map_y 9). */
export const OASIS_EVENT_ISLAND = {
  center: [151.7, -143.5] as [number, number],
  gate: [151.7, -143.5] as [number, number],
  radiusX: 48,
  radiusZ: 39,
};

function IslandLandform() {
  const geometry = useMemo(() => {
    const segments = 64;
    const rings = [
      { scale: 1, y: -0.5 },
      { scale: 0.94, y: 1.2 },
      { scale: 0.82, y: 2.1 },
      { scale: 0.72, y: 2.25 },
    ];
    const positions: number[] = [];
    const indices: number[] = [];
    for (const ring of rings) {
      for (let i = 0; i < segments; i++) {
        const angle = (i / segments) * Math.PI * 2;
        positions.push(
          Math.cos(angle) * OASIS_EVENT_ISLAND.radiusX * ring.scale,
          ring.y,
          Math.sin(angle) * OASIS_EVENT_ISLAND.radiusZ * ring.scale,
        );
      }
    }
    for (let ring = 0; ring < rings.length - 1; ring++) {
      for (let i = 0; i < segments; i++) {
        const a = ring * segments + i;
        const b = ring * segments + (i + 1) % segments;
        const c = (ring + 1) * segments + (i + 1) % segments;
        const d = (ring + 1) * segments + i;
        indices.push(a, b, d, b, c, d);
      }
    }
    const centerIndex = positions.length / 3;
    positions.push(0, 2.25, 0);
    const topStart = (rings.length - 1) * segments;
    for (let i = 0; i < segments; i++) {
      indices.push(centerIndex, topStart + i, topStart + (i + 1) % segments);
    }
    const result = new THREE.BufferGeometry();
    result.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    result.setIndex(indices);
    result.computeVertexNormals();
    return result;
  }, []);
  return <mesh geometry={geometry} position={[0, 0, 0]} receiveShadow castShadow>
    <meshStandardMaterial color="#74946a" roughness={0.96} side={THREE.DoubleSide} />
  </mesh>;
}

function Lamp({ x, z }: { x: number; z: number }) {
  return <group position={[x, 2.3, z]}>
    <mesh position={[0, 2.1, 0]} castShadow><cylinderGeometry args={[0.12, 0.17, 4.2, 8]} /><meshStandardMaterial color="#343735" /></mesh>
    <mesh position={[0, 4.2, 0]}><sphereGeometry args={[0.34, 10, 8]} /><meshStandardMaterial color="#ffe7a4" emissive="#ffc45b" emissiveIntensity={2.2} /></mesh>
    <pointLight position={[0, 4, 0]} color="#ffca74" intensity={0.65} distance={10} />
  </group>;
}

/**
 * A self-contained, procedural event-venue island inspired by the uploaded aerial references.
 * Mount inside the Oasis City scene at world origin; the surrounding Oasis terrain remains separate.
 */
export function OasisEventIsland() {
  const seats = useMemo(() => {
    const rows: { x: number; z: number; yaw: number; width: number }[] = [];
    for (const side of [-1, 1]) {
      for (let row = 0; row < 8; row++) {
        const radius = 11 + row * 1.55;
        const start = side < 0 ? Math.PI * 0.64 : -Math.PI * 0.14;
        const end = side < 0 ? Math.PI * 1.36 : Math.PI * 0.14;
        for (let step = 0; step < 13; step++) {
          const angle = start + (end - start) * (step / 12);
          const x = Math.cos(angle) * radius;
          const z = Math.sin(angle) * radius;
          rows.push({ x, z, yaw: -angle, width: 1.25 });
        }
      }
    }
    return rows;
  }, []);

  const palms = useMemo(() => Array.from({ length: 22 }, (_, i) => {
    const angle = (i / 22) * Math.PI * 2;
    const rx = 39 + (i % 3) * 1.6;
    const rz = 30 + (i % 4) * 1.3;
    return { x: Math.cos(angle) * rx, z: Math.sin(angle) * rz, angle };
  }), []);
  const lamps = useMemo(() => Array.from({ length: 20 }, (_, i) => {
    const angle = (i / 20) * Math.PI * 2;
    return { x: Math.cos(angle) * 34, z: Math.sin(angle) * 27 };
  }), []);

  return <group position={[OASIS_EVENT_ISLAND.center[0], 0, OASIS_EVENT_ISLAND.center[1]]}>
    <IslandLandform />
    {/* Sand-colored perimeter path and the central amphitheatre apron. */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 2.29, 0]}><circleGeometry args={[31, 64]} /><meshStandardMaterial color="#d9c49b" roughness={0.82} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 2.34, 0]}><circleGeometry args={[27.5, 64]} /><meshStandardMaterial color="#292321" roughness={0.75} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 2.4, 0]}><circleGeometry args={[25.5, 64]} /><meshStandardMaterial color="#c99470" roughness={0.72} /></mesh>
    {/* Open-air circular amphitheatre with a tall central stage and red fan-shaped seating banks. */}
    <mesh position={[0, 4.6, 0]} castShadow><boxGeometry args={[4.2, 4.2, 24]} /><meshStandardMaterial color="#111617" metalness={0.35} roughness={0.48} /></mesh>
    <mesh position={[0, 6.85, -12.6]} castShadow><boxGeometry args={[9, 0.6, 5]} /><meshStandardMaterial color="#202729" metalness={0.25} /></mesh>
    {seats.map((seat, i) => <mesh key={i} position={[seat.x, 2.65 + (Math.floor(i / 13) % 8) * 0.11, seat.z]} rotation={[0, seat.yaw, 0]} castShadow>
      <boxGeometry args={[seat.width, 0.32, 0.9]} /><meshStandardMaterial color={i % 5 === 0 ? "#9b2730" : "#6e2027"} roughness={0.8} />
    </mesh>)}
    {/* Warm-lit outer colonnade around the arena. */}
    {Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2;
      const x = Math.cos(a) * 30;
      const z = Math.sin(a) * 30;
      return <group key={i} position={[x, 2.3, z]}>
        <mesh position={[0, 2.5, 0]} castShadow><cylinderGeometry args={[0.32, 0.42, 5, 10]} /><meshStandardMaterial color="#d5c9ad" /></mesh>
        <mesh position={[0, 5.15, 0]}><sphereGeometry args={[0.5, 10, 8]} /><meshStandardMaterial color="#ffe2a0" emissive="#ffb84d" emissiveIntensity={1.4} /></mesh>
        <pointLight position={[0, 4.8, 0]} color="#ffbb69" intensity={0.4} distance={8} />
      </group>;
    })}
    {/* Promenade, planted gardens, and the entrance / retail pavilion from the reference layout. */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-19, 2.34, 1]}><planeGeometry args={[12, 43]} /><meshStandardMaterial color="#d8c49b" /></mesh>
    <mesh position={[-19, 3.5, -21]} castShadow><boxGeometry args={[34, 2.3, 8]} /><meshStandardMaterial color="#a86643" roughness={0.77} /></mesh>
    <mesh position={[-19, 4.72, -21]}><boxGeometry args={[35, 0.24, 8.8]} /><meshStandardMaterial color="#332b27" metalness={0.24} /></mesh>
    <mesh position={[17, 3.7, -21]} castShadow><boxGeometry args={[27, 2.7, 9]} /><meshStandardMaterial color="#713c31" roughness={0.72} /></mesh>
    <mesh position={[17, 5.15, -21]}><boxGeometry args={[28, 0.25, 9.5]} /><meshStandardMaterial color="#cc7548" emissive="#8f3d21" emissiveIntensity={0.25} /></mesh>
    {/* Sinuous garden promenade with planting beds flanking its bends. */}
    <mesh position={[-27, 2.38, 4]} rotation={[0, 0, -0.12]}><boxGeometry args={[9, 0.12, 24]} /><meshStandardMaterial color="#d7c39a" /></mesh>
    <mesh position={[-22, 2.4, 13]} rotation={[0, 0, 0.32]}><boxGeometry args={[9, 0.12, 19]} /><meshStandardMaterial color="#d7c39a" /></mesh>
    {[-1, 1].map((side) => <group key={side} position={[side * 22, 2.5, 5]}>
      <mesh position={[0, 0.28, 0]}><boxGeometry args={[7, 0.55, 17]} /><meshStandardMaterial color="#496744" /></mesh>
      {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[(i % 2 ? 1 : -1) * 1.8, 1.1, -7 + i * 2.2]} castShadow>
        <sphereGeometry args={[0.85, 8, 7]} /><meshStandardMaterial color={i % 2 ? "#3f6842" : "#557746"} />
      </mesh>)}
    </group>)}
    {palms.map((p, i) => <group key={i} position={[p.x, 2.3, p.z]} rotation={[0, p.angle, 0]}>
      <mesh position={[0, 2, 0]}><cylinderGeometry args={[0.18, 0.27, 4, 7]} /><meshStandardMaterial color="#76553a" /></mesh>
      {Array.from({ length: 5 }, (_, leaf) => <mesh key={leaf} position={[Math.cos(leaf * 1.25) * 1.35, 4, Math.sin(leaf * 1.25) * 1.35]} rotation={[0, -leaf * 1.25, 0]}>
        <coneGeometry args={[0.28, 3, 5]} /><meshStandardMaterial color="#397344" side={THREE.DoubleSide} />
      </mesh>)}
    </group>)}
    {lamps.map((lamp, i) => <Lamp key={i} {...lamp} />)}
    {/* Island entry plaza and short bridge-like pier keep the event destination visually distinct. */}
    <mesh position={[0, 2.38, 35]}><boxGeometry args={[13, 0.22, 9]} /><meshStandardMaterial color="#d8c49b" /></mesh>
    <mesh position={[0, 1.35, 43]}><boxGeometry args={[8, 1.2, 9]} /><meshStandardMaterial color="#74583e" /></mesh>
    <pointLight position={[0, 8, 0]} color="#ffb466" intensity={1.5} distance={55} />
  </group>;
}
