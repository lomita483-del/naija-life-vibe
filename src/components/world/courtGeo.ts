// OASIS CITY - High Court of Justice: walled court compound on its own reclaimed land (east of the Stadium).
// Local frame (landmark "michael-high-court", side W): origin = compound centre. world = (cx - lz, cz + lx).
// Local +z runs toward the main gate (world -x, the stadium road); local +x points south (world +z). Compound x -42..42, z -46..46.
// Layout (front -> back): gate + vehicle checkpoint (z 46..34), drop-off apron + flag island (z 30..14), entrance steps + portico (z 12..-4),
// three-storey court building with side wings (z -4..-26), rear garden + detention bay (z -28..-46). Parking: visitors E, lawyers W, judges (covered) W,
// staff + court officials at the rear.
import type { GF } from "./governmentGeo";
import type { UniSign } from "./universityGeo";

export const COURT = { XL: -42, XR: 42, ZB: -46, ZF: 46 };
const MARBLE = "#f1ebda", CREAM = "#e6dcc3", STONE = "#d9d3c1", STONE2 = "#bdb6a3", GLASSD = "#1b2a38", GLASSB = "#2b4a62", GOLD = "#c9a64b", ASPH = "#44474c", LINE = "#eeece0", KERB = "#cfc9b6", HEDGE = "#3f7a3a", POST = "#3c4248", IRON = "#23272b", DARK = "#2a2f36", WOOD = "#6a4a30", LAWN = "#79ab5a";

export const COURT_SIGNS: UniSign[] = [];
export const COURT_LAMPS: [number, number][] = [];
/** Facade up-lights [x, z, rotY] (glow at night). */
export const COURT_UPLIGHTS: [number, number][] = [];
export const COURT_DOORS: Record<string, [number, number]> = {};
/** Plot-local solids [cx, cz, halfX, halfZ]. */
export const COURT_SOLIDS: [number, number, number, number][] = [];

const OX = 0, OZ = 0;
const solid = (x: number, z: number, hx: number, hz: number) => COURT_SOLIDS.push([x + OX, z + OZ, hx, hz]);
const sign = (s: UniSign) => { COURT_SIGNS.push({ ...s }); };

export function courtCompound(f: GF) {
  COURT_SIGNS.length = 0; COURT_LAMPS.length = 0; COURT_UPLIGHTS.length = 0; COURT_SOLIDS.length = 0;
  for (const k of Object.keys(COURT_DOORS)) delete COURT_DOORS[k];
  const B = f.box.bind(f), C = f.cyl.bind(f), S = f.slab.bind(f);
  const { XL, XR, ZB, ZF } = COURT;
  const lamp = (x: number, z: number) => { COURT_LAMPS.push([x, z]); C(x, z, .07, .1, 5.4, POST, 0, 6, false); B(x, z, .5, .22, .5, "#f6ecc8", 5.4); };
  const post = (x: number, z: number, text: string, sub: string | undefined, w: number, ry: number, bg = "#1d3b2f", fg = "#f2e7b8") => {
    C(x, z, .06, .06, 2.4, POST, 0, 6, false); sign({ text, ...(sub !== undefined ? { sub } : {}), x, y: 2.5, z: z + (ry === 0 ? .08 : 0), w, h: sub ? 1.1 : .8, ry, bg, fg });
  };
  const bays = (x0: number, z0: number, cols: number, rows: number, dx: number, dz: number) => { for (let i = 0; i <= cols; i++) for (let j = 0; j < rows; j++) B(x0 + i * dx, z0 + j * dz + dz / 2, .12, .02, dz - .4, LINE, .07); };
  const cam = (x: number, z: number, h = 4.6) => { C(x, z, .05, .06, h, POST, 0, 6, false); B(x, z, .3, .22, .5, "#1c1f22", h); B(x, z + .28, .12, .1, .1, "#dd3333", h + .04, "#dd3333"); };

  // ================================================================ GROUND
  S(0, 0, XR - XL + 6, ZF - ZB + 6, "#9aa08c", .02);
  for (let z = ZB + 2; z < ZF - 2; z += 12) S(0, z + 3, XR - XL - 1.5, 6, LAWN, .03);
  S(0, 0, XR - XL - 1.5, ZF - ZB - 1.5, "#7aae5c", .032);
  // roads: entry drive, drop-off apron, side service lanes
  S(0, 38, 17, 18, ASPH, .06); S(0, 22, 46, 18, ASPH, .06); S(-40, -8, 3.6, 62, ASPH, .06); S(40, -8, 3.6, 62, ASPH, .06);
  for (let z = 30; z <= 45; z += 3) B(-2.4, z, .14, .02, 1.4, LINE, .07);
  B(0, 38, .12, .02, 18, "#e8c84a", .075);
  B(-8.6, 38, .22, .1, 18, KERB, .02); B(8.6, 38, .22, .1, 18, KERB, .02);
  // parking lots
  S(31, 27, 20, 30, ASPH, .06); bays(21.5, 13, 6, 1, 3, 28); for (const z of [16, 22, 28, 34]) B(31, z, 18.8, .02, .1, LINE, .07);
  S(-31, 31, 20, 22, ASPH, .06); bays(-40.5, 21, 6, 1, 3, 20);
  S(-31, 10, 20, 11, "#4a4d53", .06); bays(-40.5, 4.5, 6, 1, 3, 11);
  S(31, -36, 20, 14, ASPH, .06); bays(21.5, -43, 6, 1, 3, 14);
  S(-31, -36, 20, 14, ASPH, .06); bays(-40.5, -43, 6, 1, 3, 14);
  // visitor lot cars / lawyers / officials
  const cc = ["#cfd3d6", "#2d3b4f", "#7e1b24", "#111316", "#e6e1d3", "#47617a", "#35563f"];
  for (let i = 0; i < 9; i++) { const c = cc[i % cc.length]!; f.car(23 + (i % 6) * 3 + 0, 15 + Math.floor(i / 6) * 6.5 + (i === 7 ? 6 : 0), 0, c); }
  for (let i = 0; i < 5; i++) f.car(-38.9 + i * 3 + (i > 2 ? 3 : 0), 28 + (i % 2) * 8, 0, cc[(i + 2) % cc.length]!);
  f.car(-36, 10, 0, "#101214", "#d1a845"); f.car(-30, 10, 0, "#16181b", "#d1a845"); f.car(-24, 10, 0, "#2b2f36");
  f.car(-35, -38, 0, "#f2f2ee", "#1d3b2f"); f.car(-29.5, -38, 0, "#f2f2ee", "#1d3b2f"); f.car(-23, -38, 0, "#c9ccd0");
  f.car(24, -38, 0, "#ccd0d4"); f.car(30, -38, 0, "#47617a"); f.car(36, -38, 0, "#8a8f94");
  // covered judges' parking
  B(-31, 10, 19, .3, 9, "#e8e3d3", 3.4); B(-31, 10, 19.4, .12, 9.4, GOLD, 3.28);
  for (const x of [-40, -22]) for (const z of [5.3, 14.7]) { C(x, z, .17, .17, 3.4, "#f1ece0", 0, 8, false); solid(x, z, .3, .3); }
  post(-31, 17.2, "JUDGES' RESERVED PARKING", "AUTHORISED VEHICLES ONLY", 5.6, 0, "#1d2b3a", "#f2e7b8");
  post(-31, 42.5, "LAWYERS' PARKING", undefined, 4, 0);
  post(31, 42.5, "VISITORS' PARKING", undefined, 4, 0);
  post(-31, -29.5, "COURT OFFICIALS' VEHICLES", undefined, 5.4, 0, "#1d2b3a");
  post(31, -29.5, "STAFF PARKING", undefined, 4, 0, "#1d2b3a");

  // ================================================================ PERIMETER: marble plinth wall + iron fence + pillars
  const fenceRun = (x0: number, z0: number, x1: number, z1: number) => {
    const horiz = Math.abs(z1 - z0) < .01, len = horiz ? Math.abs(x1 - x0) : Math.abs(z1 - z0), n = Math.max(1, Math.round(len / 12)), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if (horiz) { B(cx, z0, len, .9, .5, CREAM, 0); B(cx, z0, len, 1.8, .12, IRON, .9); B(cx, z0, len, .12, .2, IRON, 2.6); } else { B(x0, cz, .5, .9, len, CREAM, 0); B(x0, cz, .12, 1.8, len, IRON, .9); B(x0, cz, .2, .12, len, IRON, 2.6); }
    for (let i = 0; i <= n; i++) { const px = horiz ? x0 + (x1 - x0) * i / n : x0, pz = horiz ? z0 : z0 + (z1 - z0) * i / n; B(px, pz, 1, 3, 1, MARBLE, 0); B(px, pz, 1.2, .25, 1.2, GOLD, 3); B(px, pz, .5, .45, .5, "#f6ecc8", 3.25); }
  };
  fenceRun(XL, ZF, -10.5, ZF); fenceRun(10.5, ZF, 22, ZF); fenceRun(28, ZF, XR, ZF);
  fenceRun(XL, ZB, XR, ZB); fenceRun(XL, ZB, XL, ZF); fenceRun(XR, ZB, XR, ZF);
  solid(-26.25, ZF, 15.75, .4); solid(16.25, ZF, 5.75, .4); solid(35, ZF, 7, .4); solid(0, ZB, XR, .4); solid(XL, 0, .4, ZF); solid(XR, 0, .4, ZF);
  // gate: big pillars, gold lintel, gate leaves left open
  for (const s of [-1, 1]) { B(s * 10.5, ZF, 1.8, 4.6, 1.8, MARBLE, 0); B(s * 10.5, ZF, 2.1, .3, 2.1, GOLD, 4.6); B(s * 10.5, ZF, .8, .8, .8, "#f6ecc8", 4.9, "#f6ecc8"); B(s * 12.8, ZF, .12, 2.4, 1.8, IRON, 0); COURT_LAMPS.push([s * 10.5, ZF]); solid(s * 10.5, ZF, .9, .9); }
  B(0, ZF, 21, .5, 1, DARK, 6.2); B(0, ZF, 21, .15, 1.1, GOLD, 6.7);
  sign({ text: "HIGH COURT OF JUSTICE", x: 0, y: 6.45 + .0, z: ZF + .55, w: 14, h: 1.1, ry: 0, bg: "#20262d", fg: "#e8c76a" });
  // pedestrian gate and screening hut
  for (const x of [22, 28]) { B(x, ZF, 1, 2.8, 1, MARBLE, 0); }
  B(25, ZF, 6, .3, .9, DARK, 3.1); B(25, ZF, 6, .1, 1, GOLD, 3.4);
  B(31.2, 42.5, 3.2, 3, 3.2, CREAM, 0); B(31.2, 40.8, 2.6, 1.4, .1, GLASSB, 1); B(31.2, 42.5, 3.6, .25, 3.6, DARK, 3); solid(31.2, 42.5, 1.6, 1.6);
  post(25, 38.2, "PEDESTRIAN ENTRANCE", "SECURITY SCREENING", 4.6, 0);
  // security gatehouses and vehicle inspection checkpoint
  B(-14.2, 41.5, 4.4, 3.2, 4.4, CREAM, 0); B(-14.2, 39.2, 3.4, 1.4, .1, GLASSB, 1.1); B(-14.2, 41.5, 4.9, .3, 4.9, DARK, 3.2); solid(-14.2, 41.5, 2.2, 2.2);
  B(14.2, 41.5, 4.4, 3.2, 4.4, CREAM, 0); B(14.2, 39.2, 3.4, 1.4, .1, GLASSB, 1.1); B(14.2, 41.5, 4.9, .3, 4.9, DARK, 3.2); solid(14.2, 41.5, 2.2, 2.2);
  sign({ text: "SECURITY GATEHOUSE", x: -14.2, y: 3.6, z: 39.1, w: 3.8, h: .6, ry: 0, bg: "#1d2b3a", fg: "#f2e7b8" });
  B(0, 34, 22, .35, 7, "#e7e2d2", 5.2); B(0, 34, 22.4, .14, 7.4, GOLD, 5.06);
  for (const x of [-11, 11]) for (const z of [30.8, 37.2]) { C(x, z, .17, .17, 5.2, "#f1ece0", 0, 8, false); }
  sign({ text: "VEHICLE INSPECTION CHECKPOINT", x: 0, y: 5.0, z: 37.45, w: 10, h: .8, ry: 0, bg: "#7a1d1d", fg: "#ffffff" });
  for (let k = 0; k < 4; k++) { B(-4.5 + k * .0, 33, .12, .02, 4, "#e8c84a", .075); }
  for (const x of [-5, 5]) { B(x, 36.4, .3, 1.1, .3, POST, 0); for (let i = 0; i < 8; i++) B(x + (x < 0 ? 1 : -1) * (.5 + i * .45), 36.4, .45, .16, .16, i % 2 ? "#dd3333" : "#f4f4f0", 1.0); }
  // security barriers / bollards across the apron
  for (const x of [-19, -16, 16, 19]) C(x, 25.5, .16, .16, .9, "#e8c84a", 0, 8, false);
  // CCTV cameras
  for (const [x, z] of [[-39, 43], [39, 43], [-39, -43], [39, -43], [-12, 30], [12, 30], [-17, -4], [17, -4]] as [number, number][]) cam(x, z);

  // ================================================================ COURT BUILDING (three storeys, side wings)
  const H = 13.6, WH = 11.2;
  /** Thin parapet outline (does not cover the roof). */
  const ring = (cx: number, cz: number, w: number, d: number, y: number, h: number, t: number, col: string) => { B(cx, cz - d / 2, w, h, t, col, y); B(cx, cz + d / 2, w, h, t, col, y); B(cx - w / 2, cz, t, h, d, col, y); B(cx + w / 2, cz, t, h, d, col, y); };
  B(0, -14, 40, H, 24, MARBLE, 0, "#d8d1bd");                      // central block (x -20..20, z -26..-2)
  B(-29, -14, 18, WH, 20, MARBLE, 0, "#d8d1bd"); B(29, -14, 18, WH, 20, MARBLE, 0, "#d8d1bd");   // wings (z -24..-4)
  B(-38.2, -14, .5, WH, 20.4, CREAM, 0); B(38.2, -14, .5, WH, 20.4, CREAM, 0);
  // plinth + string courses
  B(0, -13.5, 77, .6, 25, STONE2, 0); ring(0, -14, 40.6, 24.6, H, .5, .3, GOLD); ring(-29, -14, 18.6, 20.6, WH, .45, .25, GOLD); ring(29, -14, 18.6, 20.6, WH, .45, .25, GOLD);
  for (const y of [3.7, 7.4]) { B(0, -2, 40, .22, .3, CREAM, y); B(-29, -4, 18, .22, .3, CREAM, y); B(29, -4, 18, .22, .3, CREAM, y); }
  // dark glazed bays + pilasters (front facade)
  const bay = (cx: number, zf: number, floors = 3, w = 2.5) => { for (let k = 0; k < floors; k++) { B(cx, zf + .04, w, 2.6, .14, GLASSD, .9 + k * 3.65); B(cx, zf + .1, w + .2, .14, .1, GOLD, 3.5 + k * 3.65); } };
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const x = s * (12.5 + i * 2.9); if (Math.abs(x) <= 20) bay(x, -2, 3, 2.1); }
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) bay(s * (21.9 + i * 2.9), -4, 3, 2.1);
  for (const s of [-1, 1]) for (let i = 0; i <= 6; i++) { const x = s * (20.4 + i * 2.9 - .1); if (Math.abs(x) < 38) B(x, -3.9, .5, WH, .35, CREAM, 0); }
  for (let i = 0; i <= 3; i++) for (const s of [-1, 1]) B(s * (11 + i * 2.9), -1.9, .5, H, .35, CREAM, 0);
  // side and rear glazing
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) B(s * 38.5, -8 - i * 3.6 + 0, .14, 2.6, 2.2, GLASSD, .9 + k * 3.65);
  for (let i = 0; i < 12; i++) for (let k = 0; k < 3; k++) B(-17 + i * 3.1, -26.05, 2, 2.6, .14, GLASSD, .9 + k * 3.65);
  // central pavilion (dark sign block) + gold crest
  B(0, -1, 24, H + 3.2, 2, MARBLE, 0, "#d8d1bd"); B(0, 0.1, 22, 3.6, .3, DARK, 11.2); B(0, .15, 24.4, .3, .5, GOLD, 14.8);
  for (const s of [-1, 1]) { B(s * 12.2, -.9, 1.2, H + 3.2, 2.2, CREAM, 0); }
  B(0, 0.04, 19, 8.6, .12, GLASSD, 1.2); B(0, 0.1, 19.4, .2, .14, GOLD, 9.8); B(0, 0.1, .3, 8.6, .14, GOLD, 1.2);
  B(0, 0.04, 19, 5.5, .12, "#20262d", 9.9);
  sign({ text: "HIGH COURT OF JUSTICE", sub: "JUSTICE • FAIRNESS • EQUALITY", x: 0, y: 12.7, z: .34, w: 17, h: 4.2, ry: 0, bg: "#20262d", fg: "#e8c76a" });
  sign({ text: "⚖", x: 0, y: 15.9, z: .34, w: 2.8, h: 2.8, ry: 0, bg: "#20262d", fg: "#e8c76a" });
  sign({ text: "FEDERAL REPUBLIC OF NIGERIA", x: 0, y: 10.2, z: .34, w: 13, h: 1.0, ry: 0, bg: "#20262d", fg: "#f2f2e8" });
  // rooftop structures
  B(0, -14, 12, 3.2, 10, "#d5cdb6", H + .35); B(0, -14, 12.4, .25, 10.4, GOLD, H + 3.55);
  B(-12, -18, 7, 2.2, 5, DARK, H + .35); B(12, -18, 7, 2.2, 5, DARK, H + .35);
  for (const x of [-30, -26, 26, 30]) B(x, -14, 2.6, 1.2, 2.6, "#9aa0a5", WH + .3);
  C(16, -10, .12, .12, 8, "#cc3333", H + .35, 6, false); C(-16, -10, .12, .12, 7, "#c9ccce", H + .35, 6, false);
  // grand portico: semicircular canopy, columns, steps, glass entrance doors
  C(0, 3.4, 8.6, 8.6, .8, MARBLE, 8.6, 28); C(0, 3.4, 8.9, 8.9, .2, GOLD, 9.4, 28); C(0, 3.4, 8.2, 8.2, .25, GOLD, 8.45, 28);
  for (let i = 0; i < 7; i++) { const a = Math.PI * (i / 6); const cx = Math.cos(a) * 7.6, cz = 3.4 + Math.sin(a) * 7.6; C(cx, cz, .55, .55, 8.6, MARBLE, 0, 12); C(cx, cz, .75, .75, .3, STONE2, 0, 12); C(cx, cz, .75, .75, .3, GOLD, 8.3, 12); }
  for (let k = 0; k < 4; k++) B(0, 11.2 + k * .9, 17.8 - k * 1.2, .16 + .2 * (3 - k), 1.0, k % 2 ? "#e4ded0" : "#d6cfbb", 0);
  B(0, 3.4, 17.2, .24, 15, "#cfc8b4", .5);
  B(0, -.05, 7.2, 4.4, .16, GLASSD, .5); B(0, 0, 7.6, .25, .2, GOLD, 4.9); B(-3.7, 0, .22, 4.4, .2, GOLD, .5); B(3.7, 0, .22, 4.4, .2, GOLD, .5); B(0, 0, .12, 4.4, .2, GOLD, .5);
  B(0, .02, 7.6, 1.2, .1, "#2b4a62", 5.1);
  for (const s of [-1, 1]) { B(s * 9.2, 12, .8, .9, .8, STONE2, 0); }
  solid(0, 4.2, 9.6, 8.2); solid(0, -14, 38.6, 12);
  COURT_DOORS["main"] = [0, 15.2];
  for (const x of [-9, 9]) COURT_UPLIGHTS.push([x, 6]);
  for (const x of [-30, -22, 22, 30]) COURT_UPLIGHTS.push([x, -2]);
  // national flags + flagpoles at the entrance
  for (const s of [-1, 1]) { f.flag(s * 12.8, 9.5, 11); f.flag(s * 14, 12.6, 9); }
  // flag island + planters in the drop-off apron
  B(0, 22, 12, .5, 6.4, "#cfc9b6", 0); B(0, 22, 11, .55, 5.4, "#4f8f45", .02);
  f.palm(-4, 22, 1.1); f.palm(4, 22, 1.1); for (let i = -2; i <= 2; i++) B(i * 1.8, 22, 1.2, .3, 1.2, ["#d94b3d", "#e5b343", "#f3a6c2", "#e5b343", "#d94b3d"][i + 2]!, .5);
  solid(0, 22, 6, 3.2);
  sign({ text: "VEHICLE DROP-OFF", x: -15, y: 2.6, z: 20, w: 3.6, h: .8, ry: Math.PI / 2, bg: "#1d3b2f", fg: "#f2e7b8" });
  // front landscaping: flower beds, hedges, palms, benches, walkways
  S(25, 20, 3.2, 28, STONE, .07); S(0, 5, 3, 3, STONE, .07); S(-26, 4, 26, 2.6, STONE, .07); S(26, 4, 26, 2.6, STONE, .07); S(25, 36, 3.2, 14, STONE, .07);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { B(s * (14 + i * 4.8), 2.6, 3.4, .55, 1.4, HEDGE, 0); B(s * (14 + i * 4.8), 2.6, 2.6, .3, .9, ["#d94b3d", "#e5b343", "#e66f9a", "#f5f2e8"][i]!, .55); }
  for (const s of [-1, 1]) for (const z of [24, 36]) f.palm(s * 17.5, z, 1.1);
  for (const [x, z] of [[-17.4, 3], [17.4, 3], [-9, 46.2], [-33, 3], [33, 3], [-20, 12], [20, 12]] as [number, number][]) f.palm(x, z, 1);
  for (const x of [-12, -6, 6, 12]) { B(x, 7.6, 1.8, .45, .5, WOOD, 0); B(x, 7.3, 1.8, .5, .12, WOOD, .4); }
  for (const x of [-22, 22, 34, -34]) { B(x, 5.9, 1.8, .45, .5, WOOD, 0); B(x, 5.6, 1.8, .5, .12, WOOD, .4); }
  // rear garden + detention vehicle bay + utility
  for (let i = 0; i < 8; i++) { f.palm(-34 + i * 9.6, -43.4, 1.1); }
  for (let i = 0; i < 5; i++) { B(-20 + i * 10, -34.4, 3.6, .5, 1.4, HEDGE, 0); B(-20 + i * 10, -34.4, 2.8, .3, .9, ["#e5b343", "#d94b3d", "#f5f2e8", "#e66f9a", "#e5b343"][i]!, .5); }
  S(0, -31, 40, 3, STONE, .07); for (const x of [-12, 0, 12]) { B(x, -31.6, 1.8, .45, .5, WOOD, 0); B(x, -31.9, 1.8, .5, .12, WOOD, .4); }
  B(0, -29.6, 18, 3.4, 6, "#d8d3c2", 0); B(0, -29.6, 19, .3, 6.6, DARK, 3.4); sign({ text: "DETENTION VEHICLE BAY", x: 0, y: 2.6, z: -26.5, w: 6, h: .8, ry: Math.PI, bg: "#7a1d1d", fg: "#ffffff" }); solid(0, -29.6, 9, 3);
  f.car(0, -33, 0, "#2c3a2f", "#e8c84a");
  B(34, -33, 5, 2.6, 4, "#bdb7a4", 0); solid(34, -33, 2.5, 2); sign({ text: "GENERATOR HOUSE", x: 34, y: 2.0, z: -30.9, w: 4, h: .6, ry: Math.PI, bg: "#2a2f36", fg: "#f2e7b8" });
  // lamps along drive, apron and lots
  for (const s of [-1, 1]) { for (const z of [42, 34, 28]) lamp(s * 9.6, z); lamp(s * 22, 26); lamp(s * 22, 8); }
  for (const x of [-32, -10, 10, 32]) lamp(x, 30);
  for (const z of [-40, -20, 0]) { lamp(-41.4 + 3, z); lamp(41.4 - 3, z); }
  lamp(-31, 3); lamp(31, 3); lamp(-20, 19); lamp(20, 19); lamp(0, -40); lamp(-16, -38); lamp(16, -38); lamp(-30, -43); lamp(30, -43);
  // coat-of-arms plaque at the gate (court identification sign, outside the wall)
  B(32, ZF + 1.1, 14.6, 4.2, .9, MARBLE, 0); B(32, ZF + 1.1, 15, .3, 1.1, GOLD, 4.2);
  sign({ text: "HIGH COURT", sub: "FEDERAL REPUBLIC OF NIGERIA", x: 32, y: 2.5, z: ZF + 1.58, w: 12.4, h: 3.2, ry: 0, bg: "#20262d", fg: "#e8c76a" });
  solid(32, ZF + 1.1, 7.3, .5);
  post(-34, ZF + 1.2, "COURT COMPLEX", "VISITORS REPORT AT THE GATE", 5.6, 0, "#20262d", "#f2e7b8");
  sign({ text: "⚖", x: 32 - 5.6, y: 3.6, z: ZF + 1.6, w: 1.8, h: 1.8, ry: 0, bg: "#20262d", fg: "#e8c76a" });
  void OX; void OZ; void KERB;
}

// Load-time dry run: fills COURT_DOORS / COURT_SOLIDS / COURT_SIGNS / COURT_LAMPS so layout and collisions work before any chunk is baked.
const NOOP = () => { /* no geometry */ };
courtCompound({ box: NOOP, cyl: NOOP, slab: NOOP, gable: NOOP, tree: NOOP, palm: NOOP, car: NOOP, flag: NOOP });
