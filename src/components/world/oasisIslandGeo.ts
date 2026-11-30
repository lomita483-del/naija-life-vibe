// Static geometry for OASIS ISLAND. Build order follows the brief: terrain -> roads & paths -> penthouse & watchtower -> landscaping.
import { chunkAt, box, cyl, disc, hex, shade, parkedCar, type RGB } from "./geo";
import { rnd } from "./geom";
import { palmI, bush, boulder } from "./islandsGeo";
import * as O from "./oasisIsland";

const { OASIS, OASIS_STYLE: S } = O;
const mix = (a: RGB, b: RGB, t: number): RGB => { const k = Math.max(0, Math.min(1, t)); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gy = (a: number, b: number) => O.oasisHeight(OASIS.cx + a, OASIS.cz + b) ?? 0;
/** Box in island-local coordinates: (a, b) centre, y0 bottom, w along a, d along b. */
const B = (a: number, b: number, y0: number, w: number, h: number, d: number, col: string, top?: string, yaw = 0) => box(OASIS.cx + a, y0, OASIS.cz + b, w, h, d, yaw, hex(col), top ? hex(top) : undefined);
const C = (a: number, b: number, y0: number, r0: number, r1: number, h: number, col: string, seg = 10, cap = true) => cyl(OASIS.cx + a, y0, OASIS.cz + b, r0, r1, h, seg, hex(col), cap);
const Y0 = O.PLATEAU_Y;

// ------------------------------------------------------------------------------------------------ 1. TERRAIN
const SAND = hex("#e6d3a0"), WET = hex("#cdbb8a"), SEABED = hex("#d9c897"), GRASS = hex("#6aa84f"), GRASS2 = hex("#5a9a45"), LAWN = hex("#5fae48"), ROCK = hex("#8a847b"), ROCK2 = hex("#6f6a63"), DRY = hex("#8fb15a");
function terrain() {
  const step = 3, x0 = Math.floor((OASIS.cx - OASIS.rx * 1.14) / step) * step, z0 = Math.floor((OASIS.cz - OASIS.rz * 1.14) / step) * step;
  const nx = Math.ceil(OASIS.rx * 2.28 / step), nz = Math.ceil(OASIS.rz * 2.28 / step);
  const H = new Float32Array((nx + 1) * (nz + 1));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) H[j * (nx + 1) + i] = O.oasisHeight(x0 + i * step, z0 + j * step) ?? -1.3;
  const at = (i: number, j: number) => H[j * (nx + 1) + i]!;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const xa = x0 + i * step, za = z0 + j * step, xb = xa + step, zb = za + step, mx = (xa + xb) / 2, mz = (za + zb) / 2;
    const d = O.oasisD(mx, mz); if (d > 1.1) continue;
    const h00 = at(i, j), h10 = at(i + 1, j), h01 = at(i, j + 1), h11 = at(i + 1, j + 1);
    const A = [xa, h00, za], Bq = [xa, h01, zb], Cq = [xb, h11, zb], D = [xb, h10, za];
    const colOf = (p: number[], q: number[], r: number[]): RGB => {
      const x = (p[0]! + q[0]! + r[0]!) / 3, z = (p[2]! + q[2]! + r[2]!) / 3, h = (p[1]! + q[1]! + r[1]!) / 3;
      const slope = Math.hypot(Math.max(h00, h01, h10, h11) - Math.min(h00, h01, h10, h11)) / step;
      const a = x - OASIS.cx, b = z - OASIS.cz, dd = O.oasisD(x, z), onTop = Math.hypot((a - O.HILL.a) / O.HILL.pa, (b - O.HILL.b) / O.HILL.pb) < 1.04;
      const patch = rnd("oc" + Math.floor(x / 8) + "," + Math.floor(z / 8));
      let c: RGB = mix(GRASS, GRASS2, patch);
      if (onTop) c = mix(c, LAWN, .8);
      c = mix(c, DRY, sm(.78, .9, dd) * .5 * patch);
      c = mix(c, ROCK, Math.max(sm(.55, .9, slope), sm(5.2, 7.2, h) * .6));
      c = mix(c, ROCK2, sm(.95, 1.5, slope) * .7);
      c = mix(c, WET, sm(.2, -.1, h) * .9);
      c = mix(c, SAND, (1 - sm(.35, 1.6, h)) * (1 - sm(.3, .8, slope)));
      c = mix(c, SEABED, sm(-.25, -.7, h));
      const k = .95 + rnd("ok" + Math.round(x / 3) + "," + Math.round(z / 3)) * .1;
      return [c[0] * k, c[1] * k, c[2] * k];
    };
    if (Math.max(h00, h10, h01, h11) < -1.25 && d > 1.04) continue;
    const g = chunkAt(mx, mz); g.tri(A, Bq, Cq, colOf(A, Bq, Cq)); g.tri(A, Cq, D, colOf(A, Cq, D));
  }
}

// ------------------------------------------------------------------------------------------------ 2. ROADS & PATHS
function ribbon(pts: Pt3[], w: number, col: RGB, lift: number, dashed?: RGB) {
  const dense: [number, number][] = [];
  for (let k = 1; k < pts.length; k++) { const p = pts[k - 1]!, q = pts[k]!, n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2.2)); for (let s = 0; s < n; s++) dense.push([p[0] + (q[0] - p[0]) * s / n, p[1] + (q[1] - p[1]) * s / n]); }
  dense.push([pts[pts.length - 1]![0], pts[pts.length - 1]![1]]);
  const Lr: number[][] = [], Rr: number[][] = [], T: [number, number][] = [];
  dense.forEach((p, k) => {
    const a = dense[Math.max(0, k - 1)]!, b = dense[Math.min(dense.length - 1, k + 1)]!, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
    T.push([dx / l, dz / l]);
    const lx = p[0] + nx * w / 2, lz = p[1] + nz * w / 2, rx = p[0] - nx * w / 2, rz = p[1] - nz * w / 2;
    Lr.push([OASIS.cx + lx, gy(lx, lz) + lift, OASIS.cz + lz]); Rr.push([OASIS.cx + rx, gy(rx, rz) + lift, OASIS.cz + rz]);
  });
  for (let k = 1; k < Lr.length; k++) chunkAt(Lr[k]![0]!, Lr[k]![2]!).quad(Lr[k - 1]!, Lr[k]!, Rr[k]!, Rr[k - 1]!, col);
  if (dashed) {
    let acc = 0;
    for (let k = 1; k < dense.length; k++) {
      const p = dense[k - 1]!, q = dense[k]!, sl = Math.hypot(q[0] - p[0], q[1] - p[1]); acc += sl;
      if (acc % 7.5 > 3.2) continue;
      const nx = -T[k]![1] * .11, nz = T[k]![0] * .11, y = (gy(p[0], p[1]) + gy(q[0], q[1])) / 2 + lift + .035;
      chunkAt(OASIS.cx + p[0], OASIS.cz + p[1]).quad([OASIS.cx + p[0] + nx, y, OASIS.cz + p[1] + nz], [OASIS.cx + q[0] + nx, y, OASIS.cz + q[1] + nz], [OASIS.cx + q[0] - nx, y, OASIS.cz + q[1] - nz], [OASIS.cx + p[0] - nx, y, OASIS.cz + p[1] - nz], dashed);
    }
  }
}
type Pt3 = [number, number, number];
const ASPHALT = hex("#3a3c40"), PAVER = hex("#cfc6b0"), STONE = hex("#bdb5a3"), LINE = hex("#ece7d6");
function slabPad(a: number, b: number, hw: number, hd: number, y: number, col: string, round = false) {
  const g = chunkAt(OASIS.cx + a, OASIS.cz + b), c = hex(col);
  if (round) { disc(OASIS.cx + a, y, OASIS.cz + b, hw, 28, c); return; }
  g.quad([OASIS.cx + a - hw, y, OASIS.cz + b - hd], [OASIS.cx + a - hw, y, OASIS.cz + b + hd], [OASIS.cx + a + hw, y, OASIS.cz + b + hd], [OASIS.cx + a + hw, y, OASIS.cz + b - hd], c);
}
function roads() {
  for (const r of O.OASIS_ROADS) {
    if (r.kind === "path") ribbon(r.pts, r.w, STONE, .07);
    else if (r.kind === "drive") { ribbon(r.pts, r.w, PAVER, .08); }
    else ribbon(r.pts, r.w, ASPHALT, .07, LINE);
  }
  const lift = .09;
  // gate plaza, parking, helipad, dock pad, recreation court: each sits on its own flat pad
  slabPad(-172, 12, 24, 15, O.GATE_Y + .06, "#4a4c50");
  slabPad(-98, 70, 26, 15, O.LAWN_Y + lift, "#44464a");
  for (let k = -9; k <= 9; k++) B(-98 + k * 2.7, 74, O.LAWN_Y + lift, .12, .02, 7, "#ece7d6");
  for (let k = -9; k <= 9; k++) B(-98 + k * 2.7, 62, O.LAWN_Y + lift, .12, .02, 7, "#ece7d6");
  slabPad(O.HELIPAD.a, O.HELIPAD.b, 15, 0, O.LAWN_Y + lift, "#33363a", true);
  disc(OASIS.cx + O.HELIPAD.a, O.LAWN_Y + lift + .02, OASIS.cz + O.HELIPAD.b, 12.4, 36, hex("#f2efe4")); disc(OASIS.cx + O.HELIPAD.a, O.LAWN_Y + lift + .04, OASIS.cz + O.HELIPAD.b, 11.8, 36, hex("#2d3034"));
  for (const [dx, dz, w, d] of [[-2.2, 0, 1, 7], [2.2, 0, 1, 7], [0, 0, 4.4, 1]] as const) B(O.HELIPAD.a + dx, O.HELIPAD.b + dz, O.LAWN_Y + lift + .05, w, .02, d, "#f5f2e8");
  slabPad(68, 158, 11, 9, 1.1 + .06, "#b9b2a2");
  slabPad(-40, 30, 22, 12, O.LAWN_Y + lift, "#5b8c5a");                                       // recreation court (green sports surface)
  B(-40, 30, O.LAWN_Y + lift + .01, 44, .02, .2, "#f2efe4"); B(-40, 30, O.LAWN_Y + lift + .01, .2, .02, 24, "#f2efe4");
  disc(OASIS.cx - 40, O.LAWN_Y + lift + .02, OASIS.cz + 30, 3.4, 20, hex("#f2efe4")); disc(OASIS.cx - 40, O.LAWN_Y + lift + .03, OASIS.cz + 30, 3.1, 20, hex("#5b8c5a"));
}

// ------------------------------------------------------------------------------------------------ 3a. GATE, FENCE, CHECKPOINT
function fenceAt(theta: number) {
  const ca = Math.cos(theta), sa = Math.sin(theta); let lo = 20, hi = OASIS.rx * 1.3;
  for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (O.oasisD(OASIS.cx + ca * m, OASIS.cz + sa * m * OASIS.rz / OASIS.rx) < O.FENCE_N) lo = m; else hi = m; }
  const r = (lo + hi) / 2; return [ca * r, sa * r * OASIS.rz / OASIS.rx] as [number, number];
}
function fence() {
  const N = 330, pts: [number, number][] = [];
  for (let k = 0; k <= N; k++) pts.push(fenceAt(k / N * Math.PI * 2));
  for (let k = 1; k <= N; k++) {
    const p = pts[k - 1]!, q = pts[k]!, mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
    if (O.fenceGap(mx, mz) || O.fenceGap(p[0], p[1]) || O.fenceGap(q[0], q[1])) continue;
    const dx = q[0] - p[0], dz = q[1] - p[1], len = Math.hypot(dx, dz), yaw = -Math.atan2(dz, dx), y = Math.min(gy(p[0], p[1]), gy(q[0], q[1]));
    B(mx, mz, y, len + .05, .55, .45, "#c9c1ae", "#d8d0bd", yaw);                                // stone plinth
    for (const [yy, hh] of [[.62, .07], [1.1, .07], [1.6, .07]] as const) B(mx, mz, y + yy, len + .02, hh, .08, "#1a1c1f", undefined, yaw);   // black iron rails
    if (k % 3 === 0) B(q[0], q[1], y, .55, 2.0, .55, "#d8d0bd", "#bfb7a3");                       // stone post
    if (k % 6 === 0) B(q[0], q[1], y + 2.0, .35, .28, .35, "#fff0c0");                            // post lamp
  }
}
function gate() {
  const y = O.GATE_Y + .06;
  // stone gate pillars with lamps and open black-and-gold iron leaves
  for (const b of [2.5, 21.5]) { B(-150, b, y, 2.2, 5.6, 2.2, "#d8d0bd", "#bfb7a3"); B(-150, b, y + 5.6, 2.8, .4, 2.8, "#b3aa95"); B(-150, b, y + 6, .5, .5, .5, "#ffe9a8"); B(-150, b, y + .9, 1.5, .9, .08, "#c9a24b"); }
  B(-150, 12, y + 5.2, 19, .35, .5, "#2c2f33"); B(-150, 12, y + 5.55, 19, .25, .4, "#c9a24b");   // header beam with gold trim
  B(-147, .9, y, 6.2, 2.8, .12, "#15171a", "#c9a24b", .35); B(-147, 23.1, y, 6.2, 2.8, .12, "#15171a", "#c9a24b", -.35);
  // vehicle inspection canopy over the lanes, barrier arms, bollards
  for (const b of [2.2, 21.8]) for (const a of [-140, -125]) B(a, b, y, .5, 5, .5, "#2c2f33");
  B(-132.5, 12, y + 5, 18, .4, 21, "#2c2f33", "#3a3d42"); B(-132.5, 12, y + 4.9, 17.6, .1, 20.6, "#a67c52");
  for (const [a, b, dir] of [[-136, 7.8, 1], [-136, 16.2, -1]] as const) { B(a, b + dir * 1.2, y, .5, 1.1, .5, "#2c2f33"); B(a, b, y + 1, .18, .18, 4.2, "#ece7d6"); B(a, b + dir * 1.2, y + 1.02, .2, .2, 1.2, "#c0392b"); }
  // guard house + pedestrian gate
  const G = O.GUARD; B(G.a, G.b, y + .0, G.w, 3.2, G.d, S.cream, S.stone); B(G.a, G.b, y + 3.2, G.w + 1, .35, G.d + 1, S.charcoal);
  B(G.a - G.w / 2 - .02, G.b, y + 1.0, .1, 1.5, G.d - 1, S.glassDark); B(G.a, G.b - G.d / 2 - .02, y + 1.0, G.w - 1, 1.4, .1, S.glass);
  B(-150, 26, y, 1.6, 2.2, .12, "#15171a", "#c9a24b");                                           // pedestrian door
  // staff / security building
  const T = O.STAFF; B(T.a, T.b, O.LAWN_Y + .05, T.w, 3.8, T.d, S.cream, S.stone); B(T.a, T.b, O.LAWN_Y + 3.85, T.w + .8, .4, T.d + .8, S.charcoal);
  for (let k = -3; k <= 3; k++) B(T.a + k * 2, T.b + T.d / 2 + .02, O.LAWN_Y + 1.1, 1.2, 1.6, .1, S.glass);
  B(T.a, T.b + T.d / 2 + .03, O.LAWN_Y + .05, 1.3, 2.2, .1, "#15171a");
}

// ------------------------------------------------------------------------------------------------ 3b. PENTHOUSE
function glassBay(a: number, b0: number, b1: number, y: number, h: number, facing: "w" | "e" | "n" | "s", per = 5.5) {
  const n = Math.max(1, Math.round(Math.abs(b1 - b0) / per)), step = (b1 - b0) / n;
  for (let k = 0; k < n; k++) {
    const m = b0 + step * (k + .5);
    if (facing === "w" || facing === "e") { B(a, m, y, .16, h, step - .5, S.glass); B(a, b0 + step * k, y, .3, h + .1, .32, S.charcoal); }
    else { B(m, a, y, step - .5, h, .16, S.glass); B(b0 + step * k, a, y, .32, h + .1, .3, S.charcoal); }
  }
  if (facing === "w" || facing === "e") B(a, (b0 + b1) / 2, y + h, .34, .1, b1 - b0 + .3, S.charcoal); else B((b0 + b1) / 2, a, y + h, b1 - b0 + .3, .1, .34, S.charcoal);
}
function railing(a0: number, b0: number, a1: number, b1: number, y: number) {
  const len = Math.hypot(a1 - a0, b1 - b0), yaw = -Math.atan2(b1 - b0, a1 - a0);
  B((a0 + a1) / 2, (b0 + b1) / 2, y, len, 1.05, .07, "#9cc3d0", undefined, yaw); B((a0 + a1) / 2, (b0 + b1) / 2, y + 1.05, len, .07, .12, "#2c2f33", undefined, yaw);
}
function penthouse() {
  const M = O.MANSION, a0 = M.a - M.w / 2, a1 = M.a + M.w / 2, y = Y0;
  B(M.a, M.b, y - .1, M.w + 8, .7, M.d + 8, S.stone, "#e1d9c6");                                    // podium / terrace plinth
  // ground floor (lobby level)
  const g0 = y + .6, F1 = 4.5; B(M.a, M.b, g0, M.w, F1, M.d - 6, S.cream, "#d8cfbb");
  glassBay(a0 - .08, -48, 24, g0 + .5, 3.5, "w", 6); glassBay(a1 + .08, -48, 24, g0 + .5, 3.5, "e", 6);
  glassBay(-52.5, a0 + 3, a1 - 3, g0 + .5, 3.5, "n", 6); glassBay(30.5, a0 + 3, a1 - 3, g0 + .5, 3.5, "s", 6);
  // double-height glazed lobby bay with gold frames, canopy and entrance steps
  B(a0 - 3, O.MANSION.b, g0, 6, 8.8, 22, S.glassDark); for (const k of [-11, -5.5, 0, 5.5, 11]) B(a0 - 6.05, O.MANSION.b + k, g0, .3, 8.9, .3, S.gold);
  B(a0 - 6.1, O.MANSION.b, g0, .2, 3.1, 2.8, S.black); B(a0 - 6.2, O.MANSION.b - 1.4, g0 + 1.1, .08, .9, .1, S.gold); B(a0 - 6.2, O.MANSION.b + 1.4, g0 + 1.1, .08, .9, .1, S.gold);
  B(a0 - 4.5, O.MANSION.b, g0 + 8.8, 11, .5, 25, S.charcoal); B(a0 - 4.5, O.MANSION.b, g0 + 8.75, 10.6, .08, 24.6, S.wood);
  for (let s = 0; s < 5; s++) B(a0 - 7.4 - s * .55, O.MANSION.b, y - .1 + (4 - s) * .13, .8, .13 + .01, 16, "#e8e2d4", "#f1eee8");
  for (const b of [-22, 22]) B(a0 - 9, O.MANSION.b + b, g0, 1, 8.8, 1, S.charcoal);               // lobby columns
  // second floor: set back, wood-slatted west face, cantilevered balconies
  const g1 = g0 + F1, F2 = 3.6; B(M.a + 1, M.b + 2, g1, M.w - 6, F2, 64, S.cream, "#d8cfbb");
  glassBay(a0 + 2.92, -40, 18, g1 + .4, 2.8, "w", 5.5); glassBay(a1 - 2.92, -40, 18, g1 + .4, 2.8, "e", 5.5);
  for (let b = -42; b <= 20; b += 1.6) B(a0 + 2.7, b, g1 + .1, .12, F2 - .2, .3, S.wood);
  B(a0 - 1, -34, g1, 8, .4, 16, S.charcoal); B(a0 - 1, 8, g1, 8, .4, 16, S.charcoal);            // cantilevers
  railing(a0 - 5, -42, a0 - 5, -26, g1 + .4); railing(a0 - 5, 0, a0 - 5, 16, g1 + .4); railing(a0 - 5, -42, a0 + 3, -42, g1 + .4); railing(a0 - 5, 16, a0 + 3, 16, g1 + .4);
  // penthouse level with deep eaves
  const g2 = g1 + F2, F3 = 3.6; B(M.a + 1, M.b + 2, g2, M.w - 12, F3, 48, S.cream, "#d8cfbb");
  glassBay(a0 + 5.92, -34, 14, g2 + .4, 2.9, "w", 7); glassBay(a1 - 5.92, -34, 14, g2 + .4, 2.9, "e", 7);
  B(M.a + 1, M.b + 2, g2 + F3, M.w - 4, .55, 54, S.charcoal, "#34373b"); B(M.a + 1, M.b + 2, g2 + F3 - .08, M.w - 4.4, .1, 53.6, S.wood);
  // roof terrace on the second-floor roof (south strip) with a timber pergola, plants and railings
  const rz = g2 - .0; for (const [a, b] of [[a0 + 6, 18], [a0 + 6, 26], [a1 - 6, 18], [a1 - 6, 26]] as const) B(a, b, rz, .3, 2.7, .3, S.wood);
  for (let k = 0; k < 9; k++) B(a0 + 6 + k * 2.4, 22, rz + 2.82, .25, .1, 10, S.wood);
  railing(a0 + 3, 29, a1 - 3, 29, rz - .0); railing(a0 + 3, -47, a1 - 3, -47, rz - .0);
  for (const [a, b] of [[M.a - 6, 23], [M.a + 2, 23], [M.a + 8, 23]] as const) { B(a, b, rz, 1.4, .45, .8, "#f1eee8"); B(a, b, rz + .45, 1.4, .5, .3, "#f1eee8"); }
  // ground-floor roof terraces: railings and potted palms
  railing(a0 + .5, 27.5, a1 - .5, 27.5, g1 + .0); railing(a0 + .5, -51.5, a1 - .5, -51.5, g1 + .0);
  // service elements: plant room hat, roof units
  B(M.a + 6, M.b - 8, g2 + F3 + .55, 6, 1.4, 5, S.charcoal); B(M.a - 4, M.b + 10, g2 + F3 + .55, 3, 1, 2.4, "#9aa0a6");
  // west forecourt: pavers + planters + fountain basins either side
  slabPad(O.DRIVE.a + 3, -10, 17, 22, Y0 + .05, "#d8cfbb");
  for (const dz of [-30, 30]) { C(a0 - 12, M.b + dz, y, 3.2, 3.2, .7, "#d8cfbb", 16); disc(OASIS.cx + a0 - 12, y + .72, OASIS.cz + M.b + dz, 2.7, 16, hex("#4fc3d6")); C(a0 - 12, M.b + dz, y + .72, .35, .2, 2.4, "#e9e1d0", 8); }
  // circular driveway: central fountain with tiers and a planted ring
  const D = O.DRIVE; C(D.a, D.b, Y0, 4.2, 4.2, .9, "#d8cfbb", 24); disc(OASIS.cx + D.a, Y0 + .92, OASIS.cz + D.b, 3.7, 24, hex("#4fc3d6")); C(D.a, D.b, Y0 + .9, 1.3, 1.0, 1.6, "#e9e1d0", 12); C(D.a, D.b, Y0 + 2.5, 2.1, 1.8, .3, "#e9e1d0", 12); disc(OASIS.cx + D.a, Y0 + 2.82, OASIS.cz + D.b, 1.9, 12, hex("#6ad2e4")); C(D.a, D.b, Y0 + 2.8, .25, .05, 1.8, "#bfeaf2", 6, false);
  for (let k = 0; k < 18; k++) { const t = k / 18 * Math.PI * 2, r = 6.8; C(D.a + Math.cos(t) * r, D.b + Math.sin(t) * r, Y0, .8, .8, .5, rnd("fb" + k) < .5 ? "#d94a6b" : "#f0b73a", 7); }
  // infinity pool facing the ocean + deck, loungers, umbrellas, outdoor dining
  const P = O.POOL, py = Y0 + .13;
  B(P.a, P.b, Y0 - .02, 44, .15, 52, S.stone, "#e4dcc9");
  for (const [a, b, w, d] of [[P.a - P.w / 2 - .4, P.b, .8, P.d + 1.6], [P.a, P.b - P.d / 2 - .4, P.w + 1.6, .8], [P.a, P.b + P.d / 2 + .4, P.w + 1.6, .8]] as const) B(a, b, Y0, w, .26, d, "#f1eee8", "#faf8f2");
  B(P.a + 0, P.b, Y0 + .02, P.w, .02, P.d, "#1e8fa8");                                                  // basin floor
  B(P.a, P.b, Y0 + .1, P.w, .03, P.d, "#37cfe0", "#5fe1ee");                                           // water
  railing(P.a + P.w / 2 + .4, P.b - P.d / 2, P.a + P.w / 2 + .4, P.b + P.d / 2, Y0 + .1);                  // infinity edge glass
  void py;
  for (let k = 0; k < 6; k++) { const b = P.b - 10 + k * 3.4; B(P.a - P.w / 2 - 3.2, b, Y0 + .13, .8, .32, 2.1, "#f6f3ea"); B(P.a - P.w / 2 - 3.5, b, Y0 + .4, .3, .45, 1.2, "#f6f3ea"); if (k % 2 === 0) { C(P.a - P.w / 2 - 5, b + 1.7, Y0 + .13, .06, .06, 2.6, "#cfc8b8", 5, false); C(P.a - P.w / 2 - 5, b + 1.7, Y0 + 2.7, 1.6, .05, .35, "#f2ead6", 8); } }
  B(M.a + M.w / 2 + 14, P.b + 22, Y0 + .13, 3.6, .78, 1.6, S.wood, "#b58a5c");                              // outdoor dining table
  for (const dx of [-1.2, 0, 1.2]) for (const dz of [-1.2, 1.2]) B(M.a + M.w / 2 + 14 + dx, P.b + 22 + dz, Y0 + .13, .5, .45, .5, S.charcoal);
  C(M.a + M.w / 2 + 14, P.b + 22, Y0 + .13, .07, .07, 2.8, "#cfc8b8", 5, false); C(M.a + M.w / 2 + 14, P.b + 22, Y0 + 2.9, 2.6, .05, .4, "#f2ead6", 10);
}

// ------------------------------------------------------------------------------------------------ 3c. WATCHTOWER
function tower() {
  const T = O.TOWER, y = T.y, hw = T.w / 2;
  B(T.a, T.b, y - .1, T.w + 5, .8, T.w + 5, "#a9aaa6", "#bdbebb");                                      // foundation block
  for (const [sa, sb] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) B(T.a + sa * (hw - .8), T.b + sb * (hw - .8), y + .7, 2.2, 29.3, 2.2, "#c3c4c0", "#d0d1cd");
  B(T.a, T.b, y + .7, 4.6, 29.3, 4.6, "#b6b7b3", "#c8c9c5");                                             // central core (lift shaft)
  for (const lv of [8, 17, 25]) { B(T.a, T.b - hw + .8, y + lv, T.w - 1, .5, .3, "#5a5d62"); B(T.a, T.b + hw - .8, y + lv, T.w - 1, .5, .3, "#5a5d62"); B(T.a - hw + .8, T.b, y + lv, .3, .5, T.w - 1, "#5a5d62"); B(T.a + hw - .8, T.b, y + lv, .3, .5, T.w - 1, "#5a5d62"); B(T.a, T.b, y + lv - .2, T.w - 1.6, .4, T.w - 1.6, "#9a9d9f"); }
  // exterior stair: four flights wrapping the shaft, with landings and railings
  let sy = y + .8; const sides: [number, number, number, number][] = [[1, 0, 0, 1], [0, 1, -1, 0], [-1, 0, 0, -1], [0, -1, 1, 0]];
  for (let f = 0; f < 4; f++) {
    const [ux, uz] = sides[f]!.slice(0, 2) as [number, number], [vx, vz] = sides[f]!.slice(2) as [number, number];
    for (let s = 0; s < 40; s++) { const t = s / 40, off = -hw - 1.6 + 0; const aa = T.a + vx * (-hw + t * T.w) + ux * (hw + 2.0), bb = T.b + vz * (-hw + t * T.w) + uz * (hw + 2.0); B(aa, bb, sy + s * .18, Math.abs(vx) ? .32 : 1.4, .18, Math.abs(vz) ? .32 : 1.4, "#7a7d80", "#90939a"); void off; }
    B(T.a + ux * (hw + 2.0) + vx * hw, T.b + uz * (hw + 2.0) + vz * hw, sy + 7.2 - .02, 2.2, .3, 2.2, "#7a7d80");
    sy += 7.2;
  }
  const oy = y + 30;
  B(T.a, T.b, oy, T.w + 3.4, .5, T.w + 3.4, "#8c8f93", "#a3a6a9");                                        // guard observation balcony
  for (const [a, b, w, d] of [[0, -T.w / 2 - 1.6, T.w + 3.4, .08], [0, T.w / 2 + 1.6, T.w + 3.4, .08], [-T.w / 2 - 1.6, 0, .08, T.w + 3.4], [T.w / 2 + 1.6, 0, .08, T.w + 3.4]] as const) { B(T.a + a, T.b + b, oy + .5, w, 1.1, d, "#9cc3d0"); B(T.a + a, T.b + b, oy + 1.6, w + (d < .5 ? 0 : .1), .08, d + (w < .5 ? 0 : .1) + .05, "#2c2f33"); }
  B(T.a, T.b, oy + .5, T.w, 6.2, T.w, S.glassDark, "#35607a");                                           // panoramic observation room
  for (let k = -2; k <= 2; k++) { B(T.a + k * (T.w / 4), T.b - T.w / 2 - .05, oy + .5, .3, 6.2, .3, S.charcoal); B(T.a - T.w / 2 - .05, T.b + k * (T.w / 4), oy + .5, .3, 6.2, .3, S.charcoal); }
  B(T.a, T.b, oy + 6.7, T.w + 2, .8, T.w + 2, S.cream, "#e2dac8");                                        // roof
  B(T.a - 2.5, T.b + 2.5, oy + 7.5, .2, 9, .2, "#d0d3d6"); B(T.a + 2.8, T.b - 2.2, oy + 7.5, .12, 6, .12, "#d0d3d6"); B(T.a, T.b, oy + 7.5, .14, 11, .14, "#d0d3d6"); B(T.a, T.b, oy + 12.5, 1.6, .06, .06, "#d0d3d6"); B(T.a, T.b, oy + 15, 1, .06, .06, "#d0d3d6");  // antennas
  C(T.a + 3.4, T.b + 3.2, oy + 7.5, 1.1, 1.1, .25, "#e8e8e8", 12); C(T.a + 3.4, T.b + 3.2, oy + 7.0, .12, .12, .6, "#7a7d80", 5, false);          // satellite dish
  B(T.a - 3.8, T.b - 3.4, oy + 7.5, 3.4, .12, .5, "#e0e3e5"); B(T.a - 3.8, T.b - 3.4, oy + 7.1, .3, .45, .3, "#7a7d80");                          // radar arm
  for (const [a, b] of [[-1, -1], [1, 1]] as const) { B(T.a + a * (T.w / 2 + 1.2), T.b + b * (T.w / 2 + 1.2), oy + 1.7, .5, .5, .8, "#2c2f33"); C(T.a + a * (T.w / 2 + 1.4), T.b + b * (T.w / 2 + 1.4), oy + 7.5, .5, .5, .8, "#e9ecee", 8); }  // searchlights
  for (const [a, b] of [[-1, 1], [1, -1], [-1, -1], [1, 1]] as const) B(T.a + a * (T.w / 2 + .3), T.b + b * (T.w / 2 + .3), oy + 6.3, .3, .25, .45, "#15171a");   // CCTV
  B(T.a - T.w / 2 - .1, T.b, y + 0, .1, 2.6, 2, "#15171a");                                                // ground door
}

// ------------------------------------------------------------------------------------------------ 3d. OUTBUILDINGS, DOCK, HELI, GAZEBO
function outbuildings() {
  const Mt = O.MAINT; B(Mt.a, Mt.b, 3.05, Mt.w, 3.6, Mt.d, "#cfc8b6", "#bdb5a3"); B(Mt.a, Mt.b, 6.6, Mt.w + .8, .35, Mt.d + .8, S.charcoal);
  B(Mt.a - 3, Mt.b - Mt.d / 2 - .02, 3.05, 3.6, 2.6, .1, "#7a7d80"); B(Mt.a + 3.5, Mt.b - Mt.d / 2 - .02, 3.05, 1.2, 2.1, .1, "#15171a"); B(Mt.a + 6, Mt.b + 1, 3.05, 1.8, 2.2, 1.8, "#9aa0a6");
  // covered garage along the north edge of the car park
  const G = O.GARAGE; const y = O.LAWN_Y + .09;
  for (let k = -5; k <= 5; k++) B(G.a + k * 4.2, G.b - G.d / 2 + .4, y, .4, 3.4, .4, S.charcoal);
  B(G.a, G.b, y + 3.4, G.w, .4, G.d, S.charcoal, "#34373b"); B(G.a, G.b, y + 3.32, G.w - .4, .1, G.d - .4, S.wood);
  parkedCar(OASIS.cx - 108, OASIS.cz + 76, Math.PI / 2, "#15171a"); parkedCar(OASIS.cx - 100, OASIS.cz + 76, Math.PI / 2, "#e9e9e6"); parkedCar(OASIS.cx - 92, OASIS.cz + 76, Math.PI / 2, "#7a1f2a"); parkedCar(OASIS.cx - 86, OASIS.cz + 62, -Math.PI / 2, "#1d3a5c"); parkedCar(OASIS.cx - 108, OASIS.cz + 62, -Math.PI / 2, "#c9a24b");
  // gazebo and beach lounge
  const Z = O.GAZEBO, zy = .95; slabPad(Z.a, Z.b, 6, 6, zy + .05, "#d8cfbb", true);
  for (let k = 0; k < 6; k++) { const t = k / 6 * Math.PI * 2; C(Z.a + Math.cos(t) * 4.2, Z.b + Math.sin(t) * 4.2, zy, .18, .18, 3.1, S.wood, 6, false); }
  C(Z.a, Z.b, zy + 3.1, 5.6, .15, 1.7, "#4a3a2c", 6); B(Z.a, Z.b, zy + .05, 2.6, .7, 1.3, S.wood, "#b58a5c");
  for (let k = 0; k < 5; k++) { const bx = Z.a - 22 + k * 5.2, bz = Z.b + 6 + (k % 2) * 2.2; B(bx, bz, gy(bx, bz) + .05, .9, .3, 2.2, "#f6f3ea"); B(bx, bz - .8, gy(bx, bz) + .3, .9, .45, .3, "#f6f3ea"); if (k % 2 === 0) { C(bx + 1.6, bz, gy(bx, bz), .05, .05, 2.3, "#cfc8b8", 5, false); C(bx + 1.6, bz, gy(bx, bz) + 2.3, 1.5, .05, .35, "#e8dcbd", 8); } }
  // pier, mooring posts and the yacht
  const P = O.PIER; B(P.a, P.b + P.len / 2 - 2, .1, P.w, .25, P.len + 4, "#8a6a47", "#a98558");
  for (let k = 0; k <= P.len; k += 5) for (const sx of [-1, 1]) { C(P.a + sx * (P.w / 2 + .1), P.b + k, -1.4, .17, .17, 2.3, "#4a3a2c", 6); }
  const ya = P.a + 7.5, yb = P.b + P.len - 10, yy = -.2;                                                  // yacht along b, moored to the east of the pier
  B(ya, yb, yy - .3, 4.6, 1.5, 17, "#f4f3ee", "#fbfaf6"); B(ya, yb - 9.2, yy - .2, 3.2, 1.2, 2.5, "#f4f3ee"); B(ya, yb + 1, yy + 1.2, 3.6, 1.4, 8.5, "#f4f3ee", "#e7e5dd"); B(ya, yb + 1, yy + 1.7, 3.7, .6, 8.6, S.glassDark);
  B(ya, yb + 1.5, yy + 2.65, 4, .25, 9.6, "#2c2f33"); B(ya + 2.4, yb - 1, yy + 1.2, .12, .1, 14, "#1d3a5c"); B(ya, yb - 3, yy + 2.8, .15, 3.6, .15, "#cfd2d4");
}
function helicopter() {
  const H = O.HELIPAD, y = O.LAWN_Y + .2, black = "#16181b";
  B(H.a, H.b, y + .5, 2.2, 1.7, 5.6, black, "#23262a"); B(H.a, H.b - 2.3, y + .75, 1.9, 1.1, 1.4, "#5a8aa0");                            // fuselage + canopy glass
  B(H.a, H.b + 4.6, y + 1.2, .5, .55, 5.4, black); B(H.a, H.b + 7.2, y + 1.2, .12, 1.5, .8, black);                                          // tail boom + fin
  for (const s of [-1, 1]) { B(H.a + s * 1.3, H.b, y, .14, .14, 5.2, "#2b2d30"); B(H.a + s * 1.05, H.b - 1, y + .1, .1, .5, .1, "#2b2d30"); B(H.a + s * 1.05, H.b + 1, y + .1, .1, .5, .1, "#2b2d30"); }   // skids
  B(H.a, H.b, y + 2.2, .3, .3, .3, "#2b2d30"); B(H.a, H.b, y + 2.5, 10.4, .05, .35, "#26282b", undefined, .5); B(H.a, H.b, y + 2.5, 10.4, .05, .35, "#26282b", undefined, -1.07);
}

// ------------------------------------------------------------------------------------------------ 4. LANDSCAPING
const distToRoads = (a: number, b: number) => {
  let m = 1e9;
  for (const r of O.OASIS_ROADS) for (let i = 1; i < r.pts.length; i++) {
    const p = r.pts[i - 1]!, q = r.pts[i]!, dx = q[0] - p[0], dz = q[1] - p[1], l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((a - p[0]) * dx + (b - p[1]) * dz) / l2));
    m = Math.min(m, Math.hypot(a - p[0] - dx * t, b - p[1] - dz * t) - r.w / 2);
  }
  return m;
};
function broad(x: number, y: number, z: number, s: number, seed: string) {
  const cols = ["#3f8a45", "#4a9a4c", "#357a3c", "#5aa44f"].map(hex), c = cols[Math.floor(rnd(seed + "c") * cols.length)]!;
  cyl(x, y, z, .28 * s, .4 * s, 2.6 * s, 6, hex("#6a4d33"), false);
  cyl(x, y + 2.0 * s, z, 2.8 * s, 1.9 * s, 1.5 * s, 8, c, true); cyl(x + .5 * s, y + 3.2 * s, z - .3 * s, 2.0 * s, .6 * s, 1.5 * s, 7, shade(c, 1.1), true);
}
function lamp(a: number, b: number) { const y = gy(a, b); C(a, b, y, .09, .09, 3.4, "#2c2f33", 5, false); B(a, b, y + 3.4, .5, .22, .5, "#2c2f33"); B(a, b, y + 3.36, .38, .06, .38, "#fff0c0"); }
function landscaping() {
  const solids = O.OASIS_SOLIDS.map(([x, z, hw, hd]) => [x - OASIS.cx, z - OASIS.cz, hw, hd] as const);
  const free = (a: number, b: number, pad: number) => { if (distToRoads(a, b) < pad + 1.4) return false; for (const p of O.OASIS_PADS) if (Math.abs(a - p.a) < p.hw + pad && Math.abs(b - p.b) < p.hd + pad) return false; for (const [sa, sb, hw, hd] of solids) if (Math.abs(a - sa) < hw + pad + 2 && Math.abs(b - sb) < hd + pad + 2) return false; if (Math.abs(a - O.POOL.a) < 26 && Math.abs(b - O.POOL.b) < 30) return false; return true; };
  // palm avenue along the main road and round the forecourt
  for (let a = -118; a < 48; a += 11) for (const s of [-1, 1]) { const m = O.OASIS_ROADS[0]!.pts; let b = 12; for (let i = 1; i < m.length; i++) if (a >= m[i - 1]![0] && a <= m[i]![0]) { const t = (a - m[i - 1]![0]) / (m[i]![0] - m[i - 1]![0] || 1); b = m[i - 1]![1] + (m[i]![1] - m[i - 1]![1]) * t; } const pb = b + s * 7.2; palmI(OASIS.cx + a, gy(a, pb), OASIS.cz + pb, 1.15 + rnd("av" + a + s) * .35, "av" + a + s); if ((a / 11) % 2 === 0) lamp(a + 5, b - s * 5.2); }
  for (let k = 0; k < 12; k++) { const t = k / 12 * Math.PI * 2, a = O.DRIVE.a + Math.cos(t) * 15, b = O.DRIVE.b + Math.sin(t) * 15; if (Math.abs(a - 82) < 7 && Math.abs(b + 10) < 7) continue; palmI(OASIS.cx + a, Y0, OASIS.cz + b, 1.2, "dr" + k); }
  for (const k of [0, 1, 2, 3, 4, 5, 6, 7]) { const t = k / 8 * Math.PI * 2; lamp(O.DRIVE.a + Math.cos(t) * 12.4, O.DRIVE.b + Math.sin(t) * 12.4); }
  for (let a = -20; a < 50; a += 22) { lamp(a, 28); }
  // garden terraces around the penthouse: hedges, flower beds, palms (plateau)
  const M = O.MANSION;
  for (const [a, b, w, d, col] of [[M.a - 20, -48, 18, 1.1, "#2f7a43"], [M.a - 20, 28, 18, 1.1, "#2f7a43"], [M.a - 22, -22, 1.1, 10, "#3a8a4a"], [M.a - 22, 2, 1.1, 10, "#3a8a4a"]] as const) B(a, b, Y0, w, 1.0, d, col, "#4a9a58");
  for (let k = 0; k < 40; k++) { const a = M.a - 30 + rnd("gf" + k) * 70, b = M.b - 60 + rnd("gg" + k) * 100; if (!free(a, b, 3) || Math.abs(a - 60) < 3) continue; if (Math.hypot(a - O.TOWER.a, b - O.TOWER.b) < 14 || (a > M.a - 20 && a < M.a + 20 && Math.abs(b - M.b) < 44)) continue; palmI(OASIS.cx + a, Y0, OASIS.cz + b, 1 + rnd("gs" + k) * .5, "gp" + k); }
  for (let k = 0; k < 60; k++) { const a = M.a - 34 + rnd("fl" + k) * 40, b = M.b - 54 + rnd("fm" + k) * 100; if (!free(a, b, 2) || (a > M.a - 20)) continue; C(a, b, Y0, .5, .5, .35, ["#d94a6b", "#f0b73a", "#ffffff", "#c06bd0"][k % 4]!, 6); }
  // tropical scatter across the island, by zone
  const step = 8.6;
  for (let a = -OASIS.rx; a < OASIS.rx; a += step) for (let b = -OASIS.rz; b < OASIS.rz; b += step) {
    const seed = `oi${Math.round(a)}_${Math.round(b)}`, ta = a + (rnd(seed + "x") - .5) * step * .9, tb = b + (rnd(seed + "z") - .5) * step * .9;
    const d = O.oasisD(OASIS.cx + ta, OASIS.cz + tb); if (d > .96 || Math.abs(d - O.FENCE_N) < .025) continue;
    if (O.oasisTerrain(OASIS.cx + ta, OASIS.cz + tb) === 0 || O.oasisSlope(OASIS.cx + ta, OASIS.cz + tb) > .75 || !free(ta, tb, 3)) continue;
    if (Math.hypot((ta - O.HILL.a) / O.HILL.pa, (tb - O.HILL.b) / O.HILL.pb) < 1.0) continue;
    const h = gy(ta, tb), r = rnd(seed + "k"), onBeach = h < 1.6 && tb > 40;
    if (onBeach) { if (r < .5) palmI(OASIS.cx + ta, h, OASIS.cz + tb, .95 + rnd(seed + "s") * .5, seed); continue; }
    if (d > .8) { if (r < .35) bush(OASIS.cx + ta, h, OASIS.cz + tb, .9 + rnd(seed + "s") * .8, seed); else if (r < .55) palmI(OASIS.cx + ta, h, OASIS.cz + tb, .9 + rnd(seed + "s") * .5, seed); else if (r < .62) boulder(OASIS.cx + ta, h, OASIS.cz + tb, .8 + rnd(seed + "b") * 1.5, seed + "b"); continue; }
    // open lawn: generous space, only occasional specimen trees, clumps of bush and palms
    if (r < .11) broad(OASIS.cx + ta, h, OASIS.cz + tb, 1.1 + rnd(seed + "s") * .7, seed);
    else if (r < .2) palmI(OASIS.cx + ta, h, OASIS.cz + tb, 1 + rnd(seed + "s") * .5, seed);
    else if (r < .27) bush(OASIS.cx + ta, h, OASIS.cz + tb, .8 + rnd(seed + "s") * .7, seed);
  }
  // cliffs and shoreline rocks
  for (let k = 0; k < 260; k++) {
    const t = rnd("cr" + k) * Math.PI * 2, rr = .9 + rnd("cq" + k) * .12, a = Math.cos(t) * OASIS.rx * rr, b = Math.sin(t) * OASIS.rz * rr, d = O.oasisD(OASIS.cx + a, OASIS.cz + b);
    if (d > 1.08 || d < .86) continue; if (O.fenceGap(a, b) && a < -150) continue;
    const h = Math.max(-.6, O.oasisHeight(OASIS.cx + a, OASIS.cz + b) ?? 0); boulder(OASIS.cx + a, h, OASIS.cz + b, .8 + rnd("cs" + k) * 2.2, "cl" + k);
  }
  for (let k = 0; k < 6; k++) { const a = -22 + k * 4, b = 190 + (k % 3) * 3; boulder(OASIS.cx + a + 68, -.3, OASIS.cz + b - 6, 1.2 + rnd("sr" + k) * 1.4, "sr" + k); }
  // staff-side lamps, bollards on the beach path and the pier
  for (let k = 0; k < 6; k++) lamp(-14 + k * 17, 18 + k * 12 * (k > 2 ? 1 : .2)), void 0;
  for (let k = 0; k < 6; k++) { const b = O.PIER.b + k * 7; C(O.PIER.a - 2.3, b, .35, .08, .08, 1.6, "#2c2f33", 5, false); B(O.PIER.a - 2.3, b, 1.95, .3, .2, .3, "#fff0c0"); }
  for (let k = 0; k < 10; k++) lamp(O.POOL.a - 22, O.POOL.b - 22 + k * 5);
}

// ------------------------------------------------------------------------------------------------ 5. DETAIL PASS (terraces, stairs, cliffs, banner, roof pavilion)
function detailPass() {
  const H = O.HILL, M = O.MANSION, T = O.TOWER;
  // stone retaining wall ringing the hill foot, with a grand central stair and balustrades (leaves the main road and the stair open)
  const N = 64, stairT = Math.PI - .34;
  for (let k = 0; k < N; k++) {
    const t = k / N * Math.PI * 2, t2 = (k + 1) / N * Math.PI * 2, tm = (t + t2) / 2;
    const a = H.a + Math.cos(tm) * H.pa * 1.22, b = H.b + Math.sin(tm) * H.pb * 1.22;
    if (O.oasisTerrain(OASIS.cx + a, OASIS.cz + b) === 0) continue;
    if (distToRoads(a, b) < 7 || Math.abs(tm - stairT) < .2 || (a > H.a + 30 && b < -40)) continue;
    const g0 = gy(a, b);
    const len = Math.hypot((H.a + Math.cos(t2) * H.pa * 1.22) - (H.a + Math.cos(t) * H.pa * 1.22), (H.b + Math.sin(t2) * H.pb * 1.22) - (H.b + Math.sin(t) * H.pb * 1.22)) + .6;
    const yaw = -Math.atan2(Math.sin(tm) * H.pb, -Math.sin(tm) * 0 + Math.cos(tm) * H.pa) + Math.PI / 2;
    const tone = rnd("rw" + k) < .5 ? "#a39a89" : "#8f8676";
    B(a, b, g0 - .8, len, 2.6, 1.1, tone, "#c9bfa9", yaw);
    B(a, b, g0 + 1.8, len, .35, 1.4, "#d8cfbb", "#ece6d6", yaw);                                   // coping
  }
  // grand stair up to the forecourt
  { const pt = (k: number) => [H.a + Math.cos(stairT) * H.pa * k, H.b + Math.sin(stairT) * H.pb * k] as const, n = 18;
    for (let q = 0; q < n; q++) { const k = 1.6 - q / (n - 1) * .6, [a, b] = pt(k), g = gy(a, b), top = Math.round((g + .25) / .35) * .35; B(a, b, g - .5, 3.4, top - g + .5, 9, "#d8cfbb", "#ece6d6"); }
    const [ea, eb] = pt(1.0), [oa, ob] = pt(1.6);
    for (const sd of [-5.1, 5.1]) { B((ea + oa) / 2, (eb + ob) / 2 + sd, Math.min(gy(ea, eb), gy(oa, ob)) - .4, Math.abs(ea - oa) + 2, 2.2, 1.1, "#c2b9a4", "#e2dac8"); B(ea, eb + sd, gy(ea, eb), .9, 3.2, .9, "#d8cfbb"); B(ea, eb + sd, gy(ea, eb) + 3.2, .5, .5, .5, "#ffe9a8"); }
  }
  // massive rock outcrops and sea stacks on the cliff rim (south and west coasts, like the reference)
  for (let k = 0; k < 70; k++) {
    const t = Math.PI * (.12 + rnd("ro" + k) * 1.0), rr = .94 + rnd("rp" + k) * .14, a = Math.cos(t) * OASIS.rx * rr, b = Math.sin(t) * OASIS.rz * rr * (rnd("rq" + k) < .5 ? 1 : -1 * .0 + 1);
    const d = O.oasisD(OASIS.cx + a, OASIS.cz + b); if (d > 1.1 || d < .9 || (O.fenceGap(a, b) && a < -150)) continue;
    const h = Math.max(-.7, O.oasisHeight(OASIS.cx + a, OASIS.cz + b) ?? 0);
    boulder(OASIS.cx + a, h, OASIS.cz + b, 2.4 + rnd("rs" + k) * 3.4, "rk" + k); if (rnd("rt" + k) < .5) boulder(OASIS.cx + a + 2, h + .4, OASIS.cz + b + 1.5, 1.6 + rnd("ru" + k) * 1.8, "rj" + k);
  }
  // roof pavilion with tiered hipped cap (the dark crown seen in the reference render)
  const top = Y0 + 12.85;
  B(M.a - 4, M.b, top, 16, 3.0, 16, S.cream, "#e2dac8"); B(M.a - 4, M.b - 8.05, top + .4, 16, 2.2, .14, S.glassDark); B(M.a - 4, M.b + 8.05, top + .4, 16, 2.2, .14, S.glassDark); B(M.a - 12.05, M.b, top + .4, .14, 2.2, 16, S.glassDark);
  B(M.a - 4, M.b, top + 3.0, 19, .6, 19, S.charcoal, "#3b3e43"); B(M.a - 4, M.b, top + 3.6, 14, .6, 14, "#34373b"); B(M.a - 4, M.b, top + 4.2, 9, .6, 9, "#2c2f33"); B(M.a - 4, M.b, top + 4.8, 4, .6, 4, "#26282c"); B(M.a - 4, M.b, top + 5.4, .3, 3, .3, S.gold);
  // OASIS ISLAND banner and gold palm mark on the tower's west face
  const by = T.y + 12; B(T.a - T.w / 2 - .5, T.b, by, .3, 8, 5.2, "#15171a", "#c9a24b"); B(T.a - T.w / 2 - .7, T.b, by + 6.2, .1, .5, 4.2, S.gold); B(T.a - T.w / 2 - .7, T.b, by + 1.2, .1, .5, 4.2, S.gold); C(T.a - T.w / 2 - .7, T.b, by + 3.0, .12, .12, 2.2, "#c9a24b", 5, false);
  for (let k = 0; k < 5; k++) B(T.a - T.w / 2 - .7, T.b - 1.5 + k * .75, by + 5.2 - Math.abs(k - 2) * .3, .1, .15, 1.1, "#c9a24b");
  // facade rhythm: stone piers + timber fins on every face, gold edge line under each slab (reads as premium cladding, not a plain box)
  { const a0 = M.a - M.w / 2, a1 = M.a + M.w / 2, g0 = Y0 + .6;
    for (let b = -47; b <= 25; b += 6) { B(a0 + .1, b, g0, .5, 4.5, .8, "#d8cfbb", "#ece6d6"); B(a1 - .1, b, g0, .5, 4.5, .8, "#d8cfbb", "#ece6d6"); }
    for (let a = a0 + 3; a <= a1 - 3; a += 6) { B(a, -52.4, g0, .8, 4.5, .5, "#d8cfbb", "#ece6d6"); B(a, 30.4, g0, .8, 4.5, .5, "#d8cfbb", "#ece6d6"); }
    for (let b = -40; b <= 18; b += 1.4) { B(a1 - 2.8, b, g0 + 4.6, .12, 3.4, .28, S.wood); }
    B(M.a, M.b, g0 + 4.45, M.w + .6, .1, M.d - 5.4, S.gold); B(M.a, M.b, g0 + 8.1, M.w - 5.4, .1, 64.6, S.gold);
  }
  // fire-pit lounge on the lawn terrace, topiary and flower borders along the driveway ring
  { const fa = M.a + 4, fb = M.b + 52; C(fa, fb, Y0, 2.0, 2.0, .5, "#8f8676", 12); disc(OASIS.cx + fa, Y0 + .52, OASIS.cz + fb, 1.3, 12, hex("#ff9d2e")); for (let k = 0; k < 6; k++) { const t = k / 6 * Math.PI * 2; B(fa + Math.cos(t) * 3.6, fb + Math.sin(t) * 3.6, Y0, 1.6, .45, .8, "#e9e1d0", undefined, -t); } }
  for (let k = 0; k < 24; k++) { const t = k / 24 * Math.PI * 2, r = 9.2; if (Math.abs(Math.cos(t) + 1) < .12 && false) continue; C(O.DRIVE.a + Math.cos(t) * r, O.DRIVE.b + Math.sin(t) * r, Y0, .5, .5, .5, "#8a5a3a", 6); C(O.DRIVE.a + Math.cos(t) * r, O.DRIVE.b + Math.sin(t) * r, Y0 + .5, .75, .1, 1.2, k % 3 === 0 ? "#2f7a43" : "#3a8a4a", 7); }
  // stone garden walkways from the forecourt to the pool, fire pit and tower
  for (const [a0, b0, a1, b1] of [[M.a + 18, M.b + 28, M.a + 14, M.b + 52], [M.a + 30, M.b - 10, M.a + 40, M.b - 10], [M.a - 14, M.b - 36, T.a - 6, T.b]] as const) { const n = Math.ceil(Math.hypot(a1 - a0, b1 - b0) / 1.8); for (let k = 0; k <= n; k++) { const t = k / n, a = a0 + (a1 - a0) * t, b = b0 + (b1 - b0) * t; B(a, b, gy(a, b) + .02, 1.5, .08, 1.2, "#cfc6b2", "#e2dac8", rnd("sw" + k) * .4); } }
  // pergola-covered outdoor dining + fire-pit seating near the lawn edge of the terrace
  for (const [a, b] of [[M.a + M.w / 2 + 11, P_B + 20], [M.a + M.w / 2 + 17, P_B + 20], [M.a + M.w / 2 + 11, P_B + 24], [M.a + M.w / 2 + 17, P_B + 24]] as const) B(a, b, Y0 + .13, .3, 3.2, .3, S.wood);
  for (let k = 0; k < 6; k++) B(M.a + M.w / 2 + 14, P_B + 20 + k * .8, Y0 + 3.3, 8, .15, .3, S.wood);
}
const P_B = O.POOL.b;

export function buildOasisIsland() {
  terrain();            // 1. terrain first
  roads();              // 2. roads, pads and pathways
  gate(); fence();      //    controlled entrance, checkpoint, boundary fence
  penthouse(); tower(); // 3. penthouse + watchtower
  outbuildings(); helicopter();
  landscaping();        // 4. landscaping
  detailPass();         // 5. terraces, stairs, cliffs, banner, crown
}
