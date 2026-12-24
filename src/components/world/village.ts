// OASIS CITY VILLAGE: a large Nigerian countryside settlement on its own land north of the city, reached by a long bridge from the
// northern coast road. This file is the shared plan (terrain, roads, collision footprints, district frames); villageGeo.ts draws it.
import { rnd } from "./geom";
import { villageMarketSolids } from "./marketGeo";

export type Pt = [number, number];
import { MC_K } from "./michaelCityMap";
/** The village moved north with the stretched city (rigid), and its bridge now starts on the stretched northern coast road. */
export const VZ = -215;
/** Village land: a big rounded rectangle with a wobbly coast. z grows southwards, so the city side is z1 (south) and the refinery is far north. */
export const VIL = { x0: -230, x1: 390, z0: (-1240 + VZ), z1: (-585 + VZ), r: 80 };
/** The bridge leaves the city's northern coast road at map node 1 and runs straight north across the water. */
export const VIL_BRIDGE = { x: 78.7 * MC_K, fromZ: -242.1 * MC_K, toZ: (-592 + VZ), checkpointZ: -560, w: 16 };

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
  [-1, 0, "bridge", VIL_BRIDGE.w, [[X, VIL_BRIDGE.fromZ], [X, -430], [X, VIL_BRIDGE.checkpointZ], [X, VIL_BRIDGE.toZ]]],
  [0, 1, "arterial", 8, [[X, VIL_BRIDGE.toZ], [X, (-650 + VZ)], [X + 1, (-700 + VZ)]]],
  [1, 2, "arterial", 8, [[X + 1, (-700 + VZ)], [X - 1, (-740 + VZ)], [X, (-780 + VZ)]]],
  [2, 3, "arterial", 8, [[X, (-780 + VZ)], [X + 2, (-840 + VZ)], [X, (-900 + VZ)]]],
  [3, 4, "arterial", 8, [[X, (-900 + VZ)], [X - 1, (-950 + VZ)], [X, (-1000 + VZ)]]],
  [4, 5, "arterial", 8, [[X, (-1000 + VZ)], [X + 1, (-1080 + VZ)], [X, (-1150 + VZ)]]],
  [2, 6, "street", 6.4, [[X, (-780 + VZ)], [20, (-783 + VZ)], [-60, (-777 + VZ)], [-170, (-780 + VZ)]]],
  [2, 7, "street", 6.4, [[X, (-780 + VZ)], [140, (-775 + VZ)], [230, (-783 + VZ)], [330, (-780 + VZ)]]],
  [1, 8, "street", 6.4, [[X + 1, (-700 + VZ)], [10, (-704 + VZ)], [-80, (-696 + VZ)], [-170, (-700 + VZ)]]],
  [1, 9, "street", 6.4, [[X + 1, (-700 + VZ)], [150, (-705 + VZ)], [240, (-697 + VZ)], [330, (-700 + VZ)]]],
  [6, 8, "street", 6.4, [[-170, (-780 + VZ)], [-175, (-740 + VZ)], [-170, (-700 + VZ)]]],
  [7, 9, "street", 6.4, [[330, (-780 + VZ)], [335, (-740 + VZ)], [330, (-700 + VZ)]]],
  [3, 10, "street", 6.4, [[X, (-900 + VZ)], [150, (-906 + VZ)], [250, (-897 + VZ)], [340, (-900 + VZ)]]],
  [3, 11, "street", 6.4, [[X, (-900 + VZ)], [0, (-903 + VZ)], [-90, (-896 + VZ)], [-180, (-900 + VZ)]]],
  [4, 12, "street", 6.4, [[X, (-1000 + VZ)], [150, (-1004 + VZ)], [230, (-997 + VZ)], [300, (-1000 + VZ)]]],
  [6, 11, "street", 6.4, [[-170, (-780 + VZ)], [-176, (-840 + VZ)], [-180, (-900 + VZ)]]],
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
  square: { x: X - 48, z: (-740 + VZ), r: 30 },
  market: { x0: -158, x1: -88, z0: (-772 + VZ), z1: (-709 + VZ) },
  mechanic: { x0: -200, x1: -70, z0: (-680 + VZ), z1: (-615 + VZ) },
  refinery: { x0: 150, x1: 345, z0: (-1215 + VZ), z1: (-1030 + VZ) },
  farms: [
    { x0: 125, x1: 255, z0: (-960 + VZ), z1: (-915 + VZ), crop: "cassava" }, { x0: 125, x1: 255, z0: (-1010 + VZ), z1: (-970 + VZ), crop: "yam" },
    { x0: 270, x1: 372, z0: (-960 + VZ), z1: (-915 + VZ), crop: "maize" }, { x0: 270, x1: 372, z0: (-1010 + VZ), z1: (-970 + VZ), crop: "veg" },
    { x0: -215, x1: -105, z0: (-990 + VZ), z1: (-925 + VZ), crop: "cassava" }, { x0: -215, x1: -105, z0: (-1060 + VZ), z1: (-1000 + VZ), crop: "maize" },
    { x0: -95, x1: 40, z0: (-1030 + VZ), z1: (-985 + VZ), crop: "yam" }, { x0: -95, x1: 40, z0: (-1095 + VZ), z1: (-1045 + VZ), crop: "veg" },
  ] as { x0: number; x1: number; z0: number; z1: number; crop: "cassava" | "yam" | "maize" | "veg" }[],
  reserved: [{ x0: 130, x1: 365, z0: (-690 + VZ), z1: (-600 + VZ), name: "Reserved land (future development)" }, { x0: -215, x1: -60, z0: (-1200 + VZ), z1: (-1110 + VZ), name: "Reserved land (future development)" }],
  commercial: { x0: 150, x1: 300, z0: (-750 + VZ), z1: (-712 + VZ) },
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
    { z: (-745 + VZ), x0: -205, x1: -52, step: 30, yaw: 0 },          // between the two west cross streets
    { z: (-815 + VZ), x0: -205, x1: -52, step: 30, yaw: Math.PI },
    { z: (-815 + VZ), x0: 110, x1: 375, step: 32, yaw: Math.PI },
    { z: (-745 + VZ), x0: 275, x1: 375, step: 32, yaw: 0 },
    { z: (-660 + VZ), x0: -215, x1: 70, step: 34, yaw: 0 },            // between the gate plaza and the first cross street (west)
    { z: (-655 + VZ), x0: 120, x1: 375, step: 36, yaw: 0 },
    { z: (-865 + VZ), x0: -205, x1: 40, step: 32, yaw: 0 },
    { z: (-865 + VZ), x0: 105, x1: 375, step: 34, yaw: 0 },
    { z: (-945 + VZ), x0: -205, x1: 50, step: 34, yaw: Math.PI },
    { z: (-1045 + VZ), x0: 105, x1: 375, step: 40, yaw: Math.PI },
    { z: (-1100 + VZ), x0: -60, x1: 130, step: 44, yaw: 0 },           // outskirts
    { z: (-1180 + VZ), x0: 100, x1: 375, step: 52, yaw: 0 },
    { z: (-1170 + VZ), x0: -215, x1: 10, step: 52, yaw: Math.PI },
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
/** Where each rigid group of the village stands in a copy of it (the Westbrook clone): an offset per group, [0,0] = the original. */
export type VilShifts = { compound: (c: Compound) => Pt; shops: Pt; mech: Pt; refinery: Pt; square: Pt; stage: Pt; market: Pt; checkpoint: Pt | null };
const Z0: Pt = [0, 0];
export const VIL_NO_SHIFT: VilShifts = { compound: () => Z0, shops: Z0, mech: Z0, refinery: Z0, square: Z0, stage: Z0, market: Z0, checkpoint: Z0 };
export function villageSolids(S: VilShifts = VIL_NO_SHIFT): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  const put = (sh: Pt, cx: number, cz: number, hw: number, hd: number) => out.push([cx + sh[0], cz + sh[1], hw, hd]);
  for (const s of VIL_SHOPS) put(S.shops, s.x, s.z, s.w / 2, s.d / 2);
  for (const c of VIL_COMPOUNDS) {
    const hw = c.kind === "mud" ? 2.6 : c.kind === "storey" ? 6 : 5.5, hd = c.kind === "mud" ? 2.6 : 4.5, sh = S.compound(c);
    put(sh, c.x, c.z, hw, hd);
    if (c.kind === "mud") put(sh, c.x + 7, c.z + 2, 2.2, 2.2);
  }
  const m = VIL_PLACES.mechanic; put(S.mech, (m.x0 + m.x1) / 2 - 15, m.z0 + 18, 17, 8);
  const r = VIL_PLACES.refinery;
  for (const [tx, tz, tr] of REFINERY_TANKS) put(S.refinery, tx, tz, tr, tr);
  put(S.refinery, (r.x0 + r.x1) / 2 - 30, r.z1 - 24, 13, 9); put(S.refinery, r.x0 + 40, r.z0 + 30, 9, 9);
  put(S.square, VIL_PLACES.square.x, VIL_PLACES.square.z, 5.5, 5.5);   // meeting pavilion
  put(S.stage, VIL_STAGE.x, VIL_STAGE.z, VIL_STAGE.hw, VIL_STAGE.hd);   // cultural stage
  { const mk = VIL_PLACES.market; for (const v of villageMarketSolids((mk.x0 + mk.x1) / 2, (mk.z0 + mk.z1) / 2)) put(S.market, v[0], v[1], v[2], v[3]); }   // village market square stalls, buildings and kiosks
  // checkpoint booths in the median / either side of the bridge lanes (the copy has none: it has a plain gate)
  if (S.checkpoint) { const gz = VIL_BRIDGE.checkpointZ; put(S.checkpoint, X - 1.2, gz, .9, 6); put(S.checkpoint, X + 1.2, gz, .9, 6); put(S.checkpoint, X, gz, 1.2, 4.5); }
  return out;
}
export const REFINERY_TANKS: [number, number, number][] = [[205, (-1100 + VZ), 14], [245, (-1100 + VZ), 14], [285, (-1100 + VZ), 14], [215, (-1150 + VZ), 11], [255, (-1150 + VZ), 11], [295, (-1150 + VZ), 11], [320, (-1070 + VZ), 10]];

/** Beach pier on the village's east coast: a straight deck with a T-head. Segments are [ax, az, bx, bz, width]. Deck surface is 0.5 high (same as the bridge). */
export const VIL_PIER = { y: .5, segs: [[372, (-850 + VZ), 458, (-850 + VZ), 6], [461, (-862 + VZ), 461, (-838 + VZ), 10]] as [number, number, number, number, number][] };
export function onVillagePier(x: number, z: number, pad = .6) {
  for (const [ax, az, bx, bz, w] of VIL_PIER.segs) {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    if (Math.hypot(x - ax - dx * t, z - az - dz * t) < w / 2 + pad) return true;
  }
  return false;
}
/** Cultural stage west of the central square (centre, half width, half depth). */
export const VIL_STAGE = { x: -10, z: (-740 + VZ), hw: 4.5, hd: 7.5 };

export const inVillage = (x: number, z: number) => x > VIL.x0 - 40 && x < VIL.x1 + 40 && z > VIL.z0 - 40 && z < VIL.z1 + 10;
