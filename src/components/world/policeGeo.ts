// MICHAEL CITY - Nigeria Police Force Police Station: ONE walled compound on the two former police plots (the short street that ran between
// them is closed and is now the compound's own yard). Local frame (landmark "michael-police-station", side S): origin = compound centre,
// world = (cx + lx, cz + lz), +z (south) is the front, facing the highway. x -28.5..28.5, z -25..25.
// Layout (front -> back): vehicle gate + guardhouse + pedestrian gate + sign wall (z 25), drive-through yard with parking and a covered bay
// (z 16..-8), the two-storey headquarters (x -9..19, z -22..-6, tower block over the entrance), the police garage (x -27..-12, z -22..-10,
// four open bays + workshop) and the elevated watchtower (north-east corner).
import type { GF } from "./governmentGeo";
import type { UniSign } from "./universityGeo";

export const POLICE = { XL: -28.5, XR: 28.5, ZB: -25, ZF: 25, W: 57, D: 50 };
export const POLICE_SIGNS: UniSign[] = [];
export const POLICE_LAMPS: [number, number][] = [];
/** Plot-local solids [cx, cz, halfX, halfZ]. */
export const POLICE_SOLIDS: [number, number, number, number][] = [];
/** Plot-local door-front points. hq = headquarters lobby, garage = police garage forecourt. */
export const POLICE_DOORS = { hq: [6, -3.4] as [number, number], garage: [-19.5, -7.6] as [number, number] };

const BLUE = "#1c3f94", BLUE2 = "#2a56b8", WHITE = "#e9edf0", CONC = "#d4d8da", CONC2 = "#9a9ea2", ASPH = "#45484d", LINE = "#eeece0", GLASS = "#25465f", GLASS2 = "#3b6a86",
  LAWN = "#6fa653", HEDGE = "#3f7a3a", PAVE = "#cfc9b6", POST = "#3c4248", BLACK = "#16181b", RED = "#c93a33", FLAG_G = "#1b7a3d";

const solid = (x: number, z: number, hx: number, hz: number) => POLICE_SOLIDS.push([x, z, hx, hz]);

export function policeCompound(f: GF) {
  POLICE_SIGNS.length = 0; POLICE_LAMPS.length = 0; POLICE_SOLIDS.length = 0;
  const B = f.box.bind(f), C = f.cyl.bind(f), S = f.slab.bind(f);
  const sign = (s: UniSign) => POLICE_SIGNS.push({ ...s });
  const lamp = (x: number, z: number) => { POLICE_LAMPS.push([x, z]); C(x, z, .07, .1, 5.2, POST, 0, 6, false); B(x, z, .55, .22, .55, "#f6ecc8", 5.2); };
  const cam = (x: number, z: number, h = 4.4) => { C(x, z, .05, .06, h, POST, 0, 6, false); B(x, z, .34, .24, .55, "#1c1f22", h); B(x, z + .3, .12, .1, .1, "#dd3333", h + .04, "#dd3333"); };
  const palmAt = (x: number, z: number, s = 1) => f.palm(x, z, s);

  // ================================================================ GROUND
  S(0, 0, 59, 52, LAWN, .02);                                           // lawn under everything (also covers the old street)
  S(0, 4, 56, 24, ASPH, .05);                                           // drive-through yard
  S(-8, 19.5, 9.2, 10, ASPH, .05); S(-8, 28, 9.2, 6, ASPH, .05);       // entry drive to the highway apron
  S(5, 10, 2.8, 30, PAVE, .065);                                        // pedestrian walkway: pedestrian gate -> headquarters
  S(6, -5.4, 18, 5, "#dcd6c6", .065);                                   // entrance plaza
  S(-19.5, -15.5, 14.6, 12, CONC2, .05);                                // garage floor
  S(-19.5, -7.5, 15.6, 3.4, "#8d9196", .05);                            // garage forecourt apron
  for (let x = 13; x <= 27; x += 3.5) B(x, 8, .12, .02, 8.5, LINE, .07);  // visitor bays (east)
  B(20, 3.8, 14, .02, .12, LINE, .07); B(20, 12.2, 14, .02, .12, LINE, .07);
  for (let x = -26; x <= -12; x += 3.5) B(x, 1, .12, .02, 6, LINE, .07);  // staff bays (west of the yard)
  B(-8, 19, .14, .02, 9, "#e8c84a", .075);                              // centre line of the entry drive
  // drainage channels (dark concrete trenches) along the yard
  B(0, -8.3, 54, .05, .5, "#3a3e43", .06); B(0, 16.5, 54, .05, .5, "#3a3e43", .06); B(-27.6, 4, .5, .05, 24, "#3a3e43", .06); B(27.6, 4, .5, .05, 24, "#3a3e43", .06);
  for (let x = -25; x <= 25; x += 5) { B(x, -8.3, .5, .02, .5, "#22262a", .09); }
  // landscaped beds: front lawn strips, flag island, hedges and flowers
  B(-19, 22.2, 16, .5, 1.4, HEDGE, 0); B(15, 22.2, 11, .5, 1.4, HEDGE, 0);
  for (let i = 0; i < 9; i++) B(-26.4 + i * 1.7, 22.2, .5, .22, .5, i % 2 ? "#e4c63a" : "#d6543f", .5);
  S(-3, 4, 4.4, 4.4, "#7dbb62", .07); S(-3, 4, 4.4, .0 + 4.4, "#7dbb62", .07);
  f.flag(-3, 4, 11);
  // hedges and flowerbeds along the HQ front
  for (const [x, w] of [[-3.5, 6], [15.5, 7]] as [number, number][]) { B(x, -2.6, w, .9, 1.2, HEDGE, 0); for (let i = 0; i < 5; i++) B(x - w / 2 + 1 + i * (w - 2) / 4, -2.6, .5, .22, .5, i % 2 ? "#f0d34a" : "#e0653f", .9); }

  // ================================================================ PERIMETER
  const fence = (x0: number, z0: number, x1: number, z1: number, solidToo = true) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 3)), alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    B((x0 + x1) / 2, (z0 + z1) / 2, alongX ? L : .45, .75, alongX ? .45 : L, WHITE, 0);                                                       // plinth
    B((x0 + x1) / 2, (z0 + z1) / 2, alongX ? L : .12, .12, alongX ? .12 : L, BLUE, 1.95);                                                    // top rail
    B((x0 + x1) / 2, (z0 + z1) / 2, alongX ? L : .1, .1, alongX ? .1 : L, BLUE, .8);                                                         // lower rail
    const bars = Math.round(L / .85);
    for (let i = 0; i <= bars; i++) { const t = i / bars; B(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, .07, 1.2, .07, BLUE2, .78); }
    for (let i = 0; i <= n; i++) { const t = i / n; const px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t; B(px, pz, .55, 2.15, .55, WHITE, 0); B(px, pz, .62, .28, .62, BLUE, 2.15); }
    if (solidToo) solid((x0 + x1) / 2, (z0 + z1) / 2, alongX ? L / 2 : .35, alongX ? .35 : L / 2);
  };
  const { XL, XR, ZB, ZF } = POLICE;
  fence(XL + .1, ZB + .1, XR - .1, ZB + .1);              // north
  fence(XL + .1, ZB + .1, XL + .1, ZF - .1);              // west
  fence(XR - .1, ZB + .1, XR - .1, ZF - .1);              // east
  const ZS = ZF - .3;
  fence(XL + .1, ZS, -12.3, ZS);                          // south: west of the vehicle gate
  fence(-3.7, ZS, -2.7, ZS); fence(.7, ZS, 3.5, ZS); fence(6.5, ZS, 12, ZS);
  fence(27, ZS, XR - .1, ZS);
  // vehicle gate: two big pillars, a black sliding leaf parked open on the inside, automatic barrier
  for (const x of [-12.3, -3.7]) { B(x, ZS, 1.1, 3.1, 1.1, WHITE, 0); B(x, ZS, 1.25, .35, 1.25, BLUE, 3.1); B(x, ZS, 1.0, 1.4, .14, BLUE, 0); solid(x, ZS, .6, .6); }
  B(-16.2, ZS - .75, 7.6, 2.2, .14, BLACK, .15); for (let i = 0; i < 12; i++) B(-19.6 + i * .62, ZS - .85, .06, 2.0, .06, "#303338", .15);
  solid(-16.2, ZS - .75, 3.8, .2);
  C(-3.5, ZS - 1.4, .09, .09, 1.1, RED, 0, 6, true); B(-7.6, ZS - 1.4, 7.6, .14, .22, RED, 1.1);                     // barrier arm lifted to the side
  for (let i = 0; i < 4; i++) B(-10.7 + i * 2, ZS - 1.4, .9, .15, .24, "#f4f4f0", 1.1);
  // pedestrian entrance: turnstile pillars + canopy
  for (const x of [3.5, 6.5]) { B(x, ZS, .7, 2.6, .7, WHITE, 0); B(x, ZS, .8, .24, .8, BLUE, 2.6); solid(x, ZS, .4, .4); }
  B(5, ZS, 3.8, .22, 1.4, BLUE, 2.84);
  // sign wall (black masonry board with the force identity) east of the pedestrian gate
  B(19.5, ZS + .05, 14.6, 2.5, .6, "#14171b", .35); B(19.5, ZS + .05, 15, .3, .8, WHITE, 0); B(19.5, ZS + .05, 15, .22, .8, BLUE, 2.85);
  for (const x of [12.2, 26.8]) { B(x, ZS + .05, .9, 3.3, .9, WHITE, 0); B(x, ZS + .05, 1.0, .3, 1.0, BLUE, 3.2); }
  solid(19.5, ZS + .05, 7.8, .5);
  sign({ text: "NIGERIA POLICE FORCE", sub: "POLICE STATION  ·  Serve · Protect · Secure", x: 19.5, y: 1.7, z: ZS + .38, w: 13.4, h: 2.0, ry: 0, bg: "#14171b", fg: "#f2f2ee" });
  sign({ text: "VEHICLES · STAFF ONLY", x: -8, y: 3.4, z: ZS + .6, w: 6.4, h: .9, ry: 0, bg: BLUE, fg: "#ffffff" });
  sign({ text: "VISITORS ENTRANCE", x: 5, y: 3.1, z: ZS + .72, w: 3.4, h: .7, ry: 0, bg: BLUE, fg: "#ffffff" });
  // guardhouse (checkpoint) astride the fence line between the two gates
  B(-1, 23.3, 3.4, 3.1, 3.0, "#e6e9ec", 0); B(-1, 23.3, 4.3, .4, 3.9, BLUE, 3.1); B(-1, 23.3, 2.6, .5, 3.0, BLUE2, 3.5);
  B(-1, 24.84, 2.4, 1.2, .12, GLASS2, 1.1); B(-1.2, 21.7, 2.2, 1.2, .12, GLASS2, 1.1); B(.8, 21.74, .9, 2.1, .12, BLACK, 0);
  solid(-1, 23.3, 1.7, 1.55);
  C(-9, 21.3, .08, .08, 1.6, POST, 0, 6, false); B(-9, 21.3, .5, .6, .2, "#d33", 1.6);   // stop sign post

  // ================================================================ HEADQUARTERS (two storeys + entrance tower)
  const HX = 5, HZ = -14, HW = 28, HD = 16;
  B(HX, HZ, HW, 8.6, HD, WHITE, 0, "#c9ced3");
  B(HX, HZ + HD / 2 - .3, HW + .8, .5, .8, BLUE, 4.25);                       // storey band
  B(HX, HZ, HW + .6, .9, HD + .6, BLUE, 8.6);                                  // parapet cap
  B(HX, HZ, HW - 1.4, .5, HD - 1.4, "#8e949a", 9.5);                           // roof deck
  B(6, HZ + .2, 13.4, 2.9, 11, "#dfe5ea", 9.5); B(6, HZ + .2, 14, .6, 11.6, BLUE, 12.4);   // taller tower block over the entrance
  // blue pilasters on the front
  for (const x of [-8.6, -2.2, 1.0, 11.0, 14.2, 18.6]) B(x, -5.9, 1.0, 8.6, .55, BLUE, 0);
  // front glazing: ground + first floor bands with mullions
  for (const [x0, x1] of [[-8, -3], [-1.6, .6], [11.6, 13.6], [14.9, 18.1]] as [number, number][]) for (const y of [1.0, 5.0]) B((x0 + x1) / 2, -5.86, x1 - x0, 2.6, .2, GLASS, y);
  B(6, -5.84, 8, 7.4, .24, GLASS2, .3);                                         // glass entrance wall (lobby, two storeys)
  for (let x = 2.5; x <= 9.5; x += 1.75) B(x, -5.7, .12, 7.4, .12, "#cfd5da", .3);
  B(6, -5.7, 7.6, .14, .14, "#cfd5da", 3.6); B(6, -5.7, 7.6, .14, .14, "#cfd5da", 6.4);
  B(6, -5.55, 2.6, 2.5, .3, "#12181d", .15);                                    // automatic doors
  // entrance canopy + steps
  B(6, -3.6, 10.5, .38, 3.8, BLUE, 3.5); for (const x of [1.4, 10.6]) B(x, -2.2, .4, 3.5, .4, WHITE, 0);
  B(6, -3.5, 10.2, .16, 3.4, "#f1f3f5", 3.88);
  B(6, -4.2, 9.6, .2, 2.0, "#dcd6c6", 0); B(6, -3.2, 9.6, .14, 1.0, "#cfc9b6", 0);
  // side and rear windows
  for (let i = 0; i < 6; i++) for (const y of [1.2, 5.2]) { B(-9.05, HZ - 6 + i * 2.4, .12, 2.2, 1.4, GLASS, y); B(19.05, HZ - 6 + i * 2.4, .12, 2.2, 1.4, GLASS, y); }
  for (let i = 0; i < 9; i++) for (const y of [1.2, 5.2]) B(-7.5 + i * 3.3, -22.05, 1.8, 2.2, .12, GLASS, y);
  // rooftop plant: AC units, comms mast, satellite dish, flag
  B(-2, HZ + 3, 3.2, 1.1, 1.6, "#bfc4c8", 10.0); B(14.5, HZ - 3, 3.2, 1.1, 1.6, "#bfc4c8", 10.0); B(10.5, HZ + 4, 1.6, .9, 1.4, "#bfc4c8", 10.0);
  C(6, HZ, .12, .16, 8, "#c9ced2", 12.4, 6, false); B(6, HZ, 1.6, .12, .12, "#c9ced2", 18.2); B(6, HZ, .12, .12, 1.6, "#c9ced2", 17.4);
  C(6, HZ, .5, .5, .08, "#dde2e6", 15.2, 12, true);
  // blue sign band across the facade above the entrance
  B(6, -5.72, 12.8, 2.2, .3, BLUE, 6.9);
  sign({ text: "NIGERIA POLICE FORCE", sub: "POLICE STATION", x: 6, y: 8.0, z: -5.52, w: 12.2, h: 2.0, ry: 0, bg: BLUE, fg: "#ffffff" });
  sign({ text: "HEADQUARTERS ENTRANCE", x: 6, y: 3.2, z: -1.7, w: 8, h: .8, ry: 0, bg: "#14171b", fg: "#f2f2ee" });
  solid(HX, HZ, HW / 2, HD / 2);
  for (const x of [1.4, 10.6]) solid(x, -2.2, .25, .25);

  // ================================================================ POLICE GARAGE (4 open bays + workshop)
  const GX = -19.5, GZ = -16, GW = 15, GD = 12;
  B(GX, GZ - GD / 2 + .2, GW, 4.4, .4, WHITE, 0); B(GX - GW / 2 + .2, GZ, .4, 4.4, GD, WHITE, 0); B(GX + GW / 2 - .2, GZ, .4, 4.4, GD, WHITE, 0);   // back + side walls
  B(GX, GZ, GW + .8, .5, GD + .8, "#f4f6f8", 4.4); B(GX, GZ, GW + 1.0, .26, GD + 1.0, BLUE, 4.4);                                            // flat roof
  B(GX, GZ + GD / 2 + .15, GW + .6, 1.5, .5, BLUE, 3.9);                                                                                       // fascia
  for (let i = 0; i <= 4; i++) { B(GX - GW / 2 + i * GW / 4, GZ + GD / 2 - .2, .55, 3.9, .55, WHITE, 0); B(GX - GW / 2 + i * GW / 4, GZ + GD / 2 - .2, .62, .2, .62, BLUE, 3.9); }
  sign({ text: "POLICE GARAGE", x: GX, y: 4.62, z: GZ + GD / 2 + .42, w: 14, h: 1.3, ry: 0, bg: BLUE, fg: "#ffffff" });
  // vehicles inside: three patrol cars, a Hilux-type pickup and two motorcycles at the back
  const cars: [number, string][] = [[-25.1, BLACK], [-21.3, "#f1f1ee"], [-17.5, BLACK], [-13.7, "#f1f1ee"]];
  cars.forEach(([x, c], i) => f.car(x, -12.8, 0, c, i % 2 ? BLUE : "#ffffff"));
  for (const x of [-26.4, -25.6]) { B(x, -20.6, .3, .9, 1.7, "#25282c", .15); B(x, -20.9, .4, .12, .7, "#c93a33", .95); }
  // workshop and equipment store at the back: bench, tool wall, drums, a vehicle lift
  B(-22, -21.3, 6, .95, .8, "#7a8288", 0); B(-22, -21.7, 6, 1.4, .1, "#4a535a", 1.2); for (let i = 0; i < 5; i++) B(-24.2 + i * 1.1, -21.8, .6, .5, .06, i % 2 ? "#d9a441" : "#c93a33", 1.5);
  for (const x of [-14.4, -13.6, -12.9]) C(x, -20.4, .32, .32, .9, i2c(x), 0, 10, true);
  B(-17, -17.9, 3.6, .25, 1.6, BLUE2, 0); C(-17.9, -17.9, .06, .06, 2.0, "#9aa0a6", 0, 6, false); C(-16.1, -17.9, .06, .06, 2.0, "#9aa0a6", 0, 6, false);
  for (let i = 0; i < 3; i++) B(-27.4 + 0, -17 + i * 2.2, .5, 2.2, 1.5, "#5b6e7c", 0);                     // equipment lockers along the west wall
  B(GX, GZ, 8, .02, .15, "#e8c84a", .06);
  solid(GX, GZ - GD / 2 + .2, GW / 2, .3); solid(GX - GW / 2 + .2, GZ, .3, GD / 2); solid(GX + GW / 2 - .2, GZ, .3, GD / 2);
  for (let i = 0; i <= 4; i++) solid(GX - GW / 2 + i * GW / 4, GZ + GD / 2 - .2, .3, .3);

  // ================================================================ WATCHTOWER (north-east corner)
  const TX = 23.5, TZ = -19;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(TX + sx * 1.9, TZ + sz * 1.9, .8, 9.2, .8, WHITE, 0);
  for (const y of [3, 6]) { B(TX, TZ, 4.6, .3, 4.6, "#c9ced2", y); }
  B(TX, TZ, .9, 9, .9, BLUE, 0);                                                                        // stair core
  for (let i = 0; i < 8; i++) B(TX + 2.15, TZ - 1.8 + i * .5, .2, .3, .5, BLUE, 1.0 + i * 1.0 + 0);       // ladder-stair marks on the side
  B(TX, TZ, 6.4, .4, 6.4, "#e7ebee", 9.2); B(TX, TZ, 6.6, .3, 6.6, BLUE, 9.2);                         // observation deck slab
  B(TX, TZ, 5, 2.5, 5, GLASS2, 9.6);                                                                    // glazed cabin
  for (const a of [-1, 1]) { B(TX + a * 2.5, TZ, .16, 2.5, 5, WHITE, 9.6); B(TX, TZ + a * 2.5, 5, 2.5, .16, WHITE, 9.6); }
  for (const [rx, rz, w, d] of [[0, 3.2, 6.4, .1], [0, -3.2, 6.4, .1], [3.2, 0, .1, 6.4], [-3.2, 0, .1, 6.4]] as [number, number, number, number][]) B(TX + rx, TZ + rz, w, 1.0, d, "#8fb7c8", 9.5);   // guard balcony rail (glass)
  B(TX, TZ, 6.4, .5, 6.4, BLUE, 12.1); B(TX, TZ, 5.4, .5, 5.4, BLUE2, 12.6);                            // blue hip roof
  C(TX + 2.0, TZ + 2.0, .04, .05, 2.4, POST, 12.6, 6, false); B(TX + 2.0, TZ + 2.0, .5, .35, .5, "#1c1f22", 14.8);
  B(TX - 2.8, TZ + 2.8, .8, .6, .6, "#2b2f33", 9.5); B(TX - 2.8, TZ + 2.8, .5, .5, .2, "#fff4c8", 10.0, "#fff4c8");     // searchlight
  C(TX, TZ, .06, .06, 3.4, POST, 12.6, 6, false);
  solid(TX, TZ, 2.6, 2.6);
  // guard post at the foot of the tower
  B(TX - 4.6, TZ + 5.2, 2.4, 2.6, 2.4, "#e6e9ec", 0); B(TX - 4.6, TZ + 5.2, 3.0, .3, 3.0, BLUE, 2.6); solid(TX - 4.6, TZ + 5.2, 1.3, 1.3);

  // ================================================================ COVERED BAY (east) + yard vehicles
  for (const [x, z] of [[14, 0.6], [27, 0.6], [14, -4.2], [27, -4.2]] as [number, number][]) { B(x, z, .35, 3.4, .35, WHITE, 0); solid(x, z, .22, .22); }
  B(20.5, -1.8, 14.4, .32, 5.6, BLUE, 3.4); B(20.5, -1.8, 13.6, .1, 5.0, "#2a56b8", 3.74);
  f.car(17, -2, Math.PI / 2, BLACK, "#ffffff"); f.car(23, -2, Math.PI / 2, "#f1f1ee", BLUE);
  f.car(16.3, 9, 0, BLACK, "#ffffff"); f.car(23.4, 9, 0, "#f1f1ee", BLUE); f.car(-23, 4, 0, "#2d3b4f"); f.car(-16.5, 4, 0, "#6e7479");
  f.car(-8, 13.5, Math.PI, BLACK, "#ffffff");

  // ================================================================ PLANTING + LIGHTS + CCTV
  for (const [x, z, s] of [[-26, 22, 1.1], [-13.5, 20.5, 1], [9, 20.5, 1.05], [26, 21, 1.1], [-27, -3, 1], [26.5, -9, 1.05], [0, -23, 1], [-10, -23.4, 1]] as [number, number, number][]) palmAt(x, z, s);
  for (const [x, z, s] of [[-26, 10, .9], [-5.5, -9.5, .9], [26, 15, .9], [12, -22.5, .8], [-27, -21, .7]] as [number, number, number][]) f.tree(x, z, s);
  for (const [x, z] of [[-27, 20], [-12, 17], [-1, 17], [12, 17], [27, 17], [27, -8], [-27, -8], [-8, -8.6], [19.5, -8.6], [-15, -24], [10, -24]] as [number, number][]) lamp(x, z);
  for (const [x, z] of [[-27.4, 23.5], [27.4, 23.5], [-27.4, -23.5], [27.4, -23.5], [19.5, -8.4], [-8, 23]] as [number, number][]) cam(x, z);
  cam(-19.5, -8.6, 4.6);
}
const i2c = (x: number) => (x < -14 ? "#2a56b8" : "#c93a33");
void FLAG_G;
