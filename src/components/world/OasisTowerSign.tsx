import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { getMichaelLandmark, landmarkAt } from "@/components/world/michaelCityLayout";
import { playerPos } from "@/components/world/playerPos";
import { OT, OT_FOUNTAINS, OT_LAMPS, OT_VALET } from "@/components/world/oasisTowerLayout";

function nameTex(w: number, h: number) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!;
  g.fillStyle = "#0b0716"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "#e9c765"; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20);
  g.textAlign = "center"; g.textBaseline = "middle";
  g.shadowColor = "#ffbf3c"; g.shadowBlur = 26; g.fillStyle = "#ffe29a"; g.font = `${h * .3}px system-ui, Arial, sans-serif`; g.fillText("♛", w / 2, h * .17);
  g.font = `900 ${h * .34}px system-ui, Arial, sans-serif`; g.fillText("OASIS", w / 2, h * .5);
  g.shadowColor = "#a45bff"; g.fillStyle = "#d9b0ff"; g.font = `900 ${h * .2}px system-ui, Arial, sans-serif`; g.fillText("NIGHT CLUB", w / 2, h * .82);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function screenTex() {
  const c = document.createElement("canvas"); c.width = 128; c.height = 384; const g = c.getContext("2d")!;
  const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, "#3a1a8a"); gr.addColorStop(.5, "#8a2bd0"); gr.addColorStop(1, "#1a4ad0"); g.fillStyle = gr; g.fillRect(0, 0, 128, 384);
  g.fillStyle = "rgba(10,5,30,.85)"; g.beginPath(); g.arc(64, 120, 28, 0, 7); g.fill(); g.fillRect(36, 148, 56, 140); g.fillRect(20, 160, 14, 90); g.fillRect(94, 160, 14, 90);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function glowTex() {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,226,150,1)"); gr.addColorStop(.35, "rgba(255,200,110,.45)"); gr.addColorStop(1, "rgba(255,190,90,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const GUEST_COLS = ["#d9344f", "#3a6fd0", "#e8c868", "#8a4bff", "#2fbf8a", "#f08a3c", "#ffffff", "#e04bd0"];
const SKIN = ["#8a5a3c", "#5a3a26", "#c08a62", "#3e2a1c"];

/** A tiny walking person (capsule body + head). */
function Person({ body, skin, vest }: { body: string; skin: string; vest?: boolean }) {
  return <group>
    <mesh position={[0, .55, 0]}><capsuleGeometry args={[.2, .55, 3, 8]} /><meshStandardMaterial color={body} /></mesh>
    {vest && <mesh position={[0, .62, 0]}><capsuleGeometry args={[.215, .3, 3, 8]} /><meshStandardMaterial color="#d9b04c" /></mesh>}
    <mesh position={[0, 1.18, 0]}><sphereGeometry args={[.16, 10, 8]} /><meshStandardMaterial color={skin} /></mesh>
  </group>;
}

/** Animated parts of the OASIS NIGHT CLUB exterior: pulsing name sign, LED screens, light strips, crown ring, fountain jets and sliding glass doors. */
export function OasisTowerSign({ night = 1, lite = false }: { night?: number; lite?: boolean }) {
  const l = getMichaelLandmark("michael-club-party");
  const big = useMemo(() => nameTex(1024, 400), []);
  const small = useMemo(() => nameTex(1024, 400), []);
  const scr = useMemo(() => screenTex(), []);
  useEffect(() => () => { big.dispose(); small.dispose(); scr.dispose(); }, [big, small, scr]);
  const sign = useRef<THREE.MeshBasicMaterial>(null), s1 = useRef<THREE.MeshBasicMaterial>(null), s2 = useRef<THREE.MeshBasicMaterial>(null);
  const crown = useRef<THREE.MeshBasicMaterial>(null), strips = useRef<(THREE.MeshBasicMaterial | null)[]>([]), jets = useRef<(THREE.Mesh | null)[]>([]);
  const dl = useRef<THREE.Mesh>(null), dr = useRef<THREE.Mesh>(null);
  const glow = useMemo(() => glowTex(), []);
  useEffect(() => () => glow.dispose(), [glow]);
  const heads = useRef<(THREE.MeshBasicMaterial | null)[]>([]), pools = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const wash = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  // arriving guests: a car pulls up at the kerb, 3 guests step out and walk to the door, the car leaves
  const car = useRef<THREE.Group>(null), guests = useRef<(THREE.Group | null)[]>([]), valet = useRef<THREE.Group>(null), valetArm = useRef<THREE.Mesh>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const col = useMemo(() => new THREE.Color(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, k = .55 + night * .45;
    if (sign.current) { const v = (.85 + Math.sin(t * 2.2) * .15) * k; sign.current.color.setRGB(v, v, v); }
    if (s1.current) { col.setHSL((t * .06) % 1, .75, .5 * k); s1.current.color.copy(col); }
    if (s2.current) { col.setHSL((t * .06 + .4) % 1, .75, .5 * k); s2.current.color.copy(col); }
    if (crown.current) { col.setHSL(.75 + Math.sin(t) * .08, .9, .55 * k); crown.current.color.copy(col); }
    strips.current.forEach((m, i) => { if (m) { col.setHSL(i % 2 ? .6 : .76, .9, (.35 + .25 * Math.sin(t * 3 + i * .8)) * k); m.color.copy(col); } });
    jets.current.forEach((m, i) => { if (m) { const h = 1 + Math.abs(Math.sin(t * 2 + i)) * 1.6; m.scale.y = h; m.position.y = .7 + h * .5; } });
    const open = (Math.sin(t * .5) + 1) / 2 > .6 ? 1.4 : 0;
    if (dl.current) dl.current.position.x = THREE.MathUtils.damp(dl.current.position.x, -1.6 - open, 3, .016);
    if (dr.current) dr.current.position.x = THREE.MathUtils.damp(dr.current.position.x, 1.6 + open, 3, .016);
    // night lighting: lamp heads, light pools on the ground and the facade wash fade in with the dark
    const ln = Math.min(1, Math.max(0, (night - .15) * 1.6));
    heads.current.forEach(m => { if (m) m.color.setRGB(1 * ln + .25, .88 * ln + .22, .6 * ln + .15); });
    pools.current.forEach(m => { if (m) m.opacity = .85 * ln; });
    wash.current.forEach((m, i) => { if (m) { col.setHSL(i ? .62 : .77, .9, .5); m.color.copy(col); m.opacity = (.22 + Math.sin(t * 1.3 + i) * .06) * (.35 + ln * .65); } });
    // arrivals loop (26 s): 0-5 car drives in, 5-6 doors open, 6-15 guests walk to the door, 12-19 valet greets, 17-22 car leaves
    const T = (t % 26);
    if (car.current) {
      let x = -19; if (T < 5) { const k = T / 5; x = -19 + (-4 + 19) * (1 - (1 - k) * (1 - k)); } else if (T < 17) x = -4; else if (T < 22) { const k = (T - 17) / 5; x = -4 + 25 * k * k; } else x = 40;
      car.current.position.x = x; car.current.visible = x > -18 && x < 20;
    }
    guests.current.forEach((g, i) => {
      if (!g) return; const t0 = 6 + i * .9, k = (T - t0) / 8.5;
      if (k < 0 || k > 1) { g.visible = false; return; }
      g.visible = true;
      const gx = -4 + (-1.5 - -4) * k + (i - 1) * .55 * (1 - k), gz = -(OT.dropZ[0] + 2.5 + .6) * k;
      g.position.set(gx, Math.abs(Math.sin(t * 7 + i)) * .05, gz); g.scale.setScalar(k > .92 ? Math.max(.01, (1 - k) / .08) : 1);
      g.rotation.y = Math.PI;   // face the door (-z)
    });
    if (valet.current) {
      const near = Math.max(0, Math.min(1, (T - 12) / 1.5)) * (T < 19 ? 1 : 0);
      valet.current.position.x = THREE.MathUtils.lerp(OT_VALET[0] - 1.8, -2.4, near); valet.current.position.z = THREE.MathUtils.lerp(OT_VALET[1] + 1.4, OT.dropZ[0] + 2.2, near);
      if (valetArm.current) valetArm.current.rotation.z = near > .9 ? 2.6 + Math.sin(t * 9) * .4 : 0;
    }
    // valet greets players who walk or drive up to the booth
    if (bubble.current && l) {
      const bd0 = l.side === "E" || l.side === "W" ? l.bw : l.bd, zc0 = (l.bx - l.cx) * Math.sin(l.yaw) + (l.bz - l.cz) * Math.cos(l.yaw), v0 = landmarkAt(l, OT_VALET[0], zc0 + bd0 / 2 + OT_VALET[1]);
      tmp.set(playerPos.x - v0[0], 0, playerPos.z - v0[1]);
      bubble.current.style.opacity = playerPos.city === "michael_city" && tmp.length() < 7 ? "1" : "0";
    }
  });
  if (!l) return null;
  const bd = l.side === "E" || l.side === "W" ? l.bw : l.bd, zc = (l.bx - l.cx) * Math.sin(l.yaw) + (l.bz - l.cz) * Math.cos(l.yaw), front = zc + bd / 2;
  const P = (lx: number, lz: number) => landmarkAt(l, lx, lz);
  const [mx, mz] = P(0, zc - 3 + bd * .35 + .45), [wx, wz] = P(0, front + .45);
  const ps = [P(-4.6, zc - 3 + bd * .35 + .3), P(4.6, zc - 3 + bd * .35 + .3)];
  const stripPos = [-5.2, -3.4, 3.4, 5.2].map(x => P(x, zc - 3 + bd * .35 + .25));
  const crownPos = P(0, zc - 3), fountains = OT_FOUNTAINS.map(([x, z]) => P(x, front + z)), door = P(0, front + .25);
  const lamps = OT_LAMPS.map(([x, z]) => P(x, front + z)), laneZ = front + OT.dropZ[0] + 2.5, laneP = P(0, laneZ), valetP = P(OT_VALET[0] - 1.8, front + OT_VALET[1] + 1.4), frontP = P(0, front), washP = P(0, front + 1.3);
  return <group>
    <mesh position={[mx, 36, mz]} rotation={[0, l.yaw, 0]}><planeGeometry args={[14, 5.5]} /><meshBasicMaterial ref={sign} map={big} toneMapped={false} /></mesh>
    <mesh position={[wx, 9.4, wz]} rotation={[0, l.yaw, 0]}><planeGeometry args={[11, 2.4]} /><meshBasicMaterial map={small} toneMapped={false} /></mesh>
    {ps.map(([x, z], i) => <mesh key={i} position={[x, 48, z]} rotation={[0, l.yaw, 0]}><planeGeometry args={[3.6, 10.8]} /><meshBasicMaterial ref={i ? s2 : s1} map={scr} toneMapped={false} /></mesh>)}
    {stripPos.map(([x, z], i) => <mesh key={i} position={[x, 36, z]} rotation={[0, l.yaw, 0]}><planeGeometry args={[.35, 52]} /><meshBasicMaterial ref={m => { strips.current[i] = m; }} color="#8a4bff" toneMapped={false} /></mesh>)}
    <mesh position={[crownPos[0], 63.5, crownPos[1]]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[8.4, .24, 8, 40]} /><meshBasicMaterial ref={crown} color="#a45bff" toneMapped={false} /></mesh>
    {fountains.map(([x, z], fi) => <group key={fi} position={[x, 0, z]}>{[0, 1, 2, 3].map(i => <mesh key={i} ref={m => { jets.current[fi * 4 + i] = m; }} position={[Math.cos(i * 1.57) * 1.2, 1, Math.sin(i * 1.57) * 1.2]}><cylinderGeometry args={[.08, .14, 1, 6]} /><meshBasicMaterial color="#9fe0ff" transparent opacity={.75} /></mesh>)}</group>)}
    <group position={[door[0], 0, door[1]]} rotation={[0, l.yaw, 0]}>
      <mesh ref={dl} position={[-1.6, 2.3, 0]}><boxGeometry args={[1.6, 4, .1]} /><meshStandardMaterial color="#9fd0ff" transparent opacity={.45} metalness={.6} roughness={.1} /></mesh>
      <mesh ref={dr} position={[1.6, 2.3, 0]}><boxGeometry args={[1.6, 4, .1]} /><meshStandardMaterial color="#9fd0ff" transparent opacity={.45} metalness={.6} roughness={.1} /></mesh>
    </group>
    {lamps.map(([x, z], i) => <group key={"l" + i}>
      <mesh position={[x, 5.05, z]}><sphereGeometry args={[.3, 10, 8]} /><meshBasicMaterial ref={m => { heads.current[i] = m; }} color="#ffe6a8" toneMapped={false} /></mesh>
      <mesh position={[x, .3, z]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[5.2, 24]} /><meshBasicMaterial ref={m => { pools.current[i] = m; }} map={glow} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></mesh>
    </group>)}
    {[0, 1].map(i => <mesh key={"w" + i} position={[i ? washP[0] : mx, i ? 6 : 22, i ? washP[1] : mz]} rotation={[0, l.yaw, 0]}><planeGeometry args={[i ? 30 : 17, i ? 11 : 38]} /><meshBasicMaterial ref={m => { wash.current[i] = m; }} map={glow} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></mesh>)}
    {!lite && <>
      <pointLight position={[wx, 7, wz]} color="#ffd89a" intensity={night * 40} distance={26} decay={2} />
      <pointLight position={[fountains[0]![0], 3, fountains[0]![1]]} color="#6fb6ff" intensity={night * 14} distance={14} decay={2} />
      <pointLight position={[fountains[1]![0], 3, fountains[1]![1]]} color="#c58bff" intensity={night * 14} distance={14} decay={2} />
    </>}
    {/* arriving guests */}
    <group position={[laneP[0], 0, laneP[1]]} rotation={[0, l.yaw, 0]}>
      <group ref={car} position={[-19, 0, 0]}>
        <mesh position={[0, .55, 0]}><boxGeometry args={[4.4, .8, 1.9]} /><meshStandardMaterial color="#101214" metalness={.6} roughness={.25} /></mesh>
        <mesh position={[-.2, 1.15, 0]}><boxGeometry args={[2.3, .6, 1.7]} /><meshStandardMaterial color="#0b0d10" metalness={.5} roughness={.15} /></mesh>
        <mesh position={[2.22, .6, .6]}><boxGeometry args={[.06, .18, .4]} /><meshBasicMaterial color="#fff2c0" toneMapped={false} /></mesh>
        <mesh position={[2.22, .6, -.6]}><boxGeometry args={[.06, .18, .4]} /><meshBasicMaterial color="#fff2c0" toneMapped={false} /></mesh>
        <mesh position={[-2.22, .6, .6]}><boxGeometry args={[.06, .16, .4]} /><meshBasicMaterial color="#ff3030" toneMapped={false} /></mesh>
        <mesh position={[-2.22, .6, -.6]}><boxGeometry args={[.06, .16, .4]} /><meshBasicMaterial color="#ff3030" toneMapped={false} /></mesh>
        {[-1.4, 1.4].flatMap(x => [-.95, .95].map(z => <mesh key={x + "," + z} position={[x, .3, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[.32, .32, .22, 12]} /><meshStandardMaterial color="#1a1a1a" /></mesh>))}
      </group>
      {[0, 1, 2].map(i => <group key={i} ref={g => { guests.current[i] = g; }} visible={false}><Person body={GUEST_COLS[i * 2 + 1]!} skin={SKIN[i]!} /></group>)}
    </group>
    {/* valet by the booth: waves and greets */}
    <group position={[frontP[0], 0, frontP[1]]} rotation={[0, l.yaw, 0]}>
      <group ref={valet} position={[OT_VALET[0] - 1.8, 0, OT_VALET[1] + 1.4]}><Person body="#1d1830" skin="#5a3a26" vest /><mesh ref={valetArm} position={[.25, .9, 0]}><boxGeometry args={[.08, .5, .08]} /><meshStandardMaterial color="#1d1830" /></mesh></group>
    </group>
    <Html position={[valetP[0], 3.1, valetP[1]]} center distanceFactor={14} style={{ pointerEvents: "none" }}><div ref={bubble} style={{ opacity: 0, transition: "opacity .3s", background: "rgba(14,9,26,.88)", color: "#ffe9a6", border: "1px solid #d9b04c", borderRadius: 10, padding: "5px 10px", fontSize: 12, fontWeight: 800, whiteSpace: "nowrap", textAlign: "center" }}>🅥 Valet: Welcome to OASIS!<br /><span style={{ fontSize: 10, color: "#d9b0ff", fontWeight: 600 }}>Drop-off lane · free parking behind</span></div></Html>
  </group>;
}
