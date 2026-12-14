import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { getMichaelLandmark, landmarkAt } from "@/components/world/michaelCityLayout";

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

/** Animated parts of the OASIS NIGHT CLUB exterior: pulsing name sign, LED screens, light strips, crown ring, fountain jets and sliding glass doors. */
export function OasisTowerSign({ night = 1 }: { night?: number }) {
  const l = getMichaelLandmark("michael-club-party");
  const big = useMemo(() => nameTex(1024, 400), []);
  const small = useMemo(() => nameTex(1024, 400), []);
  const scr = useMemo(() => screenTex(), []);
  useEffect(() => () => { big.dispose(); small.dispose(); scr.dispose(); }, [big, small, scr]);
  const sign = useRef<THREE.MeshBasicMaterial>(null), s1 = useRef<THREE.MeshBasicMaterial>(null), s2 = useRef<THREE.MeshBasicMaterial>(null);
  const crown = useRef<THREE.MeshBasicMaterial>(null), strips = useRef<(THREE.MeshBasicMaterial | null)[]>([]), jets = useRef<(THREE.Mesh | null)[]>([]);
  const dl = useRef<THREE.Mesh>(null), dr = useRef<THREE.Mesh>(null);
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
  });
  if (!l) return null;
  const bd = l.side === "E" || l.side === "W" ? l.bw : l.bd, zc = (l.bx - l.cx) * Math.sin(l.yaw) + (l.bz - l.cz) * Math.cos(l.yaw), front = zc + bd / 2;
  const P = (lx: number, lz: number) => landmarkAt(l, lx, lz);
  const [mx, mz] = P(0, zc - 3 + bd * .35 + .35), [wx, wz] = P(0, front + .45);
  const ps = [P(-4.6, zc - 3 + bd * .35 + .3), P(4.6, zc - 3 + bd * .35 + .3)];
  const stripPos = [-5.2, -3.4, 3.4, 5.2].map(x => P(x, zc - 3 + bd * .35 + .25));
  const crownPos = P(0, zc - 3), fountains = [-12, 12].map(x => P(x, front + 12)), door = P(0, front + .25);
  return <group>
    <mesh position={[mx, 30, mz]} rotation={[0, l.yaw, 0]}><planeGeometry args={[14, 5.5]} /><meshBasicMaterial ref={sign} map={big} toneMapped={false} /></mesh>
    <mesh position={[wx, 9.4, wz]} rotation={[0, l.yaw, 0]}><planeGeometry args={[11, 2.4]} /><meshBasicMaterial map={small} toneMapped={false} /></mesh>
    {ps.map(([x, z], i) => <mesh key={i} position={[x, 39, z]} rotation={[0, l.yaw, 0]}><planeGeometry args={[3.6, 10.8]} /><meshBasicMaterial ref={i ? s2 : s1} map={scr} toneMapped={false} /></mesh>)}
    {stripPos.map(([x, z], i) => <mesh key={i} position={[x, 24, z]} rotation={[0, l.yaw, 0]}><planeGeometry args={[.35, 42]} /><meshBasicMaterial ref={m => { strips.current[i] = m; }} color="#8a4bff" toneMapped={false} /></mesh>)}
    <mesh position={[crownPos[0], 47.1, crownPos[1]]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[7.9, .22, 8, 40]} /><meshBasicMaterial ref={crown} color="#a45bff" toneMapped={false} /></mesh>
    {fountains.map(([x, z], fi) => <group key={fi} position={[x, 0, z]}>{[0, 1, 2, 3].map(i => <mesh key={i} ref={m => { jets.current[fi * 4 + i] = m; }} position={[Math.cos(i * 1.57) * 1.2, 1, Math.sin(i * 1.57) * 1.2]}><cylinderGeometry args={[.08, .14, 1, 6]} /><meshBasicMaterial color="#9fe0ff" transparent opacity={.75} /></mesh>)}</group>)}
    <group position={[door[0], 0, door[1]]} rotation={[0, l.yaw, 0]}>
      <mesh ref={dl} position={[-1.6, 2.3, 0]}><boxGeometry args={[1.6, 4, .1]} /><meshStandardMaterial color="#9fd0ff" transparent opacity={.45} metalness={.6} roughness={.1} /></mesh>
      <mesh ref={dr} position={[1.6, 2.3, 0]}><boxGeometry args={[1.6, 4, .1]} /><meshStandardMaterial color="#9fd0ff" transparent opacity={.45} metalness={.6} roughness={.1} /></mesh>
    </group>
  </group>;
}
