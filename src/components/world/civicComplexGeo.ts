// MICHAEL CITY CIVIC CENTRE & PREMIUM LOUNGE COMPLEX (exterior). Two landmarks share one fenced site on the Civic District street:
//   "michael-city-hall"   : plot centre = origin, local +z = the public front (south), +x = east. Draws City Hall, the shared plaza (fountain, beds, flags,
//                           monument wall), the perimeter wall/fence for the whole site and the rear service yard + asphalt car park behind both buildings.
//   "michael-lounge-bar"  : its own plot 25.2 m east of City Hall; draws the Lounge Bar, its terrace and outdoor lounge.
// Everything is plain merged boxes/cylinders (no per-object materials), so the cost is a few thousand triangles.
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
/** Extra plot-local solids per landmark slug: [cx, cz, halfX, halfZ]. The main building footprint is added by michaelSolids itself. */
export const CIVIC_SOLIDS: Record<string, [number, number, number, number][]> = { "michael-city-hall": [], "michael-lounge-bar": [] };
/** Lounge plot centre relative to City Hall's plot centre (x). */
export const LOUNGE_DX = 25.2;

const PAVE = .16, GROUND = 0;
const CREAM = "#e9dfc6", CREAM2 = "#d8cdb0", GLASS = "#3f78b8", GLASS2 = "#5b93cf", CHAR = "#2b2f36", GOLD = "#d9b04c", ASPH = "#383b41", STONE = "#d9d4c6", GRASS = "#79a55a",
  HEDGE = "#2f6b34", WHITE = "#f4f2ea", BLACK = "#15161a", GREYAC = "#9aa0a6";

export function resetCivic() { CIVIC_SIGNS.length = 0; CIVIC_LAMPS.length = 0; CIVIC_SOLIDS["michael-city-hall"] = []; CIVIC_SOLIDS["michael-lounge-bar"] = []; }

function lamp(f: CF, x: number, z: number) {
  f.cyl(x, z, .07, .1, 4.8, "#3c4248", PAVE, 6, false); f.box(x, z, .55, .22, .55, "#f6e6b8", PAVE + 4.8);
  CIVIC_LAMPS.push([f.l.slug, x, z]);
}

/** Perimeter wall of the whole site (City Hall frame): cream plinth + black bars + pillars with warm lights; gaps are [centre, width]. */
function fenceRun(f: CF, x0: number, z0: number, x1: number, z1: number, gaps: [number, number][] = []) {
  const alongX = Math.abs(z1 - z0) < .01, a = alongX ? Math.min(x0, x1) : Math.min(z0, z1), b = alongX ? Math.max(x0, x1) : Math.max(z0, z1);
  const cuts = [...gaps].sort((p, q) => p[0] - q[0]); let cur = a;
  const seg = (s: number, e: number) => {
    if (e - s < .3) return; const L = e - s, m = (s + e) / 2;
    const px = alongX ? m : x0, pz = alongX ? z0 : m, w = alongX ? L : .4, d = alongX ? .4 : L;
    f.box(px, pz, w, .55, d, CREAM, GROUND);
    f.box(px, pz, alongX ? L : .08, 1.0, alongX ? .08 : L, BLACK, .55);
    f.box(px, pz, alongX ? L : .12, .1, alongX ? .12 : L, GOLD, 1.55);
  };
  const pillar = (p: number) => { const px = alongX ? p : x0, pz = alongX ? z0 : p; f.box(px, pz, .75, 2.3, .75, CREAM, GROUND); f.box(px, pz, .95, .2, .95, CREAM2, 2.3); f.box(px, pz, .45, .35, .45, "#ffe2a0", 2.5); };
  for (const [m, gw] of cuts) { seg(cur, m - gw / 2); pillar(m - gw / 2); pillar(m + gw / 2); cur = m + gw / 2; }
  seg(cur, b);
  const n = Math.max(1, Math.floor((b - a) / 7)); for (let i = 0; i <= n; i++) { const p = a + (b - a) * i / n; if (!cuts.some(([m, gw]) => Math.abs(p - m) < gw / 2 + 1)) pillar(p); }
}

export function cityHallCompound(f: CF) {
  resetCivic();
  const slug = f.l.slug, zf = f.zc + f.bd / 2, zb = f.zc - f.bd / 2, W = f.bw / 2, H = 12.6, FL = 4.2;
  const X0 = -f.sw / 2, X1 = f.sw / 2 + LOUNGE_DX - (f.sw - 16) / 2 + 0;       // site spans City Hall's plot and the Lounge plot (lounge plot is 16 m wide)
  const ZF = f.sd / 2, ZR = -f.sd / 2 - 24;                                  // front fence / rear fence (the car park lies behind the plot)
  const XC = (X0 + X1) / 2, XW = X1 - X0;
  // ---- ground: lawn, stone plaza, rear asphalt
  f.slab(XC, (ZF + ZR) / 2, XW - .2, ZF - ZR - .2, GRASS, GROUND + .01);
  f.slab(0, (zf + ZF) / 2 + .6, f.sw - 1.2, ZF - zf - 1.4, STONE, PAVE);                             // City Hall plaza
  f.slab(LOUNGE_DX, (-2.55 + ZF) / 2 + .6, 15, ZF + 2.55 - 1.4, "#cfc8ba", PAVE);                     // lounge terrace/yard
  f.slab(0, zf + 2.4, 16, 5.6, "#c9c2ae", PAVE + .01);                                                  // entrance forecourt
  f.slab(0, (zf + ZF) / 2 + 4.5, 3.4, ZF - zf - 8, "#bfb8a4", PAVE + .012);                             // central walkway to the gate
  for (const sx of [-1, 1]) f.slab(sx * 8.8, ZF - 8, 8.6, 2.2, "#bfb8a4", PAVE + .012);                 // cross walks
  // ---- building: cream stone wings, blue glass centre, charcoal piers, gold trim
  f.box(0, f.zc, f.bw, H, f.bd, CREAM, 0, CREAM2);
  for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) {
    for (let i = 0; i < 4; i++) f.box(sx * (W - 3.6 + (i % 2 ? 0 : -3.2) * 0 - i * 1.55 + 3.1), zf + .06, 1.1, 2.2, .1, GLASS, k * FL + 1.0);   // wing window strips (front)
    for (let z = zb + 3; z < zf - 2; z += 3.4) f.box(sx * (W + .06), z, .1, 2.2, 1.6, GLASS, k * FL + 1.0);                                    // side windows
  }
  f.box(0, f.zc, f.bw * .54, H, f.bd + 3.6, GLASS, 0, GLASS2);                                                         // projecting glass centre
  for (let k = 0; k < 3; k++) f.box(0, zf + 1.9, f.bw * .54 - 1, .35, .12, CHAR, k * FL + 3.9);
  for (let k = 0; k < 3; k++) f.box(0, zf + 1.86, f.bw * .54 - .4, 2.7, .1, "#8cc0ee", k * FL + .9);
  for (const sx of [-1, 1]) { f.box(sx * f.bw * .27, zf + 1.9, 1.1, H, 1.1, CHAR); f.box(sx * (f.bw * .27 + 1.2), zf + .1, .8, H, .6, CHAR); }
  f.box(0, f.zc, f.bw + .6, .5, f.bd + .6, GOLD, H); f.box(0, f.zc, f.bw + .3, 1.0, f.bd + .3, CREAM2, H + .5);       // gold cornice + parapet
  f.box(0, f.zc, f.bw * .54 + .5, .4, f.bd + 4.2, GOLD, H);
  // raised central glass tower with gold crown
  f.box(0, f.zc - 2, 10.5, 7.2, 13, GLASS, H + 1.5, GLASS2); f.box(0, f.zc - 2, 11.2, .5, 13.7, GOLD, H + 8.7);
  for (let k = 0; k < 2; k++) f.box(0, f.zc - 2 + 6.55, 9.6, 2.6, .1, "#8cc0ee", H + 2.2 + k * 3.2);
  for (const sx of [-1, 1]) f.box(sx * 5.4, f.zc - 2, .5, 7.2, 13.2, CHAR, H + 1.5);
  f.cyl(0, f.zc - 2, .1, .1, 4, "#cfd2d4", H + 9.2, 6, false); f.flag(0, f.zc - 2, 4);
  // rooftop AC units
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) f.box(sx * (W - 3), f.zc - 4 + i * 5, 2.2, 1.3, 1.6, GREYAC, H + 1.5);
  // ---- main entrance: raised portico, canopy, steps and wheelchair ramp
  f.box(0, zf + 2.3, 12, .45, 5.6, "#cfc9b6", 0);                                                               // raised terrace
  for (let k = 0; k < 4; k++) f.box(0, zf + 5.6 + k * .45, 9 - k * .3, .12 * (3 - k) + .12, .45, "#c3bdaa", 0);   // steps (visual)
  f.box(-7.3, zf + 5.2, 2.4, .5, 6.2, "#c8c2b0", 0);                                                              // ramp (visual)
  f.box(0, zf + 3.8, 10.5, .5, 5.2, CHAR, 4.9); f.box(0, zf + 6.4, 10.7, .14, .14, GOLD, 5.2);
  for (const x of [-4.8, -3, 3, 4.8]) f.box(x, zf + 6, .5, 4.7, .5, CREAM, .45);
  f.box(0, zf + 1.84, 4.4, 3.4, .14, "#cfe7ff", .3); f.box(0, zf + 1.78, 4.6, .15, .16, GOLD, 3.7);              // glass doors
  // ---- sign + crest
  CIVIC_SIGNS.push({ slug, text: "CITY HALL", sub: "MICHAEL CITY", x: 0, y: 10.4, z: zf + 1.95, w: 9.2, h: 2.2, ry: 0, bg: "#1c1e24", fg: "#f1cf6a", crest: true });
  // ---- rear: service section, secondary entrance, AC condensers, utility + waste, roller door
  const R = zb - .12;
  f.box(0, zb - 2.4, 9, .4, 4.2, CHAR, 3.6); f.box(0, zb - 2.4, 9.2, .12, 4.3, GOLD, 4.0);                         // rear canopy
  for (const sx of [-1, 1]) f.box(sx * 4.2, zb - 4.2, .4, 3.6, .4, CREAM, 0);
  f.box(0, zb - 1.3, 3.6, 2.9, .12, "#cfe7ff", .2);
  for (let k = 0; k < 3; k++) f.box(0, zb - 3.3 - k * .5, 7 - k * .4, .1 + .1 * (2 - k), .5, "#c3bdaa", 0);        // rear steps
  f.box(5.8, zb - 3.4, 2.2, .35, 5.4, "#c8c2b0", 0);                                                              // rear ramp
  CIVIC_SIGNS.push({ slug, text: "STAFF & SERVICE ENTRANCE", x: 0, y: 3.1, z: R, w: 6.4, h: .9, ry: Math.PI, bg: "#23262c", fg: "#e9dfc6" });
  for (let i = 0; i < 4; i++) f.box(-13 + i * 2.1, zb - 1.3, 1.8, 1.2, 1.3, GREYAC, 0);                          // AC condensers
  f.box(12.2, zb - 2.8, 4.6, 3.2, 3.2, CHAR, 0); f.box(12.2, zb - 4.45, 1.6, 2.2, .12, "#7a7f86", 0);              // utility enclosure + door
  CIVIC_SOLIDS[slug]!.push([12.2, zb - 2.8, 2.4, 1.7]);
  f.box(-11.2, zb - .06, 3.6, 3.3, .12, "#b9bdc2", 0); for (let k = 0; k < 6; k++) f.box(-11.2, zb - .13, 3.5, .08, .06, "#8e9399", .4 + k * .5);   // roller door
  f.box(-11.2, zb - 4.2, 5.2, .1, 6, "#9a9a92", .17);                                                              // loading apron
  for (let i = 0; i < 3; i++) f.box(-5.5 + i * 1.3, zb - 7.2, .9, 1.1, .9, ["#2f7d4a", "#2f5aa0", "#555b61"][i]!, 0);   // waste bins
  f.box(-4.1, zb - 7.2, 4.6, .9, .1, CREAM2, 0); f.box(-4.1, zb - 8.1, 4.6, 1.1, .1, CREAM2, 0);
  // ---- plaza: fountain, garden beds, flagpoles, monument wall, trees
  const FZ = zf + 14;
  f.cyl(0, FZ, 4.6, 4.6, .7, "#cfc9ba", PAVE, 20); f.cyl(0, FZ, 3.9, 3.9, .12, "#58b5d8", PAVE + .62, 20); f.cyl(0, FZ, .8, 1.1, 1.3, "#cfc9ba", PAVE + .6, 12); f.cyl(0, FZ, .2, .5, 2.0, "#bfe8f6", PAVE + 1.8, 8);
  CIVIC_SOLIDS[slug]!.push([0, FZ, 4.7, 4.7]);
  for (const sx of [-1, 1]) for (const dz of [-3, 4.4]) {
    f.box(sx * 9.6, FZ + dz, 7, .5, 3.2, "#bdb7a6", PAVE); f.box(sx * 9.6, FZ + dz, 6.4, .55, 2.6, HEDGE, PAVE + .3);
    for (let i = 0; i < 4; i++) f.box(sx * 9.6 - 2.4 + i * 1.6, FZ + dz, .6, .25, .6, ["#e24b6b", "#f2c230", "#f08a2c", "#ffffff"][i]!, PAVE + .85);
  }
  for (const sx of [-1, 1]) { f.cyl(sx * 11, zf + 6.4, .1, .13, 10, "#e7e9ea", PAVE, 8, true); f.flag(sx * 11, zf + 6.4, 10); f.cyl(sx * 11, zf + 6.4, .6, .6, .3, CREAM2, PAVE, 10); }
  f.box(-11, f.sd / 2 - 1.8, 9, 1.9, .7, CREAM, PAVE); f.box(-11, f.sd / 2 - 1.8, 9.2, .2, .8, GOLD, PAVE + 1.9);
  CIVIC_SIGNS.push({ slug, text: "CITY HALL", sub: "MICHAEL CITY · CIVIC CENTRE", x: -11, y: 1.0 + PAVE, z: f.sd / 2 - 1.42, w: 8.2, h: 1.4, ry: 0, bg: "#1c1e24", fg: "#f1cf6a" });
  CIVIC_SOLIDS[slug]!.push([-11, f.sd / 2 - 1.8, 4.6, .5]);
  for (const sx of [-1, 1]) for (const dz of [1.5, 8, 21]) f.palm(sx * 15.4, zf + dz, 1);
  for (let i = 0; i < 3; i++) f.palm(15.6 + (i + 1) * 0, ZF - 3 - i * 0, 1);
  for (const [x, z] of [[-9, zf + 5], [9, zf + 5], [-15, zf + 11], [15, zf + 11]] as [number, number][]) lamp(f, x, z);
  // ---- perimeter: front wall with a 4 m pedestrian gate per building, side walls, rear wall with entry + exit vehicle gate
  fenceRun(f, X0 + .1, ZF - .2, X1 - .1, ZF - .2, [[0, 4.6], [LOUNGE_DX, 4.2]]);
  fenceRun(f, X0 + .1, ZF - .2, X0 + .1, ZR + .2); fenceRun(f, X1 - .1, ZF - .2, X1 - .1, ZR + .2);
  fenceRun(f, X0 + .1, ZR + .2, X1 - .1, ZR + .2, [[2, 4.4], [8, 4.4]]);
  CIVIC_SIGNS.push({ slug, text: "ENTRY", x: 2, y: 3.3, z: ZR + .6, w: 2.2, h: .7, ry: Math.PI, bg: "#1f6b3f", fg: "#ffffff" }, { slug, text: "EXIT", x: 8, y: 3.3, z: ZR + .6, w: 2.2, h: .7, ry: Math.PI, bg: "#a52a2a", fg: "#ffffff" });
  // ---- rear asphalt car park (two bay rows + 6 m aisle), accessible bays, arrows, crossing, landscape islands, lamps, parked vehicles
  const A0 = zb - 11, A1 = ZR + 1.2, AZ = (A0 + A1) / 2;
  f.slab(XC, AZ, XW - 2.4, A0 - A1, ASPH, PAVE); f.slab(XC, (A0 + zb - 4) / 2, XW - 2.4, zb - 4 - A0 + .1, "#7c7f84", PAVE - .004);
  const rowA = A0 - 5, rowB = A1 + 5;
  for (let x = X0 + 2.5; x <= X1 - 2.4; x += 3) { f.slab(x, A0 - 2.5, .12, 5, WHITE, PAVE + .006); f.slab(x, A1 + 2.5, .12, 5, WHITE, PAVE + .006); }
  for (const x of [-1.5, 1.5]) f.slab(x, A0 - 2.5, 2.7, 4.8, "#2d6fc4", PAVE + .004);                                     // accessible bays
  f.slab(0, AZ - 4.2, 5, .12, WHITE, PAVE + .006);
  for (let x = X0 + 6; x < X1 - 5; x += 9) { f.slab(x, AZ, 2.6, .18, WHITE, PAVE + .006); f.slab(x + 1.1, AZ + .5, .16, .9, WHITE, PAVE + .006); f.slab(x + 1.1, AZ - .5, .16, .9, WHITE, PAVE + .006); }
  for (let i = 0; i < 7; i++) f.slab(-3 + i, zb - 2.9, .5, 2.4, WHITE, PAVE + .006);                                            // zebra crossing
  f.slab(X1 - 3, (A0 + zb) / 2 - 3, 1.6, A0 - zb + 6, "#e8c23a", PAVE + .004);                                                // emergency access lane
  for (const [x, z] of [[X0 + 1.8, AZ], [XC, AZ - 1.2]] as [number, number][]) { f.box(x, z, 2.2, .3, 2.2, HEDGE, PAVE); f.tree(x, z, .9); }
  for (const [x, z] of [[-12, AZ], [0, AZ + 2.2], [14, AZ], [26, AZ + 2]] as [number, number][]) lamp(f, x, z);
  const cars: [number, number, number, string, string?][] = [[-13.5, rowA - 1, 0, "#d9d9db"], [-10.5, rowA - 1, 0, "#2f3f5c"], [-4.5, rowA - 1, 0, "#a5262d"], [7.5, rowA - 1, 0, "#15161a"], [10.5, rowA - 1, 0, "#f2f2f2", "#1f6b3f"], [19.5, rowA - 1, 0, "#4b5058"],
    [-11, rowB + 1, Math.PI, "#f0f0f0", "#1f6b3f"], [-5, rowB + 1, Math.PI, "#7b8794"], [4, rowB + 1, Math.PI, "#1b1b1f"], [13, rowB + 1, Math.PI, "#c8c8cc"], [22, rowB + 1, Math.PI, "#f7f7f7", "#1f6b3f"], [28, rowB + 1, Math.PI, "#3c5f8f"]];
  for (const [x, z, t, c, s] of cars) f.car(x, z, t, c, s);
}

export function loungeBarCompound(f: CF) {
  const slug = f.l.slug, zf = f.zc + f.bd / 2, zb = f.zc - f.bd / 2, W = f.bw / 2, FL = 4.5, H = 9.3;
  const PURPLE = "#8a3dd8", PINK = "#ff3fb0", GOLDB = "#e5b84f";
  // body: black/charcoal masses with floor-to-ceiling glass, neon trim, gold mullions
  f.box(0, f.zc, f.bw, H, f.bd, "#1d1f24", 0, "#0e0f12");
  f.box(0, zf + .06, f.bw - .8, 3.9, .12, "#6e4aa6", .35); f.box(0, zf + .06, f.bw - .8, 3.6, .12, "#7a56b4", FL + .5);
  for (let i = -3; i <= 3; i++) { f.box(i * (f.bw - .8) / 6, zf + .12, .14, 3.9, .14, GOLDB, .35); f.box(i * (f.bw - .8) / 6, zf + .12, .14, 3.6, .14, GOLDB, FL + .5); }
  for (const sx of [-1, 1]) { f.box(sx * (W + .06), f.zc, .1, 3.3, f.bd - 3, "#6e4aa6", .6); f.box(sx * (W + .06), f.zc, .1, 3.1, f.bd - 3, "#6e4aa6", FL + .7); }
  f.box(0, zf + .1, f.bw + .2, .22, .22, PURPLE, FL - .2); f.box(0, zf + .1, f.bw + .2, .22, .22, PINK, H - .1);
  f.box(0, f.zc, f.bw + .5, .4, f.bd + .5, GOLDB, H); f.box(0, f.zc, f.bw + .2, 1.0, f.bd + .2, "#15161a", H + .4);
  // first-floor glass balcony / terrace
  f.box(0, zf + 1.4, f.bw + 1, .3, 3.2, "#23262c", FL - .3); f.box(0, zf + 2.95, f.bw + 1, 1.1, .08, "#9fd0e8", FL); f.box(0, zf + 2.97, f.bw + 1.1, .1, .12, GOLDB, FL + 1.05);
  for (const sx of [-1, 1]) f.box(sx * (W + .45), zf + 1.4, .08, 1.1, 3.2, "#9fd0e8", FL);
  for (const sx of [-1, 1]) f.box(sx * (W - .6), zf + 2.7, .3, FL - .3, .3, GOLDB, 0);
  for (let i = 0; i < 2; i++) { f.box(-2.3 + i * 4.6, zf + 1.6, 1.4, .5, 1.4, "#3a2a55", FL); f.cyl(-2.3 + i * 4.6, zf + 1.6, .5, .5, .05, "#f0ece0", FL + .8, 10); }
  // rooftop seating: parapet glass, tables, umbrellas, AC units
  for (let i = 0; i < 2; i++) { const x = -2.4 + i * 4.8, z = f.zc + 1 + i * 2; f.cyl(x, z, .6, .6, .08, "#f0ece0", H + 1.1, 10); f.cyl(x, z, .05, .05, 1.1, "#444", H + .4, 5, false); f.cyl(x, z, .08, 1.5, .5, i ? "#b890e0" : "#e9d6a0", H + 2.7, 10); f.cyl(x, z, .04, .04, 2.4, "#444", H + .4, 5, false); }
  for (let i = 0; i < 2; i++) f.box(-3 + i * 6, zb + 2.8, 2.2, 1.2, 1.5, GREYAC, H + .4);
  f.box(0, zf + .06, f.bw - 1, 1.1, .1, "#9fd0e8", H + .4);
  // signage: big illuminated "Lounge Bar", neon cocktail glass, side column with four boards
  CIVIC_SIGNS.push({ slug, text: "Lounge Bar", sub: "PREMIUM LOUNGE", x: 0, y: FL + 4.1, z: zf + .3, w: 9.6, h: 1.8, ry: 0, bg: "#0e0f12", fg: PINK, neon: true });
  f.box(0, zf + .22, 10, 2.0, .12, GOLDB, FL + 3.0);
  const GX = W - .9;   // neon glass on the roof edge
  f.cyl(GX, zf - .2, .06, .06, .9, PINK, H + 1.4, 6, false); f.cyl(GX, zf - .2, .08, .55, .7, PINK, H + 2.3, 10, false); f.box(GX, zf - .2, .8, .06, .8, PINK, H + 1.3);
  f.box(-W - 1.9, zf + 1.8, 1.5, 6.2, .5, "#15161a", 0); f.box(-W - 1.9, zf + 1.8, 1.7, .25, .6, GOLDB, 6.2);
  CIVIC_SOLIDS[slug]!.push([-W - 1.9, zf + 1.8, .9, .35]);
  ["DRINKS", "LOUNGE", "MUSIC", "VIP AREA"].forEach((t, i) => CIVIC_SIGNS.push({ slug, text: t, x: -W - 1.9, y: 5.4 - i * 1.3, z: zf + 2.08, w: 1.4, h: 1.0, ry: 0, bg: i === 3 ? "#2a1346" : "#15161a", fg: i === 3 ? GOLDB : i % 2 ? PINK : "#b98cff", neon: true }));
  // service / staff entrance + rear access
  f.box(0, zb - 1.6, 4.2, .3, 2.6, "#23262c", 3.3); f.box(0, zb - .06, 1.6, 2.5, .1, "#8d9399", 0); f.box(0, zb - .8, 2.4, .2, 1.4, "#b9b6ab", 0);
  CIVIC_SIGNS.push({ slug, text: "STAFF ONLY", x: 0, y: 3.9, z: zb - .2, w: 2.6, h: .6, ry: Math.PI, bg: "#23262c", fg: "#e9dfc6" });
  for (let i = 0; i < 3; i++) f.box(-W - .9, zb - 1 - i * 1.2, .9, 1.1, .9, ["#2f7d4a", "#555b61", "#2f5aa0"][i]!, 0);
  f.box(W - 1.2, zb - 1.4, 2.4, 1.2, 1.3, GREYAC, 0);
  // outdoor lounge: sofas, round tables with umbrellas, planters, palms
  const OZ = zf + 8;
  for (let r = 0; r < 2; r++) for (const sx of [-1, 1]) {
    const x = sx * 3.9, z = OZ + r * 7;
    f.box(x, z, 2.6, .5, 1.0, "#2a1e3c", PAVE); f.box(x, z + (sx > 0 ? .6 : .6), 2.6, .9, .25, "#2a1e3c", PAVE + .3);
    f.cyl(sx * .2 + (sx > 0 ? -.3 : .3) * 0, z + 2, .55, .55, .5, "#e9e6dc", PAVE, 10); f.cyl(x * .6, z + 2.2, .04, .04, 2.6, "#444", PAVE, 5, false);
    f.cyl(x * .6, z + 2.2, .08, 1.7, .5, (r + (sx > 0 ? 1 : 0)) % 2 ? "#b890e0" : "#f2c0e0", PAVE + 2.6, 10);
  }
  for (const sx of [-1, 1]) for (const z of [zf + 4.2, zf + 18]) { f.box(sx * 6.6, z, .9, .7, .9, "#2d4a30", PAVE); f.palm(sx * 6.6, z, .9); }
  for (let i = 0; i < 3; i++) f.box(-4 + i * 4, zf + 5.2, 1.6, .55, .7, HEDGE, PAVE);
  for (const [x, z] of [[-6.2, zf + 10], [6.2, zf + 10]] as [number, number][]) lamp(f, x, z);
}
