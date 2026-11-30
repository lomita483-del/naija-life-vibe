import { Pl, type UniPlan } from "@/components/game/planKit";
import { OASIS_STYLE as S, OASIS_TOWER_SLUG as SLUG } from "@/components/world/oasisIsland";

/**
 * OASIS WATCHTOWER interior: security lobby and control room at the bottom, a lift that carries you up to the
 * glass-walled observation deck (the lift is a spot that moves you between the two zones of this one 30 x 34 plan).
 * Same charcoal, gold, glass and marble as the tower exterior and the penthouse.
 *   z  2..17  : ground security lobby (reception, lockers, CCTV wall, lounge, lift)
 *   z -17..0  : observation deck (panoramic glass, telescopes, radar, searchlight console, bar)
 */
export const OASIS_TOWER_SLUG = SLUG;
let cache: UniPlan | null = null;
export const oasisTowerPlan = (): UniPlan => (cache ??= build());

function build(): UniPlan {
  const p = new Pl(30, 34, S.marble, S.charcoal, S.gold);
  const spot = (x: number, z: number, icon: string, label: string, line: string, extra: object = {}) => p.spot(x, z, icon, label, line, extra as never);
  const glow = (x: number, z: number, w: number, d: number, c: string, y = 3.0) => p.deco(x, z, w, d, .08, c, y, c);
  const chair = (x: number, z: number, c = S.charcoal) => { p.deco(x, z, .55, .55, .45, c); p.deco(x, z + .2, .55, .1, .55, c, .45); };

  // ---- ground lobby (z 2..17)
  p.floorTint(0, 10, 29, 15, "#e8e1d0"); p.floorTint(0, 10, 10, 10, "#2c2f33"); p.floorTint(0, 10, 6, 6, "#c9a24b"); p.floorTint(0, 10, 3.6, 3.6, "#15171a");
  p.counter(-6, 5.2, 7, S.charcoal); p.deco(-6, 5.2, 7.2, 1.3, .08, S.marble, 1.15); p.deco(-6, 4.8, 1.2, .5, .6, S.gold, 1.2, "#ffe2a0"); p.label(-6, 4.2, "SECURITY DESK");
  for (const x of [-12.6, -10.6, -8.6]) p.box(x, 15.6, 1.6, .7, 2.3, S.woodDark);                     // staff lockers
  p.label(-10.6, 14.6, "Lockers");
  p.sofa(-11, 9.6, 3.4, "#3a3d42"); p.box(-11, 11.6, 1.6, 1.0, .4, S.marbleDark);
  for (let k = 0; k < 3; k++) p.deco(-13.5 + k * 2.2, 2.4, 1.8, .15, 1.3, "#0c1218", 1.2, "#2d6f9a");  // CCTV wall
  p.label(-11.3, 3.3, "CCTV WALL");
  p.deco(13.6, 10, .3, 15, 3.0, S.glassDark, 0); p.deco(-14.6, 10, .3, 15, 3.0, S.glassDark, 0);
  for (const [x, z] of [[-13, 16], [13, 16], [13, 3.4]] as [number, number][]) { p.box(x, z, .8, .8, .7, S.charcoal); p.deco(x, z, 1.2, 1.2, 1.7, S.plant, .7); }
  glow(0, 17, 22, .12, "#ffe2a0", 3.0); glow(0, 2.2, 22, .12, "#ffe2a0", 3.0);
  // lift shaft (east side)
  p.box(11.5, 8.5, 3.2, 3.2, 3.2, S.charcoal, { blk: true }); p.deco(11.5, 6.8, 2.2, .1, 2.6, S.gold, 0, "#c9a24b"); p.label(11.5, 10.6, "LIFT ▲");

  // ---- observation deck (z -17..0)
  p.floorTint(0, -8.5, 29, 16, "#d9d1be"); p.floorTint(0, -8.5, 12, 12, "#2c2f33"); p.floorTint(0, -8.5, 8, 8, "#c9a24b");
  for (let x = -14; x <= 14; x += 2) { p.deco(x, -16.6, 1.6, .2, 3.0, S.glassDark, 0); p.deco(x, -16.62, 1.6, .1, 3.0, "#8fd0e8", 0); }   // panoramic windows (north)
  p.deco(-14.7, -8.5, .2, 16.8, 3.0, S.glassDark, 0); p.deco(14.7, -8.5, .2, 16.8, 3.0, S.glassDark, 0);
  p.deco(0, -16.9, 30, .1, 3.2, "#8fcbe8", 0, "#8fcbe8"); p.deco(0, -16.95, 30, .1, 3.2, "#f2c486", 3.2, "#f2c486");        // sea and sky beyond the glass
  p.deco(0, -16.0, 30, .5, 1.0, S.charcoal); p.deco(0, -15.8, 29, .1, 1.1, S.glassDark, 1.0);                                // sill + rail
  for (const x of [-9, 0, 9]) { p.deco(x, -14.6, .25, .25, 1.4, "#cfd2d4"); p.deco(x, -14.6, .9, .9, .15, S.charcoal, 1.4); p.deco(x + .4, -14.9, .12, .12, .9, "#15171a", 1.5); }   // telescopes
  p.box(-10, -4.5, 4.4, 1.4, .9, S.charcoal); p.deco(-10, -4.5, 4.6, 1.5, .06, S.gold, .9); for (const dx of [-1.4, 0, 1.4]) p.deco(-10 + dx, -5.3, 1.2, .1, .7, "#0c1218", 1.0, "#2dd6a0");
  chair(-10, -2.6); p.label(-10, -3.2, "RADAR CONSOLE");
  p.box(7, -4.5, 4.0, 1.4, .9, S.charcoal); p.deco(7, -4.5, 4.2, 1.5, .06, S.gold, .9); p.deco(7, -5.3, 1.4, .1, .7, "#0c1218", 1.0, "#ffcf6a"); p.deco(8.8, -4.5, .5, .5, .5, "#d94a3a", .95, "#d94a3a");
  chair(7, -2.6); p.label(7, -3.2, "SEARCHLIGHT CONTROL");
  p.counter(0, -2.2, 7, S.woodDark); p.deco(0, -2.2, 7.2, .9, .06, S.marble, 1.15); for (let k = -3; k <= 3; k++) p.deco(k * 1.0, -.6, .5, .5, .75, "#15171a"); p.label(0, -1.2, "Observation bar");
  for (const [x, z] of [[-6, -11.5], [6, -11.5]] as [number, number][]) { p.box(x, z, 3.6, 1.0, .45, "#3a3d42"); p.deco(x, z - .4, 3.6, .25, .8, "#3a3d42", .45); }
  p.deco(0, -8.5, 2.4, 2.4, .5, S.marbleDark, 0); p.deco(0, -8.5, 2.6, 2.6, .06, S.gold, .5);
  glow(0, -.2, 22, .12, "#ffe2a0", 3.0); p.deco(0, -8.5, 1.4, 1.4, .1, "#fff1c8", 3.0, "#fff1c8");
  p.box(12.3, -9.5, 3.2, 3.2, 3.2, S.charcoal); p.deco(12.3, -7.8, 2.2, .1, 2.6, S.gold, 0, "#c9a24b"); p.label(12.3, -11.3, "LIFT ▼");
  p.label(0, -15.2, "OBSERVATION DECK · 54 m");

  // ---- control room (north-west corner of the lobby floor, behind glass)
  // spots
  spot(0, 15.6, "🚪", "Exit — tower door", "Step outside to the pier-side lawn.", { gov: "exit" });
  spot(-6, 7, "💼", "Security desk", "Island security desk: log guests, check the gate and bridge cameras, call the estate team.");
  spot(-11.3, 4.4, "📹", "CCTV wall", "Live feeds: gate, bridge, pier, helipad, pool terrace and garage. Everything is recorded.");
  spot(-10.6, 13.2, "🗄️", "Staff lockers", "Uniforms, radios and keys for the island security team.");
  spot(11.5, 6.0, "🛗", "Lift to the observation deck", "Take the lift up the tower. The observation deck gives a 360-degree view of the island and the sea.", { tp: [12.3, -6.6] });
  spot(12.3, -6.4, "🛗", "Lift to the ground lobby", "Ride the lift back down to the security lobby.", { tp: [11.5, 4.6] });
  spot(-9, -13, "🔭", "Telescope — island view", "Look across the whole island: the gate, the bridge, the golf course and tennis courts, the pier and the yacht.");
  spot(0, -13, "🔭", "Telescope — the sea", "Scan the Atlantic horizon from 54 metres up.");
  spot(9, -13, "🔭", "Telescope — the city", "On a clear day you can see the lights of Oasis City across the water.");
  spot(-10, -6.6, "📡", "Radar console", "Boats and aircraft within 20 km. The island helipad and pier are cleared for guests.");
  spot(7, -6.6, "💡", "Searchlight control", "The tower beacon sweeps the island and the bridge after dark.");
  spot(0, -3.8, "🍹", "Observation bar", "Refreshments with a view.", { home: "dance" });
  return { w: p.w, d: p.d, floor: p.floor, wall: p.wall, accent: p.accent, boxes: p.boxes, walls: p.walls, blocks: p.blocks, spots: p.spots, staff: p.staff, labels: p.labels, floors: p.floors, locks: p.locks };
}
