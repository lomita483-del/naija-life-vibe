import { MC_K } from "./michaelCityMap";
// OASIS CITY MARKET SQUARE: one walled L-shaped commercial compound (the old plot grew into free land between the northern highway and the east street).
// Local frame (landmark "michael-market-square", side S, yaw 0): origin = bounding-box centre (-94.5, 40.5), world = (cx + lx, cz + lz), +lz is SOUTH.
// Main block lx -27.5..27.5, lz -25.5..11.5 ; warehouse wing lx -3.5..27.5, lz 11.5..25.5 (the SW corner of the bounding box is road verge and stays empty).
// North (lz -25.5): gate arch + guard houses. Then entrance plaza, fountain plaza, 20 market stalls in departments, parking strip on the east, and along the
// back (lz -3..11): Shopping Mall (west), Market Administration (centre), Food Court (east). The wing holds two warehouses, loading platforms and trucks.
import type { GF } from "./governmentGeo";
import type { UniSign } from "./universityGeo";

export const MARKET = { W: 55, D: 51, CX: -94.5 * MC_K, CZ: 40.5 * MC_K };
export type MarketStall = { id: string; lx: number; lz: number; dept: string; label: string; col: string };
/** The stall whose counter the player is standing at (within r metres), for the outdoor "browse this stall" prompt. city: centre of the city compound (yaw 0); village: centre of the village compound (rotated 180). */
export function nearestMarketStall(x: number, z: number, city: { cx: number; cz: number } | null, village: { cx: number; cz: number } | null, r = 3.4): { id: string; label: string; dept: string } | null {
  let best: { id: string; label: string; dept: string } | null = null, bd = r;
  for (const st of city ? [...MARKET_STALLS, ...MARKET_ANNEX_STALLS] : MARKET_STALLS) {
    if (city) { const d = Math.hypot(x - (city.cx + st.lx), z - (city.cz + st.lz + 1.6)); if (d < bd) { bd = d; best = { id: st.id, label: st.label, dept: st.dept }; } }
    if (village) { const d = Math.hypot(x - (village.cx - st.lx), z - (village.cz - (st.lz + 1.6))); if (d < bd) { bd = d; best = { id: "V" + st.id, label: st.label, dept: st.dept }; } }
  }
  return best;
}
export const MARKET_SIGNS: UniSign[] = [];
export const MARKET_LAMPS: [number, number][] = [];
/** Plot-local solids [cx, cz, halfX, halfZ]. */
export const MARKET_SOLIDS: [number, number, number, number][] = [];
/** Local door-front points where a visitor stands to enter each building. */
export const MARKET_DOORS = { square: [0, -21.3] as [number, number], admin: [3.5, -.7] as [number, number], mall: [-18.2, -4.4] as [number, number], food: [20.5, .7] as [number, number] };
/** Building footprints in local coordinates [cx, cz, w, d] (used for the enterable part landmarks). */
export const MARKET_BLDG = { admin: [3.5, 6, 16, 10] as [number, number, number, number], mall: [-18.25, 4, 16.5, 14] as [number, number, number, number], food: [20.5, 6.5, 11, 9] as [number, number, number, number] };

const CANOPY = ["#2e9a58", "#e5b934", "#d9382f", "#2f6fd6", "#ef8a2b", "#f1efe6"];
const DEPTS: [string, string, string[]][] = [
  ["Food & groceries", "#4d9a3a", ["Fresh vegetables", "Tomatoes & peppers", "Onions & ginger", "Rice & beans", "Yam & potatoes", "Fruit stall", "Meat & fish", "Palm oil & spices"]],
  ["Household & general", "#8a6a3f", ["Frozen foods", "Kitchen utensils", "Plastics & buckets", "Cleaning supplies"]],
  ["Clothing & fashion", "#c0508a", ["Women's clothing", "Men's clothing"]],
  ["Electronics", "#2f6fd6", ["Mobile phones", "Computers", "Televisions", "Gaming gear", "Phone accessories", "Electrical appliances"]],
];
/** The 20 numbered stalls: west block (12, food + household), two clothing stalls by the fountain, east block (6, electronics). */
export const MARKET_STALLS: MarketStall[] = (() => {
  const out: MarketStall[] = []; let n = 1;
  const add = (lx: number, lz: number, d: number, k: number) => { const dept = DEPTS[d]!; out.push({ id: "S" + String(n).padStart(2, "0"), lx, lz, dept: dept[0], label: dept[2][k % dept[2].length]!, col: CANOPY[(n * 5 + d) % CANOPY.length]! }); n++; };
  const rows = [-17.6, -12.4, -7.2];
  for (const [ri, z] of rows.entries()) for (const [ci, x] of [-24.2, -19.6, -15, -10.4].entries()) { const k = ri * 4 + ci; add(x, z, k < 8 ? 0 : 1, k < 8 ? k : k - 8); }
  add(-5.6, -19.2, 2, 0); add(5.6, -19.2, 2, 1);
  let q = 0; for (const z of rows) for (const x of [10.6, 15.2]) add(x, z, 3, q++);
  return out;
})();
/** West Market Yard (city only): 12 more numbered stalls (S21-S32) spread over the free land west of the main block, generously spaced. */
export const MARKET_ANNEX_STALLS: MarketStall[] = (() => {
  const rows: [number, string, string][][] = [
    [[-56, "Food & groceries", "Garri & beans"], [-48.5, "Food & groceries", "Palm oil & spices"], [-41, "Food & groceries", "Poultry & eggs"], [-33.5, "Food & groceries", "Bread & snacks"]],
    [[-56, "Food & groceries", "Yam & cassava"], [-48.5, "Household & general", "Mats & bedding"], [-41, "Household & general", "Cookware"], [-33.5, "Household & general", "Soap & detergents"]],
    [[-56, "Clothing & fashion", "Ankara & lace"], [-48.5, "Clothing & fashion", "Second-hand wear"], [-41, "Electronics", "Solar & inverters"], [-33.5, "Electronics", "Cables & chargers"]],
  ];
  const zs = [-19, -12.5, -6], out: MarketStall[] = []; let n = 21;
  rows.forEach((r, ri) => r.forEach(([lx, dept, label]) => { out.push({ id: "S" + n, lx, lz: zs[ri]!, dept, label, col: CANOPY[(n + ri) % CANOPY.length]! }); n++; }));
  return out;
})();


const BLUE = "#1f4ea8", NAVY = "#16357a", CREAM = "#efe6d0", CREAM2 = "#d9cfae", WHITE = "#f4f1e6", GLASS = "#4c88b8", GLASS2 = "#2f6490", TEAL = "#1f9a8a", GOLD = "#e5b934",
  PAVE = "#cfc9b8", PAVE2 = "#b9b19c", ASPH = "#3d4146", ASPH2 = "#30343a", LINE = "#f0eee2", LAWN = "#5f9a49", HEDGE = "#356f36", POST = "#3c4248", RED = "#c93a33", WOOD = "#8a6a45", CONC = "#a8aaa8";
export type MarketOut = { signs: UniSign[]; lamps: [number, number][]; solids: [number, number, number, number][] };
export type MarketOpts = { fence?: boolean; title?: string; out?: MarketOut; annex?: boolean };
/** The Village Market Square (same compound, no perimeter fence, drawn rotated 180 degrees so the gate faces south). Local coordinates; see villageMarketData(). */
export const VMARKET: MarketOut = { signs: [], lamps: [], solids: [] };
export const VMARKET_YAW = Math.PI;
const NOOP_GF: GF = { box() {}, cyl() {}, slab() {}, gable() {}, tree() {}, palm() {}, car() {}, flag() {} };
let vmBuilt = false;
/** Signs, lamps and solids of the village market in local coordinates (computed once with a no-op frame so it does not depend on geometry build timing). */
export function villageMarketData(): MarketOut {
  if (!vmBuilt) { vmBuilt = true; marketCompound(NOOP_GF, { fence: false, title: "VILLAGE MARKET SQUARE", out: VMARKET }); }
  return VMARKET;
}
/** Village market solids in world coordinates for centre (cx, cz) (yaw 180: world = centre - local). */
export function villageMarketSolids(cx: number, cz: number): [number, number, number, number][] {
  return villageMarketData().solids.map(([x, z, hx, hz]) => [cx - x, cz - z, hx, hz] as [number, number, number, number]);
}

export function marketCompound(f: GF, opts: MarketOpts = {}) {
  const out: MarketOut = opts.out ?? { signs: MARKET_SIGNS, lamps: MARKET_LAMPS, solids: MARKET_SOLIDS }, fenced = opts.fence !== false, annex = opts.annex === true, title = opts.title ?? "OASIS CITY MARKET SQUARE";
  out.signs.length = 0; out.lamps.length = 0; out.solids.length = 0;
  const solid = (x: number, z: number, hx: number, hz: number) => { out.solids.push([x, z, hx, hz]); };
  const B = (x: number, z: number, w: number, h: number, d: number, col: string, y0 = 0, top?: string) => f.box(x, z, w, h, d, col, y0, top);
  const C = (x: number, z: number, r0: number, r1: number, h: number, col: string, y0 = 0, seg = 8, cap = true) => f.cyl(x, z, r0, r1, h, col, y0, seg, cap);
  const S = (x: number, z: number, w: number, d: number, col: string, y = .02) => f.slab(x, z, w, d, col, y);
  const sign = (x: number, y: number, z: number, w: number, h: number, text: string, bg: string, fg: string, ry = 0, sub?: string) => out.signs.push({ text, ...(sub ? { sub } : {}), x, y, z, w, h, ry, bg, fg });
  const signD = (x: number, y: number, z: number, w: number, h: number, text: string, bg: string, fg: string, sub?: string) => { sign(x, y, z, w, h, text, bg, fg, 0, sub); sign(x, y, z - .06, w, h, text, bg, fg, Math.PI, sub); };
  const lamp = (x: number, z: number) => { out.lamps.push([x, z]); C(x, z, .07, .1, 5, POST, 0, 6, false); B(x, z, .55, .22, .55, "#f6ecc8", 5); };
  const palm = (x: number, z: number, s = 1) => { f.palm(x, z, s); solid(x, z, .35, .35); };
  const bench = (x: number, z: number, alongX = true) => { B(x, z, alongX ? 1.8 : .5, .45, alongX ? .5 : 1.8, WOOD, .1); B(x, z + (alongX ? -.2 : 0), alongX ? 1.8 : .1, .5, alongX ? .1 : 1.8, WOOD, .45); solid(x, z, alongX ? .9 : .3, alongX ? .3 : .9); };
  const cctv = (x: number, z: number, h = 4.4) => { C(x, z, .05, .06, h, POST, 0, 6, false); B(x, z, .34, .24, .55, "#1c1f22", h); };
  const bin = (x: number, z: number, col = "#3a8a4a") => { B(x, z, .7, .9, .7, col, 0); B(x, z, .78, .08, .78, "#222", .9); solid(x, z, .35, .35); };
  const truck = (x: number, z: number, col: string, cab = 1) => {   // box truck along z, cab toward +z when cab = 1
    B(x, z - cab * 1.2, 2.5, 2.7, 4.6, "#eef0f0", .55, "#d9dcdc"); B(x, z + cab * 2.0, 2.4, 1.9, 1.7, col, .55, col); B(x, z + cab * 2.0, 2.45, .7, .1, GLASS2, 1.6);
    for (const s of [-1, 1]) for (const dz of [-2.2, -.2, 2]) B(x + s * 1.2, z + dz * cab, .3, .8, .8, "#15171a", 0);
    solid(x, z, 1.4, 3.6);
  };
  const bike = (x: number, z: number, col: string) => { B(x, z, .45, .9, 1.7, col, .15); B(x, z + .55, .5, .1, .4, "#111", 1.0); solid(x, z, .3, .8); };
  const fence = (x0: number, z0: number, x1: number, z1: number) => {
    if (!fenced) return;
    const L = Math.hypot(x1 - x0, z1 - z0), alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0), n = Math.max(1, Math.round(L / 3.5)), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    B(mx, mz, alongX ? L : .4, .6, alongX ? .4 : L, CREAM, 0); B(mx, mz, alongX ? L : .1, .1, alongX ? .1 : L, BLUE, 1.75); B(mx, mz, alongX ? L : .1, .1, alongX ? .1 : L, BLUE, .8);
    const bars = Math.round(L / .8); for (let i = 0; i <= bars; i++) { const t = i / bars; B(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, .06, 1.1, .06, "#2a62c9", .62); }
    for (let i = 0; i <= n; i++) { const t = i / n, px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t; B(px, pz, .55, 2.0, .55, CREAM, 0); B(px, pz, .62, .24, .62, BLUE, 2.0); }
    solid(mx, mz, alongX ? L / 2 : .3, alongX ? .3 : L / 2);
  };

  // ================================================================ GROUND
  S(0, -7, 55, 37, PAVE, .03);                                             // main block paving
  S(0, 18.5, 31, 14, ASPH, .04); S(-12, 5, 31, 13, PAVE2, .035);            // wing yard (asphalt) / mall forecourt tone
  S(24, 4, 7, 15, ASPH, .05); S(24, -12, 7, 20, ASPH, .05);                 // east service drive and parking strip
  S(0, -22, 12, 7, ASPH, .05);                                              // vehicle lane from the gate
  S(0, -9, 14, 14, "#dcd5c2", .06);                                         // fountain plaza
  for (let i = 0; i < 6; i++) B(-3.5 + i * 1.4, -24.4, .7, .02, 1.6, LINE, .07);   // zebra at the gate
  B(24, 2, .15, .02, 22, LINE, .07);
  // lawn strips and flowerbeds along the north fence
  for (const [x, w] of [[-22, 10], [22, 10]] as [number, number][]) { B(x, -24.2, w, .45, 1.5, HEDGE, 0); for (let i = 0; i < 6; i++) B(x - w / 2 + 1 + i * (w - 2) / 5, -24.2, .5, .22, .5, i % 2 ? "#f0d34a" : "#e0653f", .45); }

  // ================================================================ PERIMETER + GATE
  fence(-27.4, -25.3, -17.5, -25.3); fence(-14.5, -25.3, -5.6, -25.3); fence(5.6, -25.3, 14.5, -25.3); fence(17.5, -25.3, 27.4, -25.3);
  if (annex) { fence(-27.4, 4.4, -27.4, 11.4); fence(-61.4, -25.3, -27.4, -25.3); fence(-61.4, -25.3, -61.4, 4.4); fence(-61.4, 4.4, -27.4, 4.4); } else fence(-27.4, -25.3, -27.4, 11.4);
  fence(27.4, -25.3, 27.4, 11.4);
  fence(-27.4, 11.4, -3.6, 11.4); fence(-3.6, 11.4, -3.6, 25.3); fence(-3.6, 25.3, 27.4, 25.3);
  for (const x of [-5.6, 5.6]) { B(x, -25.3, 1.7, 5.4, 1.7, CREAM, 0); B(x, -25.3, 1.9, .5, 1.9, BLUE, 5.4); B(x, -25.3, 1.5, 4.5, .1, NAVY, 0); solid(x, -25.3, .85, .85); }
  B(0, -25.3, 12.6, 1.5, 1.2, BLUE, 5.0, BLUE); B(0, -25.3, 13.2, .3, 1.5, GOLD, 6.55);               // arch beam and board
  sign(0, 5.75, -25.9, 11, 1.35, title, BLUE, "#ffffff", Math.PI, "Buy · Sell · Trade");
  sign(0, 5.75, -24.7, 11, 1.35, title, BLUE, "#ffffff", 0, "Buy · Sell · Trade");
  B(-9.5, -25.3, 3.4, 3.2, 3.2, CREAM, 0, BLUE); B(-9.5, -25.3, 4.2, .3, 4, BLUE, 3.2); B(-9.5, -23.6, 2.4, 1.2, .1, GLASS2, 1.1); solid(-9.5, -25.3, 1.7, 1.6);   // security checkpoint
  B(9.5, -25.3, 3.4, 3.2, 3.2, CREAM, 0, BLUE); B(9.5, -25.3, 4.2, .3, 4, BLUE, 3.2); B(9.5, -23.6, 2.4, 1.2, .1, GLASS2, 1.1); solid(9.5, -25.3, 1.7, 1.6);        // access control / ticket booth
  sign(-9.5, 3.4, -23.45, 2.8, .6, "SECURITY", NAVY, "#fff"); sign(9.5, 3.4, -23.45, 3, .6, "ACCESS / TICKETS", NAVY, "#fff");
  for (const x of [-16, 16]) { for (const s of [-1, 1]) { B(x + s * 1.6, -25.3, .5, 2.4, .5, CREAM, 0); B(x + s * 1.6, -25.3, .56, .2, .56, BLUE, 2.4); } B(x, -25.3, 3.2, .1, .1, "#d33", 1.0); }   // pedestrian gates
  sign(-16, 3.2, -25.9, 3, .55, "PEDESTRIANS", BLUE, "#fff", Math.PI); sign(16, 3.2, -25.9, 3, .55, "PEDESTRIANS", BLUE, "#fff", Math.PI);
  sign(0, 3.0, -24.1, 5, .5, "VEHICLES ENTER SLOWLY", NAVY, "#f6d44a");
  cctv(-12, -23.5); cctv(12, -23.5); cctv(-26, -24); cctv(26, 10);

  // ================================================================ FOUNTAIN PLAZA (central monument)
  C(0, -9, 5.6, 5.6, .5, "#cfd6d8", 0, 28); C(0, -9, 5.0, 5.0, .6, "#6fb3d8", .02, 28); C(0, -9, 2.2, 2.4, 1.1, CREAM, 0, 18); C(0, -9, 1.0, 1.4, 4.2, CREAM, 1.1, 10); C(0, -9, .35, .55, 3.2, "#cfe4ee", 5.3, 8);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .4; B(Math.cos(a) * 1.2, -9 + Math.sin(a) * 1.2, .4, 3.6, .4, "#e9eef0", 3.4); }
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; B(Math.cos(a) * 6.6, -9 + Math.sin(a) * 6.6, .9, .5, .9, k % 2 ? "#e0653f" : "#f0d34a", 0); }
  solid(0, -9, 5.6, 5.6);
  for (const [x, z, a] of [[-7.4, -16, true], [7.4, -16, true], [-7.4, -2.5, true], [7.4, -2.5, true]] as [number, number, boolean][]) bench(x, z, a);

  // ================================================================ STALLS
  for (const st of annex ? [...MARKET_STALLS, ...MARKET_ANNEX_STALLS] : MARKET_STALLS) {
    const { lx, lz, col } = st, dept = DEPTS.find(d => d[0] === st.dept)!;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) C(lx + sx * 1.55, lz + sz * 1.2, .07, .07, 2.5, WOOD, 0, 5, false);
    B(lx, lz, 3.7, .12, 3.0, col, 2.5, col); B(lx, lz + 1.5, 3.7, .38, .1, "#ffffff", 2.15, "#ffffff");
    B(lx, lz - 1.2, 3.3, 2.2, .12, WOOD, 0);                                       // back panel
    B(lx, lz + .55, 3.1, .9, .7, "#a8814f", 0, "#d6b97e");                          // counter
    for (let i = 0; i < 4; i++) B(lx - 1.1 + i * .75, lz + .55, .55, .22, .5, i % 2 ? dept[1] : "#e5b934", .9);          // goods on the counter
    B(lx, lz - .9, 2.8, .1, .4, "#caa66a", 1.1); B(lx, lz - .9, 2.8, .1, .4, "#caa66a", 1.7);                              // shelves
    for (let i = 0; i < 3; i++) B(lx - .9 + i * .9, lz - .9, .5, .35, .3, dept[1], 1.2);
    B(lx - 1.8, lz + 1.0, .7, .5, .6, "#8a6a3f", 0); B(lx + 1.8, lz + 1.0, .7, .55, .6, dept[1], 0);                         // crates / sacks
    solid(lx, lz, 1.85, 1.5);
  }
  signD(-17.3, 3.3, -21.7, 13, 1.0, "FOOD & GROCERIES  ·  HOUSEHOLD", "#2f7a3a", "#fff");
  signD(12.9, 3.3, -21.7, 8, 1.0, "ELECTRONICS", BLUE, "#fff");
  signD(0, 3.3, -21.7, 7, 1.0, "CLOTHING & FASHION", "#a43c78", "#fff");
  if (annex) {
    S(-44.5, -10.4, 34, 29.4, PAVE, .03);                                       // paved yard
    for (const z of [-15.75, -9.25]) B(-44.5, z, 31, .02, .12, LINE, .07);       // aisle centre lines
    signD(-45, 3.4, -23.6, 22, 1.0, "WEST MARKET YARD  ·  FOOD · HOUSEHOLD · FASHION · ELECTRONICS", BLUE, "#fff");
    for (const x of [-58.5, -51, -43, -35]) palm(x, -23.6, .9);
    for (const x of [-58.5, -31.5]) palm(x, 2.9, .9);
    bench(-50, 2.7); bench(-38, 2.7);
    for (const [x, z] of [[-52.25, -15.75], [-37.25, -15.75], [-44.75, -9.25], [-52.25, -2.75], [-37.25, -2.75]] as [number, number][]) lamp(x, z);
    for (const [x, z] of [[-59.8, -10], [-59.8, -2]] as [number, number][]) B(x, z, .7, .6, .7, "#d6543f", .02);   // litter bins along the west fence
  }

  // ================================================================ TRANSPORT (east strip)
  for (let i = 0; i < 6; i++) { const z = -22 + i * 2.9; B(24.8, z, 4.6, .02, .1, LINE, .08); f.car(25.4, z + 1.45, Math.PI / 2, ["#e9e9e4", "#2f2f35", "#7a2a2a", "#d6d2c4", "#2f4a7a", "#caa24a"][i]!); solid(25.4, z + 1.45, 2.3, 1.1); }
  for (let i = 0; i < 5; i++) bike(21.5 + (i % 3) * .9, -4.2 - Math.floor(i / 3) * 1.3, ["#d9a21b", "#c93a33", "#2f6fd6", "#2e9a58", "#222"][i]!);
  signD(24.2, 3.0, -21.6, 5, .6, "CAR PARK", BLUE, "#fff");
  // taxi rank and bus stop under the north fence (west of the pedestrian gate lanes)
  f.car(-22, -22.2, Math.PI / 2, "#f2c315"); f.car(-24.6, -22.2, Math.PI / 2, "#f2c315"); solid(-23.3, -22.2, 3.5, 1.1);
  B(-19.2, -22.4, 3.4, .12, 1.4, BLUE, 2.5); for (const x of [-20.7, -17.7]) C(x, -21.9, .06, .06, 2.5, POST, 0, 5, false); bench(-19.2, -22.8);
  signD(-23.3, 3.0, -23.7, 6, .6, "TAXI RANK  ·  BUS STOP", NAVY, "#fff");

  // ================================================================ SHOPPING MALL (2 storeys, west back)
  { const [cx, cz, w, d] = MARKET_BLDG.mall;
    B(cx, cz, w, 4.6, d, CREAM, 0, CREAM); B(cx, cz, w + .6, .35, d + .6, "#c9bf9f", 4.6); B(cx, cz, w, 4.3, d, CREAM2, 4.95, CREAM2); B(cx, cz, w + .8, .5, d + .8, BLUE, 9.25);
    B(cx, cz - d / 2 - .06, w - 1, 3.2, .16, GLASS, .3); for (let i = 0; i < 5; i++) B(cx - 6.4 + i * 3.2, cz - d / 2 - .1, .14, 3.2, .2, "#dfe7ea", .3);   // glass storefront with mullions
    B(cx, cz - d / 2 - .06, w - 1, 2.6, .16, GLASS, 5.3);
    for (let i = 0; i < 5; i++) { B(cx - 6.4 + i * 3.2, cz - d / 2 - 1.1, 2.8, .12, 1.8, [TEAL, "#e5b934", "#d9382f", TEAL, "#2f6fd6"][i]!, 3.2); }   // awnings
    B(cx, cz - d / 2 - 1.2, w - 1.5, .1, 1.8, "#b9b19c", 4.7); B(cx, cz - d / 2 - 1.9, w - 1.5, .9, .1, "#9aa3a8", 5.2);   // first-floor balcony + rail
    B(cx + 5, cz + 1, 1.8, 1.0, 1.4, "#c9ced2", 9.6); B(cx - 4, cz - 1, 1.8, 1.0, 1.4, "#c9ced2", 9.6);                                              // air conditioners on the roof
    for (let i = 0; i < 3; i++) B(cx - 5.5 + i * 5.5, cz - d / 2 - .05, 1.5, .8, .2, "#c9ced2", 6.6);
    B(cx, cz - d / 2 - .12, 3.0, 2.8, .2, "#183a52", .15);                                                                                           // doors (centre)
    solid(cx, cz, w / 2, d / 2);
    sign(cx, 8.0, cz - d / 2 - .25, 12, 1.5, "SHOPPING MALL", BLUE, "#fff", Math.PI, "Shops · Salons · Pharmacy · Repairs"); }
  // ================================================================ MARKET ADMINISTRATION (2 storeys + tall centre)
  { const [cx, cz, w, d] = MARKET_BLDG.admin;
    B(cx, cz, w, 7.6, d, "#e6dcc2", 0, CREAM); B(cx, cz, w + .6, .4, d + .6, BLUE, 7.6); B(cx, cz - .6, 7.2, 3.0, d - 1, CREAM, 8.0, BLUE); B(cx, cz - .6, 7.8, .45, d - .4, BLUE, 11);
    B(cx, cz - d / 2 - .06, w - 1.2, 2.8, .16, GLASS, .3); B(cx, cz - d / 2 - .06, w - 1.2, 2.4, .16, GLASS, 4.1); for (let i = 0; i < 7; i++) B(cx - 6.4 + i * 2.13, cz - d / 2 - .1, .12, 2.8, .2, "#dfe7ea", .3);
    B(cx, cz - d / 2 - 1.6, 8, .3, 3.2, BLUE, 3.4); for (const s of [-1, 1]) { C(cx + s * 3.8, cz - d / 2 - 2.8, .22, .22, 3.4, WHITE, 0, 8, true); solid(cx + s * 3.8, cz - d / 2 - 2.8, .25, .25); }
    B(cx, cz - d / 2 - .12, 3.2, 2.6, .2, "#183a52", .15); B(cx, cz - d / 2 - 3.6, 8, .2, 1.2, "#cfc9b8", 0);
    for (let i = 0; i < 6; i++) B(cx - 6.2 + i * 2.5, cz - d / 2 - 1.7, .1, .12, .1, GOLD, 3.7);
    C(cx + 5.5, cz + 2, .14, .18, 8, "#c9ced2", 7.6, 6, false);
    solid(cx, cz, w / 2, d / 2);
    sign(cx, 6.4, cz - d / 2 - .22, 11.4, 1.4, "MARKET ADMINISTRATION", BLUE, "#fff", Math.PI, "Traders · Stalls · Revenue · Security");
    f.flag(cx - 10, cz - d / 2 - 3, 9); solid(cx - 10, cz - d / 2 - 3, .3, .3); }
  // ================================================================ FOOD COURT (single storey, terrace with umbrellas)
  { const [cx, cz, w, d] = MARKET_BLDG.food;
    B(cx, cz, w, 4.6, d, CREAM, 0, "#c0392b"); B(cx, cz, w + .8, .4, d + .8, RED, 4.6); B(cx, cz - d / 2 - .06, w - 1, 2.8, .16, GLASS, .3);
    B(cx, cz - d / 2 - 1.2, w - .6, .12, 2.2, "#e5b934", 3.3); B(cx, cz - d / 2 - .12, 3.0, 2.6, .2, "#183a52", .15);
    for (let i = 0; i < 3; i++) B(cx - 3.6 + i * 3.6, cz + d / 2 + .1, 2.2, 1.0, .2, "#c9ced2", 1.6);   // extractor vents at the back
    solid(cx, cz, w / 2, d / 2); sign(cx, 5.6, cz - d / 2 - .22, 8.6, 1.2, "FOOD COURT", RED, "#fff", Math.PI, "Amala · Jollof · Suya · Shawarma");
    for (let i = 0; i < 6; i++) { const tx = cx - 4.6 + (i % 3) * 4.6, tz = cz - d / 2 - 3.4 - Math.floor(i / 3) * 3.2, c = [RED, GOLD, TEAL][i % 3]!; C(tx, tz, .06, .06, 2.4, "#555", 0, 5, false); C(tx, tz, 1.9, .12, .5, c, 2.1, 10); B(tx, tz, 1.1, .08, 1.1, WOOD, .75); for (const [dx, dz] of [[-1.1, 0], [1.1, 0], [0, 1.1], [0, -1.1]] as [number, number][]) B(tx + dx, tz + dz, .5, .08, .5, "#e0d4b7", .45); solid(tx, tz, .6, .6); } }
  signD(12.2, 3.0, -1.2, 6.4, .6, "WAREHOUSE & LOADING", NAVY, "#fff");

  // ================================================================ WAREHOUSES + LOADING (wing)
  for (const [i, wx] of [[0, 3.5], [1, 19.5]] as [number, number][]) {
    B(wx, 21.6, 14, 6.4, 7.6, i ? "#9aa5ad" : "#a5b0b6", 0, "#5a6670"); B(wx, 21.6, 14.6, .5, 8.2, BLUE, 6.4);
    for (let k = 0; k < 3; k++) { B(wx - 4 + k * 4, 17.76, 3.2, 3.4, .16, "#6e7b84", .9); for (let s = 0; s < 6; s++) B(wx - 4 + k * 4, 17.66, 3.0, .08, .08, "#58646c", 1.3 + s * .5); }
    B(wx, 17, 13.4, .9, 1.4, "#b9bfc2", 0); solid(wx, 21.6, 7, 3.8); solid(wx, 17, 6.7, .7);
    sign(wx, 5.4, 17.5, 8, .9, i ? "WAREHOUSE B · WHOLESALE" : "WAREHOUSE A · DISTRIBUTION", NAVY, "#fff", Math.PI);
    for (let k = 0; k < 3; k++) { B(wx - 5.5 + k * 1.4, 16.2, .9, .8, .9, "#8a6a3f", .9); B(wx + 3 + k * 1.2, 16.4, .8, .6, .8, "#b8924c", .9); }
  }
  truck(-.5, 13.8, "#2f6fd6"); truck(6.5, 13.8, "#d9382f", -1); truck(14, 13.8, "#2e9a58"); truck(24, 17, "#e5b934", -1);
  for (const [x, z] of [[11, 15], [16.5, 15.4], [21.5, 14.8]] as [number, number][]) { B(x, z, .9, .15, 1.4, "#555", .35); B(x, z + .6, .9, .7, .1, "#777", .5); }   // hand trolleys
  signD(11, 3.0, 12.2, 6, .6, "LOADING BAY", BLUE, "#fff");

  // ================================================================ PUBLIC TOILETS, BINS, GREENERY, LIGHTS
  B(24.2, -23.8, 5, 3.4, 2.2, CREAM, 0, BLUE); B(24.2, -23.8, 5.6, .3, 2.8, BLUE, 3.4); B(23.2, -22.65, .9, 2.2, .1, "#183a52", 0); B(25.2, -22.65, .9, 2.2, .1, "#183a52", 0); solid(24.2, -23.8, 2.5, 1.1); sign(24.2, 2.7, -22.5, 3, .5, "PUBLIC TOILETS", BLUE, "#fff", 0);
  bin(-26.4, -3); bin(26.4, -5.5, "#c0392b"); bin(-26.4, -19.6); bin(20.4, -18);
  for (const x of [-26, -22, 21.6, 26]) palm(x, -23.2, .9);
  for (const [x, z] of [[-26.2, -9], [-26.2, 1], [-1.2, -23], [1.2, -23], [20, -3.2]] as [number, number][]) { if (annex && x < -20) continue; palm(x, z, .85); }
  for (const x of [-20, -8, 8, 20]) f.tree(x, -3.2, .7);
  for (const [x, z] of [[-14, -23.4], [14, -23.4], [-14, -3.4], [3, -3.4], [20.5, -21], [20.5, -9], [-26.4, -13], [20, 8], [24, 22]] as [number, number][]) lamp(x, z);
  
  void CONC; void ASPH2; void LAWN; void WHITE;
}
