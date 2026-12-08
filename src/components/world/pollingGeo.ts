// OASIS CITY POLLING UNIT (fictional "Oasis City Electoral Commission"): one fenced compound on the Civic Green strip between the northern road and the arterial.
// Local frame (landmark "michael-polling-unit", side S, yaw 0): origin = plot centre, world = (cx + lx, cz + lz), +lz is SOUTH (the public gate).
// Layout: south gate + guard house + queue lane -> forecourt -> cream hall with green roof and veranda (z -10..-2) ; ballot canopy east, privacy booth west.
import type { GF } from "./governmentGeo";
import type { UniSign } from "./universityGeo";

export const POLLING = { W: 70, D: 24 };
export const POLLING_SIGNS: UniSign[] = [];
export const POLLING_LAMPS: [number, number][] = [];
/** Plot-local solids [cx, cz, halfX, halfZ]. */
export const POLLING_SOLIDS: [number, number, number, number][] = [];
/** Local door-front point: where the visitor stands to enter the hall. */
export const POLLING_DOOR: [number, number] = [0, 3.4];

const CREAM = "#efe6cc", CREAM2 = "#d9cfae", GREEN = "#1f6b3f", GREEN2 = "#2e8a52", DKGREEN = "#154a2c", WHITE = "#f4f1e6", GOLD = "#d4a93c",
  GLASS = "#4f8f7c", PAVE = "#d4cfc2", PAVE2 = "#bdb7a5", LAWN = "#6aa34d", HEDGE = "#3f7a3a", POST = "#3c4248", RED = "#b3262e", NAVY = "#1c3f94", CONC = "#9a9ea2";
const solid = (x: number, z: number, hx: number, hz: number) => POLLING_SOLIDS.push([x, z, hx, hz]);

export function pollingCompound(f: GF) {
  POLLING_SIGNS.length = 0; POLLING_LAMPS.length = 0; POLLING_SOLIDS.length = 0;
  const B = (x: number, z: number, w: number, h: number, d: number, col: string, y0 = 0, top?: string) => f.box(x, z, w, h, d, col, y0, top);
  const C = (x: number, z: number, r0: number, r1: number, h: number, col: string, y0 = 0, seg = 8, cap = true) => f.cyl(x, z, r0, r1, h, col, y0, seg, cap);
  const S = (x: number, z: number, w: number, d: number, col: string, y = .02) => f.slab(x, z, w, d, col, y);
  const sign = (x: number, y: number, z: number, w: number, h: number, text: string, bg: string, fg: string, ry = 0, sub?: string) =>
    POLLING_SIGNS.push({ text, ...(sub ? { sub } : {}), x, y, z, w, h, ry, bg, fg });
  const lamp = (x: number, z: number) => { POLLING_LAMPS.push([x, z]); C(x, z, .07, .1, 4.6, POST, 0, 6, false); B(x, z, .5, .22, .5, "#f6ecc8", 4.6); };

  // ---- ground
  S(0, 0, 70, 24, LAWN, .02);
  S(0, 6, 66, 11, PAVE, .05);                      // forecourt
  S(0, 10.5, 9, 3, PAVE2, .06);                    // gate apron
  S(0, 1.6, 12, 4, "#e2dccb", .07);                // veranda apron
  for (let i = 0; i < 6; i++) B(-4 + i * 1.6, 8.5, .9, .02, .28, "#f4f4f0", .08);   // zebra at the gate path
  // ---- perimeter fence (green bars on cream plinth) with the 8 m public gate on the south side
  const fence = (x0: number, z0: number, x1: number, z1: number) => {
    const L = Math.hypot(x1 - x0, z1 - z0), alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0), n = Math.max(1, Math.round(L / 3));
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    B(mx, mz, alongX ? L : .4, .6, alongX ? .4 : L, CREAM, 0);
    B(mx, mz, alongX ? L : .1, .1, alongX ? .1 : L, GREEN, 1.7); B(mx, mz, alongX ? L : .1, .1, alongX ? .1 : L, GREEN, .8);
    const bars = Math.round(L / .8);
    for (let i = 0; i <= bars; i++) { const t = i / bars; B(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, .06, 1.1, .06, GREEN2, .62); }
    for (let i = 0; i <= n; i++) { const t = i / n; B(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, .5, 1.95, .5, CREAM, 0); B(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, .58, .22, .58, GREEN, 1.95); }
    solid(mx, mz, alongX ? L / 2 : .3, alongX ? .3 : L / 2);
  };
  fence(-34.7, -11.7, 34.7, -11.7); fence(-34.7, -11.7, -34.7, 11.7); fence(34.7, -11.7, 34.7, 11.7);
  fence(-34.7, 11.7, -4.4, 11.7); fence(4.4, 11.7, 34.7, 11.7);
  for (const x of [-4.4, 4.4]) { B(x, 11.7, 1.1, 3.0, 1.1, CREAM, 0); B(x, 11.7, 1.25, .3, 1.25, GREEN, 3.0); }
  B(0, 11.7, 9.4, .4, .3, GREEN, 3.1);              // gate lintel
  sign(0, 3.1, 11.95, 8.6, .38, "POLLING UNIT 009  ·  WARD I", GREEN, "#ffffff");

  // ---- the hall: cream with a green lower band, green overhanging roof, veranda and columns
  const HZ = -6, HW = 32, HD = 8;
  B(0, HZ, HW, 4.4, HD, CREAM, 0, CREAM);
  B(0, HZ + HD / 2 + .04, HW + .1, 1.1, .1, GREEN, 0);                               // green lower band (front)
  for (const s of [-1, 1]) B(s * (HW / 2 + .04), HZ, .1, 1.1, HD + .1, GREEN, 0);
  B(0, HZ, HW + 1.6, .3, HD + 1.8, GREEN, 4.4);                                      // roof slab with overhang
  f.gable(0, HZ, HW + 1.4, HD + 1.6, 1.7, GREEN, 4.7, .2);                           // pitched green roof
  B(0, HZ - 2, HW * .5, .5, 1.0, DKGREEN, 6.2);                                       // ridge cap
  for (const x of [-11, -6, 6, 11]) B(x, HZ + HD / 2 + .08, 3, 1.6, .1, GLASS, 1.6);   // windows
  B(0, HZ + HD / 2 + .1, 3.4, 2.7, .14, "#244f3d", 0);                                // doors
  B(0, HZ + HD / 2 + .12, .08, 2.7, .12, GOLD, 0);
  // veranda
  B(0, -.4, HW - 2, .3, 3.8, GREEN, 3.2);                                            // veranda roof
  for (let x = -14.5; x <= 14.6; x += 4.8) { C(x, 1.3, .22, .22, 3.2, WHITE, 0, 8, true); solid(x, 1.3, .25, .25); }
  B(0, HZ + HD / 2 + .6, 30, .3, 1.4, CREAM2, 0);                                    // plinth step
  solid(0, HZ, HW / 2, HD / 2);
  // big commission sign on the facade, gold stripe, flag pole
  B(0, -1.88, 17, 1.9, .18, GREEN, 3.5); B(0, -1.84, 17.4, .12, .22, GOLD, 3.45);
  sign(0, 4.45, -1.74, 16.2, 1.6, "OASIS CITY ELECTORAL COMMISSION", GREEN, "#ffffff", 0, "POLLING UNIT  ·  Your Vote, Your Voice");
  f.flag(-17.5, 3.6, 10); solid(-17.5, 3.6, .3, .3);
  for (let i = 0; i < 9; i++) B(-17.5 + (i + 1) * 3.9 - 1.95, 1.1, .35, .25, .06, i % 2 ? "#f4f4f0" : GREEN2, 4.3 + Math.sin(i * 1.7) * -.12);   // bunting along the veranda

  // ---- ballot canopy (east): green tent, table, three ballot boxes
  for (const [x, z] of [[19.4, -1.6], [29.4, -1.6], [19.4, 6.4], [29.4, 6.4]] as const) C(x, z, .1, .1, 3.0, POST, 0, 6, false);
  B(24.4, 2.4, 11.4, .3, 9.4, GREEN2, 3.0); B(24.4, 2.4, 12.2, .16, 10.2, GREEN, 2.9);
  B(24.4, 2.4, 8, .9, 1.7, CREAM2, 0, "#e9e2cc");
  for (const [i, col] of [[0, NAVY], [1, GREEN], [2, RED]] as [number, string][]) { B(21.9 + i * 2.5, 2.4, 1.3, 1.0, 1.0, col, .9); B(21.9 + i * 2.5, 2.4, .6, .06, .12, "#111", 1.92); B(21.9 + i * 2.5, 2.9, 1.4, .1, .05, "#fff", 1.5); }
  solid(24.4, 2.4, 4.2, 1.1);
  sign(24.4, 3.6, 7.2, 8, .8, "BALLOT BOXES", GREEN, "#ffffff", 0);
  // ---- privacy booth (west): three-sided white cubicle with a green curtain
  B(-24, -3, 2.4, 2.4, .1, WHITE, 0); B(-25.15, -2.1, .1, 2.4, 1.8, WHITE, 0); B(-22.85, -2.1, .1, 2.4, 1.8, WHITE, 0); B(-24, -2.1, 2.5, .1, 1.9, GREEN, 2.4);
  B(-24, -2.6, 1.6, .9, .7, CREAM2, 0, "#e9e2cc"); B(-24, -1.6, 2.2, 1.8, .08, GREEN2, .2);
  solid(-24, -2.2, 1.35, 1.0);
  sign(-24, 3.0, -1.0, 3.2, .6, "PRIVACY BOOTH", GREEN, "#ffffff", 0);
  // ---- info boards and notices
  for (const x of [-30, 30]) { C(x - .8, 8.4, .06, .06, 2.3, POST, 0, 6, false); C(x + .8, 8.4, .06, .06, 2.3, POST, 0, 6, false); B(x, 8.4, 2.2, 1.4, .1, WHITE, .9); }
  sign(-30, 1.6, 8.34, 2.1, 1.3, "HOW TO VOTE", GREEN, "#fff", 0, "Register · Verify · Vote");
  sign(30, 1.6, 8.34, 2.1, 1.3, "ELECTION INFO", NAVY, "#fff", 0, "Schedule & results");
  // ---- queue lane (barriers), visual only so nobody gets stuck
  for (const x of [-8.4, -4.8]) for (let z = 3; z <= 9.6; z += 1.8) { C(x, z, .05, .05, 1.0, GOLD, 0, 6, true); }
  for (const x of [-8.4, -4.8]) B(x, 6.3, .05, .05, 6.8, RED, .9);
  // ---- guard house and parked patrol car
  B(30, 9.6, 3.2, 2.8, 2.8, CREAM, 0, GREEN); B(30, 9.6, 3.8, .3, 3.4, GREEN, 2.8); B(30, 8.0, 2.2, 1.1, .1, GLASS, 1.1); solid(30, 9.6, 1.6, 1.4);
  f.car(-27, 8.6, Math.PI / 2, "#f2f2ee", NAVY); solid(-27, 8.6, 2.4, 1.1);
  // ---- greenery and lamps
  for (const x of [-32, -16, 16, 32]) { f.palm(x, -9.6, .9); solid(x, -9.6, .35, .35); }
  for (const x of [-12, 12]) { B(x, 3.6, 5, .5, 1, HEDGE, 0); }
  for (const [x, z] of [[-14, 6], [14, 6], [-33, -8], [33, -8], [-33, 8], [33, 4]] as const) lamp(x, z);
  for (let x = -31; x <= 31; x += 6.2) { if (Math.abs(x) < 20) continue; B(x, -10.6, .8, .45, .8, "#d6543f", .02); }
  void CONC;
}
