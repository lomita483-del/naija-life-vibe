// OASIS CITY static scenery: terrain, roads, sidewalks, markings, signals, lamps, bridge, and one purpose-built
// model per landmark. Everything comes from the traced master map (michaelCityMap.ts) through michaelCityLayout.ts.
import { buildIslands } from "./islandsGeo";
import { efShiftXZ, efSrcIn, efPt } from "./cityClone";
import { regionBlocked } from "./region";
import { buildOasisIsland } from "./oasisIslandGeo";
import { oasisBridgeDecor } from "./oasisBridgeGeo";
import { STAD, STADIUM_FLOODS, STADIUM_LAMPS } from "./stadiumGeo";
import { ESTATE_FENCE, ESTATE_DX, COMPOUNDS, type Compound } from "./islands";
import {
  beginChunks, collectChunks, box, gable, cyl, disc, strip, wall, windows, palm, tree, hex, shade, C, chunkAt, flag, parkedCar, TREE_RULES, PARK_CAPTURE, GSHIFT, withShift,
  type Chunk,
} from "./geo";
import { offsetPts, rnd, catmull, type Vec } from "./geom";
import { governmentHouse } from "./governmentGeo";
import { universityCampus } from "./universityGeo";
import { buildVillage } from "./villageGeo";
import { buildRegion } from "./regionGeo";
import { courtCompound } from "./courtGeo";
import { policeCompound } from "./policeGeo";
import { casinoCompound } from "./casinoGeo";
import { cityHallCompound } from "./civicComplexGeo";
import { airportCompound } from "./airportGeo";
import { pollingCompound } from "./pollingGeo";
import { marketCompound } from "./marketGeo";
import { MC, MC_GRID, MC_PARCELS, type McRoad } from "./michaelCityMap";
import { RBX } from "./roundaboutLayout";
import { OT, OT_BAYS, OT_LAMPS, OT_PONDS, OT_ROWS, OT_VALET } from "./oasisTowerLayout";
import { michaelClaimedLand,
  MICHAEL_LANDMARKS, EF_SOURCE, efShiftOf, MC_ROADS, ESTATE_GRID, RES_STREET, michaelEstateHomes, michaelStarterHomes, michaelGrid, michaelHouses, michaelBlockBuildings, michaelParcelFrame, MC_SLOT_PARCELS, michaelInParcel, michaelSolids, michaelWorldPoint, michaelTerrain,
  type MichaelLandmark,
  marketGrid,
} from "./michaelCityLayout";

export type MichaelChunk = Chunk;
const GROUND = 0, SAND = -.02, PAVE = .16, ROAD = .04;
const px2w = (px: number, py: number): Vec => [(px - MC.CX) * MC.S, (py - MC.CY) * MC.S * MC.ZS];

// ---------------------------------------------------------------------------------------------------
// small helpers
// ---------------------------------------------------------------------------------------------------
function slab(cx: number, cz: number, w: number, d: number, yaw: number, y: number, col: string) {
  const g = chunkAt(cx, cz), s = Math.sin(yaw), c = Math.cos(yaw), hw = w / 2, hd = d / 2;
  const P = (lx: number, lz: number): number[] => [cx + lx * c + lz * s, y, cz - lx * s + lz * c];
  g.quad(P(-hw, -hd), P(-hw, hd), P(hw, hd), P(hw, -hd), hex(col));
}
const SG_C = 24;
let SEGGRID: Map<number, Seg[]> | null = null, SEG_MAXHW = 0;
const sgKey = (cx: number, cz: number) => cx * 4096 + cz;
function buildSegGrid() {
  SEGGRID = new Map(); SEG_MAXHW = 0;
  for (const s of ROADSEGS) {
    if (s.hw > SEG_MAXHW) SEG_MAXHW = s.hw;
    const x0 = Math.floor(Math.min(s.ax, s.bx) / SG_C), x1 = Math.floor(Math.max(s.ax, s.bx) / SG_C), z0 = Math.floor(Math.min(s.az, s.bz) / SG_C), z1 = Math.floor(Math.max(s.az, s.bz) / SG_C);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) { const k = sgKey(cx, cz); const a = SEGGRID.get(k); if (a) a.push(s); else SEGGRID.set(k, [s]); }
  }
}
/** True when (x,z) is further than road half-width + extra from every road segment (spatial grid: only nearby segments are tested). */
function clearOfRoads(x: number, z: number, extra = 0, ignore = -1): boolean {
  if (!SEGGRID) buildSegGrid();
  const R = SEG_MAXHW + extra, x0 = Math.floor((x - R) / SG_C), x1 = Math.floor((x + R) / SG_C), z0 = Math.floor((z - R) / SG_C), z1 = Math.floor((z + R) / SG_C);
  for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
    const list = SEGGRID!.get(sgKey(cx, cz)); if (!list) continue;
    for (let i = 0; i < list.length; i++) {
      const s = list[i]!; if (s.id === ignore) continue;
      const dx = s.bx - s.ax, dz = s.bz - s.az, l2 = dx * dx + dz * dz || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / l2));
      if (Math.hypot(x - s.ax - dx * t, z - s.az - dz * t) < s.hw + extra) return false;
    }
  }
  return true;
}
type Seg = { id: number; ax: number; az: number; bx: number; bz: number; hw: number };
let ROADSEGS: Seg[] = [];
function inPoly(p: Vec, poly: Vec[]) {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!, b = poly[j]!;
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) ins = !ins;
  }
  return ins;
}
let SOLIDS: [number, number, number, number][] = [];
const freeOfBuildings = (x: number, z: number, m = 1.2) => !SOLIDS.some(([cx, cz, hw, hd]) => Math.abs(x - cx) < hw + m && Math.abs(z - cz) < hd + m);
import { onRelief } from "./cityRelief";
const onLand = (x: number, z: number) => michaelTerrain(x, z) === 1;

// ---------------------------------------------------------------------------------------------------
// terrain: grass/sand cells merged into runs, coast walls, harbour decks
// ---------------------------------------------------------------------------------------------------
/** Smooth value noise (0..1) on a lattice of `sc` metres, for natural patchiness of grass and sand. */
function vnoise(x: number, z: number, sc: number, key: string) {
  const gx = x / sc, gz = z / sc, ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz), h = (a: number, b: number) => rnd(key + a + "," + b);
  return (h(ix, iz) * (1 - u) + h(ix + 1, iz) * u) * (1 - v) + (h(ix, iz + 1) * (1 - u) + h(ix + 1, iz + 1) * u) * v;
}
const mixHex = (a: string, b: string, t: number) => { const x = hex(a), y = hex(b); return [0, 1, 2].map(i => x[i]! + (y[i]! - x[i]!) * Math.max(0, Math.min(1, t))) as [number, number, number]; };
function grassAt(x: number, z: number): [number, number, number] {
  const big = vnoise(x, z, 70, "gb"), mid = vnoise(x, z, 24, "gm"), fine = vnoise(x, z, 7, "gf");
  let c = mixHex("#4f9a45", "#6fa84e", big);                              // lush to light green
  c = mixHex("#" + c.map(v => Math.round(v * 255).toString(16).padStart(2, "0")).join(""), "#9aa855", Math.max(0, big - .62) * 2.2);   // sun-dried patches
  c = mixHex("#" + c.map(v => Math.round(v * 255).toString(16).padStart(2, "0")).join(""), "#3d7f3c", Math.max(0, mid - .6) * 1.8);    // shaded, damp patches
  const k = .94 + fine * .12;
  return [c[0] * k, c[1] * k, c[2] * k];
}
function terrain() {
  const grid = michaelGrid(), { cols, rows, cell } = MC_GRID;
  const cw = cell * MC.S, ch = cell * MC.S * MC.ZS;
  const x0 = -MC.CX * MC.S, z0 = -MC.CY * MC.S * MC.ZS;
  const at = (r: number, c: number) => (r < 0 || c < 0 || r >= rows || c >= cols) ? 0 : grid[r * cols + c];
  for (let r = 0; r < rows; r++) {
    let c = 0;
    while (c < cols) {
      const v = at(r, c);
      if (v === 0) { c++; continue; }
      let e = c; const maxRun = v === 1 ? 2 : 6; while (e + 1 < cols && at(r, e + 1) === v && e + 1 - c < maxRun) e++;
      const xa = x0 + c * cw, xb = x0 + (e + 1) * cw, za = z0 + r * ch, zb = z0 + (r + 1) * ch, mx = (xa + xb) / 2, mz = (za + zb) / 2;
      let col: [number, number, number];
      if (v === 1) col = grassAt(mx, mz);
      else if (v === 2) {
        // dry sand, darker and damper towards the water
        const wet = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dr, dc]) => at(r + dr!, c + dc!) === 0) ? 1 : [[-2, 0], [2, 0], [0, -2], [0, 2]].some(([dr, dc]) => at(r + dr!, c + dc!) === 0) ? .5 : 0;
        const dry = mixHex("#e6d4a2", "#d9c48c", vnoise(mx, mz, 11, "sd"));
        col = [dry[0] * (1 - .16 * wet), dry[1] * (1 - .17 * wet), dry[2] * (1 - .2 * wet)];
      } else col = hex(vnoise(mx, mz, 13, "pv") < .5 ? "#9d9b92" : "#a5a39a");
      const y = v === 1 ? GROUND : v === 2 ? SAND : .26;
      chunkAt(mx, mz).quad([xa, y, za], [xa, y, zb], [xb, y, zb], [xb, y, za], col);
      // surf: a thin foam line along every sand edge that meets the sea
      if (v === 2) for (let k = c; k <= e; k++) {
        const ka = x0 + k * cw, kb = ka + cw, fy = SAND + .02, fw = 1.3, foam = hex("#f4f6f0"), wetc = hex("#c7b585");
        if (at(r - 1, k) === 0) { chunkAt(ka, za).quad([ka, fy, za], [ka, fy, za + fw], [kb, fy, za + fw], [kb, fy, za], foam); chunkAt(ka, za).quad([ka, fy - .008, za + fw], [ka, fy - .008, za + fw + 2.2], [kb, fy - .008, za + fw + 2.2], [kb, fy - .008, za + fw], wetc); }
        if (at(r + 1, k) === 0) { chunkAt(ka, zb).quad([ka, fy, zb - fw], [ka, fy, zb], [kb, fy, zb], [kb, fy, zb - fw], foam); chunkAt(ka, zb).quad([ka, fy - .008, zb - fw - 2.2], [ka, fy - .008, zb - fw], [kb, fy - .008, zb - fw], [kb, fy - .008, zb - fw - 2.2], wetc); }
      }
      if (v === 2) {
        if (at(r, c - 1) === 0) { const fw = 1.3, fy = SAND + .02; chunkAt(xa, za).quad([xa, fy, za], [xa, fy, zb], [xa + fw, fy, zb], [xa + fw, fy, za], hex("#f4f6f0")); }
        if (at(r, e + 1) === 0) { const fw = 1.3, fy = SAND + .02; chunkAt(xb, za).quad([xb - fw, fy, za], [xb - fw, fy, zb], [xb, fy, zb], [xb, fy, za], hex("#f4f6f0")); }
      }
      c = e + 1;
    }
  }
  // vertical skirts along the coast (drawn once per boundary edge)
  const col = hex("#b9a574"), dark = hex("#8e7f5a");
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const v = at(r, c); if (v === 0) continue;
    const y = v === 1 ? GROUND : v === 2 ? SAND : .26, xa = x0 + c * cw, xb = xa + cw, za = z0 + r * ch, zb = za + ch;
    const wallCol = v === 3 ? hex("#6d6b66") : col;
    if (at(r - 1, c) === 0) chunkAt(xa, za).quad([xa, y, za], [xb, y, za], [xb, -1, za], [xa, -1, za], shade(wallCol, .8));
    if (at(r + 1, c) === 0) chunkAt(xa, zb).quad([xb, y, zb], [xa, y, zb], [xa, -1, zb], [xb, -1, zb], wallCol);
    if (at(r, c - 1) === 0) chunkAt(xa, za).quad([xa, y, zb], [xa, y, za], [xa, -1, za], [xa, -1, zb], dark);
    if (at(r, c + 1) === 0) chunkAt(xb, za).quad([xb, y, za], [xb, y, zb], [xb, -1, zb], [xb, -1, za], shade(dark, 1.1));
  }
}

// ---------------------------------------------------------------------------------------------------
// roads
// ---------------------------------------------------------------------------------------------------
type RoadGeo = { r: McRoad; pts: Vec[]; len: number; cum: number[] };
function prep(): RoadGeo[] {
  const out: RoadGeo[] = [];
  ROADSEGS = []; SEGGRID = null;
  MC_ROADS.forEach((r, i) => {
    let pts: Vec[] = r.pts.map(p => [p[0], p[1]] as Vec);
    if (pts.length >= 4 && r.kind !== "bridge" && r.kind !== "pier") pts = catmull(pts, 3);
    const cum = [0]; for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1]! + Math.hypot(pts[k]![0] - pts[k - 1]![0], pts[k]![1] - pts[k - 1]![1]));
    out.push({ r, pts, len: cum[cum.length - 1]!, cum });
    for (let k = 1; k < pts.length; k++) ROADSEGS.push({ id: i, ax: pts[k - 1]![0], az: pts[k - 1]![1], bx: pts[k]![0], bz: pts[k]![1], hw: r.w / 2 });
  });
  return out;
}
function sample(pts: Vec[], cum: number[], s: number) {
  const L = cum[cum.length - 1]!, c = Math.max(0, Math.min(L, s)); let k = 1;
  while (k < cum.length - 1 && cum[k]! < c) k++;
  const a = pts[k - 1]!, b = pts[k]!, seg = cum[k]! - cum[k - 1]! || 1, u = (c - cum[k - 1]!) / seg;
  return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, tx: (b[0] - a[0]) / seg, tz: (b[1] - a[1]) / seg };
}
function sliceP(pts: Vec[], cum: number[], s0: number, s1: number): Vec[] {
  const out: Vec[] = [];
  const p0 = sample(pts, cum, s0); out.push([p0.x, p0.z]);
  for (let i = 0; i < pts.length; i++) if (cum[i]! > s0 + .01 && cum[i]! < s1 - .01) out.push(pts[i]!);
  const p1 = sample(pts, cum, s1); out.push([p1.x, p1.z]);
  return out;
}
const flat = (n: number, y: number) => Array.from({ length: n }, () => y);

/** True when (x,z) is clear of every leg of a junction (and of any other road). */
function clearOfRoadsAround(x: number, z: number, legs: { dx: number; dz: number; w: number }[], n: Vec, extra: number) {
  for (const l of legs) { const ax = (x - n[0]) * l.dx + (z - n[1]) * l.dz, pr = Math.abs((x - n[0]) * -l.dz + (z - n[1]) * l.dx); if (ax > -1 && pr < l.w / 2 + extra) return false; }
  return clearOfRoads(x, z, extra);
}
/** The Eastfield copy stands on mainland ground that is a few cm higher than the city's, so its roads are lifted to match. */
const efLift = (r: McRoad) => { GSHIFT.y = r.id.startsWith("ef-") ? .05 : 0; };
function roads() {
  const rg = prep();
  const degree = new Map<string, number>(), nodeW = new Map<string, number>();
  const key = (p: Vec) => Math.round(p[0] / 3) + "," + Math.round(p[1] / 3);
  for (const g of rg) for (const p of [g.pts[0]!, g.pts[g.pts.length - 1]!]) {
    degree.set(key(p), (degree.get(key(p)) ?? 0) + 1); nodeW.set(key(p), Math.max(nodeW.get(key(p)) ?? 0, g.r.w));
  }
  const legsAt = new Map<string, { dx: number; dz: number; w: number }[]>();
  for (const g of rg) for (const end of [0, 1]) {
    const n = g.pts.length, a = end ? g.pts[n - 1]! : g.pts[0]!, b = end ? g.pts[n - 2]! : g.pts[1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    (legsAt.get(key(a)) ?? legsAt.set(key(a), []).get(key(a))!).push({ dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l, w: g.r.w });
  }
  const trimOf = (p: Vec) => (degree.get(key(p)) ?? 0) >= 3 ? (nodeW.get(key(p)) ?? 6) / 2 + 3 : 0;
  rg.forEach((g, gi) => {
    const { r, pts, len, cum } = g; efLift(r);
    if (r.id.startsWith("vil-road") || r.id.startsWith("oasis-road")) return;   // Oasis City Village roads are dusty red-earth tracks drawn by villageGeo
    const half = r.w / 2, elev = r.kind === "bridge" ? .5 : r.kind === "pier" ? .3 : ROAD;
    const y = flat(pts.length, elev);
    const L = offsetPts(pts, -half), R = offsetPts(pts, half);
    strip(L, R, y, y, hex(r.kind === "pier" ? "#4b4f52" : C.road.map(v => v * 255).reduce((a, v) => a + Math.round(v).toString(16).padStart(2, "0"), "#")));
    if (r.kind === "bridge" || r.kind === "pier") {
      const lo = flat(pts.length, r.kind === "bridge" ? -.4 : -.5);
      wall(L, lo, y, C.concrete, -1); wall(R, lo, y, C.concrete, 1);
      strip(L, R, lo, lo, C.dark);
      for (const [P, sgn] of [[L, -1], [R, 1]] as const) {
        const hi = flat(pts.length, elev + .95), P2 = offsetPts(pts, sgn * (half - .3));
        wall(P, y, hi, shade(C.concrete, 1.05), sgn as 1 | -1); wall(P2, y, hi, shade(C.concrete, .9), -sgn as 1 | -1);
        strip(P, P2, hi, hi, shade(C.concrete, 1.12));
      }
      for (let s = 5; s < len - 3; s += 10) {
        const a = sample(pts, cum, s);
        cyl(a.x - a.tz * (half - 1.5), -1, a.z + a.tx * (half - 1.5), .55, .55, elev + .6, 8, C.concrete, false);
        cyl(a.x + a.tz * (half - 1.5), -1, a.z - a.tx * (half - 1.5), .55, .55, elev + .6, 8, C.concrete, false);
      }
    }
    if (r.id === "oasis-bridge") oasisBridgeDecor(pts, cum, half, elev);
    const t0 = trimOf(pts[0]!), t1 = trimOf(pts[pts.length - 1]!);
    const s0 = Math.min(len / 2, t0), s1 = Math.max(len / 2, len - t1);
    // sidewalks and kerbs, only where no other road runs alongside
    if (r.kind !== "bridge" && r.kind !== "pier" && s1 - s0 > 4) {
      const SW = r.kind === "highway" ? 2.6 : 2.2, step = 4;
      for (const sgn of [-1, 1]) {
        for (let s = s0; s < s1 - .5; s += step) {
          const e = Math.min(s1, s + step), a = sample(pts, cum, s), b = sample(pts, cum, e);
          const nx = -a.tz * sgn, nz = a.tx * sgn;
          const mx = (a.x + b.x) / 2 + nx * (half + SW / 2), mz = (a.z + b.z) / 2 + nz * (half + SW / 2);
          if (!clearOfRoads(mx, mz, SW / 2 + .4, gi) || !clearOfRoads(a.x + nx * (half + SW), a.z + nz * (half + SW), .2, gi)) continue;
          const seg = sliceP(pts, cum, s, e);
          const inner = offsetPts(seg, sgn * half), outer = offsetPts(seg, sgn * (half + SW));
          const yy = flat(seg.length, PAVE);
          strip(sgn < 0 ? outer : inner, sgn < 0 ? inner : outer, yy, yy, C.pave);
          wall(inner, flat(seg.length, ROAD), yy, C.kerb, -sgn as 1 | -1);
        }
      }
    }
    // weathered asphalt: patches of slightly different tone along every road, so it never reads as one flat colour
    if (r.kind !== "pier" && r.kind !== "bridge" && s1 - s0 > 8) {
      const tone = C.road;
      for (let sp = s0 + 2, k = 0; sp < s1 - 4; sp += 13 + Math.floor(rnd("tp" + gi + sp) * 14), k++) {
        const e2 = Math.min(s1 - 1, sp + 6 + rnd("tl" + gi + sp) * 8), d = sliceP(pts, cum, sp, e2); if (d.length < 2) continue;
        const yt = flat(d.length, elev + .003), o0 = (rnd("to" + gi + sp) - .5) * half * .5, wd = half * (.6 + rnd("tw" + gi + sp) * .5);
        strip(offsetPts(d, o0 - wd / 2), offsetPts(d, o0 + wd / 2), yt, yt, shade(tone, rnd("tc" + gi + sp) < .5 ? .93 + rnd("tq" + gi + sp) * .05 : 1.03 + rnd("tq" + gi + sp) * .06));
      }
    }
    // everyday wear on all other main roads: darker wheel tracks, gutter lines, repair patches, manholes
    if ((r.kind === "street" || r.kind === "arterial" || r.kind === "highway") && s1 - s0 > 14) {
      const m0 = sample(pts, cum, len / 2), special = (m0.x < -300 && m0.x > -490 && m0.z > -70 && m0.z < 80) || (m0.x > -140 && m0.x < -50 && m0.z > 155 && m0.z < 215);
      if (!special) {
        const seg3 = sliceP(pts, cum, s0 + 1, s1 - 1), yw = flat(seg3.length, elev + .005), worn = shade(C.road, .9);
        const lanes = r.kind === "highway" ? [-half * .75, -half * .25, half * .25, half * .75] : [-half / 2, half / 2];
        for (const lane of lanes) strip(offsetPts(seg3, lane - 1.1), offsetPts(seg3, lane + 1.1), yw, yw, worn);
        for (let sd = s0 + 12; sd < s1 - 8; sd += 26 + Math.floor(rnd("wp" + gi + sd) * 26)) {
          const a = sample(pts, cum, sd), off = (rnd("wo" + gi + sd) - .5) * (half * 1.3), w2 = .6 + rnd("ww" + gi + sd) * 1.2, yaw = Math.atan2(a.tx, a.tz);
          slab(a.x - a.tz * off, a.z + a.tx * off, w2, w2 * (.7 + rnd("wl" + gi + sd) * 1.1), yaw, elev + .009, rnd("wc" + gi + sd) < .5 ? "#2f3134" : "#4a4c4f");
        }
        for (let sd = s0 + 20; sd < s1 - 10; sd += 44) { const a = sample(pts, cum, sd), o = (rnd("wm" + gi + sd) - .5) * half; disc(a.x - a.tz * o, elev + .013, a.z + a.tx * o, .42, 10, hex("#3b3d40")); disc(a.x - a.tz * o, elev + .015, a.z + a.tx * o, .3, 8, hex("#4a4d50")); }
      }
    }
    // lane markings
    if (r.kind !== "pier" && s1 - s0 > 2) {
      const my = elev + .012;
      const seg = sliceP(pts, cum, s0 + .5, s1 - .5), ya = flat(seg.length, my);
      if (r.kind === "highway") {
        for (const o of [-.2, .2]) { const A = offsetPts(seg, o - .06), B = offsetPts(seg, o + .06); strip(A, B, ya, ya, C.yellow); }
        for (const o of [-half / 2, half / 2]) for (let s = s0 + 1; s < s1 - 3; s += 6) {
          const d = sliceP(pts, cum, s, Math.min(s + 2.6, s1)); if (d.length < 2) continue;
          const yv = flat(d.length, my); strip(offsetPts(d, o - .06), offsetPts(d, o + .06), yv, yv, C.white);
        }
      } else if (r.kind === "arterial" || r.kind === "bridge") {
        for (let s = s0 + 1; s < s1 - 3; s += 5) {
          const d = sliceP(pts, cum, s, Math.min(s + 2.4, s1)); if (d.length < 2) continue;
          const yv = flat(d.length, my); strip(offsetPts(d, -.08), offsetPts(d, .08), yv, yv, C.white);
        }
      } else {
        for (let s = s0 + 1; s < s1 - 3; s += 4) {
          const d = sliceP(pts, cum, s, Math.min(s + 1.8, s1)); if (d.length < 2) continue;
          const yv = flat(d.length, my); strip(offsetPts(d, -.06), offsetPts(d, .06), yv, yv, shade(C.white, .92));
        }
      }
      for (const o of [-(half - .5), half - .5]) strip(offsetPts(seg, o - .06), offsetPts(seg, o + .06), ya, ya, C.white);
      // directional arrows on main roads
      if ((r.kind === "highway" || r.kind === "arterial") && len > 60) {
        for (let s = len * .5; s < len - 20; s += 140) for (const dir of [1, -1]) {
          const a = sample(pts, cum, s), lane = dir * half / 2 * (r.kind === "highway" ? 1 : .55);
          const ox = a.x - a.tz * lane, oz = a.z + a.tx * lane, yaw = Math.atan2(a.tx * dir, a.tz * dir);
          const sn = Math.sin(yaw), cs = Math.cos(yaw), g2 = chunkAt(ox, oz);
          const P = (lx: number, lz: number): number[] => [ox + lx * cs + lz * sn, my + .002, oz - lx * sn + lz * cs];
          g2.quad(P(-.2, -1.6), P(-.2, .4), P(.2, .4), P(.2, -1.6), C.white);
          g2.tri(P(-.7, .4), P(0, 1.6), P(.7, .4), C.white);
          g2.tri(P(-.7, .4), P(-.2, .4), P(0, 1.6), C.white);
        }
      }
    }
    // Estate + Residential Area streets: worn asphalt, gutters, speed bumps, manholes, utility poles, street-name plates
    if (r.kind === "street" && s1 - s0 > 14) {
      const m = sample(pts, cum, len / 2), inEstate = m.x < -300 && m.x > -490 && m.z > -70 && m.z < 80, inRes = m.x > -140 && m.x < -50 && m.z > 155 && m.z < 215;
      if (inEstate || inRes) {
        const seg2 = sliceP(pts, cum, s0 + 1, s1 - 1), yw = flat(seg2.length, elev + .004), worn = shade(C.road, .8), dark = hex("#2c2e31");
        for (const lane of [-half / 2, half / 2]) for (const o of [-.8, .8]) strip(offsetPts(seg2, lane + o - .32), offsetPts(seg2, lane + o + .32), yw, yw, worn);   // tyre tracks
        for (const sgn of [-1, 1]) strip(offsetPts(seg2, sgn * (half - .32) - .17), offsetPts(seg2, sgn * (half - .32) + .17), yw, yw, dark);                    // gutter drain line
        for (let sd = s0 + 9; sd < s1 - 6; sd += 11 + Math.floor(rnd("pt" + gi + sd) * 8)) {                                                                    // patched potholes / repairs
          const a = sample(pts, cum, sd), off = (rnd("po" + gi + sd) - .5) * (half * 1.2), w2 = .7 + rnd("pw" + gi + sd) * 1.1, yaw = Math.atan2(a.tx, a.tz);
          slab(a.x - a.tz * off, a.z + a.tx * off, w2, w2 * (.8 + rnd("pl" + gi + sd) * .8), yaw, elev + .008, rnd("pc" + gi + sd) < .5 ? "#2f3134" : "#4a4c4f");
        }
        const stripes = ["#f2c230", "#1b1b1b"];
        for (let sd = s0 + 24; sd < s1 - 16; sd += 52) {                                                                                                          // speed bumps
          const a = sample(pts, cum, sd), yaw = Math.atan2(a.tx, a.tz), n = 8, bw = (half * 2 - .8) / n;
          if (!clearOfRoads(a.x, a.z, -half + .5, gi)) continue;
          for (let i = 0; i < n; i++) { const o = -half + .4 + bw * (i + .5); box(a.x - a.tz * o, elev, a.z + a.tx * o, bw, .09, 1.3, yaw, hex(stripes[i % 2]!)); }
        }
        for (let sd = s0 + 14; sd < s1 - 8; sd += 38) { const a = sample(pts, cum, sd), o = (rnd("mh" + gi + sd) - .5) * 2.2; disc(a.x - a.tz * o, elev + .012, a.z + a.tx * o, .42, 10, hex("#3b3d40")); disc(a.x - a.tz * o, elev + .014, a.z + a.tx * o, .3, 8, hex("#26282a")); }
        for (let sd = s0 + 16, k = 0; sd < s1 - 10; sd += 30, k++) {                                                                                              // wooden/concrete utility poles with a cross-arm
          const a = sample(pts, cum, sd), side = k % 2 ? 1 : -1, off = half + 3.2, x = a.x - a.tz * side * off, z = a.z + a.tx * side * off;
          if (!onLand(x, z) || !clearOfRoads(x, z, 1, gi) || !freeOfBuildings(x, z, 1.2)) continue;
          cyl(x, 0, z, .12, .09, 7.4, 6, hex("#6b5a46"), false); box(x, 6.7, z, 1.9, .1, .1, Math.atan2(a.tx, a.tz), hex("#4d4034")); box(x, 6.2, z, 1.4, .08, .08, Math.atan2(a.tx, a.tz), hex("#4d4034"));
        }
        for (const end of [0, 1]) {                                                                                                                               // street-name plate at each end
          const a = sample(pts, cum, end ? len - 8 : 8), side = end ? 1 : -1, x = a.x - a.tz * side * (half + 1.6), z = a.z + a.tx * side * (half + 1.6);
          if (!onLand(x, z) || !freeOfBuildings(x, z, .6)) continue;
          cyl(x, 0, z, .04, .04, 2.4, 6, hex("#9aa0a6"), false); box(x, 2.15, z, 1.0, .32, .05, Math.atan2(a.tx, a.tz), hex("#1d5fb4"), hex("#ffffff"));
        }
      }
    }
  });
  // junction pads + crosswalks + signals
  const done = new Set<string>();
  for (const g of rg) for (const [p, end] of [[g.pts[0], 0], [g.pts[g.pts.length - 1], 1]] as [Vec, number][]) {
    const k = key(p);
    if (done.has(k)) continue; done.add(k);
    const deg = degree.get(k) ?? 0, w = nodeW.get(k) ?? 6;
    efLift(g.r);
    if (g.r.kind === "bridge" || g.r.kind === "pier" || g.r.id.startsWith("vil-road")) continue;
    if (deg >= 3) disc(p[0], ROAD + .003, p[1], w / 2 + .15, 16, C.road);
    else if (deg === 2) disc(p[0], ROAD + .002, p[1], w / 2, 10, C.road);
    void end;
  }
  const onLoopCorner = (x: number, z: number) => [[169.7, -313.3], [169.7, -204.2], [280.3, -204.2], [280.3, -313.3]].some(c => Math.hypot(c[0]! - x, c[1]! - z) < 2);
  // zebra crossings on legs of larger junctions
  const legSeen = new Set<string>();
  for (const g of rg) {
    efLift(g.r);
    if (g.r.kind === "bridge" || g.r.kind === "pier" || g.r.id.startsWith("vil-road") || g.len < 26) continue;
    for (const end of [0, 1]) {
      const p = end ? g.pts[g.pts.length - 1]! : g.pts[0]!, k = key(p);
      if ((degree.get(k) ?? 0) < 3 || g.r.w < 6.4 || onLoopCorner(p[0], p[1])) continue;
      const lk = k + "|" + Math.round(g.pts[end ? g.pts.length - 2 : 1]![0]) + "," + Math.round(g.pts[end ? g.pts.length - 2 : 1]![1]);
      if (legSeen.has(lk)) continue; legSeen.add(lk);
      const s = end ? g.len - trimOf(p) - 1.4 : trimOf(p) + 1.4, a = sample(g.pts, g.cum, s);
      const yaw = Math.atan2(a.tx, a.tz), sn = Math.sin(yaw), cs = Math.cos(yaw), g2 = chunkAt(a.x, a.z);
      const n = Math.floor(g.r.w / .95);
      for (let i = 0; i < n; i++) {
        const lx = (i - (n - 1) / 2) * .95;
        const Q = (ax: number, az: number): number[] => [a.x + ax * cs + az * sn, ROAD + .015, a.z - ax * sn + az * cs];
        g2.quad(Q(lx - .28, -.7), Q(lx - .28, .7), Q(lx + .28, .7), Q(lx + .28, -.7), C.white);
      }
    }
  }
  // stop lines on every approach to a larger junction, and rounded kerb returns (corner pavements) around the pad
  { const seen = new Set<string>();
    for (const g of rg) {
      efLift(g.r);
      if (g.r.kind === "bridge" || g.r.kind === "pier" || g.r.id.startsWith("vil-road") || g.len < 26 || g.r.w < 6.4) continue;
      for (const end of [0, 1]) {
        const p = end ? g.pts[g.pts.length - 1]! : g.pts[0]!, k = key(p);
        if ((degree.get(k) ?? 0) < 3 || onLoopCorner(p[0], p[1])) continue;
        const half2 = g.r.w / 2, s = end ? g.len - trimOf(p) - 2.9 : trimOf(p) + 2.9, a = sample(g.pts, g.cum, s);
        const sgn = end ? 1 : -1;                                   // direction of the traffic that arrives at the junction
        const dx = a.tx * sgn, dz = a.tz * sgn, rx = -dz, rz = dx;  // right-hand lane of that traffic
        const cx = a.x + rx * half2 / 2, cz = a.z + rz * half2 / 2, wl = half2 / 2 - .35, g3 = chunkAt(cx, cz), yy = ROAD + .016;
        const Q = (ax: number, az: number): number[] => [cx + rx * ax + dx * az, yy, cz + rz * ax + dz * az];
        if (!seen.has(k + "|" + Math.round(a.x) + "," + Math.round(a.z))) { seen.add(k + "|" + Math.round(a.x) + "," + Math.round(a.z)); g3.quad(Q(-wl, -.17), Q(-wl, .17), Q(wl, .17), Q(wl, -.17), C.white); }
      }
    }
    const SWc = 2.2, donek = new Set<string>();
    for (const [k, legs] of legsAt) {
      if (legs.length < 3 || donek.has(k)) continue; donek.add(k);
      const first = rg.find(g => [g.pts[0]!, g.pts[g.pts.length - 1]!].some(p => key(p) === k));
      if (first) efLift(first.r);
      if (!first || first.r.kind === "bridge" || first.r.kind === "pier" || first.r.id.startsWith("vil-road")) continue;
      const P0 = [first.pts[0]!, first.pts[first.pts.length - 1]!].find(p => key(p) === k)!;
      if (onLoopCorner(P0[0], P0[1])) continue;
      const wmax = Math.max(...legs.map(l => l.w));
      const R0 = wmax / 2 + .15, R1 = R0 + SWc, N = 32;
      for (let i = 0; i < N; i++) {
        const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2, pts4 = [[R0, a0], [R1, a0], [R1, a1], [R0, a1]].map(([R, an]) => [P0[0] + Math.cos(an!) * R!, P0[1] + Math.sin(an!) * R!] as Vec);
        if (!pts4.every(q => onLand(q[0], q[1]) && clearOfRoadsAround(q[0], q[1], legs, P0, .35))) continue;
        const g4 = chunkAt(P0[0] + Math.cos((a0 + a1) / 2) * R0, P0[1] + Math.sin((a0 + a1) / 2) * R0);
        g4.quad([pts4[0]![0], PAVE, pts4[0]![1]], [pts4[3]![0], PAVE, pts4[3]![1]], [pts4[2]![0], PAVE, pts4[2]![1]], [pts4[1]![0], PAVE, pts4[1]![1]], C.pave);
        // kerb face towards the road
        g4.quad([pts4[0]![0], ROAD, pts4[0]![1]], [pts4[3]![0], ROAD, pts4[3]![1]], [pts4[3]![0], PAVE, pts4[3]![1]], [pts4[0]![0], PAVE, pts4[0]![1]], C.kerb);
      }
    }
  }
  // lamps, signals, street signs, trees
  const sc = chunkAt;
  rg.forEach((g, gi) => {
    const { r, pts, len, cum } = g; efLift(r);
    if (r.kind === "pier") return;
    // street lamps and signal heads are drawn live (WorldMap3DScene) so they can light up at night and follow the signal cycle
    if (r.kind === "street" && len > 24) for (let s = 12; s < len - 10; s += 18) {
      const a = sample(pts, cum, s), side = Math.floor(s / 18) % 2 ? 1 : -1, off = r.w / 2 + 3.9;
      const x = a.x + -a.tz * side * off, z = a.z + a.tx * side * off;
      if (!onLand(x, z) || !clearOfRoads(x, z, 1.2, gi) || !freeOfBuildings(x, z, 2) || rnd("st" + gi + s) < .35) continue;
      if (rnd("pm" + gi + s) < .3) palm(x, z, .9 + rnd("ps" + s) * .3, "mp" + gi + s); else tree(x, z, .85 + rnd("ts" + s) * .35, "mt" + gi + s);
    }
  });
  void sc; GSHIFT.y = 0;
}

// ---------------------------------------------------------------------------------------------------
// frame for landmark models: local +z points at the door
// ---------------------------------------------------------------------------------------------------
type Fr = ReturnType<typeof frameOf>;
function frameOf(l: MichaelLandmark) {
  const s = Math.sin(l.yaw), c = Math.cos(l.yaw);
  const at = (lx: number, lz: number): Vec => [l.cx + lx * c + lz * s, l.cz - lx * s + lz * c];
  const zc = (l.bx - l.cx) * s + (l.bz - l.cz) * c;
  const ew = l.side === "E" || l.side === "W";
  const bw = ew ? l.bd : l.bw, bd = ew ? l.bw : l.bd;
  return {
    l, at, zc, bw, bd, sw: l.slotW, sd: l.slotD, yaw: l.yaw,
    box(lx: number, lz: number, w: number, h: number, d: number, col: string, y0 = 0, top?: string) { const p = at(lx, lz); box(p[0], y0, p[1], w, h, d, l.yaw, hex(col), top ? hex(top) : undefined); },
    gable(lx: number, lz: number, w: number, d: number, rise: number, col: string, y0: number, over = .3) { const p = at(lx, lz); gable(p[0], y0, p[1], w, d, rise, l.yaw, hex(col), over); },
    cyl(lx: number, lz: number, r0: number, r1: number, h: number, col: string, y0 = 0, seg = 12, cap = true) { const p = at(lx, lz); cyl(p[0], y0, p[1], r0, r1, h, seg, hex(col), cap); },
    slab(lx: number, lz: number, w: number, d: number, col: string, y = PAVE) { const p = at(lx, lz); slab(p[0], p[1], w, d, l.yaw, y, col); },
    win(lx: number, lz: number, w: number, d: number, floors: number, y0 = 0, door = true, shop = false) { const p = at(lx, lz); windows(p[0], p[1], y0, w, d, floors, l.yaw, l.slug + lx + lz, door, shop); },
    tree(lx: number, lz: number, s = 1) { const p = at(lx, lz); if (michaelTerrain(p[0], p[1]) === 1) tree(p[0], p[1], s, l.slug + "t" + lx + lz); },
    palm(lx: number, lz: number, s = 1) { const p = at(lx, lz); if (michaelTerrain(p[0], p[1]) === 1) palm(p[0], p[1], s, l.slug + "p" + lx + lz); },
    car(lx: number, lz: number, turn: number, body: string, stripe?: string) { const p = at(lx, lz); parkedCar(p[0], p[1], l.yaw + turn, body, stripe); },
    flag(lx: number, lz: number, h = 9) { const p = at(lx, lz); flag(p[0], p[1], h); },
  };
}
const FLOOR = 2.4;
/** Main building body with windows, parapet, entrance canopy and a coloured sign board. */
function shell(f: Fr, o: { w?: number; d?: number; h: number; wall: string; roof?: string; trim?: string; sign?: string; shop?: boolean; lz?: number; glass?: boolean; gableRoof?: string; canopy?: string; doorCol?: string }) {
  const w = o.w ?? f.bw, d = o.d ?? f.bd, lz = o.lz ?? f.zc, floors = Math.max(1, Math.round(o.h / FLOOR));
  f.box(0, lz, w, o.h, d, o.wall, 0, o.roof ?? shadeHex(o.wall, .8));
  if (o.glass) { f.box(0, lz + d / 2 + .06, w * .86, Math.min(o.h * .62, 3.6), .12, "#7fb4c4", .35); } else f.win(0, lz, w, d, floors, 0, true, !!o.shop);
  if (o.gableRoof) f.gable(0, lz, w, d, 1.8, o.gableRoof, o.h, .4); else f.box(0, lz, w + .5, .45, d + .5, o.trim ?? shadeHex(o.wall, .7), o.h, o.trim ?? shadeHex(o.wall, .7));
  // entrance steps + canopy
  f.box(0, lz + d / 2 + .7, Math.min(5, w * .4), .22, 1.4, "#b8b6ac", 0);
  f.box(0, lz + d / 2 + 1.1, Math.min(5.6, w * .46), .22, 2.3, o.canopy ?? "#5a5e63", Math.min(3.2, o.h * .5));
  for (const sx of [-1, 1]) f.box(sx * Math.min(2.6, w * .22), lz + d / 2 + 2, .22, Math.min(3.2, o.h * .5), .22, "#d7d4c8", 0);
  if (o.sign) f.box(0, lz + d / 2 + .12, Math.min(w * .7, 10), 1.0, .22, o.sign, Math.min(o.h - 1.5, Math.min(3.2, o.h * .5) + .5));
}
function shadeHex(h: string, k: number) {
  const n = parseInt(h.slice(1), 16), r = Math.min(255, Math.round(((n >> 16) & 255) * k)), g = Math.min(255, Math.round(((n >> 8) & 255) * k)), b = Math.min(255, Math.round((n & 255) * k));
  return "#" + [r, g, b].map(v => v.toString(16).padStart(2, "0")).join("");
}
function lot(f: Fr, col = "#8d8f8c", marks = true) {
  f.slab(0, 0, f.sw - .4, f.sd - .4, "#79a55a", GROUND + .01);
  const front = f.sd / 2 - (f.sd / 2 - f.zc - f.bd / 2) / 2 - 0, depth = f.sd / 2 - (f.zc + f.bd / 2) - .4;
  if (depth > 2.5) {
    f.slab(0, f.zc + f.bd / 2 + depth / 2, f.sw - 1, depth, col, PAVE);
    if (marks) for (let x = -f.sw / 2 + 3; x < f.sw / 2 - 2; x += 3) f.slab(x, f.sd / 2 - 2.2, .12, 3.4, "#e8e6dc", PAVE + .004);
  }
  void front;
}
function lowWall(f: Fr, gap = 5, col = "#cfc7b6") {
  const z = f.sd / 2 - .35, half = f.sw / 2 - .2, seg = (half * 2 - gap) / 2;
  f.box(-(gap / 2 + seg / 2), z, seg, .9, .3, col); f.box(gap / 2 + seg / 2, z, seg, .9, .3, col);
  f.box(-gap / 2, z, .5, 1.5, .5, "#a89e86"); f.box(gap / 2, z, .5, 1.5, .5, "#a89e86");
}
function trees(f: Fr, n = 6) {
  n = Math.ceil(n / 2);
  for (let i = 0; i < n; i++) { const lx = (rnd(f.l.slug + "x" + i) - .5) * (f.sw - 3), lz = -f.sd / 2 + 1.5 + rnd(f.l.slug + "z" + i) * Math.max(2, f.zc + f.bd / 2 + f.sd / 2 - f.bd - 1); if (Math.abs(lx) < f.bw / 2 + .8 && Math.abs(lz - f.zc) < f.bd / 2 + .8) continue; f.tree(lx, lz, .8 + rnd(f.l.slug + "s" + i) * .4); }
}

// ---------------------------------------------------------------------------------------------------
// landmark models
// ---------------------------------------------------------------------------------------------------
function neon(f: Fr, w: number, lz: number, h: number, cols: string[]) { cols.forEach((c, i) => f.box(-w / 2 + (i + .5) * w / cols.length, lz, w / cols.length * .55, h, .22, c, .5)); }
function stalls(f: Fr, n: number, cols: string[], x0: number, z0: number, dx: number, dz: number, per: number, w = 2.6, d = 2.2) {
  for (let i = 0; i < n; i++) {
    const lx = x0 + (i % per) * dx, lz = z0 + Math.floor(i / per) * dz, c = cols[i % cols.length]!;
    f.box(lx, lz, w, .95, d, "#a98458", 0, "#c7a26f");
    for (const sx of [-1, 1]) f.cyl(lx + sx * w / 2, lz - d / 2, .07, .07, 2.3, "#6b5236", 0, 5, false);
    f.box(lx, lz - d * .15, w + .5, .14, d + .9, c, 2.2); f.box(lx, lz + d * .1, w * .8, .35, d * .35, ["#d94b3d", "#e5b343", "#4d9a58"][i % 3]!, .95);
  }
}
const COL = { w: "#e4dccb", cream: "#efe6cf", brick: "#b5694c", glass: "#7fb4c4", gov: "#d9d3c2", blue: "#2f5d86", teal: "#2f8a84", dark: "#2c313a", purple: "#4a2a6a", gold: "#d1a845", red: "#c0453a" };

function building(l: MichaelLandmark) {
  const f = frameOf(l);
  switch (l.model) {
    case "club": {
      // OASIS NIGHT CLUB ESTATE: one land (club plot + the closed streets + the former university lot). Glass tower on a wide lit podium in the middle, marble forecourt with fountains,
      // a drop-off lane across the front, a boulevard to the street, two marked car parks, ponds, pavilions and lawns. No fence, no gate.
      const bw = f.bw, bd = f.bd, zc = f.zc, front = zc + bd / 2, HW = OT.half + .4;
      const Z = (z: number) => front + z;
      const PW = OT.podium * 2, LZ = (OT.laneZ[0] + OT.laneZ[1]) / 2;
      f.slab(0, front - 7, HW * 2, 56, "#79a55a", GROUND + .012);                       // one continuous lawn over the old plots and the closed streets
      // marble forecourt, drop-off lane (with side driveways to the streets), boulevard, car parks
      f.slab(0, Z((OT.plazaZ[0] + OT.plazaZ[1]) / 2), 33, OT.plazaZ[1] - OT.plazaZ[0], "#d9d1e2", PAVE + .003);
      f.slab(0, Z(LZ), HW * 2, OT.laneZ[1] - OT.laneZ[0], "#2c2f36", PAVE + .004);
      for (const sx of [-1, 1]) f.slab(sx * (HW + 3.6), Z(LZ), 7.2, OT.laneZ[1] - OT.laneZ[0], "#2c2f36", PAVE + .004);
      f.slab(0, Z(OT.laneZ[1] + 4.2), 10, 8.4, "#2c2f36", PAVE + .004);
      for (const x of [-5.2, 5.2]) f.slab(x, Z(OT.laneZ[1] + 4.2), .22, 8.4, "#d9b04c", PAVE + .01);
      for (const sx of [-1, 1]) {
        const cx = sx * (OT.lotX[0] + OT.lotX[1]) / 2, w = OT.lotX[1] - OT.lotX[0];
        f.slab(cx, Z(5.4), w, 8.8, "#33363d", PAVE + .004); f.slab(cx, Z(16.6), w, 4.6, "#33363d", PAVE + .004);
        f.slab(cx, Z(OT.plazaZ[1] + .12), w, .22, "#d9b04c", PAVE + .01);
      }
      f.slab(0, Z(OT.laneZ[0] + .1), 33, .22, "#d9b04c", PAVE + .01);
      for (let x = -42; x <= 42; x += 2.8) if (Math.abs(x) > 6) f.slab(x, Z(LZ), 1.3, .14, "#e8e6dc", PAVE + .008);
      for (const x of [-9, 9]) f.slab(x, Z(LZ), 2.4, .55, "#d9b04c", PAVE + .009);
      // bays, VIP (gold) bays nearest the entrance, accessible bays, parked cars
      const cols = ["#101214", "#d3d6d8", "#4a1f6e", "#7a1f2a", "#1f3f6e", "#e8e6dc", "#2d4a3a", "#3a3a40", "#c9a03a"];
      for (const sx of [-1, 1]) for (const [ri, row] of OT_ROWS.entries()) {
        for (let k = 0; k <= OT_BAYS.length; k++) {
          const lx = OT.lotX[0] + k * OT.bayW, vip = ri < 2 && k <= 4;
          f.slab(sx * lx, Z(row.z), .1, OT.bayD, vip ? "#d9b04c" : "#e8e6dc", PAVE + .008);
          if (k < OT_BAYS.length && rnd(f.l.slug + sx + "b" + ri + k) < .46) f.car(sx * OT_BAYS[k]!, Z(row.z) + row.face * .25, row.face > 0 ? 0 : Math.PI, cols[Math.floor(rnd(f.l.slug + sx + "c" + ri + k) * cols.length)]!);
        }
        if (ri === 2) for (const k of [0, 1]) f.slab(sx * OT_BAYS[k]!, Z(row.z), OT.bayW - .2, OT.bayD - .2, "#3a6fd0", PAVE + .006);
      }
      // outer edges of the car parks: planters with palms
      for (const sx of [-1, 1]) for (const z of [1.6, 6, 10.4, 16.6]) { f.box(sx * (OT.lotX[1] + .9), Z(z), 1.2, .35, 2.6, "#2f6b3a", 0); f.palm(sx * (OT.lotX[1] + .9), Z(z), 1.0); }
      // hedges and palms along the boulevard and the south edge
      for (const sx of [-1, 1]) {
        f.box(sx * 25, Z(OT.endZ - .6), 36, 1.0, .8, "#2f6b3a", 0);
        f.box(sx * 9.8, Z(18), 8.6, .5, 4.4, "#2f6b3a", 0); f.box(sx * 9.8, Z(18), 7.8, .12, 3.6, "#e04bd0", .5);
        f.palm(sx * 7.4, Z(15.6), 1.15); f.palm(sx * 12.6, Z(15.6), 1.15); f.palm(sx * 7.4, Z(19.6), 1.1);
      }
      // marble inlay under the canopy
      f.cyl(0, Z(5.3), 4.5, 4.5, .03, "#d9b04c", PAVE + .008, 40); f.cyl(0, Z(5.3), 4.2, 4.2, .03, "#2a2140", PAVE + .012, 40);
      f.cyl(0, Z(5.3), 2.6, 2.6, .03, "#8a4bff", PAVE + .016, 32); f.cyl(0, Z(5.3), 2.3, 2.3, .03, "#e9e2f2", PAVE + .02, 32);
      // PODIUM: wide three-storey base with lit windows, gold cornice and a roof terrace
      const pw = PW, pd = bd + 2;
      f.box(0, zc, pw, 9, pd, "#2b2f52", 0, "#3a3f66");
      f.win(0, zc, pw, pd, 3, 0, false);
      f.box(0, zc, pw + .5, .55, pd + .5, "#d9b04c", 9);
      f.box(0, zc + pd / 2 - .1, pw - 2, .5, .2, "#8a4bff", 8.2);
      for (let x = -13; x <= 13; x += 2.6) f.box(x, zc + pd / 2 + .02, .5, 9, .2, "#e8c868", 0);
      f.box(0, zc, pw - 2, .9, pd - 2, "#171428", 9.55); f.box(0, zc + pd / 2 - 1, pw - 2.2, 1, .12, "#9fd0ff", 9.6);
      // TOWER: wide glass core with gold ribs and glass bands, crown
      const cw = bw * .86, cd = bd * .7;
      f.box(0, zc - 3, cw, 52, cd, "#27407a", 9, "#3a5a9a");
      for (let y = 11; y < 58; y += 3.1) { f.box(0, zc - 3 + cd / 2 + .04, cw - .6, 1.5, .1, "#7fbcf0", y); f.box(0, zc - 3 - cd / 2 - .04, cw - .6, 1.5, .1, "#7fbcf0", y); for (const sx of [-1, 1]) f.box(sx * (cw / 2 + .04), zc - 3, .1, 1.5, cd - .6, "#7fbcf0", y); }
      f.box(0, zc - 3, cw + .5, 1.1, cd + .5, "#d9b04c", 61);
      for (const sx of [-1, 1]) { f.box(sx * (cw / 2 + .2), zc - 3, .5, 52, cd + .5, "#d9b04c", 9); f.box(sx * (cw / 2 - 2.2), zc - 3 + cd / 2 + .2, .55, 52, .35, "#d9b04c", 9); }
      f.box(0, zc - 3 + cd / 2 + .2, .6, 52, .35, "#d9b04c", 9);
      f.cyl(0, zc - 3, 8.2, 8.2, .6, "#d9b04c", 62.1, 32); f.cyl(0, zc - 3, 6.6, 6.6, 1.6, "#8a4bff", 62.7, 32); f.cyl(0, zc - 3, .3, 4.2, 4.2, "#e8c868", 64.3, 20); f.cyl(0, zc - 3, .08, .08, 6, "#d9b04c", 68.5, 6);
      // two curved glass drums at the front corners of the podium
      for (const [sx, h] of [[-1, 31], [1, 26]] as const) {
        const cx = sx * 11.2, cz = front - 6.2;
        f.cyl(cx, cz, 4.4, 4.4, h, "#1f3568", 9, 28);
        for (let y = 12; y < 9 + h - 1; y += 3.2) f.cyl(cx, cz, 4.52, 4.52, 1.3, "#8ec5ff", y, 28);
        for (let y = 11; y < 9 + h; y += 6.4) f.cyl(cx, cz, 4.65, 4.65, .3, "#d9b04c", y, 28);
        f.cyl(cx, cz, 4.8, 4.8, .5, "#d9b04c", 9 + h, 28); f.cyl(cx, cz, 4.3, 4.3, .25, "#8a4bff", 9.5 + h, 28);
      }
      // grand entrance: round canopy on gold columns, glass doors, stairs, ramp, red carpet
      f.cyl(0, front + 3.4, 8.2, 8.2, .5, "#1d1830", 5.4, 36); f.cyl(0, front + 3.4, 8.5, 8.5, .28, "#d9b04c", 5.4, 36); f.cyl(0, front + 3.4, 7.4, 7.4, .05, "#ffe29a", 5.34, 36);
      for (let k = 0; k < 7; k++) { const a = -1.15 + k * .383; f.cyl(Math.sin(a) * 7.2, front + 3.4 + Math.cos(a) * 6.8 - 3, .42, .42, 5.2, "#e8c868", .2, 12); }
      f.box(0, front + .05, 6, 4.4, .12, "#9fd0ff", .3);
      for (let i = 0; i < 5; i++) f.box(-1.5, front + 1.2 + i * .55, 12 - i * .5, .17 * (5 - i), .55, "#d2cdc0", 0);
      for (let i = 0; i < 3; i++) f.box(9.2, front + 1.6 + i * 1.3, 2.6, .12 + .1 * (2 - i), 1.4, "#c9c4b6", 0);
      f.box(-1.5, front + 4, 3.2, .05, 8, "#b3202e", .12);
      // plaza: fountains, flower beds, benches, photo wall, valet booth
      for (const sx of [-1, 1]) {
        f.cyl(sx * 12.6, Z(7.2), 2.5, 2.5, .7, "#cfc8da", .02, 24); f.cyl(sx * 12.6, Z(7.2), 2.2, 2.2, .6, "#3fb6ff", .1, 24); f.cyl(sx * 12.6, Z(7.2), .3, .3, 2.2, "#cfeaff", .6, 8);
        f.box(sx * 9.4, front + 2.6, 3.4, .45, 1.5, "#2f6b3a", 0); f.box(sx * 9.4, front + 2.6, 3.0, .1, 1.2, "#e04bd0", .45);
        f.box(sx * 14, Z(2.2), 2.2, .5, .7, "#2a2433", 0); f.box(sx * 14, Z(2.2) + .35, 2.2, .5, .15, "#2a2433", .5);
        f.palm(sx * 15.4, Z(9.2), 1.2);
      }
      f.box(-15.6, Z(5.4), .3, 3.2, 3.6, "#8a4bff", 0); f.box(-15.7, Z(5.4), .15, 3.4, 3.9, "#d9b04c", 0);
      f.box(OT_VALET[0], Z(OT_VALET[1]), 2.8, 2.4, 2.2, "#2a2437", 0); f.box(OT_VALET[0], Z(OT_VALET[1]), 3.4, .22, 2.8, "#d9b04c", 2.4);
      f.box(OT_VALET[0] - 1.8, Z(OT_VALET[1]) - 1.4, .9, 1.1, .3, "#d9b04c", 0);
      // drop-off cars waiting on the lane
      f.car(-9, Z(LZ), Math.PI / 2, "#101214", "#d1a845"); f.car(7, Z(LZ), Math.PI / 2, "#d3d6d8");
      // garden ponds with jets, ringed with palms and benches, gravel paths, pavilions, flower beds
      for (const [px, pz] of OT_PONDS) {
        f.cyl(px, Z(pz), 5.9, 5.9, .55, "#cfc8da", .02, 32); f.cyl(px, Z(pz), 5.3, 5.3, .5, "#3fb6ff", .1, 32);
        f.cyl(px, Z(pz), 1.1, 1.1, .9, "#cfc8da", .1, 16); f.cyl(px, Z(pz), .22, .22, 3.2, "#cfeaff", .6, 8); f.cyl(px, Z(pz), 1.8, 1.8, .06, "#8ec5ff", .62, 20);
        for (let k = 0; k < 7; k++) { const a = k * 0.8976; f.palm(px + Math.sin(a) * 8, Z(pz) + Math.cos(a) * 8, 1.1 + (k % 2) * .15); }
        f.box(px, Z(pz) + 7.6, 2.4, .5, .7, "#2a2433", 0); f.box(px, Z(pz) - 7.6, 2.4, .5, .7, "#2a2433", 0);
      }
      for (const sx of [-1, 1]) {
        f.slab(sx * 24, Z(-2), 16, 2.2, "#d8cfae", PAVE + .003); f.slab(sx * 30, Z(-8), 2.2, 13, "#d8cfae", PAVE + .003); f.slab(sx * 38.6, Z(-2), 12, 2.2, "#d8cfae", PAVE + .003);
        // pavilion
        f.box(sx * 38.6, Z(-8), 5, .3, 5, "#d9b04c", 0); for (const px of [-2, 2]) for (const pz of [-2, 2]) f.cyl(sx * 38.6 + px, Z(-8) + pz, .16, .16, 3.2, "#e8c868", .3, 8);
        f.box(sx * 38.6, Z(-8), 6, .35, 6, "#1d1830", 3.5); f.box(sx * 38.6, Z(-8), 6.2, .12, 6.2, "#8a4bff", 3.85); f.cyl(sx * 38.6, Z(-8), .1, 1.6, .9, "#d9b04c", 3.95, 4);
        for (const [fx, fz] of [[19, -9], [19, -16], [24, -20], [36, -15], [41, -18]] as const) { f.box(sx * fx, Z(fz), 3.2, .4, 1.4, "#2f6b3a", 0); f.box(sx * fx, Z(fz), 2.8, .1, 1.1, rnd(f.l.slug + "fl" + sx + fx) < .5 ? "#e04bd0" : "#ffcf3a", .4); }
        for (const z of [-30, -23]) for (let x = 20; x <= 42; x += 7) f.palm(sx * x, Z(z), 1.15 + rnd(f.l.slug + "p" + sx + x + z) * .25);
      }
      for (let x = -9; x <= 9; x += 6) f.palm(x, Z(-31.5), 1.2);
      // lamp posts (the heads glow live at night, see OasisTowerSign)
      for (const [x, z] of OT_LAMPS) { f.cyl(x, Z(z), .07, .07, 5, "#4a4a4a", 0, 5, false); f.box(x, Z(z), .7, .22, .7, "#ffe6a8", 5); f.box(x, Z(z), .3, .5, .3, "#2a2a2a", 4.5); }
      break;
    }
    case "lounge": {
      lot(f, "#b2aca0"); shell(f, { h: 5.6, wall: "#d9d0c0", glass: true, sign: "#7a4bbc", canopy: "#6d3ca3" });
      for (let i = 0; i < 3; i++) { const lx = -3 + i * 3; f.cyl(lx, f.sd / 2 - 2.2, .05, .05, 1.1, "#4a4a4a", PAVE, 5, false); f.cyl(lx, f.sd / 2 - 2.2, .55, .55, .05, "#f0ece0", PAVE + .75, 8); f.box(lx, f.sd / 2 - 2.2, 1.7, .1, 1.7, i % 2 ? "#e9d6a0" : "#b890e0", 2.3); }
      lowWall(f, 6); trees(f, 3); break;
    }
    case "carpark": {
      const w = f.sw - 2, d = f.sd - 2;
      f.slab(0, 0, f.sw - .6, f.sd - .6, "#7da45a", GROUND + .01);
      f.slab(0, 0, w, d, "#4a4d52", PAVE);
      // kerbs with a gap at the entrance
      f.box(0, -d / 2, w, .22, .35, "#b9b6ab", PAVE);
      for (const sx of [-1, 1]) f.box(sx * w / 2, 0, .35, .22, d, "#b9b6ab", PAVE);
      for (const sx of [-1, 1]) f.box(sx * (w / 4 + 3), d / 2, w / 2 - 6, .22, .35, "#b9b6ab", PAVE);
      // two rows of bays either side of a central aisle
      const bays = Math.floor((w - 4) / 2.8), x0 = -(bays * 2.8) / 2;
      for (const [zr, dir] of [[-d / 2 + 3.2, 1], [d / 2 - 3.2, -1]] as const) {
        for (let k = 0; k <= bays; k++) f.slab(x0 + k * 2.8, zr, .12, 5.2, "#e8e6dc", PAVE + .004);
        void dir;
      }
      const bodies = ["#d9d6d0", "#37506b", "#8a1f26", "#222a31", "#c8b07a", "#4d6b4b"];
      for (let k = 0; k < bays; k += 1) {
        const r1 = rnd("cpa" + f.l.slug + k), r2 = rnd("cpb" + f.l.slug + k);
        if (r1 < .45) f.car(x0 + 1.4 + k * 2.8, -d / 2 + 3.2, Math.PI / 2, bodies[Math.floor(r1 * 13) % bodies.length]!);
        if (r2 < .4) f.car(x0 + 1.4 + k * 2.8, d / 2 - 3.2, -Math.PI / 2, bodies[Math.floor(r2 * 15) % bodies.length]!);
      }
      // entrance P sign, lamp posts, bike racks, bench and a small shelter
      f.cyl(-w / 2 + 2.5, d / 2 + .2, .08, .08, 3.4, "#9aa0a6", PAVE, 5, false);
      f.box(-w / 2 + 2.5, d / 2 + .2, 1.5, 1.5, .12, "#1f5fbf", PAVE + 2.8); f.box(-w / 2 + 2.5, d / 2 + .26, .7, .8, .06, "#ffffff", PAVE + 3.15);
      for (const [lx, lz] of [[-w / 2 + 1, -d / 2 + 1], [w / 2 - 1, -d / 2 + 1], [0, -d / 2 + 1], [w / 2 - 1, d / 2 - 1], [-w / 2 + 1, d / 2 - 1]] as const) {
        f.cyl(lx, lz, .07, .07, 5.2, "#8f959a", PAVE, 5, false); f.box(lx, lz, .9, .2, .4, "#fff2c2", PAVE + 5.2);
      }
      f.box(w / 2 - 5, -d / 2 + 6.6, 7, .16, 2.2, "#c7ccd1", PAVE);                               // shelter slab
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.cyl(w / 2 - 5 + sx * 3.2, -d / 2 + 6.6 + sz * .9, .07, .07, 2.6, "#6e7378", PAVE, 5, false);
      f.box(w / 2 - 5, -d / 2 + 6.6, 7.4, .12, 2.6, "#3f6b8f", PAVE + 2.6);
      for (let k = 0; k < 5; k++) f.box(w / 2 - 7.2 + k * 1.1, -d / 2 + 6.6, .08, .55, 1.4, "#454a50", PAVE);          // bike rack hoops
      f.box(-w / 2 + 6, -d / 2 + 6.8, 2, .5, .5, "#8d6b45", PAVE);
      // hedge along the back and a few trees
      f.box(0, -d / 2 - 1.1, w - 4, 1.0, 1.1, "#4a8a3f", GROUND);
      trees(f, 2);
      break;
    }
    case "gym": {
      lot(f, "#6d7279"); lowWall(f, 6, "#c9ced2");
      shell(f, { h: 6.4, wall: "#2f4f66", roof: "#223a4b", sign: "#ff7a1a", glass: true, canopy: "#ff7a1a" });
      f.box(f.bw * .32, f.zc, f.bw * .3, 2.4, f.bd * .8, "#26394a", 6.4);                 // roof plant block
      for (let i = 0; i < 4; i++) f.box(-f.bw / 2 + 3 + i * 2.2, f.zc + f.bd / 2 + .3, 1.4, 2.6, .12, "#ff7a1a", 1);   // orange fins
      f.box(f.bw / 2 + 4, f.zc, 5.5, .12, 8, "#c7552b", PAVE + .01);                       // outdoor training court
      f.cyl(f.bw / 2 + 4, f.zc - 3, .08, .08, 2.6, "#d8dce0", PAVE, 5, false);
      f.box(f.bw / 2 + 4, f.zc - 3, 1.6, .08, .1, "#d8dce0", PAVE + 2.6);
      f.car(-6, f.sd / 2 - 3, Math.PI / 2, "#d9d6d0"); f.car(6, f.sd / 2 - 3, Math.PI / 2, "#37506b");
      trees(f, 3); break;
    }
    case "bar": {
      lot(f, "#a49c8d"); shell(f, { h: 4.6, wall: "#b4673f", sign: "#f0c24c", shop: true, canopy: "#c0453a" });
      f.box(0, f.zc + f.bd / 2 + 1.6, f.bw * .85, .12, 2.4, "#c0453a", 3);                 // awning
      for (let i = 0; i < 3; i++) { const lx = -3 + i * 3; f.cyl(lx, f.sd / 2 - 1.7, .45, .45, .06, "#d9d0bd", PAVE + .72, 8); f.cyl(lx, f.sd / 2 - 1.7, .05, .05, .72, "#444", PAVE, 5, false); }
      trees(f, 2); break;
    }
    case "nightlife": {
      lot(f, "#59525f"); shell(f, { h: 11, wall: "#3a2f55", roof: "#251d3a", sign: "#e048c4", canopy: "#8e2ca8" });
      f.box(-f.bw * .3, f.zc - f.bd * .15, f.bw * .36, 4, f.bd * .55, "#4d3b73", 11);        // stage fly tower
      neon(f, f.bw * .85, f.zc + f.bd / 2 + .25, 4, ["#ff2d95", "#27d0ff", "#ffd23c", "#7a4bff", "#ff2d95", "#27d0ff", "#ffd23c"]);
      for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) { f.cyl(sx * (f.sw / 2 - 1.5), f.sd / 2 - 3 - k * 4, .08, .08, 3.8, "#555", PAVE, 5, false); f.box(sx * (f.sw / 2 - 1.5), f.sd / 2 - 3 - k * 4, .5, .3, .5, "#ffe48a", PAVE + 3.8); }
      lowWall(f, 7, "#3a2f55"); trees(f, 3); break;
    }
    case "casino": casinoCompound(f); break;
    case "cinema": {
      lot(f, "#8b8993"); shell(f, { h: 10, wall: "#2d3550", roof: "#171c2e", sign: "#c92a35", canopy: "#c92a35", d: f.bd * .55, lz: f.zc + f.bd * .225 });
      f.box(0, f.zc - f.bd * .2, f.bw * .9, 12, f.bd * .55, "#40486a", 0, "#202640");             // auditorium block
      f.box(0, f.zc + f.bd * .5 + .15, f.bw * .8, 3.4, .25, "#ffcf3c", 4.6);                         // marquee
      for (let i = 0; i < 4; i++) f.box(-f.bw * .35 + i * f.bw * .23, f.zc + f.bd * .5 + .2, f.bw * .16, 2.2, .1, ["#d94b3d", "#3d8fd9", "#e5b343", "#4d9a58"][i]!, 1.6);
      trees(f, 2); break;
    }
    case "government": case "city_hall": case "court": {
      if (l.slug === "michael-government") { governmentHouse(f); break; }
      if (l.model === "city_hall") { cityHallCompound(f); break; }
      const hall = l.model === "city_hall", court = l.model === "court";
      lot(f, "#b9b5a8"); f.slab(0, f.zc + f.bd / 2 + 5, f.sw * .5, 8, "#d3cfc2", PAVE + .01);
      const w = f.bw, d = f.bd, h = l.height;
      f.box(0, f.zc, w, h, d, hall ? "#e1d6b8" : court ? "#e8e4d8" : "#ddd8c8", 0, "#8d8570");
      f.win(0, f.zc, w, d, Math.round(h / FLOOR), 0, true, false);
      for (let i = -3; i <= 3; i++) f.cyl(i * (w * .11), f.zc + d / 2 + 2.1, .55, .55, h * .72, "#f1ede2", PAVE, 10);
      f.box(0, f.zc + d / 2 + 2.1, w * .8, .7, 4.4, "#cfc7b0", h * .72 + .14);
      f.gable(0, f.zc + d / 2 + 2.1, w * .8, 4.4, 2.2, "#c9bfa4", h * .72 + .84, .2);
      for (let k = 0; k < 4; k++) f.box(0, f.zc + d / 2 + 5 + k * .55, w * .4 - k * .4, .2, 1.2, "#c8c2b2", k * .18);
      if (hall) { f.box(0, f.zc - d * .1, 4.4, 9, 4.4, "#e1d6b8", h); f.cyl(0, f.zc - d * .1, 2.9, .3, 3.2, "#2f8f6b", h + 9, 14); f.box(0, f.zc - d * .1 + 2.25, 2.2, 2.2, .25, "#f0efe8", h + 5); }
      else if (!court) f.cyl(0, f.zc, w * .12, w * .12, 2.6, "#2f8f6b", h, 12);
      if (court) { f.box(-w * .38, f.zc + d / 2 + 6.2, .8, .7, .8, "#5d5a54", PAVE); f.box(w * .38, f.zc + d / 2 + 6.2, .8, .7, .8, "#5d5a54", PAVE); }
      f.flag(-w * .62, f.zc + d / 2 + 4, 10); f.flag(w * .62, f.zc + d / 2 + 4, 10);
      lowWall(f, 8, "#d8d2c0"); trees(f, 5); break;
    }
    case "hospital": {
      // OASIS CITY GENERAL HOSPITAL: fills its whole plot. Tower + two wings, porte-cochere, ER annex with ambulance bay, pharmacy annex, fully fenced grounds.
      lot(f, "#b4b9b9", false);
      const w = f.bw, d = f.bd, zc = f.zc, zf = zc + d / 2, zb = zc - d / 2, wf = zf - 8;            // wf: front face of the tall wings
      const WALL = "#f2f4f3", PANEL = "#c8d0d3", GLASS = "#4f86b8", DEEP = "#2f5f8f", RED = "#d63a3a", NAVY = "#14213d", HALF = w / 2, FL = 4.2, NW = 3, TOP = FL * 4.3, TW = 9.5;
      const wingW = HALF - TW, wcx = TW + wingW / 2, wingD = wf - zb, wingZ = (wf + zb) / 2;
      // tall wings (4 floors) + central tower (5.5 floors)
      for (const sx of [-1, 1]) {
        f.box(sx * wcx, wingZ, wingW, FL * NW, wingD, WALL, 0, "#aeb7ba");
        f.box(sx * wcx, wingZ, wingW + .5, .5, wingD + .5, PANEL, FL * NW, PANEL);
        for (let i = 1; i < NW; i++) f.box(sx * wcx, wf + .07, wingW - .6, 2, .12, GLASS, i * FL + 1);               // ribbon glass above the annexes
        for (let i = 0; i < NW; i++) { f.box(sx * (HALF + .07), wingZ, .12, 2, wingD - 1.2, GLASS, i * FL + 1); f.box(sx * wcx, zb - .07, wingW - .6, 2, .12, GLASS, i * FL + 1); }
        for (let i = 0; i < NW; i++) f.box(sx * wcx, wf + .1, wingW + .1, .3, .22, PANEL, i * FL + FL - .3);
      }
      f.box(0, zc, TW * 2, TOP, d, WALL, 0, "#aeb7ba");
      f.box(0, zc, TW * 2 + .5, .5, d + .5, PANEL, TOP, PANEL);
      for (let i = 1; i < 4; i++) { f.box(0, zf + .07, TW * 2 - 2.2, 2.6, .12, GLASS, i * FL + .6); f.box(0, zf + .13, TW * 2 - 1.6, .3, .1, PANEL, i * FL + 3.5); }
      for (let k = -4; k <= 4; k++) f.box(k * 2.2, zf + .16, .55, FL * 3.3, .2, k % 2 ? PANEL : "#9fa9ad", FL + .4);   // vertical architectural fins
      f.box(0, zf + .07, TW * 2 - 2, 3.6, .12, DEEP, .3);                                                              // lobby curtain wall
      for (const sx of [-1, 1]) { f.box(sx * (TW + .2), zc, .12, TOP - .5, d - 2, GLASS, 2); }
      // roof: helipad, plant, water tank
      f.cyl(0, zc - 3, 4.2, 4.2, .18, "#e9ecea", TOP + .5, 18); f.box(0, zc - 3, 2.6, .06, .6, RED, TOP + .7); f.box(-1, zc - 3, .6, .06, 2.4, RED, TOP + .72); f.box(1, zc - 3, .6, .06, 2.4, RED, TOP + .72);
      f.box(-5, zc + 6, 3.4, 1.8, 2.6, "#9aa3a6", TOP + .5); f.box(5.2, zc + 7, 2.4, 1.6, 2, "#8e989b", TOP + .5); f.cyl(5, zc - 7, 1.2, 1.2, 1.8, "#3f6f9c", TOP + .5, 10);
      // entrance: glass doors, steps, porte-cochere canopy on columns
      f.box(0, zf + .5, 9, .2, 1.8, "#d8d4c8", 0);
      f.box(0, zf + 4.2, 13, .5, 8, WALL, 4.8, "#c8d0d3");
      f.box(0, zf + 8.2, 13.4, .45, .3, RED, 4.8);
      for (const sx of [-1, 1]) for (const zz of [3, 7.4]) f.cyl(sx * 5.9, zf + zz, .45, .45, 4.8, "#f4f2ea", 0, 10);
      // sign panel + cross above the doors
      f.box(0, zf + .2, 12.4, 2.6, .25, NAVY, 5.8); f.box(0, zf + .35, 11.6, .12, .06, "#8fb4d9", 5.95); f.box(0, zf + .35, 11.6, .12, .06, "#8fb4d9", 8.1);
      f.cyl(0, zf + .3, 1.5, 1.5, .22, "#ffffff", 8.9, 18); f.box(0, zf + .45, .8, 2.2, .12, RED, 8.9); f.box(0, zf + .45, 2.2, .8, .12, RED, 9.6);
      // ER annex (right): red canopy over the ambulance bay, EMERGENCY board, three ambulances
      const ex = HALF - 3.75;
      f.box(ex, (wf + zf) / 2, 7.5, 4.8, zf - wf, "#e9eeee", 0, "#aab4b6"); f.box(ex, zf + .07, 6.4, 2.6, .12, GLASS, .9);
      f.box(ex, zf + .3, 6.4, 1.2, .3, RED, 4.9); f.box(ex, zf + .5, 5.6, .55, .1, "#ffffff", 5.2);
      f.box(ex + .35, zf + 4.6, 9.6, .35, 7.4, "#e8564f", 4.2); for (const zz of [3.2, 7.6]) for (const sx of [-1, 1]) f.cyl(ex + .35 + sx * 4.3, zf + zz, .24, .24, 4.2, "#f0f0ea", 0, 8);
      f.slab(ex + .35, zf + 5.6, 10, 10, "#6d7174", PAVE + .004);
      for (let i = 0; i < 3; i++) f.car(ex - 2.9 + i * 2.9, zf + 6.4, 0, "#f6f6f2", RED);
      // pharmacy / outpatient annex (left)
      const px = -ex;
      f.box(px, (wf + zf) / 2, 7.5, 4.8, zf - wf, "#e9eeee", 0, "#aab4b6"); f.box(px, zf + .07, 6.4, 2.6, .12, GLASS, .9);
      f.box(px, zf + .3, 6.4, 1.2, .3, "#1f9d57", 4.9); f.box(px, zf + .5, 5, .55, .1, "#ffffff", 5.2); f.box(px - 2.6, zf + .55, .8, .22, .08, "#ffffff", 5.22); f.box(px - 2.6, zf + .55, .22, .8, .08, "#ffffff", 5.22);
      // forecourt: drive loop + fountain
      const fz = zf + 11, gz = f.sd / 2;
      f.slab(0, zf + (gz - zf) / 2 + 1, 8, gz - zf, "#46494c", PAVE + .003);
      f.slab(0, fz, 13, 8.4, "#46494c", PAVE + .003);
      f.cyl(0, fz, 3.6, 3.6, .4, "#efe6cf", PAVE, 24); f.cyl(0, fz, 3.1, 3.1, .46, "#3f8a49", PAVE, 24);                 // planted island (no fountain)
      for (const [a, c] of [[0, "#e0457b"], [1.3, "#f2b632"], [2.6, "#e0457b"], [3.9, "#f2b632"], [5.2, "#c0392b"]] as [number, string][]) f.box(Math.cos(a) * 2, fz + Math.sin(a) * 2, .9, .22, .9, c, PAVE + .46);
      f.palm(0, fz, 1.2);
      for (let a = 0; a < 6; a++) f.box(Math.cos(a) * 4.6, fz + Math.sin(a) * 3.4, .15, .06, 1.2, "#f4f4f0", PAVE + .01);
      f.slab(ex + .35, zf + 12.4, 5.5, 6.2, "#46494c", PAVE + .003);                                                    // ambulance access lane
      for (let k = 0; k < 3; k++) f.box(ex + .35, zf + 10.6 + k * 1.8, .15, .05, 1, "#f4d03f", PAVE + .01);
      // visitor parking (left of the drive) + pedestrian walkway
      f.slab(-9.8, zf + 10.2, 11, 8, "#8f9496", PAVE + .003);
      for (let k = 0; k < 6; k++) f.box(-14.2 + k * 1.8, zf + 10.2, .1, .05, 4.6, "#f1efe6", PAVE + .008);
      for (const [k, c] of [[0, "#d9dddf"], [1, "#274f70"], [3, "#8e3b3b"], [4, "#e1e4e4"]] as [number, string][]) f.car(-13.3 + k * 1.8, zf + 10.2, k % 2 ? Math.PI : 0, c);
      f.slab(-5.2, zf + 6, 2.4, 8, "#dcc9a8", PAVE + .006);
      { const pz0 = zf + 10, pz1 = gz + 6.6; f.slab(-5.2, (pz0 + pz1) / 2, 2.4, pz1 - pz0, "#dcc9a8", PAVE + .006); f.slab(0, gz + 3.3, 9.2, 6.6, "#46494c", PAVE + .003); f.slab(5.2, gz + 3.3, 2.4, 6.6, "#dcc9a8", PAVE + .006); }   // entrance walk path + drive apron out to the road
      // perimeter fence: brick plinth, iron bars, cream pillars every 4 m, gates at the front (main + ambulance), guard booth, kerb stripes
      const fw = f.sw / 2 - .35, fcol = "#1b2024", fy = gz - .5, bk = -f.sd / 2 + .4, CREAM = "#efe6cf";
      const run = (x0: number, z0: number, x1: number, z1: number) => {
        const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 4)), horiz = Math.abs(z1 - z0) < .01, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        if (horiz) { f.box(mx, mz, L, .5, .32, "#d8d2c0", 0, "#b9b3a2"); f.box(mx, mz, L, .14, .14, fcol, 2.35); f.box(mx, mz, L, .12, .12, fcol, 1.05); }
        else { f.box(mx, mz, .32, .5, L, "#d8d2c0", 0, "#b9b3a2"); f.box(mx, mz, .14, .14, L, fcol, 2.35); f.box(mx, mz, .12, .12, L, fcol, 1.05); }
        const nb = Math.max(2, Math.round(L / .9));
        for (let i = 1; i < nb; i++) { const t = i / nb, bx = x0 + (x1 - x0) * t, bz = z0 + (z1 - z0) * t; f.box(bx, bz, .07, 1.9, .07, fcol, .5); }
        for (let i = 0; i <= n; i++) { const t = i / n; f.box(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, .55, 2.7, .55, CREAM, 0, "#cfc7b0"); }
      };
      run(-fw, fy, -4.6, fy); run(4.6, fy, ex - 2.2, fy); run(ex + 2.2, fy, fw, fy);     // front (gaps: main gate 9.2 m, ambulance gate 4.4 m)
      run(-fw, bk, fw, bk); run(-fw, bk, -fw, fy); run(fw, bk, fw, fy);                   // back + both sides, full length
      for (const gx of [-4.6, 4.6]) { f.box(gx, fy, 1.8, 4.2, 1.8, CREAM, 0, "#cfc7b0"); f.box(gx, fy + .92, 1.1, 1.6, .06, "#2b3a4a", 1.6); f.box(gx, fy, 2.1, .3, 2.1, NAVY, 4.2); }
      for (const gx of [ex - 2.2, ex + 2.2]) f.box(gx, fy, 1.1, 3.4, 1.1, CREAM, 0, "#cfc7b0");
      f.box(0, fy, 9.2, .22, .3, NAVY, 3.3);                                                                              // gate header bar
      f.box(-10.8, fy - .1, 9, .8, 1, "#efe6cf", 0, "#cfc7b0"); f.box(-10.8, fy - .1, 9, 3, .4, NAVY, .8, NAVY); f.box(-10.8, fy + .12, 8.2, .9, .06, "#ffffff", 1.9); f.cyl(-14.6, fy + .15, 1.1, 1.1, .12, "#ffffff", 1.4, 16); f.box(-14.6, fy + .25, .6, 1.5, .1, RED, 1.4); f.box(-14.6, fy + .25, 1.5, .6, .1, RED, 1.85);
      for (let k = 0; k < 28; k++) f.box(-fw + .6 + k * 1.2, gz - .05, .6, .22, .5, k % 2 ? "#1c1c1c" : "#efefef");
      f.box(7.8, fy - 3, 2.4, 2.4, 2.4, "#e7ecec", 0, "#51565a"); f.box(7.8, fy - 3, 2.6, .25, 2.6, "#4a5560", 2.4); f.box(7.8, fy - 1.8, 1.4, 1.3, .1, GLASS, .9);     // security checkpoint
      // wayfinding sign, lamps, benches, gardens, palms
      f.box(-2.9, zf + 5.2, .3, 3.6, .3, "#2a3238"); for (const [i, c] of ["#d63a3a", "#2f6ccf", "#8a3fb0", "#1f9d57", "#2f6ccf"].entries()) f.box(-2.9, zf + 5.32, 2.2, .55, .12, c, 1.2 + i * .62 - .3);
      for (const [lx, lz] of [[-4.2, zf + 2], [4.2, zf + 2], [-HALF + 1.2, zf + 3], [-3, zf + 13.4], [3, zf + 13.4], [-HALF + 1.2, zb + 3], [HALF - 1.2, zb + 3], [-HALF + 1.2, zc], [HALF - 1.2, zc]] as [number, number][]) { f.cyl(lx, lz, .08, .1, 4.6, "#2b2f33", 0, 6); f.box(lx, lz, .55, .22, .55, "#fff1b8", 4.6); }
      for (const lx of [-3.4, 3.4]) f.box(lx, zf + 3.2, 2, .45, .55, "#8a6549", 0);
      for (const sx of [-1, 1]) { f.box(sx * 8, zf + 3.2, 2.6, .5, 1.6, "#3e8a49", 0); f.box(sx * 8, zf + 3.2, 2.2, .2, 1.2, ["#e0457b", "#f2b632"][sx > 0 ? 0 : 1]!, .5); }
      for (const [lx, lz] of [[-HALF + 1.6, zf + 1.6], [-8.6, zf + 1], [9.4, zf + 1.4], [8.6, zf + 13.6], [-HALF + 1.4, zf + 13.4], [-HALF + 1.2, zc - 2], [HALF - 1.2, zc + 2], [-HALF + 1.4, zb + 2.4], [HALF - 1.4, zb + 2.4]] as [number, number][]) f.palm(lx, lz, 1.1);
      for (const [lx, lz] of [[-5.5, zb + 1.8], [5.5, zb + 1.8], [0, zb + 1.2]] as [number, number][]) f.tree(lx, lz, .9);
      break;
    }
    case "apartments": {
      lot(f, "#b9b9b0"); f.slab(0, f.sd / 2 - 3.6, f.sw * .8, 2.4, "#c9c9c0", PAVE + .01);
      for (let i = -2; i <= 2; i++) f.box(i * 3.4, f.sd / 2 - 1.4, 2.4, .1, 1.1, "#8a7a5e", 0.05);
      f.car(f.sw * .3, f.sd / 2 - 3.2, Math.PI / 2, "#d9dddf", "#3d8fd9"); f.car(-f.sw * .3, f.sd / 2 - 3.2, Math.PI / 2, "#8e3b3b");
      lowWall(f, 6, "#cfc7b6"); trees(f, 6); break;
    }
    case "auction": {
      lot(f, "#b9b5a8"); f.slab(0, f.zc + f.bd / 2 + 4.5, f.sw * .55, 7, "#d9d3c4", PAVE + .01);
      const w = f.bw, d = f.bd, h = l.height, gold = "#d1a845";
      f.box(0, f.zc, w, h, d, "#efe5c8", 0, "#8d7a4a"); f.win(0, f.zc, w, d, Math.round(h / FLOOR), 0, true, false);
      f.box(-w * .36, f.zc + 1, w * .26, h * .72, d * .8, "#e6dcbd", 0, "#8d7a4a"); f.box(w * .36, f.zc + 1, w * .26, h * .72, d * .8, "#e6dcbd", 0, "#8d7a4a");
      for (let i = -2; i <= 2; i++) f.cyl(i * (w * .1), f.zc + d / 2 + 1.8, .5, .5, h * .74, "#f6f1e2", PAVE, 10);
      f.box(0, f.zc + d / 2 + 1.8, w * .56, .7, 3.8, "#d8cfae", h * .74 + .14); f.gable(0, f.zc + d / 2 + 1.8, w * .56, 3.8, 2.4, "#c9bd94", h * .74 + .84, .2);
      for (let k = 0; k < 4; k++) f.box(0, f.zc + d / 2 + 4.2 + k * .55, w * .34 - k * .4, .2, 1.2, "#cdc6b2", k * .18);
      // giant gilded gavel on the roof
      f.box(0, f.zc, 5.4, 1.5, 1.7, gold, h + 3.2); f.box(0, f.zc, 1.2, 4.2, .6, "#8a5a2b", h + .1); f.box(0, f.zc, 6.6, .3, 2, "#b88f2e", h + 2.9);
      f.box(-w * .3, f.zc + d / 2 + .2, 3.2, 2.3, .15, "#8f2f3a", 3.6); f.box(w * .3, f.zc + d / 2 + .2, 3.2, 2.3, .15, "#8f2f3a", 3.6);  // banners
      f.car(-f.sw * .3, f.sd / 2 - 3.2, Math.PI / 2, "#202428", "#d1a845"); f.car(f.sw * .32, f.sd / 2 - 3.2, Math.PI / 2, "#e3dfd2");
      lowWall(f, 8, "#d9d0b8"); trees(f, 5); break;
    }
    case "pharmacy": {
      lot(f, "#adb2ad"); shell(f, { h: 5, wall: "#f0f3ee", glass: true, sign: "#2fa35a", canopy: "#2fa35a", trim: "#2fa35a" });
      f.box(f.bw * .36, f.zc + f.bd / 2 + .3, .3, 2.2, 1.4, "#2fa35a", 3.4); f.box(f.bw * .36, f.zc + f.bd / 2 + .3, 1.4, 2.2, .3, "#2fa35a", 3.4); trees(f, 2); break;
    }
    case "police_station": policeCompound(f); break;
    case "police_outpost": break;   // the garage plot: drawn as part of the one merged police compound (policeGeo.ts)
    case "efcc": {
      lot(f, "#7d8387"); lowWall(f, 5, "#38444f");
      shell(f, { h: 14, wall: "#4a5a66", roof: "#2a343d", glass: false, sign: "#c0a24a", canopy: "#2a343d", trim: "#2a343d" });
      f.box(0, f.zc, f.bw * .5, 3, f.bd + .2, "#7aa4b4", 6.5);                                      // glass band
      f.box(-4.2, f.sd / 2 - 1.8, 2.2, 2.6, 2.2, "#586670", 0, "#2a343d");                          // security checkpoint
      f.box(0, f.sd / 2 - 1.4, 6, .15, .3, "#d94b3d", PAVE + 1.1);
      f.car(f.sw * .25, f.sd / 2 - 4.5, Math.PI / 2, "#12161a"); f.flag(f.bw * .5, f.zc + f.bd / 2 + 3, 9); trees(f, 2); break;
    }
    case "retail": {
      lot(f, "#999b97"); const n = 4, d = Math.min(7, f.bd / 4), cols = ["#d77b5a", "#5b8fc7", "#e3b84f", "#6aa86f", "#b46fb0"];
      for (let i = 0; i < n; i++) {
        const lz = -f.sd / 2 + 2 + d / 2 + i * (f.bd / n);
        shell(f, { w: f.bw, d: f.bd / n - .5, h: 5.2 + (i % 2) * 1.2, wall: cols[i]!, sign: "#2b3036", shop: true, lz, canopy: shadeHex(cols[i]!, .7) });
        f.box(0, lz + f.bd / n / 2 - .2, f.bw * .8, .12, 1.8, shadeHex(cols[(i + 2) % 5]!, 1), 3);
      }
      void d; trees(f, 2); break;
    }
    case "boutique": {
      lot(f, "#b9aaa5"); shell(f, { h: 6, wall: "#f0dde0", glass: true, sign: "#c25a86", canopy: "#c25a86" });
      for (let i = -1; i <= 1; i++) f.box(i * 3, f.zc + f.bd / 2 - .8, .5, 1.7, .5, "#f6efe7", .35);   // mannequins in the window
      trees(f, 2); break;
    }
    case "dealership": {
      // Premium two-storey showroom: blue-and-white frame, open glazed front so the cars inside are visible, glowing gold trim, customer parking with palms and lamps
      lot(f, "#8b8f91", false);
      const bw = f.bw, bd = f.bd, zc = f.zc, front = zc + bd / 2, H = 8.6, BL = "#2b6cb0", WH = "#eef2f5";
      f.box(0, zc - bd / 2 + .15, bw, H, .3, WH, 0, WH);                                    // back wall
      for (const sx of [-1, 1]) f.box(sx * (bw / 2 - .15), zc, .3, H, bd, WH, 0, WH);        // side walls
      f.box(0, zc, bw - .6, .3, bd - .3, "#c9d3da", 0);                                      // showroom floor
      f.box(0, zc, bw - .6, .4, bd - .3, "#dfe6ea", 4.0);                                    // first-floor slab
      f.box(0, zc, bw + .6, .55, bd + .6, WH, H, BL);                                        // roof slab
      f.box(0, zc, bw + .8, .45, bd + .8, BL, H + .55, BL);
      for (let x = -bw / 2 + .6; x <= bw / 2 - .5; x += 3.6) f.box(x, front - .1, .4, H, .35, BL, 0, BL);   // blue fins
      f.box(0, front - .05, bw, .45, .3, BL, 3.8); f.box(0, front - .05, bw, .4, .3, "#d1a845", 4.25);      // transom + gold line
      f.box(0, front + .6, bw * .5, .15, 2.2, BL, 3.2);                                      // entrance canopy
      for (const sx of [-1, 1]) f.cyl(sx * bw * .24, front + 1.5, .12, .12, 3.2, "#d7d4c8", 0, 8);
      f.box(0, front + .12, 10.5, 1.3, .22, "#0e1a2e", 6.7); f.box(0, front + .14, 10.8, .12, .24, "#d1a845", 8.05); f.box(0, front + .14, 10.8, .12, .24, "#d1a845", 6.6);   // sign plate (lettering by the name sign)
      f.box(0, front + .05, bw - 1, .28, .2, "#8ad8ff", H - .5, "#8ad8ff");                  // blue LED strip
      // cars on show inside (ground floor 5, upper floor 3)
      const cc = ["#c0392b", "#2f6fb5", "#e8e8e3", "#d0a63a", "#2c2c30", "#3f9a5b", "#7a3fb0", "#e8e8e3"];
      for (let i = 0; i < 5; i++) f.car(-bw / 2 + 3 + i * (bw - 6) / 4, zc + 1.6, (i % 2) * .35, cc[i]!);
      f.box(-bw * .22, zc - 1.8, 3.4, .12, 3.4, "#d1a845", .3); f.box(bw * .22, zc - 1.8, 3.4, .12, 3.4, "#2b6cb0", .3);
      f.car(-bw * .22, zc - 1.8, .6, "#e8e8e3"); f.car(bw * .22, zc - 1.8, -.6, "#c0392b");
      for (let i = 0; i < 3; i++) f.car(-bw / 2 + 4 + i * (bw - 8) / 2, zc, 0, cc[5 + i]!);
      f.box(-bw / 2 + 4, front - 3, 3.4, .25, 3.2, "#2b6cb0", 4.4);
      // customer parking in front: marked bays, parked cars, palms, lamps, pennants
      f.slab(0, front + 3.4, bw + 1, 4.6, "#34373d", PAVE + .004);
      for (let i = 0; i <= 8; i++) f.slab(-bw / 2 + .5 + i * (bw - 1) / 8, front + 3.4, .1, 4.2, "#e8e6dc", PAVE + .008);
      for (let i = 0; i < 8; i++) if (rnd(f.l.slug + "pc" + i) < .62) f.car(-bw / 2 + .5 + (i + .5) * (bw - 1) / 8, front + 3.4, Math.PI, cc[i % cc.length]!);
      f.slab(0, front + 1.15, bw + 1, .3, "#d1a845", PAVE + .01);
      for (const sx of [-1, 1]) { f.palm(sx * (bw / 2 + 1.2), front + 1.6, 1.1); f.palm(sx * (bw / 2 + 1.2), front + 6, 1.0); }
      for (const x of [-7.5, 0, 7.5]) { f.cyl(x, front + 5.7, .06, .06, 4.2, "#4a4a4a", 0, 5, false); f.box(x, front + 5.7, .5, .2, .5, "#ffe6a8", 4.2); f.box(x + .5, front + 5.7, .04, 1.4, .5, BL, 2.4); }
      break;
    }
    case "grocery": {
      lot(f, "#8e9091"); shell(f, { h: 6, wall: "#f0e4c2", sign: "#2e8f4b", shop: true, canopy: "#2e8f4b", trim: "#2e8f4b", glass: true });
      for (let i = 0; i < 5; i++) f.box(-f.bw / 2 + 4 + i * 1.2, f.zc + f.bd / 2 + 2.6, .9, .9, .6, "#9aa3a8", PAVE);   // cart bay
      f.car(-f.sw * .3, f.sd / 2 - 3, 0, "#3d6fb0"); f.car(f.sw * .1, f.sd / 2 - 3, 0, "#c0392b"); f.car(f.sw * .3, f.sd / 2 - 3, 0, "#d9d9d4"); trees(f, 3); break;
    }
    case "convenience": {
      lot(f, "#9a9b97"); shell(f, { h: 4, wall: "#7ac07d", sign: "#17a34a", shop: true, canopy: "#17a34a", trim: "#17a34a", glass: true });
      f.box(f.bw * .3, f.zc + f.bd / 2 + .2, 2.4, .8, .12, "#ffffff", 3.0); trees(f, 1); break;
    }
    case "office": case "employment": case "job_board": case "license": {
      const pal: Record<string, [string, string, string]> = { office: ["#2e4a66", "#c0a24a", "#1c2f44"], employment: ["#d6dede", "#2b7a9a", "#2b7a9a"], job_board: ["#e4d9c4", "#d9822b", "#d9822b"], license: ["#d9d4c6", "#3f6a9a", "#3f6a9a"] };
      const p = pal[l.model]!; lot(f, "#999b97"); lowWall(f, 6, shadeHex(p[2], 1.1));
      shell(f, { h: l.height, wall: p[0], sign: p[1], canopy: p[2], trim: p[2], glass: l.model === "office" });
      if (l.model === "office") { f.box(0, f.zc, f.bw * .6, 3, f.bd + .2, "#7aa4b4", l.height - 4); f.box(0, f.zc + f.bd / 2 + .3, f.bw * .7, 1.8, .3, "#c0a24a", l.height - 2); }
      if (l.model === "job_board") for (let i = 0; i < 3; i++) f.box(-4 + i * 4, f.sd / 2 - 2.2, 2.4, 2.6, .25, "#243248", PAVE + .3);   // job info boards
      if (l.model === "license") f.box(f.bw * .3, f.zc + f.bd / 2 + 2.2, 2.4, 2.6, 2, "#c7cfd4", PAVE);   // photo kiosk
      f.car(-f.sw * .3, f.sd / 2 - 3, 0, "#d9d9d4"); f.car(f.sw * .3, f.sd / 2 - 3, 0, "#2f4f7a"); trees(f, 3); break;
    }
    case "market": {
      f.slab(0, 0, f.sw - .6, f.sd - .6, "#b9a98a", GROUND + .02);
      const cols = ["#d94b3d", "#e5b343", "#3d8fd9", "#4d9a58", "#b46fb0", "#e8e4d8", "#e0702f", "#2fa3a0"];
      const g = marketGrid(f.sw, f.sd);
      stalls(f, g.n, cols, g.x0, g.z0, g.dx, g.dz, g.per, 3, 2.6);
      // goods piled in front of the stalls: crates, sacks, fruit and cloth bundles
      for (let i = 0; i < g.n; i++) {
        const lx = g.x0 + (i % g.per) * g.dx, lz = g.z0 + Math.floor(i / g.per) * g.dz;
        f.box(lx - 1, lz + 1.6, .7, .45, .6, "#8a6a3f", 0); f.box(lx + .9, lz + 1.55, .6, .55, .6, ["#d94b3d", "#e5b343", "#4d9a58", "#b46fb0"][i % 4]!, 0);
      }
      // a row of canopied shops along the back with painted awnings and shutters
      const nShop = Math.max(3, Math.floor((f.sw - 18) / 5.8));
      for (let i = 0; i < nShop; i++) {
        const lx = (i - (nShop - 1) / 2) * 5.8, c = cols[(i * 3) % cols.length]!;
        f.box(lx, g.shopZ, 5.4, 3.6, 3.2, ["#e8dcc2", "#d9c6a0", "#cfd8d4", "#e6cdb8"][i % 4]!, 0, "#6c5a45");
        f.box(lx, g.shopZ - 1.9, 4.2, 2.2, .12, "#2b2f33", .2);                                          // shutter / doorway
        f.box(lx, g.shopZ - 2.3, 5.8, .16, 2.2, c, 2.7);                                                 // canopy
        f.box(lx, g.shopZ - 3.4, 5.8, .5, .1, shadeHex(c, .75), 2.65);                                   // canopy valance
        for (const sx of [-1, 1]) f.cyl(lx + sx * 2.8, g.shopZ - 3.3, .07, .07, 2.7, "#6b5236", 0, 5, false);
        f.box(lx, g.shopZ - 1.6, 1.6, .5, .5, "#b9904f", 0);                                            // display table
      }
      // umbrellas and tables across the open plaza
      for (let i = 0; i < 6; i++) {
        const lx = (i % 3 - 1) * 8, lz = g.z0 + g.rows * g.dz + 1.5 + Math.floor(i / 3) * 4.6, c = cols[(i * 2 + 1) % cols.length]!;
        f.cyl(lx, lz, .06, .06, 2.4, "#555", 0, 5, false); f.cyl(lx, lz, 1.9, .12, .5, c, 2.2, 10); f.box(lx, lz, 1.1, .08, 1.1, "#8f6a45", .75);
      }
      // market gate arch and the old market halls
      f.box(-f.sw / 2 + 3, f.sd / 2 - 1.2, 5, 3, 3.4, "#6c7f93", 0, "#3d4a5a"); f.box(f.sw / 2 - 3, f.sd / 2 - 1.2, 5, 3, 3.4, "#8f8a7f", 0, "#4f4b44");
      f.box(0, f.sd / 2 - .8, 8, .3, .4, "#e5b343", 3.8); f.cyl(-4, f.sd / 2 - .8, .2, .2, 3.8, "#f0efe8", 0, 6, false); f.cyl(4, f.sd / 2 - .8, .2, .2, 3.8, "#f0efe8", 0, 6, false);
      f.car(f.sw / 2 - 4, f.sd / 2 - 7, Math.PI / 2, "#e3dfd2", "#3d8fd9"); break;
    }
    case "food_stalls": {
      f.slab(0, 0, f.sw - .6, f.sd - .6, "#c7b891", GROUND + .02);
      stalls(f, 8, ["#e5b343", "#d94b3d", "#4d9a58", "#e8e4d8"], -f.sw * .22, -f.sd / 2 + 5, f.sw * .44, 6.2, 2, 3, 2.4);
      for (let i = 0; i < 6; i++) { const lx = (i % 2 ? 1 : -1) * 3.4, lz = -f.sd / 2 + 8 + Math.floor(i / 2) * 11; f.box(lx, lz, 1.8, .06, 1.2, "#8f6a45", .75); f.box(lx - 1.3, lz, .55, .45, .55, "#e0d4b7", 0); f.box(lx + 1.3, lz, .55, .45, .55, "#e0d4b7", 0); }
      f.tree(0, 0, 1.1); break;
    }
    case "black_market": {
      f.slab(0, 0, f.sw - .6, f.sd - .6, "#6c685f", GROUND + .02);
      for (let i = 0; i < 6; i++) { const lx = -f.sw / 2 + 4 + (i % 3) * 8, lz = -f.sd / 2 + 4 + Math.floor(i / 3) * 10; f.box(lx, lz, 5.2, 2.6, 4.4, ["#59554c", "#4c5a63", "#6b4f3e"][i % 3]!, 0, "#2f2c27"); f.box(lx, lz + 2.4, 5.4, .12, 2.2, ["#7a2a35", "#2b3a4f", "#2f5a3c"][i % 3]!, 2.4); }
      stalls(f, 4, ["#3b3f46", "#5a2f3a", "#2e4a3b"], -f.sw / 2 + 3, f.sd / 2 - 4, 7, 5, 4, 2.6, 2); break;
    }
    case "transit": {
      lot(f, "#6f7377", false); const w = f.bw, d = f.bd;
      f.box(0, f.zc - d * .25, w, 9, d * .45, "#cfd8dc", 0, "#2b6aa0"); f.win(0, f.zc - d * .25, w, d * .45, 3, 0, true, false);
      f.box(0, f.zc + d * .1, w, .35, d * .5, "#2b6aa0", 6.4);                                       // long canopy over the bays
      for (let i = -2; i <= 2; i++) f.cyl(i * w * .21, f.zc + d * .32, .22, .22, 6.4, "#9fb3be", 0, 6, false);
      for (let i = 0; i < 4; i++) { const lx = -w * .36 + i * w * .24, lz = f.zc + d * .05; f.box(lx, lz, 2.6, 2.6, 8.4, i % 2 ? "#e5b343" : "#2b6aa0", .3, "#f2efe6"); f.box(lx, lz, 2.7, .5, 8.5, "#222", 1.2); }
      f.box(0, f.zc - d * .25 + d * .225 + .3, w * .5, 1.1, .2, "#1f4f7a", 4.4);
      f.box(0, f.sd / 2 - 1.6, 8, .1, 2.2, "#e5b343", PAVE + .02); break;
    }
    case "train": {
      lot(f, "#8d8e8b", false); const w = f.bw, d = f.bd;
      f.box(0, f.zc - d * .22, w, 7.5, d * .42, "#d8e1e4", 0, "#2e6e96"); f.win(0, f.zc - d * .22, w, d * .42, 3, 0, true, false);
      f.box(0, f.zc - d * .22 + d * .21 + 1, w * .8, .3, 2.4, "#2e6e96", 3.4);
      for (let k = 0; k < 2; k++) {
        const lz = f.zc + d * .12 + k * 7; f.box(0, lz, w * 1.2, .5, 3.6, "#b8b9b3", 0); f.box(0, lz + 2.6, w * 1.2, .06, .2, "#5a5c5e", .5); f.box(0, lz - 2.6, w * 1.2, .06, .2, "#5a5c5e", .5);
        for (let s = -w * .55; s < w * .55; s += 1.1) f.box(s, lz + 2.6 * 0, .3, .04, 5.4, "#6d5a46", .1);
      }
      for (let i = 0; i < 3; i++) f.box(-w * .3 + i * w * .3, f.zc + d * .12 + 3.5, w * .27, 3.2, 2.6, i === 0 ? "#2e6e96" : "#d8e1e4", .6, "#f2f2ee");
      f.box(0, f.zc + d * .12 + 3.5, w * .9, .3, 5.8, "#2e6e96", 4.3); break;
    }
    case "busstop": {
      f.slab(0, 0, 8, 3.6, "#9a9b97", PAVE + .01); f.box(0, -.6, 6, .18, 2.4, "#3a7bb0", 2.5);
      f.box(0, -1.7, 6, 2.5, .15, "#aac8d6", .1); for (const sx of [-1, 1]) f.cyl(sx * 2.8, -1.7, .08, .08, 2.5, "#4a4f52", 0, 5, false);
      f.box(0, -1.3, 5, .12, .5, "#6b4f3a", .6); f.cyl(3.6, 1.2, .06, .06, 3, "#4a4f52", 0, 5, false); f.box(3.6, 1.2, .1, .9, .9, "#e5b343", 2.2); break;
    }
    case "gas": {
      lot(f, "#84878a", false); const lzc = f.zc + 1;
      f.box(0, -f.sd / 2 + 4.5, f.bw * .5, 4, 5.4, "#f1e8d0", 0, "#c0392b"); f.win(0, -f.sd / 2 + 4.5, f.bw * .5, 5.4, 1, 0, true, true);
      f.box(0, lzc, f.sw * .75, .5, 9, "#d63a36", 5.2, "#e7e4d8");
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.cyl(sx * f.sw * .33, lzc + sz * 3.4, .22, .22, 5.2, "#d8d8d2", 0, 8, false);
      for (const sx of [-1, 0, 1]) { f.box(sx * f.sw * .2, lzc, .9, 1.5, .5, "#d63a36", .15); f.box(sx * f.sw * .2, lzc, 1.5, .3, 2.2, "#4d4f50", 0); }
      f.box(f.sw / 2 - 2, f.sd / 2 - 2.5, .6, 7, .4, "#2b2f33", 0); f.box(f.sw / 2 - 2, f.sd / 2 - 2.5, 1.8, 1.7, .3, "#f4d03f", 6.5); break;
    }
    case "campus": universityCampus(f); break;
    case "high_court": courtCompound(f); break;
    case "stadium": stadium(f); break;
    case "airport": airportCompound(f); break;
    case "polling": pollingCompound(f); break;
    case "market_square": marketCompound(f, { annex: true }); break;
    case "market_part": break;   // drawn by marketCompound()
    case "seaport": seaport(f); break;
    case "beach": beach(f); break;
    case "island": break;   // OASIS ISLAND is drawn whole by oasisIslandGeo.ts
    case "estates": case "residential": estates(f); break;
    case "park": park(f); break;
    case "roundabout": roundabout(f); break;
  }
}

function stadium(f: Fr) {
  // Premium football stadium: white and blue oval with glass bays, sloping segmented roof, blue bowl with a gold VIP stand,
  // running track, striped pitch with markings and goals, floodlights, scoreboard, glass entrance pavilion and landscaped plaza.
  const [cx, cz] = f.at(0, 0), { RX, RZ, PITCH_X, PITCH_Z, TRACK } = STAD;
  const g = chunkAt(cx, cz);
  const E = (a: number, rx: number, rz: number, y: number): number[] => [cx + Math.cos(a) * rx, y, cz + Math.sin(a) * rz];
  const lamb = (a0: number, a1: number) => .86 + .14 * Math.cos((a0 + a1) / 2 - .9);
  /** Sloped band between two ellipses (semi-axes a0 -> a1) rising from y0 to y1; colours picked per segment. */
  const band = (rx0: number, rz0: number, rx1: number, rz1: number, y0: number, y1: number, seg: number, colOf: (i: number) => string) => {
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      g.quad(E(a0, rx0, rz0, y0), E(a0, rx1, rz1, y1), E(a1, rx1, rz1, y1), E(a1, rx0, rz0, y0), shade(hex(colOf(i)), lamb(a0, a1)));
    }
  };
  /** Vertical wall on an ellipse, outward-facing. */
  const wall = (rx: number, rz: number, y0: number, y1: number, seg: number, colOf: (i: number) => string) => {
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      g.quad(E(a0, rx, rz, y0), E(a1, rx, rz, y0), E(a1, rx, rz, y1), E(a0, rx, rz, y1), shade(hex(colOf(i)), lamb(a0, a1)));
    }
  };
  const flatRing = (rx0: number, rz0: number, rx1: number, rz1: number, y: number, seg: number, colOf: (i: number) => string) => band(rx0, rz0, rx1, rz1, y, y, seg, colOf);
  const SEG = 64, southVip = (i: number) => { const a = (i + .5) / SEG * Math.PI * 2; return a > Math.PI * .22 && a < Math.PI * .78; };

  // ---- ground: stone plaza over the whole plot, lawn corners
  f.slab(0, 0, STAD.SLOT_W - 2, STAD.SLOT_D - 2, "#cfc9b6", PAVE);
  f.slab(0, 0, STAD.SLOT_W - 8, STAD.SLOT_D - 8, "#7aae5c", PAVE + .01);
  flatRing(0, 0, RX + 3.5, RZ + 3.5, PAVE + .03, 48, () => "#d8d2c0");

  // ---- outer facade: alternating white panels and blue glass bays, dark plinth and blue crown
  wall(RX, RZ, 0, 1.2, SEG, () => "#1f4f8a");
  wall(RX, RZ, 1.2, 12, SEG, i => i % 4 < 2 ? "#f2f5f8" : i % 4 === 2 ? "#3b78b8" : "#2a63a3");
  wall(RX, RZ, 12, 13.2, SEG, () => "#2a6fb8");
  for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; if (Math.sin(a) > .7 && Math.abs(Math.cos(a)) < .42) continue; f.cyl(Math.cos(a) * (RX + .7), Math.sin(a) * (RZ + .7), .38, .38, 12.2, "#eef2f5", 0, 6, true); }   // support columns

  // ---- roof: segmented white panels sloping toward the pitch, blue rims, visible thickness
  band(RX + 1.1, RZ + 1.1, RX * .72, RZ * .72, 14.6, 12.6, SEG, i => i % 2 ? "#f4f6f8" : "#e3e9ef");
  wall(RX + 1.1, RZ + 1.1, 13.6, 14.6, SEG, () => "#2a6fb8");
  wall(RX * .72, RZ * .72, 11.9, 12.6, SEG, () => "#2a6fb8");
  band(RX + 1.1, RZ + 1.1, RX * .72, RZ * .72, 14.0, 11.9, SEG, () => "#9aa6b2");   // underside
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; f.cyl(Math.cos(a) * RX * .76, Math.sin(a) * RZ * .76, .22, .22, 2.4, "#c9d3dc", 10.2, 5, true); }   // inner roof struts

  // ---- seating bowl: lower and upper tiers (blue), concourse, gold VIP stand on the main (south) side, aisles
  const seat = (i: number) => i % 8 === 0 ? "#e8edf2" : "#2b66b0";
  const seat2 = (i: number) => i % 8 === 0 ? "#e8edf2" : "#1f5aa6";
  const px = PITCH_X / 2 + TRACK, pz = PITCH_Z / 2 + TRACK;
  for (let k = 0; k < 3; k++) { const t0 = k / 3, t1 = (k + 1) / 3; band(px + 1 + (RX * .66 - px) * t0, pz + 1 + (RZ * .66 - pz) * t0, px + 1 + (RX * .66 - px) * t1, pz + 1 + (RZ * .66 - pz) * t1, 1.1 + 1.5 * t0 * 3, 1.1 + 1.5 * (t0 * 3 + 1), SEG, i => k % 2 ? (southVip(i) ? "#d8a93a" : seat2(i)) : (southVip(i) ? "#e5b94f" : seat(i))); }
  flatRing(RX * .66, RZ * .66, RX * .72, RZ * .72, 5.4, SEG, () => "#e9eef2");
  for (let k = 0; k < 3; k++) { const t0 = k / 3, t1 = (k + 1) / 3; const r0x = RX * .72 + (RX * .93 - RX * .72) * t0, r1x = RX * .72 + (RX * .93 - RX * .72) * t1, r0z = RZ * .72 + (RZ * .93 - RZ * .72) * t0, r1z = RZ * .72 + (RZ * .93 - RZ * .72) * t1; band(r0x, r0z, r1x, r1z, 5.6 + 1.6 * k, 7.2 + 1.6 * k, SEG, i => k % 2 ? seat2(i) : seat(i)); }
  wall(RX * .93, RZ * .93, 5.6, 10.4, SEG, () => "#dfe5ea");
  flatRing(RX * .93, RZ * .93, RX * .99, RZ * .99, 10.4, SEG, () => "#cdd5dc");

  // ---- running track (red) and striped pitch with markings
  flatRing(PITCH_X / 2 + .2, PITCH_Z / 2 + .2, px, pz, .28, 48, () => "#b5523b");
  flatRing(px, pz, px + .8, pz + .8, .3, 48, () => "#e9ece6");
  for (let i = 0; i < 9; i++) f.slab(-PITCH_X / 2 + (i + .5) * PITCH_X / 9, 0, PITCH_X / 9, PITCH_Z, i % 2 ? "#3f8f46" : "#4aa152", .32);
  const L = (x: number, z: number, w: number, d: number) => f.slab(x, z, w, d, "#f4f6ee", .335);
  const hx = PITCH_X / 2, hz = PITCH_Z / 2;
  L(0, -hz, PITCH_X, .25); L(0, hz, PITCH_X, .25); L(-hx, 0, .25, PITCH_Z); L(hx, 0, .25, PITCH_Z); L(0, 0, .25, PITCH_Z);
  for (const s of [-1, 1]) { L(s * (hx - 3), 0, .25, 10); L(s * (hx - 1.6), -5, 3.2, .25); L(s * (hx - 1.6), 5, 3.2, .25); L(s * (hx - 5.5), 0, .25, 6); L(s * (hx - 3.5), -3, 5.4, .25); L(s * (hx - 3.5), 3, 5.4, .25); }
  { const cr = 3.4; for (let i = 0; i < 28; i++) { const a0 = i / 28 * Math.PI * 2, a1 = (i + 1) / 28 * Math.PI * 2; g.quad([cx + Math.cos(a0) * (cr - .12), .34, cz + Math.sin(a0) * (cr - .12)], [cx + Math.cos(a0) * (cr + .12), .34, cz + Math.sin(a0) * (cr + .12)], [cx + Math.cos(a1) * (cr + .12), .34, cz + Math.sin(a1) * (cr + .12)], [cx + Math.cos(a1) * (cr - .12), .34, cz + Math.sin(a1) * (cr - .12)], hex("#f4f6ee")); } }
  // goals with posts, crossbar and net  (f.box(x, z, width, HEIGHT, depth, colour, y0))
  for (const s of [-1, 1]) {
    const x = s * (hx + .4);
    f.cyl(x, -1.8, .07, .07, 2.4, "#f4f6f4", .3, 5, true); f.cyl(x, 1.8, .07, .07, 2.4, "#f4f6f4", .3, 5, true); f.box(x, 0, .1, .1, 3.7, "#f4f6f4", 2.65);
    f.box(x + s * 2, 0, .06, 2.4, 3.7, "#dfe5e9", .3); f.box(x + s * 1, 0, 2, .05, 3.7, "#dfe5e9", 2.7);
    f.box(x + s * 1, -1.85, 2, 2.4, .05, "#dfe5e9", .3); f.box(x + s * 1, 1.85, 2, 2.4, .05, "#dfe5e9", .3);
  }
  // technical areas, player tunnel, scoreboard, banner boards
  for (const sx of [-1, 1]) { f.box(sx * 8, hz + 1.9, 6, 1.2, 1.1, "#c7ced4", .3, "#8fb3d6"); f.box(sx * 8, hz + 1.5, 6.2, .15, .1, "#2a6fb8", 2.0); }
  f.box(0, pz + .4, 5.2, 3.4, 1.8, "#101820", .3, "#1b2a38"); f.box(0, pz + .4, 5.6, .3, .5, "#2a6fb8", 3.7);   // tunnel mouth
  f.box(0, -RZ * .66, 12, 4.6, .5, "#10141a", 6.2, "#2fa3ff"); f.box(0, -RZ * .66 + .3, 11.4, 3.9, .1, "#1b3f7a", 6.5, "#2fa3ff");   // main scoreboard
  for (const sx of [-1, 1]) f.box(sx * (hx + 2.8), 0, .4, 1.1, 8, "#1d4f9f", .3, "#2fa3ff");

  // ---- floodlight towers (heads glow at night via StadiumExtras)
  for (const [lx, lz] of STADIUM_FLOODS) { f.cyl(lx, lz, .42, .28, 24, "#8f9aa3", 0, 6, false); f.box(lx, lz, 4.4, 1.9, 1.2, "#f7f1cf", 23.2, "#fff6d0"); f.box(lx, lz, 3.6, .5, 1.0, "#dcd7bb", 25.0); }

  // ---- main entrance: glass pavilion built against the bowl, canopy, steps, gate doors, ticket booths and security cabins (all inside the plot, z <= 27)
  const pzf = RZ - .3, Zf = pzf + 2.3;
  f.box(0, pzf, 22, 8.6, 4.6, "#eef2f5", 0, "#f4f6f8"); f.box(0, Zf, 20.4, 7.6, .25, "#2b4a6a", .4, "#3b78b8");   // body + glass front
  for (let i = -4; i <= 4; i++) f.box(i * 2.4, Zf + .08, .18, 7.6, .2, "#d9e2ea", .4);                                    // mullions
  f.box(0, Zf + 1.1, 24, .5, 4.2, "#2a6fb8", 8.7, "#f4f6f8"); f.box(0, Zf + 1.1, 24.4, .22, 4.4, "#14265a", 8.45);       // canopy
  for (const sx of [-1, 1]) { f.box(sx * 6, Zf + .15, 4.2, 3.2, .25, "#12202c", .4); f.box(sx * 6, Zf + .2, 4.6, .3, .3, "#c9a64b", 3.6); }   // gate doors A and B
  f.box(0, Zf + .15, 5.2, 3.4, .25, "#12202c", .4); f.box(0, Zf + .2, 5.6, .3, .3, "#c9a64b", 3.8);                          // centre door
  f.slab(0, Zf + 1.4, 20, 1.5, "#bdb6a3", .1); f.slab(0, Zf + 2.6, 22, 1, "#cfc9b6", .06);                                  // steps
  for (const sx of [-1, 1]) { f.box(sx * 14.5, Zf + 1.4, 2.6, 2.4, 2.0, "#e8dfc9", 0, "#2a6fb8"); f.box(sx * 17.4, Zf + 1.6, .15, 1.9, .15, "#c0392b", .8); }   // ticket booths
  for (const sx of [-1, 1]) f.box(sx * 11.5, Zf + 1.4, 1.6, 2.2, 1.4, "#d7dde2", 0, "#14265a");                              // security checkpoint cabins
  // banners and digital advertising screens along the facade
  for (let k = 0; k < 8; k++) { const a = Math.PI * (.15 + k * .1); const bx = Math.cos(a) * (RX + .06), bz = Math.sin(a) * (RZ + .06); if (Math.abs(bx) < 14) continue; f.box(bx, bz, .5, 6.4, .3, k % 2 ? "#14265a" : "#2a6fb8", 2.3); f.box(bx, bz + .05, .22, 6.4, .3, "#f2f5f8", 2.3); }
  for (const sx of [-1, 1]) f.box(sx * 27, RZ * .62 + 1.6, 7, 3, .35, "#10141a", 3.2, "#2fa3ff");                            // digital screens
  // ---- landscaping: palms, hedges, benches, walkways, perimeter fence
  for (const [x, z] of [[-37, 24], [37, 24], [-37, -24], [37, -24], [-31, 26], [31, 26], [-24, 26.4], [24, 26.4], [-17, 26.4], [17, 26.4], [-38, 12], [38, 12], [-38, -12], [38, -12], [0, -26]] as [number, number][]) f.palm(x, z, 1);
  for (const sx of [-1, 1]) { f.box(sx * 21, RZ + 4.6, 8, 1.1, 1.0, "#3f7a3a", 0); f.box(sx * 31, RZ + 4.2, 6, 1.2, 1.0, "#3f7a3a", 0); f.box(sx * 24, RZ + 5.6, 1.8, .6, .5, "#7a5a3a", 0); }
  for (let x = -30; x <= 30; x += 5) f.cyl(x, -RZ - 3.6, .12, .12, 1.4, "#e8edf2", 0, 5, true);
  f.box(0, -RZ - 3.6, 61, .12, .12, "#2a6fb8", 1.2); f.box(0, -RZ - 3.6, 61, .12, .12, "#e8edf2", .5);
  for (const [x, z, c] of [[-27, RZ + 5.2, "#2f6fb5"], [27, RZ + 5.2, "#d9d9d4"], [-34, RZ + 2, "#c0392b"], [34, RZ + 2, "#2d3b4f"]] as [number, number, string][]) f.car(x, z, Math.PI / 2, c);
  for (const [x, z] of STADIUM_LAMPS) { f.cyl(x, z, .08, .1, 5.2, "#3c4248", 0, 6, false); f.box(x, z, .5, .22, .5, "#f6ecc8", 5.2); }
}
function airport(f: Fr) {
  const w = f.sw, d = f.sd;
  f.slab(0, 0, w - .6, d - .6, "#8e9395", GROUND + .02);
  f.slab(0, -d * .08, w * .9, 5.2, "#2f3438", PAVE); for (let s = -w * .43; s < w * .43; s += 5) f.slab(s, -d * .08, 2.4, .22, "#efeadb", PAVE + .004);
  f.slab(0, d * .3, w * .8, 2.4, "#3c4247", PAVE);                                                         // taxiway
  f.box(-w * .2, -d / 2 + 2, 32, 4.4, 5, "#cdd7dc", 0, "#2b6aa0"); f.win(-w * .2, -d / 2 + 2, 32, 5, 2, 0, true, false);
  f.box(-w * .2, -d / 2 + 2 + 3, 26, .3, 3.4, "#2b6aa0", 3.6);
  f.box(w * .08, -d / 2 + 2, 2.6, 15, 2.6, "#d8dde0", 0); f.box(w * .08, -d / 2 + 2, 4.6, 2.2, 4.6, "#6e99b0", 15, "#2b6aa0");   // control tower
  f.box(w * .32, -d / 2 + 3, 14, 5.4, 8, "#9aa3a8", 0, "#6e777c");                                         // hangar
  const plane = (lx: number, lz: number, col: string) => {
    f.box(lx, lz, 16, 1.6, 1.7, "#f2f4f3", .5); f.box(lx - 1, lz, 3, .25, 15, "#dfe5e8", .9); f.box(lx - 7, lz, 1.6, 2.8, .25, col, 1); f.box(lx - 7, lz, 2, .25, 5, "#dfe5e8", 1.2);
    f.box(lx + 7.5, lz, 1.6, 1.2, 1.4, "#cfd8dc", .6); f.box(lx - .8, lz, 16, .35, .45, col, 1.5);
  };
  plane(-w * .3, d * .3 - 1, "#1f8a4c"); plane(w * .22, -d * .08 + 0, "#2b6aa0");
  for (let i = 0; i < 6; i++) f.car(w * .4 + (i % 3) * 2.8, d * .12 + Math.floor(i / 3) * 5, 0, ["#d9d9d4", "#2f4f7a", "#c0392b"][i % 3]!);
}
/** Flat polygon (parcel) fill, fan-triangulated from its centroid. */
function polyFill(poly: Vec[], y: number, col: string) {
  let cx = 0, cz = 0; for (const [x, z] of poly) { cx += x; cz += z; } cx /= poly.length; cz /= poly.length;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j]!, b = poly[i]!;
    const ny = (a[1] - cz) * (b[0] - cx) - (a[0] - cx) * (b[1] - cz);
    const g = chunkAt((a[0] + b[0] + cx) / 3, (a[1] + b[1] + cz) / 3);
    if (ny > 0) g.tri([cx, y, cz], [a[0], y, a[1]], [b[0], y, b[1]], hex(col)); else g.tri([cx, y, cz], [b[0], y, b[1]], [a[0], y, a[1]], hex(col));
  }
}
/** Working cargo port on the diagonal harbour parcel: paved apron, container yard, gantry cranes on the quay, ships alongside, customs gatehouse. */
function seaport(f: Fr) {
  const sea = MC_PARCELS.find(q => q.id === 47); if (!sea) return;
  const cc = ["#c9503a", "#2f6fb5", "#d9a82f", "#3f9a5b", "#8b4aa8", "#d9d9d4", "#e07a2f"];
  polyFill(sea.poly as Vec[], GROUND + .03, "#8a8d8e");
  const inl = MC_PARCELS.find(q => q.id === 42); if (inl) polyFill(inl.poly as Vec[], GROUND + .03, "#7d8183");
  // quay edge = the parcel edge that faces the water (south-west); u runs along the quay, v points out over the water
  const a = sea.poly[1]!, b = sea.poly[2]!, el = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let nx = -(b[1] - a[1]) / el, nz = (b[0] - a[0]) / el;
  const waterDist = (sx: number, sz: number) => { for (let d = 4; d < 90; d += 3) if (michaelTerrain((a[0] + b[0]) / 2 + sx * d, (a[1] + b[1]) / 2 + sz * d) === 0) return d; return 999; };
  if (waterDist(-nx, -nz) < waterDist(nx, nz)) { nx = -nx; nz = -nz; }
  const yaw = Math.atan2(nx, nz), s = Math.sin(yaw), c = Math.cos(yaw);
  const ux = c, uz = -s;                                         // along-quay unit vector
  const mid: Vec = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const W = (u: number, v: number): Vec => [mid[0] + u * ux + v * nx, mid[1] + u * uz + v * nz];
  // quay rail + bollards
  const QV = -9;   // crane track sits inside the apron, behind the coastal road
  for (let u = -el / 2 + 3; u < el / 2 - 2; u += 5) { const p = W(u, QV - .8); box(p[0], 0, p[1], .5, .55, .5, yaw, hex("#3b4348")); }
  const rail = W(0, QV - 1.6); box(rail[0], .05, rail[1], el - 6, .12, .3, yaw, hex("#2e3236")); const rail2 = W(0, QV - 9.2); box(rail2[0], .05, rail2[1], el - 6, .12, .3, yaw, hex("#2e3236"));
  // three gantry cranes (legs on both rails, boom over the ship)
  for (const u of [-el * .3, el * .22]) {
    for (const lv of [QV - 1.6, QV - 9.2]) for (const lu of [-3.6, 3.6]) { const p = W(u + lu, lv); box(p[0], .05, p[1], .7, 15, .7, yaw, hex("#e4a83b")); }
    const top = W(u, QV - 5.4); box(top[0], 15, top[1], 9, .9, 8.4, yaw, hex("#e4a83b"), hex("#c98a22"));
    const boom = W(u, QV + 8); box(boom[0], 15.4, boom[1], 1.5, .8, 24, yaw, hex("#d9d2c0"), hex("#e4a83b"));
    const cab = W(u + 1.8, QV - 5.4); box(cab[0], 16, cab[1], 2.2, 1.7, 2.2, yaw, hex("#3b6f8a"));
    const spr = W(u, QV + 14); box(spr[0], 8.4, spr[1], 2.6, 1.1, 5.6, yaw, hex("#6b7479")); box(spr[0], 10.2, spr[1], .16, 5.2, .16, yaw, hex("#2e3236"));
  }
  // ships moored alongside, found out on the water
  [[-el * .2, "#233f58", "#d94b3d"], [el * .25, "#7a2a2a", "#2f6fb5"]].forEach(([u, hull, trim], i) => {
    let v = 16; while (v < 60) { const q1 = W(u as number, v), q2 = W(u as number, v + 8); if (michaelTerrain(q1[0], q1[1]) === 0 && michaelTerrain(q2[0], q2[1]) === 0) break; v += 2; }
    const p = W(u as number, v + 3);
    box(p[0], -.35, p[1], 34, 3.6, 7.6, yaw, hex(hull as string), hex("#45596a")); box(p[0], 3.2, p[1], 34.4, .3, 8, yaw, hex(trim as string));
    const bridge = W(u as number - 12, v + 3); box(bridge[0], 3.5, bridge[1], 5, 4.4, 6, yaw, hex("#e8e4d8"), hex("#c8c3b4")); box(bridge[0], 7.6, bridge[1], 3.4, 1.2, 4, yaw, hex("#8fc3d0"));
    for (let k = 0; k < 6; k++) for (let L = 0; L < 2; L++) { const q = W((u as number) - 5 + k * 4.2, v + 3 + (L ? 1.7 : -1.7)); box(q[0], 3.5, q[1], 4, 2.5, 2.5, yaw, hex(cc[(k + L + i * 3) % cc.length]!)); }
  });
  // container yard behind the cranes: stacks in rows along the quay, aisles every fourth row
  const door = f.l.door;
  let n = 0;
  for (let v = QV - 13; v > -70; v -= 3.2) {
    if (Math.round((-v + QV - 13) / 3.2) % 4 === 3) continue;
    for (let u = -el / 2 - 20; u < el / 2 + 40; u += 6.5) {
      const corners = [[-3.1, -1.4], [3.1, -1.4], [3.1, 1.4], [-3.1, 1.4]];
      const ok = corners.every(([du, dv]) => { const q = W(u + du!, v + dv!); return inPoly(q, sea.poly as Vec[]); });
      const q = W(u, v);
      if (!ok || Math.hypot(q[0] - door[0], q[1] - door[1]) < 9 || rnd("pc" + n++) < .06) continue;
      const hgt = 1 + (rnd("ph" + n) < .55 ? 1 : 0) + (rnd("pi" + n) < .25 ? 1 : 0);
      for (let k = 0; k < hgt; k++) box(q[0], k * 2.7, q[1], 6.1, 2.6, 2.45, yaw, hex(cc[Math.floor(rnd("pk" + n + k) * cc.length)]!), hex("#9aa0a3"));
    }
  }
  // customs gatehouse and port office at the entrance
  f.box(-4, f.sd / 2 - 1.5, 6, 3.4, 4, "#e3dccb", 0, "#8d6b42"); f.box(5, f.sd / 2 - 1.5, 1.4, 3, 1.4, "#c9ccce", 0, "#7a7d7f");
  f.box(0, f.sd / 2 - 1.5, 2.4, .2, .3, "#d94b3d", 1.1);
}
/** Green belts: trees, palms and the odd bench on parcels that have no landmark, so no block reads as bare grass. */
function greenBelts() {
  const taken = new Set<number>([...MC_SLOT_PARCELS, ...michaelBlockBuildings().map(b => b.parcel)]);
  const solids = michaelSolids();
  for (const p of MC_PARCELS) {
    if (taken.has(p.id) || p.id === 53) continue;
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (const [x, z] of p.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    let n = 0;
    for (let z = z0; z < z1; z += 8) for (let x = x0; x < x1; x += 8) {
      const px = x + rnd("gx" + p.id + x + z) * 8, pz = z + rnd("gz" + p.id + x + z) * 8;
      if (!michaelInParcel(p.id, px, pz) || !onLand(px, pz) || solids.some(([cx, cz, hw, hd]) => Math.abs(px - cx) < hw + 2 && Math.abs(pz - cz) < hd + 2)) continue;
      if (![[3, 0], [-3, 0], [0, 3], [0, -3]].every(([dx, dz]) => michaelInParcel(p.id, px + dx!, pz + dz!))) continue;
      const r = rnd("gr" + p.id + x + z);
      if (r < .62) tree(px, pz, .85 + rnd("gs" + x + z) * .5, "g" + p.id + x + z);
      else if (r < .84) palm(px, pz, .9 + rnd("gp" + x + z) * .35, "gp" + p.id + x + z);
      else if (n++ % 3 === 0) { box(px, 0, pz, 1.8, .45, .6, 0, hex("#8b6a48")); box(px, .45, pz - .3, 1.8, .5, .12, 0, hex("#8b6a48")); }
    }
  }
}
/** Infill blocks: shop-house rows with awnings and signs on free parcels, corrugated warehouses on the inland port yard. */
function blockBuildings(ef = false) {
  const walls = ["#e8d9b8", "#d9a05e", "#b8cfc0", "#e2b5a0", "#c7d0dc", "#e9e0cf"], awn = ["#c0453a", "#2f6fb5", "#3f9a5b", "#d9a82f", "#8b4aa8", "#e07a2f"];
  for (const b of michaelBlockBuildings()) {
    if (ef) { if (!efSrcIn(b.x, b.z)) continue; efSet(b.x, b.z); }
    const s = Math.sin(b.yaw), c = Math.cos(b.yaw), key = "bb" + b.x + b.z;
    const W = (lx: number, lz: number): Vec => [b.x + lx * c + lz * s, b.z - lx * s + lz * c];
    const floors = Math.max(1, Math.round(b.h / 2.7));
    if (b.parcel === 42) {                                                    // port warehouse
      box(b.x, 0, b.z, b.w, b.h, b.d, b.yaw, hex(["#aab3b6", "#b9a98c", "#9db0b8"][b.style % 3]!), hex("#6e7a80"));
      gable(b.x, b.h, b.z, b.w, b.d, 1.6, b.yaw, hex("#6f7d86"), .3);
      for (let i = -1; i <= 1; i++) { const q = W(i * b.w * .28, b.d / 2 + .06); box(q[0], 0, q[1], 3.8, 4.4, .16, b.yaw, hex(["#c9503a", "#2f6fb5", "#d9a82f"][(i + 1) % 3]!)); }
      const lot = W(0, b.d / 2 + 3.4); box(lot[0], .02, lot[1], b.w + 1, .14, 6, b.yaw, hex("#7d8183"));
      continue;
    }
    const wc = walls[b.style]!, ac = awn[(b.style + 2) % 6]!;
    box(b.x, 0, b.z, b.w, b.h, b.d, b.yaw, hex(wc), hex(shadeHex(wc, .8)));
    windows(b.x, b.z, 0, b.w, b.d, floors, b.yaw, key, true, true);
    box(b.x, b.h, b.z, b.w + .35, .4, b.d + .35, b.yaw, hex(shadeHex(wc, .7)));                       // parapet
    const aw = W(0, b.d / 2 + .9); box(aw[0], 2.9, aw[1], b.w * .92, .14, 1.9, b.yaw, hex(ac));      // shopfront awning
    const sg = W(0, b.d / 2 + .08); box(sg[0], 3.3, sg[1], b.w * .6, .8, .16, b.yaw, hex(awn[b.style]!));  // signboard
    const pv = W(0, b.d / 2 + 2.6); box(pv[0], .1, pv[1], b.w + 1.4, .14, 4.6, b.yaw, hex("#d8d2c1"));  // pavement
    for (let i = 0; i < 2; i++) { const q = W((i ? 1 : -1) * b.w * .3, b.d / 2 + .3); if (floors > 1) box(q[0], 4.8, q[1], 1, .8, .6, b.yaw, hex("#e6e6e0")); }  // AC units
    // detail pass: corner pilasters, cornice, floor bands, door with frame, roof tank and stair head
    const trim = shadeHex(wc, .62);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const q = W(sx * (b.w / 2 - .12), sz * (b.d / 2 - .12)); box(q[0], 0, q[1], .42, b.h + .2, .42, b.yaw, hex(trim)); }
    const co = W(0, b.d / 2 + .12); box(co[0], b.h - .5, co[1], b.w + .2, .3, .3, b.yaw, hex(trim));
    for (let f = 1; f < Math.min(floors, 5); f++) { const q = W(0, b.d / 2 + .05); box(q[0], f * 2.7 - .08, q[1], b.w * .98, .16, .12, b.yaw, hex(trim)); }
    const dr = W(b.w * .28, b.d / 2 + .1); box(dr[0], 0, dr[1], 1.3, 2.4, .22, b.yaw, hex("#4a3a2c")); box(dr[0], 2.4, dr[1], 1.6, .2, .3, b.yaw, hex(trim));
    if (b.w > 7 && rnd("rt" + key) < .8) { const q = W(-b.w * .22, -b.d * .2); cyl(q[0], b.h + .4, q[1], .85, .85, 1.5, 8, hex("#8a9097"), false); const st = W(b.w * .24, -b.d * .22); box(st[0], b.h + .4, st[1], 1.6, 1.8, 1.6, b.yaw, hex(shadeHex(wc, .85))); }
    if (rnd("bt" + key) < .6) { const q = W(b.w / 2 + 1.4, b.d / 2 + 1.8); tree(q[0], q[1], .8, key); }
    if (rnd("bc" + key) < .35) { const q = W(-b.w / 2 + 1.6, b.d / 2 + 3.6); parkedCar(q[0], q[1], b.yaw + Math.PI / 2, ["#d9d9d4", "#2f4f7a", "#c0392b", "#e0a82f"][b.style % 4]!); }
  }
  if (ef) efClear();
}
/** Eastfield copy of the city's tree planting (green belts and park fillers): every original tree becomes four trees around its stretched place, so the copy is as green as the original. */
function efGreenery() {
  GSHIFT.y = .05;
  const taken = new Set<number>([...MC_SLOT_PARCELS, ...michaelBlockBuildings().map(b => b.parcel)]);
  const parkIds = new Set([7, 3, 1, 19, 21, 46, 33, 32, 9, 0, 6, 8, 41, 45]);
  const solids = michaelSolids();
  const plant = (px: number, pz: number, key: string, kind: number) => {
    const [ex, ez] = efPt([px, pz]);
    for (let k = 0; k < 4; k++) {
      const x = ex + (rnd(key + "jx" + k) - .5) * 17, z = ez + (rnd(key + "jz" + k) - .5) * 17;
      if (!clearOfRoads(x, z, 3.5) || regionBlocked(x, z)) continue;
      if (kind === 0) tree(x, z, .85 + rnd(key + "s" + k) * .5, key + k); else palm(x, z, .9 + rnd(key + "p" + k) * .35, key + k);
    }
  };
  for (const p of MC_PARCELS) {
    if (p.id === 53) continue;
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (const [x, z] of p.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    if (!efSrcIn((x0 + x1) / 2, (z0 + z1) / 2)) continue;
    if (!taken.has(p.id)) {                                                                 // green belts
      for (let z = z0; z < z1; z += 8) for (let x = x0; x < x1; x += 8) {
        const px = x + rnd("gx" + p.id + x + z) * 8, pz = z + rnd("gz" + p.id + x + z) * 8;
        if (!michaelInParcel(p.id, px, pz) || !onLand(px, pz) || solids.some(([cx, cz, hw, hd]) => Math.abs(px - cx) < hw + 2 && Math.abs(pz - cz) < hd + 2)) continue;
        const r = rnd("gr" + p.id + x + z);
        if (r < .62) plant(px, pz, "eg" + p.id + x + z, 0); else if (r < .84) plant(px, pz, "ep" + p.id + x + z, 1);
      }
    }
    if (parkIds.has(p.id)) {                                                                // park fillers
      const step = p.id === 0 || p.id === 8 ? 11 : 8;
      for (let z = z0 + 3; z < z1 - 2; z += step) for (let x = x0 + 3; x < x1 - 2; x += step) {
        const jx = x + (rnd("fx" + p.id + x + z) - .5) * 5, jz = z + (rnd("fz" + p.id + x + z) - .5) * 5;
        if (!inPoly([jx, jz], p.poly) || !onLand(jx, jz) || !freeOfBuildings(jx, jz, 3) || rnd("fr" + p.id + x + z) < .55) continue;
        plant(jx, jz, "ef" + p.id + x + z, rnd("pf" + jx + jz) < .3 ? 1 : 0);
      }
    }
  }
  efClear();
}
function beach(f: Fr) {
  const w = f.sw, d = f.sd, [bx, bz] = f.at(0, 0);
  void bx; void bz;
  for (let i = 0; i < 16; i++) {
    const lx = -w / 2 + 5 + i * (w - 10) / 15, lz = (i % 3 - 1) * 3.2 + (rnd("bu" + i) - .5) * 2;
    f.cyl(lx, lz, .05, .05, 2.1, "#8f6f4a", PAVE, 5, false); f.cyl(lx, lz, 1.5, .1, .6, ["#e8e4d8", "#d94b3d", "#e5b343", "#3d8fd9"][i % 4]!, PAVE + 1.6, 10);
    f.box(lx + 1.3, lz + .9, .7, .18, 1.8, "#f0efe8", PAVE); f.box(lx - 1.3, lz + .9, .7, .18, 1.8, "#f0efe8", PAVE);
  }
  for (const lx of [-w * .32, w * .1]) { f.box(lx, -d / 2 + 2, 7, 3, 4.6, "#c9a36e", 0, "#7b5a2e"); f.box(lx, -d / 2 + 4.6, 7.4, .2, 1.6, "#e5b343", 2.8); }          // beach bars / changing cabins
  for (let i = 0; i < 4; i++) f.box(w * .38 + i * 1.8, -d / 2 + 3, 1.4, 2.2, 1.4, ["#d94b3d", "#3d8fd9", "#e5b343", "#4d9a58"][i]!, 0, "#e8e4d8");
  f.box(w * .25, 4, .2, 2.4, .2, "#cfcfc8", 0); f.box(w * .25 + 5, 4, .2, 2.4, .2, "#cfcfc8", 0); f.box(w * .25 + 2.5, 4, 5, 1, .08, "#f0f0f0", 1.3);       // volleyball net
  for (let i = 0; i < 12; i++) f.palm(-w / 2 + 4 + i * (w - 8) / 11, -d / 2 - 3.5 + (i % 2) * 1.4, 1 + rnd("bp" + i) * .35);
}
function island(f: Fr) {
  const w = f.sw, d = f.sd;
  f.slab(0, 0, w - 1, d - 1, "#7fae5f", GROUND + .01);
  for (let i = 0; i < 12; i++) f.palm((rnd("ip" + i) - .5) * w * 2.2, (rnd("iq" + i) - .5) * d * 2.8, 1 + rnd("ir" + i) * .4);
  for (let i = 0; i < 3; i++) { f.box(-w / 2 + 2 + i * 4.2, 1, 3.4, 2.2, 3, ["#e5d6a8", "#d9b88a", "#c9a56a"][i]!, 0, "#7b4d2e"); f.gable(-w / 2 + 2 + i * 4.2, 1, 3.4, 3, 1.3, "#a05a33", 2.2, .3); }
  const lh = f.at(w * .9, -d * .2); cyl(lh[0], PAVE, lh[1], 1.5, 1, 11, 10, hex("#f0efe8")); cyl(lh[0], PAVE + 5, lh[1], 1.3, 1.1, 2, 10, hex("#c0392b")); cyl(lh[0], PAVE + 11, lh[1], 1.3, 1.3, 1.4, 10, hex("#ffe48a")); cyl(lh[0], PAVE + 12.4, lh[1], 1.6, .1, 1.1, 10, hex("#c0392b"));
  f.box(0, -d * .1, 4.4, 2.6, 4.4, "#e8e0cc", 0, "#7b4d2e");  // gazebo/picnic hut
}
/** A straight low fence along x (horizontal) or z (vertical) between two points with optional gate gaps [centre, width]. */
function fenceRun(f: Fr, ax: number, az: number, bx: number, bz: number, gaps: [number, number][] = [], col = "#f1ede2") {
  const horiz = Math.abs(bz - az) < .01, a0 = horiz ? Math.min(ax, bx) : Math.min(az, bz), a1 = horiz ? Math.max(ax, bx) : Math.max(az, bz);
  const fixed = horiz ? az : ax, gs = gaps.map(([c, w]) => [c - w / 2, c + w / 2] as [number, number]).sort((p, q) => p[0] - q[0]);
  let cur = a0;
  const seg = (u0: number, u1: number) => { if (u1 - u0 < .05) return; const m = (u0 + u1) / 2, l = u1 - u0; if (horiz) f.box(m, fixed, l, .8, .14, col, 0, "#c9c4b6"); else f.box(fixed, m, .14, .8, l, col, 0, "#c9c4b6"); };
  for (const [g0, g1] of gs) { seg(cur, Math.max(cur, g0)); cur = Math.max(cur, g1); }
  seg(cur, a1);
  for (const u of [a0, a1, ...gs.flat()]) { if (horiz) f.box(u, fixed, .3, 1.25, .3, "#c9c4b6", 0); else f.box(fixed, u, .3, 1.05, .3, "#c9c4b6", 0); }
}
/** Gated compound: perimeter wall, guarded gate with a barrier, lawn, palm-lined entrance drive and lamps. */

/** Walled campus (University / Government House): lawn, perimeter wall, gate with guard house, lit drive, palms. */
function walledCompound(c: Compound) {
  if (c.id === "casino" || c.id === "airport") return;   // drawn entirely by casinoCompound() / airportCompound()
  const F = c.fence, G = c.gate, g0 = G.at - G.w / 2, g1 = G.at + G.w / 2, E = G.side === "E";
  const WALL = hex("#e6dfcd"), CAP = hex("#bdb5a2"), PIL = hex("#cfc7b3"), IRON = hex("#2b2f33");
  slab((F.x0 + F.x1) / 2, (F.z0 + F.z1) / 2, F.x1 - F.x0 - 1, F.z1 - F.z0 - 1, 0, GROUND + .012, c.id === "uni" ? "#6fa352" : "#78a85a");
  if (c.id === "gov" || c.id === "uni" || c.id === "court") return;   // lawn only; the gate, fence, drives, parking and planting are drawn by governmentHouse() / universityCampus()
  const run = (ax: number, az: number, bx: number, bz: number) => {
    const horiz = Math.abs(bz - az) < .01, len = horiz ? bx - ax : bz - az, cx = (ax + bx) / 2, cz = (az + bz) / 2;
    if (Math.abs(len) < .5) return;
    if (horiz) { box(cx, 0, cz, len, 2.9, .4, 0, WALL, CAP); box(cx, 2.9, cz, len, .55, .08, 0, IRON); }
    else { box(cx, 0, cz, .4, 2.9, len, 0, WALL, CAP); box(cx, 2.9, cz, .08, .55, len, 0, IRON); }
    const n = Math.max(1, Math.round(Math.abs(len) / 6));
    for (let i = 0; i <= n; i++) { const px = horiz ? ax + (bx - ax) * i / n : ax, pz = horiz ? az : az + (bz - az) * i / n; box(px, 0, pz, .7, 3.5, .7, 0, PIL, CAP); box(px, 3.5, pz, .9, .16, .9, 0, CAP); }
  };
  if (E) { run(F.x0, F.z0, F.x1, F.z0); run(F.x0, F.z1, F.x1, F.z1); run(F.x0, F.z0, F.x0, F.z1); run(F.x1, F.z0, F.x1, g0); run(F.x1, g1, F.x1, F.z1); }
  else { run(F.x0, F.z1, F.x1, F.z1); run(F.x0, F.z0, F.x0, F.z1); run(F.x1, F.z0, F.x1, F.z1); run(F.x0, F.z0, g0, F.z0); run(g1, F.z0, F.x1, F.z0); }
  // (u = metres inside the gate along the drive, v = sideways from the gate centre)
  const W = (u: number, v: number): [number, number] => E ? [F.x1 - u, G.at + v] : [G.at + v, F.z0 + u];
  const b = (u: number, v: number, y0: number, lu: number, h: number, lv: number, col: ReturnType<typeof hex>, top?: ReturnType<typeof hex>) => { const [x, z] = W(u, v); box(x, y0, z, E ? lu : lv, h, E ? lv : lu, 0, col, top); };
  for (const sv of [-1, 1]) { b(0, sv * G.w / 2, 0, 1.5, 5, 1.5, hex("#d7cfba"), CAP); b(0, sv * G.w / 2, 5, 1.9, .3, 1.9, CAP); const [x, z] = W(0, sv * G.w / 2); cyl(x, 5.3, z, .22, .22, .9, 8, hex("#fff2c2")); }
  b(0, 0, 4.3, .7, 1.1, G.w, hex(c.id === "uni" ? "#1f2f4a" : "#1f3a2c"), hex("#274a38"));
  b(.42, 0, 4.55, .08, .6, G.w * .55, hex("#e8d9a0"));
  for (const sg of [-1, 1]) { b(2.2, sg * (G.w / 2 - .6), 0, 4, 2.4, .12, IRON); b(2.2, sg * (G.w / 2 - .6), 2.4, 4, .12, .14, hex("#8a6d2f")); }
  b(6, -G.w / 2 - 2.6, 0, 4.4, 3, 3.4, hex("#d9d2bd"), hex("#3f4a52")); b(6, -G.w / 2 - 2.6, 3, 5.2, .3, 4.2, hex("#3f4a52"));
  b(8, 3.4, 0, .45, 1.1, .45, hex("#c0392b")); b(8, 3.4, 1.1, .12, 3.6, .12, hex("#f2f2f2"));
  for (let u = 10; u < 76; u += 14) for (const sv of [-1, 1]) {
    b(u, sv * 7.4, 0, .16, 5.2, .16, hex("#8f959a")); b(u, sv * 7.4, 5.2, .9, .18, .4, hex("#fff2c2"));
    const [px, pz] = W(u + 7, sv * 10.5); palm(px, pz, 1.2, String(c.id) + u + sv);
  }
  // scattered palms on the lawn, clear of roads and plots
  for (let k = 0; k < 70; k++) {
    const x = F.x0 + 8 + rnd(c.id + "x" + k) * (F.x1 - F.x0 - 16), z = F.z0 + 8 + rnd(c.id + "z" + k) * (F.z1 - F.z0 - 16);
    if (!clearOfRoads(x, z, 7)) continue;
    if (MICHAEL_LANDMARKS.some(l => Math.abs(x - l.cx) < Math.max(l.slotW, l.slotD) / 2 + 8 && Math.abs(z - l.cz) < Math.max(l.slotW, l.slotD) / 2 + 8)) continue;
    palm(x, z, .9 + rnd(c.id + "s" + k) * .5, c.id + "pp" + k);
  }
}
function estateCompound(f: Fr) {
  const F = ESTATE_FENCE, g0 = F.gateZ - F.gateW / 2, g1 = F.gateZ + F.gateW / 2;
  const WALL = hex("#e6dfcd"), CAP = hex("#bdb5a2"), PIL = hex("#cfc7b3"), IRON = hex("#2b2f33");
  // lawn over the whole compound (roads and plots sit on top)
  f.slab((F.x0 + F.x1) / 2 - f.l.cx, (F.z0 + F.z1) / 2 - f.l.cz, F.x1 - F.x0 - 1, F.z1 - F.z0 - 1, "#6fa352", GROUND + .012);
  const run = (ax: number, az: number, bx: number, bz: number) => {
    const horiz = Math.abs(bz - az) < .01, len = horiz ? bx - ax : bz - az, cx = (ax + bx) / 2, cz = (az + bz) / 2;
    if (horiz) { box(cx, 0, cz, len, 2.7, .4, 0, WALL, CAP); box(cx, 2.7, cz, len, .55, .08, 0, IRON); }
    else { box(cx, 0, cz, .4, 2.7, len, 0, WALL, CAP); box(cx, 2.7, cz, .08, .55, len, 0, IRON); }
    const n = Math.max(1, Math.round(Math.abs(len) / 6));
    for (let i = 0; i <= n; i++) { const px = horiz ? ax + (bx - ax) * i / n : ax, pz = horiz ? az : az + (bz - az) * i / n; box(px, 0, pz, .7, 3.3, .7, 0, PIL, CAP); box(px, 3.3, pz, .9, .16, .9, 0, CAP); }
  };
  run(F.x0, F.z0, F.x1, F.z0); run(F.x0, F.z1, F.x1, F.z1); run(F.x0, F.z0, F.x0, F.z1);
  run(F.x1, F.z0, F.x1, g0); run(F.x1, g1, F.x1, F.z1);
  // gate: tall pillars with lamps, an overhead beam with the estate sign, two open iron leaves
  for (const gz of [g0, g1]) { box(F.x1, 0, gz, 1.5, 5, 1.5, 0, hex("#d7cfba"), CAP); box(F.x1, 5, gz, 1.9, .3, 1.9, 0, CAP); cyl(F.x1, 5.3, gz, .22, .22, .9, 8, hex("#fff2c2")); }
  box(F.x1, 4.3, F.gateZ, .7, 1.1, F.gateW, 0, hex("#1f3a2c"), hex("#274a38"));
  box(F.x1 - .42, 4.55, F.gateZ, .08, .6, F.gateW * .55, 0, hex("#e8d9a0"));
  for (const sg of [-1, 1]) { const z0 = F.gateZ + sg * (F.gateW / 2 - .6); box(F.x1 - 2.2, 0, z0, 4, 2.4, .12, 0, IRON); box(F.x1 - 2.2, 2.4, z0, 4, .12, .14, 0, hex("#8a6d2f")); }
  // guard house and barrier arm (raised)
  const gh = [F.x1 - 6, g0 - 2.6] as const;
  box(gh[0], 0, gh[1], 4.4, 3, 3.4, 0, hex("#d9d2bd"), hex("#3f4a52")); box(gh[0], 3, gh[1], 5.2, .3, 4.2, 0, hex("#3f4a52"));
  box(gh[0] + 2.25, 1.1, gh[1], .08, 1.3, 2.4, 0, hex("#7fb4c4")); box(gh[0], 1.1, gh[1] + 1.75, 2.4, 1.3, .08, 0, hex("#7fb4c4"));
  box(F.x1 - 8, 0, F.gateZ + 3.4, .45, 1.1, .45, 0, hex("#c0392b")); box(F.x1 - 8, 1.1, F.gateZ + 3.4, .12, 3.6, .12, 0, hex("#f2f2f2"));
  // lamps and palms along the 60 m entrance drive
  for (let x = F.x1 - 10; x > F.x1 - 66; x -= 14) for (const sz of [-1, 1]) {
    const lz = F.gateZ + sz * 7.4; box(x, 0, lz, .16, 5.2, .16, 0, hex("#8f959a")); box(x, 5.2, lz, .9, .18, .4, 0, hex("#fff2c2"));
    palm(x - 7, F.gateZ + sz * 10.5, 1.2, "ep" + x + sz);
  }
}
function estates(f: Fr) {
  const ox = f.l.cx, oz = f.l.cz, G = ESTATE_GRID;
  if (f.l.model === "estates") {
    const X = (x: number) => x - ox, Z = (z: number) => z - oz;
    const zEnd = G.zStart + G.rows * G.rowPitch;
    estateCompound(f);
    // pavements along both sides of each street and the two link roads
    for (const sx of G.streets) for (const sd of [-1, 1]) f.slab(X(sx + sd * 4.2), Z(0), 2, 80, "#d6cfbd", PAVE);
    for (const rz of G.rings) for (const sd of [-1, 1]) f.slab(X(-150 + ESTATE_DX), Z(rz + sd * 4.2), 90, 2, "#d6cfbd", PAVE);
    michaelEstateHomes().forEach((h, i) => {
      const roadX = h.face === 1 ? h.x1 : h.x0, backX = h.face === 1 ? h.x0 : h.x1;
      // lawn
      f.slab(X((h.x0 + h.x1) / 2), Z((h.z0 + h.z1) / 2), h.x1 - h.x0 - .3, h.z1 - h.z0 - .3, i % 3 ? "#7fae60" : "#76a85a", GROUND + .03);
      // fence: back and both sides full, road side with a pedestrian gate and a driveway gate
      const gz = h.z, dz = h.z + 5.35;
      fenceRun(f, X(backX), Z(h.z0), X(backX), Z(h.z1));
      fenceRun(f, X(h.x0), Z(h.z0), X(h.x1), Z(h.z0));
      if (i % G.rows === G.rows - 1) fenceRun(f, X(h.x0), Z(h.z1), X(h.x1), Z(h.z1));
      fenceRun(f, X(roadX), Z(h.z0), X(roadX), Z(h.z1), [[gz, 1.6], [dz, 2.8]]);
      // yard: patio beside the door, hedge along the back fence, flower beds and a mailbox
      f.slab(X(h.x + h.face * 4.6), Z(gz - 3.1), 2.2, 2.2, "#cfc7b5", PAVE);
      f.box(X(backX + h.face * .7), Z((h.z0 + h.z1) / 2), .9, .7, h.z1 - h.z0 - 2.4, "#3f7d3f", 0);
      for (const sz of [-1, 1]) { f.box(X(roadX - h.face * .9), Z(gz + sz * 1.5), .7, .35, 1.2, "#5b4636", 0); f.box(X(roadX - h.face * .9), Z(gz + sz * 1.5), .5, .55, .9, i % 2 ? "#e0a3c4" : "#f2c14e", .35); }
      f.box(X(roadX - h.face * .5), Z(gz - 1.3), .3, 1, .3, "#4a525a", 0); f.box(X(roadX - h.face * .5), Z(gz - 1.3), .45, .3, .3, "#c0392b", 1);
      // little gate leaves
      f.box(X(roadX), Z(gz), .08, .9, 1.4, "#3b4a55", 0); f.box(X(roadX), Z(dz), .08, .8, 2.6, "#4a525a", 0);
      // walkway gate -> door, driveway gate -> garage side, both reaching the pavement
      const frontX = h.x + h.face * 4.05, mid = (frontX + roadX) / 2;
      f.slab(X(mid), Z(gz), Math.abs(roadX - frontX) + .2, 1.4, "#e1dbc9", PAVE);
      f.slab(X(h.x + h.face * 2), Z(dz), Math.abs(roadX - (h.x + h.face * 2)) + .2, 2.5, "#8d8f92", PAVE);
      f.slab(X(roadX + h.face * 1), Z(gz), 2, 1.4, "#e1dbc9", PAVE); f.slab(X(roadX + h.face * 1), Z(dz), 2, 2.5, "#8d8f92", PAVE);
      if (i % 2 === 0) f.tree(X(backX + h.face * 1.8), Z(h.z0 + 2.2), .6);
    });
    void zEnd;
  } else {
    // Residential Area: one straight street, "face me I face you" starter homes, no fences, driveway + walkway to each house
    const R = RES_STREET, X = (x: number) => x - ox, Z = (z: number) => z - oz;
    const len = 74;
    for (const sd of [-1, 1]) f.slab(X(-93), Z(R.z + sd * (R.w / 2 + .9)), len, 1.8, "#d6cfbd", PAVE);
    michaelStarterHomes().forEach((h, i) => {
      const north = h.yaw === 0, dir = north ? 1 : -1;
      const frontZ = h.z + dir * 3.75, edgeZ = R.z - dir * (R.w / 2 + 1.8), mid = (frontZ + edgeZ) / 2;
      f.slab(X(h.x), Z(mid), 1.3, Math.abs(edgeZ - frontZ) + .2, "#e1dbc9", PAVE);
      f.slab(X(h.x + 4.6), Z((h.z + edgeZ) / 2), 2.4, Math.abs(edgeZ - h.z) + .2, "#8d8f92", PAVE);
      f.slab(X(h.x), Z(h.z), 8.6, 8.6, "#7fae60", GROUND + .03);
      if (i % 2 === 0) f.tree(X(h.x - 4.4), Z(h.z - dir * 3.9), .6);
    });
  }
}
let HOUSES_DONE = false;
/** Houses: bungalow (gable + porch), villa (2 storey, balcony), duplex (two doors), flat block (flat roof, balconies, water tank). Each has a fenced yard and gate. */
/** Eastfield copy: move the drawing of the next item rigidly to its stretched place (and a few cm up, onto the mainland ground). */
const efSet = (x: number, z: number) => { const [dx, dz] = efShiftXZ(x, z); GSHIFT.x = dx; GSHIFT.z = dz; GSHIFT.y = .05; };
const efClear = () => { GSHIFT.x = 0; GSHIFT.z = 0; GSHIFT.y = 0; };
function houses(ef = false) {
  if (!ef) { if (HOUSES_DONE) return; HOUSES_DONE = true; }
  const walls = ["#e9dfc4", "#e3c7b0", "#cfd9c9", "#dbd2bd", "#e8c9bd", "#c9d6dc"], roofs = ["#9b4a35", "#7c6a58", "#a7552f", "#566370"], doors = ["#6b3a22", "#2f5d86", "#3f7a4f", "#8a2f2f"];
  for (const h of michaelHouses()) {
    if (ef) { if (!efSrcIn(h.x, h.z)) continue; efSet(h.x, h.z); }
    const wc = walls[h.tint]!, H = h.floors * 2.7, rc = roofs[h.roof]!, k = h.kind, key = "h" + h.x + h.z;
    box(h.x, 0, h.z, h.w, H, h.d, 0, hex(wc), hex(shadeHex(wc, .85)));
    windows(h.x, h.z, 0, h.w, h.d, h.floors, 0, key, true, false);
    const fz = h.z + h.d / 2;
    if (k === "flat") {
      box(h.x, H, h.z, h.w + .3, .35, h.d + .3, 0, hex("#c9c2b0"));                                           // parapet slab
      for (let f = 1; f < h.floors; f++) for (const sx of [-1, 1]) box(h.x + sx * h.w * .26, f * 2.7 - .1, fz + .5, h.w * .3, .12, 1.1, 0, hex("#d8d2c1"));  // balconies
      box(h.x + h.w * .25, H + .35, h.z - h.d * .2, 1.5, 1.8, 1.5, 0, hex("#4a6f8f"));                          // roof water tank
      cyl(h.x + h.w * .25, H + 2.15, h.z - h.d * .2, .8, .8, .3, 8, hex("#3f5d78"));
    } else {
      gable(h.x, H, h.z, h.w, h.d, 1.5 + h.floors * .25, 0, hex(rc), .35);
      if (k === "villa") box(h.x, 2.6, fz + .55, h.w * .6, .14, 1.1, 0, hex("#d8d2c1"));                         // first-floor balcony
      if (k === "duplex") box(h.x, 0, fz, .25, H, .08, 0, hex("#b9ae96"));                                       // party-wall line
      if (k === "bungalow") { box(h.x - h.w * .15, 0, fz + .65, h.w * .5, .2, 1.3, 0, hex("#d8d2c1")); box(h.x - h.w * .15, 2.2, fz + .65, h.w * .55, .14, 1.4, 0, hex(shadeHex(rc, 1.1))); }  // porch
    }
    box(h.x, .02, fz + .4, 1.1, .05, 1.4, 0, hex(doors[(h.tint + h.roof) % 4]!));                               // front door mat / door colour
    box(h.x, .1, fz + 1.7, h.w + 1.4, .12, 2.7, 0, hex("#d8d2c1"));                                           // paved front yard
    // compound wall with gate gap
    const wz = fz + 3.1, half = h.w / 2 + .7;
    box(h.x - half / 2 - .7, 0, wz, half - .7, 1, .18, 0, hex("#d4cdb8")); box(h.x + half / 2 + .7, 0, wz, half - .7, 1, .18, 0, hex("#d4cdb8"));
    box(h.x - .75, 0, wz, .3, 1.5, .3, 0, hex("#a89e86")); box(h.x + .75, 0, wz, .3, 1.5, .3, 0, hex("#a89e86")); box(h.x, .1, wz, 1.2, .9, .06, 0, hex("#3b4a55"));
    if (rnd("hc" + key) < (k === "flat" ? .8 : .4)) parkedCar(h.x + h.w / 2 - .9, fz + 1.8, Math.PI / 2, ["#d9d9d4", "#2f4f7a", "#c0392b", "#555"][Math.floor(rnd("hcc" + key) * 4)]!);
    if (rnd("ht" + key) < .55) tree(h.x - h.w / 2 - 1.1, fz + 1.4, .8, "ht" + key);
  }
  if (ef) efClear();
}
function park(f: Fr) {
  const w = f.sw, d = f.sd;
  f.slab(0, 0, w - 1, d - 1, "#6fae55", GROUND + .01);
  f.slab(0, 0, 2, d - 2, "#d6cfbd", PAVE); f.slab(0, 0, w - 2, 2, "#d6cfbd", PAVE);
  f.cyl(0, 0, 2.6, 2.6, .5, "#c9c3b2", PAVE, 16); f.cyl(0, 0, 1.9, 1.9, .55, "#5aa0b8", PAVE, 16); f.cyl(0, 0, .2, .15, 1.8, "#e5e2d8", PAVE + .5, 6);
  for (const [lx, lz] of [[-3, -4], [3, -4], [-3, 4], [3, 4]] as Vec[]) { f.box(lx, lz, 1.8, .45, .6, "#8b6a48", 0); f.box(lx, lz - .3, 1.8, .5, .12, "#8b6a48", .45); }
  f.box(-w * .3, -d * .3, 4, 3, 4, "#e5d6a8", 0, "#7b4d2e"); f.gable(-w * .3, -d * .3, 4, 4, 1.4, "#a05a33", 3, .3);
  for (let i = 0; i < 10; i++) f.tree((rnd("pk" + i) - .5) * (w - 3), (rnd("pl" + i) - .5) * (d - 3), .9 + rnd("pm" + i) * .4);
}
const FLOWERS = ["#e63b57", "#ffd23c", "#ff8fb8", "#f6f1e6", "#a96bff", "#ff7a2f", "#ff4fa0"];
/** One flower: thin stem and a small cup-shaped bloom. */
function bloom(x: number, y: number, z: number, col: string, s = 1) {
  cyl(x, y, z, .025 * s, .025 * s, .32 * s, 4, hex("#3f8a3c"), false);
  cyl(x, y + .3 * s, z, .04 * s, .17 * s, .13 * s, 6, hex(col), true, shade(hex(col), 1.18));
}
function flowerCluster(x: number, z: number, y: number, col: string, key: string) {
  for (let k = 0; k < 3; k++) {
    const a = rnd(key + "a" + k) * 6.283, d = .1 + rnd(key + "d" + k) * .3;
    bloom(x + Math.cos(a) * d, y, z + Math.sin(a) * d, rnd(key + "c" + k) < .2 ? FLOWERS[Math.floor(rnd(key + k) * FLOWERS.length)]! : col, .85 + rnd(key + "s" + k) * .4);
  }
}
function roundabout(f: Fr) {
  const c = f.at(0, 0), ST = 1.129, RX = 17.1, RZ = RX * ST;
  const P = (a: number, k: number, y: number): number[] => [c[0] + Math.cos(a) * RX * k, y, c[1] + Math.sin(a) * RZ * k];
  const N = 72, domeY = (k: number) => PAVE + .12 + (1 - k * k) * .42;
  for (let i = 0; i < N; i++) {
    const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2, g = chunkAt(c[0], c[1]);
    // paved apron + kerb, then a gently domed lawn in three smooth rings
    g.quad(P(a0, 1.07, PAVE + .01), P(a1, 1.07, PAVE + .01), P(a1, 1.0, PAVE + .01), P(a0, 1.0, PAVE + .01), hex("#cfc8b6"));
    g.quad(P(a0, 1.0, PAVE + .12), P(a1, 1.0, PAVE + .12), P(a1, 1.0, PAVE + .01), P(a0, 1.0, PAVE + .01), hex("#e2dccb"));
    g.quad(P(a0, 1.0, PAVE + .12), P(a1, 1.0, PAVE + .12), P(a1, .96, PAVE + .13), P(a0, .96, PAVE + .13), hex("#b9b2a0"));
    const ks = [.96, .78, .52, .0];
    for (let r = 0; r < 3; r++) {
      const ka = ks[r]!, kb = ks[r + 1]!, col = hex(r === 0 ? "#5b9a46" : r === 1 ? "#63a44c" : "#6aaa52");
      if (kb === 0) g.tri(P(a0, ka, domeY(ka)), P(a1, ka, domeY(ka)), [c[0], domeY(0), c[1]], col);
      else g.quad(P(a0, ka, domeY(ka)), P(a1, ka, domeY(ka)), P(a1, kb, domeY(kb)), P(a0, kb, domeY(kb)), col);
    }
    // soil beds under the flower rings
    for (const [k0, k1] of [[.60, .70], [.84, .93]] as [number, number][]) g.quad(P(a0, k1, domeY(k1) + .02), P(a1, k1, domeY(k1) + .02), P(a1, k0, domeY(k0) + .02), P(a0, k0, domeY(k0) + .02), hex("#5c4332"));
  }
  // flower rings on the island (two beds, banded colours)
  for (const [k, n] of [[.65, 58], [.885, 76]] as [number, number][]) for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, p = P(a, k, 0), band = Math.floor(a / (Math.PI * 2) * 12 + (k > .8 ? 3 : 0)) % FLOWERS.length;
    flowerCluster(p[0]!, p[2]!, domeY(k) + .03, FLOWERS[band]!, "rb" + k + i);
  }
  // low hedge segments between the flower rings
  for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * Math.PI * 2, p = P(a, .775, 0); box(p[0]!, domeY(.775), p[2]!, 1.6, .5, .55, -a - Math.PI / 2 + Math.PI, hex("#3f8a3c")); }
  // beautified surroundings: flower clusters on the open grass around the roundabout (trees are cleared here)
  for (let z = c[1] - 62; z <= c[1] + 62; z += 3.6) for (let x = c[0] - 58; x <= c[0] + 58; x += 3.6) {
    const e = Math.hypot(x - c[0], (z - c[1]) / ST); if (e < 29 || e > 56) continue;
    const jx = x + (rnd("sx" + x + z) - .5) * 2, jz = z + (rnd("sz" + x + z) - .5) * 2;
    if (rnd("sk" + x + z) < .5 || !onLand(jx, jz) || !clearOfRoads(jx, jz, 4.2) || !freeOfBuildings(jx, jz, 2.5)) continue;
    flowerCluster(jx, jz, GROUND + .01, FLOWERS[Math.floor((Math.atan2(jz - c[1], jx - c[0]) + 3.2) / 6.4 * 8 + e / 14) % FLOWERS.length]!, "sf" + jx + jz);
  }
  // ---- GRAND LANDMARK: white-and-gold tower rising out of a circular fountain basin (the water, jets, globe and MICHAEL CITY band are live, see RoundaboutExtras)
  const y0 = PAVE + .55, W = "#f3efe6", W2 = "#e4ded0", G = "#d1a845", G2 = "#f2cf6a";
  cyl(c[0], PAVE + .1, c[1], RBX.basinR + 1.7, RBX.basinR + 1.5, .55, 40, hex("#e8e2d2"));                      // stone apron
  cyl(c[0], y0, c[1], RBX.basinR + .8, RBX.basinR + .8, .75, 40, hex(W), true, hex(G));                          // basin wall, gold coping
  cyl(c[0], y0 + .75, c[1], RBX.basinR + .85, RBX.basinR + .85, .12, 40, hex(G2));
  cyl(c[0], y0 + .05, c[1], RBX.basinR, RBX.basinR, .5, 40, hex("#3aa6e6"), true, hex("#5cc4f5"));              // blue water (shimmer overlay is live)
  cyl(c[0], y0, c[1], 6.2, 5.6, 1.6, 28, hex(W));                                                               // inner stepped plinth
  cyl(c[0], y0 + 1.6, c[1], 5.8, 5.4, .3, 28, hex(G));
  cyl(c[0], y0 + 1.9, c[1], 5.2, 4.8, 1.2, 28, hex(W2));
  cyl(c[0], y0 + 3.1, c[1], 5.3, 5.3, .22, 28, hex(G2));
  // blue underwater lights ring + gold studs on the coping
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; cyl(c[0] + Math.cos(a) * (RBX.basinR - .5), y0 + .56, c[1] + Math.sin(a) * (RBX.basinR - .5), .22, .22, .06, 6, hex("#bfeaff"), true, hex("#e8f8ff")); }
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; cyl(c[0] + Math.cos(a) * (RBX.basinR + .85), y0 + .87, c[1] + Math.sin(a) * (RBX.basinR + .85), .16, .16, .32, 6, hex(G2)); }
  // hourglass body: tapered glass core, flaring up to the observation ring; ring bands in white and gold
  const T0 = y0 + 3.3;
  cyl(c[0], T0, c[1], 4.1, 2.5, 8, 24, hex("#7fb7d6"), false);
  cyl(c[0], T0 + 8, c[1], 2.5, 1.7, 9, 24, hex("#7fb7d6"), false);
  cyl(c[0], T0 + 17, c[1], 1.7, 3.3, 8, 24, hex("#7fb7d6"), false);
  cyl(c[0], T0 + 25, c[1], 3.3, 4.6, 4.2, 24, hex(W));
  for (const [y, r] of [[2.6, 3.2], [7.5, 2.55], [12.5, 1.9], [17, 2.05], [21, 2.9], [24.6, 3.9]] as [number, number][]) cyl(c[0], T0 + y, c[1], r + .35, r + .35, .3, 24, hex(y > 16 ? G : W));
  // gold structural legs: eight stacked segments that follow the hourglass curve
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2 + Math.PI / 8;
    for (const [ya, yb, r] of [[0, 4, 4.9], [4, 8, 4.0], [8, 12, 3.1], [12, 16, 2.5], [16, 20, 2.55], [20, 24, 3.2], [24, 28, 4.1]] as [number, number, number][])
      box(c[0] + Math.cos(a) * r, T0 + ya, c[1] + Math.sin(a) * r, .52, yb - ya + .05, .52, -a, hex(G), hex(G2));
  }
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; box(c[0] + Math.cos(a) * 5.6, y0 + 1.9, c[1] + Math.sin(a) * 5.6, 1.1, 1.0, 1.1, -a, hex(W)); }
  // OBSERVATION RING: big illuminated circular section
  const OB = T0 + 28.4;
  cyl(c[0], OB, c[1], 4.9, 6.2, .9, 28, hex(G));                                                                   // gold underside
  cyl(c[0], OB + .9, c[1], 6.2, 6.2, 2.5, 28, hex("#9fd2ee"), false);                                             // glass band
  for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; box(c[0] + Math.cos(a) * 6.25, OB + .9, c[1] + Math.sin(a) * 6.25, .22, 2.5, .22, -a, hex(G)); }
  cyl(c[0], OB + 3.4, c[1], 6.5, 6.5, .45, 28, hex(G), true, hex(G2));                                             // gold roof rim
  cyl(c[0], OB + 3.85, c[1], 5.8, 3.0, 1.1, 24, hex(W));                                                           // roof dome base
  cyl(c[0], OB + 4.95, c[1], 3.0, 1.2, 1.4, 20, hex(G2));
  // MICHAEL CITY sign drum (text is a live texture) on a slim gold neck, then the globe stand
  cyl(c[0], OB + 6.35, c[1], 1.2, 1.2, 1.3, 12, hex(G));
  cyl(c[0], OB + 7.6, c[1], 4.1, 4.1, 2.7, 28, hex("#14161c"), false);                                            // dark sign band
  cyl(c[0], OB + 7.45, c[1], 4.3, 4.3, .22, 28, hex(G), true, hex(G2)); cyl(c[0], OB + 10.3, c[1], 4.3, 4.3, .22, 28, hex(G), true, hex(G2));
  cyl(c[0], OB + 10.5, c[1], 1.0, .7, 1.6, 12, hex(G));                                                           // pedestal under the globe (globe = live)
  // ---- circular walking path and radial stone paths over the flower rings
  for (let i = 0; i < N; i++) {
    const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2, g = chunkAt(c[0], c[1]);
    g.quad(P(a0, .745, domeY(.745) + .035), P(a1, .745, domeY(.745) + .035), P(a1, .715, domeY(.715) + .035), P(a0, .715, domeY(.715) + .035), hex("#d9d2c0"));
  }
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4;
    for (let s = 0; s < 8; s++) { const kk = .58 + s * .052, p = P(a, kk, 0); box(p[0]!, domeY(kk) + .02, p[2]!, 1.5, .08, .55, -a, hex("#d9d2c0")); }
  }
  // palms and garden lights around the island
  for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * Math.PI * 2, p = P(a, .83, 0); palm(p[0]!, p[2]!, 1.25 + rnd("rbp" + i) * .25, "rbpalm" + i); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, p = P(a, .93, 0); cyl(p[0]!, domeY(.93), p[2]!, .05, .05, 1.2, 5, hex("#4a4a4a"), false); cyl(p[0]!, domeY(.93) + 1.2, p[2]!, .16, .12, .22, 6, hex("#ffe6a8"), true, hex("#fff3cf")); }
  // ---- ENTRANCE SIGN: premium stone foundation, dark panel, gold frame, pillars, crown, flower gardens, palms (the lettering is a live texture)
  const sx = c[0], sz = c[1] + RBX.signZ, SH = RBX.signHalf;
  box(sx, PAVE, sz, SH * 2 + 3, .7, 3.6, 0, hex("#d9d2c0"), hex("#e8e2d2"));
  box(sx, PAVE + .7, sz, SH * 2 + 1, .25, 2.6, 0, hex(G));
  box(sx, PAVE + .95, sz, SH * 2 - 3.4, 5.4, .7, 0, hex("#10131c"), hex("#222633"));
  box(sx, PAVE + .95, sz + .36, SH * 2 - 3.2, .22, .12, 0, hex(G)); box(sx, PAVE + 6.1, sz + .36, SH * 2 - 3.2, .22, .12, 0, hex(G));
  for (const s of [-1, 1]) {
    box(sx + s * (SH - 1.4), PAVE + .95, sz, 1.5, 6.6, 1.5, 0, hex("#e8e2d2"), hex(G)); box(sx + s * (SH - 1.4), PAVE + 7.55, sz, 1.8, .3, 1.8, 0, hex(G));
    cyl(sx + s * (SH - 1.4), PAVE + 7.85, sz, .55, .15, .9, 8, hex(G2), true, hex("#fff1b8"));
    box(sx + s * (SH - 3.2), PAVE + .95, sz, 1.0, 5.4, .8, 0, hex("#e8e2d2")); box(sx + s * (SH - 3.2), PAVE + .95, sz + .42, .18, 5.4, .12, 0, hex(G));
  }
  cyl(sx, PAVE + 6.4, sz, 1.4, .3, .8, 6, hex(G2), true, hex("#fff1b8")); for (const k of [-1, 0, 1]) cyl(sx + k * .8, PAVE + 7.2, sz, .22, .05, k ? .6 : 1.0, 5, hex(G2));   // crown
  for (const s of [-1, 1]) {
    box(sx + s * 5.2, PAVE + .7, sz + 2.3, 6, .5, 2.2, 0, hex("#3f8a3c")); box(sx + s * 5.2, PAVE + 1.1, sz + 2.3, 5.6, .12, 1.8, 0, hex(s > 0 ? "#ff8fb8" : "#a96bff"));
    for (let k = 0; k < 7; k++) flowerCluster(sx + s * (2.6 + k * .85), sz + 2.3, PAVE + 1.2, FLOWERS[(k + (s > 0 ? 2 : 0)) % FLOWERS.length]!, "es" + s + k);
    palm(sx + s * (SH + 1.2), sz - .6, 1.45, "esp" + s); palm(sx + s * (SH + 3.4), sz + 1.2, 1.3, "esq" + s); palm(sx + s * (SH - 5.5), sz - 1.9, 1.3, "esr" + s);
  }
  // long pool with jets (live) in front of the sign
  box(RBX.frontPool[0] + c[0], PAVE, c[1] + RBX.frontPool[1], 15.6, .55, 2.6, 0, hex("#e8e2d2"), hex(G));
  box(RBX.frontPool[0] + c[0], PAVE + .3, c[1] + RBX.frontPool[1], 14.8, .3, 1.8, 0, hex("#3aa6e6"), hex("#5cc4f5"));
  // ---- two secondary fountain gardens on the approach
  for (const [dx, dz] of RBX.fountains) {
    const fx = c[0] + dx, fz = c[1] + dz, R = RBX.fountainR;
    cyl(fx, PAVE, fz, R + 1.9, R + 1.9, .3, 28, hex("#d9d2c0"));
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, rr = R + 1.1; flowerCluster(fx + Math.cos(a) * rr, fz + Math.sin(a) * rr, PAVE + .32, FLOWERS[k % FLOWERS.length]!, "sf" + dx + k); }
    cyl(fx, PAVE + .3, fz, R + .4, R + .35, .7, 28, hex(W), true, hex(G)); cyl(fx, PAVE + .4, fz, R, R, .5, 28, hex("#3aa6e6"), true, hex("#5cc4f5"));
    cyl(fx, PAVE + .4, fz, .9, .7, 1.0, 12, hex(W)); cyl(fx, PAVE + 1.4, fz, .6, .6, .18, 12, hex(G));
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + .4; palm(fx + Math.cos(a) * (R + 3.0), fz + Math.sin(a) * (R + 3.0), 1.2, "sfp" + dx + k); }
  }

}

// ---------------------------------------------------------------------------------------------------
// filler parcels (parks, tree belts, plazas), coast palms
// ---------------------------------------------------------------------------------------------------
function fillers() {
  const parkIds = [7, 3, 1, 19, 21, 46, 33, 32, 9, 0, 6, 8, 41, 45];
  for (const pid of parkIds) {
    const p = MC_PARCELS.find(q => q.id === pid); if (!p) continue;
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (const [x, z] of p.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const step = pid === 0 || pid === 8 ? 11 : 8;
    for (let z = z0 + 3; z < z1 - 2; z += step) for (let x = x0 + 3; x < x1 - 2; x += step) {
      const jx = x + (rnd("fx" + pid + x + z) - .5) * 5, jz = z + (rnd("fz" + pid + x + z) - .5) * 5;
      if (!inPoly([jx, jz], p.poly) || !onLand(jx, jz) || !freeOfBuildings(jx, jz, 3) || rnd("fr" + pid + x + z) < .55) continue;
      if (!clearOfRoads(jx, jz, 3)) continue;
      if (rnd("pf" + jx + jz) < .3) palm(jx, jz, .9 + rnd("pz" + jx) * .4, "fp" + pid + x + z); else tree(jx, jz, .9 + rnd("tz" + jx) * .5, "ft" + pid + x + z);
    }
    if (pid === 7 || pid === 21) for (let x = x0 + 12; x < x1 - 8; x += 20) { const z = (z0 + z1) / 2; if (inPoly([x, z], p.poly)) { box(x, 0, z, 1.8, .45, .6, 0, hex("#8b6a48")); box(x, .45, z - .3, 1.8, .5, .12, 0, hex("#8b6a48")); } }
    if (pid === 33 || pid === 32) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; cyl(cx, GROUND, cz, 2.4, 2.4, .5, 14, hex("#cfc8b6")); cyl(cx, GROUND + .5, cz, 1.7, 1.7, .08, 14, hex("#5aa0b8")); }
  }
  // palms along the beaches (grass cells that touch sand)
  const grid = michaelGrid(), { cols, rows, cell } = MC_GRID;
  for (let r = 2; r < rows - 2; r += 2) for (let c = 2; c < cols - 2; c += 2) {
    if (grid[r * cols + c] !== 1) continue;
    if (grid[(r + 1) * cols + c] !== 2 && grid[(r - 1) * cols + c] !== 2 && grid[r * cols + c + 1] !== 2 && grid[r * cols + c - 1] !== 2) continue;
    if (rnd("cp" + r + "," + c) > .5) continue;
    const [x, z] = px2w((c + .5) * cell, (r + .5) * cell);
    if (!clearOfRoads(x, z, 2.5) || !freeOfBuildings(x, z, 2)) continue;
    palm(x, z, .95 + rnd("cps" + r + c) * .4, "cp" + r + c);
  }
}

// ---------------------------------------------------------------------------------------------------
let cache: MichaelChunk[] | null = null;
let LOT_CARS: { x: number; z: number; yaw: number; body: string }[] = [];
/** Cars parked in the building lots (drawn as imported car models by the scene). */
export function michaelLotCars() { buildMichaelCityGeo(); return LOT_CARS; }
let geoBusy = false;
/** One generator holds every build phase so the same code runs all at once (tests, tools) or in slices with progress (the game). */
function* buildSteps(): Generator<number, MichaelChunk[], void> {
  beginChunks();
  TREE_RULES.rb = michaelWorldPoint(808 / 15.36, 431 / 10.24); TREE_RULES.rbR = 62; TREE_RULES.keep = .42; TREE_RULES.skip = onRelief;
  SOLIDS = michaelSolids();
  HOUSES_DONE = false;
  const lotCars: { x: number; z: number; yaw: number; body: string }[] = []; PARK_CAPTURE.list = lotCars;
  yield .04; terrain();
  yield .12; roads();
  yield .28; houses();
  yield .36; blockBuildings();
  yield .5; greenBelts();
  let n = 0;
  for (const l of MICHAEL_LANDMARKS) { yield .55 + .25 * (n++ / MICHAEL_LANDMARKS.length); building(l); }
  for (const l of EF_SOURCE) { const [dx, dz] = efShiftOf(l); withShift(dx, dz, () => building(l), .05); }
  houses(true); blockBuildings(true); efGreenery();
  yield .8; buildIslands();
  yield .82; buildOasisIsland();
  yield .84; for (const c of COMPOUNDS) walledCompound(c);
  yield .9; buildVillage();
  for (const p of buildRegion(michaelClaimedLand)) yield .9 + p * .05;
  yield .95; fillers();
  TREE_RULES.rb = null; TREE_RULES.keep = 1; TREE_RULES.skip = null; PARK_CAPTURE.list = null; LOT_CARS = lotCars;
  cache = collectChunks();
  return cache;
}
export function michaelGeoReady() { return cache !== null; }
export function buildMichaelCityGeo(): MichaelChunk[] {
  if (cache) return cache;
  if (geoBusy) throw new Error("The city is still loading.");
  const g = buildSteps(); let r = g.next();
  while (!r.done) r = g.next();
  return r.value;
}
/** Builds the city in small slices so the screen stays responsive and can show progress (phones used to freeze for the whole build). */
export async function buildMichaelCityGeoAsync(onProgress?: (p: number) => void): Promise<MichaelChunk[]> {
  if (cache) return cache;
  if (geoBusy) { while (!cache) await new Promise(r => setTimeout(r, 50)); return cache; }
  geoBusy = true;
  try {
    const g = buildSteps(); let r = g.next();
    while (!r.done) { onProgress?.(r.value as number); await new Promise(res => setTimeout(res, 0)); r = g.next(); }
    return r.value as MichaelChunk[];
  } finally { geoBusy = false; }
}
export { michaelWorldPoint, michaelInParcel };
