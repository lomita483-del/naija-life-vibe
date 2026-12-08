import { Pl, type UniPlan } from "@/components/game/planKit";
import { OASIS_STYLE as S } from "@/components/world/oasisIsland";

/**
 * OASIS ISLAND penthouse interior. Same palette as the exterior (oasisIsland.ts OASIS_STYLE): cream stone, charcoal,
 * black, warm gold, natural wood, polished marble, blue-tinted ocean glass. One shared interior for every player.
 *
 * One walkable 84 x 78 m floor (x -42..42, z -39..39). The entrance (west facade, double-height lobby) is the south edge.
 *   terrace        z -39..-33  : ocean terrace (outdoor sofas, dining, pergola, glass railing), reached through the sliding doors at x 36..42
 *   suite band     z -33..-15  : Master Bedroom | Walk-in Wardrobe | Master Bath & Spa | Guest Bedroom 1 | Guest Bedroom 2 | terrace passage
 *   corridor C1    z -15..-12
 *   leisure band   z -12..3    : Private Office | Gym | Cinema | (link) | Entertainment & Games room
 *   corridor C2    z   3..6
 *   living band    z   6..39   : Open kitchen & dining | Utility | Grand lobby (double height) | Living room | Lounge & Bar
 */
export const OASIS_INTERIOR_SLUG = "michael-island";
type Door = "n" | "s" | "e" | "w";
let cache: UniPlan | null = null;
export const oasisPlan = (): UniPlan => (cache ??= build());

function build(): UniPlan {
  const p = new Pl(84, 78, S.marble, S.cream, S.gold);
  const room = (x0: number, z0: number, x1: number, z1: number, door: Door, label: string, o: { at?: number; gw?: number; tint?: string; glass?: boolean } = {}) => {
    const at = o.at ?? (door === "n" || door === "s" ? (x0 + x1) / 2 : (z0 + z1) / 2);
    p.room(x0, z0, x1, z1, door, at, o.gw ?? 2.2, o.glass); p.label((x0 + x1) / 2, z0 + .9, label);
    p.deco((x0 + x1) / 2, z0 + .25, x1 - x0 - .8, .14, .06, "#ffe2a0", 3.0, "#ffe2a0"); p.deco((x0 + x1) / 2, z1 - .25, x1 - x0 - .8, .14, .06, "#ffe2a0", 3.0, "#ffe2a0");   // warm cove lighting
    if (door !== "n" && x1 - x0 < 30) for (let x = x0 + 1; x < x1 - .8; x += 1.3) p.deco(x, z0 + .45, .35, .2, 2.9, S.woodDark, 0);                // dark wood slat feature wall
    for (let x = x0 + 2.5; x < x1 - 1; x += 4.5) for (let z = z0 + 3; z < z1 - 1.5; z += 5) p.deco(x, z, .5, .5, .05, "#fff1c8", 3.05, "#fff1c8");   // recessed downlights
    if (o.tint) p.floorTint((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0 - .4, z1 - z0 - .4, o.tint);
  };
  /** An interaction point. `home` starts the server-timed activity that fills the matching need bar. */
  const spot = (x: number, z: number, icon: string, label: string, line: string, home?: string) => p.spot(x, z, icon, label, line, home ? { home } as never : {});
  const plant = (x: number, z: number) => { p.box(x, z, .8, .8, .7, S.charcoal); p.deco(x, z, 1.2, 1.2, 1.7, S.plant, .7); };
  const rug = (x: number, z: number, w: number, d: number, c = "#d9cfba") => p.floorTint(x, z, w, d, c);
  const chandelier = (x: number, z: number, r = 1.4) => { p.deco(x, z, r * 2, r * 2, .15, S.gold, 4.7, "#ffe2a0"); p.deco(x, z, r * 1.2, r * 1.2, .6, "#fff1c8", 4.1, "#ffe2a0"); };
  const chair = (x: number, z: number, c = S.charcoal) => { p.deco(x, z, .55, .55, .45, c); p.deco(x, z + .2, .55, .1, .55, c, .45); };
  const bedKing = (x: number, z: number, head: "n" | "s" = "n") => { const k = head === "n" ? 1 : -1; p.box(x, z, 2.2, 2.4, .5, S.woodDark); p.deco(x, z + k * .1, 2.0, 2.1, .3, "#f3efe6", .5); p.deco(x, z + k * .55, 2.0, .9, .1, "#2c2f33", .8); p.deco(x, z - k * .85, 1.6, .5, .18, "#fff", .8); p.box(x, z - k * 1.4, 2.8, .2, 1.4, S.woodDark, { blk: false }); p.deco(x - 1.6, z - k * 1.1, .5, .5, .55, S.woodDark); p.deco(x + 1.6, z - k * 1.1, .5, .5, .55, S.woodDark); p.deco(x - 1.6, z - k * 1.1, .2, .2, .25, "#fff1c8", .55, "#ffe2a0"); p.deco(x + 1.6, z - k * 1.1, .2, .2, .25, "#fff1c8", .55, "#ffe2a0"); };
  const bedSingle = (x: number, z: number) => { p.box(x, z, 1.5, 2.1, .5, S.woodDark); p.deco(x, z + .1, 1.4, 1.8, .25, "#efe9db", .5); p.deco(x, z - .8, .9, .4, .14, "#fff", .75); };
  const tv = (x: number, z: number, w: number, facing: "n" | "s" | "e" | "w" = "s", y = 1.2) => { const h = w * .5, ns = facing === "n" || facing === "s"; p.deco(x, z, ns ? w : .12, ns ? .12 : w, h, "#0c1218", y, "#2d6f9a"); };
  const sectional = (x: number, z: number, w: number, d: number, c = "#d9d0bd") => { p.box(x, z, w, .95, .45, c); p.deco(x, z - .35, w, .25, .8, c, .45); p.box(x - w / 2 + .5, z + d / 2 - .5, .95, d - .8, .45, c); p.deco(x - w / 2 + .15, z + d / 2 - .5, .25, d - .8, .8, c, .45); };
  const sofa = (x: number, z: number, w = 3, c = "#d9d0bd", ry = false) => { if (ry) { p.box(x, z, .95, w, .45, c); p.deco(x - .35, z, .25, w, .8, c, .45); } else p.sofa(x, z, w, c); };
  const table = (x: number, z: number, w: number, d: number, c = S.marble, h = .45) => p.box(x, z, w, d, h, c);
  const shelf = (x: number, z: number, w: number, ry = false) => p.shelf(x, z, w, S.woodDark, ry);
  const glowStrip = (x: number, z: number, w: number, d: number, c: string, y = 3.0) => p.deco(x, z, w, d, .08, c, y, c);

  // ---------------------------------------------------------------- floors, corridors, tints
  p.floorTint(0, -13.5, 83, 3, "#e8e1d0"); p.floorTint(0, 4.5, 83, 3, "#e8e1d0");
  p.floorTint(-5, 22, 34, 33, "#efe9dc");                                                  // grand lobby: patterned marble field
  p.floorTint(-5, 20, 20, 20, "#3a3a3c"); p.floorTint(-5, 20, 14, 14, "#f1eee8"); p.floorTint(-5, 20, 8, 8, "#c9a24b"); p.floorTint(-5, 20, 5, 5, "#2c2f33");   // medallion

  // ---------------------------------------------------------------- terrace (outdoor, z -39..-33)
  p.deco(0, -39.3, 83, .1, 3.2, "#ff9f6b", 0, "#ff9f6b"); p.deco(0, -39.35, 83, .1, 3.2, "#5a6fb8", 3.2, "#5a6fb8"); p.deco(-8, -39.2, 4, .1, 4, "#ffd98a", 0.4, "#ffd98a");   // sunset sky and sun over the ocean
  p.deco(0, -38.6, 83, .1, 1.1, "#9cc3d0", 0);                                              // glass safety railing
  p.floorTint(0, -36, 83, 6, "#cdb899");
  for (const x of [-30, -8, 14]) { sofa(x, -36.6, 5, "#e3dccb"); table(x, -35.2, 2, 1.1, "#f1eee8"); }
  p.box(26, -36, 4, 1.6, .78, S.wood); for (const dx of [-1.4, 0, 1.4]) { chair(26 + dx, -37.4); chair(26 + dx, -34.6); }
  for (const x of [-38, -20, 0, 20, 40]) p.deco(x, -33.4, .3, .3, 3.0, S.wood);
  p.deco(0, -33.4, 80, .3, .15, S.wood, 3.0);
  for (const x of [-24, 4]) { p.deco(x, -37.2, 2.4, 1, .45, "#f6f3ea"); p.deco(x - .6, -36.5, .8, .3, .6, "#f6f3ea"); }
  for (const x of [-40, 40]) plant(x, -37);
  p.label(-15, -37.4, "Ocean terrace");
  spot(-15, -35, "🌅", "Ocean terrace", "Sunset over the Atlantic from the glass-railed terrace. Take it in with friends.");

  // ---------------------------------------------------------------- suite band z -33..-15 (doors south into C1)
  room(-42, -33, -18, -15, "s", "Master Bedroom", { at: -26, gw: 2.6, tint: "#e8e1d3", glass: true });
  rug(-32, -24, 14, 10, "#cfc4ad"); bedKing(-32, -29);
  p.deco(-40.4, -24, .2, 8, 2.6, S.glassDark, 0); p.label(-40.4, -24, "Ocean balcony doors");
  sofa(-24, -20.6, 3.6, "#cdbfa5"); table(-27, -22.6, 1.6, 1.0, S.marbleDark, .4); tv(-32, -16, 3.6, "s", 1.0); p.deco(-32, -15.6, 4.2, .2, .9, S.woodDark, .6);
  p.deco(-20.2, -26, .25, 9, 2.4, S.woodDark, 0); glowStrip(-32, -24, 12, .2, "#ffe2a0", 3.1); plant(-19.6, -30.5);
  spot(-32, -26.6, "🛏️", "Master bed — sleep", "King-size bed with ocean views. Sleep restores your energy once you are tired.", "sleep");
  spot(-24, -19, "🛋️", "Relaxation sofa", "A quiet corner to sit and watch the sea.", "watch_tv");

  room(-18, -33, -6, -15, "s", "Walk-in Wardrobe", { at: -12, tint: "#e2dbc9" });
  for (const x of [-16.6, -14, -11.4, -8.8]) { p.box(x, -32.2, 2.4, .6, 2.5, S.woodDark); p.deco(x, -31.85, 2.2, .08, 2.2, S.glassDark, .2); glowStrip(x, -31.9, 2.4, .08, "#ffe2a0", 2.55); }
  p.box(-17.4, -24, .6, 8, 2.4, S.woodDark); p.box(-6.7, -24, .6, 8, 2.4, S.woodDark); for (const z of [-27, -23, -19]) { p.deco(-17.1, z, .15, 2, .3, "#8c6a46", .6); p.deco(-6.9, z, .15, 2, .3, "#2c2f33", 1.2); }
  p.box(-12, -23, 3.2, 1.6, .95, S.woodDark); p.deco(-12, -23, 3.4, 1.8, .06, S.marble, .95); p.deco(-12, -17.2, 2.2, .5, .45, "#cdbfa5");
  p.deco(-9, -31.9, 1.4, .08, 2.2, "#bfdbe6", 0, "#bfdbe6");                                    // full-length mirror
  spot(-12, -20.6, "👗", "Wardrobe — change outfit", "Floor-to-ceiling wardrobes: select clothing and equip accessories.", "wardrobe");

  room(-6, -33, 8, -15, "s", "Master Bath & Spa", { at: 1, tint: "#ebe6da", gw: 2.4 });
  p.box(-1, -30.5, 2.6, 1.3, .7, "#f6f3ea"); p.deco(-1, -30.5, 2.2, .9, .2, "#9fd7e6", .7); p.deco(-1, -31.2, .25, .1, .5, S.gold, .7);                // freestanding bath
  p.deco(5.6, -26, 3.2, 4.2, 2.6, "#bfdbe6", 0, "#bfdbe6"); p.deco(5.6, -26, .2, 4.2, 2.6, S.charcoal); p.deco(5.6, -28, 1.2, .3, .08, S.gold, 2.0);      // glass walk-in shower
  p.box(-3.6, -19.8, 4.6, .9, .85, S.marbleDark); p.deco(-3.6, -19.8, 4.8, 1.0, .06, S.marble, .85); p.deco(-3.6, -20.5, 4, .08, 1.4, "#bfdbe6", 1.0, "#bfdbe6");   // double basin + mirror
  p.box(2.4, -28.6, .5, .7, .45, "#f6f3ea"); p.deco(2.4, -29, .6, .12, .9, "#f6f3ea"); p.deco(4.6, -29.2, .1, .1, 1.1, "#e9e1d0");                       // toilet + partition
  p.deco(0, -23, 1.1, 1.0, 1.0, S.woodDark); p.deco(0, -23, .9, .8, .1, "#f6f3ea", 1.0); plant(6.4, -17);
  spot(5.6, -23.2, "🚿", "Shower — freshen up", "Walk-in glass shower. Restores hygiene.", "bath");
  spot(2.4, -27.2, "🚽", "Toilet", "Private toilet behind its own partition. Restores the bladder need.", "restroom");
  spot(-3.6, -22.2, "🪞", "Washbasin & mirror", "Wash your hands and check the mirror.");

  for (const [x0, x1, name, k] of [[8, 22, "Guest Bedroom 1", 1], [22, 36, "Guest Bedroom 2", 2]] as const) {
    room(x0, -33, x1, -15, "s", name, { at: (x0 + x1) / 2, tint: "#e9e3d4" });
    bedSingle(x0 + 3.4, -28.4); bedSingle(x0 + 6.4, -28.4); p.deco(x0 + 4.9, -31.6, .5, .5, .5, S.woodDark); p.deco(x0 + 4.9, -31.6, .2, .2, .25, "#fff1c8", .5, "#ffe2a0");
    p.box(x1 - 1.2, -22, .8, 2.6, 2.3, S.woodDark); p.desk(x1 - 3, -31.4, S.wood, 2); chair(x1 - 3, -30); p.deco(x0 + 1, -22, .3, 5, 2.6, S.glassDark, 0);
    plant(x0 + 1.4, -16.6);
    spot(x0 + 4.9, -26.2, "🛏️", name + " — rest", "A comfortable guest bed. Sleep restores energy once you are tired.", "sleep");
    void k;
  }
  // Watchtower link: security control room + lift lobby to the island watchtower (same charcoal/gold/glass language as the tower exterior)
  room(36, -33, 42, -15, "s", "Watchtower Control", { at: 39, gw: 2.4, tint: "#2a2d31" });
  p.box(39, -29, 4.6, 1.5, .85, S.charcoal); p.deco(39, -29, 4.8, 1.6, .06, S.gold, .85);
  for (const dx of [-1.5, 0, 1.5]) p.deco(39 + dx, -30, 1.2, .1, .7, "#0c1218", 1.2, "#2d6f9a");
  for (const dx of [-1.6, 1.6]) p.deco(39 + dx, -32.6, 1.4, .1, 1.0, "#0c1218", 1.4, "#2dd6a0");
  chair(39, -27.4); p.deco(41.4, -23, .8, 3, 2.6, S.charcoal); glowStrip(41.4, -23, .1, 2.6, "#c9a24b", 2.0);
  p.deco(36.6, -20, .12, 5, 2.4, S.glassDark, 0); p.deco(39, -17.2, 3, .3, .1, S.gold, .02, "#c9a24b"); p.label(39, -18.2, "TOWER LIFT ▲");
  spot(39, -27.2, "📡", "Security control desk", "Island security monitors: gate, bridge, pier and helipad camera feeds. Invite guests and check who is on the island.");
  spot(39, -19.4, "🗼", "Watchtower lift", "The lift climbs the watchtower to the observation deck with a 360° view of the island and the sea.");

  // ---------------------------------------------------------------- leisure band z -12..3 (doors south into C2)
  room(-42, -12, -24, 3, "s", "Private Office", { at: -33, tint: "#e5dfd0" });
  p.box(-33, -6.6, 4, 1.7, .78, S.woodDark); p.deco(-33, -6.6, 4.2, 1.8, .06, "#3a2a1d", .78); for (const dx of [-1.2, 0, 1.2]) p.deco(-33 + dx, -7.3, .8, .08, .5, "#0c1218", .86, "#2d6f9a");
  p.deco(-33, -4.8, .9, .9, 1.1, S.charcoal); p.box(-33, -1.2, 4.4, 1.2, .8, S.woodDark); for (const dx of [-1.4, -.45, .45, 1.4]) chair(-33 + dx, .6); for (const dx of [-39, -35, -31]) shelf(dx, -11.4, 3.4); p.box(-41, -2, .6, 3.4, 1.4, "#6f6a63"); p.deco(-41, -2, .5, 3.4, .06, "#3a3a3c", 1.4);
  p.deco(-33, -11.7, 12, .2, 2.4, S.glassDark, 0); plant(-25.4, -10.4);
  spot(-33, -4.3, "💼", "Executive desk", "Use the computer, review finances and manage business activities.");

  room(-24, -12, -2, 3, "s", "Private Gym", { at: -13, tint: "#2c2f33", gw: 2.6 });
  for (const x of [-21.4, -19, -16.6]) { p.box(x, -9.4, .9, 2.2, 1.2, "#16181b"); p.deco(x, -10.3, .8, .1, .6, "#0c1218", 1.3, "#2dd6a0"); }
  for (const x of [-12.4, -10.2]) { p.box(x, -9.6, .9, 1.7, 1.0, "#3a3d42"); p.deco(x, -10.2, .5, .5, .55, "#16181b", 1.0); }
  p.box(-7, -5, 2.2, .8, .5, "#16181b"); p.deco(-7, -5, 1.2, .7, .15, "#c9a24b", .5); for (let k = 0; k < 6; k++) p.deco(-5.4 + k * .45, -10.9, .3, .3, .3, ["#2c2f33", "#c9a24b"][k % 2]!, 0 + (k % 3) * .3);
  p.box(-21, -1, 4, .6, .9, "#2c2f33"); p.deco(-23.7, -4, .12, 8, 1.4, "#bfdbe6", 1.0, "#bfdbe6"); p.deco(-13, -11.6, 3, .12, 1.0, "#c9a24b", 1.7, "#c9a24b"); p.label(-13, -10.8, "NO PAIN NO GAIN");
  p.deco(-13, -2.5, 8, 6, .03, "#16181b", 0); p.box(-4, .9, .9, .7, .9, "#bfdbe6"); p.label(-4, 1.8, "Water station");
  spot(-19, -7.4, "🏃", "Treadmills — workout", "Run, lift and stretch. Training improves stamina and fitness. Uses energy, builds health.", "workout");
  spot(-10.2, -7.4, "🏋️", "Weights & cable machines", "Train strength on the cable machines and bench.", "workout");

  room(-2, -12, 16, 3, "s", "Private Cinema", { at: 7, tint: "#2a1d3a", gw: 2.4 });
  p.deco(7, -11.6, 14, .2, 5.5 * .5, "#0c1218", 1.0, "#3a6fd0"); p.label(7, -10.6, "OASIS CITY CINEMA");
  for (const [r, z, y] of [[0, -4.6, 0], [1, -2.6, .25], [2, -.6, .5]] as const) { p.box(7, z, 13, 1.3, .25 + y, "#1a1320"); void r; for (let k = -4; k <= 4; k++) { p.deco(7 + k * 1.4, z, .95, .95, .5, "#2b1b3d", .25 + y, k % 2 ? undefined : "#6a3bb0"); } }
  for (const x of [-1.2, 15.2]) p.deco(x, -9, .3, .3, 1.8, "#15171a", 0); glowStrip(7, -11.7, 14, .15, "#6a3bb0", .2); glowStrip(7, 2.4, 16, .15, "#6a3bb0", .2);
  p.counter(14, 1.4, 3.4, S.woodDark); p.deco(14, 1.0, 1.0, .6, .6, "#e5b343", 1.2); p.label(14, .2, "Popcorn & snacks");
  spot(7, -1.2, "🎬", "Cinema seats — watch", "Tiered recliners facing the big screen. Host movie sessions with friends.", "watch_tv");

  // link corridor x 16..20 between C1 and C2 stays open (no room drawn)
  p.label(18, -4.5, "Link →");

  room(20, -12, 42, 3, "s", "Entertainment & Games Room", { at: 31, tint: "#2a2036", gw: 2.6 });
  p.box(30, -5, 4.8, 2.6, .85, "#1c1f23"); p.deco(30, -5, 4.2, 2.0, .1, "#2e8b57", .85, "#1e7a45"); for (const [x, z] of [[27, -5], [33, -5]] as const) p.deco(x, z, .08, 2.4, .08, "#d9c29a", 1.0);       // pool table
  for (let k = 0; k < 5; k++) p.deco(28 + k * .7, -5 + (k % 2 ? .3 : -.2), .2, .2, .2, ["#c0392b", "#f1c40f", "#2980b9", "#ffffff", "#2c2f33"][k]!, .95);
  sectional(24.5, -9, 7, 4, "#3a3d42"); tv(27, -11.7, 5, "s", 1.0); tv(37, -11.7, 5, "s", 1.0); p.deco(32, -11.6, 3, .15, .4, "#16181b", .4);
  table(24.6, -2.6, 2.4, 1.2, "#3a2a1d"); p.deco(24.6, -2.6, .6, .4, .1, "#e5b343", .45); for (const x of [38, 40.4]) { p.deco(x, -9.4, .9, .9, .5, "#2b1b3d"); }
  p.deco(40.6, -3, .3, 3, 1.6, "#15171a", 0); p.deco(40.6, -3, .05, 2.8, 1.4, "#6a3bb0", .1, "#6a3bb0"); glowStrip(31, -11.7, 20, .15, "#6a3bb0", 3.0);
  spot(30, -7.2, "🎱", "Pool table", "Play pool with friends.", "play_games");
  spot(37, -8.2, "🎮", "Gaming consoles", "Play console games on the big screens. Restores fun.", "play_games");

  // ---------------------------------------------------------------- living band z 6..39
  // open-plan kitchen & dining (x -42..-22)
  room(-42, 6, -22, 39, "e", "Kitchen & Dining Room", { at: 23, gw: 4, tint: "#ece6d8" });
  p.box(-32, 12, 9, 2.4, .78, "#f1eee8"); p.deco(-32, 12, 9.3, 2.6, .05, S.woodDark, .78); for (let k = -4; k <= 4; k++) { chair(-32 + k * 1.0, 10.5); chair(-32 + k * 1.0, 13.5); } chair(-37.4, 12); chair(-26.6, 12);
  p.deco(-32, 12, .8, .8, .5, "#e9e1d0", .83); p.deco(-32, 7.2, 1.2, .3, 1.2, S.gold, 2.0, "#ffe2a0"); for (const x of [-36, -32, -28]) p.deco(x, 12, .5, .5, .9, "#fff1c8", 3.3, "#ffe2a0");
  p.box(-32, 7.4, 6, .7, .9, S.woodDark); p.deco(-32, 6.8, .1, .1, .1, S.gold, .5);                                       // sideboard
  p.box(-32, 28, 8, 2.6, 1.05, "#f1eee8"); p.deco(-32, 28, 8.2, 2.8, .06, S.marbleDark, 1.05); for (let k = -3; k <= 3; k++) p.deco(-32 + k * 1.05, 30.2, .5, .5, .75, "#15171a");   // marble island + bar stools
  for (const x of [-39.6, -36.8]) { p.box(x, 38.2, 2.2, .8, 2.3, "#aeb6ba"); p.deco(x, 37.7, .1, .1, .6, S.gold, 1.0); }                          // fridges
  p.box(-33.6, 38.2, 2.0, .8, 2.2, "#d9d9d6"); p.box(-31.2, 38.2, 2.4, .8, .95, "#2c2f33"); p.deco(-31.2, 38.2, 2.4, .8, .06, "#16181b", .95); p.deco(-31.2, 38.4, 1.8, .5, .8, "#2c2f33", 2.0); // oven + cooker + extractor
  p.box(-27.6, 38.2, 2.6, .8, .95, S.woodDark); p.deco(-27.6, 38.2, 1.0, .5, .1, "#cfd2d4", .95); p.deco(-27.6, 38, .1, .1, .4, S.gold, 1.05); p.box(-41.4, 33, .8, 6, .95, S.woodDark); p.deco(-41.4, 33, .8, 6, .06, S.marbleDark, .95); p.deco(-41.6, 33, .5, 5.8, 1.0, "#2c2f33", 1.3);
  p.box(-41.4, 24.4, .6, 3, 2.3, S.woodDark); p.label(-41.2, 24.4, "Pantry");
  spot(-32, 10, "🍽️", "Dining table — eat", "Sit and eat. Host a multiplayer dinner for up to 12.", "eat_amala");
  spot(-36.8, 36.6, "🧊", "Fridge — grab a meal", "Open the built-in refrigerator and prepare something to eat.", "eat_amala");
  spot(-32, 31.2, "🍳", "Island & cooker — cook & serve", "Cook at the marble island and serve food. Eating restores hunger.", "eat_amala");
  spot(-27.6, 36.6, "🫧", "Sink — wash dishes", "Wash the dishes in the double sink.");

  room(-22, 30, -12, 39, "n", "Utility & Storage", { at: -17, tint: "#e2dccb" });
  p.shelf(-21.2, 37.4, 3.4, S.woodDark); p.box(-13, 34, .8, 3, 1.0, "#d9d9d6"); p.deco(-13, 34, .6, .6, .1, "#16181b", 1.0); p.box(-17, 37.4, 2, .8, 2.0, "#cfd2d4");
  spot(-17, 35.2, "🧺", "Utility room", "Laundry, cleaning supplies and storage.");

  // grand double-height lobby (open) x -22..12, z 6..39: medallion, chandelier, staircase, console, seating
  chandelier(-5, 20, 2.4); chandelier(-5, 20, 1.2);
  for (const x of [-21.4, 11.4]) for (const z of [8, 38]) { p.box(x, z, 1.2, 1.2, 4.6, S.charcoal); p.deco(x, z, 1.3, 1.3, .12, S.gold, 4.0); }
  // grand staircase (two flights meeting at a gallery) against the north side of the lobby
  p.box(-5, 8.6, 12, 1.6, 2.6, S.marble); for (let k = 0; k < 8; k++) { p.deco(-13 + k * .85, 10.3 + (k < 0 ? 0 : 0), .85, 2.0, .2 + k * .3, S.stone); p.deco(3 - k * .85, 10.3, .85, 2.0, .2 + k * .3, S.stone); }
  p.deco(-5, 7.2, 12, .12, 1.0, "#9cc3d0", 2.6); p.label(-5, 7.6, "Grand staircase ↑ gallery");
  p.counter(-5, 31.4, 9, "#2c2f33"); p.deco(-5, 31.4, 9.2, 1.3, .08, S.marble, 1.15); p.deco(-5, 31, 1.4, .5, .6, S.gold, 1.2, "#ffe2a0"); p.label(-5, 30, "RECEPTION CONSOLE");
  sofa(-17, 16, 4, "#d9d0bd", true); sofa(-17, 24, 4, "#d9d0bd", true); table(-14.4, 20, 1.4, 4, S.marbleDark, .4); sofa(7, 16, 4, "#d9d0bd", true); sofa(7, 24, 4, "#d9d0bd", true);
  for (const [x, z] of [[-20.6, 14], [-20.6, 28], [10.6, 14], [10.6, 28], [-5, 37], [-12, 8.6], [2, 8.6]] as [number, number][]) plant(x, z);
  p.deco(-5, 38.4, 5, .3, 2.2, S.black, 0); p.deco(-5, 38.55, 4.4, .08, 2.4, S.gold, 0, "#ffe2a0"); p.label(-5, 37.4, "MAIN ENTRANCE (west facade)");
  p.deco(-21.8, 22, .2, 12, 3.6, S.glassDark, 0); p.deco(11.9, 30, .2, 9, 3.6, S.glassDark, 0);
  p.spot(-1.5, 37.2, "🚪", "Exit — main entrance", "Step outside to the forecourt.", { gov: "exit" } as never);
  spot(-5, 29.4, "🛎️", "Reception console", "Welcome to OASIS ISLAND. Invite friends from here and host gatherings.");
  spot(-5, 12, "🪜", "Grand staircase", "The staircase leads to the upper gallery. The upper floors are the bedrooms and terrace on this level.");

  // living room x 12..30
  room(12, 6, 30, 39, "w", "Luxury Living Room", { at: 22, gw: 4, tint: "#ece5d4", glass: true });
  rug(22, 22, 12, 14, "#d3c8b0"); sectional(20.5, 29, 8.5, 5, "#e0d7c4"); sofa(26.4, 16, 4, "#e0d7c4", true); sofa(15.5, 17, 3.6, "#e0d7c4"); chair(16, 24, "#2c2f33"); chair(25.4, 25.4, "#2c2f33");
  table(21, 23, 3.4, 2, S.marble, .45); p.deco(21, 23, .5, .5, .3, S.gold, .45); tv(22, 7.2, 8, "s", 1.0); p.box(22, 6.8, 12, .5, 1.0, S.woodDark); p.deco(22, 6.5, 12, .15, 3.0, "#3a2a1d", 0); shelf(14, 6.9, 3.6); shelf(30 - 2, 6.9, 3.6);
  glowStrip(22, 6.7, 12, .15, "#ffe2a0", 3.1); plant(13.2, 37.6); plant(28.8, 37.6); p.deco(29.9, 24, .2, 14, 3.6, S.glassDark, 0); p.label(29, 30, "Terrace sliding doors");
  spot(21, 25.6, "🛋️", "Sofas — sit & chat", "Large sectional sofas. Invite other players to sit and socialise.", "watch_tv");
  spot(22, 9, "📺", "Smart TV & entertainment system", "Watch television. Restores fun.", "watch_tv");

  // lounge & bar x 30..42
  room(30, 6, 42, 39, "n", "Lounge & Bar", { at: 36, gw: 3, tint: "#241a33", glass: true });
  p.box(36, 14, 8, 1.4, 1.1, "#e9e1d0"); p.deco(36, 14, 8.2, 1.6, .06, S.gold, 1.1, "#ffe2a0"); p.box(36, 10, 8, .7, 2.4, S.woodDark); for (const x of [32.6, 35, 37.4, 39.8]) { p.deco(x, 10, 1.6, .5, .3, "#6a3bb0", 1.0, "#6a3bb0"); p.deco(x, 10, 1.6, .5, .3, "#c9a24b", 1.6, "#c9a24b"); p.deco(x, 10, 1.6, .5, .3, "#6a3bb0", 2.2, "#6a3bb0"); }
  for (let k = 0; k < 4; k++) p.deco(32.6 + k * 2.4, 15.8, .6, .6, .75, "#15171a");
  sofa(33, 26, 4, "#3b2a52", true); sofa(33, 33, 4, "#3b2a52", true); sofa(40, 26, 4, "#3b2a52", true); sofa(40, 33, 4, "#3b2a52", true); table(36.5, 26, 1.6, 1.4, "#15171a", .4); table(36.5, 33, 1.6, 1.4, "#15171a", .4);
  glowStrip(36, 20, 11, .15, "#6a3bb0", 3.2); glowStrip(36, 7, 11, .15, "#c9a24b", 3.2); plant(31, 37.6); plant(41, 37.6); p.deco(41.8, 28, .2, 16, 3.6, S.glassDark, 0);
  spot(36, 16.8, "🍹", "Bar — refreshments", "Order non-alcoholic drinks and refreshments at the premium bar.", "dance");
  spot(36.5, 29.6, "🎶", "Lounge sofas — socialise", "Purple-and-gold lounge. Sit, socialise and host gatherings.", "dance");

  return { w: p.w, d: p.d, floor: p.floor, wall: p.wall, accent: p.accent, boxes: p.boxes, walls: p.walls, blocks: p.blocks, spots: p.spots, staff: p.staff, labels: p.labels, floors: p.floors, locks: p.locks };
}
