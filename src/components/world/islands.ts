/**
 * Summit Island (tall mountain) and Ember Island (volcano): two standalone islands east / south-east
 * of Oasis City, joined to the city by bridges. Pure maths only (no imports), so the layout, the
 * geometry builder, the minimap and the player collision can all share one description of the land.
 */
export type Pt = [number, number];
export type Island = {
  id: "mountain" | "volcano"; name: string;
  cx: number; cz: number; rx: number; rz: number;   // coast ellipse
  px: number; pz: number; peak: number; R: number;  // summit position, height and foot radius
  rim: number;                                      // volcano crater rim radius (0 for the mountain)
};
export const ISLANDS: Island[] = [
  { id: "mountain", name: "Summit Island", cx: 540, cz: -60, rx: 150, rz: 115, px: 558, pz: -72, peak: 62, R: 78, rim: 0 },
  { id: "volcano", name: "Ember Island", cx: 385, cz: 350, rx: 140, rz: 108, px: 402, pz: 338, peak: 50, R: 92, rim: 14 },
];
export const LAVA_R = 8.5;

/** Landmark plots on the islands (same shape as the master-map slots). */
export const ISLAND_SLOTS = {
  "michael-central-carpark": { parcel: 19, cx: 39, cz: -82, w: 42, d: 26, side: "S" as const },
  "michael-mountain-carpark": { parcel: -1, cx: 436, cz: -64, w: 44, d: 28, side: "S" as const },
  "michael-gym": { parcel: -1, cx: 445, cz: -106, w: 42, d: 26, side: "S" as const },
  "michael-volcano-carpark": { parcel: -1, cx: 296, cz: 308, w: 44, d: 28, side: "S" as const },
};

/** Flat building / parking pads: [cx, cz, half width, half depth]. */
export const ISLAND_PADS: [number, number, number, number][] = [
  [436, -62, 25, 17], [445, -104, 24, 16], [296, 308, 25, 18], [452, -46, 7, 7], [332, 330, 7, 7],
];
/** Land road centre-lines (flattened corridor around them). */
export const ISLAND_ROAD_LINES: Pt[][] = [
  [[396, -46], [436, -47], [454, -46]],
  [[255, 322], [296, 326], [334, 330]],
];

const smooth = (t: number) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };
const n1 = (x: number, z: number) => Math.sin(x * .043 + z * .021 + 1.7) * .5 + Math.sin(x * .017 - z * .052 + 4.1) * .3 + Math.sin((x + z) * .09 + 2.2) * .2;

/** Normalised distance from the island centre (1 = shoreline), with a wobbly coast. */
export function islandD(i: Island, x: number, z: number) {
  return Math.hypot((x - i.cx) / i.rx, (z - i.cz) / i.rz) * (1 + .075 * n1(x * .7 + i.cx, z * .7));
}
export function islandOf(x: number, z: number): Island | null {
  for (const i of ISLANDS) if (Math.abs(x - i.cx) < i.rx * 1.2 && Math.abs(z - i.cz) < i.rz * 1.2) return i;
  return null;
}
function segDist(x: number, z: number, a: Pt, b: Pt) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1e-9;
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
}
/** 1 on a flattened zone (pads, roads), fading to 0 over 12 m. */
export function flatness(x: number, z: number) {
  let f = 0;
  for (const [cx, cz, hw, hd] of ISLAND_PADS) {
    const d = Math.hypot(Math.max(Math.abs(x - cx) - hw, 0), Math.max(Math.abs(z - cz) - hd, 0));
    if (d < 12) f = Math.max(f, 1 - smooth(d / 12));
  }
  for (const line of ISLAND_ROAD_LINES) for (let k = 1; k < line.length; k++) {
    const d = Math.max(0, segDist(x, z, line[k - 1]!, line[k]!) - 6);
    if (d < 12) f = Math.max(f, 1 - smooth(d / 12));
  }
  return f;
}
function natural(i: Island, x: number, z: number) {
  const d = islandD(i, x, z);
  if (d >= 1.04) return -1.3;
  const inland = smooth((.92 - d) / .35);
  let h = inland * 3.6 * (.5 + .5 * n1(x * 1.2 + 9, z * 1.2));
  const r = Math.hypot(x - i.px, z - i.pz), mask = smooth((.97 - d) / .22);
  if (i.id === "mountain") {
    const ang = Math.atan2(z - i.pz, x - i.px), ridge = 1 + (.15 * Math.sin(ang * 5 + r * .035) + .08 * n1(x * .8, z * .8)) * smooth(r / 28);
    h += i.peak * Math.exp(-1.6 * (r / i.R) ** 2) * ridge * mask;
  } else {
    const rim = i.rim;
    const cone = r < rim ? i.peak - 9 * (1 - (r / rim) ** 2) : i.peak * Math.pow(Math.max(0, 1 - (r - rim) / (i.R - rim)), 1.35) * (1 + .05 * n1(x, z));
    h += cone * mask;
  }
  return h;
}
const SEA_FLOOR = -1.3;
/** Terrain height on an island, null off the islands. */
export function islandHeight(x: number, z: number): number | null {
  const i = islandOf(x, z);
  if (!i) return null;
  const d = islandD(i, x, z);
  const land = natural(i, x, z);
  const h = land * smooth((1.0 - d) / .05) + SEA_FLOOR * (1 - smooth((1.0 - d) / .05));
  const f = d < .97 ? flatness(x, z) : 0;
  return h + (0 - h) * f;
}
/** 0 water, 1 grass, 2 sand (same classes as the city grid). */
export function islandTerrain(x: number, z: number): number {
  const i = islandOf(x, z);
  if (!i) return 0;
  const d = islandD(i, x, z);
  return d >= 1 ? 0 : d > .955 ? 2 : 1;
}
export function islandSlope(x: number, z: number) {
  const e = 1.6, a = islandHeight(x + e, z) ?? 0, b = islandHeight(x - e, z) ?? 0, c = islandHeight(x, z + e) ?? 0, d = islandHeight(x, z - e) ?? 0;
  return Math.hypot(a - b, c - d) / (2 * e);
}
/** Can a player stand here: on land, not on a cliff, not in the lava. */
export function islandWalkable(x: number, z: number) {
  const i = islandOf(x, z);
  if (!i) return false;
  if (islandTerrain(x, z) === 0) return false;
  if (i.id === "volcano" && Math.hypot(x - i.px, z - i.pz) < LAVA_R) return false;
  return islandSlope(x, z) < 1.35;
}

/** A hiking trail that winds up the mountain / to the crater rim in switchbacks. */
export function trailPoints(i: Island, from: Pt, turns: number, endR: number, steps = 90): Pt[] {
  const a0 = Math.atan2(from[1] - i.pz, from[0] - i.px), r0 = Math.hypot(from[0] - i.px, from[1] - i.pz);
  const out: Pt[] = [];
  for (let k = 0; k <= steps; k++) {
    const t = k / steps, a = a0 + t * turns * Math.PI * 2, r = r0 + (endR - r0) * (0.15 * t + .85 * Math.pow(t, 1.25));
    out.push([i.px + Math.cos(a) * r, i.pz + Math.sin(a) * r * (i.id === "mountain" ? .92 : 1)]);
  }
  return out;
}
export const ISLAND_TRAILS: { island: Island; pts: Pt[] }[] = [
  { island: ISLANDS[0]!, pts: trailPoints(ISLANDS[0]!, [480, -52], -2.0, 4) },
  { island: ISLANDS[1]!, pts: trailPoints(ISLANDS[1]!, [340, 332], 1.6, 17) },
];
/** Shoreline promenade loops (bike path) around each island at 80 % of the coast radius. */
export function shoreLoop(i: Island, k = .8, n = 72): Pt[] {
  const out: Pt[] = [];
  for (let s = 0; s <= n; s++) { const a = s / n * Math.PI * 2; out.push([i.cx + Math.cos(a) * i.rx * k, i.cz + Math.sin(a) * i.rz * k]); }
  return out;
}
export function distToTrails(x: number, z: number) {
  let m = 1e9;
  for (const t of ISLAND_TRAILS) for (let k = 1; k < t.pts.length; k++) m = Math.min(m, segDist(x, z, t.pts[k - 1]!, t.pts[k]!));
  return m;
}

/** Nodes and roads that join the islands to the city. Node ids are filled in by the layout. */
export const ISLAND_BRIDGES = {
  mountain: { from: [219, -41] as Pt, to: [396, -46] as Pt, pts: [[219, -41], [270, -42], [330, -44], [396, -46]] as Pt[] },
  volcano: { from: [184, 175] as Pt, to: [255, 322] as Pt, pts: [[184, 175], [200, 215], [224, 258], [242, 296], [255, 322]] as Pt[] },
};
export const ISLAND_LAND_ROADS = {
  mountain: [[396, -46], [436, -47], [454, -46]] as Pt[],
  volcano: [[255, 322], [296, 326], [334, 330]] as Pt[],
};

// -------------------------------------------------------------------------------------------------
// The Estates: gated compound on its own reclaimed land far west of the city, reached by a causeway
// -------------------------------------------------------------------------------------------------
export const ESTATE_DX = -262;
/** Perimeter wall of the gated compound; the gate gap is centred on gateZ on the east side. */
export const ESTATE_FENCE = { x0: -480, x1: -312, z0: -62, z1: 72, gateZ: 5, gateW: 16 };
function rrSdf(x: number, z: number, x0: number, x1: number, z0: number, z1: number, r: number) {
  const qx = Math.abs(x - (x0 + x1) / 2) - ((x1 - x0) / 2 - r), qz = Math.abs(z - (z0 + z1) / 2) - ((z1 - z0) / 2 - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r;
}
/** The causeway rectangle (also stamped into the city grid where it crosses the old coast). */
export const ESTATE_CAUSEWAY = { x0: -304, x1: -198, z0: -24, z1: 34, r: 6 };
export function estateD(x: number, z: number) {
  const C = ESTATE_CAUSEWAY;
  return Math.min(rrSdf(x, z, -492, -296, -80, 90, 14), rrSdf(x, z, C.x0, C.x1, C.z0, C.z1, C.r));
}
export function estateTerrain(x: number, z: number): number {
  if (x > -190 || x < -505 || z < -95 || z > 105) return 0;
  const d = estateD(x, z);
  return d < -2 ? 1 : d < 1.5 ? 2 : 0;
}
export function estateHeight(x: number, z: number) {
  const d = estateD(x, z);
  return d < -2 ? 0 : -1.3 * smooth((d + 2) / 4.5);
}
/** Solid wall boxes [cx, cz, halfW, halfD] with the gate gap on the east side. */
export function estateWalls(): [number, number, number, number][] {
  const F = ESTATE_FENCE, t = .25, g0 = F.gateZ - F.gateW / 2, g1 = F.gateZ + F.gateW / 2;
  return [
    [(F.x0 + F.x1) / 2, F.z0, (F.x1 - F.x0) / 2, t], [(F.x0 + F.x1) / 2, F.z1, (F.x1 - F.x0) / 2, t],
    [F.x0, (F.z0 + F.z1) / 2, t, (F.z1 - F.z0) / 2],
    [F.x1, (F.z0 + g0) / 2, t, (g0 - F.z0) / 2], [F.x1, (g1 + F.z1) / 2, t, (F.z1 - g1) / 2],
    [F.x1 - 6, F.gateZ - F.gateW / 2 - 2.6, 2.2, 1.7],                      // guard house
  ];
}

// -------------------------------------------------------------------------------------------------
// Walled campuses on their own reclaimed land: the University (south-west) and Government House (south)
// -------------------------------------------------------------------------------------------------
export type Compound = {
  id: "uni" | "gov" | "court" | "casino" | "airport";
  fence: { x0: number; x1: number; z0: number; z1: number };
  gate: { side: "E" | "N" | "W"; at: number; w: number };
  land: { x0: number; x1: number; z0: number; z1: number; r: number };
  causeway: { x0: number; x1: number; z0: number; z1: number; r: number };
};
export const COMPOUNDS: Compound[] = [
  { id: "uni", fence: { x0: -548, x1: -296, z0: 105, z1: 455 }, gate: { side: "E", at: 205, w: 28 }, land: { x0: -560, x1: -284, z0: 94, z1: 467, r: 14 }, causeway: { x0: -300, x1: -198, z0: 190, z1: 220, r: 6 } },
  { id: "gov", fence: { x0: -226, x1: -44, z0: 326, z1: 446 }, gate: { side: "N", at: -134.7, w: 16 }, land: { x0: -238, x1: -32, z0: 314, z1: 458, r: 14 }, causeway: { x0: -150, x1: -119, z0: 232, z1: 330, r: 6 } },
  // High Court of Justice: walled court compound on reclaimed land in the bay east of the Stadium (gate on the west side)
  { id: "court", fence: { x0: 214, x1: 306, z0: -214, z1: -130 }, gate: { side: "W", at: -172, w: 20 }, land: { x0: 204, x1: 458, z0: -272, z1: -100, r: 16 }, causeway: { x0: 200, x1: 214, z0: -178, z1: -166, r: 3 } },
  // OASIS GRAND CASINO: reclaimed land east of the city shore (the former admin "NEW CASINO" land, enlarged). Draws its own fence, gate and yard (casinoGeo.ts).
  { id: "casino", fence: { x0: 232, x1: 330, z0: 44, z1: 140 }, gate: { side: "W", at: 92, w: 14 }, land: { x0: 222, x1: 340, z0: 34, z1: 150, r: 22 }, causeway: { x0: 224, x1: 234, z0: 88, z1: 96, r: 2 } },
  // OASIS INTERNATIONAL AIRPORT: reclaimed land north of the city shore, west of the northern bridge (x = 79). Draws its own fence, gate and yard (airportGeo.ts).
  { id: "airport", fence: { x0: -142, x1: 58, z0: -492, z1: -258 }, gate: { side: "N", at: -42, w: 14 }, land: { x0: -150, x1: 66, z0: -500, z1: -238, r: 22 }, causeway: { x0: -50, x1: -34, z0: -248, z1: -236, r: 2 } },
];
/** Rounded rectangles that must be stamped into the city grid where they overlap it. */
export const COMPOUND_STAMPS = COMPOUNDS.flatMap(c => [c.land, c.causeway]);
export function compoundD(x: number, z: number) {
  let m = 1e9;
  for (const c of COMPOUNDS) m = Math.min(m, rrSdf(x, z, c.land.x0, c.land.x1, c.land.z0, c.land.z1, c.land.r), rrSdf(x, z, c.causeway.x0, c.causeway.x1, c.causeway.z0, c.causeway.z1, c.causeway.r));
  return m;
}
export function compoundTerrain(x: number, z: number): number {
  const inCourt = (x > 196 && x < 470 && z > -290 && z < -90) || (x > 214 && x < 352 && z > 24 && z < 160) || (x > -165 && x < 82 && z > -515 && z < -228);
  if (!inCourt && (x < -585 || x > -20 || z < 90 || z > 485)) return 0;
  const d = compoundD(x, z);
  return d < -2 ? 1 : d < 1.5 ? 2 : 0;
}
export function compoundHeight(x: number, z: number) {
  const d = compoundD(x, z);
  return d < -2 ? 0 : -1.3 * smooth((d + 2) / 4.5);
}
/** Perimeter wall boxes [cx, cz, halfW, halfD] with the gate gap. */
export function compoundWalls(): [number, number, number, number][] {
  const out: [number, number, number, number][] = [], t = .25;
  for (const c of COMPOUNDS) {
    if (c.id === "gov" || c.id === "uni" || c.id === "court" || c.id === "casino" || c.id === "airport") continue;   // Government House and the University draw their own fence, gate and walls (GOV_SOLIDS / UNI_SOLIDS)
    const F = c.fence, g0 = c.gate.at - c.gate.w / 2, g1 = c.gate.at + c.gate.w / 2, mx = (F.x0 + F.x1) / 2, mz = (F.z0 + F.z1) / 2;
    if (c.gate.side === "E") {
      out.push([mx, F.z0, (F.x1 - F.x0) / 2, t], [mx, F.z1, (F.x1 - F.x0) / 2, t], [F.x0, mz, t, (F.z1 - F.z0) / 2], [F.x1, (F.z0 + g0) / 2, t, (g0 - F.z0) / 2], [F.x1, (g1 + F.z1) / 2, t, (F.z1 - g1) / 2], [F.x1 - 6, g0 - 2.6, 2.2, 1.7]);
    } else {
      out.push([mx, F.z1, (F.x1 - F.x0) / 2, t], [F.x0, mz, t, (F.z1 - F.z0) / 2], [F.x1, mz, t, (F.z1 - F.z0) / 2], [(F.x0 + g0) / 2, F.z0, (g0 - F.x0) / 2, t], [(g1 + F.x1) / 2, F.z0, (F.x1 - g1) / 2, t], [g0 - 2.6, F.z0 + 6, 1.7, 2.2]);
    }
  }
  return out;
}
export const COMPOUND_SLOTS = {
  "michael-university": { parcel: -1, cx: -410, cz: 205, w: 70, d: 80, side: "E" as const },
  "michael-government": { parcel: -1, cx: -134.7, cz: 405, w: 90, d: 63, side: "N" as const },
  "michael-high-court": { parcel: -1, cx: 260, cz: -172, w: 92, d: 84, side: "W" as const },
};
