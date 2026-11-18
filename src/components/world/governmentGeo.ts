// MICHAEL CITY - Government House exterior and compound. Real 3D geometry baked into the static world chunks.
// Local frame (landmark "michael-government", side N): origin = slot centre (world -134.7, 405); local +z runs toward the gate / causeway (world -z).
// The walled yard is x -90.7..91.3, z -41..79 (local). Gate at z = 79 (the original gate position); building facade z = -4; rear fence z = -41.
export type GF = {
  box(lx: number, lz: number, w: number, h: number, d: number, col: string, y0?: number, top?: string): void;
  cyl(lx: number, lz: number, r0: number, r1: number, h: number, col: string, y0?: number, seg?: number, cap?: boolean): void;
  slab(lx: number, lz: number, w: number, d: number, col: string, y?: number): void;
  gable(lx: number, lz: number, w: number, d: number, rise: number, col: string, y0: number, over?: number): void;
  tree(lx: number, lz: number, s?: number): void;
  palm(lx: number, lz: number, s?: number): void;
  car(lx: number, lz: number, turn: number, body: string, stripe?: string): void;
  flag(lx: number, lz: number, h?: number): void;
};
const CREAM = "#ede3c8", WHITE = "#f6f2e6", GREEN = "#1d5a3a", GOLD = "#c9a64b", GLASS = "#3f8f6a", GLASS2 = "#2c7a58", STONE = "#d8d2c0", STONE2 = "#b9b2a0", ROOF = "#8d8a80", ASPH = "#44474c";
const LINE = "#eeece0", KERB = "#cfc9b6", HEDGE = "#3f7a3a", POST = "#3c4248";
/** Yard limits (local). */
const XL = -90.7, XR = 91.3, ZB = -41, ZF = 79;
export const GOV_FOUNTAIN = { x: 0, z: 39 };
/** Street / security lamp posts (local x, z). Heads glow at night (GovernmentExtras). */
export const GOV_LAMPS: [number, number][] = (() => {
  const o: [number, number][] = [];
  for (const s of [-1, 1]) {
    for (const z of [62, 70]) o.push([s * 7.4, z]);                                   // entrance avenue
    o.push([s * 14, 14], [s * 28, 14], [s * 38, 8]);                                   // plaza
    o.push([s * 30, 40.5], [s * 55, 40.5], [s * 42, 56.5], [s * 64, 56.5]);            // parking aisles
    o.push([s * 80, 26], [s * 80, 2], [s * 80, -22], [s * 42, -2], [s * 42, -30], [s * 40, -37.6]);   // service road + building corners
  }
  for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * Math.PI * 2; o.push([Math.cos(a) * 20.6, 39 + Math.sin(a) * 20.6]); }   // round the fountain loop
  o.push([-12, 37.6], [12, 37.6]);
  return o;
})();
/** Plot-local solids [cx, cz, halfX, halfZ] (collision for walking). The open forecourt, stairs, roads and lots stay walkable. */
export const GOV_SOLIDS: [number, number, number, number][] = [
  [0, -16, 41, 14],                                           // main building + plinth
  [-9, 79, 1.2, 1.3], [9, 79, 1.2, 1.3], [0, 79, 1.7, 1.7],    // gate pillars + central guardhouse
  [-50.35, 79, 40.35, .3], [15.7, 79, 5.7, .3], [58.45, 79, 32.85, .3],   // front wall (vehicle gate -7.8..7.8, pedestrian gate 21.4..25.6)
  [XL, 19, .3, 60], [XR, 19, .3, 60], [(XL + XR) / 2, ZB, (XR - XL) / 2, .3],   // side fences + rear wall
  [0, 39, 8.2, 8.2],                                          // fountain basin
  [-60, 12, 5.6, 3.3],                                        // security administration post
  [62, -6, 7.2, 4.7], [62, 14, 6.2, 4.2],                      // maintenance building, vehicle garage
  [50, -24, 2.6, 2.1], [60, -26, 2.3, 2.3], [66, -26, 2.3, 2.3], [72, -18, 2.1, 1.6],   // utility yard
  [-62, -16, 1.4, 3.2], [-75.5, -25, 2.6, 1.9],                // helicopter, pilots' shelter
  [29, 76.3, 1.3, 1.3],                                       // pedestrian guard hut
  [14.6, 69, 1.1, 1.1], [-14.6, 69, 1.1, 1.1],                // inspection kiosks
  [63, 35, 5.2, 1.4],                                         // official bus
];
export type GovSign = { text: string; sub?: string; x: number; y: number; z: number; w: number; h: number; ry: number; bg: string; fg: string; post?: boolean };
const DG = "#14412b", GD = "#f2d98a", BL = "#1f4f8a", RD = "#7a1f1f", DK = "#1b2430";
export const GOV_SIGNS: GovSign[] = [
  { text: "GOVERNMENT HOUSE", x: 0, y: 19.35, z: -3.9, w: 13.5, h: 1.5, ry: 0, bg: DG, fg: GD },
  { text: "GOVERNMENT HOUSE", sub: "STATE GOVERNMENT", x: -30, y: 1.75, z: 79.45, w: 19, h: 2.1, ry: 0, bg: "#171c1a", fg: GD },
  { text: "ENTRY", x: 4.8, y: 5.35, z: 81.32, w: 3.4, h: .75, ry: 0, bg: DG, fg: "#ffffff" },
  { text: "EXIT", x: -4.8, y: 5.35, z: 81.32, w: 3.4, h: .75, ry: 0, bg: RD, fg: "#ffffff" },
  { text: "SECURITY CHECK", x: 0, y: 5.35, z: 81.32, w: 3.2, h: .75, ry: 0, bg: DK, fg: GD },
  { text: "PEDESTRIANS", x: 23.5, y: 3.45, z: 79.5, w: 3, h: .45, ry: 0, bg: DG, fg: "#ffffff" },
  { text: "20 km/h", x: 7.4, y: 2.5, z: 73, w: 1.1, h: 1.1, ry: 0, bg: "#ffffff", fg: "#c02020", post: true },
  { text: "20 km/h", x: -7.4, y: 2.5, z: 66, w: 1.1, h: 1.1, ry: Math.PI, bg: "#ffffff", fg: "#c02020", post: true },
  { text: "VIP DROP-OFF", x: 0, y: 4.75, z: 27.06, w: 6.4, h: .55, ry: 0, bg: DG, fg: GD },
  { text: "VIP PARKING", x: -37, y: 3.3, z: 38.2, w: 3.4, h: .9, ry: 0, bg: DG, fg: GD, post: true },
  { text: "ACCESSIBLE", x: -58.5, y: 2.8, z: 38.2, w: 3.4, h: .8, ry: 0, bg: BL, fg: "#ffffff", post: true },
  { text: "VISITOR PARKING", x: -48, y: 3.3, z: 56.5, w: 4.2, h: .9, ry: 0, bg: BL, fg: "#ffffff", post: true },
  { text: "STAFF PARKING", x: 48, y: 3.3, z: 56.5, w: 3.8, h: .9, ry: 0, bg: BL, fg: "#ffffff", post: true },
  { text: "MOTORCYCLES", x: 35.5, y: 2.6, z: 38.2, w: 3.2, h: .8, ry: 0, bg: "#444b52", fg: "#ffffff", post: true },
  { text: "GOVT FLEET", x: 62.3, y: 3.6, z: 57.8, w: 3.4, h: .9, ry: 0, bg: DG, fg: GD, post: true },
  { text: "SECURITY ADMIN", x: -60, y: 3.85, z: 15.3, w: 5.6, h: .6, ry: 0, bg: DK, fg: GD },
  { text: "MAINTENANCE", x: 62, y: 4.6, z: -1.45, w: 5, h: .6, ry: 0, bg: DK, fg: GD },
  { text: "GOVT GARAGE", x: 62, y: 3.7, z: 18.05, w: 4, h: .6, ry: 0, bg: DK, fg: GD },
];

export function governmentHouse(f: GF) {
  const B = f.box.bind(f), C = f.cyl.bind(f), S = f.slab.bind(f);
  const ring = (x: number, z: number, w: number, d: number, y: number, h: number, col: string) => { B(x, z - d / 2 + .15, w, h, .3, col, y); B(x, z + d / 2 - .15, w, h, .3, col, y); B(x - w / 2 + .15, z, .3, h, d - .6, col, y); B(x + w / 2 - .15, z, .3, h, d - .6, col, y); };
  const arrow = (x: number, z: number, dir: 1 | -1) => { S(x, z, .36, 1.8, "#f2f2ea", .105); [1.5, .95, .4].forEach((w, i) => S(x, z + dir * (1.05 + i * .3), w, .3, "#f2f2ea", .105)); };
  const FZ = -4, WALL = "#e8dfc7", PIL = "#d6ccb2";

  // mown lawn: alternating stripes plus tufts and wild-flower patches so the grass is not one flat colour
  for (let x = XL + 3.5; x < XR; x += 14) S(x + 3.5, 19, 7, 119, "#6e9f52", .03);
  for (let x = XL + 10.5; x < XR; x += 14) S(x + 3.5, 19, 7, 119, "#82b25f", .03);
  const nogo: [number, number, number, number][] = [[0, 39, 24, 24], [0, 68, 30, 24], [0, 8, 66, 28], [0, -16, 84, 32], [48.5, 51, 46, 44], [-48.5, 51, 46, 44], [0, 25.5, 170, 8], [80, -5.5, 8, 70], [-80, -5.5, 8, 70], [0, -37.6, 170, 6], [62, 4, 22, 36], [-60, 8, 16, 14], [-62, -16, 30, 30], [50, -24, 30, 14]];
  let tuft = 0;
  for (let k = 0; k < 900 && tuft < 140; k++) {
    const h = (n: number) => { const v = Math.sin(k * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };
    const x = XL + 4 + h(1) * (XR - XL - 8), z = ZB + 4 + h(2) * (ZF - ZB - 8);
    if (nogo.some(([cx, cz, w, d]) => Math.abs(x - cx) < w / 2 && Math.abs(z - cz) < d / 2)) continue;
    tuft++;
    if (h(3) < .18) { B(x, z, 1.4, .22, 1.4, "#4f8a3a", .03); B(x, z, .3, .3, .3, ["#f3d34a", "#ffffff", "#e8708a", "#b48be0"][Math.floor(h(4) * 4)]!, .2); B(x + .4, z + .3, .25, .26, .25, ["#f3d34a", "#ffffff", "#e8708a"][Math.floor(h(5) * 3)]!, .2); }
    else { B(x, z, .5, .35, .12, "#4a8a3c", .03); B(x, z, .12, .4, .5, "#5a9a45", .03); B(x + .15, z + .1, .3, .28, .3, "#3f7a35", .03); }
  }
  // ================================================================ GROUND: plaza, fountain loop, avenue, service road
  S(0, 14, 62, 12, STONE, .16);                                                       // stone-paved plaza (z 8..20)
  for (let k = -15; k <= 15; k++) S(k * 2, 14, .06, 12, STONE2, .165);
  for (const z of [11, 14, 17]) S(0, z, 62, .06, STONE2, .165);
  B(0, 20.1, 62.4, .22, .35, STONE, 0);
  // fountain loop (roundabout) in the middle of the forecourt
  C(0, 39, 19, 19, .04, ASPH, .05, 44);
  C(0, 39, 12.9, 12.9, .25, "#d3cdb9", .05, 36); C(0, 39, 12.4, 12.4, .22, "#5f9a49", .05, 36);
  // entrance avenue: one lane in (right), one lane out, planted median
  S(0, 68.5, 12.6, 21, ASPH, .09);
  S(0, 68.5, 1.5, 17, "#7fae62", .1); for (const sx of [-1, 1]) B(sx * .85, 68.5, .22, .18, 17, "#d8d2c0", .05);
  for (const sx of [-1, 1]) S(sx * 6, 68.5, .14, 21, "#f2f2ea", .1);                   // edge lines
  arrow(3.6, 72, -1); arrow(3.6, 64, -1); arrow(-3.6, 70, 1); arrow(-3.6, 62.5, 1);    // in-lane arrows toward the house, out-lane arrows toward the gate
  for (const sx of [-1, 1]) S(sx * 3.6, 75.6, 4.4, .3, "#f2f2ea", .105);              // stop lines at the barriers
  for (let x = -5.4; x <= 5.5; x += 1.2) if (Math.abs(x) > .9) S(x, 60.6, .6, 3, "#f2f2ea", .105);   // zebra crossing
  // inspection bays beside the avenue, with canopy and kiosk
  for (const s of [-1, 1]) {
    S(s * 9.6, 69, 6.8, 8.4, ASPH, .09);
    for (let k = 0; k < 4; k++) B(s * (7.6 + k * 1.3), 69, .35, .04, 7.4, "#e3a82c", .095);
    B(s * 9.6, 69, 6.6, .22, 7.8, "#c5ccd1", 3.2); B(s * 9.6, 69, 6.8, .1, 8, GREEN, 3.42);
    for (const px of [s * 6.6, s * 12.6]) for (const pz of [65.4, 72.6]) C(px, pz, .1, .1, 3.2, "#77808a", 0, 6, false);
    B(s * 14.6, 69, 2, 2.6, 2, "#e4dcc6", 0, ROOF); B(s * 13.55, 69, .1, 1.1, 1.4, GLASS, 1);
  }
  // service road round the building (5 m, for maintenance and VIP movements) + rear lane
  S(-50, 25.5, 62, 5, ASPH, .09); S(50, 25.5, 62, 5, ASPH, .09);
  for (const s of [-1, 1]) S(s * 80, -5.5, 5, 67, ASPH, .09);
  S(0, -37.6, 160, 4, ASPH, .09);
  for (const s of [-1, 1]) for (let z = -34; z < 22; z += 4) S(s * 80, z, .1, 1.6, LINE, .1);
  // pedestrian paths from the pedestrian gate and from the west lot to the plaza
  for (const s of [-1, 1]) S(s * 23.5, 49.5, 3.2, 56, STONE, .1);
  // front garden: flower beds, clipped hedges and palms flanking the ceremonial stairs
  for (const s of [-1, 1]) {
    B(s * 26.5, 1.9, 26, .95, 1.1, HEDGE, 0);
    for (let k = 0; k < 8; k++) B(s * (14.8 + k * 3.1), 4.5, 2.7, .3, 1.7, ["#d94b6a", "#e5b343", "#e86a2a", "#c64fa8", "#e5b343", "#d94b6a", "#e86a2a", "#c64fa8"][k]!, .12);
    B(s * 26.5, 7, 26, .5, .7, HEDGE, 0);
  }

  // ================================================================ THE BUILDING (3 levels, symmetrical, ~80 m wide)
  B(0, -16, 82, .6, 28, "#cfc6af", 0);                                                 // plinth
  B(0, .2, 28, .6, 4.4, "#d8cfb8", 0);                                                 // portico terrace
  // central block (3 levels)
  B(0, -16, 26, 20.4, 24, CREAM, .6, ROOF);
  for (const y of [6.8, 13.6]) B(0, -16, 26.8, .4, 24.8, "#e4d8b6", y);
  ring(0, -16, 26.8, 24.8, 20.5, .7, GOLD);
  B(0, FZ + .02, 20, 16.8, .14, GLASS, 1.6);                                           // green curtain wall
  for (let i = -4; i <= 4; i++) B(i * 2.5, FZ + .08, .24, 16.8, .12, GREEN, 1.6);
  for (const y of [7.2, 13.2]) B(0, FZ + .08, 20.2, .22, .12, GREEN, y);
  B(0, FZ + .1, 6.6, 4.5, .16, GOLD, .6); B(0, FZ + .15, 6.2, 4.1, .14, "#2e7658", .7); B(0, FZ + .2, .12, 4.1, .16, GOLD, .7);   // gold-framed glass doors
  // portico: eight tall columns, entablature, pediment, crest
  for (const x of [-9.8, -7, -4.2, 4.2, 7, 9.8]) { C(x, -1.6, .95, .95, .45, "#e2d8bd", .6, 14); C(x, -1.6, .78, .7, 10.2, "#f4efde", 1.05, 14); C(x, -1.6, 1.0, 1.0, .5, GOLD, 11.25, 14); }
  B(0, -2.3, 23.4, 1.6, 5.4, "#efe6cb", 11.75, ROOF); B(0, -2.3, 23.6, .22, 5.5, GOLD, 13.35);
  f.gable(0, -2.3, 23, 5.2, 3.0, "#e9dfc4", 13.6, .1);
  B(0, .38, 2.6, 2.6, .14, GOLD, 13.9); B(0, .46, 2.1, 2.1, .12, GREEN, 14.15); B(0, .54, .14, 1.7, .08, WHITE, 14.4); B(0, .54, 1.7, .14, .08, WHITE, 15.15);   // government crest
  // inner wings (3 levels) + balcony
  for (const s of [-1, 1]) {
    const x = s * 22;
    B(x, -14, 18, 14.4, 20, CREAM, .6, ROOF); ring(x, -14, 18.6, 20.6, 14.5, .6, GOLD);
    for (const y of [5.2, 9.8]) B(x, -14, 18.6, .3, 20.6, "#e4d8b6", y);
    for (let i = 0; i < 6; i++) for (const y of [1.5, 6.1, 10.7]) { const wx = s * (14.5 + i * 2.9); B(wx, FZ + .03, 2.4, 3.4, .1, WHITE, y - .2); B(wx, FZ - .05 + .1, 2.0, 3.0, .1, GLASS2, y); B(wx, FZ + .12, .1, 3.0, .1, GREEN, y); }
    for (let i = 0; i < 6; i++) for (const y of [1.5, 6.1, 10.7]) B(s * (14.5 + i * 2.9), -24.05, 2.0, 3.0, .1, GLASS2, y);   // rear windows
    B(x, -3.3, 17.4, .25, 1.6, "#e0d6b8", 5.2); B(x, -2.6, 17.4, .9, .08, "#9fd6b8", 5.45);                               // balcony + glass rail
    for (let i = 0; i <= 7; i++) B(s * (13.8 + i * 2.3), -2.6, .16, 1.0, .16, WHITE, 5.45);
    B(x, -15, 6, 1.8, 5, "#d6cfbb", 15); B(x + s * 3, -9, 2, 1.2, 2, "#777777", 15);                                       // rooftop plant rooms
    B(x, -4.2, 18.6, .7, .3, WHITE, 15);
  }
  // end pavilions (3 levels, dark-green capped)
  for (const s of [-1, 1]) {
    const x = s * 35.5;
    B(x, -15, 9, 18.4, 22, CREAM, .6, ROOF); B(x, -15, 9.6, .9, 22.6, GREEN, 19, "#2a6b48"); ring(x, -15, 9.4, 22.4, 18.5, .5, GOLD);
    for (const y of [6.3, 11.8]) B(x, -15, 9.4, .3, 22.4, "#e4d8b6", y);
    for (const y of [1.5, 7.0, 12.5]) for (const dx of [-2.8, 0, 2.8]) { B(x + dx, FZ + .03, 2.4, 3.8, .1, WHITE, y - .2); B(x + dx, FZ + .08, 2.0, 3.4, .1, GLASS, y); B(x + dx, FZ + .13, .1, 3.4, .1, GREEN, y); B(x + dx, -26.05, 2.0, 3.4, .1, GLASS2, y); }
    for (let i = 0; i < 5; i++) for (const y of [1.5, 7.0, 12.5]) B(s * 40.05, -7.5 - i * 4, .1, 3.4, 2.2, GLASS2, y);
  }
  // rear facade (visible from the waterfront)
  B(0, -28.05, 20, 16.8, .12, GLASS, 1.6); for (let i = -4; i <= 4; i++) B(i * 2.5, -28.1, .24, 16.8, .1, GREEN, 1.6);
  B(0, -31.6, 34, .5, 3.2, "#e0d6b8", 0); B(0, -33.1, 34, .9, .1, "#9fd6b8", .6); for (let i = 0; i <= 8; i++) B(-16 + i * 4, -33.1, .16, 1.0, .16, WHITE, .6);
  B(0, -34.4, 12, .3, 1.4, "#d8cfb8", 0);
  // central lantern roof + dome
  C(0, -16, 4.4, 4.4, 3.4, GLASS, 21, 20); C(0, -16, 4.7, .9, 2.8, "#efe6cb", 24.4, 20); C(0, -16, .14, .14, 2.4, GOLD, 27.2, 6);
  B(0, -9, 6, .6, 1.4, "#d6cfbb", 21);
  // ================================================================ CEREMONIAL STAIRS, balustrades, flags
  for (let k = 0; k < 6; k++) B(0, 2.85 + k * .9, 26, .55 - k * .09, .9, "#e8e0cc", 0, "#f3ecd8");
  for (const s of [-1, 1]) { B(s * 13.6, 5.2, .7, 1.0, 5.9, "#efe7d2", 0); B(s * 13.6, 8.3, 1.2, 1.5, 1.2, "#e2d8bd", 0); C(s * 13.6, 8.3, .4, .4, .5, GOLD, 1.5, 8); }
  f.flag(-16.5, 5.5, 13); f.flag(16.5, 5.5, 13); f.flag(-30, 11.5, 12); f.flag(30, 11.5, 12); f.flag(-12, 77, 11); f.flag(12, 77, 11);

  // bronze statue of Unity: a standing figure holding a torch aloft, laurel wreath at the base
  const BRZ = "#8a6a3a", BRZ2 = "#a9814a";
  const statue = (x: number, z: number, y: number) => {
    B(x - .28, z, .38, 1.5, .4, BRZ, y); B(x + .28, z, .38, 1.5, .4, BRZ, y);                // legs
    B(x, z, 1.1, 1.5, .6, BRZ2, y + 1.5);                                                      // torso / robe
    B(x, z, 1.5, .45, .7, BRZ, y + 1.2);                                                       // sash / hem
    B(x - .85, z, .3, 1.3, .35, BRZ, y + 1.3); B(x + .85, z, .3, 1.0, .35, BRZ, y + 1.5);       // arms
    B(x + .85, z, .3, 1.2, .35, BRZ, y + 2.5); B(x + .85, z, .5, .5, .5, GOLD, y + 3.7); C(x + .85, z, .12, .32, .9, "#f4c242", y + 4.2, 8);   // raised arm + torch + flame
    B(x, z, .3, .3, .3, BRZ, y + 3.0); C(x, z, .3, .3, .6, BRZ2, y + 3.2, 10);                  // neck + head
    C(x, z, .42, .42, .12, "#4f8a3a", y + 3.6, 10);                                            // laurel crown
    B(x - .75, z - .35, .15, 1.9, .5, BRZ, y + 1.3);                                           // cloak
  };
  // ================================================================ FOUNTAIN (basin, tiers, nozzles, flower ring)
  const { x: fx, z: fz } = GOV_FOUNTAIN;
  C(fx, fz, 8.6, 8.6, .5, "#e2dccb", .1, 40); C(fx, fz, 8.1, 8.1, .12, "#3f9fbe", .5, 40);
  for (let k = 0; k < 52; k++) { const a = k / 52 * Math.PI * 2; B(fx + Math.cos(a) * 8.5, fz + Math.sin(a) * 8.5, 1.0, .75, 1.0, "#e6dfce", .1); }   // stone coping
  C(fx, fz, 2.2, 1.5, .8, "#dcd5c0", .6, 16); C(fx, fz, .8, .8, 1.4, "#dcd5c0", 1.4, 12); C(fx, fz, 1.0, 3.0, .6, "#dcd5c0", 2.0, 20); B(fx, fz, 2.0, 1.3, 2.0, "#dcd5c0", 2.6, "#e9e3d0"); B(fx, fz, 2.3, .2, 2.3, GOLD, 3.9);   // statue plinth
  statue(fx, fz, 4.1);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; C(fx + Math.cos(a) * 5.5, fz + Math.sin(a) * 5.5, .22, .16, .4, "#cfc8b4", .5, 6); }
  for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; B(fx + Math.cos(a) * 10.6, fz + Math.sin(a) * 10.6, 1.5, .45, 1.5, k % 2 ? "#d94b6a" : "#e5b343", .27); }   // flowers on the island
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; B(fx + Math.cos(a) * 11.9, fz + Math.sin(a) * 11.9, 1.6, .7, 1.6, "#3f7a3a", .27); }

  // ================================================================ VIP DROP-OFF canopy over the loop road in front of the plaza
  B(0, 23.5, 18, .5, 7, "#c5ccd1", 4.4); B(0, 23.5, 18.2, .14, 7.2, GREEN, 4.9);
  for (const px of [-8.4, 8.4]) for (const pz of [20.6, 26.4]) B(px, pz, .5, 4.4, .5, "#efe6cb", 0, GOLD);
  B(0, 20.35, 6, .02, .6, "#b3202e", .1);                                              // red carpet at the plaza edge

  // ================================================================ PARKING (west: VIP + visitors + accessible; east: staff + motorcycles + fleet)
  const lot = (s: number) => {
    S(s * 48.5, 50.75, 43, 37.5, ASPH, .09);
    B(s * 48.5, 32, 43.4, .2, .3, KERB, 0); B(s * 48.5, 69.6, 43.4, .2, .3, KERB, 0); B(s * 70, 50.75, .3, .2, 37.8, KERB, 0);
    S(s * 23.2, 40.5, 9, 6, ASPH, .105); S(s * 16.5, 56.5, 21.5, 6, ASPH, .105);       // aisle connectors to the loop and the avenue
    for (const zr of [35, 46, 51, 62, 67]) for (let k = 0; k <= 15; k++) S(s * (29.5 + k * 2.65), zr, .1, 5, LINE, .11);
    S(s * 48.5, 71.9, 43, 3.4, "#5f9a49", .1);                                          // planted strip at the back
    for (let k = 0; k < 6; k++) f.palm(s * (32 + k * 7.6), 71.9, .95);
    for (const zz of [40.5, 56.5]) for (let x = 30; x < 69; x += 7.4) S(s * x, zz, 1.6, .12, LINE, .11);   // aisle centre dashes
  };
  lot(-1); lot(1);
  const bay = (s: number, k: number) => s * (30.825 + 2.65 * k);
  for (let k = 0; k < 8; k++) S(bay(-1, k), 35, 2.3, 4.4, "#2a6b48", .108);          // VIP bays (green)
  for (let k = 8; k < 11; k++) S(bay(-1, k), 35, 2.3, 4.4, "#2f6fbf", .108);         // accessible bays (blue)
  for (let k = 0; k < 5; k++) { const mx = bay(1, k) * 1 - .6; B(mx - .1, 35, .5, .3, 1.5, "#2a2d31", .12); B(mx - .1, 34.6, .5, .55, .4, "#c9cdd1", .3); }   // motorcycle bays + bikes
  for (let k = 0; k < 5; k++) S(bay(1, k) + .1, 35, .08, 2.4, LINE, .112);
  // fleet carport (east, far end)
  B(62.25, 64.5, 13.8, .22, 10.4, "#c5ccd1", 3.0); B(62.25, 64.5, 14, .1, 10.6, "#2f6b4f", 3.22);
  for (const px of [55.7, 62.25, 68.8]) for (const pz of [59.8, 69.2]) C(px, pz, .1, .1, 3.0, "#77808a", .1, 6, false);
  // vehicles: bays are deliberately left empty
  const cars: [number, number, number, number, string, string?][] = [
    [-1, 35, 0, 0, "#101214", GOLD], [-1, 35, 2, 0, "#101214"], [-1, 35, 3, 0, "#101214", GOLD], [-1, 35, 6, 0, "#1d2230"], [-1, 35, 9, 0, "#f2f4f5"], [-1, 35, 12, 0, "#7e8388"],
    [-1, 46, 1, 1, "#7e1b24"], [-1, 46, 4, 1, "#d9d6d0"], [-1, 46, 5, 1, "#1d2230"], [-1, 46, 9, 1, "#37506b"], [-1, 46, 12, 1, "#d3d6d8"],
    [-1, 51, 0, 0, "#2f4f6a"], [-1, 51, 3, 0, "#d9d6d0"], [-1, 51, 7, 0, "#7e1b24"], [-1, 51, 10, 0, "#15181c"], [-1, 51, 13, 0, "#d3d6d8"],
    [-1, 62, 2, 1, "#2f4f6a"], [-1, 62, 6, 1, "#c9c2a8"], [-1, 62, 11, 1, "#7e1b24"], [-1, 67, 4, 0, "#d9d6d0"], [-1, 67, 8, 0, "#1d2230"],
    [1, 35, 6, 0, "#37506b"], [1, 35, 8, 0, "#d3d6d8"],
    [1, 46, 0, 1, "#d3d6d8"], [1, 46, 2, 1, "#1d2230"], [1, 46, 3, 1, "#7e8388"], [1, 46, 7, 1, "#37506b"], [1, 46, 10, 1, "#d9d6d0"],
    [1, 51, 1, 0, "#101214"], [1, 51, 5, 0, "#7e1b24"], [1, 51, 6, 0, "#d3d6d8"], [1, 51, 12, 0, "#1d2230"], [1, 51, 14, 0, "#d9d6d0"],
    [1, 62, 3, 1, "#37506b"], [1, 62, 6, 1, "#d3d6d8"], [1, 62, 11, 1, "#15181c", GOLD], [1, 62, 12, 1, "#15181c", GOLD], [1, 62, 14, 1, "#15181c", GOLD],
    [1, 67, 1, 0, "#7e8388"], [1, 67, 10, 0, "#15181c", GOLD], [1, 67, 13, 0, "#f2f4f5", "#2a5fb8"],
  ];
  for (const [s, z, k, t, col, st] of cars) f.car(bay(s, k), z, t ? Math.PI : 0, col, st);
  // official bus (east lot, row A)
  B(63, 35, 10.2, 2.4, 2.5, "#f4f4ee", .2, "#d4d8da"); B(63, 33.7, 9.8, .7, .1, "#2a3a40", 1.4); B(63, 36.3, 9.8, .7, .1, "#2a3a40", 1.4); B(63, 35, 10.3, .3, 2.6, GREEN, .9);

  // ================================================================ SIDE FACILITIES
  // security administration post (west) with waiting pavilion and benches
  B(-60, 12, 11, 3.6, 6.4, "#e9e0c8", 0, ROOF); B(-60, 15.2, 11.6, .35, .9, GREEN, 3.6); B(-60, 15.22, 8, 1.8, .1, GLASS, 1); B(-64.8, 15.22, 1.2, 2.2, .12, "#2f6b4f", 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) C(-62 + sx * 4, 3 + sz * 2.2, .11, .11, 3, "#e9e0c8", 0, 6, false);
  B(-62, 3, 8.6, .16, 5.2, "#e9e0c8", 3); for (let k = 0; k < 8; k++) B(-62, 1 + k * .6, 8.6, .08, .14, GREEN, 3.18);
  B(-62, 4.2, 5, .5, .6, "#8a6a45", 0); B(-62, 1.8, 5, .5, .6, "#8a6a45", 0);
  // maintenance building and vehicle garage (east)
  B(62, -6, 14, 5.2, 9, "#e6dcc2", 0, ROOF); B(62, -6, 14.6, .3, 9.6, GREEN, 5.2); for (const dx of [-3.6, 0, 3.6]) B(62 + dx, -1.46, 3.2, 3.6, .1, "#3d5a4a", 0);
  B(62, 14, 12, 4.4, 8, "#d8d1bc", 0, ROOF); B(62, 14, 12.6, .3, 8.6, GREEN, 4.4); for (const dx of [-3.6, 0, 3.6]) B(62 + dx, 18.02, 3, 3.2, .1, "#2c4439", 0);
  // utility yard: generator house, water tanks, transformer
  B(50, -24, 5, 3, 4, "#d4cdb8", 0, ROOF); C(60, -26, 2.2, 2.2, 5.4, "#cfd5d9", 0, 14); C(66, -26, 2.2, 2.2, 5.4, "#cfd5d9", 0, 14); B(72, -18, 4, 2.4, 3, "#8a9096", 0, "#6e757c");
  // pedestrian gate guard hut + checkpoint barrier on the avenue
  B(29, 76.3, 2.4, 2.6, 2.4, "#e4dcc6", 0, ROOF); B(29, 77.5, 1.6, 1.1, .1, GLASS, 1);
  // helipad (west apron) with a placeholder helicopter, windsock, edge lights and a small shelter
  const HX = -62, HZ = -16;
  S(HX, HZ, 27, 27, "#4a4d52", .095);
  C(HX, HZ, 11.8, 11.8, .03, "#e3a82c", .1, 40); C(HX, HZ, 11.2, 11.2, .03, "#3a3d42", .115, 40);
  C(HX, HZ, 10.2, 10.2, .03, "#f2f2ea", .13, 40); C(HX, HZ, 9.7, 9.7, .03, "#3a3d42", .145, 40);
  S(HX - 2.6, HZ, 1.2, 7.4, "#f2f2ea", .17); S(HX + 2.6, HZ, 1.2, 7.4, "#f2f2ea", .17); S(HX, HZ, 4, 1.2, "#f2f2ea", .17);   // the "H"
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; B(HX + Math.cos(a) * 11.5, HZ + Math.sin(a) * 11.5, .35, .25, .35, "#ffd27a", .1); }   // edge lights
  S(-72.5, 0, 4, 6, "#4a4d52", .095);                                                    // taxi link to the service road
  C(HX + 13, HZ + 11, .06, .06, 5, "#cfd5d9", 0, 6, false); B(HX + 13.6, HZ + 11, 1.4, .5, .5, "#e8602a", 4.5);   // windsock
  B(HX - 13.5, HZ - 9, 5, 3, 3.6, "#e6dcc2", 0, ROOF); B(HX - 13.5, HZ - 7.2, 4, 1.4, .1, GLASS, 1);              // pilots' shelter
  // placeholder helicopter (replace with the real model: stands at local (-62, -16), nose toward +z)
  const HEL = "#f4f4ee";
  B(HX, HZ, 2.2, 1.9, 4.2, HEL, .55, "#d4d8da"); B(HX, HZ + 1.9, 1.9, 1.0, 1.1, "#2a3a40", 1.1); B(HX, HZ - 3.8, .6, .7, 4.4, HEL, 1.3); B(HX, HZ - 6, .15, 1.8, .9, GREEN, 1.2);
  B(HX, HZ, 2.3, .25, 4.3, GREEN, 1.0); B(HX, HZ, .5, .6, .5, "#555b60", 2.45);
  B(HX - 1.2, HZ, .12, .12, 4.4, "#2a2d31", .3); B(HX + 1.2, HZ, .12, .12, 4.4, "#2a2d31", .3); B(HX - 1.2, HZ + .9, .12, .3, .12, "#2a2d31", .3); B(HX + 1.2, HZ + .9, .12, .3, .12, "#2a2d31", .3);
  B(HX, HZ, 9.6, .08, .35, "#2a2d31", 3.05); B(HX, HZ, .35, .08, 9.6, "#2a2d31", 3.1);   // rotor blades
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) B(s * (14 + k * 4.5), -36.2, 3.4, .8, 1.2, HEDGE, 0);   // rear terrace hedges

  // ================================================================ GATE, PERIMETER WALL AND FENCE (the one main gate, at the original gate position)
  const runX = (xa: number, xb: number, z: number, tall: boolean) => {
    const len = xb - xa, cx = (xa + xb) / 2, n = Math.max(1, Math.round(len / 5));
    if (tall) { B(cx, z, len, 2.6, .5, WALL, 0, PIL); B(cx, z, len + .1, .22, .62, GOLD, 2.6); }
    else { B(cx, z, len, .8, .5, WALL, 0, PIL); B(cx, z, len, 1.5, .1, "#2b2f33", .8); B(cx, z, len, .12, .2, GOLD, 2.3); }
    for (let i = 0; i <= n; i++) B(xa + len * i / n, z, .8, 3.1, .8, PIL, 0, GOLD);
  };
  const runZ = (x: number, za: number, zb: number) => {
    const len = zb - za, cz = (za + zb) / 2, n = Math.max(1, Math.round(len / 5));
    B(x, cz, .5, .8, len, WALL, 0, PIL); B(x, cz, .1, 1.5, len, "#2b2f33", .8); B(x, cz, .2, .12, len, GOLD, 2.3);
    for (let i = 0; i <= n; i++) B(x, za + len * i / n, .8, 3.1, .8, PIL, 0, GOLD);
  };
  runX(XL, -10, ZF, true); runX(10, 21.4, ZF, true); runX(25.6, XR, ZF, true);        // front wall with the vehicle gate and the pedestrian gate cut out
  runX(XL, XR, ZB, false); runZ(XL, ZB, ZF); runZ(XR, ZB, ZF);                         // rear wall, side fences
  B(-30, 79.31, 21.5, 2.6, .12, "#171c1a", .3);                                        // sign board (text drawn in GovernmentExtras)
  // grand gate: pillars, canopy, central guardhouse, open sliding leaves, boom barriers
  for (const sx of [-1, 1]) { B(sx * 9, 79, 2.4, 6, 2.6, CREAM, 0, PIL); B(sx * 9, 79, 2.8, .3, 3.0, GOLD, 6); B(sx * 9, 80.35, .9, 3.4, .12, "#1d6b44", .8); }
  B(0, 79, 3.4, 3, 3.4, "#e4dcc6", 0, ROOF); B(0, 80.72, 2.6, 1.4, .1, GLASS, 1); B(0, 77.28, 2.6, 1.4, .1, GLASS, 1);
  B(0, 79, 21, .9, 4.4, "#aab3b9", 4.9, "#cfd5d9"); B(0, 79, 21.2, .24, 4.6, GREEN, 5.8);   // canopy over the gate
  for (const sx of [-1, 1]) { B(sx * 14, 78, 7.4, 2.2, .12, "#1b1e20", .15); B(sx * 14, 78, 8, .1, .3, "#444444", .05); }   // sliding leaves slid open, with their tracks
  for (const sx of [-1, 1]) { B(sx * 1.9, 76.5, .35, 1.1, .35, "#e8e8e8", 0); B(sx * 1.9, 76.5, .12, 2.8, .12, "#d93030", 1.1); }   // boom barriers (arms raised)
  // pedestrian gate: pillars, arch beam, open leaf
  for (const x of [21.4, 25.6]) B(x, 79, .9, 3.4, .9, CREAM, 0, GOLD);
  B(23.5, 79, 4.8, .5, .9, CREAM, 3.2, GOLD); B(22.1, 78.2, .1, 2.2, 1.4, "#1d6b44", 0);
  // emergency exit gate (west side fence) and security cameras: pole + head
  B(XL, -20, .3, 2.4, 4, "#1d6b44", 0); B(XL, -20, .2, .25, 4.2, GOLD, 2.4);
  for (const [cx, cz] of [[-9.2, 77.5], [9.2, 77.5], [XL + 1, 40], [XR - 1, 40], [XL + 1, -38], [XR - 1, -38], [0, -39.5], [-8, 21], [8, 21], [-40, -5], [40, -5], [-27, 68], [27, 68]] as [number, number][]) { C(cx, cz, .06, .06, 4.2, "#6e757c", 0, 5, false); B(cx, cz, .3, .22, .55, "#222222", 4.2); }
  // sign posts
  for (const s of GOV_SIGNS) if (s.post) B(s.x, s.z - .12, .18, s.y - s.h / 2, .18, POST, 0);

  // ================================================================ LANDSCAPING: palms, trees, hedges, benches
  for (const s of [-1, 1]) for (let z = 61; z <= 77; z += 4) f.palm(s * 9.4, z, 1.05);          // along the avenue
  for (let k = 0; k < 10; k++) { const a = (k + .5) / 10 * Math.PI * 2, r = 23.5; if (Math.abs(Math.cos(a)) > .9) continue; f.palm(Math.cos(a) * r, 39 + Math.sin(a) * r, 1); }
  for (const s of [-1, 1]) {
    for (const [x, z] of [[34, 10], [40, 4], [36, 22], [86, 70], [86, 40], [86, 8], [86, -20], [86, -34], [48, -34], [-48, -34]] as [number, number][]) f.palm(s * x, z, 1.05);
    for (const [x, z] of [[16, 10], [47, 4], [47, 14], [70, 20], [70, 6], [75, -8], [50, 10], [-10, -36]] as [number, number][]) f.tree(s * x, z, .95);
    for (const x of [14, 26, 38]) f.palm(s * x, -36.5, 1);
    B(s * 18, 9.4, 3, .7, .6, "#8a6a45", .16); B(s * 18, 18, 3, .7, .6, "#8a6a45", .16);   // plaza benches
  }
  // lamp posts (heads glow after dark)
  for (const [x, z] of GOV_LAMPS) { C(x, z, .07, .1, 5.2, POST, 0, 6, false); B(x, z, .5, .22, .5, "#f6ecc8", 5.2); }
}

/** Walking height (m) of the compound surface at a plot-local point: terrace, ceremonial stairs, plaza, roads and lots sit above the lawn. */
export function govGroundY(lx: number, lz: number): number {
  if (lx < XL || lx > XR || lz < ZB || lz > ZF) return -1;
  const ax = Math.abs(lx);
  if (ax < 14 && lz > -2 && lz < 2.4) return .6;
  if (ax < 13.4 && lz >= 2.4 && lz < 7.8) return .55 - Math.floor((lz - 2.4) / .9) * .09;
  if (ax < 31 && lz >= 8 && lz < 20) return .16;
  if (Math.hypot(lx, lz - 39) < 19 && Math.hypot(lx, lz - 39) > 12.9) return .09;
  if (ax < 6.3 && lz > 58 && lz < 79) return .09;
  if (ax > 27 && ax < 70 && lz > 32 && lz < 69.5) return .09;
  if (Math.hypot(lx + 62, lz + 16) < 12) return .12;
  return -1;
}
