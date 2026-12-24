import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getMichaelLandmark } from "@/components/world/michaelCityLayout";
import { MARKET_SIGNS, MARKET_LAMPS, MARKET_STALLS, MARKET_ANNEX_STALLS, VMARKET_YAW, villageMarketData } from "@/components/world/marketGeo";
import { VIL_PLACES } from "@/components/world/village";
import type { UniSign } from "@/components/world/universityGeo";

function signTexture(s: UniSign) {
  const W = 1024, H = Math.max(96, Math.round(W * s.h / s.w)), c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = s.bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = "#f4f4f0"; g.lineWidth = Math.max(4, H * .04); g.strokeRect(g.lineWidth, g.lineWidth, W - g.lineWidth * 2, H - g.lineWidth * 2);
  g.fillStyle = s.fg; g.textAlign = "center"; g.textBaseline = "middle";
  let big = s.sub ? H * .42 : H * .56;
  g.font = `800 ${big}px system-ui, Arial, sans-serif`;
  while (g.measureText(s.text).width > W * .84 && big > 20) { big *= .92; g.font = `800 ${big}px system-ui, Arial, sans-serif`; }
  g.fillText(s.text, W / 2, s.sub ? H * .36 : H * .52);
  if (s.sub) { g.font = `700 ${H * .22}px system-ui, Arial, sans-serif`; g.fillText(s.sub, W / 2, H * .72); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Dynamic parts of the Market Square compound: lettered signs, street-lamp glow and blue-white security glow at night. */
export function MarketExtras({ night, village, shift }: { night: number; lite?: boolean; village?: boolean; shift?: [number, number] }) {
  const l = village ? null : getMichaelLandmark("michael-market-square");
  const vm = village ? villageMarketData() : null, SIGNS = vm ? vm.signs : MARKET_SIGNS, LAMPS = vm ? vm.lamps : MARKET_LAMPS;
  const org = village ? { cx: (VIL_PLACES.market.x0 + VIL_PLACES.market.x1) / 2 + (shift?.[0] ?? 0), cz: (VIL_PLACES.market.z0 + VIL_PLACES.market.z1) / 2 + (shift?.[1] ?? 0), yaw: VMARKET_YAW } : l ? { cx: l.cx, cz: l.cz, yaw: l.yaw } : null;
  const signs = useMemo(() => { const cache = new Map<string, THREE.CanvasTexture>(); return SIGNS.map(s => { const k = [s.text, s.sub, s.bg, s.fg, s.w, s.h].join("|"); let tex = cache.get(k); if (!tex) { tex = signTexture(s); cache.set(k, tex); } return { s, tex }; }); }, []);
  useEffect(() => () => { new Set(signs.map(x => x.tex)).forEach(t => t.dispose()); }, [signs]);
  const plates = useMemo(() => {   // stall number plates share one atlas canvas
    const ST = village ? MARKET_STALLS : [...MARKET_STALLS, ...MARKET_ANNEX_STALLS];
    const cols = 4, rows = Math.ceil(ST.length / cols), cw = 256, ch = 80, c = document.createElement("canvas"); c.width = cols * cw; c.height = rows * ch;
    const g = c.getContext("2d")!; g.textAlign = "center"; g.textBaseline = "middle";
    ST.forEach((st, i) => { const x = (i % cols) * cw, y = Math.floor(i / cols) * ch; g.fillStyle = "#16357a"; g.fillRect(x, y, cw, ch); g.strokeStyle = "#e5b934"; g.lineWidth = 5; g.strokeRect(x + 3, y + 3, cw - 6, ch - 6); g.fillStyle = "#fff"; g.font = "800 44px system-ui, Arial, sans-serif"; g.fillText(st.id, x + cw / 2, y + ch / 2 + 2); });
    const base = new THREE.CanvasTexture(c); base.colorSpace = THREE.SRGBColorSpace;
    return { base, list: ST.map((st, i) => { const t = base.clone(); t.needsUpdate = true; t.repeat.set(1 / cols, 1 / rows); t.offset.set((i % cols) / cols, 1 - (Math.floor(i / cols) + 1) / rows); return { st, t }; }) };
  }, [village]);
  useEffect(() => () => { plates.list.forEach(p => p.t.dispose()); plates.base.dispose(); }, [plates]);
  const lampMat = useRef<THREE.MeshStandardMaterial>(null), lampsRef = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const d = new THREE.Object3D();
    LAMPS.forEach(([x, z], i) => { d.position.set(x, 4.8, z); d.updateMatrix(); lampsRef.current?.setMatrixAt(i, d.matrix); });
    if (lampsRef.current) lampsRef.current.instanceMatrix.needsUpdate = true;
  }, [LAMPS]);
  useFrame(() => { if (lampMat.current) lampMat.current.emissiveIntensity = night * 3.4; });
  if (!org) return null;
  return <group position={[org.cx, 0, org.cz]} rotation={[0, org.yaw, 0]}>
    {plates.list.map(({ st, t }) => <mesh key={st.id} position={[st.lx, 2.0, st.lz + 1.58]}><planeGeometry args={[.95, .3]} /><meshBasicMaterial map={t} toneMapped={false} /></mesh>)}
    {signs.map(({ s, tex }, i) => <mesh key={i} position={[s.x, s.y, s.z]} rotation={[0, s.ry, 0]}><planeGeometry args={[s.w, s.h]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>)}
    <instancedMesh ref={lampsRef} args={[undefined, undefined, LAMPS.length]} frustumCulled={false}><sphereGeometry args={[.3, 8, 6]} /><meshStandardMaterial ref={lampMat} color="#f4ead2" emissive="#cfe3ff" emissiveIntensity={0} toneMapped={false} /></instancedMesh>
  </group>;
}
