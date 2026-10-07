import { Canvas, useFrame } from "@react-three/fiber";
import { Html, Instance, Instances, OrbitControls, RoundedBox } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState, Component, type ReactNode, type ComponentRef } from "react";
import * as THREE from "three";
import {
  Banknote, Building2, Compass, Crosshair, Minus, Navigation, Plus, X,
  MapPin, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, RotateCcw
} from "lucide-react";
import { getLocations, getMyPlayer, formatNaira, travelTo, type Location, type Player } from "@/lib/game";
import { supabase } from "@/integrations/supabase/client";
import { WorldMapFallback } from "@/components/WorldMapFallback";

type ControlsRef = ComponentRef<typeof OrbitControls>;

const WORLD = 76;
const HALF = WORLD / 2;
const ROAD_STEP = 10.8;
const ROAD_WIDTH = 3.25;
const toWorld = (value: number) => (Number(value ?? 50) - 50) * 0.72;
const locationPoint = (location: Location): [number, number] => [toWorld(location.map_x), toWorld(location.map_y)];

function hash(value: string) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) h = Math.imul(h ^ value.charCodeAt(i), 16777619);
  return Math.abs(h >>> 0);
}
function heightFor(id: string) { return 2.8 + (hash(id) % 7) * 0.55; }
function widthFor(id: string) { return 3.3 + (hash(id + "w") % 4) * 0.55; }
function depthFor(id: string) { return 3.1 + (hash(id + "d") % 4) * 0.55; }
function regionOf(location: Location) { return String(location.region ?? location.zone ?? location.district ?? "Oasis City"); }
function actionFor(location: Location) {
  const icon = String(location.icon ?? "").toLowerCase();
  if (icon.includes("house")) return { label: "Enter", route: "/home" };
  if (icon.includes("shopping") || icon.includes("shop")) return { label: "Shop", route: "/city" };
  return { label: "Visit", route: "/city" };
}
function clamp(v: number, min: number, max: number) { return Math.max(min, Math.min(max, v)); }

function webglAvailable() {
  if (typeof window === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

class MapErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function RoadGrid() {
  const lines = useMemo(() => {
    const values: number[] = [];
    for (let p = -32.4; p <= 32.4; p += ROAD_STEP) values.push(p);
    return values;
  }, []);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, 0]}>
        <planeGeometry args={[WORLD, WORLD]} />
        <meshStandardMaterial color="#b9cfbb" roughness={1} />
      </mesh>

      <Instances limit={lines.length * 2}>
        <boxGeometry args={[WORLD, 0.08, ROAD_WIDTH]} />
        <meshStandardMaterial color="#707a7b" roughness={0.95} />
        {lines.map((z) => <Instance key={`h${z}`} position={[0, 0, z]} />)}
      </Instances>
      <Instances limit={lines.length * 2}>
        <boxGeometry args={[ROAD_WIDTH, 0.08, WORLD]} />
        <meshStandardMaterial color="#707a7b" roughness={0.95} />
        {lines.map((x) => <Instance key={`v${x}`} position={[x, 0.01, 0]} />)}
      </Instances>

      <Instances limit={lines.length * 20}>
        <boxGeometry args={[0.85, 0.035, 0.16]} />
        <meshStandardMaterial color="#f2f2ea" />
        {lines.flatMap((x) => [-24, -18, -12, -6, 0, 6, 12, 18, 24].map((z, i) => (
          <Instance key={`dash-x-${x}-${i}`} position={[x, 0.06, z]} />
        )))}
      </Instances>
      <Instances limit={lines.length * 20}>
        <boxGeometry args={[0.16, 0.035, 0.85]} />
        <meshStandardMaterial color="#f2f2ea" />
        {lines.flatMap((z) => [-24, -18, -12, -6, 0, 6, 12, 18, 24].map((x, i) => (
          <Instance key={`dash-z-${z}-${i}`} position={[x, 0.07, z]} />
        )))}
      </Instances>

      {lines.map((x) => lines.map((z) => (
        <group key={`cross-${x}-${z}`} position={[x, 0.08, z]}>
          {[-1.15, -0.7, -0.25, 0.25, 0.7, 1.15].map((offset) => (
            <mesh key={offset} position={[offset, 0, 0]}>
              <boxGeometry args={[0.22, 0.035, ROAD_WIDTH * 0.72]} />
              <meshStandardMaterial color="#f7f7ef" />
            </mesh>
          ))}
        </group>
      )))}
    </group>
  );
}

function CityBlocks({ locations }: { locations: Location[] }) {
  const generic = useMemo(() => {
    const result: Array<{ id: string; x: number; z: number; h: number; w: number; d: number }> = [];
    let i = 0;
    for (let row = -3; row <= 2; row++) {
      for (let col = -3; col <= 2; col++) {
        const x = col * ROAD_STEP + ROAD_STEP / 2;
        const z = row * ROAD_STEP + ROAD_STEP / 2;
        if (Math.abs(x) < 4 && Math.abs(z) < 4) continue;
        const id = `block-${row}-${col}`;
        result.push({ id, x, z, h: 2.2 + (hash(id) % 8) * 0.45, w: 4.2 + (hash(id + "w") % 4) * .45, d: 4 + (hash(id + "d") % 4) * .45 });
        i++;
      }
    }
    return result;
  }, []);

  const locationBuildings = useMemo(() => locations.map((location) => {
    const [x, z] = locationPoint(location);
    return { location, x, z, h: heightFor(String(location.id)), w: widthFor(String(location.id)), d: depthFor(String(location.id)) };
  }), [locations]);

  const windows = useMemo(() => {
    const list: Array<{ x: number; y: number; z: number; rot: number }> = [];
    for (const b of [...generic, ...locationBuildings.map((v) => ({ ...v, id: String(v.location.id) }))]) {
      const floors = Math.max(2, Math.floor(b.h / 1.2));
      for (let floor = 0; floor < floors; floor++) {
        const y = 0.7 + floor * 1.0;
        list.push({ x: b.x - b.w * .23, y, z: b.z - b.d / 2 - .025, rot: 0 });
        list.push({ x: b.x + b.w * .23, y, z: b.z - b.d / 2 - .025, rot: 0 });
        list.push({ x: b.x - b.w * .23, y, z: b.z + b.d / 2 + .025, rot: Math.PI });
        list.push({ x: b.x + b.w * .23, y, z: b.z + b.d / 2 + .025, rot: Math.PI });
      }
    }
    return list;
  }, [generic, locationBuildings]);

  return (
    <group>
      <Instances limit={generic.length + locationBuildings.length}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#eeeae0" roughness={0.86} />
        {generic.map((b) => <Instance key={b.id} position={[b.x, b.h / 2, b.z]} scale={[b.w, b.h, b.d]} />)}
      </Instances>

      {locationBuildings.map((b) => (
        <group key={String(b.location.id)} position={[b.x, 0, b.z]}>
          <RoundedBox args={[b.w, b.h, b.d]} radius={0.22} smoothness={2} bevelSegments={2} position={[0, b.h / 2, 0]}>
            <meshStandardMaterial color="#f1eee6" roughness={0.8} />
          </RoundedBox>
          <mesh position={[0, b.h + .12, 0]}>
            <boxGeometry args={[b.w * .65, .18, b.d * .65]} />
            <meshStandardMaterial color="#d7d2c7" roughness={1} />
          </mesh>
        </group>
      ))}

      <Instances limit={windows.length}>
        <boxGeometry args={[0.38, 0.42, 0.05]} />
        <meshStandardMaterial color="#a7c9c5" roughness={0.55} metalness={0.08} />
        {windows.map((w, i) => <Instance key={i} position={[w.x, w.y, w.z]} rotation={[0, w.rot, 0]} />)}
      </Instances>

      {generic.slice(0, 16).map((b, i) => (
        <mesh key={`roof-${b.id}`} position={[b.x, b.h + .2, b.z]} rotation={[0, (i % 4) * Math.PI / 4, 0]}>
          <boxGeometry args={[Math.min(b.w, 1.4), .18, Math.min(b.d, 1.4)]} />
          <meshStandardMaterial color="#d0cbc0" />
        </mesh>
      ))}
    </group>
  );
}

function Palms() {
  const palms = [
    [-30, 1.8, -29], [-18, 1.8, 29], [29, 1.8, -20], [25, 1.8, 25], [-27, 1.8, 19], [15, 1.8, 15],
  ] as const;
  return <group>{palms.map(([x, y, z], i) => (
    <group key={i} position={[x, 0, z]}>
      <mesh position={[0, 1.6, 0]} rotation={[0, 0, (i % 2 ? .06 : -.06)]}>
        <cylinderGeometry args={[.13, .2, 3.2, 7]} />
        <meshStandardMaterial color="#9a7a55" roughness={1} />
      </mesh>
      <mesh position={[0, 3.2, 0]}>
        <sphereGeometry args={[1.05, 8, 4]} />
        <meshStandardMaterial color="#4f8c58" roughness={1} flatShading />
      </mesh>
    </group>
  ))}</group>;
}

function Lagoon() {
  return (
    <group rotation={[0, -.16, 0]} position={[18, .015, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[12, 72]} />
        <meshStandardMaterial color="#78b8bd" roughness={.4} metalness={.05} />
      </mesh>
      <mesh position={[0, .02, 0]}>
        <boxGeometry args={[13, .08, 72]} />
        <meshStandardMaterial color="#a8c3b3" transparent opacity={.35} />
      </mesh>
    </group>
  );
}

function snapRoad(value: number) {
  const nearest = Math.round(value / ROAD_STEP) * ROAD_STEP;
  return clamp(nearest, -32.4, 32.4);
}

function Avatar({ start, end, moving }: { start: [number, number]; end: [number, number]; moving: boolean }) {
  const group = useRef<THREE.Group>(null);
  const progress = useRef(1);
  const waypointIndex = useRef(0);
  const path = useMemo(() => {
    const [sx, sz] = start;
    const [ex, ez] = end;
    const roadX = snapRoad(sx);
    const roadZ = snapRoad(ez);
    return [
      new THREE.Vector3(sx, .1, sz),
      new THREE.Vector3(roadX, .1, sz),
      new THREE.Vector3(roadX, .1, roadZ),
      new THREE.Vector3(ex, .1, roadZ),
      new THREE.Vector3(ex, .1, ez),
    ];
  }, [start, end]);

  useEffect(() => {
    if (moving) {
      progress.current = 0;
      waypointIndex.current = 0;
    }
  }, [moving, end]);

  useFrame((_, delta) => {
    if (!group.current) return;
    if (!moving || path.length < 2) {
      if (!moving) group.current.position.set(end[0], .1, end[1]);
      return;
    }
    const from = path[waypointIndex.current];
    const to = path[Math.min(waypointIndex.current + 1, path.length - 1)];
    const segmentDistance = Math.max(.1, from.distanceTo(to));
    progress.current = Math.min(1, progress.current + delta / Math.max(.18, segmentDistance * .11));
    const t = progress.current < .5 ? 2 * progress.current * progress.current : 1 - Math.pow(-2 * progress.current + 2, 2) / 2;
    group.current.position.lerpVectors(from, to, t);
    group.current.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
    if (progress.current >= 1 && waypointIndex.current < path.length - 2) {
      waypointIndex.current += 1;
      progress.current = 0;
    }
  });

  return (
    <group ref={group} position={[start[0], .1, start[1]]}>
      <mesh position={[0, .7, 0]}>
        <capsuleGeometry args={[.22, .55, 4, 8]} />
        <meshStandardMaterial color="#16846b" roughness={.8} />
      </mesh>
      <mesh position={[0, 1.35, 0]}>
        <sphereGeometry args={[.25, 12, 8]} />
        <meshStandardMaterial color="#7d513c" roughness={.8} />
      </mesh>
      <Html center position={[0, 1.9, 0]} distanceFactor={8} pointerEvents="none">
        <div className="rounded-full bg-white px-2 py-1 text-[9px] font-black text-[#145b4d] shadow-lg">YOU</div>
      </Html>
    </group>
  );
}

