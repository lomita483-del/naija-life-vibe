// Static geometry for Summit Island (mountain) and Ember Island (volcano): heightfield terrain, forests,
// hiking trails, shore paths, lookouts and boulders. Built into the same 64-unit chunks as the city.
import { chunkAt, box, cyl, hex, shade, type RGB } from "./geo";
import { rnd } from "./geom";
import {
  ISLANDS, ISLAND_TRAILS, estateD, estateHeight, COMPOUNDS, compoundD, compoundHeight, LAVA_R, islandD, islandHeight, islandSlope, flatness, distToTrails, shoreLoop, type Island, type Pt,
} from "./islands";

const mix = (a: RGB, b: RGB, t: number): RGB => { const k = Math.max(0, Math.min(1, t)); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const SAND = hex("#e6d3a0"), WET = hex("#cdbb8a"), GRASS = hex("#6aa84f"), GRASS2 = hex("#5a9a45"), FOREST = hex("#3f7d3a");
const ROCK = hex("#8a847b"), ROCK2 = hex("#6f6a63"), SNOW = hex("#f3f6f8");
const ASH = hex("#5a5451"), BASALT = hex("#3a3532"), RIM = hex("#2a2523"), LAVA = hex("#c8450f");

function colourAt(i: Island, x: number, z: number, h: number, slope: number, d: number): RGB {
  const patch = rnd("ic" + Math.floor(x / 9) + "," + Math.floor(z / 9));
  let c: RGB = mix(GRASS, GRASS2, patch);
  const r = Math.hypot(x - i.px, z - i.pz);
  if (i.id === "mountain") {
    c = mix(c, FOREST, sm(3, 16, h) * .85);
    c = mix(c, ROCK, Math.max(sm(26, 38, h), sm(.62, .95, slope)));
    c = mix(c, ROCK2, sm(.9, 1.3, slope) * .6);
    c = mix(c, SNOW, sm(43, 49, h + (patch - .5) * 4));
  } else {
    c = mix(c, FOREST, sm(2, 10, h) * (1 - sm(14, 22, h)) * .8);
    c = mix(c, ASH, sm(15, 26, h));
    c = mix(c, BASALT, Math.max(sm(30, 42, h), sm(.6, .9, slope)));
    c = mix(c, RIM, sm(46, 50, h));
    const ang = Math.atan2(z - i.pz, x - i.px), flow = Math.sin(ang * 7 + r * .02) > .9 && r > i.rim + 3 && r < i.R * .55;
    if (flow) c = mix(c, LAVA, .85);
    if (r < i.rim + 2) c = mix(c, BASALT, .9);
  }
  c = mix(c, WET, sm(.955, .985, d) * .8);
  c = mix(c, SAND, Math.max(sm(.9, .94, d), 1 - sm(.5, 1.6, h)) * (1 - sm(.1, .5, slope)));
  const k = .94 + rnd("ik" + Math.round(x / 4) + "," + Math.round(z / 4)) * .12;
  return [c[0] * k, c[1] * k, c[2] * k];
}

function heightfield(i: Island) {
  const step = 4, x0 = Math.floor((i.cx - i.rx * 1.12) / step) * step, z0 = Math.floor((i.cz - i.rz * 1.12) / step) * step;
  const nx = Math.ceil(i.rx * 2.24 / step), nz = Math.ceil(i.rz * 2.24 / step);
  const H = new Float32Array((nx + 1) * (nz + 1));
  for (let b = 0; b <= nz; b++) for (let a = 0; a <= nx; a++) H[b * (nx + 1) + a] = islandHeight(x0 + a * step, z0 + b * step) ?? -1.3;
  const at = (a: number, b: number) => H[b * (nx + 1) + a]!;
  for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) {
    const h00 = at(a, b), h10 = at(a + 1, b), h01 = at(a, b + 1), h11 = at(a + 1, b + 1);
    if (Math.max(h00, h10, h01, h11) < -1.2) continue;
    const xa = x0 + a * step, xb = xa + step, za = z0 + b * step, zb = za + step;
    const A = [xa, h00, za], B = [xa, h01, zb], C = [xb, h11, zb], D = [xb, h10, za];
    const col = (p: number[], q: number[], r: number[]): RGB => {
      const mx = (p[0]! + q[0]! + r[0]!) / 3, mz = (p[2]! + q[2]! + r[2]!) / 3, mh = (p[1]! + q[1]! + r[1]!) / 3;
      return colourAt(i, mx, mz, Math.max(0, mh), islandSlope(mx, mz), islandD(i, mx, mz));
    };
    const g = chunkAt((xa + xb) / 2, (za + zb) / 2);
    g.tri(A, B, C, col(A, B, C)); g.tri(A, C, D, col(A, C, D));
  }
}

export function pine(x: number, y: number, z: number, s: number, seed: string) {
  const cols = ["#2f6b3a", "#2a6034", "#376f3d", "#27583a"].map(hex), c = cols[Math.floor(rnd(seed + "c") * cols.length)]!;
  cyl(x, y, z, .2 * s, .32 * s, 2.4 * s, 5, hex("#5b4330"), false);
  for (let k = 0; k < 3; k++) cyl(x, y + (1.7 + k * 1.5) * s, z, (2.05 - k * .55) * s, .1 * s, 2.5 * s, 7, shade(c, 1 + k * .06), true);
}
export function palmI(x: number, y: number, z: number, s: number, seed: string) {
  const lean = (rnd(seed + "l") - .5) * 1.2, h = 5.6 * s;
  cyl(x, y, z, .22 * s, .14 * s, h, 5, hex("#7b5f42"), false);
  const tx = x + lean * .5, tz = z, g = chunkAt(x, z);
  for (let k = 0; k < 7; k++) {
    const a = k / 7 * Math.PI * 2, ex = tx + Math.cos(a) * 3.1 * s, ez = tz + Math.sin(a) * 3.1 * s, my = y + h + .5 * s;
    const mx = tx + Math.cos(a) * 1.6 * s, mz = tz + Math.sin(a) * 1.6 * s, px = -Math.sin(a) * .55 * s, pz = Math.cos(a) * .55 * s;
    const col = hex(k % 2 ? "#3f8a45" : "#357a3c");
    g.tri([tx, y + h, tz], [mx + px, my, mz + pz], [ex, y + h - .9 * s, ez], col); g.tri([tx, y + h, tz], [ex, y + h - .9 * s, ez], [mx - px, my, mz - pz], shade(col, .85));
    g.tri([tx, y + h, tz], [ex, y + h - .9 * s, ez], [mx + px, my, mz + pz], shade(col, .9)); g.tri([tx, y + h, tz], [mx - px, my, mz - pz], [ex, y + h - .9 * s, ez], shade(col, .8));
  }
}
export function bush(x: number, y: number, z: number, s: number, seed: string) {
  const cols = ["#3f7a3a", "#4a8a40", "#356b34"].map(hex), c = cols[Math.floor(rnd(seed + "c") * cols.length)]!;
  cyl(x, y, z, 1.25 * s, .55 * s, 1.15 * s, 6, c, true);
  cyl(x + .5 * s, y, z - .3 * s, .8 * s, .35 * s, .9 * s, 5, shade(c, 1.1), true);
}
/** The reclaimed land around the High Court is left as forest and bush: dense, with the compound, its approach road and a ring of building room kept clear. */
function courtForest() {
  const c = COMPOUNDS.find(k => k.id === "court"); if (!c) return;
  const F = c.fence, step = 5.4;
  for (let x = c.land.x0; x < c.land.x1; x += step) for (let z = c.land.z0; z < c.land.z1; z += step) {
    const seed = `cf${Math.round(x)}_${Math.round(z)}`;
    const tx = x + (rnd(seed + "x") - .5) * step * .9, tz = z + (rnd(seed + "z") - .5) * step * .9;
    if (Math.abs(tx) < 232 && Math.abs(tz) < 262) continue;                       // inside the city grid: not ours
    if (compoundD(tx, tz) > -9) continue;                                          // keep a clear beach
    if (tx > F.x0 - 12 && tx < F.x1 + 12 && tz > F.z0 - 12 && tz < F.z1 + 12) continue;   // the compound and its margin
    if (islandD(ISLANDS[0]!, tx, tz) < 1.12) continue;                             // clear of the mountain's own forest
    const r = rnd(seed + "k");
    if (r < .22) bush(tx, 0, tz, .8 + rnd(seed + "s") * .7, seed);
    else if (r < .36) palmI(tx, 0, tz, .95 + rnd(seed + "s") * .5, seed);
    else if (r < .85) pine(tx, 0, tz, 1.3 + rnd(seed + "s") * .95, seed);
  }
}
export function boulder(x: number, y: number, z: number, s: number, seed: string) {
  const g = chunkAt(x, z), col = mix(ROCK2, ROCK, rnd(seed + "b"));
  const top: number[] = [x + (rnd(seed + "t") - .5) * s * .4, y + s * .95, z];
  for (let k = 0; k < 6; k++) {
    const a0 = k / 6 * Math.PI * 2, a1 = (k + 1) / 6 * Math.PI * 2, r = s * (.9 + rnd(seed + k) * .35);
    const p0 = [x + Math.cos(a0) * r, y - .2, z + Math.sin(a0) * r * .8], p1 = [x + Math.cos(a1) * r, y - .2, z + Math.sin(a1) * r * .8];
    g.tri(p0, p1, top, shade(col, .8 + .3 * Math.cos(a0 - .8)));
    g.tri([x + Math.cos(a1) * r, y - .2, z + Math.sin(a1) * r * .8], [x + Math.cos(a0) * r, y - .2, z + Math.sin(a0) * r * .8], [x, y - .4, z], shade(col, .6));
  }
}

function forest(i: Island) {
  const step = 6.2, treeLine = i.id === "mountain" ? 34 : 22;
  for (let x = i.cx - i.rx; x < i.cx + i.rx; x += step) for (let z = i.cz - i.rz; z < i.cz + i.rz; z += step) {
    const seed = `${i.id}${Math.round(x)}_${Math.round(z)}`;
    const tx = x + (rnd(seed + "x") - .5) * step * .85, tz = z + (rnd(seed + "z") - .5) * step * .85;
    const d = islandD(i, tx, tz);
    if (d > .955) continue;
    const h = islandHeight(tx, tz) ?? 0;
    if (flatness(tx, tz) > .25 || distToTrails(tx, tz) < 3.2 || islandSlope(tx, tz) > .85) continue;
    const r = Math.hypot(tx - i.px, tz - i.pz);
    if (i.id === "volcano" && r < i.rim + 12) continue;
    const dens = .55 + .45 * Math.sin(tx * .05 + 1) * Math.cos(tz * .06);
    if (d > .8 && h < 3.2) { if (rnd(seed + "p") < .55) palmI(tx, h, tz, .95 + rnd(seed + "s") * .5, seed); continue; }
    if (h > treeLine || h < .6 || rnd(seed + "d") > dens) continue;
    const sc = (1.35 + rnd(seed + "s") * .9) * (1 - h / (treeLine * 2.2));
    if (i.id === "volcano" && h > 4 && rnd(seed + "m") < .5) palmI(tx, h, tz, .9 + rnd(seed + "q") * .4, seed); else pine(tx, h, tz, sc, seed);
  }
  // boulders on the rocky ground
  for (let k = 0; k < 140; k++) {
    const a = rnd(`${i.id}ba${k}`) * Math.PI * 2, rr = Math.sqrt(rnd(`${i.id}br${k}`)) * i.R * .9, bx = i.px + Math.cos(a) * rr, bz = i.pz + Math.sin(a) * rr;
    if (islandD(i, bx, bz) > .93 || flatness(bx, bz) > .05 || distToTrails(bx, bz) < 3) continue;
    const h = islandHeight(bx, bz) ?? 0;
    if (i.id === "volcano" && Math.hypot(bx - i.px, bz - i.pz) < LAVA_R + 3) continue;
    if (h > 14 || rnd(`${i.id}bk${k}`) < .35) boulder(bx, h, bz, .7 + rnd(`${i.id}bs${k}`) * 1.4, `${i.id}bo${k}`);
  }
}

/** A ribbon laid on the ground along a polyline. */
function ribbon(pts: Pt[], w: number, col: RGB, lift: number) {
  const dense: Pt[] = [];
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1]!, b = pts[k]!, n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.5));
    for (let q = 0; q < n; q++) dense.push([a[0] + (b[0] - a[0]) * q / n, a[1] + (b[1] - a[1]) * q / n]);
  }
  dense.push(pts[pts.length - 1]!);
  const L: number[][] = [], R: number[][] = [];
  dense.forEach((p, k) => {
    const a = dense[Math.max(0, k - 1)]!, b = dense[Math.min(dense.length - 1, k + 1)]!, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
    const lx = p[0] + nx * w / 2, lz = p[1] + nz * w / 2, rx = p[0] - nx * w / 2, rz = p[1] - nz * w / 2;
    L.push([lx, Math.max(.03, islandHeight(lx, lz) ?? 0) + lift, lz]); R.push([rx, Math.max(.03, islandHeight(rx, rz) ?? 0) + lift, rz]);
  });
  for (let k = 1; k < L.length; k++) {
    if (islandD(ISLANDS[0]!, L[k]![0]!, L[k]![2]!) > .98 && islandD(ISLANDS[1]!, L[k]![0]!, L[k]![2]!) > .98) continue;
    chunkAt(L[k]![0]!, L[k]![2]!).quad(L[k - 1]!, L[k]!, R[k]!, R[k - 1]!, col);
  }
}
function post(x: number, z: number, y: number, col = "#7a5a38") { cyl(x, y, z, .12, .12, 1.5, 5, hex(col), true); box(x, y + 1.15, z, .7, .3, .08, 0, hex("#e8e0c8")); }

function features(i: Island) {
  // trail with wooden waymarks, shoreline bike path
  const trail = ISLAND_TRAILS.find(t => t.island.id === i.id)!.pts;
  ribbon(trail, 2.4, hex("#b39a68"), .09);
  for (let k = 6; k < trail.length; k += 9) { const p = trail[k]!; post(p[0] + 1.8, p[1], islandHeight(p[0] + 1.8, p[1]) ?? 0); }
  ribbon(shoreLoop(i), 3.2, hex("#c7bca2"), .07);
  // summit / rim lookout
  const end = trail[trail.length - 1]!, ey = islandHeight(end[0], end[1]) ?? 0;
  const lx = i.id === "mountain" ? i.px : end[0], lz = i.id === "mountain" ? i.pz : end[1], ly = islandHeight(lx, lz) ?? ey;
  box(lx, ly - .3, lz, 7.5, .6, 7.5, 0, hex("#8d6b45"), hex("#a98558"));
  for (const [dx, dz, w, d] of [[-3.6, 0, .14, 7.4], [3.6, 0, .14, 7.4], [0, -3.6, 7.4, .14]] as const) box(lx + dx, ly + .3, lz + dz, w, 1.0, d, 0, hex("#6e4f2e"));
  cyl(lx, ly + .3, lz + 1, .09, .07, 6, 5, hex("#d8dce0"), false);
  box(lx + .9, ly + 5.2, lz + 1, 1.6, .9, .06, 0, hex(i.id === "mountain" ? "#2e7d32" : "#e4572e"));
  // trailhead hut and notice board beside the island road end
  const th: Pt = i.id === "mountain" ? [452, -55] : [332, 337];
  const hy = islandHeight(th[0], th[1]) ?? 0;
  box(th[0], hy, th[1], 6.5, 3, 4.5, 0, hex("#caa77a"), hex("#7b4d2e"));
  box(th[0], hy + 3, th[1], 7.4, .35, 5.4, 0, hex("#8b3a2a"));
  box(th[0], hy + 1.1, th[1] + 2.28, 1.1, 2.1, .1, 0, hex("#5b3b22"));
  box(th[0] + 5, hy, th[1] + 1.5, .12, 1.8, 2.8, 0, hex("#7a5a38"));
  box(th[0] + 5.06, hy + 1, th[1] + 1.5, .06, 1.1, 2.3, 0, hex("#efe7cf"));
}

/** Reclaimed land for The Estates: compound plus the causeway that joins it to the city (city grid owns x > -230). */
function estateLand() {
  const step = 3;
  for (let x = -504; x < -229; x += step) for (let z = -96; z < 104; z += step) {
    const cx = x + step / 2, cz = z + step / 2, d = estateD(cx, cz);
    if (d > 3.5) continue;
    const h = (a: number, b: number) => estateHeight(a, b);
    const A = [x, h(x, z), z], B = [x, h(x, z + step), z + step], C = [x + step, h(x + step, z + step), z + step], D = [x + step, h(x + step, z), z];
    const sand = d > -3 && d < 1.8;
    const col = sand ? hex(rnd("es" + x + z) < .5 ? "#e2cf9e" : "#dcc795") : hex(rnd("eg" + Math.floor(x / 15) + "," + Math.floor(z / 15)) < .5 ? "#69a24c" : "#72a851");
    const g = chunkAt(cx, cz); g.tri(A, B, C, col); g.tri(A, C, D, col);
  }
}
/** Reclaimed land for the University and Government House: only cells outside the city grid (the grid draws the rest). */
function compoundLand() {
  const step = 3;
  for (const c of COMPOUNDS) {
    const L = c.land, C = c.causeway, x0 = Math.min(L.x0, C.x0) - 6, x1 = Math.max(L.x1, C.x1) + 6, z0 = Math.min(L.z0, C.z0) - 6, z1 = Math.max(L.z1, C.z1) + 6;
    for (let x = Math.floor(x0 / step) * step; x < x1; x += step) for (let z = Math.floor(z0 / step) * step; z < z1; z += step) {
      const cx = x + step / 2, cz = z + step / 2;
      if (Math.abs(cx) < 228 && Math.abs(cz) < 259) continue;
      const d = compoundD(cx, cz);
      if (d > 3.5) continue;
      if (c.id === "court" && islandD(ISLANDS[0]!, cx, cz) < 1.0) continue;   // the mountain draws its own ground where the two lands meet
      const h = (a: number, b: number) => compoundHeight(a, b);
      const A = [x, h(x, z), z], B = [x, h(x, z + step), z + step], Cc = [x + step, h(x + step, z + step), z + step], D = [x + step, h(x + step, z), z];
      const sand = d > -3 && d < 1.8;
      const col = sand ? hex(rnd("cs" + x + z) < .5 ? "#e2cf9e" : "#dcc795") : hex(rnd("cg" + Math.floor(x / 15) + "," + Math.floor(z / 15)) < .5 ? "#69a24c" : "#72a851");
      const g = chunkAt(cx, cz); g.tri(A, B, Cc, col); g.tri(A, Cc, D, col);
    }
  }
}
export function buildIslands() {
  estateLand();
  compoundLand();
  courtForest();
  for (const i of ISLANDS) { heightfield(i); forest(i); features(i); }
}
