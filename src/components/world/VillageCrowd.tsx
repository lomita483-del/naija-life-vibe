import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { serverNow } from "@/lib/serverClock";
import * as THREE from "three";
import { PlayerAvatar3D } from "@/components/game/PlayerAvatar3D";
import { characterUrl, npcAvatarUrl } from "@/lib/characters";
import { playerPos } from "./playerPos";
import { michaelCanStand } from "./michaelCityLayout";
import { makePoly, polyAt, hash, type Vec } from "./geom";
import { VIL_BRIDGE, VIL_COMPOUNDS, VIL_PLACES, VIL_ROADS, VIL_SHOPS } from "./village";
import { WB_SHIFTS, wbPt, isAxisRoad, inWestbrook } from "./villageClone";
import { MARKET_STALLS } from "./marketGeo";

/**
 * The people of Oasis City Village, built from the game's own character avatars: traders behind shop counters and market
 * stalls, hawkers calling out their goods, shoppers, families in their compound yards, children playing, farmers working the
 * plots, mechanics in the workshop yard, refinery workers, border officers and people walking the village roads.
 * Everything is distance-gated by zone and capped, so only the neighbourhood around the player is ever drawn.
 */
const TONES = ["#c55a45", "#d6a13f", "#4775a0", "#4d9367", "#8c4db0", "#d28b37", "#467e82", "#8e6849", "#b8456a", "#2f6f9f", "#7d8f3a", "#a0522d"];
const FEM = ["#c55a45", "#d6a13f", "#8c4db0", "#b8456a", "#4d9367", "#d28b37"];
type Role = "citizen" | "cop" | "kid";
type Who = { i: number; name: string; role?: Role; shirt?: string; gender?: "male" | "female"; scale?: number };
const genderOf = (i: number): "male" | "female" => (i % 3 === 1 ? "male" : i % 2 ? "female" : "male");
const urlFor = (w: Who) => { const g = w.gender ?? genderOf(w.i); return w.role === "cop" ? characterUrl("cop", g) : w.role === "kid" ? characterUrl("kid", g) : npcAvatarUrl(w.name + w.i, g); };
const shirtFor = (w: Who) => w.shirt ?? ((w.gender ?? genderOf(w.i)) === "female" ? FEM : TONES)[w.i % (((w.gender ?? genderOf(w.i)) === "female" ? FEM : TONES).length)]!;
const Av = ({ w, anim, sp }: { w: Who; anim: string; sp?: { current: number } }) =>
  <PlayerAvatar3D url={urlFor(w)} gender={w.gender ?? genderOf(w.i)} name={w.name} animation={anim} {...(sp ? { speedRef: sp } : {})} style={{ shirt: shirtFor(w) }} scale={w.scale ?? (w.role === "kid" ? .52 : .72)} />;

/** Stands (or works) in one spot. */
function Still({ x, z, rot, w, anim }: { x: number; z: number; rot: number; w: Who; anim: string }) {
  return <group position={[x, .14, z]} rotation={[0, rot, 0]}><Av w={w} anim={anim} /></group>;
}

const SHOUTS = ["Pure water! Cold pure water!", "Fresh tomatoes! Come and buy!", "Yam! Big big yam!", "Oga, come and see am!", "Fresh fish! Fresh fish!", "Garri, rice, beans! Cheap cheap!", "Ewa agoyin! Hot hot!", "Aunty, come buy pepper!", "Gala! Gala! Gala!", "Bread! Hot bread!"];
/** A calling-out speech bubble that changes phrase every few seconds. */
function Shout({ k, h = 2.7 }: { k: number; h?: number }) {
  const [n, setN] = useState(k), [near, setNear] = useState(false), ref = useRef<THREE.Group>(null);
  // only talk (and cost a DOM bubble per frame) when the player is close enough to read it
  useEffect(() => {
    const v = new THREE.Vector3();
    const chk = () => { const g = ref.current; if (!g) return; g.getWorldPosition(v); const d = Math.hypot(v.x - playerPos.x, v.z - playerPos.z) < 32; setNear(o => o === d ? o : d); };
    chk(); const id = window.setInterval(chk, 900); return () => window.clearInterval(id);
  }, []);
  useEffect(() => { if (!near) return; const id = window.setInterval(() => setN(v => v + 1 + (k % 3)), 4200 + (k % 5) * 700); return () => window.clearInterval(id); }, [k, near]);
  return <group ref={ref}>{near && <Html position={[0, h, 0]} center distanceFactor={14} zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
    <div style={{ background: "rgba(255,255,255,.95)", color: "#3a2410", font: "700 15px system-ui", padding: "3px 9px", borderRadius: 10, border: "1.5px solid #a0522d", whiteSpace: "nowrap" }}>📣 {SHOUTS[n % SHOUTS.length]}</div>
  </Html>}</group>;
}
/** A trader who stands still and keeps calling out. */
function Hawker({ x, z, rot, w, anim = "talk", k }: { x: number; z: number; rot: number; w: Who; anim?: string; k: number }) {
  return <group position={[x, .14, z]} rotation={[0, rot, 0]}><Av w={w} anim={anim} /><Shout k={k} /></group>;
}

/** Walks a polyline back and forth, shifted sideways by `off`. */
function PathWalker({ pts, off, speed, phase, w, anim = "walk", shout }: { pts: Vec[]; off: number; speed: number; phase: number; w: Who; anim?: string; shout?: number }) {
  const g = useRef<THREE.Group>(null), sp = useRef(1.2), poly = useMemo(() => makePoly(pts), [pts]);
  useFrame(() => {
    const o = g.current; if (!o || poly.len < 2) return;
    const u = ((serverNow() / 1000) * speed + phase * poly.len * 2) % (poly.len * 2), fwd = u < poly.len, s = fwd ? u : poly.len * 2 - u, p = polyAt(poly, s), d = fwd ? 1 : -1;
    // the right-hand side of the direction of travel, so people on the way back use the other pavement
    o.position.set(p.x + -p.tz * d * off * (fwd ? 1 : 1), .14, p.z + p.tx * d * off);
    o.rotation.y = Math.atan2(p.tx * d, p.tz * d);
  });
  return <group ref={g}><Av w={w} anim={anim} sp={sp} />{shout !== undefined && <Shout k={shout} />}</group>;
}

/** Children running around in a ring. */
function Kid({ cx, cz, r, phase, w, speed = 1.4 }: { cx: number; cz: number; r: number; phase: number; w: Who; speed?: number }) {
  const g = useRef<THREE.Group>(null), sp = useRef(3);
  useFrame(() => {
    const o = g.current; if (!o) return; const a = (serverNow() / 1000) * speed / r + phase * 6.28;
    o.position.set(cx + Math.cos(a) * r, .14, cz + Math.sin(a) * r); o.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a));
  });
  return <group ref={g}><Av w={{ ...w, role: "kid" }} anim="run" sp={sp} /></group>;
}

// ---------------------------------------------------------------------------------------------------
// the plan: zones, each with its own people
// ---------------------------------------------------------------------------------------------------
type Zone = { key: string; x: number; z: number; r: number; cost: number; node: ReactNode };
const ok = (x: number, z: number) => michaelCanStand(x, z, .35);
const roadPts = (i: number): Vec[] => VIL_ROADS[i]![4].map(p => [p[0], p[1]] as Vec);

/** wb = the Westbrook copy: village roads are stretched (walkers follow the stretched road), everything else is the same crowd moved rigidly with its building. */
function buildZones(wb = false): Zone[] {
  const Z: Zone[] = []; let n = 0;
  const who = (name: string, extra: Partial<Who> = {}): Who => ({ i: n++, name, ...extra });

  // 1. villagers walking every village road (the bridge is left to the border post)
  for (let r = 1; r < VIL_ROADS.length; r++) {
    if (wb && isAxisRoad(VIL_ROADS[r]!)) continue;   // the main street is the ring road: no dirt-road walkers
    const pts = wb ? roadPts(r).map(p => wbPt([p[0], p[1]]) as Vec) : roadPts(r), poly = makePoly(pts), arterial = VIL_ROADS[r]![2] === "arterial", off = arterial ? 5 : 4.2, count = arterial ? 3 : 2, mid = polyAt(poly, poly.len / 2);
    const nodes: ReactNode[] = [];
    for (let k = 0; k < count; k++) {
      const hawker = (r + k) % 4 === 0, w = who(hawker ? "Hawker" : (k % 2 ? "Villager" : "Passer-by"), k === 1 && !arterial ? { role: "kid" as Role } : {});
      nodes.push(<PathWalker key={k} pts={pts} off={off} speed={.9 + (k % 3) * .25} phase={(k + r * .37) % 1} w={w} anim={hawker || k === 2 ? "carry" : "walk"} {...(hawker ? { shout: r + k } : {})} />);
    }
    Z.push({ key: "road" + r, x: mid.x, z: mid.z, r: Math.min(190, 90 + poly.len / 2), cost: count, node: <>{nodes}</> });
  }

  // 2. the meeting square: elders talking, people dancing, children playing
  { const s = VIL_PLACES.square, nodes: ReactNode[] = [];
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + .4, rr = 9.5 + (k % 2) * 3, x = s.x + Math.cos(a) * rr, z = s.z + Math.sin(a) * rr; if (ok(x, z)) nodes.push(<Still key={"g" + k} x={x} z={z} rot={Math.atan2(s.x - x, s.z - z) + (k % 2 ? .6 : -.6)} w={who(k % 3 === 0 ? "Elder" : "Villager")} anim={k % 3 === 0 ? "foldArms" : k % 2 ? "talk" : "phone"} />); }
    for (let k = 0; k < 2; k++) { const x = s.x - 3 + k * 6, z = s.z + 9; if (ok(x, z)) nodes.push(<Still key={"d" + k} x={x} z={z} rot={Math.PI} w={who("Dancer")} anim="dance" />); }
    for (let k = 0; k < 3; k++) nodes.push(<Kid key={"k" + k} cx={s.x} cz={s.z} r={13 + k * 1.6} phase={k * .31} w={who("Child")} />);
    Z.push({ key: "square", x: s.x, z: s.z, r: 130, cost: 11, node: <>{nodes}</> }); }

  // 3. the market square (same compound as the city, drawn rotated 180 degrees: world = centre - local): traders behind every stall, buyers haggling, shoppers in the aisles
  { const m = VIL_PLACES.market, cx = (m.x0 + m.x1) / 2, cz = (m.z0 + m.z1) / 2, nodes: ReactNode[] = [];
    MARKET_STALLS.forEach((s, i) => {
      if (i % 3 === 2) return;
      const x = cx - s.lx, z = cz - (s.lz - .35);
      nodes.push(i % 2 ? <Hawker key={"t" + i} x={x} z={z} rot={Math.PI} w={who("Seller")} k={i + 1} /> : <Still key={"t" + i} x={x} z={z} rot={Math.PI} w={who("Seller")} anim="yes" />);
      if (i % 2 === 0) nodes.push(<Still key={"b" + i} x={cx - (s.lx + (i % 4 ? .8 : -.8))} z={cz - (s.lz + 2.3)} rot={0} w={who("Buyer")} anim="talk" />);
    });
    const aisles: [number, number, number][] = [[-4.6, -26, 26], [-9.8, -26, -8], [-22.6, -8, 8]];
    aisles.forEach(([lz, x0, x1], k) => nodes.push(<PathWalker key={"mw" + k} pts={[[cx - x0, cz - lz], [cx - x1, cz - lz]]} off={0} speed={.8 + k * .2} phase={k * .3} w={who(k % 2 ? "Shopper" : "Passer-by")} anim={k === 1 ? "carry" : "walk"} />));
    Z.push({ key: "market", x: cx, z: cz, r: 120, cost: 22, node: <>{nodes}</> }); }

  // 4. shop row: a trader behind each counter, a customer at some, a hawker outside
  { const c = VIL_PLACES.commercial, nodes: ReactNode[] = [];
    VIL_SHOPS.forEach((s, i) => {
      nodes.push(<Still key={"ss" + i} x={s.x} z={s.z + s.d / 2 + .45} rot={0} w={who(i === 3 ? "Cook" : "Shopkeeper")} anim={i % 2 ? "talk" : "yes"} />);
      if (i % 2 === 0) nodes.push(<Still key={"sb" + i} x={s.x + .8} z={s.z + s.d / 2 + 3} rot={Math.PI} w={who("Customer")} anim="talk" />);
    });
    nodes.push(<Hawker key="sh1" x={c.x0 + 40} z={c.z1 + 12} rot={Math.PI / 2} w={who("Hawker")} k={3} />);
    Z.push({ key: "shops", x: (c.x0 + c.x1) / 2, z: c.z1, r: 120, cost: 13, node: <>{nodes}</> }); }

  // 5. mechanic village
  { const m = VIL_PLACES.mechanic, mc = (m.x0 + m.x1) / 2, nodes: ReactNode[] = [];
    for (let k = 0; k < 4; k++) { const x = mc - 24 + k * 9, z = m.z0 + 30 + (k % 2) * 2; if (ok(x, z)) nodes.push(<Still key={"m" + k} x={x} z={z} rot={k % 2 ? -.8 : .8} w={who("Mechanic", { shirt: k % 2 ? "#2f6f9f" : "#7d3b30" })} anim={k % 3 === 0 ? "talk" : "chop"} />); }
    nodes.push(<Hawker key="mh" x={mc + 40} z={m.z0 + 33} rot={Math.PI} w={who("Parts Dealer")} k={11} />);
    nodes.push(<Kid key="mk" cx={mc + 10} cz={m.z0 + 40} r={5} phase={.2} w={who("Apprentice")} />);
    Z.push({ key: "mech", x: mc, z: m.z0 + 25, r: 110, cost: 6, node: <>{nodes}</> }); }

  // 6. family compounds: yard life depends on the kind of home
  VIL_COMPOUNDS.forEach((c, i) => {
    const s = Math.sin(c.yaw), co = Math.cos(c.yaw), P = (lx: number, lz: number): Vec => [c.x + lx * co + lz * s, c.z - lx * s + lz * co];
    const nodes: ReactNode[] = [], h = hash("yard" + i) % 4, face = (lx: number, lz: number, tlx: number, tlz: number) => { const a = P(lx, lz), b = P(tlx, tlz); return Math.atan2(b[0] - a[0], b[1] - a[1]); };
    const put = (k: string, lx: number, lz: number, tx: number, tz: number, w: Who, anim: string) => { const p = P(lx, lz); if (ok(p[0], p[1])) nodes.push(<Still key={k} x={p[0]} z={p[1]} rot={face(lx, lz, tx, tz)} w={w} anim={anim} />); };
    if (c.kind === "mud") {
      put("a", -5, 6, -7, 5, who("Mama", { gender: "female" }), "chop");            // pounding / cooking by the fire
      nodes.push(<Kid key="k" cx={P(3, 5)[0]} cz={P(3, 5)[1]} r={2.6} phase={.1 * (i % 7)} w={who("Child")} />);
    } else if (c.kind === "farmhouse") {
      put("a", -6, 8, 0, 0, who("Farmer", { gender: "male" }), "foldArms"); put("b", 6, 8, -6, 8, who("Farmer's Wife", { gender: "female" }), "talk");
    } else {
      if (h === 0) { put("a", -3, 5, 3, 5, who("Neighbour", { gender: "male" }), "talk"); put("b", 3, 5, -3, 5, who("Neighbour", { gender: "female" }), "talk"); }
      else if (h === 1) { put("a", 5, 4, 0, 8, who("Mama", { gender: "female" }), "water"); put("b", -6, 5, 0, 8, who("Papa", { gender: "male" }), "foldArms"); }
      else if (h === 2) { put("a", -4, 4, 0, 8, who("Mama", { gender: "female" }), "chop"); put("b", 4, 6, 0, 8, who("Uncle", { gender: "male" }), "phone"); }
      else put("a", 0, 6, 0, 10, who("Papa", { gender: "male" }), "yes");
      if (h !== 3) nodes.push(<Kid key="k" cx={P(0, 3)[0]} cz={P(0, 3)[1]} r={3.4} phase={.13 * (i % 8)} w={who("Child")} />);
    }
    Z.push({ key: "home" + i, x: c.x, z: c.z, r: 85, cost: 3, node: <>{nodes}</> });
  });

  // 7. farms
  VIL_PLACES.farms.forEach((f, i) => {
    const cx = (f.x0 + f.x1) / 2, cz = (f.z0 + f.z1) / 2, nodes: ReactNode[] = [], rows = ["plant", "harvest", "water", "harvest"];
    for (let k = 0; k < 4; k++) { const x = f.x0 + 14 + (f.x1 - f.x0 - 28) * (k + .5) / 4, z = cz + (k % 2 ? 6 : -6); if (ok(x, z)) nodes.push(<Still key={k} x={x} z={z} rot={k % 2 ? 0 : Math.PI} w={who("Farmer", { shirt: ["#8e6849", "#7d8f3a", "#a0522d", "#467e82"][k]! })} anim={f.crop === "maize" && k === 0 ? "harvest" : rows[k]!} />); }
    nodes.push(<PathWalker key="fw" pts={[[f.x0 + 4, f.z1 + 2.5], [f.x1 - 4, f.z1 + 2.5]]} off={0} speed={.9} phase={(i * .23) % 1} w={who("Farmer")} anim="carry" />);
    Z.push({ key: "farm" + i, x: cx, z: cz, r: 125, cost: 5, node: <>{nodes}</> });
  });

  // 8. refinery: workers in orange, gate guards
  { const r = VIL_PLACES.refinery, nodes: ReactNode[] = [], ox = (r.x0 + r.x1) / 2 - 30, oz = r.z1 - 24 + 12.5;
    for (let k = 0; k < 2; k++) if (ok(ox - 3 + k * 6, oz)) nodes.push(<Still key={"g" + k} x={ox - 3 + k * 6} z={oz} rot={Math.PI} w={who("Security Guard", { role: "cop" })} anim={k ? "foldArms" : "idle"} />);
    for (let k = 0; k < 3; k++) nodes.push(<PathWalker key={"w" + k} pts={[[r.x0 + 25, r.z1 + 7], [r.x1 - 25, r.z1 + 7]]} off={0} speed={1 + k * .15} phase={k * .33} w={who("Refinery Worker", { shirt: "#ff7a1a" })} />);
    Z.push({ key: "refinery", x: (r.x0 + r.x1) / 2, z: r.z1, r: 170, cost: 5, node: <>{nodes}</> }); }

  // 9. border post on the bridge
  { const gz = VIL_BRIDGE.checkpointZ, bx = VIL_BRIDGE.x, nodes: ReactNode[] = [];
    [[-5.5, -4, "foldArms", Math.PI / 2], [5.5, 4, "idle", -Math.PI / 2], [-5.5, 6, "talk", Math.PI / 2]].forEach(([dx, dz, a, rot], k) => nodes.push(<Still key={k} x={bx + (dx as number)} z={gz + (dz as number)} rot={rot as number} w={who("Border Officer", { role: "cop" })} anim={a as string} />));
    Z.push({ key: "border", x: bx, z: gz, r: 150, cost: 3, node: <>{nodes}</> });
  }
  if (!wb) return Z;
  const shiftOf = (z: Zone): [number, number] | null => {
    if (z.key.startsWith("road")) return [0, 0];
    if (z.key === "border") return null;
    if (z.key === "square") return WB_SHIFTS.square; if (z.key === "market") return WB_SHIFTS.market; if (z.key === "shops") return WB_SHIFTS.shops; if (z.key === "mech") return WB_SHIFTS.mech; if (z.key === "refinery") return WB_SHIFTS.refinery;
    if (z.key.startsWith("home")) return WB_SHIFTS.compound(VIL_COMPOUNDS[Number(z.key.slice(4))]!);
    if (z.key.startsWith("farm")) return WB_SHIFTS.field(VIL_PLACES.farms[Number(z.key.slice(4))]!);
    return null;
  };
  const out: Zone[] = [];
  for (const z of Z) { const sh = shiftOf(z); if (!sh) continue; out.push({ ...z, key: "wb-" + z.key, x: z.x + sh[0], z: z.z + sh[1], node: sh[0] || sh[1] ? <group position={[sh[0], 0, sh[1]]}>{z.node}</group> : z.node }); }
  return out;
}

export function VillageCrowd({ lite }: { lite: boolean }) {
  const zones = useMemo(() => [...buildZones(), ...buildZones(true)], []);
  const [active, setActive] = useState("");
  const budget = lite ? 16 : 46;
  useEffect(() => {
    const tick = () => {
      const px = playerPos.x, pz = playerPos.z;
      // the village is ~1.2 km north of the city: skip all the maths while the player is far away
      if ((pz > -250 || pz < -1400) && !inWestbrook(px, pz, 300)) { setActive(a => (a ? "" : a)); return; }
      const near = zones.map(z => ({ z, d: Math.hypot(px - z.x, pz - z.z) })).filter(o => o.d < o.z.r).sort((a, b) => a.d - b.d);
      let used = 0; const keys: string[] = [];
      for (const o of near) { if (used + o.z.cost > budget) continue; used += o.z.cost; keys.push(o.z.key); }
      const k = keys.join(",");
      setActive(a => (a === k ? a : k));
    };
    tick(); const id = window.setInterval(tick, 900); return () => window.clearInterval(id);
  }, [zones, budget]);
  if (!active) return null;
  const on = new Set(active.split(","));
  return <>{zones.filter(z => on.has(z.key)).map(z => <group key={z.key}>{z.node}</group>)}</>;
}
