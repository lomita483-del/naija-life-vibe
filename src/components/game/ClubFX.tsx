import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { PlayerAvatar3D, avatarUrlFor } from "@/components/game/PlayerAvatar3D";
import type { ClubEvent } from "@/lib/club";

const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");
const TIER_COLOR = ["#7bffb0", "#7bffb0", "#ffd24a", "#ff7ad9", "#6ad7ff", "#ff5a4a", "#ffffff"];
export const tierTitle = (kind: string, tier: number) =>
  kind === "bottle" ? ["", "BOTTLE SERVICE", "VIP BOTTLE", "DOM P ENERGY", "BIG SPENDER BOTTLE", "KING OF THE CLUB", "PRESIDENTIAL!!!"][Math.min(6, tier)]!
  : kind === "spray" ? ["", "MONEY RAIN", "BIG SPRAY", "SERIOUS BALLER", "MONEY MOGUL", "LEGEND SPRAYER"][Math.min(5, tier)]!
  : kind === "drink" ? "DRINKS ON THEM" : "SHOWDOWN CHAMPION";

/** Falling banknotes around a spot. More money = more notes, higher tiers turn golden. */
function MoneyRain({ x, z, tier, start }: { x: number; z: number; tier: number; start: number }) {
  const n = 40 + tier * 45;
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(() => Array.from({ length: n }, () => ({ a: Math.random() * 6.28, r: Math.random() * (1.2 + tier * .5), ph: Math.random() * 5, sp: 1.6 + Math.random() * 1.6, rot: Math.random() * 6 })), [n, tier]);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    seeds.forEach((s, i) => {
      const fall = ((t * s.sp + s.ph) % 5.2) / 5.2;
      dummy.position.set(x + Math.cos(s.a + t * .3) * s.r, 6 - fall * 6, z + Math.sin(s.a + t * .3) * s.r);
      dummy.rotation.set(t * 2 + s.rot, t * 1.4 + s.ph, t * 1.7);
      dummy.scale.setScalar(1);
      dummy.updateMatrix(); mesh.current.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  const gold = tier >= 4;
  return <instancedMesh ref={mesh} args={[undefined, undefined, n]} frustumCulled={false} key={start}>
    <planeGeometry args={[.42, .2]} />
    <meshStandardMaterial color={gold ? "#ffd24a" : "#4fd37a"} emissive={gold ? "#ffb300" : "#18a04a"} emissiveIntensity={.6} side={THREE.DoubleSide} />
  </instancedMesh>;
}

/** Pulsing coloured lights + a light cone on the spot being celebrated. */
function Beam({ x, z, tier }: { x: number; z: number; tier: number }) {
  const l1 = useRef<THREE.PointLight>(null!), ring = useRef<THREE.Mesh>(null!), cone = useRef<THREE.Mesh>(null!);
  const col = TIER_COLOR[Math.min(tier, 6)]!;
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (l1.current) l1.current.intensity = 2.5 + Math.sin(t * (4 + tier)) * 2;
    if (ring.current) { const s = 1 + ((t * .8) % 1) * 2.2; ring.current.scale.set(s, s, 1); (ring.current.material as THREE.MeshBasicMaterial).opacity = 1 - ((t * .8) % 1); }
    if (cone.current) cone.current.rotation.y = t * (1 + tier * .3);
  });
  return <group position={[x, 0, z]}>
    <pointLight ref={l1} position={[0, 3, 0]} color={col} distance={9} />
    <mesh ref={ring} position={[0, .05, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[.8, 1, 40]} /><meshBasicMaterial color={col} transparent opacity={.8} side={THREE.DoubleSide} /></mesh>
    <mesh ref={cone} position={[0, 3.5, 0]}><coneGeometry args={[1.5 + tier * .2, 7, 24, 1, true]} /><meshBasicMaterial color={col} transparent opacity={.14} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
    {tier >= 3 && [0, 1, 2, 3].map(i => <mesh key={i} position={[Math.cos(i * 1.57) * 1.6, 3, Math.sin(i * 1.57) * 1.6]} rotation={[0, 0, 0]}><cylinderGeometry args={[.03, .03, 6, 6]} /><meshBasicMaterial color={col} transparent opacity={.5} blending={THREE.AdditiveBlending} /></mesh>)}
  </group>;
}

/** The club NPC carries the bottle from the bar to the exact spot of the player who ordered it. */
function BottleDelivery({ e, offset }: { e: ClubEvent; offset: number }) {
  const g = useRef<THREE.Group>(null!);
  const spark = useRef<THREE.PointLight>(null!);
  const [arrived, setArrived] = useState(false);
  const tx = (e.x ?? 0) + .9, tz = (e.z ?? 0) + .4, bx = 0, bz = -6.6;
  const col = TIER_COLOR[Math.min(e.tier, 6)]!;
  useFrame(() => {
    const el = Date.now() + offset - new Date(e.show_at).getTime();
    const k = Math.min(1, Math.max(0, el / 4500));
    if (g.current) {
      g.current.position.set(bx + (tx - bx) * k, 0, bz + (tz - bz) * k);
      g.current.rotation.y = k < 1 ? Math.atan2(tx - bx, tz - bz) : Math.PI;
    }
    if ((k >= 1) !== arrived) setArrived(k >= 1);
    if (spark.current) spark.current.intensity = 1.5 + Math.random() * 2.5;
  });
  return <group ref={g}>
    <PlayerAvatar3D url={avatarUrlFor("female")} gender="female" name="VIP Waitress" animation={arrived ? "dance" : "walk"} style={{ shirt: "#111111", outfit: "party" }} scale={.85} />
    <group position={[.35, 1.25, .25]}>
      <mesh><cylinderGeometry args={[.07, .09, .32, 12]} /><meshStandardMaterial color={col} emissive={col} emissiveIntensity={.9} metalness={.6} roughness={.2} /></mesh>
      <mesh position={[0, .26, 0]}><cylinderGeometry args={[.025, .05, .2, 10]} /><meshStandardMaterial color="#d9d9d9" metalness={.8} roughness={.2} /></mesh>
      <pointLight ref={spark} position={[0, .55, 0]} color="#fff2a8" distance={4} />
      {[0, 1, 2, 3, 4, 5].map(i => <mesh key={i} position={[Math.cos(i) * .12, .45 + (i % 3) * .08, Math.sin(i) * .12]}><sphereGeometry args={[.025, 6, 6]} /><meshBasicMaterial color="#fff6c0" /></mesh>)}
    </group>
  </group>;
}

function NameHype({ e }: { e: ClubEvent }) {
  const col = TIER_COLOR[Math.min(e.tier, 6)]!;
  const big = 12 + e.tier * 3;
  return <Html position={[e.x ?? 0, 3.6 + e.tier * .15, e.z ?? 0]} center distanceFactor={11} zIndexRange={[20, 0]} pointerEvents="none">
    <div style={{ textAlign: "center", whiteSpace: "nowrap", color: col, textShadow: `0 0 12px ${col}, 0 2px 4px #000`, animation: "clubpulse .8s ease-in-out infinite alternate" }}>
      <div style={{ fontSize: big, fontWeight: 900, letterSpacing: 1 }}>{e.player_name}</div>
      <div style={{ fontSize: 10 + e.tier, fontWeight: 800 }}>{e.kind === "spray" ? `sprayed ${naira(e.amount)}${e.target_name ? " on " + e.target_name : ""}` : e.kind === "bottle" ? `ordered ${e.item}` : e.kind === "drink" ? `bought ${e.target_name} a drink` : e.item}</div>
      <div style={{ fontSize: 9 + e.tier, fontWeight: 900, opacity: .95 }}>{tierTitle(e.kind, e.tier)}</div>
    </div>
  </Html>;
}

export function ClubFX({ events, offset }: { events: ClubEvent[]; offset: number }) {
  const now = Date.now() + offset;
  const active = events.filter(e => new Date(e.show_at).getTime() <= now && new Date(e.ends_at).getTime() > now);
  return <>
    {active.map(e => {
      const x = e.x ?? 0, z = e.z ?? 0, start = new Date(e.show_at).getTime();
      return <group key={e.id}>
        <Beam x={x} z={z} tier={e.tier} />
        {e.kind === "spray" && <MoneyRain x={x} z={z} tier={e.tier} start={start} />}
        {e.kind === "bottle" && <BottleDelivery e={e} offset={offset} />}
        {e.kind === "showdown" && <MoneyRain x={0} z={0} tier={3} start={start} />}
        <NameHype e={e} />
      </group>;
    })}
    <Html fullscreen pointerEvents="none"><style>{"@keyframes clubpulse{from{transform:scale(1)}to{transform:scale(1.12)}}"}</style></Html>
  </>;
}
