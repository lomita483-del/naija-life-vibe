// MICHAEL CITY HALL (Civic Centre) exterior. Plot centre = origin, local +z = the public front (south), +x = east. Draws City Hall, the front plaza (fountain, beds, flags,
// monument wall), the perimeter wall/fence, the rear service yard and the asphalt car park behind. Plain merged boxes/cylinders only (cheap on mobile).
export type CF = {
  l: { slug: string };
  zc: number; bw: number; bd: number; sw: number; sd: number;
  box(lx: number, lz: number, w: number, h: number, d: number, col: string, y0?: number, top?: string): void;
  cyl(lx: number, lz: number, r0: number, r1: number, h: number, col: string, y0?: number, seg?: number, cap?: boolean): void;
  slab(lx: number, lz: number, w: number, d: number, col: string, y?: number): void;
  tree(lx: number, lz: number, s?: number): void;
  palm(lx: number, lz: number, s?: number): void;
  car(lx: number, lz: number, turn: number, body: string, stripe?: string): void;
  flag(lx: number, lz: number, h?: number): void;
};
export type CivicSign = { slug: string; text: string; sub?: string; x: number; y: number; z: number; w: number; h: number; ry: number; bg: string; fg: string; crest?: boolean; neon?: boolean };
export const CIVIC_SIGNS: CivicSign[] = [];
/** Plot-local lamp heads [slug, x, z] (night glow instances). */
export const CIVIC_LAMPS: [string, number, number][] = [];
export type CivicGate = { x: number; z: number; w: number; wall: "front" | "rear"; ped?: boolean };
/** Pure plot layout shared by the geometry, the collision list (michaelSolids) and the gate animation. Plot-local metres: origin = slot centre, +z = public front. */
export function civicPlan(sw: number, sd: number, bd: number, zc: number) {
  const X0 = -sw / 2, X1 = sw / 2, ZF = sd / 2, ZR = -sd / 2 - 24, zf = zc + bd / 2, zb = zc - bd / 2, FZ = zf + 22, XW = sw;
  const fx0 = X0 + .1, fx1 = X1 - .1, fzF = ZF - .2, fzR = ZR + .2;
  const gates: CivicGate[] = [
    { x: 0, z: fzF, w: 10, wall: "front" }, { x: XW / 2 - 8, z: fzF, w: 4, wall: "front", ped: true },
    { x: 3.5, z: fzR, w: 6, wall: "rear" }, { x: 10.5, z: fzR, w: 6, wall: "rear" },
  ];
  const gapsOf = (wall: "front" | "rear"): [number, number][] => gates.filter(g => g.wall === wall).map(g => [g.x, g.w]);
  const runs: { x0: number; z0: number; x1: number; z1: number; gaps: [number, number][] }[] = [
    { x0: fx0, z0: fzF, x1: fx1, z1: fzF, gaps: gapsOf("front") }, { x0: fx0, z0: fzF, x1: fx0, z1: fzR, gaps: [] },
    { x0: fx1, z0: fzF, x1: fx1, z1: fzR, gaps: [] }, { x0: fx0, z0: fzR, x1: fx1, z1: fzR, gaps: gapsOf("rear") },
  ];
  const MX = -XW / 2 + 12;
  const solids: [number, number, number, number][] = [[17.5, zb - 2.8, 2.4, 1.7], [0, FZ, 6.7, 6.7], [MX, ZF - 1.8, 6.2, .55], [-7.7, ZF - 4.4, 1.7, 1.7], [7.7, ZF - 4.4, 1.7, 1.7]];
  for (const r of runs) {
    const alongX = Math.abs(r.z1 - r.z0) < .01, a = alongX ? Math.min(r.x0, r.x1) : Math.min(r.z0, r.z1), b = alongX ? Math.max(r.x0, r.x1) : Math.max(r.z0, r.z1);
    for (const [s0, e0] of wallSegs(a, b, r.gaps)) { const m = (s0 + e0) / 2, h = (e0 - s0) / 2; solids.push(alongX ? [m, r.z0, h, .3] : [r.x0, m, .3, h]); }
  }
  return { X0, X1, ZF, ZR, zf, zb, FZ, XW, MX, gates, runs, solids };
}
/** Solid wall runs between [a,b] once the gate gaps ([centre, width]) are cut out. */
export function wallSegs(a: number, b: number, gaps: [number, number][]): [number, number][] {
  const out: [number, number][] = []; let cur = a;
  for (const [m, w] of [...gaps].sort((p, q) => p[0] - q[0])) { if (m - w / 2 - cur > .3) out.push([cur, m - w / 2]); cur = m + w / 2; }
  if (b - cur > .3) out.push([cur, b]);
  return out;
}

const PAVE = .16, GROUND = 0;
const CREAM = "#e9dfc6", CREAM2 = "#d8cdb0", GLASS = "#3f78b8", GLASS2 = "#5b93cf", CHAR = "#2b2f36", GOLD = "#d9b04c", ASPH = "#383b41", STONE = "#d9d4c6", GRASS = "#79a55a",
  HEDGE = "#2f6b34", WHITE = "#f4f2ea", BLACK = "#15161a", GREYAC = "#9aa0a6";

export function resetCivic() { CIVIC_SIGNS.length = 0; CIVIC_LAMPS.length = 0; }

function lamp(f: CF, x: number, z: number) {
  f.cyl(x, z, .07, .1, 4.8, "#3c4248", PAVE, 6, false); f.box(x, z, .55, .22, .55, "#f6e6b8", PAVE + 4.8);
  CIVIC_LAMPS.push([f.l.slug, x, z]);
}

/** Perimeter wall of the whole site: 0.9 m cream plinth, 2.2 m black bar railing, gold cap, 4 m pillars with warm lanterns; gaps are [centre, width] (the sliding gates live in CivicComplexExtras). */
function fenceRun(f: CF, x0: number, z0: number, x1: number, z1: number, gaps: [number, number][] = []) {
  const alongX = Math.abs(z1 - z0) < .01, a = alongX ? Math.min(x0, x1) : Math.min(z0, z1), b = alongX ? Math.max(x0, x1) : Math.max(z0, z1);
  for (const [s, e] of wallSegs(a, b, gaps)) {
    const L = e - s, m = (s + e) / 2, px = alongX ? m : x0, pz = alongX ? z0 : m;
    f.box(px, pz, alongX ? L : .4, .9, alongX ? .4 : L, CREAM, GROUND);
    f.box(px, pz, alongX ? L : .08, 2.2, alongX ? .08 : L, BLACK, .9);
    f.box(px, pz, alongX ? L : .14, .12, alongX ? .14 : L, GOLD, 3.1);
    f.box(px, pz, alongX ? L : .1, .08, alongX ? .1 : L, GOLD, 1.5);
    const n = Math.floor(L / .45); for (let i = 1; i < n; i++) { const t = s + L * i / n; f.box(alongX ? t : x0, alongX ? z0 : t, .05, .3, .05, GOLD, 3.1 + .12); }   // gold finials
  }
  const pillar = (p: number, h = 4.0) => { const px = alongX ? p : x0, pz = alongX ? z0 : p; f.box(px, pz, .9, h, .9, CREAM, GROUND); f.box(px, pz, 1.12, .24, 1.12, CREAM2, h); f.box(px, pz, .52, .5, .52, "#ffe2a0", h + .24); f.box(px, pz, .7, .14, .7, GOLD, h + .74); };
  for (const [m, gw] of gaps) { const tall = gw >= 6 ? 5.6 : 4.6; pillar(m - gw / 2, tall); pillar(m + gw / 2, tall); }
  const n = Math.max(1, Math.floor((b - a) / 6)); for (let i = 0; i <= n; i++) { const p = a + (b - a) * i / n; if (!gaps.some(([m, gw]) => Math.abs(p - m) < gw / 2 + 1.6)) pillar(p); }
}

export function cityHallCompound(f: CF) {
  resetCivic();
  const P = civicPlan(f.sw, f.sd, f.bd, f.zc);
  const slug = f.l.slug, zf = P.zf, zb = P.zb, W = f.bw / 2, H = 12.6, FL = 4.2;
  const X0 = P.X0, X1 = P.X1, ZF = P.ZF, ZR = P.ZR, XW = P.XW, GL = "#4f8fd0", GL2 = "#9cc8f0";
  // ---- ground: lawn, stone plaza with a darker border, rear asphalt
  f.slab(0, (ZF + ZR) / 2, XW - .2, ZF - ZR - .2, GRASS, GROUND + .01);
  f.slab(0, (zf + ZF) / 2 + .4, XW - 1.4, ZF - zf - 1.2, STONE, PAVE);
  f.slab(0, (zf + ZF) / 2 + .4, XW - 3.6, ZF - zf - 3.4, "#e3dfd2", PAVE + .006);
  f.slab(0, zf + 5, 36, 10, "#cfc8b4", PAVE + .012);                                                               // entrance forecourt
  // ---- main body: cream stone, vertical blue glass bays on the wings, charcoal end panels, gold cornice
  f.box(0, f.zc, f.bw, H, f.bd, CREAM, 0, CREAM2);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = sx * (11.7 + i * 2.7);
      f.box(x, zf + .07, 1.7, H - 1.2, .14, GL, .8, GL2);                                                           // full-height glass bay
      for (let k = 1; k < 3; k++) f.box(x, zf + .1, 1.8, .22, .18, CREAM2, k * FL);                                 // floor spandrels
      f.box(x + sx * 1.35, zf + .12, .8, H, .32, CREAM, 0, CREAM2);                                                 // pilaster
      f.box(x, zf + .6, .9, .12, .14, "#ffe6a8", 3.2);                                                              // warm wall-wash glow
    }
    f.box(sx * (W - .7), zf + .15, 1.4, H, .4, CHAR);                                                               // charcoal end panel
    for (let z = zb + 3; z < zf - 2; z += 3.6) for (let k = 0; k < 3; k++) f.box(sx * (W + .06), z, .12, 2.4, 1.7, GL, k * FL + 1.1, GL2);   // side windows
  }
  // ---- projecting central block: dark glass storeys between charcoal piers, lit sign band
  const CW = 9.5;
  f.box(0, f.zc + 1.5, CW * 2, H + .6, f.bd + 3, CREAM, 0, CREAM2);
  f.box(0, zf + 3.05, CW * 2 - 3.2, 8.4, .14, GL, .8, GL2);
  for (let k = 1; k < 2; k++) f.box(0, zf + 3.12, CW * 2 - 3, .24, .2, CHAR, k * FL + .4);
  for (const sx of [-1, 1]) { f.box(sx * (CW - .7), zf + 3.15, 1.5, H + .6, .4, CHAR); f.box(sx * (CW - 2.4), zf + 3.15, .7, H + .6, .36, CREAM); f.box(sx * (CW - 3.3), zf + 3.12, .26, 8.4, .2, GOLD, .8); }
  f.box(0, zf + 3.08, CW * 2 - 2.4, 3.1, .3, "#14161a", 8.9);                                                       // black sign panel
  f.box(0, zf + 3.26, CW * 2 - 2.2, .14, .12, GOLD, 12.0); f.box(0, zf + 3.26, CW * 2 - 2.2, .14, .12, GOLD, 8.8);
  f.box(0, f.zc, f.bw + .7, .5, f.bd + .7, GOLD, H); f.box(0, f.zc, f.bw + .3, 1.0, f.bd + .3, CREAM2, H + .5);         // gold cornice + parapet
  f.box(0, f.zc + 1.5, CW * 2 + .6, .5, f.bd + 3.6, GOLD, H + .6);
  // ---- raised glass tower with gold crown + antenna
  f.box(0, f.zc - 1, 17, 8.4, 12, GL, H + 1.1, GL2); f.box(0, f.zc - 1, 17.6, .5, 12.6, GOLD, H + 9.5);
  for (const sx of [-1, 1]) { f.box(sx * 8.4, f.zc - 1, .8, 8.4, 12.2, CHAR, H + 1.1); }
  for (let k = 0; k < 2; k++) f.box(0, f.zc - 1 + 6.06, 15, 2.6, .1, GL2, H + 2.2 + k * 3.4);
  f.cyl(0, f.zc - 1, .12, .12, 6, "#cfd2d4", H + 10, 6, false);
  // rooftop AC units
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) f.box(sx * (W - 5 - (i % 2) * 5), f.zc - 3 + Math.floor(i / 2) * 6, 2.4, 1.3, 1.7, GREYAC, H + 1.1);
  // ---- main entrance: dark canopy with AC units, columns, wide steps, wheelchair ramps, glass doors
  f.box(0, zf + 6.2, 17, .5, 6.4, "#1b2431", 4.9); f.box(0, zf + 9.4, 17.2, .16, .16, GOLD, 5.2); f.box(0, zf + 3.2, 17.2, .16, .16, GOLD, 5.2);
  for (let i = 0; i < 6; i++) f.box(-6.6 + i * 2.6, zf + 6.4, 1.7, .9, 1.2, GREYAC, 5.4);                             // canopy AC row
  for (const x of [-7.4, -2.5, 2.5, 7.4]) f.box(x, zf + 9, .55, 4.7, .55, CREAM, .3);
  f.box(0, zf + 6.4, 18, .3, 7, "#cfc9b6", 0);
  for (let k = 0; k < 5; k++) f.box(0, zf + 10.2 + k * .5, 17 - k * .4, .14 * (4 - k) + .12, .5, "#c3bdaa", 0);        // steps (visual)
  for (const sx of [-1, 1]) { f.box(sx * 10.6, zf + 8, 2.6, .3, 7.6, "#c8c2b0", 0); f.box(sx * 9.4, zf + 12, .5, .8, 3.4, CREAM, 0); }   // ramps + planters
  f.box(0, zf + 3.06, 9.4, 3.6, .14, "#bfe0ff", .3); f.box(0, zf + 3.1, 9.6, .2, .18, GOLD, 3.9);                      // glass doors
  CIVIC_SIGNS.push({ slug, text: "CITY HALL", sub: "MICHAEL CITY", x: 0, y: 10.45, z: zf + 3.3, w: CW * 2 - 3.2, h: 2.6, ry: 0, bg: "#0f1115", fg: "#f1cf6a", crest: true });
  // ---- rear: service section, secondary entrance + canopy/steps/ramp, AC condensers, utility enclosure, waste area, roller door
  const R = zb - .12;
  f.box(0, zb - 2.4, 10, .4, 4.2, CHAR, 3.6); f.box(0, zb - 2.4, 10.2, .12, 4.3, GOLD, 4.0);
  for (const sx of [-1, 1]) f.box(sx * 4.6, zb - 4.2, .4, 3.6, .4, CREAM, 0);
  f.box(0, zb - 1.3, 3.6, 2.9, .12, "#cfe7ff", .2);
  for (let k = 0; k < 3; k++) f.box(0, zb - 3.3 - k * .5, 7.6 - k * .4, .1 + .1 * (2 - k), .5, "#c3bdaa", 0);
  f.box(6.4, zb - 3.4, 2.2, .35, 5.4, "#c8c2b0", 0);
  CIVIC_SIGNS.push({ slug, text: "STAFF & SERVICE ENTRANCE", x: 0, y: 3.1, z: R, w: 6.4, h: .9, ry: Math.PI, bg: "#23262c", fg: "#e9dfc6" });
  for (let i = 0; i < 5; i++) f.box(-19 + i * 2.1, zb - 1.3, 1.8, 1.2, 1.3, GREYAC, 0);
  f.box(17.5, zb - 2.8, 4.6, 3.2, 3.2, CHAR, 0); f.box(17.5, zb - 4.45, 1.6, 2.2, .12, "#7a7f86", 0);
  f.box(-15, zb - .06, 3.6, 3.3, .12, "#b9bdc2", 0); for (let k = 0; k < 6; k++) f.box(-15, zb - .13, 3.5, .08, .06, "#8e9399", .4 + k * .5);
  f.box(-15, zb - 4.2, 5.2, .1, 6, "#9a9a92", .17);
  for (let i = 0; i < 3; i++) f.box(-9 + i * 1.3, zb - 7.2, .9, 1.1, .9, ["#2f7d4a", "#2f5aa0", "#555b61"][i]!, 0);
  f.box(-7.6, zb - 7.2, 4.6, .9, .1, CREAM2, 0); f.box(-7.6, zb - 8.1, 4.6, 1.1, .1, CREAM2, 0);
  // ---- frontage: carriage drive (gate -> avenue -> ring round the fountain -> drop-off apron), formal parterres, hedges, flags, monument wall, palms, lamps
  const FZ = P.FZ, MX = P.MX, RING = 9;
  f.slab(0, (FZ + RING + ZF) / 2, 9, ZF - FZ - RING + .2, ASPH, PAVE + .02);                                          // avenue from the gate
  f.cyl(0, FZ, RING, RING, .03, ASPH, PAVE + .01, 32);                                                                 // drive ring
  f.slab(0, zf + 13.4, 22, 2.8, ASPH, PAVE + .02); f.slab(0, zf + 13.4, 22.3, .14, WHITE, PAVE + .03);                // drop-off apron + edge line
  for (const sx of [-1, 1]) f.slab(sx * 4.3, (FZ + RING + ZF) / 2, .12, ZF - FZ - RING, WHITE, PAVE + .03);
  f.cyl(0, FZ, 6.1, 6.1, .38, "#d9d3c2", PAVE + .02, 32); f.cyl(0, FZ, 5.8, 5.8, .4, HEDGE, PAVE + .02, 32);          // kerb + hedge island
  f.cyl(0, FZ, 4.7, 4.7, .72, "#d9d3c2", PAVE + .3, 28); f.cyl(0, FZ, 4.1, 4.1, .12, "#58b5d8", PAVE + .96, 28);      // fountain basin + water
  f.cyl(0, FZ, 1.0, 1.3, 1.5, "#d9d3c2", PAVE + .9, 12); f.cyl(0, FZ, .2, .55, 2.4, "#bfe8f6", PAVE + 2.3, 8);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; f.box(Math.cos(a) * 5.0, FZ + Math.sin(a) * 5.0, .5, .3, .5, ["#e24b6b", "#f2c230", "#f08a2c", "#ffffff"][i % 4]!, PAVE + .4); }
  // avenue-side hedges and bollards
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 3; k++) f.cyl(sx * 5.2, FZ + RING + 1.2 + k * 1.6, .14, .14, .8, "#ffcf3c", PAVE, 8);
  }
  // formal parterres either side of the drive: stone kerb, clipped hedge, flower dots, a palm at each end
  for (const sx of [-1, 1]) for (const dz of [-7.5, 7.5]) {
    f.box(sx * 19, FZ + dz, 10, .5, 4.6, "#bdb7a6", PAVE); f.box(sx * 19, FZ + dz, 9.4, .55, 4.0, HEDGE, PAVE + .3);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) f.box(sx * 19 - 3.9 + i * 1.56, FZ + dz - .7 + j * 1.4, .6, .25, .6, ["#e24b6b", "#f2c230", "#f08a2c", "#ffffff"][(i + j) % 4]!, PAVE + .85);
  }
  for (const sx of [-1, 1]) for (const x of [14, 18, 22]) {
    const px = sx * x, pz = zf + 8.5;
    f.cyl(px, pz, .1, .13, 11, "#e7e9ea", PAVE, 8, true); f.cyl(px, pz, .6, .6, .34, CREAM2, PAVE, 10);
    f.box(px + .85, pz, 1.7, .38, .05, "#0a7a3e", 10.0); f.box(px + .85, pz, 1.7, .38, .05, "#f4f2ea", 9.62); f.box(px + .85, pz, 1.7, .38, .05, "#0a7a3e", 9.24);   // Nigerian flag
  }
  f.box(MX, ZF - 1.8, 12, 2.0, .8, CREAM, PAVE); f.box(MX, ZF - 1.8, 12.2, .22, .9, GOLD, PAVE + 2.0);
  CIVIC_SIGNS.push({ slug, text: "CITY HALL", sub: "MICHAEL CITY · CIVIC CENTRE", x: MX, y: 1.1 + PAVE, z: ZF - 1.38, w: 10.6, h: 1.6, ry: 0, bg: "#14161a", fg: "#f1cf6a", crest: true });
  // gatehouses either side of the vehicle gate (inside the wall)
  for (const sx of [-1, 1]) { const gx = sx * 7.7, gz = ZF - 4.4; f.box(gx, gz, 3.2, 2.9, 3.2, CREAM, PAVE); f.box(gx, gz, 3.8, .3, 3.8, CHAR, PAVE + 2.9); f.box(gx - sx * 0, gz + 1.62, 2.4, 1.4, .08, GL, PAVE + 1.0, GL2); f.box(gx, gz, 3.9, .1, 3.9, GOLD, PAVE + 3.2); }
  CIVIC_SIGNS.push({ slug, text: "SECURITY", x: 7.7, y: 2.5, z: ZF - 4.4 + 1.66, w: 2.2, h: .5, ry: 0, bg: "#1d2b3a", fg: "#f2e7b8" });
  for (const sx of [-1, 1]) for (const dz of [2, 9, 16, 23, 30, 36]) f.palm(sx * (XW / 2 - 3), zf + dz, 1);
  for (const sx of [-1, 1]) for (const dz of [-5, 5]) f.palm(sx * 11.8, FZ + dz * 1.2, 1);
  for (const [x, z] of [[-13.5, zf + 10.5], [13.5, zf + 10.5], [-26, zf + 20], [26, zf + 20], [-26, zf + 31], [26, zf + 31], [-11.5, ZF - 9.5], [11.5, ZF - 9.5]] as [number, number][]) lamp(f, x, z);
  // ---- perimeter: tall railing wall, gold finials, tall gate piers; the front gate carries a crest beam (sliding leaves are animated in CivicComplexExtras)
  for (const r of P.runs) fenceRun(f, r.x0, r.z0, r.x1, r.z1, r.gaps);
  f.box(0, ZF - .2, 11.4, .8, .8, CREAM, 5.6); f.box(0, ZF - .2, 11.6, .14, .9, GOLD, 5.6); f.box(0, ZF - .2, 11.6, .14, .9, GOLD, 6.34);
  CIVIC_SIGNS.push({ slug, text: "CITY HALL · CIVIC CENTRE", sub: "MICHAEL CITY", x: 0, y: 5.95, z: ZF + .24, w: 9.8, h: .8, ry: 0, bg: "#14161a", fg: "#f1cf6a" });
  for (const g of P.gates.filter(g => g.wall === "rear")) f.box(g.x, g.z, g.w + 1.4, .45, .5, CREAM, 5.6);
  const gs = P.gates.filter(g => g.wall === "rear");
  CIVIC_SIGNS.push({ slug, text: "ENTRY", x: gs[0]!.x, y: 6.05, z: ZR - .28, w: 2.4, h: .5, ry: Math.PI, bg: "#1f6b3f", fg: "#ffffff" }, { slug, text: "EXIT", x: gs[1]!.x, y: 6.05, z: ZR - .28, w: 2.4, h: .5, ry: Math.PI, bg: "#a52a2a", fg: "#ffffff" });
  // ---- rear asphalt car park (two bay rows + 6 m aisle), accessible bays, arrows, crossing, islands, lamps, parked vehicles
  const A0 = zb - 11, A1 = ZR + 1.2, AZ = (A0 + A1) / 2;
  f.slab(0, AZ, XW - 2.4, A0 - A1, ASPH, PAVE); f.slab(0, (A0 + zb - 4) / 2, XW - 2.4, zb - 4 - A0 + .1, "#7c7f84", PAVE - .004);
  const rowA = A0 - 5, rowB = A1 + 5;
  for (let x = X0 + 2.5; x <= X1 - 2.4; x += 3) { f.slab(x, A0 - 2.5, .12, 5, WHITE, PAVE + .006); f.slab(x, A1 + 2.5, .12, 5, WHITE, PAVE + .006); }
  for (const x of [-1.5, 1.5]) f.slab(x, A0 - 2.5, 2.7, 4.8, "#2d6fc4", PAVE + .004);
  f.slab(0, AZ - 4.2, 5, .12, WHITE, PAVE + .006);
  for (let x = X0 + 6; x < X1 - 5; x += 9) { f.slab(x, AZ, 2.6, .18, WHITE, PAVE + .006); f.slab(x + 1.1, AZ + .5, .16, .9, WHITE, PAVE + .006); f.slab(x + 1.1, AZ - .5, .16, .9, WHITE, PAVE + .006); }
  for (let i = 0; i < 7; i++) f.slab(-3 + i, zb - 2.9, .5, 2.4, WHITE, PAVE + .006);
  f.slab(X1 - 3, (A0 + zb) / 2 - 3, 1.6, A0 - zb + 6, "#e8c23a", PAVE + .004);
  for (const [x, z] of [[X0 + 1.8, AZ], [0, AZ - 1.2], [X1 - 6, AZ + 1.2]] as [number, number][]) { f.box(x, z, 2.2, .3, 2.2, HEDGE, PAVE); f.tree(x, z, .9); }
  for (const [x, z] of [[-14, AZ], [0, AZ + 2.2], [14, AZ], [-6, AZ - 2]] as [number, number][]) lamp(f, x, z);
  const cars: [number, number, number, string, string?][] = [[-20.5, rowA - 1, 0, "#d9d9db"], [-14.5, rowA - 1, 0, "#2f3f5c"], [-8.5, rowA - 1, 0, "#a5262d"], [9.5, rowA - 1, 0, "#15161a"], [15.5, rowA - 1, 0, "#f2f2f2", "#1f6b3f"], [21.5, rowA - 1, 0, "#4b5058"],
    [-19, rowB + 1, Math.PI, "#f0f0f0", "#1f6b3f"], [-10, rowB + 1, Math.PI, "#7b8794"], [-1, rowB + 1, Math.PI, "#1b1b1f"], [8, rowB + 1, Math.PI, "#c8c8cc"], [17, rowB + 1, Math.PI, "#f7f7f7", "#1f6b3f"], [23, rowB + 1, Math.PI, "#3c5f8f"]];
  for (const [x, z, t, c, s] of cars) f.car(x, z, t, c, s);
}
