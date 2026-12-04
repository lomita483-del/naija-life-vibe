import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { michaelTerrain } from "@/components/world/michaelCityLayout";

/** Ground relief OUTSIDE the playable city: low-poly hills rising from the sea on the horizon (north, west and south, plus a few east).
 *  Purely visual: no collision, never placed on or near land the player can reach (every hill checks the city terrain first). */
function rnd(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function buildHills(): THREE.BufferGeometry | null {
  const r = rnd(20261204), pos: number[] = [], col: number[] = [], idx: number[] = [];
  const hills: { x: number; z: number; R: number; H: number }[] = [];
  for (let i = 0; i < 600 && hills.length < 14; i++) {
    const a = r() * Math.PI * 2, d = 300 + r() * 280, R = 55 + r() * 85, H = 22 + r() * 48, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (x > 120 && Math.abs(z) < 330) continue;                                   // keep the east (court, casino, oasis island routes) clear
    let ok = true;
    for (let k = 0; k < 16 && ok; k++) { const t = k / 16 * Math.PI * 2; if (michaelTerrain(x + Math.cos(t) * (R + 35), z + Math.sin(t) * (R + 35)) > 0) ok = false; }
    if (ok && michaelTerrain(x, z) > 0) ok = false;
    for (const h of hills) if (Math.hypot(h.x - x, h.z - z) < (h.R + R) * .8) ok = false;
    if (ok) hills.push({ x, z, R, H });
  }
  if (!hills.length) return null;
  const SEG = 14, RINGS = [[1, -2, "#d8c48a"], [.86, .16, "#6a9a4a"], [.58, .55, "#4d8240"], [.3, .86, "#3b6b34"], [.0, 1, "#355f30"]] as [number, number, string][];
  for (const h of hills) {
    const base = pos.length / 3, ph = r() * 6.28, bump = Array.from({ length: SEG }, () => .82 + r() * .36);
    for (const [rf, hf, c] of RINGS) {
      const color = new THREE.Color(c);
      for (let s = 0; s < SEG; s++) {
        const t = s / SEG * Math.PI * 2, rr = h.R * rf * (rf > 0 ? bump[s]! : 0), ridge = 1 + Math.sin(t * 2 + ph) * .12 * hf;
        pos.push(h.x + Math.cos(t) * rr, hf <= 0 ? -2 : hf * h.H * ridge, h.z + Math.sin(t) * rr);
        const v = .92 + r() * .16; col.push(color.r * v, color.g * v, color.b * v);
      }
    }
    for (let k = 0; k < RINGS.length - 1; k++) for (let s = 0; s < SEG; s++) {
      const a = base + k * SEG + s, b = base + k * SEG + (s + 1) % SEG, c = base + (k + 1) * SEG + s, d = base + (k + 1) * SEG + (s + 1) % SEG;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function DistantHills() {
  const geo = useMemo(buildHills, []);
  useEffect(() => () => geo?.dispose(), [geo]);
  if (!geo) return null;
  return <mesh geometry={geo} frustumCulled={false}><meshLambertMaterial vertexColors flatShading /></mesh>;
}
