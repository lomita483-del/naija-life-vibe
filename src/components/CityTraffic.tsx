import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { advanceTrafficProgress, type TrafficSignal } from "@/lib/trafficFollowing";

type VehicleState = { lane: number; progress: number; speed: number; direction: 1 | -1; color: string };

const ROAD_ROWS = [-32.4, -21.6, -10.8, 0, 10.8, 21.6, 32.4];
const PAINT = ["#e2b52f", "#f1eee4", "#c83f35", "#3d6c83", "#202629", "#3f785b"];

export function CityTraffic() {
  const vehicles = useMemo<VehicleState[]>(() => Array.from({ length: 28 }, (_, index) => {
    const lane = index % ROAD_ROWS.length;
    const direction: 1 | -1 = lane % 2 === 0 ? 1 : -1;
    return {
      lane,
      progress: (Math.floor(index / ROAD_ROWS.length) * 0.24 + (index % 3) * 0.055) % 1,
      speed: 3.2 + (index % 4) * 0.35,
      direction,
      color: PAINT[index % PAINT.length],
    };
  }), []);
  const refs = useRef<(THREE.Group | null)[]>([]);
  const signalClock = useRef(0);
  const dummy = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    signalClock.current += Math.min(delta, 0.05);
    const phase = signalClock.current % 12;
    const signal: TrafficSignal = phase < 5 ? "green" : phase < 6 ? "amber" : "red";

    vehicles.forEach((vehicle, index) => {
      const leader = vehicles.find((candidate, candidateIndex) =>
        candidateIndex !== index &&
        candidate.lane === vehicle.lane &&
        candidate.direction === vehicle.direction &&
        ((candidate.progress - vehicle.progress + 1) % 1) > 0.001
      );
      const result = advanceTrafficProgress(
        vehicle.progress,
        vehicle.speed,
        delta,
        {
          laneLength: 76,
          maxSpeed: 4.8,
          leaderProgress: leader?.progress,
          minimumGap: 7,
          stopProgress: vehicle.direction > 0 ? 0.5 : 0.5,
          signal: signal,
        },
      );
      vehicle.progress = result.progress;
      vehicle.speed = result.speed;

      const group = refs.current[index];
      if (!group) return;
      const x = (vehicle.progress - 0.5) * 76 * vehicle.direction;
      const z = ROAD_ROWS[vehicle.lane] + (vehicle.direction > 0 ? 0.72 : -0.72);
      group.position.set(x, 0.15, z);
      group.rotation.y = vehicle.direction > 0 ? Math.PI / 2 : -Math.PI / 2;
    });
  });

  return (
    <group>
      {vehicles.map((vehicle, index) => (
        <group key={index} ref={(node) => { refs.current[index] = node; }}>
          <mesh castShadow>
            <boxGeometry args={[1.25, 0.62, 2.25]} />
            <meshStandardMaterial color={vehicle.color} roughness={0.62} metalness={0.12} />
          </mesh>
          <mesh position={[0, 0.35, -0.1]}>
            <boxGeometry args={[1.05, 0.42, 1.15]} />
            <meshStandardMaterial color="#263943" roughness={0.35} metalness={0.1} />
          </mesh>
          <mesh position={[0, -0.22, 0.83]}>
            <boxGeometry args={[0.9, 0.12, 0.05]} />
            <meshStandardMaterial color="#fff1c2" emissive="#fff1c2" emissiveIntensity={0.2} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
