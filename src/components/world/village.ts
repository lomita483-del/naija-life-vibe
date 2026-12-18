// OASIS CITY VILLAGE: a large Nigerian countryside settlement on its own land north of the city, reached by a long bridge from the
// northern coast road. This file is the shared plan (terrain, roads, collision footprints, district frames); villageGeo.ts draws it.
import { rnd } from "./geom";
import { villageMarketSolids } from "./marketGeo";

export type Pt = [number, number];
/** Village land: a big rounded rectangle with a wobbly coast. z grows southwards, so the city side is z1 (south) and the refinery is far north. */
export const VIL = { x0: -230, x1: 390, z0: -1240, z1: -585, r: 80 };
/** The bridge leaves the city's northern coast road at map node 1 and runs straight north across the water. */
export const VIL_BRIDGE = { x: 78.7, fromZ: -242.1, toZ: -592, checkpointZ: -418, w: 16 };

const sm = (t: number) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };
const n1 = (x: number, z: number) => Math.sin(x * .031 + z * .017 + 1.3) * .5 + Math.sin(x * .013 - z * .041 + 4.4) * .3 + Math.sin((x + z) * .07 + 2.1) * .2;
function rrSdf(x: number, z: number, x0: number, x1: number, z0: number, z1: number, r: number) {
  const qx = Math.abs(x - (x0 + x1) / 2) - ((x1 - x0) / 2 - r), qz = Math.abs(z - (z0 + z1) / 2) - ((z1 - z0) / 2 - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r;
}
/** Signed distance to the village coast (negative = inland). The southern edge is kept straight so the bridge head and gate plaza sit on firm ground. */
export function villageD(x: number, z: number) {
  const wob = z > VIL.z1 - 40 ? 0 : n1(x, z) * 7;
  return rrSdf(x, z, VIL.x0, VIL.x1, VIL.z0, VIL.z1, VIL.r) + wob;
}
/** 0 water, 1 grass, 2 beach sand. Only used outside the master-map grid. */
export function villageTerrain(x: number, z: number): number {
  if (x < VIL.x0 - 30 || x > VIL.x1 + 30 || z < VIL.z0 - 30 || z > VIL.z1 + 30) return 0;
  const d = villageD(x, z);
  return d < -3 ? 1 : d < 1.5 ? 2 : 0;
}

// -------------------------------------------------------------------------------------------------
// Roads: [from, to, kind, width, points]. "from"/"to" are village node numbers (0 = the bridge head); -1 is the city's northern coast node.
// All village roads are dusty red-earth tracks (ids start with "vil-"); only the bridge is asphalt.
// -------------------------------------------------------------------------------------------------
export type VilRoad = [number, number, "arterial" | "street" | "bridge", number, Pt[]];
const X = VIL_BRIDGE.x;
export const VIL_ROADS: VilRoad[] = [
  [-1, 0, "bridge", VIL_BRIDGE.w, [[X, VIL_BRIDGE.fromZ], [X, -262], [X, VIL_BRIDGE.checkpointZ], [X, VIL_BRIDGE.toZ]]],
  [0, 1, "arterial", 8, [[X, VIL_BRIDGE.toZ], [X, -650], [X + 1, -700]]],
  [1, 2, "arterial", 8, [[X + 1, -700], [X - 1, -740], [X, -780]]],
  [2, 3, "arterial", 8, [[X, -780], [X + 2, -840], [X, -900]]],
  [3, 4, "arterial", 8, [[X, -900], [X - 1, -950], [X, -1000]]],
  [4, 5, "arterial", 8, [[X, -1000], [X + 1, -1080], [X, -1150]]],
  [2, 6, "street", 6.4, [[X, -780], [20, -783], [-60, -777], [-170, -780]]],
  [2, 7, "street", 6.4, [[X, -780], [140, -775], [230, -783], [330, -780]]],
  [1, 8, "street", 6.4, [[X + 1, -700], [10, -704], [-80, -696], [-170, -700]]],
  [1, 9, "street", 6.4, [[X + 1, -700], [150, -705], [240, -697], [330, -700]]],
  [6, 8, "street", 6.4, [[-170, -780], [-175, -740], [-170, -700]]],
  [7, 9, "street", 6.4, [[330, -780], [335, -740], [330, -700]]],
  [3, 10, "street", 6.4, [[X, -900], [150, -906], [250, -897], [340, -900]]],
  [3, 11, "street", 6.4, [[X, -900], [0, -903], [-90, -896], [-180, -900]]],
  [4, 12, "street", 6.4, [[X, -1000], [150, -1004], [230, -997], [300, -1000]]],
  [6, 11, "street", 6.4, [[-170, -780], [-176, -840], [-180, -900]]],
];
export const VIL_NODE_COUNT = 13;
/** World position of each village node (derived from the road end points). */
export const VIL_NODES: Pt[] = (() => {
  const out: Pt[] = Array.from({ length: VIL_NODE_COUNT }, () => [0, 0] as Pt);
  for (const [a, b, , , pts] of VIL_ROADS) { if (a >= 0) out[a] = pts[0]!; if (b >= 0) out[b] = pts[pts.length - 1]!; }
  return out;
})();

// -------------------------------------------------------------------------------------------------
// Places
// -------------------------------------------------------------------------------------------------
export type Compound = { x: number; z: number; w: number; d: number; kind: "bungalow" | "family" | "mud" | "storey" | "farmhouse"; yaw: number };
export type Shop = { x: number; z: number; w: number; d: number; yaw: number; sign: string; roof: string; wall: string };
export const VIL_PLACES = {
  gate: { x: X, z: VIL_BRIDGE.checkpointZ },
  square: { x: X - 48, z: -740, r: 30 },
  market: { x0: -158, x1: -88, z0: -772, z1: -709 },
  mechanic: { x0: -200, x1: -70, z0: -680, z1: -615 },
  refinery: { x0: 150, x1: 345, z0: -1215, z1: -1030 },
  farms: [
    { x0: 125, x1: 255, z0: -960, z1: -915, crop: "cassava" }, { x0: 125, x1: 255, z0: -1010, z1: -970, crop: "yam" },
    { x0: 270, x1: 372, z0: -960, z1: -915, crop: "maize" }, { x0: 270, x1: 372, z0: -1010, z1: -970, crop: "veg" },
    { x0: -215, x1: -105, z0: -990, z1: -925, crop: "cassava" }, { x0: -215, x1: -105, z0: -1060, z1: -1000, crop: "maize" },
    { x0: -95, x1: 40, z0: -1030, z1: -985, crop: "yam" }, { x0: -95, x1: 40, z0: -1095, z1: -1045, crop: "veg" },
  ] as { x0: number; x1: number; z0: number; z1: number; crop: "cassava" | "yam" | "maize" | "veg" }[],
  reserved: [{ x0: 130, x1: 365, z0: -690, z1: -600, name: "Reserved land (future development)" }, { x0: -215, x1: -60, z0: -1200, z1: -1110, name: "Reserved land (future development)" }],
  commercial: { x0: 110, x1: 260, z0: -750, z1: -712 },
};

const shopSigns = ["GENERAL STORE", "PROVISIONS", "BUILDING MATERIALS", "BUKKA", "BARBER", "TAILOR", "PHONES & ELECTRONICS", "DRINKING SPOT", "SUPERMARKET", "FOODSTUFF"];
const roofCols = ["#9c4a3a", "#7d3b30", "#3f7d5a", "#3b6ea5", "#a9a9a0", "#b5523b"], wallCols = ["#e8d7b4", "#d9c39a", "#f0e6cf", "#cfae85", "#e4c9a6", "#d6c2a0"];
const pickOf = <T,>(a: T[], k: string) => a[Math.floor(rnd(k) * a.length) % a.length]!;

/** Shop row on the east side of the central square (commercial district). */
export const VIL_SHOPS: Shop[] = (() => {
  const c = VIL_PLACES.commercial, out: Shop[] = [];
  for (let i = 0; i < 8; i++) {
    const w = 15 + Math.floor(rnd("sw" + i) * 4), x = c.x0 + 8 + i * 19;
    out.push({ x, z: c.z0 + 12, w, d: 12, yaw: 0, sign: shopSigns[i % shopSigns.length]!, roof: pickOf(roofCols, "sr" + i), wall: pickOf(wallCols, "swc" + i) });
  }
  return out;
})();

/** Residential compounds placed along the side roads with a yard around every one (never wall to wall). */
export const VIL_COMPOUNDS: Compound[] = (() => {
  const out: Compound[] = [], kinds: Compound["kind"][] = ["bungalow", "family", "mud", "storey", "mud", "bungalow", "farmhouse"];
  const rows: { z: number; x0: number; x1: number; step: number; yaw: number }[] = [
    { z: -745, x0: -205, x1: -52, step: 30, yaw: 0 },          // between the two west cross streets
    { z: -815, x0: -205, x1: -52, step: 30, yaw: Math.PI },
    { z: -815, x0: 110, x1: 375, step: 32, yaw: Math.PI },
    { z: -745, x0: 275, x1: 375, step: 32, yaw: 0 },
    { z: -660, x0: -215, x1: 70, step: 34, yaw: 0 },            // between the gate plaza and the first cross street (west)
    { z: -655, x0: 120, x1: 375, step: 36, yaw: 0 },
    { z: -865, x0: -205, x1: 40, step: 32, yaw: 0 },
    { z: -865, x0: 105, x1: 375, step: 34, yaw: 0 },
    { z: -945, x0: -205, x1: 50, step: 34, yaw: Math.PI },
    { z: -1045, x0: 105, x1: 375, step: 40, yaw: Math.PI },
    { z: -1100, x0: -60, x1: 130, step: 44, yaw: 0 },           // outskirts
    { z: -1180, x0: 100, x1: 375, step: 52, yaw: 0 },
    { z: -1170, x0: -215, x1: 10, step: 52, yaw: Math.PI },
  ];
  rows.forEach((r, ri) => { for (let x = r.x0, k = 0; x < r.x1; x += r.step + rnd("cs" + ri + k) * 10, k++) {
    if (rnd("cg" + ri + k) < .12) continue;                                              // gaps: bush, trees, open ground
    const kind = pickOf(kinds, "ck" + ri + k), z = r.z + (rnd("cz" + ri + k) - .5) * 8;
    const bx = x, d = 26;
    // keep compounds off the roads, farms, refinery, market, mechanics, reserved land and the square
    const inRect = (q: { x0: number; x1: number; z0: number; z1: number }, m = 6) => bx > q.x0 - m && bx < q.x1 + m && z > q.z0 - m && z < q.z1 + m;
    if (VIL_PLACES.farms.some(f => inRect(f, 10)) || inRect(VIL_PLACES.refinery, 30) || inRect(VIL_PLACES.market, 8) || inRect(VIL_PLACES.mechanic, 8) || VIL_PLACES.reserved.some(q => inRect(q, 4)) || inRect(VIL_PLACES.commercial, 6)) continue;
    if (Math.hypot(bx - VIL_PLACES.square.x, z - VIL_PLACES.square.z) < VIL_PLACES.square.r + 22) continue;
    if (Math.abs(bx - X) < 16 || villageD(bx, z) > -18 || distToVilRoad(bx, z) < 15) continue;
    out.push({ x: bx, z, w: kind === "mud" ? 22 : 26, d, kind, yaw: r.yaw });
  } });
  return out;
})();

function distToVilRoad(x: number, z: number) {
  let m = 1e9;
  for (const [, , , w, pts] of VIL_ROADS) for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!, dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
    m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - w / 2);
  }
  return m;
}
/** Collision footprints [cx, cz, halfW, halfD] for everything solid in the village. */
export function villageSolids(): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  for (const s of VIL_SHOPS) out.push([s.x, s.z, s.w / 2, s.d / 2]);
  for (const c of VIL_COMPOUNDS) {
    const hw = c.kind === "mud" ? 2.6 : c.kind === "storey" ? 6 : 5.5, hd = c.kind === "mud" ? 2.6 : 4.5;
    out.push([c.x, c.z, hw, hd]);
    if (c.kind === "mud") { out.push([c.x + 7, c.z + 2, 2.2, 2.2]); }
  }
  const m = VIL_PLACES.mechanic; out.push([(m.x0 + m.x1) / 2 - 15, m.z0 + 18, 17, 8]);
  const r = VIL_PLACES.refinery;
  for (const [tx, tz, tr] of REFINERY_TANKS) out.push([tx, tz, tr, tr]);
  out.push([(r.x0 + r.x1) / 2 - 30, r.z1 - 24, 13, 9], [r.x0 + 40, r.z0 + 30, 9, 9]);
  out.push([VIL_PLACES.square.x, VIL_PLACES.square.z, 5.5, 5.5]);   // meeting pavilion
  out.push([VIL_STAGE.x, VIL_STAGE.z, VIL_STAGE.hw, VIL_STAGE.hd]);   // cultural stage
  { const mk = VIL_PLACES.market; for (const v of villageMarketSolids((mk.x0 + mk.x1) / 2, (mk.z0 + mk.z1) / 2)) out.push(v); }   // village market square stalls, buildings and kiosks
  // checkpoint booths in the median / either side of the bridge lanes
  const gz = VIL_BRIDGE.checkpointZ;
  out.push([X - 1.2, gz, .9, 6], [X + 1.2, gz, .9, 6], [X, gz, 1.2, 4.5]);
  return out;
}
export const REFINERY_TANKS: [number, number, number][] = [[205, -1100, 14], [245, -1100, 14], [285, -1100, 14], [215, -1150, 11], [255, -1150, 11], [295, -1150, 11], [320, -1070, 10]];

/** Beach pier on the village's east coast: a straight deck with a T-head. Segments are [ax, az, bx, bz, width]. Deck surface is 0.5 high (same as the bridge). */
export const VIL_PIER = { y: .5, segs: [[372, -850, 458, -850, 6], [461, -862, 461, -838, 10]] as [number, number, number, number, number][] };
export function onVillagePier(x: number, z: number, pad = .6) {
  for (const [ax, az, bx, bz, w] of VIL_PIER.segs) {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    if (Math.hypot(x - ax - dx * t, z - az - dz * t) < w / 2 + pad) return true;
  }
  return false;
}
/** Cultural stage west of the central square (centre, half width, half depth). */
export const VIL_STAGE = { x: -10, z: -740, hw: 4.5, hd: 7.5 };

export const inVillage = (x: number, z: number) => x > VIL.x0 - 40 && x < VIL.x1 + 40 && z > VIL.z0 - 40 && z < VIL.z1 + 10;
