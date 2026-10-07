import { Canvas, useFrame } from "@react-three/fiber";
import { Html, Instance, Instances, OrbitControls, RoundedBox } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState, Component, type ReactNode } from "react";
import * as THREE from "three";
import {
  Banknote, Building2, Compass, Crosshair, Minus, Navigation, Plus, X,
  MapPin, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, RotateCcw
} from "lucide-react";
import { getLocations, getMyPlayer, formatNaira, travelTo, type Location, type Player } from "@/lib/game";
import { supabase } from "@/integrations/supabase/client";
import { WorldMapFallback } from "@/components/WorldMapFallback";

type ControlsRef = React.ComponentRef<typeof OrbitControls>;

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

function Avatar({ start, end, moving }: { start: [number, number]; end: [number, number]; moving: boolean }) {
  const group = useRef<THREE.Group>(null);
  const progress = useRef(1);
  const from = useRef(new THREE.Vector3(start[0], .1, start[1]));
  const to = useRef(new THREE.Vector3(end[0], .1, end[1]));
  const lastMoving = useRef(false);

  useEffect(() => {
    if (moving && !lastMoving.current) {
      from.current.set(start[0], .1, start[1]);
      to.current.set(end[0], .1, end[1]);
      progress.current = 0;
    }
    lastMoving.current = moving;
  }, [moving, start, end]);

  useFrame((_, delta) => {
    if (!group.current) return;
    if (progress.current < 1) {
      progress.current = Math.min(1, progress.current + delta / 1.7);
      const t = progress.current < .5 ? 2 * progress.current * progress.current : 1 - Math.pow(-2 * progress.current + 2, 2) / 2;
      const x = from.current.x + (to.current.x - from.current.x) * t;
      const z = from.current.z + (to.current.z - from.current.z) * t;
      group.current.position.set(x, .1, z);
      group.current.rotation.y = Math.atan2(to.current.x - from.current.x, to.current.z - from.current.z);
    }
  });

  useEffect(() => {
    if (!moving && group.current) group.current.position.set(end[0], .1, end[1]);
  }, [moving, end]);

  return (
    <group ref={group}>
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

function LocationPin({ location, selected, onSelect }: { location: Location; selected: boolean; onSelect: (location: Location) => void }) {
  const [x, z] = locationPoint(location);
  const h = heightFor(String(location.id));
  return (
    <group position={[x, h + .45, z]}>
      <mesh onClick={(event) => { event.stopPropagation(); onSelect(location); }}>
        <sphereGeometry args={[.32, 12, 8]} />
        <meshStandardMaterial color={selected ? "#159b72" : "#137c68"} roughness={.55} />
      </mesh>
      <Html center distanceFactor={8} zIndexRange={[100, 0]} pointerEvents="auto">
        <button
          type="button"
          onClick={(event) => { event.stopPropagation(); onSelect(location); }}
          className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-[10px] font-black shadow-[0_4px_16px_rgba(0,0,0,.16)] backdrop-blur-sm transition ${selected ? "border-emerald-500 bg-emerald-600 text-white scale-105" : "border-white bg-white/95 text-[#1d3d36]"}`}
        >
          <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-100 text-emerald-700"><MapPin size={11} /></span>
          {location.name}
        </button>
      </Html>
    </group>
  );
}

function Scene({
  locations, player, selected, onSelect, moving, travelTarget, controlsRef, cameraTarget
}: {
  locations: Location[];
  player: Player;
  selected: Location | null;
  onSelect: (location: Location) => void;
  moving: boolean;
  travelTarget: [number, number];
  controlsRef: React.RefObject<ControlsRef | null>;
  cameraTarget: [number, number];
}) {
  const playerPoint = locations.find((l) => l.id === player.location_id);
  const startPoint = playerPoint ? locationPoint(playerPoint) : [0, 0] as [number, number];
  return (
    <>
      <color attach="background" args={["#dfeadf"]} />
      <fog attach="fog" args={["#dfeadf", 28, 82]} />
      <ambientLight intensity={1.7} />
      <hemisphereLight args={["#ffffff", "#b5cbb5", 1.2]} />
      <directionalLight position={[-18, 28, 14]} intensity={2.2} />
      <RoadGrid />
      <CityBlocks locations={locations} />
      <Lagoon />
      <Palms />
      {locations.map((location) => (
        <LocationPin key={String(location.id)} location={location} selected={selected?.id === location.id} onSelect={onSelect} />
      ))}
      <Avatar start={startPoint} end={travelTarget} moving={moving} />

      <OrbitControls
        ref={controlsRef}
        enableRotate={false}
        enablePan
        enableZoom
        enableDamping
        dampingFactor={0.08}
        minDistance={16}
        maxDistance={58}
        minPolarAngle={THREE.MathUtils.degToRad(35)}
        maxPolarAngle={THREE.MathUtils.degToRad(35)}
        panSpeed={1.05}
        zoomSpeed={0.85}
        target={[cameraTarget[0], 0, cameraTarget[1]]}
        screenSpacePanning
      />
    </>
  );
}

function DPad({ onMove }: { onMove: (x: number, z: number) => void }) {
  return (
    <div className="pointer-events-auto grid grid-cols-3 gap-1.5 rounded-2xl bg-white/92 p-1.5 shadow-xl ring-1 ring-black/5 backdrop-blur">
      <span />
      <button type="button" onClick={() => onMove(0, -3)} className="grid h-10 w-10 place-items-center rounded-xl bg-white text-[#145b4d] shadow-sm"><ArrowUp size={17} /></button>
      <span />
      <button type="button" onClick={() => onMove(-3, 0)} className="grid h-10 w-10 place-items-center rounded-xl bg-white text-[#145b4d] shadow-sm"><ArrowLeft size={17} /></button>
      <button type="button" onClick={() => onMove(0, 3)} className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-600 text-white shadow-sm"><Crosshair size={17} /></button>
      <button type="button" onClick={() => onMove(3, 0)} className="grid h-10 w-10 place-items-center rounded-xl bg-white text-[#145b4d] shadow-sm"><ArrowRight size={17} /></button>
      <span />
      <button type="button" onClick={() => onMove(0, 3)} className="grid h-10 w-10 place-items-center rounded-xl bg-white text-[#145b4d] shadow-sm"><ArrowDown size={17} /></button>
      <span />
    </div>
  );
}

function ThreeMap({ player, onPlayerChange }: { player: Player; onPlayerChange: (p: Player) => void }) {
  const [locations, setLocations] = useState<Location[]>([]);
  const [selected, setSelected] = useState<Location | null>(null);
  const [region, setRegion] = useState("All");
  const [online, setOnline] = useState(1);
  const [now, setNow] = useState(new Date());
  const [moving, setMoving] = useState(false);
  const [cameraTarget, setCameraTarget] = useState<[number, number]>([0, 0]);
  const [travelTarget, setTravelTarget] = useState<[number, number]>([0, 0]);
  const controlsRef = useRef<ControlsRef>(null);

  useEffect(() => {
    void getLocations().then((rows) => {
      setLocations(rows);
      const current = rows.find((l) => l.id === player.location_id) ?? rows[0] ?? null;
      setSelected(current);
      if (current) {
        const point = locationPoint(current);
        setCameraTarget(point);
        setTravelTarget(point);
      }
    }).catch(() => setLocations([]));
  }, [player.location_id]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const channel = supabase.channel("oasis-city-online", { config: { presence: { key: String(player.id) } } });
    channel.on("presence", { event: "sync" }, () => setOnline(Math.max(1, Object.keys(channel.presenceState()).length)));
    channel.subscribe(async (status) => {
      if (status === "SUBSCRIBED") await channel.track({ player_id: player.id, at: new Date().toISOString() });
    });
    return () => { void supabase.removeChannel(channel); };
  }, [player.id]);

  const regions = useMemo(() => ["All", ...Array.from(new Set(locations.map(regionOf)))], [locations]);
  const visibleLocations = useMemo(() => region === "All" ? locations : locations.filter((l) => regionOf(l) === region), [locations, region]);
  const currentLocation = locations.find((l) => l.id === player.location_id) ?? null;

  useEffect(() => {
    if (currentLocation && !moving) {
      const p = locationPoint(currentLocation);
      setTravelTarget(p);
      setCameraTarget(p);
      if (controlsRef.current) {
        controlsRef.current.target.set(p[0], 0, p[1]);
        controlsRef.current.update();
      }
    }
  }, [currentLocation?.id, moving]);

  const panTo = (location: Location) => {
    const p = locationPoint(location);
    setCameraTarget(p);
    if (controlsRef.current) {
      controlsRef.current.target.set(p[0], 0, p[1]);
      controlsRef.current.update();
    }
  };

  const selectRegion = (value: string) => {
    setRegion(value);
    const target = (value === "All" ? currentLocation : locations.find((l) => regionOf(l) === value)) ?? locations[0];
    if (target) {
      setSelected(target);
      panTo(target);
    }
  };

  const selectLocation = (location: Location) => {
    setSelected(location);
    panTo(location);
  };

  const nudgeCamera = (dx: number, dz: number) => {
    const next: [number, number] = [clamp(cameraTarget[0] + dx, -34, 34), clamp(cameraTarget[1] + dz, -34, 34)];
    setCameraTarget(next);
    if (controlsRef.current) {
      controlsRef.current.target.set(next[0], 0, next[1]);
      controlsRef.current.update();
    }
  };

  const zoom = (amount: number) => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (amount < 0) controls.dollyIn(1.18);
    else controls.dollyOut(1.18);
    controls.update();
  };

  const reset = () => {
    if (currentLocation) panTo(currentLocation);
    const controls = controlsRef.current;
    if (controls) {
      controls.reset();
      if (currentLocation) {
        const p = locationPoint(currentLocation);
        controls.target.set(p[0], 0, p[1]);
        controls.update();
      }
    }
  };

  const travel = async () => {
    if (!selected || selected.id === player.location_id || moving || player.is_banned || player.is_frozen) return;
    const destination = locationPoint(selected);
    const source = currentLocation ? locationPoint(currentLocation) : destination;
    setTravelTarget(source);
    setMoving(true);
    try {
      await travelTo(selected.id);
      setTravelTarget(destination);
      await new Promise((resolve) => window.setTimeout(resolve, 1750));
      const updated = await getMyPlayer();
      if (updated) onPlayerChange(updated);
      setSelected(selected);
      panTo(selected);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Travel failed.");
    } finally {
      setMoving(false);
    }
  };

  const mood = Number(player.happiness ?? player.mood ?? 92);
  const timeText = now.toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" });

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-[#dfeadf] text-[#18352f]">
      <MapErrorBoundary fallback={<WorldMapFallback player={player} onPlayerChange={onPlayerChange} />}>
        <Canvas
          className="absolute inset-0"
          camera={{ fov: 45, near: .1, far: 120, position: [28, 30, 28] }}
          dpr={[1, 1.5]}
          frameloop="always"
          gl={{ antialias: false, powerPreference: "high-performance", alpha: false }}
          fallback={<WorldMapFallback player={player} onPlayerChange={onPlayerChange} />}
        >
          <Scene
            locations={visibleLocations}
            player={player}
            selected={selected}
            onSelect={selectLocation}
            moving={moving}
            travelTarget={travelTarget}
            controlsRef={controlsRef}
            cameraTarget={cameraTarget}
          />
        </Canvas>
      </MapErrorBoundary>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-start justify-between gap-2 p-3 sm:p-5">
        <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/70 bg-white/92 px-3 py-2 shadow-xl backdrop-blur-xl">
          <span className="text-lg">◷</span><span className="text-sm font-black">{timeText}</span>
          <span className="mx-1 h-5 w-px bg-black/10" />
          <span className="text-lg">😄</span><span className="text-sm font-black">{mood >= 80 ? "Very Happy" : mood >= 60 ? "Happy" : mood >= 40 ? "Okay" : "Low"}</span>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="rounded-full border border-white bg-white/95 px-4 py-2 text-sm font-black text-[#18352f] shadow-xl"><Banknote size={17} className="mr-1 inline text-emerald-700" />{formatNaira(player.balance)}</div>
          <div className="rounded-full border border-white/70 bg-white/92 px-3 py-2 text-sm font-black shadow-xl"><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" />Online: {online.toLocaleString()}</div>
        </div>
      </div>

      <div className="absolute left-1/2 top-[74px] z-40 flex max-w-[calc(100%-24px)] -translate-x-1/2 gap-2 overflow-x-auto pb-1 scrollbar-none">
        {regions.map((item) => (
          <button key={item} type="button" onClick={() => selectRegion(item)} className={`shrink-0 rounded-full border px-5 py-2.5 text-sm font-black shadow-lg backdrop-blur-xl ${region === item ? "border-emerald-500 bg-emerald-600 text-white" : "border-white bg-white/95 text-[#18352f]"}`}>
            {item}
          </button>
        ))}
      </div>

      <div className="pointer-events-none absolute bottom-5 left-4 z-50 sm:left-6">
        <DPad onMove={nudgeCamera} />
      </div>

      <div className="absolute bottom-5 right-4 z-50 flex flex-col gap-2 sm:right-6">
        <button type="button" onClick={reset} className="grid h-12 w-12 place-items-center rounded-full border border-white bg-white/95 text-[#145b4d] shadow-xl" title="Compass"><Compass size={20} /></button>
        <div className="overflow-hidden rounded-full border border-white bg-white/95 shadow-xl">
          <button type="button" onClick={() => zoom(-1)} className="grid h-12 w-12 place-items-center text-[#145b4d]"><Plus size={21} /></button>
          <div className="mx-3 border-t border-black/10" />
          <button type="button" onClick={() => zoom(1)} className="grid h-12 w-12 place-items-center text-[#145b4d]"><Minus size={21} /></button>
        </div>
      </div>

      {selected && (
        <div className="absolute bottom-0 left-0 right-0 z-50 rounded-t-[2rem] border-t border-white bg-white/96 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-[0_-20px_50px_rgba(42,70,58,.2)] backdrop-blur-2xl sm:left-1/2 sm:right-5 sm:bottom-5 sm:max-w-md sm:-translate-x-1/2 sm:rounded-[2rem] sm:border">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-black/10 sm:hidden" />
          <div className="flex items-start gap-3">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700"><Building2 size={21} /></div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-3">
                <h2 className="truncate text-base font-black text-[#18352f]">{selected.name}</h2>
                <button type="button" onClick={() => setSelected(null)} className="rounded-full p-1 text-black/40"><X size={18} /></button>
              </div>
              <p className="mt-1 line-clamp-2 text-xs leading-5 text-black/55">{selected.description || "Explore this part of Oasis City and discover what is happening nearby."}</p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => void travel()} disabled={moving || selected.id === player.location_id || player.is_banned || player.is_frozen} className="rounded-xl bg-emerald-600 px-4 py-3 text-sm font-black text-white disabled:opacity-40">{moving ? "Moving..." : selected.id === player.location_id ? "You are here" : "Travel"}</button>
            <button type="button" onClick={() => window.location.assign(actionFor(selected).route)} className="rounded-xl border border-black/10 bg-[#edf6f1] px-4 py-3 text-sm font-black text-[#18352f]">{actionFor(selected).label}</button>
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute bottom-2 left-1/2 hidden -translate-x-1/2 items-center gap-2 rounded-full bg-white/88 px-3 py-1.5 text-[9px] font-bold text-[#37645a] shadow-lg backdrop-blur sm:flex">
        <RotateCcw size={12} /> Drag to pan · pinch/scroll to zoom
      </div>
    </div>
  );
}

export function WorldMap(props: { player: Player; onPlayerChange: (p: Player) => void }) {
  const [webgl, setWebgl] = useState(true);
  useEffect(() => setWebgl(webglAvailable()), []);
  if (!webgl) return <WorldMapFallback {...props} />;
  return <ThreeMap {...props} />;
}
