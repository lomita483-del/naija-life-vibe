import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { getMichaelLandmark, landmarkAt } from "@/components/world/michaelCityLayout";

function tex(lines: [string, number, string][], w: number, h: number) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!;
  g.fillStyle = "#0d0818"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "#e9c765"; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
  g.textAlign = "center"; g.textBaseline = "middle";
  lines.forEach(([t, size, col], i) => { g.font = `800 ${size}px system-ui, Arial, sans-serif`; g.fillStyle = col; g.shadowColor = "#a45bff"; g.shadowBlur = 24; g.fillText(t, w / 2, h * (i + 1) / (lines.length + 1)); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** Illuminated OASIS NIGHT CLUB signs: a wide board over the podium entrance and a tall blade sign up the tower. */
export function OasisTowerSign() {
  const l = getMichaelLandmark("michael-club-party");
  const wide = useMemo(() => tex([["OASIS NIGHT CLUB", 150, "#ffe9a6"]], 1536, 256), []);
  const tall = useMemo(() => tex([["OASIS", 180, "#ffe9a6"], ["NIGHT", 150, "#d9b0ff"], ["CLUB", 180, "#ffe9a6"], ["LOUNGE · CLUB", 70, "#9fd0ff"]], 512, 1536), []);
  useEffect(() => () => { wide.dispose(); tall.dispose(); }, [wide, tall]);
  if (!l) return null;
  const front = l.slotD / 2, halfD = (l.side === "E" || l.side === "W" ? l.bw : l.bd) / 2;
  const bd = (l.side === "E" || l.side === "W" ? l.bw : l.bd), zc = (l.bx - l.cx) * Math.sin(l.yaw) + (l.bz - l.cz) * Math.cos(l.yaw);
  void front; void halfD;
  const zf = zc + bd / 2 + .35, bw = (l.side === "E" || l.side === "W" ? l.bd : l.bw);
  const [wx, wz] = landmarkAt(l, 0, zf), tzc = zc - bd * .12, td = bd * .7;
  const [tx, tz] = landmarkAt(l, bw * .74 * .5 - 4, tzc + td / 2 + .6);
  return <group>
    <mesh position={[wx, 6.6, wz]} rotation={[0, l.yaw, 0]}><planeGeometry args={[Math.min(bw * .8, 24), Math.min(bw * .8, 24) / 6]} /><meshBasicMaterial map={wide} toneMapped={false} /></mesh>
    <mesh position={[tx, 26, tz]} rotation={[0, l.yaw, 0]}><planeGeometry args={[4.2, 12.6]} /><meshBasicMaterial map={tall} toneMapped={false} /></mesh>
  </group>;
}
