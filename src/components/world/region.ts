import { MC_K } from "./michaelCityMap";
// OASIS MAINLAND: the wide land that surrounds the city's bay. The city, village and islands (about 1.9 km x 1.7 km) sit in a sea
// "moat"; around it lies a mainland about 7.25 km across, reached by four long causeway bridges (west, north, east, south), with a
// ring road, four towns, hamlets, farmland, forest and mountains in the far corners. region.ts is the shared plan (terrain, heights,
// roads, collision); regionGeo.ts draws it into the same chunks as the city.
import { islandTerrain } from "./islands";
import { oasisTerrain } from "./oasisIsland";
import { smooth, rnd, catmull, type Vec } from "./geom";
import { WB_NODES, WB_STREETS, WB_SOLIDS, inWestbrook } from "./villageClone";
import { inEfCity } from "./cityClone";

export type Pt = [number, number];
/** x0 reaches 700 m further west (room for the Westbrook village clone) and x1 2000 m further east (room for the Eastfield city clone). */
export const REG = { x0: -4300, x1: 5950, z0: -3950, z1: 3300 };
/** The two clone sites: levelled ground so a whole cloned settlement can stand on it. [centre x, centre z, flat radius] */
export const REG_CLONE_SITES = { westbrook: [-2576, -590, 1000] as [number, number, number], eastfield: [4600, -45, 1050] as [number, number, number] };
/** The sea around the city, village and islands. The mainland starts outside this box (with a wobbly shore). */
export const REG_MOAT = { x0: -900, x1: 1600, z0: -1600, z1: 800 };
export const REG_CENTRE: Pt = [325, -325];

function rr(x: number, z: number, x0: number, x1: number, z0: number, z1: number, r: number) {
  const qx = Math.abs(x - (x0 + x1) / 2) - ((x1 - x0) / 2 - r), qz = Math.abs(z - (z0 + z1) / 2 - 0) - ((z1 - z0) / 2 - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r;
}
const nz = (a: number, b: number) => Math.sin(a + Math.sin(b * 1.7) * 1.3) * .6 + Math.sin(b * 1.3 - a * .8 + 2) * .4;
export { nz as regionNoise };

/** Signed distance to the mainland shore: negative = inland of it. */
export function regionD(x: number, z: number) {
  const wob = (Math.sin(x * .0047 + z * .0023 + 1.3) * .5 + Math.sin(x * .0021 - z * .0061 + 4.4) * .3 + Math.sin((x + z) * .0113 + 2.1) * .2) * 55 + Math.sin(x * .021 + z * .017) * 8;
  const outer = rr(x, z, REG.x0, REG.x1, REG.z0, REG.z1, 700) + wob;
  return Math.max(outer, regionWater(x, z, wob));
}
/** Set by the city layout: is the master-map grid sea at this point of its border? (lets the sea at the grid edge run on as natural bays) */
/** Collision boxes added by other modules (the Eastfield city copy). */
export const REG_EXTRA_SOLIDS: [number, number, number, number][] = [];
export const REG_HOOK: { borderWater: ((x: number, z: number) => boolean) | null; claimed: ((x: number, z: number) => boolean) | null } = { borderWater: null, claimed: null };
/** Positive inside water that is not the open ocean: bays that continue the city's own coast, and a ring of sea around each standalone island. */
function regionWater(x: number, z: number, wob: number): number {
  let w = -1e9;
  const cd = coreDist(x, z);
  if (cd < BAY_R && REG_HOOK.borderWater) {
    const qx = Math.max(-CORE_HX + 1, Math.min(CORE_HX - 1, x)), qz = Math.max(-CORE_HZ + 1, Math.min(CORE_HZ - 1, z));
    let f = 0; for (const [dx, dz] of [[0, 0], [30, 0], [-30, 0], [0, 30], [0, -30]] as const) if (REG_HOOK.borderWater(Math.max(-CORE_HX + 1, Math.min(CORE_HX - 1, qx + dx)), Math.max(-CORE_HZ + 1, Math.min(CORE_HZ - 1, qz + dz)))) f++;
    if (f) w = BAY_R * (f / 5) - cd + wob * .9;
  }
  if (x > ISL_BOX.x0 && x < ISL_BOX.x1 && z > ISL_BOX.z0 && z < ISL_BOX.z1) w = Math.max(w, HALO_R - islandDist(x, z) + wob * .4);
  return w;
}
// the standalone islands (Summit Island and Oasis Island) keep a ring of open sea around them
const HALO_R = 110, ISL_BOX = { x0: 300, x1: 1760, z0: -430, z1: 780 }, ISL_C = 16;
let islMask: Uint8Array | null = null; const ISL_NX = Math.ceil((ISL_BOX.x1 - ISL_BOX.x0) / ISL_C), ISL_NZ = Math.ceil((ISL_BOX.z1 - ISL_BOX.z0) / ISL_C);
function islandDist(x: number, z: number): number {
  if (!islMask) {
    islMask = new Uint8Array(ISL_NX * ISL_NZ);
    for (let j = 0; j < ISL_NZ; j++) for (let i = 0; i < ISL_NX; i++) { const px = ISL_BOX.x0 + (i + .5) * ISL_C, pz = ISL_BOX.z0 + (j + .5) * ISL_C; if (islandTerrain(px, pz) > 0 || oasisTerrain(px, pz) > 0) islMask[j * ISL_NX + i] = 1; }
  }
  const ci = Math.floor((x - ISL_BOX.x0) / ISL_C), cj = Math.floor((z - ISL_BOX.z0) / ISL_C), R = Math.ceil((HALO_R + 40) / ISL_C);
  let best = 1e9;
  for (let j = Math.max(0, cj - R); j <= Math.min(ISL_NZ - 1, cj + R); j++) for (let i = Math.max(0, ci - R); i <= Math.min(ISL_NX - 1, ci + R); i++) if (islMask[j * ISL_NX + i]) { const d = Math.hypot(ISL_BOX.x0 + (i + .5) * ISL_C - x, ISL_BOX.z0 + (j + .5) * ISL_C - z); if (d < best) best = d; }
  return best;
}
/** Half size of the master-map land grid (the dense city core). The sea around it is now only a bay: everything beyond is land. */
export const CORE_HX = 230.4 * MC_K, CORE_HZ = 261.1 * MC_K, BAY_R = 380;
/** Distance from a point to the core rectangle (0 inside). */
export function coreDist(x: number, z: number): number { return Math.hypot(Math.max(Math.abs(x) - CORE_HX, 0), Math.max(Math.abs(z) - CORE_HZ, 0)); }
/** 0 water, 1 grass, 2 beach sand. */
export function regionTerrain(x: number, z: number): number {
  if (x < REG.x0 - 80 || x > REG.x1 + 80 || z < REG.z0 - 80 || z > REG.z1 + 80) return 0;
  if (Math.abs(x) < CORE_HX && Math.abs(z) < CORE_HZ) return 0;
  const d = regionD(x, z);
  return d < -3 ? 1 : d < 1.5 ? 2 : 0;
}

// ---------------------------------------------------------------------------------------------------
// causeways, towns, roads
// ---------------------------------------------------------------------------------------------------
export type RegBridge = { pts: Pt[]; w: number; name: string };
export const REG_BRIDGES: RegBridge[] = [
  { name: "West Causeway", w: 16, pts: [[-730, 37], [-1030, 37]] },
  { name: "East Causeway", w: 16, pts: [[330, -700], [1730, -700]] },
  { name: "North Causeway", w: 16, pts: [[0, -1460], [0, -1730]] },
  { name: "South Causeway", w: 16, pts: [[334, 330], [378, 930]] },
];
/** The causeways rise from the shore to a high deck so cars and walkers are well clear of the water, then come back down on the mainland. */
export const BRIDGE_H = 0, BRIDGE_RAMP = 80;
export type RegTown = { name: string; x: number; z: number; ax: "x" | "z" };
export const REG_TOWNS: RegTown[] = [
  { name: "Northgate", x: 0, z: -2900, ax: "z" },
  { name: "Eastfield", x: 2900, z: -50, ax: "x" },
  { name: "Southport", x: 375, z: 2600, ax: "z" },
  { name: "Westbrook", x: -2500, z: 50, ax: "x" },
];
const dense = (pts: Pt[], step: number): Pt[] => {
  const out: Pt[] = [pts[0]!];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!, n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  return out;
};
const spoke = (ctrl: Pt[]): Pt[] => dense(catmull(ctrl as Vec[], 12) as Pt[], 24);
/** Highways from each causeway landing to its town, then the ring road that joins the four towns. */
export const REG_SPOKES: Pt[][] = [
  spoke([[0, -1730], [0, -1850], [-30, -2150], [30, -2450], [0, -2650], [0, -2900]]),
  spoke([[1730, -700], [1950, -650], [2250, -450], [2580, -250], [2780, -120], [2900, -50]]),
  spoke([[378, 930], [378, 1050], [345, 1400], [400, 1900], [375, 2350], [375, 2600]]),
  spoke([[-1030, 37], [-1150, 40], [-1450, 90], [-1900, 15], [-2250, 50], [-2500, 50]]),
];
/** West arc: the ring road IS the main street of the Westbrook village copy (x = WB.tx from the gate at z = 50 north to the village edge), then bends round to Northgate. */
const RING_CTRL: Pt[] = [[-2050, 2300], [-2500, 50], [-2500, -1100], [-2500, -2100], [-2400, -2560], [-2000, -2780], [0, -2900], [2600, -2500], [2900, -50], [2650, 2350], [375, 2600], [-2050, 2300], [-2500, 50]];
export const REG_RING: Pt[] = (() => {
  const c = catmull(RING_CTRL as Vec[], 90) as Pt[];
  return dense(c.slice(90, 90 * (RING_CTRL.length - 1) + 1), 28);
})();
export const REG_ROADS: Pt[][] = [...REG_SPOKES, REG_RING];

/** Spots that are levelled flat: causeway landings, towns and hamlets. [x, z, radius] */
const FLAT: [number, number, number][] = [];
for (const b of REG_BRIDGES) { const e = b.pts[b.pts.length - 1]!; FLAT.push([e[0], e[1], 170]); }
for (const t of REG_TOWNS) FLAT.push([t.x, t.z, 330]);
for (const c of Object.values(REG_CLONE_SITES)) FLAT.push(c);
export type Hamlet = { x: number; z: number; tx: number; tz: number };
export const REG_HAMLETS: Hamlet[] = [];
for (let i = 0; i < 12; i++) {
  const k = Math.floor((.04 + i / 12 + (i % 2) * .02) * REG_RING.length), p = REG_RING[k]!, q = REG_RING[Math.min(REG_RING.length - 1, k + 1)]!;
  const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1;
  if (REG_TOWNS.some(t => Math.hypot(t.x - p[0], t.z - p[1]) < 480) || inWestbrook(p[0], p[1], 120) || inEfCity(p[0], p[1], 120)) continue;
  REG_HAMLETS.push({ x: p[0], z: p[1], tx: dx / l, tz: dz / l });
  FLAT.push([p[0], p[1], 90]);
}

// ---------------------------------------------------------------------------------------------------
// height: smooth rolling land, hills inland and mountains towards the far corners. Sampled on a 32 m grid and interpolated, so the
// ground you walk on is exactly the ground that is drawn.
// ---------------------------------------------------------------------------------------------------
export const REG_CELL = 32;
export const REG_GX0 = -4320, REG_GZ0 = -3968;
/** Distance to the nearest causeway highway or stadium spur (the land is levelled along them so the flat roads never sink into hills). */
function flatDist(x: number, z: number): number {
  let best = 1e9;
  const seg = (a: Pt, b: Pt) => { const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)); const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < best) best = d; };
  for (const b of REG_BRIDGES) for (let i = 0; i + 1 < b.pts.length; i++) seg(b.pts[i]!, b.pts[i + 1]!);
  return best;
}
function rawH(x: number, z: number): number {
  const inl = -regionD(x, z);
  if (inl <= 0) return .04;
  const base = smooth(0, 320, inl) * smooth(450, 2300, coreDist(x, z));
  const f1 = nz(x * .0021, z * .0027), f2 = nz(x * .0049 + 9, z * .0043), f3 = nz(x * .0105, z * .0098 + 3);
  const dc = Math.hypot(x - REG_CENTRE[0], z - REG_CENTRE[1]), m = smooth(1500, 3300, dc);
  let h = base * (4 + 7 * f1 + 4 * f2 + 1.5 * f3) + base * m * (18 + 60 * Math.pow(f1 * .5 + .5, 1.5) + 10 * f2);
  { const ds = flatDist(x, z); if (ds < 90) h *= smooth(14, 90, ds); }
  for (const [px, pz, R] of FLAT) { const d = Math.hypot(x - px, z - pz); if (d < R * 1.8) h *= smooth(R, R * 1.8, d); }
  return Math.max(.04, h);
}
const hCache = new Map<number, number>();
function cornerH(i: number, j: number): number {
  const k = i * 4096 + j, c = hCache.get(k);
  if (c !== undefined) return c;
  const v = rawH(REG_GX0 + i * REG_CELL, REG_GZ0 + j * REG_CELL);
  if (hCache.size > 90000) hCache.clear();
  hCache.set(k, v); return v;
}
/** Ground height (bilinear on the drawn grid). Only meaningful on mainland land. */
export function regionHeight(x: number, z: number): number {
  const fx = (x - REG_GX0) / REG_CELL, fz = (z - REG_GZ0) / REG_CELL, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  return cornerH(i, j) * (1 - u) * (1 - v) + cornerH(i + 1, j) * u * (1 - v) + cornerH(i, j + 1) * (1 - u) * v + cornerH(i + 1, j + 1) * u * v;
}
export function cornerHeight(i: number, j: number) { return cornerH(i, j); }

const DECK_BB = REG_BRIDGES.map(b => { const xs = b.pts.map(p => p[0]), zs = b.pts.map(p => p[1]), m = b.w / 2 + 2; return [Math.min(...xs) - m, Math.max(...xs) + m, Math.min(...zs) - m, Math.max(...zs) + m]; });
/** Deck height along a causeway: rises over the first BRIDGE_RAMP m, level in the middle, comes down over the last BRIDGE_RAMP m. */
export function bridgeY(s: number, len: number): number {
  return .04 + BRIDGE_H * smooth(0, BRIDGE_RAMP, s) * smooth(0, BRIDGE_RAMP, len - s);
}
/** Deck height at a point when it lies on a causeway (within half the deck width plus `pad`), otherwise null. */
export function regionDeckY(x: number, z: number, pad = 0): number | null {
  for (let k = 0; k < REG_BRIDGES.length; k++) {
    const bb = DECK_BB[k]!; if (x < bb[0]! - pad || x > bb[1]! + pad || z < bb[2]! - pad || z > bb[3]! + pad) continue;
    const b = REG_BRIDGES[k]!, a = b.pts[0]!, c = b.pts[b.pts.length - 1]!, dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz), l2 = L * L || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
    if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < b.w / 2 + pad) return bridgeY(t * L, L);
  }
  return null;
}
export const onRegionDeck = (x: number, z: number, pad = 0) => regionDeckY(x, z, pad) !== null;
/** Standing height on the mainland or a causeway; null when the point is not part of it. */
export function regionGroundY(x: number, z: number): number | null {
  const d = regionDeckY(x, z, .6); if (d !== null) return d;
  if (regionTerrain(x, z) > 0) return regionHeight(x, z);
  return null;
}

// ---------------------------------------------------------------------------------------------------
// towns and hamlets: plan the buildings once (drawn by regionGeo, blocked by regionBlocked)
// ---------------------------------------------------------------------------------------------------
export type RegBld = { x: number; z: number; w: number; d: number; yaw: number; floors: number; kind: "house" | "shop" | "mid"; tint: number };

// ---------------------------------------------------------------------------------------------------
// suburbs: street-grid districts on the open land around the city core (the core itself is never moved)
// ---------------------------------------------------------------------------------------------------
export const SUB_B = 120;
export type SubBlock = { x: number; z: number; kind: "houses" | "park"; i: number; j: number };
let subPlan: { blocks: SubBlock[]; streets: Pt[][] } | null = null;
export function regionSuburbs() {
  if (subPlan) return subPlan;
  const blocks: SubBlock[] = [], streets: Pt[][] = [], seen = new Set<string>();
  const claimed = REG_HOOK.claimed ?? (() => false);
  const edge = (ax: number, az: number, bx: number, bz: number) => { const k = ax + "," + az + ">" + bx + "," + bz; if (seen.has(k)) return; seen.add(k); streets.push([[ax, az], [(ax + bx) / 2, (az + bz) / 2], [bx, bz]]); };
  for (let j = -17; j < 17; j++) for (let i = -17; i < 17; i++) {
    const x0 = i * SUB_B, z0 = j * SUB_B, cx = x0 + SUB_B / 2, cz = z0 + SUB_B / 2, cd = coreDist(cx, cz);
    if (cd < 30 || cd > 1500) continue;
    if ((nz(cx * .0075 + 7, cz * .0075 - 3) * .5 + .5) < .42 + .3 * smooth(250, 1500, cd) || rnd(`sub${i},${j}`) < .07) continue;
    let ok = true;
    for (const [ox, oz] of [[-52, -52], [0, -52], [52, -52], [-52, 0], [0, 0], [52, 0], [-52, 52], [0, 52], [52, 52]] as const) {
      const px = cx + ox, pz = cz + oz;
      if (regionTerrain(px, pz) !== 1 || inWestbrook(px, pz, 60) || inEfCity(px, pz, 60) || claimed(px, pz) || regionD(px, pz) > -40 || regionHeight(px, pz) > 4 || !farFromRoads(px, pz, 22) || flatDist(px, pz) < 30) { ok = false; break; }
      for (const t of REG_TOWNS) if (Math.hypot(px - t.x, pz - t.z) < 280) { ok = false; break; }
      if (!ok) break;
    }
    if (!ok) continue;
    blocks.push({ x: cx, z: cz, kind: rnd(`subk${i},${j}`) < .16 ? "park" : "houses", i, j });
    edge(x0, z0, x0 + SUB_B, z0); edge(x0, z0 + SUB_B, x0 + SUB_B, z0 + SUB_B); edge(x0, z0, x0, z0 + SUB_B); edge(x0 + SUB_B, z0, x0 + SUB_B, z0 + SUB_B);
  }
  subPlan = { blocks, streets };
  return subPlan;
}
let plan: { blds: RegBld[]; solids: [number, number, number, number][] } | null = null;
const farFromRoads = (x: number, z: number, r: number) => {
  for (const road of REG_ROADS) for (let i = 0; i < road.length; i += 1) { const p = road[i]!; if (Math.abs(p[0] - x) < r && Math.abs(p[1] - z) < r && Math.hypot(p[0] - x, p[1] - z) < r) return false; }
  return true;
};
export function regionPlan() {
  if (plan) return plan;
  const blds: RegBld[] = [];
  const add = (b: RegBld) => {
    if (regionTerrain(b.x, b.z) !== 1 || regionHeight(b.x, b.z) > 3 || inWestbrook(b.x, b.z) || inEfCity(b.x, b.z)) return;
    blds.push(b);
  };
  for (const t of REG_TOWNS) {
    if (t.name === "Westbrook") continue;   // replaced by the village copy (villageClone.ts)
    for (const line of ["x", "z"] as const) for (const side of [-1, 1]) {
      let s = 0;
      for (let u = -210; u <= 210; u += 22) {
        s++;
        if (Math.abs(u) < 38) continue;
        const key = `${t.name}${line}${side}${s}`;
        if (rnd(key + "skip") < .22) continue;
        const dist = Math.hypot(u, 14), w = 9 + rnd(key + "w") * 8, d = 8 + rnd(key + "d") * 6, off = 9 + d / 2;
        const kind: RegBld["kind"] = dist < 90 ? (rnd(key + "k") < .55 ? "mid" : "shop") : dist < 150 ? (rnd(key + "k") < .45 ? "shop" : "house") : "house";
        const floors = kind === "mid" ? 3 + Math.floor(rnd(key + "f") * 3) : kind === "shop" ? 1 + Math.floor(rnd(key + "f") * 2) : 1 + Math.floor(rnd(key + "f") * 1.6);
        // line "z" = street runs along z (x fixed); line "x" = street runs along x
        const x = line === "z" ? t.x + side * off : t.x + u, z = line === "z" ? t.z + u : t.z + side * off;
        const yaw = line === "z" ? (side > 0 ? -Math.PI / 2 : Math.PI / 2) : (side > 0 ? Math.PI : 0);
        // the town's own spoke highway may not run exactly along the street, keep clear of every road except the street we are on
        add({ x, z, w, d, yaw, floors, kind, tint: Math.floor(rnd(key + "t") * 1000) });
      }
    }
  }
  for (const [hi, h] of REG_HAMLETS.entries()) {
    for (let k = 0; k < 8; k++) {
      const side = k % 2 ? 1 : -1, along = (Math.floor(k / 2) - 1.5) * 24, key = `ham${hi}-${k}`;
      const w = 6 + rnd(key + "w") * 4, d = 5.5 + rnd(key + "d") * 3, off = 16 + d / 2;
      const x = h.x + h.tx * along - h.tz * side * off, z = h.z + h.tz * along + h.tx * side * off;
      // face the road: local +z points to the road centre
      const fx = h.tz * side, fz = -h.tx * side, fyaw = Math.atan2(fx, fz);
      add({ x, z, w, d, yaw: fyaw, floors: 1, kind: "house", tint: Math.floor(rnd(key + "t") * 1000) });
    }
  }
  for (const b of regionSuburbs().blocks) {
    if (b.kind !== "houses") continue;
    for (const side of [-1, 1]) for (let k = 0; k < 4; k++) {
      const key = `sh${b.i},${b.j}${side}${k}`;
      if (rnd(key + "s") < .14) continue;
      const w = 9 + rnd(key + "w") * 6, d = 8 + rnd(key + "d") * 5, off = 9 + d / 2;
      const x = b.x + (k - 1.5) * 28 + (rnd(key + "x") - .5) * 4, z = b.z + side * (SUB_B / 2 - off);
      const kind: RegBld["kind"] = rnd(key + "k") < .12 ? "shop" : "house";
      add({ x, z, w, d, yaw: side < 0 ? Math.PI : 0, floors: kind === "shop" ? 2 : 1 + Math.floor(rnd(key + "f") * 1.7), kind, tint: Math.floor(rnd(key + "t") * 1000) });
    }
  }
  const solids: [number, number, number, number][] = blds.map(b => {
    const s = Math.abs(Math.sin(b.yaw)), c = Math.abs(Math.cos(b.yaw));
    return [b.x, b.z, (b.w * c + b.d * s) / 2, (b.w * s + b.d * c) / 2];
  });
  plan = { blds, solids };
  return plan;
}
let grid: Map<string, [number, number, number, number][]> | null = null;
/** Town and hamlet buildings block movement. */
export function regionBlocked(x: number, z: number, pad: number): boolean {
  if (!grid) {
    grid = new Map();
    for (const s of [...regionPlan().solids, ...WB_SOLIDS, ...REG_EXTRA_SOLIDS]) {
      for (let a = Math.floor((s[0] - s[2] - 3) / 64); a <= Math.floor((s[0] + s[2] + 3) / 64); a++) for (let b = Math.floor((s[1] - s[3] - 3) / 64); b <= Math.floor((s[1] + s[3] + 3) / 64); b++) {
        const k = a + "," + b; const l = grid.get(k); if (l) l.push(s); else grid.set(k, [s]);
      }
    }
  }
  const l = grid.get(Math.floor(x / 64) + "," + Math.floor(z / 64));
  if (!l) return false;
  for (const [cx, cz, hw, hd] of l) if (Math.abs(x - cx) < hw + pad && Math.abs(z - cz) < hd + pad) return true;
  return false;
}
/** Beach and shore margin: you cannot stand right at the waterline. */
export function regionShoreOk(x: number, z: number): boolean { return regionD(x, z) < -2.5; }
export { farFromRoads };

// ---------------------------------------------------------------------------------------------------
// road network: nodes and edges that join the city's road graph (a/b = -1 means "the city road node nearest to the first / last point")
// ---------------------------------------------------------------------------------------------------
export type RegEdge = { a: number; b: number; pts: Pt[]; kind: "bridge" | "arterial" | "street" };
export const REG_NET: { nodes: Pt[]; edges: RegEdge[] } = (() => {
  const br = (n: string) => REG_BRIDGES.find(b => b.name.startsWith(n))!.pts;
  const nodes: Pt[] = [[0, -1460], [0, -1730], [1730, -700], [378, 930], [-1030, 37], ...REG_TOWNS.map(t => [t.x, t.z] as Pt)];
  // local node numbers: 0 north head, 1 N landing, 2 E landing, 3 S landing, 4 W landing, 5 Northgate, 6 Eastfield, 7 Southport, 8 Westbrook
  const nearest = (p: Pt) => { let bi = 0, bd = 1e18; REG_RING.forEach((q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; bi = i; } }); return bi; };
  const ix = [8, 5, 6, 7].map(k => nearest(nodes[k]!)); ix[0] = 0; ix.push(REG_RING.length - 1);   // W (start of the ring), N, E, S, W (end of the ring)
  const ring: RegEdge[] = [[8, 5], [5, 6], [6, 7], [7, 8]].map(([a, b], i) => ({ a: a!, b: b!, pts: REG_RING.slice(ix[i]!, ix[i + 1]! + 1), kind: "arterial" as const }));
  // Westbrook village copy: its main street is the ring road, so its side streets meet the ring at junction nodes (the ring edge Westbrook -> Northgate is cut there)
  const wbId: number[] = [8], wbRing: Record<number, number> = {};
  for (let k = 1; k <= 5; k++) {   // main-street nodes 1..5 snap to the nearest ring point between Westbrook and Northgate
    let bi = ix[0]!, bd = 1e18; for (let i = ix[0]!; i <= ix[1]!; i++) { const d = Math.hypot(REG_RING[i]![0] - WB_NODES[k]![0], REG_RING[i]![1] - WB_NODES[k]![1]); if (d < bd) { bd = d; bi = i; } }
    wbRing[k] = bi; wbId[k] = nodes.length; nodes.push([REG_RING[bi]![0], REG_RING[bi]![1]]);
  }
  for (let k = 6; k < WB_NODES.length; k++) { wbId[k] = nodes.length; nodes.push([WB_NODES[k]![0], WB_NODES[k]![1]]); }
  const wbCuts = [ix[0]!, wbRing[1]!, wbRing[2]!, wbRing[3]!, wbRing[4]!, wbRing[5]!, ix[1]!], wbMain: RegEdge[] = [];
  for (let k = 0; k < 6; k++) wbMain.push({ a: wbId[k]!, b: k === 5 ? 5 : wbId[k + 1]!, pts: REG_RING.slice(wbCuts[k]!, wbCuts[k + 1]! + 1), kind: "arterial" });
  ring.splice(0, 1, ...wbMain);
  const wbStreets: RegEdge[] = WB_STREETS.map(([a, b, , , pts]) => {
    const q = pts.map(p => [p[0], p[1]] as Pt);
    if (wbRing[a]) q[0] = [REG_RING[wbRing[a]!]![0], REG_RING[wbRing[a]!]![1]]; if (wbRing[b]) q[q.length - 1] = [REG_RING[wbRing[b]!]![0], REG_RING[wbRing[b]!]![1]];
    return { a: wbId[a]!, b: wbId[b]!, pts: q, kind: "street" as const };
  });
  const edges: RegEdge[] = [
    { a: -1, b: 0, pts: [[118, -1365], [0, -1460]], kind: "street" },
    { a: 0, b: 1, pts: br("North"), kind: "bridge" },
    { a: -1, b: 2, pts: br("East"), kind: "bridge" },
    { a: -1, b: 3, pts: br("South"), kind: "bridge" },
    { a: -1, b: 4, pts: br("West"), kind: "bridge" },
    { a: 1, b: 5, pts: REG_SPOKES[0]!, kind: "arterial" },
    { a: 2, b: 6, pts: REG_SPOKES[1]!, kind: "arterial" },
    { a: 3, b: 7, pts: REG_SPOKES[2]!, kind: "arterial" },
    { a: 4, b: 8, pts: REG_SPOKES[3]!, kind: "arterial" },
    ...ring,
    ...wbStreets,
  ];
  return { nodes, edges };
})();
