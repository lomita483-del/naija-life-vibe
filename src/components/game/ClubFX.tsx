import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { PlayerAvatar3D } from "@/components/game/PlayerAvatar3D";
import { characterUrl } from "@/lib/characters";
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

const CREW_URLS = [characterUrl("default", "female"), characterUrl("default", "female")];
const ROOM_X = 8.6, ROOM_Z = 6.6;
const clampRoom = (x: number, z: number): [number, number] => [THREE.MathUtils.clamp(x, -ROOM_X, ROOM_X), THREE.MathUtils.clamp(z, -ROOM_Z, ROOM_Z)];

/** A name banner on two poles, drawn on a canvas so the ordering player's name is on it. */
function BannerCloth({ name, title, col }: { name: string; title: string; col: string }) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256;
    const g = c.getContext("2d")!;
    const gr = g.createLinearGradient(0, 0, 512, 256); gr.addColorStop(0, "#1b0a2e"); gr.addColorStop(1, "#4b1240");
    g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    g.strokeStyle = col; g.lineWidth = 10; g.strokeRect(8, 8, 496, 240);
    g.fillStyle = col; g.textAlign = "center"; g.shadowColor = col; g.shadowBlur = 18;
    let size = 84; g.font = `900 ${size}px sans-serif`;
    while (g.measureText(name).width > 440 && size > 28) { size -= 4; g.font = `900 ${size}px sans-serif`; }
    g.fillText(name, 256, 125);
    g.font = "800 30px sans-serif"; g.fillStyle = "#ffffff"; g.shadowBlur = 8; g.fillText(title, 256, 200);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }, [name, title, col]);
  return <group position={[0, 2.55, 0]}>
    <mesh position={[-.82, -.35, 0]}><cylinderGeometry args={[.025, .025, 1.5, 6]} /><meshBasicMaterial color="#d9d9d9" /></mesh>
    <mesh position={[.82, -.35, 0]}><cylinderGeometry args={[.025, .025, 1.5, 6]} /><meshBasicMaterial color="#d9d9d9" /></mesh>
    <mesh><planeGeometry args={[1.6, .8]} /><meshBasicMaterial map={tex} side={THREE.DoubleSide} toneMapped={false} /></mesh>
  </group>;
}

function BottleProp({ col, big }: { col: string; big?: boolean }) {
  const sp = useRef<THREE.PointLight>(null!);
  useFrame(() => { if (sp.current) sp.current.intensity = .8 + Math.random() * 1.8; });
  return <group scale={big ? 1.3 : 1}>
    <mesh><cylinderGeometry args={[.07, .09, .32, 12]} /><meshStandardMaterial userData={{ hype: true }} color={col} emissive={col} emissiveIntensity={.9} metalness={.6} roughness={.2} /></mesh>
    <mesh position={[0, .26, 0]}><cylinderGeometry args={[.025, .05, .2, 10]} /><meshStandardMaterial userData={{ hype: true }} color="#d9d9d9" metalness={.8} roughness={.2} /></mesh>
    <pointLight ref={sp} userData={{ hype: true }} position={[0, .55, 0]} color="#fff2a8" distance={4} decay={2} />
    {[0, 1, 2, 3, 4, 5].map(i => <mesh key={i} position={[Math.cos(i) * .12, .45 + (i % 3) * .08, Math.sin(i) * .12]}><sphereGeometry args={[.025, 6, 6]} /><meshBasicMaterial color="#fff6c0" /></mesh>)}
  </group>;
}

function StickLight({ col, seed }: { col: string; seed: number }) {
  const g = useRef<THREE.Group>(null!), l = useRef<THREE.PointLight>(null!);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (g.current) { g.current.rotation.z = Math.sin(t * 7 + seed) * .7; g.current.rotation.x = Math.cos(t * 5 + seed) * .4; }
    if (l.current) l.current.intensity = Math.random() < .25 ? .2 : 1.4 + Math.random() * 1.2;
  });
  return <group ref={g}>
    <mesh position={[0, .45, 0]}><cylinderGeometry args={[.035, .035, .9, 8]} /><meshStandardMaterial userData={{ hype: true }} color={col} emissive={col} emissiveIntensity={2.2} toneMapped={false} /></mesh>
    <pointLight ref={l} userData={{ hype: true }} position={[0, .6, 0]} color={col} distance={4.5} decay={2} />
  </group>;
}

/** The VIP bottle parade: a banner bearer in front, the bottle carrier second, light-stick wavers and bottle dancers behind.
 *  They dance a slow lap of the club, then gather around the player who ordered. */
function BottleCrew({ e, offset }: { e: ClubEvent; offset: number }) {
  const col = TIER_COLOR[Math.min(e.tier, 6)]!;
  const n = 5 + Math.min(3, Math.floor(e.tier / 2));
  const T = clampRoom(e.x ?? 0, e.z ?? 0);
  const E = clampRoom(T[0], T[1] + 2.4);
  const t0 = new Date(e.show_at).getTime(), dur = Math.max(10, (new Date(e.ends_at).getTime() - t0) / 1000);
  const plan = useMemo(() => {
    const A: [number, number] = [0, -4.4];
    const full: [number, number][] = [A, [-7.4, -3.4], [-7.6, 0.6], [-3.2, 3.4], [3.2, 3.4], [7.6, 0.6], [7.4, -3.4], E];
    const short: [number, number][] = [A, [T[0] < 0 ? 5.2 : -5.2, -1.2], E];
    const len = (pts: [number, number][]) => pts.reduce((a, p, i) => i ? a + Math.hypot(p[0] - pts[i - 1]![0], p[1] - pts[i - 1]![1]) : 0, 0);
    const walkT = dur * .62, speed = 1.25;
    const pts = len(full) / speed <= walkT ? full : short;
    const L = len(pts), sp = Math.min(2.2, Math.max(.8, L / walkT));
    const cum = pts.map((_, i) => len(pts.slice(0, i + 1)));
    return { pts, L, sp, cum };
  }, [e.id]);
  const refs = useRef<(THREE.Group | null)[]>([]);
  const yaws = useRef<number[]>(Array.from({ length: n }, () => Math.PI));
  const prev = useRef<[number, number][]>(Array.from({ length: n }, () => [0, -4.4]));
  const roles = useMemo(() => Array.from({ length: n }, (_, i) => i === 0 ? "banner" : i === 1 ? "bottle" : i % 2 === 0 ? "stick" : "dancer"), [n]);
  const posAt = (d: number): [number, number, number, number] => {
    const { pts, cum, L } = plan;
    if (d <= 0) { const a = pts[0]!, b = pts[1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; return [a[0] + ux * d, a[1] + uz * d, ux, uz]; }
    if (d >= L) { const a = pts[pts.length - 2]!, b = pts[pts.length - 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [b[0], b[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l]; }
    let i = 1; while (i < cum.length - 1 && cum[i]! < d) i++;
    const a = pts[i - 1]!, b = pts[i]!, seg = cum[i]! - cum[i - 1]!, k = (d - cum[i - 1]!) / (seg || 1);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, (b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  useFrame(({ clock }, dt) => {
    const el = Math.max(0, (Date.now() + offset - t0) / 1000), lead = plan.sp * el, u = THREE.MathUtils.clamp((lead - plan.L) / (plan.sp * 2.4), 0, 1), us = u * u * (3 - 2 * u);
    for (let i = 0; i < n; i++) {
      const g = refs.current[i]; if (!g) continue;
      const d = lead - i * 1.15, [px, pz, ux, uz] = posAt(d);
      const weave = d > 0 && d < plan.L ? Math.sin(el * 2.1 + i * 1.7) * .5 : 0;
      let x = px - uz * weave, z = pz + ux * weave;
      const rank = Math.ceil(i / 2) * (i % 2 ? 1 : -1), th = rank * .62, sx = T[0] + Math.sin(th) * 2.3, sz = T[1] + Math.cos(th) * 2.3;
      x += (sx - x) * us; z += (sz - z) * us;
      const moving = Math.hypot(x - prev.current[i]![0], z - prev.current[i]![1]);
      let want = moving > .002 ? Math.atan2(x - prev.current[i]![0], z - prev.current[i]![1]) : yaws.current[i]!;
      if (us > .5) want = Math.atan2(T[0] - x, T[1] - z);
      const df = ((want - yaws.current[i]! + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      yaws.current[i] = yaws.current[i]! + df * (1 - Math.exp(-8 * dt));
      prev.current[i] = [x, z];
      g.position.set(x, 0, z); g.rotation.y = yaws.current[i]!; g.visible = el >= 0;
    }
    void clock;
  });
  return <group>
    {roles.map((role, i) => <group key={i} ref={el => { refs.current[i] = el; }}>
      <PlayerAvatar3D url={CREW_URLS[i % 2]!} gender="female" name="" animation="dance" style={{ shirt: "#111111", outfit: "party" }} scale={.85} />
      {role === "banner" && <BannerCloth name={e.player_name} title={tierTitle("bottle", e.tier)} col={col} />}
      {role === "bottle" && <group position={[.32, 1.28, .3]}><BottleProp col={col} big /></group>}
      {role === "stick" && <group position={[.38, 1.15, .1]}><StickLight col={["#ff3df2", "#3dffb0", "#ffd23d", "#3dd7ff"][i % 4]!} seed={i} /></group>}
      {role === "dancer" && <group position={[-.3, 1.2, .25]}><BottleProp col={["#ff7ad9", "#7bffb0", "#6ad7ff"][i % 3]!} /></group>}
      {role === "stick" && <group position={[-.38, 1.15, .1]}><StickLight col={["#3dffb0", "#ff3df2", "#3dd7ff", "#ffd23d"][i % 4]!} seed={i + 3} /></group>}
    </group>)}
  </group>;
}

/** Spotlight on the player who ordered, plus tiny orbiting hype disco lights. Everything else is dimmed by HypeDimmer. */
function HypeLights({ x, z, tier, follow }: { x: number; z: number; tier: number; follow?: { current: [number, number] | null } }) {
  const target = useMemo(() => new THREE.Object3D(), []);
  const spot = useRef<THREE.SpotLight>(null!), beam = useRef<THREE.Group>(null!);
  const dots = useRef<(THREE.Group | null)[]>([]);
  const colors = ["#ff3df2", "#3dffb0", "#ffd23d", "#3dd7ff", "#ff5a4a", "#b78aff"];
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const fp = follow?.current, px = fp ? fp[0] : x, pz = fp ? fp[1] : z;
    target.position.set(px, 0, pz); target.updateMatrixWorld();
    if (spot.current) spot.current.position.set(px, 7.5, pz);
    if (beam.current) beam.current.position.set(px, 0, pz);
    dots.current.forEach((g, i) => { if (!g) return; const a = t * (.5 + (i % 3) * .2) + i * 1.05, r = 4 + (i % 4) * 1.4; g.position.set(Math.cos(a) * r, 3.1 + Math.sin(t * 2 + i) * .35, Math.sin(a) * r * .7); });
  });
  return <group>
    <primitive object={target} position={[x, 0, z]} />
    <spotLight ref={spot} userData={{ hype: true }} position={[x, 7.5, z]} target={target} angle={.3} penumbra={.55} intensity={420} decay={2} distance={0} color={tier >= 5 ? "#ff6a5a" : "#fff0c8"} />
    <group ref={beam} position={[x, 0, z]}>
      <mesh position={[0, 3.75, 0]}><cylinderGeometry args={[.25, 1.1, 7.5, 24, 1, true]} /><meshBasicMaterial color={tier >= 5 ? "#ff9a8a" : "#fff0c8"} transparent opacity={.22} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></mesh>
      <mesh position={[0, .04, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[1.1, 32]} /><meshBasicMaterial color={tier >= 5 ? "#ff9a8a" : "#fff0c8"} transparent opacity={.4} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></mesh>
    </group>
    {colors.map((c, i) => <group key={i} ref={el => { dots.current[i] = el; }}>
      <mesh><sphereGeometry args={[.07, 8, 8]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>
      <pointLight userData={{ hype: true }} color={c} intensity={1.4} distance={5.5} decay={2} />
    </group>)}
  </group>;
}

/** Dims every ordinary light and glowing surface while a bottle hype plays, then restores them. */
function HypeDimmer({ on }: { on: boolean }) {
  const scene = useThree(st => st.scene);
  const k = useRef(1);
  const lights = useRef<THREE.Light[]>([]), mats = useRef<THREE.MeshStandardMaterial[]>([]), scanned = useRef(false);
  useFrame((_, dt) => {
    if (on && !scanned.current) {
      scanned.current = true; lights.current = []; mats.current = [];
      scene.traverse(o => {
        const l = o as THREE.Light;
        if (l.isLight && !l.userData["hype"] && (l as THREE.Light & { intensity: number }).intensity !== undefined) { if (l.userData["baseI"] === undefined) l.userData["baseI"] = l.intensity; lights.current.push(l); }
        const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[] | undefined;
        if (!m) return;
        (Array.isArray(m) ? m : [m]).forEach(x => { if (x.isMeshStandardMaterial && !x.userData["hype"] && x.emissive && x.emissive.getHex() !== 0) { if (x.userData["baseE"] === undefined) x.userData["baseE"] = x.emissiveIntensity; if (!mats.current.includes(x)) mats.current.push(x); } });
      });
    }
    const target = on ? .025 : 1;
    k.current += (target - k.current) * Math.min(1, dt * 3.5);
    if (scanned.current) {
      lights.current.forEach(l => { l.intensity = (l.userData["baseI"] as number) * k.current; });
      mats.current.forEach(x => { x.emissiveIntensity = (x.userData["baseE"] as number) * (.05 + .95 * (k.current - .025) / .975); });
      if (!on && k.current > .995) { lights.current.forEach(l => { l.intensity = l.userData["baseI"] as number; }); mats.current.forEach(x => { x.emissiveIntensity = x.userData["baseE"] as number; }); scanned.current = false; lights.current = []; mats.current = []; k.current = 1; }
    }
  });
  return null;
}

/** Always-on club lighting: a spinning mirror ball, sweeping colour beams and light spots drifting over the floor. */
function ClubDisco() {
  const ball = useRef<THREE.Mesh>(null!), spots = useRef<THREE.Group>(null!), dots = useRef<THREE.InstancedMesh>(null!);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const N = 36;
  const seeds = useMemo(() => Array.from({ length: N }, (_, i) => ({ a: i * 2.4, r: 1.5 + (i % 6) * 1.3, sp: .25 + (i % 5) * .07, c: new THREE.Color(["#ff3df2", "#3dffb0", "#ffd23d", "#3dd7ff", "#b78aff", "#ff5a4a"][i % 6]!) })), []);
  const beamColors = ["#ff3df2", "#3dffb0", "#3dd7ff", "#ffd23d"];
  useEffect(() => { seeds.forEach((s, i) => dots.current?.setColorAt(i, s.c)); if (dots.current?.instanceColor) dots.current.instanceColor.needsUpdate = true; }, [seeds]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (ball.current) { ball.current.rotation.y = t * .6; (ball.current.material as THREE.MeshStandardMaterial).emissiveIntensity = .5 + Math.abs(Math.sin(t * 5)) * .6; }
    spots.current?.children.forEach((c, i) => { c.rotation.y = t * (.5 + i * .13) + i * 1.6; c.rotation.z = Math.sin(t * .7 + i) * .35; });
    seeds.forEach((s, i) => {
      const a = s.a + t * s.sp;
      dummy.position.set(Math.cos(a) * s.r, .03, -.1 + Math.sin(a * 1.3) * s.r * .55);
      dummy.rotation.set(-Math.PI / 2, 0, 0); const sc = .55 + Math.abs(Math.sin(t * 3 + i)) * .5; dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix(); dots.current.setMatrixAt(i, dummy.matrix);
    });
    dots.current.instanceMatrix.needsUpdate = true;
  });
  return <group>
    <group position={[0, 4.4, -.1]}>
      <mesh position={[0, .55, 0]}><cylinderGeometry args={[.015, .015, 1.1, 5]} /><meshBasicMaterial color="#888" /></mesh>
      <mesh ref={ball}><icosahedronGeometry args={[.55, 2]} /><meshStandardMaterial color="#d8e4ff" emissive="#8fb0ff" emissiveIntensity={.6} metalness={1} roughness={.08} flatShading /></mesh>
      <group ref={spots}>
        {beamColors.map((c, i) => <group key={i}>
          <pointLight position={[2.4 + i * .8, -1.6, 0]} intensity={7} distance={10} decay={2} color={c} />
          <mesh position={[1.2 + i * .35, -2.2, 0]} rotation={[0, 0, .5]}><coneGeometry args={[.5, 5, 10, 1, true]} /><meshBasicMaterial color={c} transparent opacity={.1} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} /></mesh>
        </group>)}
      </group>
    </group>
    <instancedMesh ref={dots} args={[undefined, undefined, N]} frustumCulled={false}>
      <circleGeometry args={[.28, 14]} />
      <meshBasicMaterial transparent opacity={.55} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </instancedMesh>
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

export function ClubFX({ events, offset, positions }: { events: ClubEvent[]; offset: number; positions?: { current: Record<string, [number, number]> } }) {
  const follow = useRef<[number, number] | null>(null);
  const now = Date.now() + offset;
  const active = events.filter(e => new Date(e.show_at).getTime() <= now && new Date(e.ends_at).getTime() > now);
  const bottle = active.find(e => e.kind === "bottle");
  follow.current = bottle ? (positions?.current[bottle.player_id] ?? null) : null;
  return <>
    <ClubDisco />
    <HypeDimmer on={!!bottle} />
    {bottle && <HypeLights x={bottle.x ?? 0} z={bottle.z ?? 0} tier={bottle.tier} follow={follow} />}
    {active.map(e => {
      const x = e.x ?? 0, z = e.z ?? 0, start = new Date(e.show_at).getTime();
      return <group key={e.id}>
        {e.kind !== "bottle" && <Beam x={x} z={z} tier={e.tier} />}
        {e.kind === "spray" && <MoneyRain x={x} z={z} tier={e.tier} start={start} />}
        {e.kind === "bottle" && <BottleCrew e={e} offset={offset} />}
        {e.kind === "showdown" && <MoneyRain x={0} z={0} tier={3} start={start} />}
        <NameHype e={e} />
      </group>;
    })}
    <Html fullscreen pointerEvents="none"><style>{"@keyframes clubpulse{from{transform:scale(1)}to{transform:scale(1.12)}}"}</style></Html>
  </>;
}
