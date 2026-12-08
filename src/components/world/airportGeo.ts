// OASIS INTERNATIONAL AIRPORT: one fenced compound on reclaimed land north of the city shore (west of the northern bridge at x = 79).
// Local frame (landmark "michael-airport", side S, yaw 0): origin = compound centre (-42, -370), world = (cx + lx, cz + lz). +lz is SOUTH (toward the city).
// South to north: public road -> gate + guard house -> drive, car parks, bus / taxi -> terminal forecourt and canopy -> TERMINAL (lz 58..20) ->
// jet bridges + apron with stands (lz 20..-50) -> parallel taxiway (lz -56) -> connectors -> RUNWAY (lz -90). Tower, fire station, security and
// admin buildings on the east; hangars, cargo and workshops on the west; fuel farm north-east.
import type { GF } from "./governmentGeo";
import type { UniSign } from "./universityGeo";

export const AIRPORT = { W: 216, D: 252 };
export const AIRPORT_SIGNS: UniSign[] = [];
export const AIRPORT_LAMPS: [number, number][] = [];
export const AIRPORT_SOLIDS: [number, number, number, number][] = [];
/** Local door-front point: where the visitor stands to enter the terminal. */
export const AIRPORT_DOOR: [number, number] = [0, 66];
export const AIRPORT_RUNWAY = { z: -90, x0: -100, x1: 100, w: 22 };

const WHITE = "#eef2f5", SILVER = "#c4ccd2", SILVER2 = "#9aa5ad", BLUE = "#1e5a9a", BLUE2 = "#2f7bc0", NAVY = "#14284b", GLASS = "#4c88b8", GLASS2 = "#2f6490",
  CONC = "#a9adb0", CONC2 = "#8f9498", ASPH = "#3a3e43", ASPH2 = "#2f3338", LINE = "#f2f0e4", YEL = "#f0c53a", LAWN = "#5f9a49", HEDGE = "#356f36", GOLD = "#d9b04c",
  POST = "#3c4248", RED = "#b3262e", GREY = "#7b848b", PAVE = "#d4cfc2";
const solid = (x: number, z: number, hx: number, hz: number) => AIRPORT_SOLIDS.push([x, z, hx, hz]);

export function airportCompound(f: GF) {
  AIRPORT_SIGNS.length = 0; AIRPORT_LAMPS.length = 0; AIRPORT_SOLIDS.length = 0;
  const B = (x: number, z: number, w: number, h: number, d: number, col: string, y0 = 0, top?: string) => f.box(x, z, w, h, d, col, y0, top);
  const C = (x: number, z: number, r0: number, r1: number, h: number, col: string, y0 = 0, seg = 12, cap = true) => f.cyl(x, z, r0, r1, h, col, y0, seg, cap);
  const S = (x: number, z: number, w: number, d: number, col: string, y = .02) => f.slab(x, z, w, d, col, y);
  const sign = (x: number, y: number, z: number, w: number, h: number, text: string, bg: string, fg: string, ry = 0, sub?: string) =>
    AIRPORT_SIGNS.push({ text, ...(sub ? { sub } : {}), x, y, z, w, h, ry, bg, fg });
  const lamp = (x: number, z: number, h = 6) => { AIRPORT_LAMPS.push([x, z]); C(x, z, .08, .12, h, POST, 0, 6, false); B(x, z, .7, .24, .7, "#f6ecc8", h); };
  const mast = (x: number, z: number) => { AIRPORT_LAMPS.push([x, z]); C(x, z, .18, .26, 14, POST, 0, 6, false); B(x, z, 3.2, .5, .8, "#f6ecc8", 14); B(x, z, .8, .5, 3.2, "#f6ecc8", 14.6); solid(x, z, .4, .4); };
  const palm = (x: number, z: number, s = 1) => { f.palm(x, z, s); solid(x, z, .35, .35); };
  const car = (x: number, z: number, alongZ: boolean, col: string) => { f.car(x, z, alongZ ? 0 : Math.PI / 2, col); solid(x, z, alongZ ? 1.1 : 2.4, alongZ ? 2.4 : 1.1); };
  const bld = (x: number, z: number, w: number, d: number, h: number, wall: string, roof: string, door?: "S" | "N") => {   // plain solid building with a ribbon of windows
    B(x, z, w, h, d, wall, 0, roof); solid(x, z, w / 2, d / 2);
    for (const sz of [-1, 1]) B(x, z + sz * (d / 2 + .03), w - 3, 1.5, .1, GLASS, h * .45, GLASS);
    if (door) B(x, z + (door === "S" ? 1 : -1) * (d / 2 + .04), 3.2, 2.4, .12, GLASS2, 0, GLASS2);
  };
  const seg7 = (x: number, z: number, d: number) => {   // painted runway digit (7-segment), reading along +x
    const on = [[1,1,1,0,1,1,1],[0,0,1,0,0,1,0],[1,0,1,1,1,0,1],[1,0,1,1,0,1,1],[0,1,1,1,0,1,0],[1,1,0,1,0,1,1],[1,1,0,1,1,1,1],[1,0,1,0,0,1,0],[1,1,1,1,1,1,1],[1,1,1,1,0,1,1]][d]!;
    const L = 4, T = .7;
    const seg = [[0, -L, L, T], [-L / 2, -L / 2, T, L], [L / 2, -L / 2, T, L], [0, 0, L, T], [-L / 2, L / 2, T, L], [L / 2, L / 2, T, L], [0, L, L, T]] as const;
    seg.forEach(([dx, dz, w, dd], i) => { if (on[i]) B(x + dx, z + dz, w, .03, dd, LINE, .045, LINE); });
  };
  const jet = (x: number, z: number, len: number, span: number, livery: string, nose: 1 | -1 = 1) => {   // airliner on the ground, fuselage along z, nose toward +z when nose = 1
    const h = len / 11;
    B(x, z, h, h, len, WHITE, h * .55, WHITE);
    B(x, z + nose * len * .5, h * .72, h * .72, len * .1, WHITE, h * .66, WHITE);            // nose cone
    B(x, z - nose * len * .5, h * .6, h * .6, len * .12, WHITE, h * .75, WHITE);               // tail cone
    B(x, z + nose * len * .43, h + .06, h * .22, len * .07, "#17202b", h * 1.15, "#17202b"); // cockpit glazing
    B(x, z + nose * len * .1, h + .05, h * .1, len * .75, livery, h * .95, livery);            // cheat line
    B(x, z + nose * len * .02, span, .3, len * .2, SILVER, h * .78, SILVER);                   // main wing
    B(x, z - nose * len * .06, span * .82, .26, len * .12, SILVER, h * .78, SILVER);
    for (const s of [-1, 1]) { B(x + s * span * .27, z + nose * len * .04, h * .42, h * .42, len * .1, SILVER2, h * .3, SILVER2); B(x + s * span * .5, z - nose * len * .05, .3, h * .5, len * .05, livery, h * .78, livery); }
    B(x, z - nose * len * .44, .5, h * 1.5, len * .16, livery, h * 1.3, livery);               // tail fin
    B(x, z - nose * len * .46, span * .38, .22, len * .08, SILVER, h * 1.2, SILVER);          // tail plane
    B(x, z, h * .5, .3, len * .6, "#d6dce0", h * .4, "#d6dce0");                              // belly fairing
    for (const s of [-1, 1]) for (const wz of [.1, .2, -.1]) B(x + s * (h * .35), z + nose * len * wz, .5, h * .3, .5, "#222", 0);   // landing gear (stubby)
    solid(x, z, h / 2 + .4, len / 2); solid(x, z, span / 2, len * .12);
  };

  // ================================================================ GROUND
  S(0, 0, 216, 252, "#8a9096", .02);                                      // the whole property is paved first
  S(0, 80, 200, 64, LAWN, .03);                                           // landside lawns
  S(0, 0, 200, 76, CONC, .05);                                            // apron concrete lz -38..38 (under terminal)
  S(0, -26, 200, 60, CONC, .05);                                          // apron lz -56..4
  S(0, -56, 200, 10, ASPH, .06);                                          // parallel taxiway
  for (let x = -96; x <= 96; x += 6) B(x, -56, 3, .02, .3, YEL, .08, YEL);   // taxiway centreline
  for (const cx of [-80, 0, 80]) { S(cx, -68, 10, 24, ASPH, .06); for (let z = -62; z >= -76; z -= 4) B(cx, z, .3, .02, 2, YEL, .08, YEL); }   // connectors to the runway
  S(0, -90, 200, 22, ASPH2, .06);                                         // RUNWAY
  S(0, -105, 216, 30, "#7c8a6a", .03); S(0, -112, 216, 16, "#6a7b88", .03);  // overrun + sea wall
  for (let x = -92; x <= 92; x += 10) B(x, -90, 5, .02, .35, LINE, .09, LINE);    // centreline
  for (const sx of [-1, 1]) {
    for (let i = -4; i <= 4; i++) B(sx * 94, -90 + i * 2.2, 5, .02, .9, LINE, .09, LINE);   // threshold bars
    B(sx * 88, -90, .6, .02, 22, LINE, .09, LINE);
    for (const sz of [-1, 1]) B(sx * 20, -90 + sz * 10.2, 80, .02, .3, LINE, .09, LINE);     // edge lines (half-length strokes)
    for (let i = 0; i < 6; i++) { B(sx * (40 + i * 11), -90 + 4, 6, .02, 1, LINE, .09, LINE); B(sx * (40 + i * 11), -90 - 4, 6, .02, 1, LINE, .09, LINE); }   // touchdown marks
  }
  seg7(-80, -90, 0); seg7(-72, -90, 9); seg7(72, -90, 2); seg7(80, -90, 7);   // 09 ... 27
  for (const x of [-96, 96]) { C(x, -104, .1, .12, 3, POST, 0, 6, false); B(x, -104, .8, .3, .8, "#7bd0ff", 3, "#7bd0ff"); }   // runway lights / ILS markers
  for (let x = -98; x <= 98; x += 14) for (const sz of [-1, 1]) B(x, -90 + sz * 11.6, .35, .3, .35, "#ffe9a8", .1, "#ffe9a8");     // edge lights
  // stand markings: three airliner stands + two small stands
  for (const sx of [-42, 0, 42]) { B(sx, -6, .25, .02, 36, YEL, .08, YEL); B(sx, 2, 30, .02, .25, YEL, .08, YEL); B(sx, -34, 10, .02, .25, YEL, .08, YEL); }
  for (const sx of [-82, 82]) { B(sx, -6, .25, .02, 24, YEL, .08, YEL); B(sx, 4, 20, .02, .25, YEL, .08, YEL); }
  // ----- landside roads
  S(0, 100, 24, 52, ASPH, .06); S(0, 74, 64, 12, ASPH, .06); S(0, 126, 14, 24, ASPH, .06);               // main drive, forecourt road, public approach from the city road
  for (let z = 130; z > 70; z -= 4) B(0, z, .14, .02, 2, "#e8c84a", .08, "#e8c84a");
  S(-62, 70, 60, 8, ASPH, .06); S(62, 70, 60, 8, ASPH, .06);                                              // bus / taxi lanes beside the forecourt
  S(0, 62, 120, 7, PAVE, .1);                                                                              // terminal front pavement
  // car parks (north-south bays)
  for (const sx of [-1, 1]) {
    S(sx * 56, 98, 70, 30, "#44474c", .06);
    for (let i = 0; i <= 14; i++) { B(sx * 56 - 34 + i * 5, 90, .12, .02, 5, LINE, .08, LINE); B(sx * 56 - 34 + i * 5, 106, .12, .02, 5, LINE, .08, LINE); }
    const cs = ["#f1f1ee", "#16181b", "#8e1c26", "#c9ccd0", "#1f3b63", "#d4c9a8", "#2d6a45"];
    for (let i = 0; i < 14; i++) { if ((i + (sx > 0 ? 1 : 0)) % 3 !== 1) car(sx * 56 - 31.5 + i * 5, 90, true, cs[i % 7]!); if ((i + 2 + (sx > 0 ? 0 : 1)) % 4 !== 1) car(sx * 56 - 31.5 + i * 5, 106, true, cs[(i + 3) % 7]!); }
  }
  sign(-44, 4.2, 82, 8, 2.4, "PARKING", NAVY, "#fff", 0); sign(44, 4.2, 82, 8, 2.4, "PARKING", NAVY, "#fff", 0);
  // bus terminal + taxi rank
  B(-72, 64, 22, .2, 6, "#d8d4c6", 0.12); B(-72, 60.6, 22, 3.4, .3, BLUE, 0, BLUE); for (let i = -4; i <= 4; i += 2) B(-72 + i * 2.2, 62, .3, 3.4, .3, SILVER2, 0);
  B(-72, 62.6, 22, .3, 6.6, BLUE2, 3.4, BLUE2); solid(-72, 62, 11, 3.4); sign(-72, 4.6, 59.2, 11, 1.4, "BUS TERMINAL", BLUE, "#fff", 0);
  car(-66, 71, false, "#f0c53a"); car(-76, 71, false, "#f0c53a"); car(-86, 71, false, "#f4f4f2");
  B(72, 64, 22, 3, .3, "#f0c53a", 0, "#f0c53a"); B(72, 62.6, 22, .3, 6.6, "#f0c53a", 3.2, "#f0c53a"); for (const dx of [-10, 10]) B(72 + dx, 62, .4, 3.2, .4, SILVER2, 0);
  solid(72, 62, 11, 3.4); sign(72, 4.6, 59.2, 11, 1.4, "TAXI", "#1a1d22", YEL, 0);
  for (const dx of [-8, 0, 8]) car(72 + dx, 71, false, "#f0c53a");
  // gate, guard house, fence
  const FZ0 = -122, FZ1 = 112, FX = 100;
  const wall = (x: number, z: number, w: number, d: number) => { B(x, z, w, 2.4, d, "#c9ccd0", 0, SILVER2); solid(x, z, w / 2, d / 2); };
  wall(-(FX + 7) / 2, FZ1, FX - 7, .5); wall((FX + 7) / 2, FZ1, FX - 7, .5);                      // south fence with the 14 m gate gap at x -7..7
  wall(0, FZ0, FX * 2, .5); wall(-FX, (FZ0 + FZ1) / 2, .5, FZ1 - FZ0); wall(FX, (FZ0 + FZ1) / 2, .5, FZ1 - FZ0);
  for (const sx of [-1, 1]) { B(sx * 7.6, FZ1, 1.6, 5.2, 1.6, SILVER, 0, BLUE); solid(sx * 7.6, FZ1, .8, .8); }
  B(0, FZ1, 16.6, .9, 1.4, BLUE, 5.2, BLUE); sign(0, 5.7, FZ1 + .8, 13, .8, "OASIS INTERNATIONAL AIRPORT", NAVY, "#fff", 0);
  bld(-12, FZ1 - 6, 5, 4, 3.4, "#e8e8e2", BLUE);                                                              // guard house, west of the gate
  B(4, FZ1 + 2.4, 5.4, .22, .22, RED, 1.1, RED); B(-4, FZ1 + 2.4, 5.4, .22, .22, WHITE, 1.1, WHITE);       // raised barrier arms
  // ================================================================ TERMINAL (blue / white / silver glass, curved roof)
  const TZ = 39, TD = 38;                                                                                    // lz 20..58
  B(0, TZ, 110, 8, TD, WHITE, 0, WHITE);                                                                   // ground storey shell
  B(0, TZ + TD / 2 + .04, 108, 6.6, .16, GLASS, .4, GLASS);                                                 // glass curtain wall (landside)
  B(0, TZ - TD / 2 - .04, 108, 6.6, .16, GLASS, .4, GLASS);                                                 // airside glazing
  for (let x = -54; x <= 54; x += 6) { B(x, TZ + TD / 2 + .1, .3, 8, .3, SILVER, 0, SILVER); B(x, TZ - TD / 2 - .1, .3, 8, .3, SILVER, 0, SILVER); }   // mullions
  B(0, TZ, 110.6, .5, 40, SILVER, 8, SILVER);                                                                // eaves
  for (let i = 0; i < 7; i++) { const w = 108 - i * 12, y = 8.5 + i * .55 - (i > 3 ? (i - 3) * .45 : 0); B(0, TZ, w, .5, TD - 2 - i * 2.2, i % 2 ? SILVER : "#dce4ea", y, i % 2 ? SILVER : "#dce4ea"); }   // stepped barrel roof (curve)
  B(0, TZ, 36, 1.2, 6, BLUE, 12.2, BLUE2);                                                                   // blue crown ridge
  for (const sx of [-1, 1]) B(sx * 54.6, TZ, 1.2, 12, TD, BLUE, 0, BLUE2);                                  // blue end walls
  solid(0, TZ, 55, TD / 2);
  sign(0, 10.2, TZ + TD / 2 + .3, 64, 3.6, "OASIS INTERNATIONAL AIRPORT", NAVY, "#fff", 0, "Departures  -  Arrivals");
  // entrance canopy + columns
  B(0, 63.5, 50, .5, 8, SILVER, 6.4, SILVER); B(0, 63.5, 50, .3, 8.2, BLUE, 6.9, BLUE2);
  for (const x of [-22, -11, 11, 22]) { C(x, 66.8, .5, .5, 6.6, SILVER, 0, 10, true); solid(x, 66.8, .5, .5); }
  sign(-12, 5.3, 67.4, 14, 1.2, "DEPARTURES", BLUE, "#fff", 0); sign(12, 5.3, 67.4, 14, 1.2, "ARRIVALS", "#0e7a4f", "#fff", 0);
  B(0, 60.2, 14, 3.4, .14, GLASS2, 0, GLASS2);                                                                // main doors
  // jet bridges + aircraft at stands
  for (const sx of [-42, 0, 42]) {
    B(sx, 12, 3, 3, 14, SILVER, 2.4, SILVER); B(sx, 4, 4.6, 3.4, 3.2, BLUE, 2.2, BLUE2); C(sx - 3, 12, .22, .22, 2.4, SILVER2, 0, 6, true); C(sx + 3, 12, .22, .22, 2.4, SILVER2, 0, 6, true);
    solid(sx, 12, 1.6, 7);
  }
  jet(-42, -18, 36, 32, BLUE, 1); jet(0, -18, 36, 32, "#0e7a4f", 1); jet(42, -18, 36, 32, "#c7a13a", 1);
  jet(-82, -2, 22, 18, RED, 1);                                                                               // regional jet
  // private jets on the east general-aviation apron
  const pj = (x: number, z: number, col: string) => { B(x, z, 2.2, 2.2, 12, WHITE, 1, WHITE); B(x, z + 6.4, 1.5, 1.5, 2, WHITE, 1.2, WHITE); B(x, z, 11, .25, 2.6, SILVER, 1.6, SILVER); B(x, z - 5, .3, 3.4, 2.4, col, 2.6, col); B(x, z - 5.4, 5, .2, 1.4, SILVER, 4.4, SILVER); B(x, z, 2.3, .5, 8, col, 1.9, col); solid(x, z, 5.5, 6.2); };
  pj(92, -24, BLUE); pj(76, -40, "#c7a13a");
  // service vehicles at the stands
  const veh = (x: number, z: number, w: number, d: number, col: string, h = 2.2) => { B(x, z, w, h, d, col, .5, col); B(x, z + d * .3, w + .05, h * .5, d * .25, "#17202b", .5 + h * .45, "#17202b"); solid(x, z, w / 2, d / 2); };
  veh(-24, -4, 2.4, 5, YEL); veh(20, -2, 2.4, 6, "#d94c2f", 2.6); veh(-62, 8, 2.2, 4, "#f4f4f2"); veh(24, -34, 2.6, 6.4, "#1f5aa6", 2.4); veh(60, 4, 2.2, 4, YEL); veh(-6, 12, 2.2, 3.6, "#f4f4f2");
  for (const sx of [-30, 30]) for (let i = 0; i < 3; i++) { B(sx + i * 2, 16, 1.6, 1.0, 2.6, "#7a828a", .3); solid(sx + i * 2, 16, .8, 1.3); }   // baggage carts
  // ================================================================ CONTROL TOWER (east)
  B(82, 36, 9, 6, 9, WHITE, 0, SILVER); solid(82, 36, 4.5, 4.5);
  B(82, 36, 4.2, 28, 4.2, "#dfe5ea", 6, SILVER); solid(82, 36, 2.1, 2.1);
  for (let y = 8; y < 32; y += 4) B(82, 36, 4.4, .25, 4.4, BLUE, y, BLUE);
  B(82, 36, 10.4, .5, 10.4, SILVER2, 34, SILVER2);
  B(82, 36, 9.4, 4.4, 9.4, "#7fb8e0", 34.5, "#9fd0f0");                                                        // glass cab
  for (const [dx, dz] of [[-4.7, -4.7], [4.7, -4.7], [-4.7, 4.7], [4.7, 4.7]] as const) B(82 + dx, 36 + dz, .4, 4.4, .4, SILVER2, 34.5);
  B(82, 36, 11.2, .6, 11.2, NAVY, 38.9, BLUE); B(82, 36, 3, 1.2, 3, SILVER, 39.5);
  C(82, 36, .1, .16, 7, SILVER2, 40.7, 6, false); C(86, 40, .1, .1, 5, SILVER2, 39.5, 6, false);
  B(82, 36, 5, .3, .3, SILVER, 41.2); B(82, 36, .3, .3, 5, SILVER, 41.2); C(80, 33, 2.6, 2.6, .35, SILVER, 39.5, 14, true);   // radar dish + beacon
  sign(82, 31.5, 31.4, 7, 1.2, "CONTROL TOWER", NAVY, "#fff", 0);
  // fire station, security / police, admin and ground operations (east)
  bld(80, 12, 32, 18, 6.4, "#d8574a", "#8b2a22", "N"); for (const dx of [-10, 0, 10]) B(80 + dx, 12 - 9.05, 6, 4.4, .14, "#f0e4de", 0, "#f0e4de");
  sign(80, 7.4, 2.8, 16, 1.6, "AIRPORT FIRE STATION", RED, "#fff", 0);
  veh(70, -2, 3, 8, RED, 3); veh(80, -2, 3, 8, RED, 3); veh(90, -2, 3, 8, RED, 3);
  bld(78, 55, 34, 16, 7.0, "#c8d2da", BLUE, "S"); sign(78, 8.2, 63.2, 18, 1.5, "SECURITY & POLICE", NAVY, "#fff", 0);
  bld(78, 82, 34, 16, 8.4, "#e4e8ea", NAVY, "S"); sign(78, 9.4, 90.2, 20, 1.5, "ADMIN & GROUND OPERATIONS", BLUE, "#fff", 0);
  car(66, 94, true, "#1f3b63"); car(70, 94, true, "#f4f4f2"); car(92, 98, true, "#16181b");
  // west: hangars, cargo terminal, workshops
  for (const z of [-14, -40]) { B(-86, z, 28, 11, 22, "#b8c2c9", 0, "#8e99a1"); solid(-86, z, 14, 11); B(-86, z + 11.1, 18, 8, .2, "#6e7a83", 0, "#6e7a83"); for (let i = -2; i <= 2; i++) B(-86 + i * 5, z, .3, .3, 22, SILVER2, 11); }
  sign(-86, 12.4, -2.7, 18, 1.4, "HANGAR 1", NAVY, "#fff", 0); sign(-86, 12.4, -28.7, 18, 1.4, "HANGAR 2", NAVY, "#fff", 0);
  bld(-80, 38, 38, 22, 7.8, "#ddd3b8", "#7a6a4a", "S"); sign(-80, 9, 49.2, 20, 1.5, "CARGO TERMINAL", "#7a6a4a", "#fff", 0);
  for (let i = 0; i < 4; i++) { B(-96 + i * 4.6, 28, 3.2, 2.6, 2, "#c7782e", 0); solid(-96 + i * 4.6, 28, 1.6, 1); }
  bld(-86, 12, 22, 12, 5, "#cbc7bd", GREY, "S"); sign(-86, 6.2, 18.3, 12, 1.2, "WORKSHOPS", GREY, "#fff", 0);
  // fuel farm (north-east, inside the fence)
  for (const [x, z] of [[66, -112], [76, -112], [86, -112]] as [number, number][]) { C(x, z, 4.4, 4.4, 8, "#e2e5e8", 0, 18, true); C(x, z, 4.6, 4.6, .5, RED, 7.6, 18, true); solid(x, z, 4.4, 4.4); }
  sign(76, 10.5, -106.5, 14, 1.4, "FUEL FARM  NO NAKED FLAME", RED, "#fff", 0);
  bld(-70, -112, 22, 8, 4.4, "#cfd3d6", GREY);
  // ================================================================ LANDSCAPE + LIGHTING
  for (const sx of [-1, 1]) for (let z = 124; z > 68; z -= 8) { palm(sx * 15, z, 1); }
  for (const sx of [-1, 1]) for (let z = 126; z > 70; z -= 14) lamp(sx * 11, z);
  for (const x of [-70, -50, -30, 30, 50, 70]) { B(x, 68, 8, 1.1, 1.4, HEDGE, 0); solid(x, 68, 4, .7); }
  for (const x of [-44, -22, 22, 44]) lamp(x, 70, 6);
  for (const [x, z] of [[-70, 10], [-20, -48], [20, 6], [70, -48], [-90, -48]] as [number, number][]) mast(x, z);
  for (const x of [-60, -20, 20, 60]) { f.tree(x, 108, .9); }
  for (const sx of [-1, 1]) { f.flag(sx * 24, 66, 9); }
}
