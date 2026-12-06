import { useMemo } from "react";
import * as THREE from "three";
import { MICHAEL_LANDMARKS, type MichaelLandmark } from "./michaelCityLayout";

const SKIP = new Set(["roundabout", "island", "beach", "busstop"]);
const OPEN = new Set(["campus", "high_court", "market", "food_stalls", "black_market", "park", "estates", "residential", "seaport", "stadium", "airport", "polling", "market_square", "market_part", "police_station", "casino"]);

function signTexture(text: string, aspect: number) {
  const W = 1024, H = Math.round(W / aspect);
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0e1730"; g.fillRect(0, 0, W, H);
  g.strokeStyle = "#e0b650"; g.lineWidth = Math.round(H * .055); g.strokeRect(g.lineWidth, g.lineWidth, W - g.lineWidth * 2, H - g.lineWidth * 2);
  g.strokeStyle = "rgba(224,182,80,.55)"; g.lineWidth = 3; g.strokeRect(H * .13, H * .13, W - H * .26, H - H * .26);
  let size = H * .52;
  g.font = `900 ${size}px "Arial Black", Impact, "Helvetica Neue", Arial, sans-serif`;
  const max = W * .86;
  const w = g.measureText(text).width; if (w > max) size *= max / w;
  g.font = `900 ${size}px "Arial Black", Impact, "Helvetica Neue", Arial, sans-serif`;
  g.textAlign = "center"; g.textBaseline = "middle";
  g.lineJoin = "round"; g.lineWidth = size * .07; g.strokeStyle = "#000"; g.strokeText(text, W / 2, H / 2 + size * .04);
  g.fillStyle = "#ffffff"; g.fillText(text, W / 2, H / 2 + size * .04);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function Sign({ l }: { l: MichaelLandmark }) {
  const s = Math.sin(l.yaw), c = Math.cos(l.yaw), ew = l.side === "E" || l.side === "W";
  const lbw = ew ? l.bd : l.bw, lbd = ew ? l.bw : l.bd;
  const zc = (l.bx - l.cx) * s + (l.bz - l.cz) * c;
  const open = OPEN.has(l.model);
  const text = l.slug === "michael-hospital" ? "OASIS CITY GENERAL HOSPITAL" : l.name.toUpperCase();
  const w = Math.min(Math.max(7, text.length * 1.05 + 2), open ? 16 : Math.max(7, lbw * .92), 15);
  const aspect = 5.2, h = w / aspect;
  const tex = useMemo(() => signTexture(text, aspect), [text]);
  const y = open ? 4.6 + h / 2 : l.height + h / 2 + .25;
  const z = open ? l.slotD / 2 + .4 : zc + lbd / 2 + .15;
  return (
    <group position={[l.cx, 0, l.cz]} rotation={[0, l.yaw, 0]}>
      <group position={[0, y, z]}>
        <mesh><boxGeometry args={[w + .35, h + .35, .3]} /><meshStandardMaterial color="#b88f2e" metalness={.5} roughness={.4} /></mesh>
        <mesh position={[0, 0, .16]}><planeGeometry args={[w, h]} /><meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={.35} roughness={.5} /></mesh>
        {open && [-1, 1].map(sx => <mesh key={sx} position={[sx * (w / 2 - .3), -y / 2, 0]}><boxGeometry args={[.28, y, .28]} /><meshStandardMaterial color="#d6c9a6" /></mesh>)}
      </group>
    </group>
  );
}

/** Bold navy-and-gold name boards on the roof edge (or a gate frame for open sites) of every named Oasis City building. */
export function MichaelNameSigns() {
  return <>{MICHAEL_LANDMARKS.filter(l => !SKIP.has(l.model)).map(l => <Sign key={l.slug} l={l} />)}</>;
}
