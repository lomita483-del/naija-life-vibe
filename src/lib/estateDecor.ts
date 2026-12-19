/**
 * Stock furnishing for estates: every floor comes decorated with catalogue furniture, free, before anyone rents or buys it.
 * Everything here is plain data + geometry (no React), so it can be run and checked from a script.
 * Conventions match the home scene: rot 0 faces +z; an item against a wall sits `.1 + depth/2 + .02` off it.
 */
export type Spot = { id: string; x: number; z: number; rot: number; f: number };
export type Rect = { cx: number; cz: number; hx: number; hz: number };

/** Footprints (w = width, d = depth) of every catalogue item used below, in metres. */
const DIM: Record<string, [number, number]> = {
  imp_rar_double_bed: [2.1, 2.8], imp_hh_bed_double: [1.7, 2.2], imp_pk1_bed: [1.6, 2.2], imp_hh_bunk_bed: [1.0, 2.2], "bed-queen": [1.7, 2.1], imp_hh_bed_single: [1.0, 2.2],
  imp_pk1_nightstand: [.5, .4], imp_rar_nightstand: [.4, .4], imp_rar_twin_wardrobe: [2.7, .9], imp_pk1_wardrobe: [1.2, .7], wardrobe: [1.3, .6], imp_pk1_dresser: [1, .5], imp_hh_drawer_a: [1.5, .6],
  imp_pk1_bookshelf: [.9, .3], imp_rar_standart_bookshelf: [1.5, .6], "shelf-books": [1.2, .4], imp_hh_shelf_d: [1.2, .4],
  "sofa-grey": [2.2, 1], imp_rar_couch: [2.5, 1.1], imp_rar_l_shaped_couch: [2.7, 3.1], imp_pk1_sofa: [1.9, .9], imp_hh_sofa_a: [2, .9], imp_pk1_armchair: [.9, .8], "armchair-tan": [.9, .9], imp_rar_armchair: [.8, .7],
  imp_pk1_office_chair: [.6, .6], imp_rar_gaming_chair: [.7, .7], imp_pk1_dining_chair: [.5, .5], "stool-bar": [.5, .5],
  "table-coffee": [1.2, .7], imp_pk1_coffee_table: [1.1, .6], imp_pk1_tv_stand: [1.6, .4], "table-dining": [1.8, 1], imp_pk1_dining_table: [1.6, .9], imp_pk1_side_table: [.5, .5], imp_pk1_kitchen_counter: [1.2, .7],
  imp_hh_desk: [1.9, .9], imp_rar_desk: [1.4, .9], imp_pk1_desk: [1.2, .6], "desk-office": [1.6, .8],
  imp_hh_tv_b: [1.8, .3], imp_hh_monitor: [.9, .2], imp_hh_laptop: [.6, .5], imp_rar_gaming_screen: [.7, .2], imp_hh_console_b: [.5, .4], "speaker-tall": [.4, .4], imp_hh_pc: [.3, .7],
  imp_hh_fridge_a: [.9, .6], imp_pk1_stove: [.6, .7], imp_hh_cupboard_sink: [.9, .6], imp_hh_cupboard_b: [.9, .6], imp_hh_cupboard_f: [1.7, .6], imp_hh_dishwasher: [.6, .7], imp_hh_oven: [.7, .7], imp_hh_microwave: [.7, .4], imp_hh_kettle: [.4, .3], imp_hh_washing_machine: [.6, .7],
  imp_hh_toilet: [.6, .8], imp_hh_sink: [.4, .3], imp_hh_shower: [.7, .7], imp_pk1_bathtub: [1.7, .8],
  "lamp-floor": [.4, .4], imp_pk1_table_lamp: [.3, .3], "plant-large": [.6, .6], imp_hh_plant_a: [.5, .5], imp_pk1_potted_plant: [.5, .4], "painting-art": [1, .1], imp_hh_mirror_a: [.7, .1], imp_pk1_standing_mirror: [.6, .6],
  "rug-persian": [2.4, 1.6], imp_hh_carpet_a: [2.3, 1.2], imp_pk1_rug: [2, 1.4], "gym-bench": [1.4, .5], imp_hh_books_a: [.5, .2], imp_hh_ceiling_fan: [2, 2], imp_hh_fan: [.4, .3],
};
const dimOf = (id: string): [number, number] => DIM[id] ?? [.6, .6];
const FLAT = /rug|carpet/;                                                 // lies on the floor: never blocks anything
const WALLM = /painting|mirror_a|wall_/;                                    // hangs on a wall
const CEIL = /ceiling_fan/;                                                // hangs from the ceiling
const TOP = /laptop|monitor|gaming_screen|tv_b|table_lamp|kettle|microwave|books_a/;   // stands on a table or counter below it

export type Side = "N" | "S" | "W" | "E";
/** Which way things "against the room's N/S/W/E wall" face and where they sit. */
function onWall(r: R, side: Side, along: number, id: string): { x: number; z: number; rot: number } {
  const [w, d] = dimOf(id), off = .1 + d / 2 + .02;
  void w;
  if (side === "N") return { x: along, z: r.z0 + off, rot: 0 };
  if (side === "S") return { x: along, z: r.z1 - off, rot: Math.PI };
  if (side === "W") return { x: r.x0 + off, z: along, rot: Math.PI / 2 };
  return { x: r.x1 - off, z: along, rot: -Math.PI / 2 };
}
type R = { x0: number; x1: number; z0: number; z1: number };

export type DecorInput = {
  size: number;
  /** Lift position (home coordinates) and quarter-turn rotation. */
  core: { x: number; z: number; rot: number };
  floors: number;
  /** Things that must stay clear (existing furniture the player owns), per floor. */
  blocked?: (floor: number) => Rect[];
  /** Called for every piece that could not be placed (for checking the layout from a script). */
  onDrop?: (f: number, id: string, x: number, z: number) => void;
};

export function estateStock(inp: DecorInput): Spot[] {
  const S = inp.size, h = S / 2, g = S / 6, out: Spot[] = [], placed: Map<number, Rect[]> = new Map();
  const [ox] = [inp.core.x];
  // ---- keep-clear zones: doors, and the lift + landing -------------------------------------------------------------
  const door = (x: number, z: number, hx = 1.3, hz = 1.3): Rect => ({ cx: x, cz: z, hx, hz });
  const doors = (f: number): Rect[] => f === 2 ? [door(-S / 4, -g), door(-S / 4, g), door(S / 4, g), door(-g, (g + h) / 2), door(g, (g + h) / 2)]
    : f === 3 ? [door(-g, -S / 4), door(-g, S / 4), door(S / 12, S / 4), door(S / 4, (S / 4 + h) / 2)] : [];
  const c = Math.cos(inp.core.rot), sn = Math.sin(inp.core.rot);
  const inCore = (x: number, z: number, pad: number) => {
    const dx = x - inp.core.x, dz = z - inp.core.z, lx = dx * c - dz * sn, lz = dx * sn + dz * c;
    return lx > -1.2 - pad && lx < 7.9 + pad && lz > -1.2 - pad && lz < 3.65 + pad;
  };
  const rectOf = (id: string, x: number, z: number, rot: number): Rect => { const [w, d] = dimOf(id), q = Math.abs(Math.sin(rot)) > .7; return { cx: x, cz: z, hx: (q ? d : w) / 2, hz: (q ? w : d) / 2 }; };
  const hit = (a: Rect, b: Rect, m = .05) => Math.abs(a.cx - b.cx) < a.hx + b.hx + m && Math.abs(a.cz - b.cz) < a.hz + b.hz + m;
  const put = (f: number, id: string, x: number, z: number, rot = 0) => { const ok = put0(f, id, x, z, rot); if (!ok) inp.onDrop?.(f, id, x, z); return ok; };
  const put0 = (f: number, id: string, x: number, z: number, rot = 0) => {
    const rc = rectOf(id, x, z, rot), lim = h - .04;
    if (Math.abs(x) + rc.hx > lim || Math.abs(z) + rc.hz > lim) return false;                                   // outside the home
    if ((inCore(x - rc.hx, z - rc.hz, .3) || inCore(x + rc.hx, z - rc.hz, .3) || inCore(x - rc.hx, z + rc.hz, .3) || inCore(x + rc.hx, z + rc.hz, .3) || inCore(x, z, .3))) return false;
    const list = placed.get(f) ?? [];
    const flat = FLAT.test(id) || CEIL.test(id), wall = WALLM.test(id), top = TOP.test(id);
    if (!flat && !wall && !top) {
      if (doors(f).some(d => hit(rc, d, 0))) return false;
      if ((inp.blocked?.(f) ?? []).some(b => hit(rc, b))) return false;
      if (list.some(o => hit(rc, o, .03))) return false;
      list.push(rc); placed.set(f, list);
    }
    out.push({ id, x: +x.toFixed(2), z: +z.toFixed(2), rot: +rot.toFixed(4), f });
    return true;
  };
  const wall = (f: number, r: R, side: Side, along: number, id: string) => { const p = onWall(r, side, along, id); return put(f, id, p.x, p.z, p.rot); };
  /** A run of items along one wall, starting at `from` and moving in the positive direction, almost touching. */
  const run = (f: number, r: R, side: Side, from: number, ids: string[]) => { let a = from; for (const id of ids) { const w = dimOf(id)[0]; wall(f, r, side, a + w / 2, id); a += w + .06; } };
  const top = (f: number, host: string, hx: number, hz: number, id: string) => put(f, id, hx, hz, 0);
  void top;
  const L = Math.PI;

  // ================= FLOOR 1 (already has the built-in fridge, bed, sofa, ... so only corner and wall accents) ===================
  {
    const f = 1, e = h - .6;
    for (const [x, z] of [[-e, -e], [e, -e], [e, e]] as [number, number][]) put(f, "plant-large", x, z);
    put(f, "lamp-floor", e - .9, -e); put(f, "lamp-floor", -e + .9, e); put(f, "imp_pk1_potted_plant", e, e - 1);
    const n: R = { x0: -h, x1: h, z0: -h, z1: h };
    wall(f, n, "N", -9, "painting-art"); wall(f, n, "N", 3, "painting-art"); wall(f, n, "S", -9, "painting-art"); wall(f, n, "S", 9, "painting-art");
  }

  // ceiling fans in the middle of the main rooms (hung from the ceiling, so they never block anything)
  for (const [f, x, z] of [[2, -9, -11.5], [2, -g * 2.2, 0], [2, g * 2.2, 0], [2, -11.7, 11.6], [2, 0, 11.6], [2, 11.7, 11.6],
    [3, -11.7, -11], [3, -11.7, 0], [3, -11.7, 11], [3, 1.5, -4], [3, 11, 2], [3, 1.5, 13], [3, 13, 13]] as [number, number, number][]) put(f, "imp_hh_ceiling_fan", x, z);
  put(1, "imp_hh_ceiling_fan", 0, 0);

  // ================= FLOOR 2 =================================================================================================
  {
    const f = 2, nw: R = { x0: -h, x1: Math.max(-h + 8, ox - 3), z0: -h, z1: -g };
    // master bedroom (north-west)
    wall(f, nw, "N", -9, "imp_rar_double_bed"); wall(f, nw, "N", -10.45, "imp_pk1_nightstand"); wall(f, nw, "N", -7.55, "imp_pk1_nightstand");
    put(f, "imp_pk1_table_lamp", -10.45, nw.z0 + .32); put(f, "imp_pk1_table_lamp", -7.55, nw.z0 + .32);
    wall(f, nw, "N", -9, "painting-art"); put(f, "imp_hh_carpet_a", -9, nw.z0 + 3.9);
    wall(f, nw, "W", -11, "imp_rar_twin_wardrobe"); wall(f, nw, "N", -2.6, "imp_pk1_dresser"); wall(f, nw, "N", -0.9, "imp_hh_mirror_a");
    wall(f, nw, "N", -14.6, "imp_pk1_desk"); put(f, "imp_pk1_office_chair", -14.6, nw.z0 + 1.35, L); put(f, "imp_hh_laptop", -14.6, nw.z0 + .45);
    put(f, "armchair-tan", 2.4, -9.4, -Math.PI / 2); put(f, "imp_pk1_side_table", 2.4, -8.1); put(f, "plant-large", nw.x1 - .5, -6.4); put(f, "lamp-floor", -5, nw.z0 + .5);
    wall(f, nw, "N", 4.1, "imp_hh_shower"); wall(f, nw, "N", 3.1, "imp_hh_toilet"); wall(f, nw, "N", 2.3, "imp_hh_sink");
    // lounge (the long middle hall)
    const hall: R = { x0: -h, x1: h, z0: -g, z1: g };
    wall(f, hall, "N", 0, "imp_pk1_tv_stand"); put(f, "imp_hh_tv_b", 0, hall.z0 + .3); wall(f, hall, "N", -2.3, "speaker-tall"); wall(f, hall, "N", 2.3, "speaker-tall");
    put(f, "rug-persian", 0, .6); put(f, "imp_rar_couch", 0, 3.3, L); put(f, "table-coffee", 0, .6);
    put(f, "imp_pk1_armchair", -3.6, .7, Math.PI / 2); put(f, "imp_pk1_armchair", 3.6, .7, -Math.PI / 2); put(f, "lamp-floor", -4.9, -4.9);
    wall(f, hall, "S", -3.4, "shelf-books"); wall(f, hall, "S", 3.4, "shelf-books"); wall(f, hall, "S", 0, "painting-art");
    put(f, "table-dining", 11.5, -.3); for (const [dx, dz, r] of [[-.5, -.8, 0], [.5, -.8, 0], [-.5, .8, L], [.5, .8, L]] as [number, number, number][]) put(f, "imp_pk1_dining_chair", 11.5 + dx, -.3 + dz, r);
    put(f, "plant-large", h - .6, -g + .6); put(f, "plant-large", h - .6, g - .6); put(f, "plant-large", -h + .6, g - .6); put(f, "plant-large", -h + .6, -g + .6);
    wall(f, hall, "W", 0, "imp_hh_desk"); put(f, "imp_pk1_office_chair", -h + 1.9, 0, Math.PI / 2); put(f, "imp_hh_monitor", -h + .55, 0);
    // south rooms
    const sw: R = { x0: -h, x1: -g, z0: g, z1: h }, sm: R = { x0: -g, x1: g, z0: g, z1: h }, se: R = { x0: g, x1: h, z0: g, z1: h };
    wall(f, sw, "S", -11.7, "imp_hh_bed_double"); wall(f, sw, "S", -13, "imp_pk1_nightstand"); wall(f, sw, "S", -10.4, "imp_pk1_nightstand"); put(f, "imp_hh_carpet_a", -11.7, 14.2);
    wall(f, sw, "W", 9.5, "imp_pk1_wardrobe"); wall(f, sw, "N", -14, "imp_hh_drawer_a"); put(f, "plant-large", -h + .6, h - .6); put(f, "imp_pk1_table_lamp", -13, h - .32);
    run(f, sm, "S", -g + .5, ["imp_hh_fridge_a", "imp_hh_cupboard_sink", "imp_pk1_stove", "imp_hh_cupboard_b", "imp_hh_dishwasher", "imp_hh_cupboard_f"]); put(f, "imp_hh_kettle", -g + 1.4 + .9, h - .5);
    put(f, "imp_pk1_kitchen_counter", 0, 13.2); put(f, "stool-bar", -.4, 14.2, L); put(f, "stool-bar", .4, 14.2, L);
    put(f, "imp_pk1_dining_table", 0, 8.9); for (const dx of [-.5, .5]) { put(f, "imp_pk1_dining_chair", dx, 8.0, 0); put(f, "imp_pk1_dining_chair", dx, 9.8, L); }
    wall(f, se, "E", 15, "imp_rar_desk"); put(f, "imp_rar_gaming_chair", h - 1.7, 15, Math.PI / 2); put(f, "imp_rar_gaming_screen", h - .55, 15);
    wall(f, se, "E", 10.4, "imp_rar_standart_bookshelf"); put(f, "gym-bench", 10.5, 14.8); put(f, "plant-large", g + .6, h - .6); wall(f, se, "S", 12, "painting-art");
  }

  // ================= FLOOR 3 =================================================================================================
  {
    const f = 3, ms: R = { x0: -h, x1: -g, z0: -h, z1: h };
    // master suite: bedroom (north), lounge (middle), study + bath (south)
    wall(f, ms, "N", -11.7, "imp_rar_double_bed"); wall(f, ms, "N", -13.15, "imp_pk1_nightstand"); wall(f, ms, "N", -10.25, "imp_pk1_nightstand");
    put(f, "imp_pk1_table_lamp", -13.15, ms.z0 + .32); put(f, "imp_pk1_table_lamp", -10.25, ms.z0 + .32); wall(f, ms, "N", -11.7, "painting-art"); put(f, "imp_pk1_rug", -11.7, ms.z0 + 4);
    wall(f, ms, "W", -12, "imp_rar_twin_wardrobe"); wall(f, ms, "E", -14.4, "imp_pk1_tv_stand"); put(f, "imp_hh_tv_b", ms.x1 - .3, -14.4, -Math.PI / 2);
    wall(f, ms, "W", -7.8, "imp_pk1_dresser"); wall(f, ms, "W", -7.8, "imp_hh_mirror_a"); put(f, "imp_rar_armchair", -8.6, -11.8, 0); put(f, "plant-large", ms.x1 - .6, -11.2);
    wall(f, ms, "W", 0, "imp_rar_couch"); put(f, "imp_hh_carpet_b", -14.3, 0, Math.PI / 2); put(f, "table-coffee", -14.2, 0, Math.PI / 2); wall(f, ms, "E", 0, "imp_pk1_tv_stand"); put(f, "imp_hh_tv_b", ms.x1 - .3, 0, -Math.PI / 2);
    wall(f, ms, "W", 3.9, "lamp-floor"); put(f, "plant-large", -h + .6, -4.6); put(f, "plant-large", ms.x1 - .6, 4.6);
    wall(f, ms, "W", 14, "imp_hh_desk"); put(f, "imp_pk1_office_chair", -h + 1.9, 14, Math.PI / 2); put(f, "imp_hh_laptop", -h + .55, 14);
    wall(f, ms, "W", 10.3, "imp_rar_standart_bookshelf"); wall(f, ms, "S", -7.4, "imp_pk1_bathtub"); wall(f, ms, "S", -10, "imp_hh_toilet"); wall(f, ms, "S", -11, "imp_hh_sink"); wall(f, ms, "S", -12.2, "imp_hh_shower");
    // sky lounge (east, beside the lift)
    const lg: R = { x0: -g, x1: h, z0: -h, z1: S / 4 };
    wall(f, lg, "S", -1.5, "imp_pk1_tv_stand"); put(f, "imp_hh_tv_b", -1.5, lg.z1 - .3, L); put(f, "rug-persian", -1.5, 4.6); put(f, "sofa-grey", -1.5, 2.2, 0);
    put(f, "table-coffee", -1.5, 4.6); put(f, "imp_rar_armchair", -4, 4.8, Math.PI / 2); put(f, "imp_rar_armchair", 1.1, 4.8, -Math.PI / 2);
    wall(f, lg, "N", -5.4, "lamp-floor"); put(f, "imp_rar_l_shaped_couch", 8.8, 3.6, -Math.PI / 2); put(f, "imp_pk1_coffee_table", 5.9, 4.4);
    run(f, lg, "N", -4.6, ["imp_pk1_kitchen_counter", "imp_pk1_kitchen_counter", "imp_pk1_kitchen_counter"]); wall(f, lg, "N", 4.1, "imp_hh_fridge_a");
    for (const dx of [-3.9, -2.7, -1.5]) put(f, "stool-bar", dx, lg.z0 + 1.7, 0);
    wall(f, lg, "E", -2, "imp_rar_standart_bookshelf"); wall(f, lg, "E", 5.6, "painting-art"); put(f, "gym-bench", 12.5, -4.4); put(f, "gym-bench", 15, -4.4); put(f, "plant-large", h - .6, 7.6); put(f, "plant-large", lg.x0 + .6, -h + .6);
    wall(f, lg, "W", -12.6, "speaker-tall"); wall(f, lg, "W", -11.6, "speaker-tall"); put(f, "imp_hh_sofa_a", 12.5, -8.6, L);
    // room A (children's / guest), room B (study)
    const ra: R = { x0: -g, x1: S / 4, z0: S / 4, z1: h }, rb: R = { x0: S / 4, x1: h, z0: S / 4, z1: h };
    wall(f, ra, "S", -3.2, "imp_hh_bunk_bed"); wall(f, ra, "S", -1.6, "imp_hh_bed_single"); wall(f, ra, "S", .6, "imp_pk1_nightstand"); wall(f, ra, "W", 12.4, "imp_pk1_wardrobe");
    put(f, "imp_pk1_rug", -1, 12.9); wall(f, ra, "S", 4.6, "imp_rar_desk"); put(f, "imp_rar_gaming_chair", 4.6, h - 1.8, L); put(f, "imp_rar_gaming_screen", 4.6, h - .55, L); wall(f, ra, "S", 7.2, "plant-large");
    wall(f, rb, "E", 14.2, "imp_pk1_bed"); wall(f, rb, "E", 12.5, "imp_pk1_nightstand"); wall(f, rb, "E", 15.9, "imp_pk1_nightstand"); put(f, "imp_pk1_rug", 15, 14.2, Math.PI / 2);
    wall(f, rb, "S", 11, "imp_pk1_wardrobe"); wall(f, rb, "N", 14.6, "imp_pk1_bookshelf"); put(f, "plant-large", rb.x0 + .6, rb.z0 + .6); wall(f, rb, "S", 14, "painting-art");
  }
  return out;
}

/** The home scene stores stock pieces as placements with pid `sd:<index>:<catalogue id>`. */
export const STOCK_MARK = "sd:ready:v1";
/** v2 = ceiling fans added; homes furnished under v1 only get the fans topped up. */
export const STOCK_MARK2 = "sd:ready:v2";
export const stockPid = (i: number, id: string) => "sd:" + i + ":" + id;
export const stockItemId = (pid: string) => pid.split(":").slice(2).join(":");
