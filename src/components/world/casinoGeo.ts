// MICHAEL CITY - OASIS GRAND CASINO: one walled compound on the reclaimed "NEW CASINO" land east of the city shore.
// Local frame (landmark "michael-casino", side S, yaw 0): origin = compound centre (281, 92), world = (cx + lx, cz + lz).
// The building FACES WEST (toward the city and road 172). Design coordinates used below: a = lateral (= lz, +south), b = depth toward the
// street (= -lx). b -49 is the back (east) fence, b +49 the front gate on the west fence, a -48..48.
// Layout (street -> building): gate with guard island + barrier arms (b 49), entry/exit drives, circular fountain forecourt (b 16), drop-off
// canopy road, the casino: central glass rotunda (b -8..-40) and two four-storey wings, valet + parking lots north and south of the drive.
import type { GF } from "./governmentGeo";
import type { UniSign } from "./universityGeo";

export const CASINO = { W: 98, D: 96 };
export const CASINO_SIGNS: UniSign[] = [];
export const CASINO_LAMPS: [number, number][] = [];
export const CASINO_SOLIDS: [number, number, number, number][] = [];
/** Local door-front point (where the visitor stands to enter) = in front of the rotunda doors. */
export const CASINO_DOOR: [number, number] = [4, 0];
/** Fountain centre in local coordinates (animated water lives in CasinoExtras). */
export const CASINO_FOUNTAIN: [number, number] = [-16, 0];

const STONE = "#e6dccb", STONE2 = "#cfc4ae", DARK = "#1d1c25", DARK2 = "#2b2a36", GOLD = "#d9b04c", GOLD2 = "#f0cf72", GLASS = "#34546e", GLASS2 = "#4f7a97",
  ASPH = "#3f4247", LINE = "#eeece0", PAVE = "#d8cfbc", PAVE2 = "#b9ad95", LAWN = "#5f9a49", HEDGE = "#356f36", RED = "#a5162b", PURP = "#4b1d78", POST = "#3c4248",
  WARM = "#ffe2a0";
const solid = (a: number, b: number, ha: number, hb: number) => CASINO_SOLIDS.push([-b, a, hb, ha]);   // design (a,b,half a,half b) -> local [cx,cz,hx,hz]

export function casinoCompound(f: GF) {
  CASINO_SIGNS.length = 0; CASINO_LAMPS.length = 0; CASINO_SOLIDS.length = 0;
  const raw = f.box.bind(f), rawC = f.cyl.bind(f), rawS = f.slab.bind(f);
  // design-space wrappers: box(a, b, size along a, height, size along b, colour, y0, glow/top)
  const B = (a: number, b: number, wa: number, h: number, wb: number, col: string, y0 = 0, top?: string) => raw(-b, a, wb, h, wa, col, y0, top);
  const C = (a: number, b: number, r0: number, r1: number, h: number, col: string, y0 = 0, seg = 12, cap = true) => rawC(-b, a, r0, r1, h, col, y0, seg, cap);
  const S = (a: number, b: number, wa: number, wb: number, col: string, y = .02) => rawS(-b, a, wb, wa, col, y);
  const sign = (a: number, b: number, y: number, w: number, h: number, text: string, bg: string, fg: string, sub?: string) =>
    CASINO_SIGNS.push({ text, ...(sub ? { sub } : {}), x: -b, y, z: a, w, h, ry: -Math.PI / 2, bg, fg });
  const lamp = (a: number, b: number) => { CASINO_LAMPS.push([-b, a]); C(a, b, .07, .1, 5.0, POST, 0, 6, false); B(a, b, .6, .22, .6, "#f6ecc8", 5.0); };
  const palm = (a: number, b: number, s = 1) => { f.palm(-b, a, s); for (const y of [.5, 1.1, 1.7, 2.3, 2.9]) C(a, b, .36, .36, .07, GOLD2, y * s, 8, true); solid(a, b, .35, .35); };
  const car = (a: number, b: number, alongB: boolean, col: string) => { f.car(-b, a, alongB ? Math.PI / 2 : 0, col, "#d1a845"); solid(a, b, alongB ? 1.1 : 2.4, alongB ? 2.4 : 1.1); };
  const planter = (a: number, b: number) => { C(a, b, .55, .45, .8, "#f4f1ea", 0, 10); C(a, b, .45, .5, .5, "#2f7d3a", .8, 8); solid(a, b, .55, .55); };
  const goldLine = (a: number, b: number, wa: number, wb: number, y: number) => B(a, b, wa, .12, wb, GOLD2, y, GOLD2);

  // ================================================================ GROUND
  S(0, 0, 98, 96, PAVE2, .02);                                           // the whole property is paved stone first
  S(0, 0, 98, 96, LAWN, .03);
  for (const sa of [-1, 1]) { S(sa * 33, -1, 30, 84, "#6aa84e", .035); }   // lawns beside the main drive (overpainted by lots below)
  S(0, 30, 24, 38, ASPH, .06);                                           // main drive: gate -> forecourt
  S(0, 3, 74, 9, ASPH, .06);                                             // drop-off road across the front of the casino
  S(0, 17, 40, 34, ASPH, .06);                                           // forecourt around the fountain
  S(0, 0, 64, 4, PAVE, .1);                                              // front terrace paving (stone) in front of the building
  S(0, -7, 96, 10, PAVE, .1); S(0, -3, 38, 7, "#e9e1d0", .11);                                       // entrance plaza
  for (const sa of [-1, 1]) { S(sa * 33, 16, 28, 26, "#4a4d52", .06); S(sa * 33, 31, 28, 2, PAVE, .07); }   // parking lots
  // road markings: centre line, lane arrows, zebra crossings
  for (let b = 49; b > 30; b -= 3) B(0, b, .14, .02, 1.6, "#e8c84a", .075);
  for (let i = -5; i <= 5; i++) { B(i * 1.2, 46.8, .6, .02, 3.0, LINE, .08); }
  for (let i = -3; i <= 3; i++) { B(i * 1.2 + 24, 8, .6, .02, 3.2, LINE, .08); B(i * 1.2 - 24, 8, .6, .02, 3.2, LINE, .08); }
  for (const a of [-4.5, 4.5]) for (const b of [41, 35]) { B(a, b, .22, .02, 2.2, LINE, .08); B(a - .45, b + (a < 0 ? -1.2 : 1.2) * .0, 1.0, .02, .22, LINE, .08); }
  S(-4.5, 44, 4.4, .3, LINE, .08); S(4.5, 44, 4.4, .3, LINE, .08);
  // parking bays: 2 lots x 2 rows; blue accessible bays and a valet stand
  for (const sa of [-1, 1]) {
    for (let i = 0; i <= 8; i++) { B(sa * 33 - 14 + i * 3.5, 11, .12, .02, 5.4, LINE, .08); B(sa * 33 - 14 + i * 3.5, 21, .12, .02, 5.4, LINE, .08); }
    const cs = ["#f1f1ee", "#16181b", "#8e1c26", "#c9ccd0", "#1f3b63", "#16181b", "#d4c9a8"];
    for (let i = 0; i < 7; i++) if ((i + (sa > 0 ? 2 : 0)) % 3 !== 1) { car(sa * 33 - 12.2 + i * 3.5, 11, true, cs[i]!); }
    for (let i = 0; i < 7; i++) if ((i + (sa > 0 ? 0 : 1)) % 4 !== 2) { car(sa * 33 - 12.2 + i * 3.5, 21, true, cs[(i + 3) % 7]!); }
  }
  for (const a of [-45.4, -41.9]) B(a, 16, 3.2, .03, 4.8, "#2f6fd0", .075);                                   // accessible bays (north lot, near the entrance)
  sign(-43.6, 25, 2.6, 4.6, .9, "ACCESSIBLE PARKING", "#1d4fa8", "#ffffff");
  C(40, 0, .12, .12, 2.3, POST, 0, 6, false); B(40, 0, .5, .12, 4.4, "#22252b", 2.3); B(40, -.1, .2, .9, 4, "#7a1d9a", 2.4, PURP);   // valet stand
  sign(33, 3, 3.0, 5.4, .9, "VALET PARKING", PURP, GOLD2);
  sign(-33, 3, 3.0, 5.4, .9, "GUEST PARKING", PURP, GOLD2);

  // approach: the street (road 172, x ~ 216) runs to the gate across the city shore strip
  S(0, 57, 18, 18, ASPH, .06); for (let b = 62; b > 49.5; b -= 3) B(0, b, .14, .02, 1.6, "#e8c84a", .075);
  for (let i = -3; i <= 3; i++) B(i * 1.2, 64.6, .6, .02, 3.0, LINE, .08);

  // ================================================================ PERIMETER WALL + GATE
  const wall = (a0: number, b0: number, a1: number, b1: number) => {
    const L = Math.hypot(a1 - a0, b1 - b0), along = Math.abs(a1 - a0) > Math.abs(b1 - b0);
    B((a0 + a1) / 2, (b0 + b1) / 2, along ? L : .5, 2.6, along ? .5 : L, DARK, 0); B((a0 + a1) / 2, (b0 + b1) / 2, along ? L : .64, .22, along ? .64 : L, STONE, 2.6);
    B((a0 + a1) / 2, (b0 + b1) / 2, along ? L : .54, .08, along ? .54 : L, GOLD2, 2.45, GOLD2);
    const n = Math.max(1, Math.round(L / 5));
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, b = b0 + (b1 - b0) * i / n; B(a, b, .9, 3.3, .9, STONE, 0); B(a, b, 1.0, .18, 1.0, GOLD, 3.3); B(a, b, .4, .5, .4, WARM, 3.48, WARM); }
    solid((a0 + a1) / 2, (b0 + b1) / 2, along ? L / 2 : .35, along ? .35 : L / 2);
  };
  wall(-48, -48.6, 48, -48.6); wall(-48, -48.6, -48, 48.6); wall(48, -48.6, 48, 48.6);          // back, north, south
  wall(-48, 48.6, -9, 48.6); wall(9, 48.6, 48, 48.6);                                             // front (west) with the 18 m gate gap
  for (const a of [-9, 9]) { B(a, 48.6, 1.5, 5.2, 1.5, STONE, 0); B(a, 48.6, 1.7, .3, 1.7, GOLD, 5.2); B(a, 48.6, .7, .6, .7, WARM, 5.5, WARM); solid(a, 48.6, .8, .8); }
  // guard island between the two lanes: guardhouse, barrier arms, bollards, CCTV
  B(0, 45, 3.4, 3.2, 5.4, STONE, 0); B(0, 45, 4.2, .4, 6.2, DARK, 3.2); B(0, 45, 3.5, .08, 5.5, GOLD2, 3.58, GOLD2);
  B(0, 47.8, 3.0, 1.4, .12, GLASS2, 1.1); B(-1.74, 45, .12, 1.4, 4.4, GLASS2, 1.1); B(1.74, 45, .12, 1.4, 4.4, GLASS2, 1.1); B(0, 42.3, 1.2, 2.1, .12, DARK2, 0);
  solid(0, 45, 1.8, 2.8);
  for (const a of [-5.2, 5.2]) { B(a, 41, .5, 1.1, .5, DARK2, 0); B(a, 41, .14, 3.2, .14, RED, 1.1); for (let i = 0; i < 3; i++) B(a, 41, .16, .4, .16, "#f4f4f0", 1.5 + i * .9); solid(a, 41, .3, .3); }
  for (const a of [-7.5, -2.2, 2.2, 7.5]) { C(a, 47.5, .12, .12, .9, GOLD, 0, 6, true); solid(a, 47.5, .2, .2); }
  C(.6, 43, .05, .06, 4.2, POST, 0, 6, false); B(.6, 43, .24, .24, .55, "#1c1f22", 4.2); B(.6, 43.3, .1, .1, .1, "#dd3333", 4.24, "#dd3333");
  sign(0, 48.9, 6.6, 8.4, 1.8, "OASIS GRAND CASINO", DARK, GOLD2, "WELCOME  ·  PLAY  ·  WIN  ·  ENJOY");
  B(0, 48.8, 9, 2.0, .5, DARK, 5.7); B(0, 48.7, 9.4, .14, .6, GOLD, 7.7);
  sign(0, 41.6, 3.4, 4.4, 1.0, "CASINO ENTRY", "#14131a", WARM, "→   →   →");
  B(0, 41.7, 4.8, 1.8, .3, DARK, 2.6);
  lamp(-12, 46); lamp(12, 46); lamp(-12, 33); lamp(12, 33); lamp(-20, 6); lamp(20, 6); lamp(-44, 6); lamp(44, 6); lamp(-44, 27); lamp(44, 27); lamp(-30, 2); lamp(30, 2);

  // ================================================================ FOUNTAIN FORECOURT
  const [fx, fa] = [-CASINO_FOUNTAIN[0], CASINO_FOUNTAIN[1]];   // b = 16, a = 0
  C(fa, fx, 6.9, 6.9, .14, PAVE, .08, 36, true);                 // paved island under the (compact) fountain garden
  C(fa, fx, 6.2, 6.2, .5, HEDGE, .08, 36, true);                 // trimmed hedge ring
  for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 2; B(fa + Math.sin(t) * 6.2, fx + Math.cos(t) * 6.2, .45, .2, .45, i % 2 ? "#f0d34a" : "#e0537f", .58); }
  C(fa, fx, 5.0, 5.0, .6, STONE, .08, 36, true);                 // stone curb of the basin
  C(fa, fx, 4.6, 4.6, .5, "#2b7fa6", .2, 36, true);              // water surface (static layer; animated shimmer lives in CasinoExtras)
  C(fa, fx, 5.1, 5.1, .05, GOLD2, .68, 36, true);
  C(fa, fx, .9, 1.3, .9, STONE2, .2, 12, true); C(fa, fx, .3, .5, 1.7, STONE, .3, 8, true);
  solid(fa, fx, 5.2, 5.2);
  for (let i = 0; i < 10; i++) { const t = i / 10 * Math.PI * 2; B(fa + Math.sin(t) * 7.6, fx + Math.cos(t) * 7.6, .45, .16, .45, WARM, .3, WARM); }
  // flowerbeds + hedges flanking the drive and the terrace
  for (const sa of [-1, 1]) { B(sa * 12.5, 31, 1.2, .6, 20, HEDGE, .06); for (let i = 0; i < 8; i++) B(sa * 12.5, 23 + i * 2.3, .7, .26, .7, i % 2 ? "#f0d34a" : "#e0537f", .62); solid(sa * 12.5, 31, .7, 10); }
  for (const sa of [-1, 1]) { B(sa * 20, -1.2, 11, .75, 1.4, HEDGE, .1); solid(sa * 20, -1.2, 5.5, .7); for (let i = 0; i < 5; i++) B(sa * 20 - 4 + i * 2, -1.2, .6, .24, .6, i % 2 ? "#e0537f" : "#f0d34a", .85); }

  // ================================================================ THE CASINO
  const BK = -44, FR = -12;                                       // wings: back b -44, front b -12
  for (const sa of [-1, 1]) {
    const ca = sa * 32;                                          // wing centre (a 18..48 -> centre 33)
    B(sa * 33, (BK + FR) / 2, 30, 15, FR - BK, STONE, 0, "#d9cfba");
    B(sa * 33, (BK + FR) / 2, 30.6, .9, FR - BK + .6, DARK, 15);                               // dark parapet band
    B(sa * 33, (BK + FR) / 2, 30.8, .1, FR - BK + .8, GOLD2, 15.9, GOLD2);                    // gold LED roofline
    B(sa * 33, FR + .4, 30.4, .6, 1.4, GOLD, 4.0); B(sa * 33, FR + .4, 30.4, .5, 1.3, DARK, 8.2); B(sa * 33, FR + .4, 30.4, .1, 1.4, GOLD2, 8.6, GOLD2);   // floor bands
    // windows: 4 storeys x 7 bays on the front, 7 on the end faces
    for (let k = 0; k < 7; k++) for (let lv = 0; lv < 4; lv++) {
      const a = sa * 33 - 12 + k * 4, y = 1.0 + lv * 3.6, lit = ((k * 3 + lv * 5 + (sa > 0 ? 1 : 0)) % 4) !== 0;
      B(a, FR + .05, 2.4, 2.3, .16, lit ? GLASS2 : GLASS, y, lit ? "#8a7040" : undefined);
    }
    for (let k = 0; k < 7; k++) for (let lv = 0; lv < 4; lv++) B(sa * 48.05, -41 + k * 4.2, .16, 2.3, 2.4, ((k + lv) % 3) ? GLASS2 : GLASS, 1.0 + lv * 3.6);
    for (const a of [sa * 18.4, sa * 47.6]) B(a, FR + .2, 1.2, 15, 1.2, DARK2, 0);            // dark end pilasters
    // recessed balconies (dark boxes with gold rails)
    for (const lv of [1, 2]) { B(sa * 40, FR + .75, 6, .12, 1.6, STONE2, 0.9 + lv * 3.6); B(sa * 40, FR + 1.5, 6, .9, .06, GOLD, 1.0 + lv * 3.6); }
    solid(sa * 33, (BK + FR) / 2, 15, (FR - BK) / 2);
  }
  // vertical banners on the wing facades
  for (const sa of [-1, 1]) sign(sa * 26, FR + .3, 6.9, 5.2, 11, "OASIS CASINO", "#1a1030", GOLD2, "♠  ♥  ♦  ♣");
  // central rotunda: a drum of dark stone with a big curved glass front, gold bands and columns
  const RC = -24, RR = 16;
  C(0, RC, RR, RR, 19, DARK, 0, 32, true);
  C(0, RC, RR + .6, RR + .6, .8, GOLD, 17.4, 32, true); C(0, RC, RR + .4, RR + .4, .12, GOLD2, 18.2, 32, true);
  C(0, RC, RR + .8, RR + .8, 1.0, STONE, 12.4, 32, true); C(0, RC, RR + .8, RR + .8, .1, GOLD2, 13.4, 32, true);
  C(0, RC, RR - 1, RR - 1, .6, STONE2, 19, 32, true);                                              // roof cap
  // curved glass atrium: panes arranged on the front 160 degrees of the drum, with gold mullions
  for (let i = -9; i <= 9; i++) {
    const t = i / 9 * 1.35, ra = Math.sin(t) * (RR + .12), rb = RC + Math.cos(t) * (RR + .12);
    B(ra, rb, 2.2, 10.4, .3, GLASS2, 1.6, "#6a5a38"); if (i % 2 === 0) B(ra, rb + .1, .4, 12.6, .5, GOLD, .6);
  }
  for (const y of [1.0, 12.0]) for (let i = -8; i <= 8; i++) { const t = (i + .5) / 9 * 1.35, ra = Math.sin(t) * (RR + .2), rb = RC + Math.cos(t) * (RR + .2); B(ra, rb, 2.4, .16, .4, GOLD2, y, GOLD2); }
  // gold-trimmed columns in front of the glass, carrying the projecting curved canopy
  for (const t of [-.8, -.5, -.2, .2, .5, .8]) { const ra = Math.sin(t) * (RR + 3.4), rb = RC + Math.cos(t) * (RR + 3.4); C(ra, rb, .55, .55, 11.6, STONE, 0, 10, true); C(ra, rb, .62, .62, .3, GOLD, 11.6, 10, true); C(ra, rb, .62, .62, .3, GOLD, 0, 10, true); solid(ra, rb, .55, .55); }
  C(0, RC, RR + 5.8, RR + 5.8, .5, STONE, 11.9, 32, true); C(0, RC, RR + 5.9, RR + 5.9, .14, GOLD2, 12.4, 32, true);
  // drop-off canopy over the entrance (wide curved slab) + gold edge, red carpet and steps
  C(0, -3.6, 9.6, 9.6, .5, DARK2, 5.6, 28, true); C(0, -3.6, 9.8, 9.8, .14, GOLD2, 6.1, 28, true);
  for (const a of [-7.2, -3.6, 3.6, 7.2]) { C(a, 1.6, .38, .38, 5.6, STONE, 0, 8, true); C(a, 1.6, .46, .46, .2, GOLD, 5.4, 8, true); solid(a, 1.6, .4, .4); }
  B(0, -5.2, 3.4, 5.6, 1.0, "#10151a", .15);                                                          // automatic glass doors (dark, set into the atrium)
  B(0, -4.4, 5.0, 4.0, .2, GLASS2, .15, "#8a7040");
  B(0, 0, 3.0, .03, 12, RED, .12); B(0, -3.8, 3.4, .14, 2.2, STONE2, .06); B(0, -2.4, 3.8, .1, 1.2, "#efe6d2", .06);   // red carpet + steps
  for (const a of [-3.4, 3.4]) planter(a, 1.4);
  for (const a of [-12, -9, 9, 12]) planter(a, -.6);
  B(15.5, -.6, 4, .12, 2.2, "#efe6d2", .06);                                                           // accessible ramp (north)
  B(14, -.2, 7.6, .4, 1.4, STONE2, 0); B(-14, -.2, 7.6, .4, 1.4, STONE2, 0);
  // illuminated sign band, crown emblem and billboard-style LED screen
  B(0, -7.75, 15.2, 3.8, .5, DARK, 12.8); B(0, -8.05, 15.4, .14, .3, GOLD2, 12.7, GOLD2); B(0, -8.05, 15.4, .14, .3, GOLD2, 16.5, GOLD2);
  sign(0, -8.05, 14.7, 13.6, 2.7, "OASIS GRAND CASINO", "#0c0b10", GOLD2, "Play • Win • Enjoy");
  // gold crown above the sign (base band + five points with orbs)
  B(0, -7.8, 4.4, .5, .6, GOLD, 16.7, GOLD2); for (let i = -2; i <= 2; i++) { B(i * .9, -7.8, .55, 1.4 - Math.abs(i) * .22, .5, GOLD, 17.2, GOLD2); B(i * .9, -7.8, .32, .32, .32, GOLD2, 18.6 - Math.abs(i) * .22, GOLD2); }
  // interior seen through the glass: chandeliers and a warm lobby glow
  for (const [a, y, r] of [[0, 8.2, 1.7], [-4.6, 9.2, 1.1], [4.6, 9.2, 1.1]] as [number, number, number][]) { C(a, -20, .04, .04, 3, POST, y + .1, 4, false); C(a, -20, r, r * .5, .9, GOLD2, y - .9, 10, true); B(a, -20, r * 1.2, .08, r * 1.2, WARM, y - 1.0, WARM); }
  B(0, -12.4, 20, .12, .5, "#9d6bff", 11.6, "#9d6bff");                                                // purple accent strip inside the atrium head
  // roof plant + the second-floor balcony ring
  for (const sa of [-1, 1]) { B(sa * 38, -30, 3.4, 1.1, 2.4, "#aeb4ba", 16.2); B(sa * 28, -22, 2.6, 1.0, 2.0, "#aeb4ba", 16.2); }
  solid(0, RC, RR - .2, RR - .5);   // drum body (its front sits at b -8: keep the door front clear)
  
  // ================================================================ BILLBOARD (roadside LED, outside the gate, facing approaching traffic)
  C(-26, 46, .5, .6, 9.4, "#55595f", 0, 10, true); C(-26, 46, .7, .7, .3, "#3a3d42", 0, 10, true); solid(-26, 46, .7, .7);
  B(-26, 46.2, 15.4, 6.6, .5, "#16151d", 9.0); B(-26, 46.4, 14.4, 5.6, .25, "#2a0e4a", 9.5, "#5a1fa0");
  sign(-26, 46.7, 12.4, 13.6, 5.4, "OASIS CASINO", PURP, GOLD2, "PLAY  •  WIN  •  ENJOY");
  B(-26, 46.3, 15.8, .35, .9, "#3a3d42", 8.6); B(-26, 46.3, 14, .1, 1.4, "#9d9da6", 8.35);
  C(-26, 48.2, .07, .07, 1.4, "#cfd2d4", 9.0, 6, false);                                                // catwalk rail post

  // ================================================================ PLANTING
  for (const sa of [-1, 1]) { palm(sa * 16, 31, 1.15); palm(sa * 16, 40, 1.1); palm(sa * 8.8, 25, 1.05); palm(sa * 24, -3, 1.1); palm(sa * 38, -3, 1.2); palm(sa * 46, 30, 1.0); palm(sa * 46, 4, 1.05); }
  for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2 + .3; palm(Math.sin(t) * 14.6, 16 + Math.cos(t) * 14.6, .95 + (i % 3) * .08); }
  for (const a of [-40, -22, 22, 40]) palm(a, -46, 1.2 + (a % 3) * .05);
  for (const sa of [-1, 1]) for (let i = 0; i < 4; i++) { B(sa * 33 - 9 + i * 6, 30.4, 4.6, .6, 1.0, HEDGE, .06); }
  // benches and small seating along the terrace
  for (const a of [-27, -17, 17, 27]) { B(a, 1.2, 2.4, .45, .6, "#7d5b3c", .06); B(a, 1.5, 2.4, .5, .12, "#7d5b3c", .5); }

  // ================================================================ BACK GARDEN + SERVICE
  S(0, -46.5, 90, 4, "#4f8a3f", .04);
  B(30, -46, 8, 2.4, 3.4, "#c9ccd0", 0); B(30, -46, 8.4, .3, 3.8, DARK, 2.4); solid(30, -46, 4, 1.8);     // service block (staff entrance side)
}
