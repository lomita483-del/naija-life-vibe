// OASIS CITY UNIVERSITY - campus exterior. Real 3D geometry baked into the static world chunks.
// Local frame (landmark "michael-university", side E): origin = slot centre (world -410, 205). world = (cx + lz, cz - lx).
// Local +z runs toward the main gate (world +x), local +x points north (world -z). The fenced campus is x -175..89, z -116..114.
// Layout: gate (z 114) -> palm boulevard (x 0) -> fountain circle (0,-22) -> Administration (z -76..-52).
// West of the boulevard: faculties (rows z -76..-52 and z -12..12), sports ground (z 34..102), sports hall/gym, student parking.
// East of the boulevard: Medicine, library + research, auditorium, lecture theatres, student centre, visitor / staff / bus parking.
// Rear band (z -112..-88): the residential section (hostels, reception, laundry, recreation) behind its own security gate.
import type { GF } from "./governmentGeo";

export const UNI = { XL: -250, XR: 100, ZB: -138, ZF: 114 };
export const UNI_FOUNTAIN = { x: 0, z: -44 };
const CREAM = "#efe8d6", WHITE = "#f8f5ec", GREEN = "#1d5a3a", DGREEN = "#143f29", GOLD = "#c9a64b", GLASS = "#4f8fae", GLASS2 = "#3b7898", GLASSG = "#3f8f78";
const STONE = "#d8d2c0", STONE2 = "#b9b2a0", ROOF = "#8d8a80", ASPH = "#44474c", LINE = "#eeece0", KERB = "#cfc9b6", HEDGE = "#3f7a3a", POST = "#3c4248", NAVY = "#1b3358", SAND = "#e4d9bd", TERRA = "#c98a62", PLANT = "#d4cdb8";
const WALL = "#e6dfcd", PIL = "#cfc7b3";

export type UniSign = { text: string; sub?: string; x: number; y: number; z: number; w: number; h: number; ry: number; bg: string; fg: string; post?: boolean };
export const UNI_SIGNS: UniSign[] = [];
export const UNI_LAMPS: [number, number][] = [];
/** Plot-local door-front points (where a visitor stands to enter) for every enterable campus building, by building id. */
export const UNI_DOORS: Record<string, [number, number]> = {};
/** Plot-local solids [cx, cz, halfX, halfZ]: building footprints, gate, walls, stands, fountain. Roads, lots, lawns and paths stay walkable. */
export const UNI_SOLIDS: [number, number, number, number][] = [];
/** Raised walkable surfaces [cx, cz, halfX, halfZ, height] for avatars and vehicles (roads, paving, plazas). */
const RAISED: [number, number, number, number, number][] = [];
const ROUND: [number, number, number, number, number][] = [];

let OX = 0, OZ = 0;
/** Run a drawing group shifted by (dx, dz): lets whole buildings be re-spaced without touching their internal geometry. */
const at = (dx: number, dz: number, fn: () => void) => { OX += dx; OZ += dz; fn(); OX -= dx; OZ -= dz; };
const solid = (x: number, z: number, w: number, d: number) => UNI_SOLIDS.push([x + OX, z + OZ, w / 2, d / 2]);
const sign = (s: UniSign) => { UNI_SIGNS.push({ ...s, x: s.x + OX, z: s.z + OZ }); };
const reg = (id: string, x: number, z: number) => { UNI_DOORS[id] = [x + OX, z + OZ]; };

/** Walking height of the campus surface at a plot-local point (-1 = plain lawn). */
export function uniGroundY(lx: number, lz: number): number {
  if (lx < UNI.XL || lx > UNI.XR || lz < UNI.ZB || lz > UNI.ZF) return -1;
  let h = -1;
  for (const [cx, cz, hx, hz, y] of RAISED) if (Math.abs(lx - cx) <= hx && Math.abs(lz - cz) <= hz && y > h) h = y;
  for (const [cx, cz, r0, r1, y] of ROUND) { const d = Math.hypot(lx - cx, lz - cz); if (d <= r0 && d >= r1 && y > h) h = y; }
  return h;
}

export function universityCampus(f0: GF) {
  UNI_SIGNS.length = 0; UNI_LAMPS.length = 0; UNI_SOLIDS.length = 0; RAISED.length = 0; ROUND.length = 0;
  for (const k of Object.keys(UNI_DOORS)) delete UNI_DOORS[k];
  OX = 0; OZ = 0;
  const f: GF = {
    box: (x, z, ...r) => f0.box(x + OX, z + OZ, ...r), cyl: (x, z, ...r) => f0.cyl(x + OX, z + OZ, ...r), slab: (x, z, ...r) => f0.slab(x + OX, z + OZ, ...r),
    gable: (x, z, ...r) => f0.gable(x + OX, z + OZ, ...r), tree: (x, z, ...r) => f0.tree(x + OX, z + OZ, ...r), palm: (x, z, ...r) => f0.palm(x + OX, z + OZ, ...r),
    car: (x, z, ...r) => f0.car(x + OX, z + OZ, ...r), flag: (x, z, ...r) => f0.flag(x + OX, z + OZ, ...r),
  };
  const B = f.box.bind(f), C = f.cyl.bind(f), S = f.slab.bind(f);
  const { XL, XR, ZB, ZF } = UNI;
  const road = (x: number, z: number, w: number, d: number, y = .09) => { S(x, z, w, d, ASPH, y); RAISED.push([x + OX, z + OZ, w / 2, d / 2, y]); };
  const pave = (x: number, z: number, w: number, d: number, col = STONE, y = .1) => { S(x, z, w, d, col, y); RAISED.push([x + OX, z + OZ, w / 2, d / 2, y]); };
  const lamp = (x: number, z: number) => { UNI_LAMPS.push([x + OX, z + OZ]); C(x, z, .07, .1, 5.2, POST, 0, 6, false); B(x, z, .5, .22, .5, "#f6ecc8", 5.2); };
  const rand = (k: number) => { const v = Math.sin(k * 127.1) * 43758.5453; return v - Math.floor(v); }; void rand;

  // ================================================================ LAWN: mown stripes
  for (let z = ZB + 4; z < ZF - 4; z += 16) S((XL + XR) / 2, z + 4, XR - XL - 2, 8, "#78a95a", .03);
  // ================================================================ ROADS
  // Avenues have a carriageway, two 3.6 m sidewalks, kerbs and centre dashes. The west spine (x -238) ties the cross roads together.
  const SPX = -238, AVE = { rear: -106, acad: -44, mid: 12, front: 90 };
  const avenue = (z: number, x0: number, x1: number, w = 8, gap = 0) => {
    const cx = (x0 + x1) / 2, len = x1 - x0;
    road(cx, z, len, w);
    for (const s of [-1, 1]) { pave(cx, z + s * (w / 2 + 2.4), len, 3.6, STONE, .1); B(cx, z + s * (w / 2 + .1), len, .22, .22, KERB, .06); }
    for (let x = x0 + 4; x < x1 - 2; x += 7) { if (Math.abs(x) < gap) continue; S(x, z, 3, .14, LINE, .105); }
  };
  avenue(AVE.rear, SPX - 4, XR - 6, 8, 12);                                 // rear road behind the faculties, in front of the hostels
  avenue(AVE.acad, SPX - 4, -19, 8); avenue(AVE.acad, 19, XR - 6, 8);        // academic avenue (the fountain circle sits in the middle)
  avenue(AVE.mid, SPX - 4, XR - 6, 8, 12);                                   // middle avenue
  road(54, AVE.front, 84, 7); for (let x = 16; x < 94; x += 7) S(x, AVE.front, 3, .12, LINE, .105);   // front road east
  road(SPX, 1, 8, 222); for (const s of [-1, 1]) { pave(SPX + s * 6, 1, 3.6, 222); B(SPX + s * 4.1, 1, .22, 222, .22, KERB, .06); } for (let z = -102; z < 110; z += 7) S(SPX, z, .12, 3, LINE, .105);
  // boulevard: two carriageways, planted median, sidewalks, lamps (gate z 114 -> fountain circle)
  road(-5.7, 44.5, 9, 139, .095); road(5.7, 44.5, 9, 139, .095);
  S(0, 44.5, 2.4, 139, "#6fa552", .1); for (const sx of [-1, 1]) B(sx * 1.25, 44.5, .22, .2, 139, KERB, .06);
  for (const sx of [-1, 1]) { pave(sx * 12.2, 44.5, 4, 139, STONE, .1); B(sx * 10.35, 44.5, .24, .22, 139, KERB, .06); }
  for (const sx of [-1, 1]) for (let z = 100; z > -22; z -= 4) S(sx * 5.7, z, .14, 1.8, LINE, .105);
  for (const sx of [-1, 1]) S(sx * 9.9, 44.5, .14, 139, LINE, .105);
  for (let z = 104; z > -22; z -= 14) { f.palm(0, z, 1.05); }                                                  // sparse median palms
  for (const sx of [-1, 1]) for (let z = 108; z > -18; z -= 12) lamp(sx * 14.6, z);
  for (const z of [66, 40, 24]) for (const sx of [-1, 1]) for (let k = 0; k < 8; k++) S(sx * (1.8 + k * 1.1 + .7), z, .6, 3.2, LINE, .106);
  // fountain circle in front of the Administration block
  at(0, -22, () => {
    C(0, -22, 19, 19, .04, ASPH, .05, 48); ROUND.push([0 + OX, -22 + OZ, 19, 0, .09]);
    C(0, -22, 11.6, 11.6, .24, "#d3cdb9", .05, 40); C(0, -22, 11.2, 11.2, .2, "#5f9a49", .05, 36);
    C(0, -22, 7.2, 7.2, .6, "#e2dccb", .1, 40); C(0, -22, 6.8, 6.8, .1, "#3f9fbe", .6, 40);
    for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2; B(Math.cos(a) * 7.1, -22 + Math.sin(a) * 7.1, .9, .7, .9, "#e6dfce", .1); }
    C(0, -22, 1.8, 1.4, .8, "#dcd5c0", .6, 16); C(0, -22, .7, .7, 1.4, "#dcd5c0", 1.4, 12); C(0, -22, .9, 2.4, .5, "#dcd5c0", 2.0, 20);
    C(0, -22, .5, .5, 1.6, GOLD, 2.5, 8); C(0, -22, 1.0, .1, 1.0, GOLD, 4.0, 8);                                   // torch of knowledge
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; B(Math.cos(a) * 9.4, -22 + Math.sin(a) * 9.4, 1.4, .45, 1.4, ["#d94b6a", "#e5b343", "#e86a2a", "#c64fa8"][k % 4]!, .25); }
    for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; B(Math.cos(a) * 10.5, -22 + Math.sin(a) * 10.5, 1.4, .65, 1.4, HEDGE, .25); }
    solid(0, -22, 15.2, 15.2);
    for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * Math.PI * 2; lamp(Math.cos(a) * 20.4, -22 + Math.sin(a) * 20.4); }
  });
  // road markings: arrows
  const arrow = (x: number, z: number, dir: 1 | -1) => { S(x, z, .36, 1.8, LINE, .106); [1.5, .95, .4].forEach((w, i) => S(x, z + dir * (1.05 + i * .3), w, .3, LINE, .106)); };
  arrow(5.7, 96, -1); arrow(-5.7, 100, 1);

  // ================================================================ BUILDING TOOLKIT
  type Style = "ribbon" | "punched" | "curtain" | "fins" | "terrace" | "classic";
  type O = { x: number; z: number; w: number; d: number; fl: number; fh?: number; wall?: string; glass?: string; trim?: string; style: Style; name: string; sub?: string; door?: number; sx?: number; roofCol?: string; noSign?: boolean; noCanopy?: boolean; id?: string };
  /** One building: mass, floor bands, glazing in the given style, parapet, plant room, entrance with canopy and columns, sign board. */
  /** A real, visible entrance: dark glazed double doors in a gold frame with steps. dir -1 faces the door toward -z. */
  const doorAt = (x: number, zf: number, w = 4.4, h = 3.5, dir: 1 | -1 = 1) => {
    const t = .16 * dir;
    for (const s of [-1, 1]) { B(x + s * (w / 4 + .02), zf + t, w / 2 - .1, h, .14, "#27414d", .45); B(x + s * (w / 4 + .02), zf + t * 1.5, w / 2 - .6, h - .9, .08, "#8fcfe0", 1.0); B(x + s * .35, zf + t * 2, .08, .6, .08, GOLD, 1.5); }
    B(x, zf + t, w + .8, .3, .34, GOLD, .45 + h); B(x, zf + t * 1.2, .14, h, .18, GOLD, .45);
    for (const s of [-1, 1]) B(x + s * (w / 2 + .2), zf + t, .3, h + .3, .34, GOLD, .3);
    B(x, zf + dir * 1.0, w + 2.4, .16, 1.8, STONE, 0); B(x, zf + dir * 1.9, w + 3.4, .08, .9, STONE2, 0);
  };
  const block = (o: O) => {
    const fh = o.fh ?? 4.2, H = o.fl * fh, wall = o.wall ?? CREAM, glass = o.glass ?? GLASS, trim = o.trim ?? WHITE, z0 = o.z + o.d / 2, zb = o.z - o.d / 2, door = o.door ?? 0;
    B(o.x, o.z, o.w, H, o.d, wall, 0, o.roofCol ?? ROOF); solid(o.x, o.z, o.w + 1, o.d + 1);
    B(o.x, o.z, o.w + 1.2, .5, o.d + 1.2, trim, H, "#7d7a70");                                                     // coping slab with a grey roof deck
    for (const s2 of [-1, 1]) { B(o.x, o.z + s2 * (o.d / 2 + .5), o.w + 1.2, .9, .3, GREEN, H + .5); B(o.x + s2 * (o.w / 2 + .5), o.z, .3, .9, o.d + 1.2, GREEN, H + .5); }   // green parapet ring
    for (let k = 1; k < o.fl; k++) B(o.x, o.z, o.w + .5, .35, o.d + .5, trim, k * fh - .2);                                  // floor bands
    B(o.x, o.z, o.w + .5, .5, o.d + .5, STONE2, 0);                                                                          // plinth
    const nx = Math.max(2, Math.floor((o.w - 4) / 3.6));
    // ---- front glazing
    if (o.style === "ribbon") {
      for (let k = 0; k < o.fl; k++) { const y = k * fh + 1; B(o.x, z0 + .05, o.w - 3, fh - 1.6, .12, glass, y); for (let i = 0; i <= nx; i++) B(o.x - (o.w - 3) / 2 + i * (o.w - 3) / nx, z0 + .12, .2, fh - 1.6, .14, trim, y); }
    } else if (o.style === "punched") {
      for (let k = 0; k < o.fl; k++) for (let i = 0; i < nx; i++) { const wx = o.x - o.w / 2 + 2.6 + i * (o.w - 5.2) / Math.max(1, nx - 1); B(wx, z0 + .03, 2.5, 2.7, .08, trim, k * fh + .9); B(wx, z0 + .08, 2.0, 2.2, .1, glass, k * fh + 1.15); B(wx, z0 + .14, .08, 2.2, .1, trim, k * fh + 1.15); }
    } else if (o.style === "curtain") {
      B(o.x, z0 + .06, o.w - 8, H - 1.4, .14, glass, 1);
      const m = Math.floor((o.w - 8) / 2.2); for (let i = 0; i <= m; i++) B(o.x - (o.w - 8) / 2 + i * (o.w - 8) / m, z0 + .15, .18, H - 1.4, .14, GREEN, 1);
      for (let k = 1; k < o.fl; k++) B(o.x, z0 + .15, o.w - 8, .3, .16, trim, k * fh - .15);
      for (const s of [-1, 1]) B(o.x + s * (o.w / 2 - 2), z0 + .3, 4, H, .6, wall, 0, ROOF);                                   // stone end cores
    } else if (o.style === "fins") {
      B(o.x, z0 + .04, o.w - 2, H - 1.2, .1, glass, .8);
      const m = Math.floor((o.w - 2) / 1.8); for (let i = 0; i <= m; i++) B(o.x - (o.w - 2) / 2 + i * (o.w - 2) / m, z0 + .4, .24, H - .8, .8, trim, .6);
      B(o.x, z0 + .4, o.w - 1.6, .24, .9, GREEN, H - .5);
    } else if (o.style === "terrace") {
      for (let k = 0; k < o.fl; k++) { const y = k * fh + 1; B(o.x, z0 + .05, o.w - 4, fh - 1.8, .12, glass, y); B(o.x, z0 + .9, o.w - 2, .12, 1.8, "#9fd6b8", y - .1); B(o.x, z0 + 1.7, o.w - 2, .9, .08, "#9fd6b8", y); for (let i = 0; i <= nx; i++) B(o.x - (o.w - 2) / 2 + i * (o.w - 2) / nx, z0 + 1.7, .12, 1, .12, trim, y); }
    } else {
      for (let i = -3; i <= 3; i++) C(o.x + i * (o.w * .12), z0 + 2.2, .55, .5, H * .8, "#f4efde", .5, 12);                       // classical colonnade
      for (let k = 0; k < o.fl; k++) for (let i = 0; i < nx; i++) { const wx = o.x - o.w / 2 + 2.6 + i * (o.w - 5.2) / Math.max(1, nx - 1); B(wx, z0 + .06, 1.6, 2.4, .1, glass, k * fh + 1.1); }
      B(o.x, z0 + 2.2, o.w * .8, .6, 4.4, "#efe6cb", H * .8 + .5, ROOF); f.gable(o.x, z0 + 2.2, o.w * .8, 4.4, 2.4, "#e9dfc4", H * .8 + 1.1, .2);
    }
    // ---- side + rear glazing
    const nz = Math.max(2, Math.floor((o.d - 3) / 3.8));
    for (const s of [-1, 1]) for (let k = 0; k < o.fl; k++) for (let i = 0; i < nz; i++) B(o.x + s * (o.w / 2 + .04), o.z - o.d / 2 + 2.2 + i * (o.d - 4.4) / Math.max(1, nz - 1), .1, 2.2, 2.0, glass, k * fh + 1.1);
    for (let k = 0; k < o.fl; k++) B(o.x, zb - .04, o.w - 3, 2.2, .1, glass, k * fh + 1.1);
    // ---- roof furniture
    B(o.x - o.w * .2, o.z - o.d * .15, o.w * .22, 2.4, o.d * .3, PLANT, H + 1, ROOF); C(o.x + o.w * .28, o.z - o.d * .2, 1.2, 1.2, 2.2, "#cfd5d9", H + 1, 10);
    // ---- entrance: glazed doors, canopy on columns, steps and a paved apron to the road
    const ex = o.x + door;
    if (!o.noCanopy) {
      B(ex, z0 + .1, 6.4, 3.8, .16, "#2e7658", 0.4); B(ex, z0 + .18, .14, 3.8, .16, GOLD, .4);
      B(ex, z0 + 2.8, 10, .4, 5.6, WHITE, 4.5); B(ex, z0 + 2.8, 10.2, .14, 5.8, GREEN, 4.9);
      for (const sx of [-1, 1]) for (const dz of [1.2, 4.6]) C(ex + sx * 4.6, z0 + dz, .26, .26, 4.5, "#f4efde", .3, 10);
      B(ex, z0 + 3.4, 12, .3, 7, STONE, 0, "#e8e2d0");
      pave(ex, z0 + 9, 9, 11, STONE);
    }
    if (o.id) { doorAt(ex, z0, 4.4, Math.min(3.6, fh - .7)); if (o.noCanopy) pave(ex, z0 + 4.5, 8, 9, STONE); reg(o.id, ex, z0 + (o.noCanopy ? 7 : 7.5)); }
    // ---- sign board on the parapet (lettered in UniversityExtras)
    if (!o.noSign) {
      const sw = Math.min(o.w * .72, 26);
      B(ex, z0 - .5, sw + .6, 2.4, .36, DGREEN, H + .6); B(ex, z0 - .5, sw + .8, .16, .4, GOLD, H + 3.0);
      sign({ text: o.name, ...(o.sub ? { sub: o.sub } : {}), x: ex, y: H + 1.8, z: z0 - .3, w: sw, h: 2.0, ry: 0, bg: DGREEN, fg: "#f2d98a" });
    }
    return { H, z0, ex };
  };
  const shrubRow = (x: number, z: number, n: number, dx: number, cols?: string[]) => { for (let k = 0; k < n; k++) B(x + k * dx, z, dx * .8, cols ? .3 : .75, .9, cols ? cols[k % cols.length]! : HEDGE, 0); };
  const forecourt = (x: number, z: number, w: number) => {      // lawn strip with clipped hedges, flower beds and palms in front of a building
    shrubRow(x - w / 2 + 1.5, z + 3.4, Math.floor(w / 3.2), 3.2, ["#d94b6a", "#e5b343", "#e86a2a", "#c64fa8", "#e5b343"]);
    f.palm(x + (w / 2 + 1), z + 4, 1); f.palm(x - (w / 2 + 1), z + 4, 1);
  };
  const bench = (x: number, z: number, ry = 0) => { if (!ry) B(x, z, 2.6, .8, .6, "#8a6a45", .12); else B(x, z, .6, .8, 2.6, "#8a6a45", .12); };

  // ================================================================ MAIN GATE (x -14..14, z 114) + perimeter
  const runX = (xa: number, xb: number, z: number, tall = true) => {
    const len = xb - xa, cx = (xa + xb) / 2, n = Math.max(1, Math.round(len / 6));
    if (tall) { B(cx, z, len, 2.7, .5, WALL, 0, PIL); B(cx, z, len + .1, .22, .62, GOLD, 2.7); B(cx, z, len, .5, .2, "#2b2f33", 3.0); }
    else { B(cx, z, len, .9, .5, WALL, 0, PIL); B(cx, z, len, 1.6, .1, "#2b2f33", .9); B(cx, z, len, .14, .2, GOLD, 2.5); }
    for (let i = 0; i <= n; i++) B(xa + len * i / n, z, .8, 3.3, .8, PIL, 0, GOLD);
    solid(cx, z, len, .6);
  };
  const runZ = (x: number, za: number, zb: number, gap?: [number, number]) => {
    const seg = (a: number, b: number) => {
      if (b - a < .5) return; const len = b - a, cz = (a + b) / 2, n = Math.max(1, Math.round(len / 6));
      B(x, cz, .5, 2.7, len, WALL, 0, PIL); B(x, cz, .62, .22, len + .1, GOLD, 2.7); B(x, cz, .2, .5, len, "#2b2f33", 3.0);
      for (let i = 0; i <= n; i++) B(x, a + len * i / n, .8, 3.3, .8, PIL, 0, GOLD);
      solid(x, cz, .6, len);
    };
    if (gap) { seg(za, gap[0]); seg(gap[1], zb); } else seg(za, zb);
  };
  runX(XL, -14, ZF); runX(14, 20, ZF); runX(24, XR, ZF);               // front wall: vehicle gate (-14..14) and pedestrian gate (20..24)
  runX(XL, XR, ZB);                                                    // rear wall
  runZ(XL, ZB, ZF);                                                    // west wall (the only vehicle entrance is the main gate)
  runZ(XR, ZB, ZF);
  // gate: portal arch on two tall piers, wide sign beam with crest, boom barriers, two guardhouses, cameras
  for (const sx of [-1, 1]) { B(sx * 15.4, ZF, 3, 9, 3.2, CREAM, 0, PIL); B(sx * 15.4, ZF, 3.4, .4, 3.6, GOLD, 9); B(sx * 15.4, ZF - 1.7, 1.6, 7, .14, GREEN, 1); B(sx * 10, ZF, 2.2, 6.4, 2.6, CREAM, 0, PIL); B(sx * 10, ZF, 2.6, .3, 3.0, GOLD, 6.4); C(sx * 15.4, ZF, .26, .26, 1.2, "#fff2c2", 9.4, 8); }
  solid(-15.4, ZF, 3.2, 3.2); solid(15.4, ZF, 3.2, 3.2); solid(-10, ZF, 2.4, 2.8); solid(10, ZF, 2.4, 2.8);
  B(0, ZF, 33, 3.2, 3.2, NAVY, 9.2, "#223f6a"); B(0, ZF, 33.4, .4, 3.4, GOLD, 12.4); B(0, ZF, 33.4, .3, 3.4, GOLD, 9.0);
  B(-7.5, ZF - 1.75, 1.6, 2.2, .1, GOLD, 9.7); B(-7.5, ZF - 1.8, 1.2, 1.7, .1, "#243f6e", 9.9); B(-7.5, ZF - 1.85, .9, .9, .08, GOLD, 10.4);    // crest
  sign({ text: "OASIS CITY UNIVERSITY", sub: "KNOWLEDGE · INNOVATION · EXCELLENCE", x: 3.5, y: 10.8, z: ZF + 1.72, w: 22, h: 2.6, ry: 0, bg: NAVY, fg: "#f2d98a" });
  B(0, ZF, 33, .5, 4.4, "#cfd5d9", 8.5);                                                                                                         // slab under the beam
  for (const sx of [-1, 1]) { B(sx * 7, ZF + 1, .4, 1.1, .4, "#e8e8e8", 0); B(sx * 7, ZF + 1, .12, 3.2, .12, "#d93030", 1.1); }                     // boom barriers (raised)
  for (const sx of [-1, 1]) { B(sx * 7, ZF - 7, 4.4, 3.2, 3.6, "#e4dcc6", 0, ROOF); B(sx * 7, ZF - 7, 5.2, .3, 4.4, "#3f4a52", 3.2); B(sx * 7, ZF - 5.2, 3.2, 1.5, .1, GLASS, 1); B(sx * 7, ZF - 7, 3.2, 1.5, .1, GLASS, 1); solid(sx * 7, ZF - 7, 4.8, 4.0); }   // guardhouses on the median islands
  B(0, ZF - 7, 2.4, 3.2, 2.4, "#e4dcc6", 0, ROOF); solid(0, ZF - 7, 2.6, 2.6);                                                                       // central kiosk on the median
  for (const sx of [-1, 1]) { B(sx * 15.4, ZF - 9, 3.6, 3.2, 3.2, "#d9d2bd", 0, "#3f4a52"); solid(sx * 15.4, ZF - 9, 3.8, 3.6); }
  sign({ text: "ENTRY", x: 7, y: 8.9, z: ZF + 1.72, w: 4, h: .8, ry: 0, bg: GREEN, fg: "#ffffff" }); sign({ text: "EXIT", x: -7, y: 8.9, z: ZF + 1.72, w: 4, h: .8, ry: 0, bg: "#7a1f1f", fg: "#ffffff" });
  sign({ text: "PEDESTRIANS", x: 22, y: 3.6, z: ZF + .3, w: 3.4, h: .6, ry: 0, bg: GREEN, fg: "#ffffff" });
  for (const x of [20, 24]) B(x, ZF, .9, 3.4, .9, CREAM, 0, GOLD); B(22, ZF, 5, .5, .9, CREAM, 3.2, GOLD);
  B(22, ZF - 2, 2.4, 2.8, 2.4, "#e4dcc6", 0, ROOF); solid(22, ZF - 2, 2.6, 2.6);                                                                      // pedestrian gate guard hut
  pave(22, 100, 4, 28, STONE);
  // security cameras (pole + head) at the gate, corners and the secondary gates
  for (const [cx, cz] of [[-18, 110], [18, 110], [XL + 1, ZF - 2], [XR - 1, ZF - 2], [XL + 1, ZB + 2], [XR - 1, ZB + 2], [-60, -104], [60, -104], [0, -62], [XL + 1, 0], [XR - 1, 0]] as [number, number][]) { C(cx, cz, .06, .08, 4.4, POST, 0, 6, false); B(cx, cz, .3, .3, .6, "#222222", 4.4); B(cx, cz + .3, .12, .12, .12, "#ff3030", 4.55); }
  // zebra crossing + speed signs at the gate
  for (let k = 0; k < 9; k++) S(-5.6 + k * 1.3, 104, .6, 3, LINE, .106);
  sign({ text: "20", x: 10.6, y: 2.6, z: 100, w: 1.1, h: 1.1, ry: Math.PI / 2, bg: "#ffffff", fg: "#c02020", post: true });
  sign({ text: "CAMPUS SPEED LIMIT 30 km/h", x: -12, y: 2.8, z: 70, w: 3.2, h: .8, ry: Math.PI / 2, bg: "#ffffff", fg: "#c02020", post: true });
  // entrance gardens flanking the boulevard behind the gate
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 6; k++) B(sx * (22 + k * 3.4), 106, 3, .35, 1.8, ["#d94b6a", "#e5b343", "#e86a2a", "#c64fa8", "#e5b343", "#d94b6a"][k]!, .12);
    shrubRow(sx > 0 ? 18 : -48, 108.6, 9, 3.4); for (const x of [44, 72]) f.palm(sx * x, 109, 1.05);
  }
  // billboard wall "Knowledge · Innovation · Excellence"
  B(46, ZF - 2, 22, 5.6, .5, "#cfc9b6", 0, "#e8e2d0"); B(46, ZF - 2.3, 21, 4.6, .14, NAVY, .5); B(48, ZF - 2.4, 12, 1.2, .1, "#f2d98a", 2.4);
  sign({ text: "KNOWLEDGE · INNOVATION · EXCELLENCE", x: 48, y: 2.9, z: ZF - 2.45, w: 18, h: 2.4, ry: 0, bg: NAVY, fg: "#f2d98a" });

  // ================================================================ ADMINISTRATION (x -35..35, z -76..-52): central glass tower + wings
  at(0, -22, () => {
    const az = -64, ad = 24, H1 = 21, HT = 33.6;
    for (const s of [-1, 1]) block({ x: s * 23.5, z: az, w: 24, d: ad, fl: 5, style: s < 0 ? "ribbon" : "punched", name: "", noSign: true, noCanopy: true, glass: GLASS });
    block({ x: 0, z: az, w: 22, d: ad, fl: 8, style: "curtain", name: "ADMINISTRATION BLOCK", sub: "VICE-CHANCELLOR'S OFFICE", wall: CREAM, glass: GLASS2, noCanopy: true, noSign: true });
    // rotunda entrance drum in front of the tower with a ring sign band
    C(0, -50, 9.6, 9.6, 7.4, "#e9e2cf", 0, 28); C(0, -50, 9.9, 9.9, .5, GOLD, 7.4, 28); C(0, -50, 9.6, 9.6, 1.6, NAVY, 5.2, 28); C(0, -50, 8.2, 8.2, .3, "#2a2d31", 7.9, 28);
    solid(0, -50, 19, 19); doorAt(0, -40.3, 5, 3.6); pave(0, -37, 9, 6, STONE, .16); reg("admin", 0, -36);
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI + Math.PI / 2; if (Math.abs(Math.cos(a)) > .98) continue; C(Math.cos(a) * 10.4, -50 + Math.sin(a) * 10.4, .3, .3, 5.2, "#f4efde", 0, 8); }
    B(0, -59.5, 5.6, 3.6, .2, "#2e7658", .3);
    sign({ text: "OASIS CITY UNIVERSITY", sub: "ADMINISTRATION BLOCK", x: 0, y: 6.3, z: -40.05, w: 12, h: 1.45, ry: 0, bg: NAVY, fg: "#f2d98a" });
    // crest on the tower, vertical fins, rooftop crown
    B(0, -51.6, 5.4, 5.4, .24, GOLD, 22); B(0, -51.5, 4.6, 4.6, .2, NAVY, 22.4); B(0, -51.4, .3, 3.2, .16, GOLD, 23.1); B(0, -51.4, 2.6, .3, .16, GOLD, 24.3);
    B(0, az, 24, 1.2, ad + 2, "#dedacb", HT); B(0, az, 12, 3, 12, "#2c7a58", HT + 1.2); C(0, az, 4, 5.2, 3.2, GLASS, HT + 1.2, 18); C(0, az, .2, .2, 5, GOLD, HT + 4.4, 6);
    for (const s of [-1, 1]) { B(s * 9.4, az + 12.15, .5, 8, .7, WHITE, 25.6); B(s * 23.5, az, 25, .8, 25, GREEN, H1); }
    for (let k = 0; k < 7; k++) B(-30 + k * 10, az + 12.2, .3, 3, .3, GOLD, 0);
    f.flag(-16, -41, 14); f.flag(16, -41, 14); f.flag(-34, -41, 11); f.flag(34, -41, 11);
    pave(0, -41, 36, 4, STONE, .16); pave(0, -45, 22, 6, STONE, .16);
    forecourt(-24, -52, 22); forecourt(24, -52, 22);
    for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) f.palm(sx * (16 + k * 14), -44.5, 1);
    sign({ text: "REGISTRY · BURSARY · ADMISSIONS", x: -23.5, y: 22.4, z: az + 12.4, w: 20, h: 1.2, ry: 0, bg: DGREEN, fg: "#f2d98a" });
    sign({ text: "ACADEMIC AFFAIRS · STUDENT AFFAIRS", x: 23.5, y: 22.4, z: az + 12.4, w: 22, h: 1.2, ry: 0, bg: DGREEN, fg: "#f2d98a" });
  });
  // ================================================================ FACULTIES (west of the boulevard)
  // Engineering (fins) with a workshop annex
  at(-32, -22, () => { const o = block({ x: -108, z: -64, w: 44, d: 24, fl: 5, style: "fins", id: "engineering", name: "FACULTY OF ENGINEERING", sub: "CIVIL · MECHANICAL · ELECTRICAL · COMPUTER", glass: GLASS2, wall: "#e6e0cd" }); forecourt(-108, -52, 44);
    B(-130, -66, 14, 7, 20, "#dcd6c2", 0, ROOF); f.gable(-130, -66, 14, 20, 2.4, "#8a9096", 7, .3); for (let k = 0; k < 3; k++) B(-130 + (k - 1) * 4, -55.9, 3, 4.6, .1, "#3d5a4a", 0); solid(-130, -66, 15, 21);
    sign({ text: "ENGINEERING WORKSHOPS", x: -130, y: 7.6, z: -55.8, w: 10, h: .9, ry: 0, bg: DGREEN, fg: "#f2d98a" }); void o; });
  // Sciences (punched) with a rooftop observatory dome and lab wing
  at(-19, -22, () => { block({ x: -64, z: -64, w: 40, d: 24, fl: 4, style: "punched", id: "sciences", name: "FACULTY OF SCIENCES", sub: "PHYSICS · CHEMISTRY · BIOLOGY · MATHEMATICS", glass: GLASS, wall: "#efe7cf" }); forecourt(-64, -52, 40);
    C(-52, -64, 3.2, 3.2, 2.2, "#e8e2d0", 16.8 + 1, 16); C(-52, -64, 3, .4, 2.6, "#cfd5d9", 19, 16); B(-80, -64, 6, 3, 10, GLASSG, 16.8 + .5); });
  // Arts & Humanities (terrace: stepped balconies)
  at(-55, -22, () => { block({ x: -152, z: -64, w: 40, d: 24, fl: 4, style: "terrace", id: "arts", name: "FACULTY OF ARTS & HUMANITIES", sub: "LANGUAGES · HISTORY · PHILOSOPHY", wall: "#f0e4cc", glass: GLASS }); forecourt(-152, -52, 40); });
  // Social Sciences (twin wings with a glass bridge)
  at(0, -12, () => { const z = 0;
    block({ x: -213, z, w: 22, d: 24, fl: 4, style: "ribbon", name: "", noSign: true, noCanopy: true });
    block({ x: -183, z, w: 22, d: 24, fl: 4, style: "ribbon", id: "social", name: "FACULTY OF SOCIAL SCIENCES", sub: "ECONOMICS · POLITICS · SOCIOLOGY · PSYCHOLOGY", door: -5, wall: "#e8dfc6" });
    B(-198, z + 1, 8, 3.2, 8, GLASSG, 8.4); B(-198, z + 1, 8.4, .4, 8.4, GREEN, 11.6); forecourt(-198, 12, 52); });
  // Law (classical colonnade + pediment) with a moot-court drum
  at(-32, -12, () => { block({ x: -108, z: 0, w: 34, d: 24, fl: 3, style: "classic", id: "law", name: "FACULTY OF LAW", sub: "LECTURE HALLS · MOOT COURT", wall: "#f1ecdd", glass: GLASS2, noCanopy: true, door: 0 }); forecourt(-108, 12, 34);
    C(-86, -4, 6.5, 6.5, 6, "#e6dfcc", 0, 18); C(-86, -4, 6.8, 6.8, .5, GOLD, 6, 18); C(-86, -4, 5.4, 4, 1.8, ROOF, 6.5, 18); solid(-86, -4, 13.4, 13.4);
    sign({ text: "MOOT COURT", x: -86, y: 3.4, z: 2.7, w: 6, h: .8, ry: 0, bg: DGREEN, fg: "#f2d98a" }); });
  // Management Sciences (slim tower with fins)
  at(-19, -12, () => { block({ x: -64, z: 0, w: 32, d: 22, fl: 7, style: "curtain", id: "management", name: "FACULTY OF MANAGEMENT SCIENCES", sub: "BUSINESS · ACCOUNTING · BANKING · MARKETING", glass: GLASS2, wall: "#e9e2cd" }); forecourt(-64, 11, 32); });
  // ================================================================ EAST OF THE BOULEVARD
  // Medicine & Health Sciences with simulation wing and helipad cross
  at(6, -22, () => { block({ x: 64, z: -64, w: 44, d: 24, fl: 5, style: "curtain", id: "medicine", name: "FACULTY OF MEDICINE & HEALTH SCIENCES", sub: "ANATOMY · NURSING · SIMULATION", glass: GLASSG, wall: "#eef0e8" }); forecourt(64, -52, 44);
    B(64, -39.9, 5, 1.6, .2, "#d8323a", 0.4 + 5.6); B(64, -39.9, 1.6, 5, .2, "#d8323a", 3.4 + 0 + 1.9); B(40, -64, 6, 3.2, 14, "#f4f6f2", 0); B(40, -57.1, 5.2, 1.6, .1, GLASS, 1); solid(40, -64, 6.4, 14.6); });
  // Library: rotunda with ring of columns + reading wing
  at(4, -12, () => { const lx = 36, lz = 0;
    block({ x: lx + 4, z: lz, w: 38, d: 24, fl: 4, style: "ribbon", name: "", noSign: true, noCanopy: true, wall: "#ece6d4", glass: GLASS2 });
    C(lx - 10, lz + 4, 11.5, 11.5, 15, "#d9e6ea", 0, 32); C(lx - 10, lz + 4, 11.9, 11.9, .5, WHITE, 15, 32); C(lx - 10, lz + 4, 11.9, 11.9, .5, GREEN, 15.5, 32);
    for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2; C(lx - 10 + Math.cos(a) * 11.7, lz + 4 + Math.sin(a) * 11.7, .17, .17, 15, WHITE, 0, 5); }
    for (let k = 1; k < 4; k++) C(lx - 10, lz + 4, 11.95, 11.95, .4, WHITE, k * 3.75, 32);
    C(lx - 10, lz + 4, 10, 4, 3.4, GLASS, 16, 28); C(lx - 10, lz + 4, 4, .3, .5, GOLD, 19.4, 12);
    solid(lx - 10, lz + 4, 24, 24);
    B(lx - 10, lz + 17, 7, .4, 7, WHITE, 4.5); for (const sx of [-1, 1]) C(lx - 10 + sx * 3, lz + 19, .24, .24, 4.5, WHITE, 0, 8); pave(lx - 10, lz + 21, 8, 12, STONE); doorAt(lx - 10, lz + 15.5, 4.6, 3.6); reg("library", lx - 10, lz + 23);
    sign({ text: "UNIVERSITY LIBRARY", sub: "READING · RESEARCH · KNOWLEDGE", x: lx - 10, y: 17.5, z: lz + 4 + 11.8, w: 18, h: 2.2, ry: 0, bg: DGREEN, fg: "#f2d98a" });
    forecourt(lx - 6, 12, 44); });
  // Research & Innovation Centre
  at(10, -12, () => { block({ x: 74, z: 0, w: 26, d: 24, fl: 3, style: "fins", id: "research", name: "RESEARCH & INNOVATION CENTRE", sub: "LABS · INCUBATOR", glass: GLASS2, wall: "#efe9d6" }); });
  // Auditorium: wide drum + dome + portico (convocation hall)
  at(40, -12, () => { const ax = 36, az = 40;
    C(ax, az, 19, 19, 11, "#ece6d4", 0, 36); C(ax, az, 19.4, 19.4, .8, GOLD, 11, 36); C(ax, az, 19.2, 19.2, .6, GREEN, 11.8, 36); C(ax, az, 17, 6, 5.4, "#9aa3a8", 12.4, 36); C(ax, az, 6, .3, 1.6, "#cfd5d9", 17.8, 24); C(ax, az, .15, .15, 3, GOLD, 19.2, 6);
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; B(ax + Math.cos(a) * 19.1, az + Math.sin(a) * 19.1, .5, 9.4, .5, WHITE, .8); }
    B(ax, az + 17, 22, .6, 7.5, "#e9e2cf", 9.5); B(ax, az + 17.8, 22.4, .2, 7.8, GREEN, 10.1); for (let k = -4; k <= 4; k++) C(ax + k * 2.4, az + 20.4, .42, .4, 9.5, "#f4efde", .3, 10); B(ax, az + 18.4, 24, .4, 5, STONE, 0, "#e8e2d0");
    for (let k = 0; k < 4; k++) B(ax, az + 22.4 + k * .6, 12 - k * .8, .2, 1.2, "#cfc9b6", k * .15);
    solid(ax, az, 40, 38); pave(ax, az + 28, 22, 10, STONE, .16); doorAt(ax, az + 19.2, 5, 4.2); reg("auditorium", ax, az + 31);
    sign({ text: "UNIVERSITY AUDITORIUM", sub: "CONVOCATION HALL", x: ax, y: 12.4, z: az + 21.1, w: 20, h: 2.2, ry: 0, bg: NAVY, fg: "#f2d98a" }); });
  // Lecture theatres (two stepped drums)
  for (const [lx, lz, nm, lid] of [[30, 28, "LECTURE THEATRE A", "lecture-a"], [76, 70, "LECTURE THEATRE B", "lecture-b"]] as [number, number, string, string][]) {
    doorAt(lx, lz + 13.5, 2.8, 2.7); pave(lx, lz + 17, 8, 6, STONE); reg(lid, lx, lz + 18.5);
    C(lx, lz, 11.5, 11.5, 9, "#ebe5d2", 0, 28); C(lx, lz, 11.9, 11.9, .5, GREEN, 9, 28); C(lx, lz, 10, 7, 2.8, "#9aa3a8", 9.5, 28); C(lx, lz, 7, 3, 1.2, "#cfd5d9", 12.3, 20);
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; B(lx + Math.cos(a) * 11.6, lz + Math.sin(a) * 11.6, 1.8, 5.6, .1, GLASS, 1.4); }
    B(lx, lz + 11.8, 9, 3.8, 3.2, "#e6dfcc", 0, ROOF); B(lx, lz + 13.4, 5, 3, .12, GLASS, .4); B(lx, lz + 14, 10, .3, 3, WHITE, 3.8);
    solid(lx, lz, 24, 24);
    sign({ text: nm, sub: "SEATING 800", x: lx, y: 4.8, z: lz + 13.5, w: 8.5, h: 1.1, ry: 0, bg: DGREEN, fg: "#f2d98a" }); }
  // Student Centre: low glass pavilion with pergolas, food outlets, store, rooftop deck
  { const sx = 34, sz = 66; doorAt(sx, sz + 11.2, 5.6, 3.8); reg("student-centre", sx, sz + 21.5);
    B(sx, sz, 40, 9, 22, "#f0e8d2", 0, ROOF); solid(sx, sz, 41, 23);
    B(sx, sz + 11.06, 34, 7.4, .12, GLASS, .6); for (let i = 0; i <= 10; i++) B(sx - 17 + i * 3.4, sz + 11.12, .16, 7.4, .14, GREEN, .6);
    B(sx, sz, 41, .6, 23, WHITE, 9, "#cfc7b3"); for (const k of [-1, 1]) { B(sx, sz + k * 11.2, 41, 1, .3, GREEN, 9.6); B(sx + k * 20.4, sz, .3, 1, 23, GREEN, 9.6); }   // roof deck with green parapet
    for (let k = 0; k < 11; k++) B(sx - 18 + k * 3.6, sz + 13.8, .14, 4.8, .14, WHITE, 0);
    for (let k = 0; k < 12; k++) B(sx, sz + 13.8 + k * 0 - 0, 40, .14, .3, WHITE, 4.8);
    B(sx, sz + 14, 40, .1, 5, "#2e7658", 4.9); for (let k = 0; k < 9; k++) B(sx - 16 + k * 4, sz + 14, .1, .12, 5, WHITE, 5.0);
    B(sx - 12, sz + 17.6, 3, 2.2, 2.2, "#e8602a", 0, ROOF); B(sx, sz + 17.6, 3, 2.2, 2.2, "#d4a72a", 0, ROOF); B(sx + 12, sz + 17.6, 3, 2.2, 2.2, "#3a8f6a", 0, ROOF);
    for (const dx of [-12, 0, 12]) { B(sx + dx, sz + 17.6, 4.6, .16, 3.6, WHITE, 2.4); solid(sx + dx, sz + 17.6, 3.4, 3.4); }
    for (const dx of [-14, -2, 10]) B(sx + dx, sz - 3, 5, 1.1, 9, HEDGE, 9.6); B(sx + 2, sz + 4, 22, .3, 6, "#9fd6b8", 9.6);   // rooftop gardens + glass pavilion deck
    pave(sx, sz + 24, 30, 10, STONE, .16); for (let k = 0; k < 4; k++) { bench(sx - 10 + k * 7, sz + 27.4); }
    sign({ text: "STUDENT CENTRE", sub: "SUG · CAFETERIA · STORE", x: sx, y: 10.8, z: sz + 11.1, w: 18, h: 2.0, ry: 0, bg: GREEN, fg: "#f2d98a" });
    sign({ text: "CAFETERIA", x: sx - 12, y: 3.6, z: sz + 19, w: 3.8, h: .6, ry: 0, bg: DGREEN, fg: "#f2d98a" }); sign({ text: "FOOD COURT", x: sx, y: 3.6, z: sz + 19, w: 3.8, h: .6, ry: 0, bg: DGREEN, fg: "#f2d98a" }); sign({ text: "CONVENIENCE STORE", x: sx + 12, y: 3.6, z: sz + 19, w: 4.2, h: .6, ry: 0, bg: DGREEN, fg: "#f2d98a" }); }
  // student plaza + gazebo garden between the theatres
  pave(49.5, 50, 12, 76, STONE, .1);                                                              // north-south student walk between the theatres and the auditorium
  { const gx = -226, gz = 40; C(gx, gz, 5.4, 5.4, .3, STONE, 0, 12); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; C(gx + Math.cos(a) * 4.6, gz + Math.sin(a) * 4.6, .15, .15, 3.4, WHITE, .3, 6); } C(gx, gz, 5.8, .6, 1.8, "#8d6b42", 3.7, 12); solid(gx, gz, 11, 11); pave(gx + 14, gz, 20, 3.4); }

  // ================================================================ PARKING (east front, z 95..112): visitors, management, motorcycles, buses
  const bays = (x0: number, z0: number, n: number, pitch: number, len: number, col = LINE) => { for (let k = 0; k <= n; k++) S(x0 + k * pitch, z0, .1, len, col, .11); };
  const cars: [number, number, number, number, string, string?][] = [];
  const lotArea = (x: number, z: number, w: number, d: number) => { road(x, z, w, d, .09); B(x, z - d / 2, w + .4, .2, .3, KERB, 0); B(x, z + d / 2, w + .4, .2, .3, KERB, 0); };
  lotArea(30, 103.5, 36, 17); bays(12.2, 98, 13, 2.6, 5); bays(12.2, 109, 13, 2.6, 5);        // visitors
  lotArea(52, 103.5, 9, 17); bays(47.5, 98, 3, 2.6, 5, "#e3a82c"); bays(47.5, 109, 3, 2.6, 5, "#e3a82c");   // management / VIP
  lotArea(66, 103.5, 14, 17); for (let k = 0; k < 7; k++) { B(59.5 + k * 1.8, 98, .5, .5, 1.5, "#2a2d31", .12); B(59.5 + k * 1.8, 98, .4, .5, 1.3, "#c9cdd1", .5); }   // motorcycles
  lotArea(80, 103.5, 15, 17); for (const z of [98, 109]) { B(79, z, 11, 3, 2.6, "#f4f4ee", .2, "#d4d8da"); B(79, z - 1.3, 10.6, .8, .1, "#2a3a40", 1.5); B(79, z, 11.2, .3, 2.7, GREEN, .9); } solid(79, 98, 11.4, 3); solid(79, 109, 11.4, 3);    // university buses
  for (let k = 0; k < 4; k++) B(75 + k * 4.2, 103.5, .1, .1, 5, "#3a3d42", .12);
  sign({ text: "VISITOR PARKING", x: 14, y: 3.2, z: 88.5, w: 4.2, h: .9, ry: 0, bg: "#1f4f8a", fg: "#fff", post: true });
  sign({ text: "VC & MANAGEMENT", x: 47, y: 3.2, z: 88.5, w: 4.4, h: .9, ry: 0, bg: DGREEN, fg: "#f2d98a", post: true });
  sign({ text: "MOTORCYCLES", x: 60, y: 3.0, z: 88.5, w: 3.4, h: .8, ry: 0, bg: "#444b52", fg: "#fff", post: true });
  sign({ text: "BUS PARK · DROP-OFF", x: 74, y: 3.2, z: 88.5, w: 4.4, h: .9, ry: 0, bg: "#1f4f8a", fg: "#fff", post: true });
  for (const z of [95, 112]) for (let k = 0; k < 3; k++) f.palm(18 + k * 14, z, .9);
  const E: [number, number, number, number, string, string?][] = [
    [0, 98, 3, 0, "#d9d6d0"], [1, 98, 4, 0, "#1d2230"], [2, 98, 5, 0, "#7e1b24"], [3, 98, 7, 0, "#d3d6d8"], [4, 98, 9, 0, "#37506b"], [5, 98, 11, 0, "#101214"],
    [0, 109, 1, 1, "#7e8388"], [1, 109, 3, 1, "#d9d6d0"], [2, 109, 6, 1, "#2f4f6a"], [3, 109, 8, 1, "#d3d6d8"], [4, 109, 10, 1, "#7e1b24"], [5, 109, 12, 1, "#f2f4f5"],
    [6, 98, 1, 0, "#101214", GOLD], [6, 109, 2, 1, "#101214", GOLD]];
  const bx = (g: number, k: number) => g === 6 ? 48.8 + 2.6 * k : 12.2 + 1.3 + 2.6 * k;
  for (const [, z, k, t, col, st] of E) cars.push(st === undefined ? [bx(0, k), z, 0, t, col] : [bx(0, k), z, 0, t, col, st]);
  for (const [x, z, , t, col, st] of cars) f.car(x, z, t ? Math.PI : 0, col, st);

  // ================================================================ SPORTS COMPLEX (west front)
  { const cx = -80, cz = 68;                                                                    // athletics track + football pitch (long axis along x)
    S(cx, cz, 96, 68, "#a8503a", .1); RAISED.push([cx, cz, 48, 34, .1]);
    S(cx, cz, 82, 54, "#4f9a45", .11);
    for (let k = 0; k < 9; k++) S(cx - 36 + k * 9, cz, 4.5, 54, "#58a64c", .112);
    S(cx, cz, .2, 54, LINE, .115); S(cx, cz - 27, 82, .2, LINE, .115); S(cx, cz + 27, 82, .2, LINE, .115); S(cx - 41, cz, .2, 54, LINE, .115); S(cx + 41, cz, .2, 54, LINE, .115);
    for (const sx of [-1, 1]) { S(cx + sx * 36, cz, .2, 30, LINE, .115); S(cx + sx * 33, cz, 6, .2, LINE, .115); S(cx + sx * 38.5, cz - 15, 5, .2, LINE, .115); S(cx + sx * 38.5, cz + 15, 5, .2, LINE, .115); C(cx, cz, 5, 5, .01, LINE, .113, 24); B(cx + sx * 41, cz, .3, 2.4, 7.4, WHITE, 0); }
    for (let k = 0; k < 6; k++) { S(cx, cz - 31 + k * 0, 96 - 2 * k, .12, "#f2e2d8", .113); }
    // main stand (north, with changing rooms + sports admin) and south stand
    B(cx, 28.6, 70, 6, 4, "#e6dfcc", 0, ROOF); B(cx, 30.8, 70, 1.2, .1, "#2a3a40", 1.4); B(cx, 28.6, 72, .6, 6, GREEN, 6); for (let k = 0; k < 5; k++) B(cx, 31.4 + k * .8, 66 - k * 3, .5, .8, k % 2 ? "#cfd5d9" : "#8aa0b8", k * .45 + 0);
    B(cx, 28.4, 70, .4, 7, "#cfd5d9", 6.5); for (let k = 0; k < 8; k++) C(cx - 30 + k * 8.6, 25.4, .12, .12, 6.5, "#8b939a", 0, 6, false); solid(cx, 28.6, 72, 7);
    doorAt(cx, 26.5, 5, 3.2, -1); pave(cx, 22, 10, 7, STONE); reg("sports-pavilion", cx, 21.5);
    sign({ text: "PAVILION ENTRANCE", x: cx, y: 4.3, z: 26.3, w: 8, h: .8, ry: Math.PI, bg: GREEN, fg: "#fff" });
    sign({ text: "SPORTS COMPLEX", sub: "SPORTS ADMINISTRATION · CHANGING ROOMS", x: cx, y: 7.4, z: 31.9, w: 22, h: 1.6, ry: 0, bg: GREEN, fg: "#f2d98a" });
    for (let k = 0; k < 6; k++) B(cx, 105 + k * .5 - 0.5, 46 - k * 3, .5, .8, k % 2 ? "#cfd5d9" : "#8aa0b8", k * .42); solid(cx, 106.5, 48, 4);
    B(cx, 103.2, 50, .5, 3, "#8aa0b8", 0); B(cx, 108, 50, 3.5, .5, "#c5ccd1", 2.4);
    // floodlight masts + perimeter fence
    for (const [x, z] of [[cx - 50, 30], [cx + 50, 30], [cx - 50, 106], [cx + 50, 106]] as [number, number][]) { C(x, z, .22, .3, 18, "#8b939a", 0, 8, false); B(x, z, 2.6, 1.6, .5, "#f6ecc8", 18); }
    UNI_LAMPS.push([cx - 50, 30], [cx + 50, 30], [cx - 50, 106], [cx + 50, 106]);
    for (let x = cx - 49; x <= cx + 49; x += 7) { B(x, 33.8, .1, 1.5, .1, POST, 0); B(x, 102.6, .1, 1.5, .1, POST, 0); }
    sign({ text: "FOOTBALL PITCH · RUNNING TRACK", x: cx + 20, y: 2.6, z: 34, w: 9, h: .9, ry: 0, bg: GREEN, fg: "#fff", post: true });
    for (const z of [38, 98]) for (let k = 0; k < 3; k++) f.palm(cx - 50 + k * 50, z + (z < 60 ? -3.4 : 7.4), .9); }
  // sports hall (barrel roof) + gym + student parking (west column)
  at(-20, 0, () => { block({ x: -156, z: 42, w: 34, d: 28, fl: 2, fh: 6.2, style: "fins", id: "sports-hall", name: "INDOOR SPORTS HALL", sub: "COURTS · EVENTS", glass: GLASS2, wall: "#e6e0cd", noCanopy: true, roofCol: ROOF });
    f.gable(-156, 42, 34, 28, 4.2, "#9aa3a8", 12.4, .3);
    block({ x: -156, z: 72, w: 34, d: 18, fl: 3, style: "ribbon", id: "gym", name: "UNIVERSITY GYMNASIUM", sub: "FITNESS · WELLNESS", glass: GLASS, wall: "#eceadb" });
    road(-156, 98, 36, 26, .09); B(-156, 85, 36.4, .2, .3, KERB, 0); B(-156, 111, 36.4, .2, .3, KERB, 0);
    for (let k = 0; k <= 13; k++) { S(-172 + k * 2.6, 92, .1, 5, LINE, .11); S(-172 + k * 2.6, 106, .1, 5, LINE, .11); }
    sign({ text: "STUDENT PARKING", x: -140, y: 3.2, z: 84.5, w: 4.2, h: .9, ry: 0, bg: "#1f4f8a", fg: "#fff", post: true });
    const sc: [number, number, number, string][] = [[-171, 92, 0, "#d3d6d8"], [-166, 92, 0, "#37506b"], [-163, 92, 0, "#7e1b24"], [-158, 92, 0, "#d9d6d0"], [-150, 92, 0, "#1d2230"], [-146, 92, 0, "#d3d6d8"], [-171, 106, Math.PI, "#7e8388"], [-166, 106, Math.PI, "#d9d6d0"], [-160, 106, Math.PI, "#2f4f6a"], [-155, 106, Math.PI, "#d3d6d8"], [-148, 106, Math.PI, "#7e1b24"]];
    for (const [x, z, t, c] of sc) f.car(x, z, t, c);
    for (let k = 0; k < 3; k++) f.palm(-170 + k * 16, 113, .9); });
  // outdoor courts strip next to the boulevard: tennis, volleyball, basketball
  { const cx = -22.5;
    const court = (z0: number, w: number, d: number, col: string, mid: "v" | "h") => { S(cx, z0 + d / 2, w + 3, d + 3, "#5a5e62", .1); S(cx, z0 + d / 2, w, d, col, .11); S(cx, z0 + d / 2, w - .4, .12, LINE, .112); S(cx, z0 + d / 2, .12, d - .4, LINE, .112); if (mid === "h") B(cx, z0 + d / 2, w, 1, .08, "#e8e8e8", 0); else B(cx, z0 + d / 2, .08, 1, d, "#e8e8e8", 0); for (const s of [-1, 1]) { B(cx + s * (w / 2 + 1.4), z0 + d / 2, .1, 3.2, d + 3, "#3a3d42", 0); } solid(cx, z0 + d / 2, w + 3, d + 3); };
    court(30, 10.97, 23.77, "#3f7fb8", "h"); court(58, 9, 18, "#d9a24a", "h"); court(80, 15, 28, "#2f6fbf", "v");
    for (const z of [82, 108]) { C(cx, z, .08, .08, 3, "#dddddd", 0, 6, false); }
    for (const z of [33, 56, 61, 77, 85, 107]) { lamp(cx + 9, z); }
    sign({ text: "TENNIS", x: cx, y: 3.4, z: 29, w: 3, h: .6, ry: 0, bg: "#444b52", fg: "#fff", post: true }); sign({ text: "VOLLEYBALL", x: cx, y: 3.4, z: 56, w: 3.6, h: .6, ry: 0, bg: "#444b52", fg: "#fff", post: true }); sign({ text: "BASKETBALL", x: cx, y: 3.4, z: 79, w: 3.6, h: .6, ry: 0, bg: "#444b52", fg: "#fff", post: true });
    for (const x of [-95, -90]) bench(x, 33); }

  // ================================================================ RESIDENTIAL SECTION (rear band) + service
  { const hz = -126;
    const hostel = (id: string, x: number, name: string, wall: string, bal: string) => {
      block({ x, z: hz, w: 40, d: 20, fl: 5, fh: 3.8, style: "punched", id, name, sub: "STUDENT ACCOMMODATION", wall, glass: GLASS });
      for (let k = 1; k < 5; k++) for (let i = 0; i < 6; i++) B(x - 15 + i * 6, hz + 10.9, 3.2, .16, 1.4, bal, k * 3.8 + .1);
    };
    hostel("male-hostel", -68, "MALE HOSTEL", "#e9dfc4", "#6d8a73"); hostel("female-hostel", 68, "FEMALE HOSTEL", "#f0e1d4", "#c98a8a");
    block({ x: 0, z: hz, w: 40, d: 20, fl: 3, style: "ribbon", id: "hostel-reception", name: "HOSTEL RECEPTION", sub: "COMMON ROOMS · LAUNDRY", wall: "#efe8d6", glass: GLASSG });
    // between the blocks: hostel parking with a laundry house behind it
    for (const sx of [-1, 1]) { road(sx * 34, -123, 24, 14); for (let k = 0; k <= 9; k++) S(sx * 34 - 12 + k * 2.6, -123, .1, 5, LINE, .11);
      B(sx * 34, -134, 12, 4, 5, "#dcd6c2", 0, ROOF); solid(sx * 34, -134, 13, 6); sign({ text: "LAUNDRY", x: sx * 34, y: 3.6, z: -131.4, w: 4, h: .6, ry: 0, bg: DGREEN, fg: "#f2d98a" });
      f.car(sx * 34 - 6, -121, 0, sx < 0 ? "#d3d6d8" : "#37506b"); f.car(sx * 34 + 3, -126, Math.PI, sx < 0 ? "#7e8388" : "#7e1b24"); }
    sign({ text: "HOSTEL PARKING", x: -34, y: 3, z: -114.5, w: 3.6, h: .8, ry: 0, bg: "#1f4f8a", fg: "#fff", post: true });
    for (const sx of [-1, 1]) B(-104 + sx * 5.5, -106, 1.6, 4.6, 1.6, CREAM, 0, GOLD);
    B(-104, -106, 12, .6, 1.2, GREEN, 4.6); sign({ text: "HOSTEL SECURITY GATE", x: -104, y: 5.3, z: -105.3, w: 9, h: .9, ry: 0, bg: DGREEN, fg: "#f2d98a" });
    B(-96, -101, 3.2, 3, 3.2, "#e4dcc6", 0, ROOF); solid(-96, -101, 3.6, 3.6); solid(-109.5, -106, 2.4, 2.4); solid(-98.5, -106, 2.4, 2.4);
    for (let x = -88; x <= 88; x += 44) f.palm(x, -112, .95);
    at(-30, -23, () => { road(-136, -100, 62, 18); B(-136, -109, 62.4, .2, .3, KERB, 0); B(-136, -91, 62.4, .2, .3, KERB, 0); for (let k = 0; k <= 22; k++) S(-166 + k * 2.6, -100, .1, 5, LINE, .11); S(-136, -100, 62, .12, LINE, .11);
      sign({ text: "ACADEMIC STAFF PARKING", x: -106, y: 3.2, z: -88, w: 5, h: .9, ry: 0, bg: "#1f4f8a", fg: "#fff", post: true });
      for (let k = 0; k < 9; k++) f.car(-163 + k * 4.2, -97 + (k % 2) * 6, k % 2 ? Math.PI : 0, ["#d3d6d8", "#37506b", "#101214", "#d9d6d0", "#7e1b24", "#1d2230", "#7e8388", "#2f4f6a", "#f2f4f5"][k]!); });
    at(-5, -24, () => { block({ x: -100, z: -108, w: 22, d: 10, fl: 1, fh: 5, style: "ribbon", id: "maintenance", name: "MAINTENANCE & ESTATES", glass: GLASS, wall: "#dcd6c2", noCanopy: true }); C(-86, -106, 2.2, 2.2, 6, "#cfd5d9", 0, 14); C(-80, -106, 2.2, 2.2, 6, "#cfd5d9", 0, 14); solid(-83, -106, 8, 4); }); }
  // ================================================================ PATHWAYS, plazas, gardens, benches, signs
  pave(-120, -56, 220, 6, STONE); pave(-25, -56, 30, 6, STONE); pave(60, -56, 60, 6, STONE);
  pave(-120, -30, 210, 4, STONE); pave(60, -30, 70, 4, STONE);
  for (const x of [-173, -110, -35, 67]) pave(x, -14, 4, 60, STONE);
  for (const x of [-173, -110]) pave(x, -80, 4, 40, STONE);
  pave(-120, 3, 130, 4, STONE); pave(-205, 3, 60, 4, STONE);
  pave(-38, -9, 52, 3.4, STONE); pave(-38, -9, 3.4, 40, STONE); pave(-38, -9, 20, 20, "#c9c2ae", .11);
  C(-38, -9, 2.2, 2.2, .5, "#dcd5c0", .1, 16); C(-38, -9, 1.6, 1.6, .15, "#3f9fbe", .6, 16);
  for (const [x, z] of [[-52, -22], [-24, -22], [-52, 4], [-24, 4]] as [number, number][]) f.tree(x, z, .95);
  for (const [x, z] of [[-34, -21], [-42, -21], [-34, 3], [-42, 3], [-228, 20], [-228, 60], [-120, -34], [-60, -34], [40, -34], [80, -34], [20, 8], [-150, 24]] as [number, number][]) bench(x, z);
  pave(-215, 60, 3.4, 90, STONE); pave(-200, 100, 28, 3.4, STONE);
  for (const [x, z] of [[-214, 20], [-224, 78], [-205, 104], [-190, 28]] as [number, number][]) f.tree(x, z, .95);
  for (const z of [-60, 0, 60, 106]) f.palm(SPX - 7, z, .9);
  for (const z of [-60, -2, 62]) f.palm(-14.8 * 1.3, z, 1);
  for (const z of [88, 66, 44]) { f.flag(-16, z, 11); f.flag(16, z, 11); }
  sign({ text: "→ ADMINISTRATION  ↑", x: 12.6, y: 3.4, z: 80, w: 4.8, h: .9, ry: Math.PI / 2, bg: DGREEN, fg: "#f2d98a", post: true });
  sign({ text: "LIBRARY · AUDITORIUM · STUDENT CENTRE", x: 15, y: 3.4, z: 44, w: 6.4, h: 1, ry: Math.PI / 2, bg: DGREEN, fg: "#f2d98a", post: true });
  sign({ text: "SPORTS COMPLEX · HALL · COURTS", x: -15, y: 3.4, z: 44, w: 6.4, h: 1, ry: -Math.PI / 2, bg: DGREEN, fg: "#f2d98a", post: true });
  sign({ text: "HOSTELS ↑  STAFF PARKING ←", x: 11.4, y: 3.4, z: 6, w: 5.6, h: .9, ry: Math.PI / 2, bg: DGREEN, fg: "#f2d98a", post: true });
  sign({ text: "FACULTIES ←  MEDICINE →", x: -11.4, y: 3.4, z: 6, w: 5.6, h: .9, ry: -Math.PI / 2, bg: DGREEN, fg: "#f2d98a", post: true });
  sign({ text: "BUS STOP", x: 17.4, y: 2.8, z: 26, w: 1.8, h: .6, ry: Math.PI / 2, bg: "#1f4f8a", fg: "#fff", post: true });
  B(18.2, 28, 3.8, .22, 1.8, "#c5ccd1", 2.6); for (const dz of [27.2, 28.8]) B(19.8, dz, .1, 2.6, .1, "#77808a", 0); B(18.2, 28, 3.4, .1, 1.4, GREEN, 2.82);
  sign({ text: "DROP-OFF POINT", x: -17.4, y: 2.8, z: 86, w: 3, h: .6, ry: -Math.PI / 2, bg: "#1f4f8a", fg: "#fff", post: true });
  for (const s of UNI_SIGNS) if (s.post) B(s.x, s.z - .12, .18, s.y - s.h / 2, .18, POST, 0);
  for (let x = SPX + 8; x < XR - 8; x += 26) { if (Math.abs(x) < 24) continue; lamp(x, AVE.acad - 7.4); lamp(x + 13, AVE.acad + 7.4); lamp(x, AVE.mid - 7.4); lamp(x + 13, AVE.mid + 7.4); }
  for (let z = -100; z < 110; z += 26) lamp(SPX + 8, z);
  for (let x = SPX + 8; x < XR - 8; x += 26) lamp(x, AVE.rear + 7.4);
  for (let x = 20; x < 90; x += 22) lamp(x, 86.8);
}

// Populate the collision / ground-height / sign / lamp tables at load time (a dry run with a no-op drawing surface), so walking
// and vehicles work no matter when the world geometry is built.
(() => {
  const nop = () => {};
  universityCampus({ box: nop, cyl: nop, slab: nop, gable: nop, tree: nop, palm: nop, car: nop, flag: nop } as GF);
})();
