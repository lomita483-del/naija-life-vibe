import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { RISES, reliefY } from "@/components/world/cityRelief";

/** Draws the gentle grassy rises that michaelGroundY already uses for walking, cars and camera (same height function, so visuals and feet agree). */
export function buildRelief(): THREE.BufferGeometry | null {
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const RINGS = 14, SEG = 40, lo = new THREE.Color("#4f9a45"), hi = new THREE.Color("#73ad52");
  for (const r of RISES) {
    const base = pos.length / 3;
    pos.push(r.x, reliefY(r.x, r.z) + .02, r.z);
    const c0 = lo.clone().lerp(hi, .8); col.push(c0.r, c0.g, c0.b);
    for (let i = 1; i <= RINGS; i++) {
      const d = r.R * i / RINGS;
      for (let s = 0; s < SEG; s++) {
        const a = s / SEG * Math.PI * 2, x = r.x + Math.cos(a) * d, z = r.z + Math.sin(a) * d;
        pos.push(x, reliefY(x, z) + .02, z);
        const t = Math.min(1, reliefY(x, z) / r.H), n = (Math.sin(x * .21) + Math.sin(z * .17)) * .03, c = lo.clone().lerp(hi, .35 + t * .5 + n);
        col.push(c.r, c.g, c.b);
      }
    }
    for (let s = 0; s < SEG; s++) idx.push(base, base + 1 + s, base + 1 + (s + 1) % SEG);
    for (let i = 0; i < RINGS - 1; i++) for (let s = 0; s < SEG; s++) {
      const a = base + 1 + i * SEG + s, b = base + 1 + i * SEG + (s + 1) % SEG, c = a + SEG, d = b + SEG;
      idx.push(a, c, b, b, c, d);
    }
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function CityRelief() {
  const geo = useMemo(buildRelief, []);
  useEffect(() => () => geo?.dispose(), [geo]);
  if (!geo) return null;
  return <mesh geometry={geo} frustumCulled={false} receiveShadow><meshLambertMaterial vertexColors side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} /></mesh>;
}
