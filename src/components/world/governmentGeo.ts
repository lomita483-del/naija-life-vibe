// MICHAEL CITY - Government House exterior and compound. Built as real 3D geometry (baked into the static world chunks).
// Local frame of the plot: x across (-20.4..20.4), z deep (-21..21), front / road side = +z, entrance axis x = 0.
// Plot (E-facing slot): 40.8 x 42. Building: z -19.5..-3.5 (see META in michaelCityLayout: pw 38, pd 16). Interior entrance point stays 3 m in front of the facade.
export type GF = {
  sw: number; sd: number;
  box(lx: number, lz: number, w: number, h: number, d: number, col: string, y0?: number, top?: string): void;
  cyl(lx: number, lz: number, r0: number, r1: number, h: number, col: string, y0?: number, seg?: number, cap?: boolean): void;
  slab(lx: number, lz: number, w: number, d: number, col: string, y?: number): void;
  gable(lx: number, lz: number, w: number, d: number, rise: number, col: string, y0: number, over?: number): void;
  tree(lx: number, lz: number, s?: number): void;
  palm(lx: number, lz: number, s?: number): void;
  car(lx: number, lz: number, turn: number, body: string, stripe?: string): void;
  flag(lx: number, lz: number, h?: number): void;
};
const CREAM = "#ede3c8", WHITE = "#f6f2e6", GREEN = "#1d5a3a", GOLD = "#c9a64b", GLASS = "#3f8f6a", GLASS2 = "#2c7a58", STONE = "#d8d2c0", STONE2 = "#b9b2a0", ROOF = "#8d8a80", ASPH = "#44474c", LAWN = "#6fa552";
export const GOV_FOUNTAIN = { x: 0, z: 10.4 };
/** Street / security lamp posts (local x, z). Heads glow at night (GovernmentExtras). */
export const GOV_LAMPS: [number, number][] = [
  [-8.4, 10.4], [8.4, 10.4], [0, 2.4], [-9.4, 0.4], [9.4, 0.4], [-8.6, 19.2], [8.6, 19.2], [-14.4, 10.9], [14.4, 10.9], [-19.2, 10.9], [19.2, 10.9],
  [-13, -2], [13, -2], [-19.6, -9], [19.6, -9], [-19.6, 8], [19.6, 8], [0, 18.8], [-4, 14.4], [4, 14.4],
];
/** Plot-local solids [cx, cz, halfX, halfZ] (collision for walking). The open forecourt, stairs, roads and lots stay walkable. */
export const GOV_SOLIDS: [number, number, number, number][] = [
  [0, -11.7, 19.4, 8.2],                                      // main building + plinth
  [-7.4, 20.3, 1.2, 1.3], [7.4, 20.3, 1.2, 1.3], [0, 20.3, 1.5, 1.3],   // gate pillars + central guardhouse
  [-14.45, 20.3, 5.85, .25], [9.1, 20.3, .5, .25], [16.0, 20.3, 4.4, .25], // front wall (left sign wall, right wall with pedestrian opening at x 9.6..11.6)
  [-20.15, 0, .2, 21], [20.15, 0, .2, 21], [0, -20.9, 20.4, .2],           // side fences + rear wall
  [0, 10.4, 3.3, 3.3],                                       // fountain
  [-15.5, 0.6, 3.1, 1.7],                                     // security administration post
  [12.8, 19.2, 1, 1],                                         // pedestrian guard hut
];
export type GovSign = { text: string; sub?: string; x: number; y: number; z: number; w: number; h: number; ry: number; bg: string; fg: string };
export const GOV_SIGNS: GovSign[] = [
  { text: "GOVERNMENT HOUSE", x: 0, y: 10.75, z: -.26, w: 10.4, h: 1.0, ry: 0, bg: "#14412b", fg: "#f2d98a" },
  { text: "GOVERNMENT HOUSE", sub: "STATE GOVERNMENT", x: -14.2, y: 1.45, z: 20.56, w: 9.6, h: 1.8, ry: 0, bg: "#171c1a", fg: "#f2d98a" },
  { text: "ENTRY", x: -3.85, y: 4.5, z: 21.7, w: 3, h: .7, ry: 0, bg: "#14412b", fg: "#ffffff" },
  { text: "EXIT", x: 3.85, y: 4.5, z: 21.7, w: 3, h: .7, ry: 0, bg: "#7a1f1f", fg: "#ffffff" },
  { text: "SECURITY CHECK", x: 0, y: 3.9, z: 21.7, w: 2.8, h: .55, ry: 0, bg: "#1b2430", fg: "#f2d98a" },
  { text: "VIP PARKING", x: -14.4, y: 2.5, z: 4.3, w: 2.8, h: .8, ry: 0, bg: "#14412b", fg: "#f2d98a" },
  { text: "VISITOR PARKING", x: -14.4, y: 2.5, z: 17.9, w: 3.4, h: .8, ry: Math.PI, bg: "#1f4f8a", fg: "#ffffff" },
  { text: "STAFF PARKING", x: 13.4, y: 2.5, z: 4.3, w: 3.2, h: .8, ry: 0, bg: "#1f4f8a", fg: "#ffffff" },
  { text: "GOVT FLEET", x: 13.4, y: 2.5, z: 17.9, w: 2.8, h: .8, ry: Math.PI, bg: "#14412b", fg: "#f2d98a" },
  { text: "MOTORCYCLES", x: 18.2, y: 2.5, z: 4.3, w: 2.6, h: .7, ry: 0, bg: "#444b52", fg: "#ffffff" },
  { text: "VIP DROP-OFF", x: 0, y: 3.2, z: 17.3, w: 2.8, h: .6, ry: 0, bg: "#14412b", fg: "#f2d98a" },
  { text: "20 km/h", x: -7.2, y: 2.2, z: 17.4, w: 1.1, h: 1.1, ry: 0, bg: "#ffffff", fg: "#c02020" },
  { text: "SECURITY ADMIN", x: -15.5, y: 3.6, z: 2.31, w: 4, h: .55, ry: 0, bg: "#1b2430", fg: "#f2d98a" },
];

export function governmentHouse(f: GF) {
  const B = f.box.bind(f), C = f.cyl.bind(f), S = f.slab.bind(f);
  const ZC = -11.5, FRONT = -3.5;
  const ring = (x: number, z: number, w: number, d: number, y: number, h: number, col: string) => { B(x, z - d / 2 + .15, w, h, .3, col, y); B(x, z + d / 2 - .15, w, h, .3, col, y); B(x - w / 2 + .15, z, .3, h, d - .6, col, y); B(x + w / 2 - .15, z, .3, h, d - .6, col, y); };
  // ---------------------------------------------------------------- ground: lawn, plaza, roads
  S(0, 0, f.sw - .3, f.sd - .3, LAWN, .01);
  S(0, 0.2, 21, 6.2, STONE, .16);                                              // stone-paved entrance plaza
  for (let k = -5; k <= 5; k++) S(k * 1.9, 0.2, .06, 6.2, STONE2, .165);
  for (let k = -1; k <= 1; k++) S(0, 0.2 + k * 2, 21, .06, STONE2, .165);
  B(0, 3.5, 21.6, .2, .35, STONE, .0);                                         // plaza kerb
  C(0, 10.4, 7.9, 7.9, .05, ASPH, .05, 32);                                    // circulation loop
  C(0, 10.4, 4.5, 4.5, .1, "#d3cdb9", .05, 32);                                // kerb ring round the island
  C(0, 10.4, 4.2, 4.2, .12, "#5f9a49", .05, 32);                               // landscaped island
  S(0, 18.9, 13, 4.6, ASPH, .09); S(0, 14.6, 11, 4.4, ASPH, .088);              // gate avenue (two lanes + merge)
  S(0, 19.3, 2.6, 3.4, "#7fae62", .1);                                         // median island
  for (const sx of [-1, 1]) { B(sx * 1.45, 19.3, .3, .16, 3.4, "#d8d2c0", .05); }
  for (const sx of [-1, 1]) for (let z = 15; z < 21; z += 1.6) S(sx * 3.85, z, .12, .8, "#e9e6d8", .1);   // lane markings
  for (const sx of [-1, 1]) { S(sx * 3.85, 16.1, .26, 1.5, "#f2f2ea", .105); S(sx * 3.85 + (sx > 0 ? 0 : 0), 15.6, .9, .34, "#f2f2ea", .105); }   // direction arrows (entry in / exit out)
  for (let i = -3; i <= 3; i++) S(i * .9, 17.2, .45, 2.2, "#f2f2ea", .105);     // zebra crossing
  for (const sx of [-1, 1]) { S(sx * 9.2, 18.2, 3.2, 3, "#d8d2c0", .12); }     // pavements inside the gate
  // ---------------------------------------------------------------- the building
  B(0, ZC + .1, 38.4, .5, 17.4, "#cfc6af", 0);                                   // plinth (y 0..0.5)
  B(0, FRONT + .2, 16, .5, 1.6, "#d8cfb8", .0);                                  // portico terrace
  // central block (3 levels)
  B(0, ZC, 14, 15.2, 16, CREAM, .5, ROOF);
  for (const y of [5.4, 10.2]) B(0, ZC, 14.7, .35, 16.7, "#e4d8b6", y);
  ring(0, ZC, 14.9, 16.9, 15.5, .4, GOLD);                                       // gold cornice
  B(0, FRONT - .02, 9.6, 12.6, .14, GLASS, 1.4);                                 // curtain wall
  for (let i = -3; i <= 3; i++) B(i * 1.6, FRONT + .04, .2, 12.6, .12, GREEN, 1.4);
  for (const y of [5.4, 9.9]) B(0, FRONT + .04, 9.8, .2, .14, GREEN, y);
  B(0, FRONT + .03, 3.8, 3.4, .16, GOLD, .5); B(0, FRONT + .08, 3.5, 3.2, .14, "#2e7658", .55);   // gold-framed glass entrance doors
  B(0, FRONT + .12, .1, 3.2, .16, GOLD, .55);
  // portico: tall columns, entablature, pediment, crest
  for (const x of [-5.5, -3.3, -1.1, 1.1, 3.3, 5.5]) { C(x, -1.8, .62, .62, .35, "#e2d8bd", .5, 12); C(x, -1.8, .5, .46, 9.2, "#f4efde", .85, 12); C(x, -1.8, .66, .66, .4, GOLD, 9.7, 12); }
  B(0, -2.0, 14.6, 1.3, 3.4, "#efe6cb", 10.1, ROOF);
  B(0, -2.0, 14.8, .18, 3.5, GOLD, 11.4);
  f.gable(0, -2.0, 14.4, 3.4, 2.0, "#e9dfc4", 11.6, .1);
  C(0, -.3, 1.15, 1.15, .14, GOLD, 12.1, 20); C(0, -.2, .8, .8, .1, GREEN, 12.1, 20); B(0, -.12, .16, 1.0, .06, "#f6f2e6", 11.6); B(0, -.12, 1.0, .16, .06, "#f6f2e6", 12.05);   // government crest
  // inner wings (2 levels) + balconies
  for (const s of [-1, 1]) {
    const x = s * 11.5, wz = -12;
    B(x, wz, 9, 10.6, 15, CREAM, .5, ROOF);
    ring(x, wz, 9.6, 15.6, 10.9, .4, GOLD); B(x, wz, 9.4, .3, 15.4, "#e4d8b6", 5.4);
    for (let i = 0; i < 4; i++) for (const y of [1.3, 6.2]) { const wx = s * (8.2 + i * 1.75); B(wx, -4.52, 1.5, 3.4, .1, "#f6f2e6", y - .1); B(wx, -4.47, 1.2, 3.0, .1, GLASS2, y); B(wx, -4.42, 1.2, .1, .1, GREEN, y + 1.5); }
    B(x, -3.8, 8.6, .22, 1.5, "#e0d6b8", 5.3); B(x, -3.1, 8.6, .9, .08, "#9fd6b8", 5.5);              // level-2 balcony + glass rail
    for (let i = 0; i <= 4; i++) B(s * (7.2 + i * 2.15), -3.1, .16, 1.0, .16, WHITE, 5.5);
    for (let i = 0; i < 4; i++) for (const y of [1.3, 6.2]) { const wz2 = -6.5 - i * 3.3; B(s * 16.05, wz2, .1, 3.0, 1.2, GLASS2, y); }
    B(x, wz - 1, 3.6, 1.6, 4.2, "#d6cfbb", 11.4); B(x + s * 2.2, wz + 2, 1.4, 1.0, 1.4, "#777777", 11.4);      // rooftop plant rooms
    B(x, wz + 7.3, 9.3, .8, .25, WHITE, 11.4);                                                               // parapet
  }
  // end pavilions (3 levels, dark-green capped)
  for (const s of [-1, 1]) {
    const x = s * 17, pz = ZC - .1;
    B(x, pz, 4.8, 12.2, 16.2, CREAM, .5, ROOF);
    B(x, pz, 5.2, .5, 16.6, GREEN, 12.7, "#2a6b48"); ring(x, pz, 5.1, 16.5, 12.3, .4, GOLD);
    B(x, FRONT - .02, 2.6, 10.2, .1, GLASS, 1.6); for (const dx of [-.9, 0, .9]) B(x + dx, FRONT + .03, .14, 10.2, .1, GREEN, 1.6);
    for (const y of [4.6, 8.2]) B(x, FRONT + .03, 2.8, .16, .12, WHITE, y);
    for (let i = 0; i < 5; i++) { const sz = ZC - 6 + i * 3; for (const y of [1.6, 5.6, 9.2]) B(s * 19.42, sz, .1, 2.6, 1.3, GLASS2, y); }
  }
  // rear facade (visible from the waterfront)
  const RZ = -19.6;
  B(0, RZ, 9.6, 12.6, .12, GLASS, 1.4); for (let i = -3; i <= 3; i++) B(i * 1.6, RZ - .04, .2, 12.6, .1, GREEN, 1.4);
  B(0, RZ - 1.2, 16, .3, 2.4, "#e0d6b8", 5.3); B(0, RZ - 2.3, 16, .9, .08, "#9fd6b8", 5.5);                // rear terrace + glass rail
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (const y of [1.3, 6.2]) B(s * (8.2 + i * 1.75), RZ - .02, 1.2, 3.0, .1, GLASS2, y);
  // central lantern roof structure
  C(0, ZC, 3.4, 3.4, 2.3, GLASS, 15.7, 16); C(0, ZC, 3.5, .7, 2.6, "#efe6cb", 18.0, 16); C(0, ZC, .12, .12, 1.8, GOLD, 20.6, 6);
  B(0, ZC + 3.5, 4, .6, 1.2, "#d6cfbb", 15.7);
  // ---------------------------------------------------------------- ceremonial staircase, flags, balustrades
  for (let k = 0; k < 6; k++) B(0, -1.15 + k * .6, 15.6 - k * .5, .5 - k * .08, .64, "#e8e0cc", 0, "#f3ecd8");
  for (const s of [-1, 1]) { for (let k = 0; k < 6; k++) B(s * (7.85 - k * .25), -1.15 + k * .6, .42, .9 - k * .1, .64, "#efe7d2", 0); B(s * 8.1, -1.8, 1.1, 1.3, 1.1, "#e2d8bd", 0); }
  f.flag(-9.3, -1.6, 11); f.flag(9.3, -1.6, 11); f.flag(-5.2, 3.2, 8); f.flag(5.2, 3.2, 8);
  // ---------------------------------------------------------------- fountain
  const { x: fx, z: fz } = GOV_FOUNTAIN;
  C(fx, fz, 3.3, 3.3, .55, "#e2dccb", .1, 28); C(fx, fz, 3.0, 3.0, .12, "#3f9fbe", .5, 28); C(fx, fz, .55, .45, 1.5, "#dcd5c0", .5, 10); C(fx, fz, .9, .9, .25, "#dcd5c0", 1.9, 10);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; C(fx + Math.cos(a) * 2.1, fz + Math.sin(a) * 2.1, .14, .1, .35, "#cfc8b4", .5, 6); }
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; f.box(fx + Math.cos(a) * 3.95, fz + Math.sin(a) * 3.95, .8, .5, .8, k % 2 ? "#d94b6a" : "#e5b343", .12); }  // flowers round the fountain
  // ---------------------------------------------------------------- front gardens, security post, pergola
  for (const s of [-1, 1]) {
    B(s * 14.2, -0.5, 9.4, .4, 1, "#4c8a3f", .1); B(s * 14.2, 3.2, 9.4, .45, .9, "#4c8a3f", .1);                       // clipped hedges
    for (let i = 0; i < 5; i++) B(s * (10.3 + i * 1.9), 1.3, 1.5, .3, 1, ["#d94b6a", "#e5b343", "#e86a2a", "#c64fa8", "#e5b343"][i]!, .12);     // flower beds
  }
  B(-15.5, 0.6, 6, 3.4, 3.2, "#e9e0c8", .0, ROOF); B(-15.5, 2.3, 6.6, .3, .8, GREEN, 3.4); B(-15.5, 2.22, 4.6, 1.6, .1, GLASS, 1);    // security administration post
  B(-17.6, 2.25, 1, 2.1, .12, "#2f6b4f", 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) C(15.5 + sx * 2.6, 0.6 + sz * 1.3, .1, .1, 2.6, "#e9e0c8", 0, 6, false);   // outdoor waiting pergola
  B(15.5, 0.6, 6, .16, 3.4, "#e9e0c8", 2.6); for (let k = 0; k < 6; k++) B(15.5, -0.8 + k * .56, 6, .08, .14, GREEN, 2.78);
  B(15.5, 1.3, 3.6, .5, .6, "#8a6a45", 0); B(15.5, -.1, 3.6, .5, .6, "#8a6a45", 0);                                              // benches
  B(18.9, 2.4, 1.8, 2.6, 1.8, "#d4cdb8", 0, ROOF); B(18.9, -1.6, 1.6, 2.4, 1.4, "#c9c2ac", 0, ROOF);                              // utility / maintenance sheds
  // ---------------------------------------------------------------- parking lots (west: VIP + visitors; east: staff + fleet + motorcycles)
  const lot = (s: number) => {
    S(s * 14.4, 11, 10.8, 13.4, ASPH, .09);
    B(s * 14.4, 4.1, 10.8, .2, .3, "#cfc9b6", .0); B(s * 14.4, 17.8, 10.8, .2, .3, "#cfc9b6", .0); B(s * 19.6, 11, .3, .2, 13.4, "#cfc9b6", .0); B(s * 9.2, 11, .3, .2, 13.4, "#cfc9b6", .0);
    for (const zr of [7.2, 14.8]) for (let k = 0; k <= 4; k++) S(s * (9.8 + k * 2.4), zr, .12, 5, "#eeece0", .1);
  };
  lot(-1); lot(1);
  S(-18.4, 14.8, 2.2, 4.6, "#2f6fbf", .102);                                            // accessible bay marking (blue)
  for (let k = 0; k < 4; k++) { const mx = 17.1 + k * .75; B(mx, 5.6, .5, .3, 1.5, "#2a2d31", .12); B(mx, 5.1, .5, .55, .4, "#c9cdd1", .3); }   // motorcycle bays + bikes
  for (let k = 0; k < 4; k++) S(16.7 + k * .75, 5.6, .06, 1.8, "#eeece0", .1);
  B(12.4, 14.8, 9.6, .25, 5.6, "#c5ccd1", 2.7); for (const sx of [-1, 1]) for (const sz of [-1, 1]) C(12.4 + sx * 4.6, 14.8 + sz * 2.5, .09, .09, 2.7, "#77808a", .1, 6, false);   // government vehicle garage (carport)
  B(12.4, 14.8, 9.8, .12, 5.8, "#2f6b4f", 2.95);
  // vehicles: not every bay is filled
  f.car(-16.2, 7.2, 0, "#101214", "#d1a845"); f.car(-13.8, 7.2, 0, "#101214");
  f.car(-11.4, 7.2, Math.PI, "#1d2230");
  f.car(-16.2, 14.8, Math.PI, "#d9d6d0"); f.car(-11.4, 14.8, Math.PI, "#7e1b24");
  f.car(11.4, 7.2, 0, "#d3d6d8"); f.car(16.2 - 2.4, 7.2, 0, "#37506b");
  f.car(11.4, 14.8, Math.PI, "#15181c", "#d1a845"); f.car(13.8, 14.8, Math.PI, "#15181c");
  f.car(16.2, 14.8, Math.PI, "#f2f4f5", "#2a5fb8");                                                                      // police patrol vehicle
  // official bus
  B(18.7, 11.3, 2.5, 2.4, 7.6, "#f4f4ee", .2, "#d4d8da"); B(18.7, 11.3, 2.56, .7, 7.2, "#2a3a40", 1.4); B(18.7, 11.3, 2.6, .3, 7.7, GREEN, .9);
  B(18.7, 15.15, 2.4, .8, .1, "#2a3a40", 1.3);
  // ---------------------------------------------------------------- security perimeter
  const WALL = "#e8dfc7";
  B(-14.45, 20.3, 11.7, 2.4, .5, WALL, .0, "#d6ccb2"); B(-14.45, 20.3, 11.9, .25, .6, GOLD, 2.4);                         // sign wall (left of the gate)
  for (const x of [-19.6, -14.2, -8.9]) B(x, 20.3, .8, 3.0, .8, "#d6ccb2", 0, GOLD);
  B(9.1, 20.3, 1.0, 2.4, .5, WALL, 0); B(16.0, 20.3, 8.8, 2.4, .5, WALL, 0, "#d6ccb2"); B(16.0, 20.3, 9, .25, .6, GOLD, 2.4);
  for (const x of [12.3, 19.7]) B(x, 20.3, .8, 3.0, .8, "#d6ccb2", 0, GOLD);
  B(-14.45, 20.62, 9.8, 1.9, .1, "#171c1a", .3);                                                                         // sign board (text drawn in GovernmentExtras)
  // grand gate: pillars, canopy, central guardhouse, sliding leaves, boom barriers
  for (const sx of [-1, 1]) { B(sx * 7.4, 20.3, 2.4, 5.8, 2.6, CREAM, 0, "#d6ccb2"); B(sx * 7.4, 20.3, 2.6, .3, 2.8, GOLD, 5.8); B(sx * 7.4, 21.65, .9, 3.4, .12, "#1d6b44", .8); }
  B(0, 20.3, 3, 3.4, 2.6, "#e4dcc6", 0, ROOF); B(0, 21.62, 2.2, 1.4, .1, GLASS, 1.0); B(0, 18.95, 2.2, 1.4, .1, GLASS, 1.0);
  B(0, 20.3, 17.6, .6, 3.4, "#aab3b9", 5.0, "#cfd5d9"); B(0, 20.3, 17.6, .2, 3.5, GREEN, 5.6);                              // canopy over the gate
  for (const sx of [-1, 1]) { B(sx * 3.85 + sx * 2.3, 20.9, 1.6, 2.4, .1, "#1b1e20", .1); for (let i = 0; i < 3; i++) B(sx * (6.1 - i * .5), 20.9, .08, 2.4, .12, "#444444", .1); }   // sliding gate leaves (open)
  for (const sx of [-1, 1]) { B(sx * 1.7, 21.9, .3, 1.1, .3, "#e8e8e8", 0); B(sx * 1.7, 21.9, .12, 2.6, .12, "#d93030", .3); }  // boom barriers (raised ready)
  B(11.4, 20.3, 2.2, 2.4, .12, "#1d6b44", 0); B(12.8, 19.2, 2, 2.6, 2, "#e4dcc6", 0, ROOF);                              // pedestrian gate leaf + guard hut
  B(12.8, 20.2, 1.4, 1.0, .1, GLASS, 1.0);
  for (const x of [-4.8, 4.8]) { B(x, 18.2, 3.4, .06, 2.2, "#e3a82c", .1); }                                                   // vehicle-inspection bays (hatched) behind the gate line
  // security cameras: pole + head
  for (const [cx, cz] of [[-9.1, 19.4], [9.1, 19.4], [-19.6, 12], [19.6, 12], [-19.6, -16], [19.6, -16], [0, -20.6], [-8, 3.3], [8, 3.3]] as [number, number][]) { C(cx, cz, .06, .06, 4.2, "#6e757c", 0, 5, false); B(cx, cz, .3, .22, .55, "#222222", 4.2); }
  // decorative security fencing along the sides and rear, with emergency exit gate (west)
  for (const s of [-1, 1]) { B(s * 20.2, 0, .2, 2.0, 41.6, "#f4f2ea", 0); for (let z = -20; z <= 20; z += 5) B(s * 20.2, z, .5, 2.4, .5, "#d6ccb2", 0, GOLD); }
  B(0, -20.9, 40.6, 2.0, .2, "#f4f2ea", 0);
  B(-20.1, -9, .3, 2.2, 2.4, "#1d6b44", 0); B(-20.05, -9, .2, .25, 2.5, GOLD, 2.2);
  // ---------------------------------------------------------------- landscaping: palms, ornamental trees, hedges, lawns, benches
  for (const [x, z, s] of [[-18.6, -3, 1.1], [18.6, -3, 1.1], [-6.5, 4.6, 1], [6.5, 4.6, 1], [-8.8, 17.0, 1], [8.8, 17.0, 1], [-19, 18.6, 1.1], [19, 18.6, 1.1], [-8.9, 6.2, .9], [8.9, 6.2, .9], [-8.9, 14.6, .9], [8.9, 14.6, .9]] as [number, number, number][]) f.palm(x, z, s);
  for (const [x, z, s] of [[-12, -1.8, .9], [12, -1.8, .9], [-19, -6, 1], [19, -6, 1], [-6, 19.6, .8], [6, 19.6, .8]] as [number, number, number][]) f.tree(x, z, s);
  for (const s of [-1, 1]) { B(s * 4.5, 15.2, 1.1, .8, 3, "#3f7a3a", .1); B(s * 9.4, 2.2, .8, .8, 2, "#3f7a3a", .1); B(s * 6.6, 19.2, 1, .7, 3.2, "#3f7a3a", .1); }
  for (const s of [-1, 1]) { B(s * 9.6, 9.2, .5, .5, 1.6, "#8a6a45", .12); B(s * 9.6, 11.8, .5, .5, 1.6, "#8a6a45", .12); }   // benches
  // lamp posts (heads glow after dark)
  for (const [x, z] of GOV_LAMPS) { C(x, z, .07, .1, 5.2, "#3c4248", 0, 6, false); B(x, z, .5, .22, .5, "#f6ecc8", 5.2); }
}
