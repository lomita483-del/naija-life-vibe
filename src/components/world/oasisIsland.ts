/**
 * OASIS ISLAND: the private luxury estate east of Oasis City, reached by a long bridge.
 * ONE authoritative layout. The terrain height, the roads, the pads, the buildings, the collision,
 * the minimap, GPS nodes, doors and interaction points all read from here (pure maths, no imports).
 *
 * Local frame: a = metres east of the island centre, b = metres south of it (world x = CX + a, z = CZ + b).
 * The bridge arrives from the WEST. Order of the build (as requested): terrain -> roads/paths -> penthouse & tower
 * -> landscaping -> interiors -> interactions. Terrain and roads below are therefore defined first and the buildings
 * stand on pads cut INTO the terrain, never a model dropped on a flat plate.
 */
export type Pt = [number, number];
export const OASIS = { cx: 1380, cz: 295, rx: 205, rz: 185 };   // moved east with the stretched city (rigid)
export const OASIS_SLUG = "michael-island";
export const OASIS_NAME = "OASIS ISLAND";
export const W = (a: number, b: number): Pt => [OASIS.cx + a, OASIS.cz + b];
export const L = (x: number, z: number): Pt => [x - OASIS.cx, z - OASIS.cz];

const smooth = (t: number) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };
const n1 = (x: number, z: number) => Math.sin(x * .043 + z * .021 + 1.7) * .5 + Math.sin(x * .017 - z * .052 + 4.1) * .3 + Math.sin((x + z) * .09 + 2.2) * .2;

/** Heights (m above sea level). */
export const LAWN_Y = 3.2, PLATEAU_Y = 11, GATE_Y = .5;

/** The hill the penthouse stands on: a flat elliptical plateau in the central-upper (east) part of the island. */
export const HILL = { a: 108, b: -14, pa: 64, pb: 84, foot: 1.85 };

/** Normalised distance from the island centre (1 = shoreline) with a wobbly, natural coast. */
export function oasisD(x: number, z: number) {
  const a = x - OASIS.cx, b = z - OASIS.cz;
  return Math.hypot(a / OASIS.rx, b / OASIS.rz) * (1 + .085 * n1(a * .7 + 31, b * .7));
}
export const inOasisBox = (x: number, z: number) => x > OASIS.cx - OASIS.rx * 1.25 && x < OASIS.cx + OASIS.rx * 1.25 && z > OASIS.cz - OASIS.rz * 1.25 && z < OASIS.cz + OASIS.rz * 1.25;

/** 1 on the sandy south shore (private beach), 0 on the rocky cliff coast. */
function beachMask(a: number, b: number) {
  const ang = Math.atan2(b, a);                                            // 0 = east, +PI/2 = south
  return Math.max(smooth((ang - .35) / .35) * (1 - smooth((ang - 2.45) / .35)), smooth((-ang - 2.1) / .3) * .0);
}

// ---------------------------------------------------------------------------------------------
// Roads and pads (defined with their own design height, so the ground is cut/filled to meet them)
// ---------------------------------------------------------------------------------------------
export type RoadDef = { id: string; kind: "main" | "branch" | "drive" | "path"; w: number; pts: [number, number, number][] };
const ring = (a: number, b: number, r: number, y: number, n = 28): [number, number, number][] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * Math.PI * 2; return [a + Math.cos(t) * r, b + Math.sin(t) * r, y] as [number, number, number]; });
export const DRIVE = { a: 66, b: -10, r: 10 };
export const OASIS_ROADS: RoadDef[] = [
  // from the bridge, through the gate, along the lawn and up the hill to the circular driveway
  { id: "main", kind: "main", w: 7.5, pts: [[-182, 12, GATE_Y], [-150, 12, GATE_Y], [-122, 12, LAWN_Y], [-62, 12, LAWN_Y], [-40, 11, 3.5], [-14, 6, 4.8], [12, -1, 6.9], [34, -7, 9.2], [48, -10, 10.6], [56, -10, PLATEAU_Y]] },
  { id: "circle", kind: "drive", w: 6, pts: ring(DRIVE.a, DRIVE.b, DRIVE.r, PLATEAU_Y) },
  { id: "heli", kind: "branch", w: 6, pts: [[-72, 12, LAWN_Y], [-64, -22, LAWN_Y], [-48, -56, LAWN_Y], [-34, -70, LAWN_Y]] },
  { id: "park", kind: "branch", w: 6, pts: [[-98, 12, LAWN_Y], [-98, 40, LAWN_Y], [-98, 56, LAWN_Y]] },
  { id: "dock", kind: "branch", w: 6, pts: [[-14, 12, LAWN_Y], [12, 46, 3.1], [40, 94, 2.5], [60, 136, 1.7], [68, 158, 1.1]] },
  { id: "garage", kind: "drive", w: 6, pts: [[66, -20, PLATEAU_Y], [66, -48, PLATEAU_Y], [76, -66, PLATEAU_Y], [90, -68, PLATEAU_Y]] },
  // stone walkways
  { id: "front-steps", kind: "path", w: 4.5, pts: [[76, -10, PLATEAU_Y], [93, -10, PLATEAU_Y]] },
  { id: "garden-n", kind: "path", w: 3, pts: [[70, -34, PLATEAU_Y], [88, -48, PLATEAU_Y], [97, -62, PLATEAU_Y]] },
  { id: "garden-s", kind: "path", w: 3, pts: [[72, 14, PLATEAU_Y], [90, 38, PLATEAU_Y], [96, 56, PLATEAU_Y]] },
  { id: "beach-walk", kind: "path", w: 2.6, pts: [[68, 158, 1.1], [92, 150, 1.0], [104, 142, .9]] },
];
export type PadDef = { id: string; a: number; b: number; hw: number; hd: number; y: number; kind: "rect" | "round" };
export const OASIS_PADS: PadDef[] = [
  { id: "gate", a: -172, b: 12, hw: 24, hd: 15, y: GATE_Y, kind: "rect" },
  { id: "staff", a: -132, b: -30, hw: 10, hd: 8, y: LAWN_Y, kind: "rect" },
  { id: "helipad", a: -34, b: -74, hw: 17, hd: 17, y: LAWN_Y, kind: "round" },
  { id: "parking", a: -98, b: 70, hw: 26, hd: 15, y: LAWN_Y, kind: "rect" },
  { id: "maint", a: 6, b: 96, hw: 10, hd: 8, y: 3, kind: "rect" },
  { id: "dockpad", a: 68, b: 158, hw: 11, hd: 9, y: 1.1, kind: "rect" },
  { id: "gazebo", a: 104, b: 142, hw: 9, hd: 9, y: .9, kind: "round" },
  { id: "pooldeck", a: 148, b: -12, hw: 16, hd: 27, y: PLATEAU_Y, kind: "rect" },
  { id: "tower", a: 150, b: -72, hw: 15, hd: 15, y: PLATEAU_Y, kind: "round" },
  { id: "rec", a: -40, b: 30, hw: 24, hd: 16, y: LAWN_Y, kind: "rect" },
  { id: "golf", a: -95, b: -45, hw: 22, hd: 28, y: LAWN_Y, kind: "rect" },
];

function segInfo(x: number, z: number, p: [number, number, number], q: [number, number, number]) {
  const dx = q[0] - p[0], dz = q[1] - p[1], l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / l2));
  return { d: Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t), y: p[2] + (q[2] - p[2]) * t };
}

/** The natural ground before roads and pads are cut into it. */
function natural(a: number, b: number, d: number) {
  if (d >= 1.04) return -1.3;
  const rolling = .5 * n1(a * 1.3 + 9, b * 1.3);
  const beach = beachMask(a, b);
  const inland = smooth((.96 - d) / .3);
  let h = (LAWN_Y + rolling) * inland;
  // the beach: the lawn eases down to sand level toward the south shore
  h *= 1 - beach * .92 * smooth((d - .6) / .34);
  // rocky cliff rim all round the coast except the beach (kept off the flat plateau)
  const qh = Math.hypot((a - HILL.a) / HILL.pa, (b - HILL.b) / HILL.pb);
  h += 4.6 * smooth((qh - 1) / .6) * smooth((d - .6) / .22) * (1 - smooth((d - .93) / .075)) * (1 - beach);
  // the hill: flat plateau, then a long slope down to the lawn
  const q = Math.hypot((a - HILL.a) / HILL.pa, (b - HILL.b) / HILL.pb);
  const hill = (PLATEAU_Y - LAWN_Y) * (1 - smooth((q - 1) / (HILL.foot - 1))) * smooth((.98 - d) / .1);
  h += hill;
  return h;
}

/** Terrain height on the island, or null outside the island's bounding area. Roads and pads are blended in. */
export function oasisHeight(x: number, z: number): number | null {
  const h = oasisHeightBase(x, z);
  if (h === null) return null;
  const a = x - OASIS.cx, b = z - OASIS.cz, s = stairLocal(a, b);
  if (s.t >= 0 && s.t < 1 && s.lat < STAIR_HW) return stairStepTop(Math.floor(s.t * STAIR_N));
  return h;
}
function oasisHeightBase(x: number, z: number): number | null {
  if (!inOasisBox(x, z)) return null;
  if (pierAt(x, z) && oasisD(x, z) >= .985) return .35;
  const a = x - OASIS.cx, b = z - OASIS.cz, d = oasisD(x, z);
  let h = natural(a, b, d);
  if (d >= 1.0) {
    // the bridge landing stays at deck level where it meets the gate pad
    return Math.max(h, padWeightY(a, b, h));
  }
  const coast = smooth((1.0 - d) / .05);
  h = h * coast + -1.3 * (1 - coast);
  // pads (flat building / parking / helipad areas) blend with a soft 7 m shoulder
  for (const p of OASIS_PADS) {
    const dd = p.kind === "round" ? Math.max(0, Math.hypot(a - p.a, b - p.b) - p.hw) : Math.hypot(Math.max(Math.abs(a - p.a) - p.hw, 0), Math.max(Math.abs(b - p.b) - p.hd, 0));
    if (dd < 8) { const w = 1 - smooth(dd / 8); h = h + (p.y - h) * w; }
  }
  // roads: height follows the road's design profile, with a 6 m shoulder
  for (const r of OASIS_ROADS) {
    if (r.kind === "path") continue;
    let best = 1e9, by = 0;
    for (let i = 1; i < r.pts.length; i++) {
      const lo = Math.min(r.pts[i - 1]![0], r.pts[i]![0]) - r.w - 7, hi = Math.max(r.pts[i - 1]![0], r.pts[i]![0]) + r.w + 7;
      if (a < lo || a > hi) continue;
      const s = segInfo(a, b, r.pts[i - 1]!, r.pts[i]!); if (s.d < best) { best = s.d; by = s.y; }
    }
    const dd = best - r.w / 2 - .6;
    if (dd < 7) { const w = dd <= 0 ? 1 : 1 - smooth(dd / 7); h = h + (by - h) * w; }
  }
  return h;
}
function padWeightY(a: number, b: number, h: number) {
  const g = OASIS_PADS[0]!;
  const dd = Math.hypot(Math.max(Math.abs(a - g.a) - g.hw, 0), Math.max(Math.abs(b - g.b) - g.hd, 0));
  return dd < 3 ? g.y : h;
}
/** 0 water, 1 grass, 2 sand (same classes as the city grid). */
export function oasisTerrain(x: number, z: number): number {
  if (!inOasisBox(x, z)) return 0;
  if (pierAt(x, z)) return 1;
  const d = oasisD(x, z), a = x - OASIS.cx, b = z - OASIS.cz;
  if (d >= 1) { const g = OASIS_PADS[0]!; return Math.hypot(Math.max(Math.abs(a - g.a) - g.hw, 0), Math.max(Math.abs(b - g.b) - g.hd, 0)) < 3 ? 1 : 0; }
  return d > .955 || (beachMask(a, b) > .5 && d > .85) ? 2 : 1;
}
export function oasisSlope(x: number, z: number) {
  const e = 1.6, h = (u: number, v: number) => oasisHeight(u, v) ?? 0;
  return Math.hypot(h(x + e, z) - h(x - e, z), h(x, z + e) - h(x, z - e)) / (2 * e);
}

// ---------------------------------------------------------------------------------------------
// Buildings (footprints on the pads). Every box is [cx, cz, halfW, halfD] in WORLD metres for collision.
// ---------------------------------------------------------------------------------------------
export const MANSION = { a: 112, b: -12, w: 36, d: 86, floors: 3, y: PLATEAU_Y };       // d runs along b (the long facade faces west)
export const TOWER = { a: 150, b: -72, w: 11, h: 54, y: PLATEAU_Y };
/** Wings that enlarge the penthouse: an attached garage (north end, open to the west) and a two-storey guest wing (south end). */
export const GARAGE_WING = { a: 112, b: -66, w: 36, d: 20 };
export const GUEST_WING = { a: 112, b: 44, w: 36, d: 26 };
export const GOLF = { a: -95, b: -45, hw: 22, hd: 28 };
export const TENNIS = { a: -40, b: 30, hw: 20, hd: 12 };
export const POOL = { a: 148, b: -12, w: 12, d: 30 };
export const GUARD = { a: -150, b: 28, w: 7, d: 5 };
export const STAFF = { a: -132, b: -30, w: 16, d: 10 };
export const MAINT = { a: 6, b: 96, w: 16, d: 10 };
export const GARAGE = { a: -98, b: 58, w: 44, d: 8 };
export const GAZEBO = { a: 104, b: 142, r: 5 };
export const HELIPAD = { a: -34, b: -74, r: 13 };
export const PIER = { a: 68, b: 168, len: 40, w: 4 };

/** Front door of the penthouse (west facade). Players stand on the forecourt in front of it. */
export const OASIS_DOOR: Pt = W(MANSION.a - MANSION.w / 2 - 3, MANSION.b);
export const OASIS_TOWER_SLUG = "michael-island-tower", OASIS_TOWER_NAME = "OASIS WATCHTOWER";
export const OASIS_TOWER_DOOR: Pt = W(TOWER.a - TOWER.w / 2 - 3.6, TOWER.b);
export const OASIS_START: Pt = W(-170, 12);

const sol = (a: number, b: number, w: number, d: number): [number, number, number, number] => { const [x, z] = W(a, b); return [x, z, w / 2, d / 2]; };
/** Axis-aligned collision boxes [cx, cz, hw, hd] (world). */
export const OASIS_SOLIDS: [number, number, number, number][] = [
  sol(MANSION.a, MANSION.b, MANSION.w, MANSION.d), sol(TOWER.a, TOWER.b, TOWER.w, TOWER.w),
  sol(GUEST_WING.a, GUEST_WING.b, GUEST_WING.w, GUEST_WING.d),
  sol(GARAGE_WING.a, GARAGE_WING.b - GARAGE_WING.d / 2 + .5, GARAGE_WING.w, 1), sol(GARAGE_WING.a + GARAGE_WING.w / 2 - .5, GARAGE_WING.b, 1, GARAGE_WING.d),   // garage: north + east walls, open to the west
  sol(HELIPAD.a, HELIPAD.b + 2.5, 3, 11),                                                                                  // helicopter
  sol(-150, 2.5, 3, 3), sol(-150, 21.5, 3, 3), sol(-140, 2.2, .6, .6), sol(-125, 2.2, .6, .6), sol(-140, 21.8, .6, .6), sol(-125, 21.8, .6, .6),   // gate pillars and canopy posts
  sol(-150, -8.3, 1.4, 19.4), sol(-150, 39.3, 1.4, 17.6),                                                                  // stone wings either side of the gate
  sol(TENNIS.a, TENNIS.b - TENNIS.hd, TENNIS.hw * 2 + .6, .6), sol(TENNIS.a - TENNIS.hw, TENNIS.b, .6, TENNIS.hd * 2), sol(TENNIS.a + TENNIS.hw, TENNIS.b, .6, TENNIS.hd * 2),   // tennis cage
  sol(TENNIS.a - TENNIS.hw / 2 - 1.2, TENNIS.b + TENNIS.hd, TENNIS.hw - 2.4, .6), sol(TENNIS.a + TENNIS.hw / 2 + 1.2, TENNIS.b + TENNIS.hd, TENNIS.hw - 2.4, .6),
  sol(GUARD.a, GUARD.b, GUARD.w, GUARD.d), sol(STAFF.a, STAFF.b, STAFF.w, STAFF.d), sol(MAINT.a, MAINT.b, MAINT.w, MAINT.d),
  sol(GARAGE.a, GARAGE.b, GARAGE.w, GARAGE.d), sol(GAZEBO.a, GAZEBO.b, 3, 3),
  sol(DRIVE.a, DRIVE.b, 5, 5),                                                       // fountain in the circular driveway
  // parked cars: eight in the attached garage, five at the gate car park (mirrors parkedCar calls in oasisIslandGeo)
  ...[0, 1].flatMap(r => [0, 1, 2, 3].map(k => sol(GARAGE_WING.a + GARAGE_WING.w / 2 - 8 - r * 13, GARAGE_WING.b - GARAGE_WING.d / 2 + 2.5 + k * 5, 4.8, 2.2))),
  ...([[-108, 76], [-100, 76], [-92, 76], [-86, 62], [-108, 62]] as const).map(([a, b]) => sol(a, b, 4.8, 2.2)),
];

/** Boundary fence: a loop at 0.8 of the coast with openings at the gate and the dock path. Blocks walking and driving. */
export const FENCE_T = .012;
/** The boundary fence hugs the shore at .80 on the gate (west) side and stands further out (.92) on the hill side so the pool terrace sits inside it. */
export const fenceNTheta = (t: number) => .86 + .06 * Math.cos(t);
export const fenceNAt = (a: number, b: number) => fenceNTheta(Math.atan2(b * OASIS.rx / OASIS.rz, a));
export const FENCE_N = .86;
export function fenceGap(a: number, b: number) {
  if (a < -120 && Math.abs(b - 12) < 9) return true;                                 // vehicle gate + pedestrian gate
  if (Math.abs(a - 66) < 9 && b > 100) return true;                                  // dock path to the beach
  return false;
}
export function oasisBlocked(x: number, z: number, pad = .5): boolean {
  if (!inOasisBox(x, z)) return false;
  for (const [cx, cz, hw, hd] of OASIS_SOLIDS) if (Math.abs(x - cx) < hw + pad && Math.abs(z - cz) < hd + pad) return true;
  const a = x - OASIS.cx, b = z - OASIS.cz, d = oasisD(x, z);
  if (Math.abs(d - fenceNAt(a, b)) < FENCE_T + pad / 220 && !fenceGap(a, b) && Math.abs(b) < 168) return true;
  if (retainHit(a, b, pad) || stairSide(a, b) || rockHit(a, b, pad)) return true;
  // pool and its edge
  if (Math.abs(a - POOL.a) < POOL.w / 2 && Math.abs(b - POOL.b) < POOL.d / 2) return true;
  return false;
}
/** The pier deck (walkable over the water, 0.35 m above the sea). */
export function pierAt(x: number, z: number) {
  const a = x - OASIS.cx, b = z - OASIS.cz;
  return Math.abs(a - PIER.a) < PIER.w / 2 + .3 && b > PIER.b - 14 && b < PIER.b + PIER.len;
}
export function oasisWalkable(x: number, z: number) {
  if (pierAt(x, z)) return true;
  if (oasisTerrain(x, z) === 0) return false;
  return oasisSlope(x, z) < 1.35;
}

/** Nodes for GPS / route planning: gate, forecourt, helipad, parking, dock. */

// ---------------------------------------------------------------------------------------------
// Solid hill works: stone retaining wall, grand stair, rock outcrops (shared by the geometry and the collision)
// ---------------------------------------------------------------------------------------------
const rhash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return ((Math.abs(h >>> 0)) % 100000) / 100000; };
export const RETAIN_K = 1.22, STAIR_T = Math.PI - .34, STAIR_N = 18, STAIR_HW = 4.5;
function distToRoadsA(a: number, b: number) {
  let best = 1e9;
  for (const r of OASIS_ROADS) { if (r.kind === "path") continue; for (let i = 1; i < r.pts.length; i++) { const p = r.pts[i - 1]!, q = r.pts[i]!, dx = q[0] - p[0], dz = q[1] - p[1], l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((a - p[0]) * dx + (b - p[1]) * dz) / l2)); best = Math.min(best, Math.hypot(a - p[0] - dx * t, b - p[1] - dz * t)); } }
  return best;
}
/** Is there retaining wall at this spot of the ring? (gaps for the stair, the roads and the north-east rim) */
export function retainPresent(a: number, b: number) {
  const tm = Math.atan2((b - HILL.b) / HILL.pb, (a - HILL.a) / HILL.pa);
  let dt = Math.abs(tm - STAIR_T); if (dt > Math.PI) dt = Math.PI * 2 - dt;
  if (dt < .2 || oasisD(OASIS.cx + a, OASIS.cz + b) > .97) return false;
  if (a > HILL.a + 30 && b < -40) return false;
  return distToRoadsA(a, b) >= 7;
}
export function retainHit(a: number, b: number, pad: number) {
  const q = Math.hypot((a - HILL.a) / HILL.pa, (b - HILL.b) / HILL.pb);
  if (Math.abs(q - RETAIN_K) > .018 + pad / 140) return false;
  return retainPresent(a, b);
}
const stairPt = (k: number): [number, number] => [HILL.a + Math.cos(STAIR_T) * HILL.pa * k, HILL.b + Math.sin(STAIR_T) * HILL.pb * k];
export const STAIR_P0 = stairPt(1.6), STAIR_P1 = stairPt(1.0);
const stairLocal = (a: number, b: number) => {
  const [a0, b0] = STAIR_P0, [a1, b1] = STAIR_P1, len = Math.hypot(a1 - a0, b1 - b0), ux = (a1 - a0) / len, uz = (b1 - b0) / len;
  return { t: ((a - a0) * ux + (b - b0) * uz) / len, lat: Math.abs((a - a0) * -uz + (b - b0) * ux), len, ux, uz };
};
export const stairAxis = () => stairLocal(STAIR_P0[0], STAIR_P0[1]);
let _gA: number | null = null;
export const stairBaseY = () => (_gA ??= oasisHeightBase(OASIS.cx + STAIR_P0[0], OASIS.cz + STAIR_P0[1]) ?? LAWN_Y);
export const stairStepTop = (q: number) => stairBaseY() + ((q + 1) / STAIR_N) * (PLATEAU_Y - stairBaseY());
export function stairSide(a: number, b: number) { const s = stairLocal(a, b); return s.t > -.02 && s.t < 1.02 && s.lat >= STAIR_HW && s.lat < STAIR_HW + 1.3; }
let _rocks: { a: number; b: number; s: number; seed: string }[] | null = null;
/** Every rock outcrop on the cliff rim: drawn by oasisIslandGeo.ts, solid for walking and driving. */
export function oasisRocks() {
  if (_rocks) return _rocks;
  const out: { a: number; b: number; s: number; seed: string }[] = [];
  for (let k = 0; k < 260; k++) {
    const t = rhash("cr" + k) * Math.PI * 2, rr = .9 + rhash("cq" + k) * .12, a = Math.cos(t) * OASIS.rx * rr, b = Math.sin(t) * OASIS.rz * rr, d = oasisD(OASIS.cx + a, OASIS.cz + b);
    if (d > 1.08 || d < .86 || (fenceGap(a, b) && a < -150)) continue;
    out.push({ a, b, s: .8 + rhash("cs" + k) * 2.2, seed: "cl" + k });
  }
  for (let k = 0; k < 70; k++) {
    const t = Math.PI * (.12 + rhash("ro" + k) * 1.0), rr = .94 + rhash("rp" + k) * .14, a = Math.cos(t) * OASIS.rx * rr, b = Math.sin(t) * OASIS.rz * rr, d = oasisD(OASIS.cx + a, OASIS.cz + b);
    if (d > 1.1 || d < .9 || (fenceGap(a, b) && a < -150)) continue;
    out.push({ a, b, s: 2.4 + rhash("rs" + k) * 3.4, seed: "rk" + k });
    if (rhash("rt" + k) < .5) out.push({ a: a + 2, b: b + 1.5, s: 1.6 + rhash("ru" + k) * 1.8, seed: "rj" + k });
  }
  return (_rocks = out);
}
export function rockHit(a: number, b: number, pad: number) {
  if (oasisD(OASIS.cx + a, OASIS.cz + b) < .8) return false;
  for (const r of oasisRocks()) if (Math.abs(a - r.a) < r.s + pad && Math.abs(b - r.b) < r.s + pad && Math.hypot(a - r.a, b - r.b) < r.s * .9 + pad) return true;
  return false;
}

export const OASIS_NODES: Pt[] = [W(-176, 12), W(DRIVE.a + DRIVE.r, DRIVE.b), W(-34, -70), W(-98, 56), W(68, 158)];
/** Drivable links between the nodes (node order above). The first one joins the bridge at node 0. */
export const OASIS_LINKS: { a: number; b: number; kind: "street"; w: number; pts: Pt[] }[] = [
  { a: 0, b: 1, kind: "street", w: 7.5, pts: [...OASIS_ROADS[0]!.pts.map(p => W(p[0], p[1])), W(60, -17), W(66, -20), W(72, -17), W(76, -10)] },
  { a: 0, b: 2, kind: "street", w: 6, pts: [W(-176, 12), W(-72, 12), ...OASIS_ROADS[2]!.pts.map(p => W(p[0], p[1]))] },
  { a: 0, b: 3, kind: "street", w: 6, pts: [W(-176, 12), W(-98, 12), ...OASIS_ROADS[3]!.pts.map(p => W(p[0], p[1]))] },
  { a: 0, b: 4, kind: "street", w: 6, pts: [W(-176, 12), W(-14, 12), ...OASIS_ROADS[4]!.pts.map(p => W(p[0], p[1]))] },
];

/** The long bridge from Oasis City (node 197, the south-east coast) to the gate plaza. Flat deck at +0.5 m. */
export const OASIS_BRIDGE: Pt[] = [[276, 262.5], [420, 266], [600, 272], [800, 280], [1000, 290], [1130, 300], W(-176, 12)];

/** Landmark plot used by the layout (the "island" model is drawn by oasisIslandGeo.ts). */
export const OASIS_TOWER_SLOT = { parcel: -1, cx: W(TOWER.a, TOWER.b)[0], cz: W(TOWER.a, TOWER.b)[1], w: 14, d: 14, side: "S" as const };
export const OASIS_SLOT = { parcel: -1, cx: W(MANSION.a, MANSION.b)[0], cz: W(MANSION.a, MANSION.b)[1], w: 40, d: 90, side: "S" as const };

/** Where players can hop onto the pier / board the yacht and take the helicopter (interaction points, world). */
export const OASIS_POINTS = {
  dock: W(PIER.a, PIER.b + PIER.len - 6), yacht: W(PIER.a + 8, PIER.b + PIER.len - 8), heli: W(HELIPAD.a, HELIPAD.b + HELIPAD.r + 3),
  gate: W(-150, 12), tower: W(TOWER.a - TOWER.w / 2 - 3, TOWER.b), pool: W(POOL.a - POOL.w / 2 - 3, POOL.b), gazebo: W(GAZEBO.a - 8, GAZEBO.b),
};

/**
 * One material palette for the whole property. The exterior (oasisIslandGeo.ts) and the interior plan
 * (oasisInterior.ts) both read these, so the house looks like one building inside and out:
 * cream stone, charcoal, black, warm gold, natural wood, polished marble and blue-tinted glass.
 */
export const OASIS_STYLE = {
  cream: "#e9e1d0", stone: "#d8cfbb", charcoal: "#2c2f33", black: "#15171a", gold: "#c9a24b", wood: "#a67c52", woodDark: "#6e4b30",
  marble: "#f1eee8", marbleDark: "#3a3a3c", glass: "#6f9bb0", glassDark: "#2d5568", plant: "#2f7a43", purple: "#6a3bb0",
};
