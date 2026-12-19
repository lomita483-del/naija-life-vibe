import { Suspense } from "react";
import { GlbModel } from "@/components/world/GlbModel";
import type { Furn } from "@/lib/furniture";

const M = ({ p, a, c, r = .7 }: { p: [number, number, number]; a: [number, number, number]; c: string; r?: number }) => <mesh position={p} castShadow receiveShadow><boxGeometry args={a} /><meshStandardMaterial color={c} roughness={r} /></mesh>;
const dark = (c: string) => { const n = parseInt(c.replace("#", ""), 16); const f = (v: number) => Math.max(0, Math.round(v * .7)); return "#" + [f(n >> 16 & 255), f(n >> 8 & 255), f(n & 255)].map(v => v.toString(16).padStart(2, "0")).join(""); };

/** Draws a catalog item from simple shapes (or its GLB when the item has a model_url). Origin = floor centre. */
export function FurnitureProp({ item, paint }: { item: Furn; paint?: string | null }) {
  if (item.model_url) return <Suspense fallback={null}><GlbModel url={item.model_url} fit={{ max: Math.max(item.size_d, item.size_w) }} shadows /></Suspense>;
  const { size_w: w, size_d: d, size_h: h } = item, c = item.category === "Walls" && paint ? paint : item.color, k = dark(c);
  switch (item.shape) {
    case "sofa": return <group><M p={[0, h * .25, 0]} a={[w, h * .5, d]} c={c} /><M p={[0, h * .65, -d * .4]} a={[w, h * .6, d * .22]} c={k} /><M p={[-w / 2 + .12, h * .45, 0]} a={[.24, h * .6, d]} c={k} /><M p={[w / 2 - .12, h * .45, 0]} a={[.24, h * .6, d]} c={k} /></group>;
    case "wall": return <M p={[0, h / 2, 0]} a={[w, h, d]} c={c} r={.9} />;
    case "walldoor": { const side = (w - 1) / 2; return <group><M p={[-(w / 2 - side / 2), h / 2, 0]} a={[side, h, d]} c={c} r={.9} /><M p={[w / 2 - side / 2, h / 2, 0]} a={[side, h, d]} c={c} r={.9} /><M p={[0, h - .3, 0]} a={[1, .6, d]} c={c} r={.9} /></group>; }
    case "chair": return <group><M p={[0, h * .3, 0]} a={[w, h * .35, d]} c={c} /><M p={[0, h * .7, -d * .4]} a={[w, h * .6, d * .2]} c={k} /></group>;
    case "stool": return <group><mesh position={[0, h, 0]} castShadow><cylinderGeometry args={[w / 2, w / 2, .06, 16]} /><meshStandardMaterial color={c} /></mesh><mesh position={[0, h / 2, 0]}><cylinderGeometry args={[.04, .04, h, 8]} /><meshStandardMaterial color="#888" /></mesh></group>;
    case "table": return <group><M p={[0, h, 0]} a={[w, .08, d]} c={c} />{[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => <M key={i} p={[x! * (w / 2 - .06), h / 2, z! * (d / 2 - .06)]} a={[.07, h, .07]} c={k} />)}</group>;
    case "bed": return <group><M p={[0, .25, 0]} a={[w, .5, d]} c="#59432d" /><M p={[0, .55, .1]} a={[w - .1, .2, d - .3]} c={c} /><M p={[0, .85, -d / 2 + .1]} a={[w, .9, .12]} c="#59432d" /><M p={[-w / 4, .72, -d / 2 + .4]} a={[.5, .14, .35]} c="#ffffff" /><M p={[w / 4, .72, -d / 2 + .4]} a={[.5, .14, .35]} c="#ffffff" /></group>;
    case "shelf": return <group><M p={[0, h / 2, 0]} a={[w, h, d]} c={c} />{[.25, .5, .75].map(f => <M key={f} p={[0, h * f, d / 2 + .01]} a={[w - .1, .04, .02]} c={k} />)}</group>;
    case "tv": return <group><M p={[0, 1.2, 0]} a={[w, h, d]} c={c} r={.3} /><M p={[0, 1.2, d / 2 + .01]} a={[w - .08, h - .08, .01]} c="#1f4f7a" r={.2} /></group>;
    case "speaker": return <group><M p={[0, h / 2, 0]} a={[w, h, d]} c={c} /><mesh position={[0, h * .7, d / 2 + .01]}><circleGeometry args={[w * .3, 16]} /><meshStandardMaterial color="#333" /></mesh></group>;
    case "lamp": return <group><mesh position={[0, h / 2, 0]}><cylinderGeometry args={[.03, .03, h, 8]} /><meshStandardMaterial color="#555" /></mesh><mesh position={[0, h, 0]}><cylinderGeometry args={[w / 2, w / 3, .35, 14]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={.6} /></mesh><pointLight position={[0, h, 0]} intensity={.8} distance={5} color="#ffe9b0" /></group>;
    case "rug": return <mesh position={[0, .02, 0]} receiveShadow><boxGeometry args={[w, .04, d]} /><meshStandardMaterial color={c} /></mesh>;
    case "plant": return <group><mesh position={[0, .25, 0]}><cylinderGeometry args={[w * .45, w * .35, .5, 12]} /><meshStandardMaterial color="#a8603e" /></mesh><mesh position={[0, h * .65, 0]}><icosahedronGeometry args={[w * .6, 1]} /><meshStandardMaterial color={c} /></mesh></group>;
    case "painting": return <group><M p={[0, 1.5, 0]} a={[w, h, d]} c="#3a2a14" /><M p={[0, 1.5, d / 2 + .01]} a={[w - .12, h - .12, .01]} c={c} /></group>;
    case "bench": return <group><M p={[0, h, 0]} a={[w, .12, d]} c={c} />{[-1, 1].map(x => <M key={x} p={[x * (w / 2 - .1), h / 2, 0]} a={[.08, h, d]} c="#666" />)}</group>;
    case "generator": return <group><M p={[0, h * .4, 0]} a={[w, h * .7, d]} c="#2b2b2b" r={.6} /><M p={[0, h * .45, 0]} a={[w * .92, h * .5, d * .92]} c={c} /><M p={[0, h * .88, 0]} a={[w * .55, h * .22, d * .6]} c={k} /><M p={[w * .3, h * 1.05, -d * .25]} a={[.06, .3, .06]} c="#777" /><M p={[-w * .2, h * .35, d / 2 + .01]} a={[w * .5, h * .25, .02]} c="#111" /><M p={[w * .3, h * .35, d / 2 + .01]} a={[.1, .1, .02]} c="#ffd24a" /></group>;
    case "inverter": return <group><M p={[0, h / 2, 0]} a={[w, h, d]} c={c} /><M p={[0, h * .72, d / 2 + .01]} a={[w * .7, h * .22, .02]} c="#102018" r={.3} /><M p={[-w * .2, h * .35, d / 2 + .01]} a={[.07, .07, .02]} c="#35e07a" /><M p={[0, h * .2, d / 2 + .01]} a={[w * .8, h * .12, .02]} c={k} /></group>;
    default: return <M p={[0, h / 2, 0]} a={[w, h, d]} c={c} />;
  }
}
