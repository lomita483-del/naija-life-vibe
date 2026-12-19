import { useMemo, useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/** Spins its children around the vertical axis while `on` (ceiling fans). */
export function Spin({ on, speed = 9, sway = false, children }: { on: boolean; speed?: number; sway?: boolean; children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const v = useRef(0), t = useRef(0);
  useFrame((_, dt) => { const m = g.current; if (!m) return; v.current += ((on ? (sway ? 1 : speed) : 0) - v.current) * Math.min(1, dt * 1.6); if (sway) { t.current += v.current * dt * 1.1; m.rotation.y = Math.sin(t.current) * .7; } else m.rotation.y += v.current * dt; });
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

/* ---- Animated TV picture: one shared canvas, drawn ~12 times a second, reused by every switched-on screen ---- */
let tvCanvas: HTMLCanvasElement | null = null, tvTex: THREE.CanvasTexture | null = null, tvLast = -1, tvFrame = -1;
function tvTexture() {
  if (!tvTex) { tvCanvas = document.createElement("canvas"); tvCanvas.width = 256; tvCanvas.height = 144; tvTex = new THREE.CanvasTexture(tvCanvas); tvTex.colorSpace = THREE.SRGBColorSpace; }
  return tvTex;
}
function drawTv(t: number) {
  const c = tvCanvas!.getContext("2d")!, W = 256, H = 144, ch = Math.floor(t / 14) % 4, k = t % 14;
  if (ch === 0) { // football
    c.fillStyle = "#1f7a2e"; c.fillRect(0, 0, W, H); c.strokeStyle = "#ffffffaa"; c.lineWidth = 2;
    c.strokeRect(10, 10, W - 20, H - 20); c.beginPath(); c.moveTo(W / 2, 10); c.lineTo(W / 2, H - 10); c.stroke(); c.beginPath(); c.arc(W / 2, H / 2, 20, 0, 7); c.stroke();
    for (let i = 0; i < 10; i++) { const x = 40 + (i % 5) * 44 + Math.sin(t * 1.3 + i) * 14, y = 34 + Math.floor(i / 5) * 70 + Math.cos(t * 1.1 + i * 2) * 12; c.fillStyle = i < 5 ? "#ef4444" : "#3b82f6"; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); }
    c.fillStyle = "#fff"; c.beginPath(); c.arc(W / 2 + Math.sin(t * 1.7) * 80, H / 2 + Math.cos(t * 2.3) * 40, 4, 0, 7); c.fill();
    c.fillStyle = "#000b"; c.fillRect(0, 0, 92, 16); c.fillStyle = "#fff"; c.font = "bold 11px sans-serif"; c.fillText("LIVE  0 - 0", 6, 12);
  } else if (ch === 1) { // news
    c.fillStyle = "#12306b"; c.fillRect(0, 0, W, H); c.fillStyle = "#1e4fae"; c.fillRect(0, 0, W, 30); c.fillStyle = "#fff"; c.font = "bold 15px sans-serif"; c.fillText("OASIS NEWS", 10, 21);
    c.fillStyle = "#cbd5e1"; c.beginPath(); c.arc(70, 78, 20, 0, 7); c.fill(); c.fillRect(46, 100, 48, 24);
    for (let i = 0; i < 4; i++) { c.fillStyle = "#ffffff55"; c.fillRect(120, 54 + i * 14, 110 - ((i * 23 + Math.floor(t * 3)) % 40), 6); }
    c.fillStyle = "#dc2626"; c.fillRect(0, H - 26, W, 26); c.fillStyle = "#fff"; c.font = "bold 12px sans-serif"; c.fillText("Breaking: Oasis City lights stay on tonight  •  Fuel queues easing  •  Markets open higher  •  ", W - ((t * 50) % 560), H - 9);
  } else if (ch === 2) { // cartoon
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#38bdf8"); g.addColorStop(1, "#bbf7d0"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = "#fde047"; c.beginPath(); c.arc(220, 28, 14, 0, 7); c.fill(); c.fillStyle = "#16a34a"; c.fillRect(0, H - 30, W, 30);
    const x = (t * 60) % (W + 60) - 30, y = H - 44 - Math.abs(Math.sin(t * 6)) * 26;
    c.fillStyle = "#f97316"; c.beginPath(); c.arc(x, y, 13, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(x + 5, y - 3, 4, 0, 7); c.fill(); c.fillStyle = "#000"; c.beginPath(); c.arc(x + 6, y - 3, 1.8, 0, 7); c.fill();
    c.fillStyle = "#fff"; for (let i = 0; i < 3; i++) { const cx = ((t * 12 + i * 90) % (W + 80)) - 40; c.beginPath(); c.arc(cx, 30 + i * 14, 11, 0, 7); c.arc(cx + 12, 32 + i * 14, 9, 0, 7); c.fill(); }
  } else { // music / waves
    c.fillStyle = "#1a0b2e"; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 32; i++) { const h = 14 + (Math.sin(t * 5 + i * .6) * .5 + .5) * 80; c.fillStyle = `hsl(${(i * 11 + t * 60) % 360} 90% 60%)`; c.fillRect(8 + i * 7.4, H - 18 - h, 5.5, h); }
    c.fillStyle = "#fff"; c.font = "bold 12px sans-serif"; c.fillText("♪ Afrobeats Non-Stop", 10, 18);
  }
  c.fillStyle = "rgba(0,0,0,.08)"; for (let y = 0; y < H; y += 3) c.fillRect(0, y, W, 1);
  void k;
}

/** Moving picture on a switched-on TV or monitor. Sized against the item's footprint, placed just in front of its face. */
export function TvScreen({ w, h, d, y, lite }: { w: number; h: number; d: number; y: number; lite?: boolean }) {
  const tex = useMemo(() => tvTexture(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, f = Math.floor(t * (lite ? 6 : 12));
    if (f === tvLast) return;
    tvLast = f;
    if (tvFrame === f) return;
    tvFrame = f; drawTv(t); tex.needsUpdate = true;
  });
  return <mesh position={[0, y, d / 2 + .012]}><planeGeometry args={[w * .84, h * .62]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>;
}
