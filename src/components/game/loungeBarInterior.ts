import { Pl, type UniPlan } from "@/components/game/planKit";

/**
 * MICHAEL CITY LOUNGE BAR (premium two-storey lounge). One 60 x 140 plan, three sealed levels (only the level you stand on is drawn, see loungeBand):
 *   Ground (z  30..70) main lounge & bar: long black-marble bar with purple LED + backlit bottles, sofas, round marble tables, DJ / dance zone, host desk, restrooms, staff room, stairs
 *   First  (z -18..28) premium lounge: glass balcony over the main lounge, seating clusters, widescreens, refreshment counter, booths, restrooms, VIP door
 *   VIP    (z -70..-20) private VIP lounge: black marble wall with gold VIP + crown, sectionals, gold-framed tables, private beverage counter, TV (entry needs the existing VIP balance check)
 * Drinks, bartending shifts and the lounge activities run through the venue's "Things to do" services (venue_services rows for michael-lounge-bar).
 */
export const LOUNGE_BAR_SLUG = "michael-lounge-bar";
export const loungeBand = (z: number): [number, number] => z >= 29 ? [29, 71] : z >= -19 ? [-19, 29] : [-71, -19];
export const LOUNGE_LANDING = { up: [-20, 20] as [number, number], down: [-20, 40] as [number, number], vipIn: [0, -35] as [number, number], vipOut: [20, 10] as [number, number] };

const BLK = "#101114", MARB = "#1b1c20", GOLD = "#d9b04c", GLD2 = "#f0cf78", PUR = "#8a3dd8", PINK = "#ff3fb0", LEATH = "#1a1a1f", WAL = "#2a2a30";
let cache: UniPlan | null = null;
export const loungeBarPlan = (): UniPlan => (cache ??= build());

function build(): UniPlan {
  const p = new Pl(60, 140, "#232329", "#2c2c34", PINK);
  const glow = (x: number, z: number, w: number, d: number, c: string, y = 3.0) => p.deco(x, z, w, d, .08, c, y, c);
  const spot = (x: number, z: number, icon: string, label: string, line: string, extra: object = {}) => p.spot(x, z, icon, label, line, extra as never);
  const round = (x: number, z: number) => { p.box(x, z, 1.5, 1.5, .78, "#e9e6dc"); p.deco(x, z, .3, .3, .78, GOLD); p.deco(x, z, 1.1, 1.1, .08, GOLD, .75); };
  const chairs = (x: number, z: number) => { for (const [dx, dz] of [[-1.4, 0], [1.4, 0], [0, 1.3], [0, -1.3]]) p.deco(x + dx!, z + dz!, .7, .7, .5, LEATH); };
  const lounger = (x: number, z: number, w = 3.6) => { p.sofa(x, z, w, LEATH); p.deco(x, z + (z > 0 ? .4 : -.4), w + .1, .1, .08, GOLD, .9); };
  const stairBox = (x: number, z: number) => { for (let k = 0; k < 8; k++) p.box(x, z + k * 1.1, 3.4, 1.0, .22 * (k + 1), "#3a3a44"); };

  // ============================ GROUND LEVEL (z 30..70) ============================
  p.wl(-30, 29.5, 30, 29.5, []);
  p.wl(-30, 69.8, -2.5, 69.8, [], true); p.wl(2.5, 69.8, 30, 69.8, [], true); glow(0, 69.4, 60, .14, PINK, 3.0); glow(0, 30.2, 60, .14, PUR, 3.0);
  // main lounge floor + neon
  p.floorTint(0, 57, 24, 26, "#17171c"); p.floorTint(0, 44.6, 24, .5, PUR); p.floorTint(0, 69, 10, 1.6, "#3a1a5e");
  glow(0, 45.4, 22, .12, PUR, 3.0); glow(-12, 57, .12, 24, PINK, 3.0); glow(12, 57, .12, 24, PINK, 3.0);
  p.wl(-12, 44, -12, 69.5, [[60, 4], [52, 4]], true, 2.6); p.wl(12, 44, 12, 69.5, [[56, 4]], true, 2.6); p.wl(-12, 44.2, 12, 44.2, [[0, 2]], false, 3.1);
  // long bar (black marble, purple LED, backlit bottle shelves, bartenders, stools)
  p.box(0, 49, 16, 1.5, 1.15, MARB); p.deco(0, 49, 16.3, 1.7, .08, BLK, 1.15); p.deco(0, 49.9, 16, .1, .25, PUR, .35, PUR); p.deco(0, 48.2, 16, .12, .08, GOLD, 1.2, GLD2);
  p.deco(0, 45.1, 16, .3, 3.2, "#26262d", .4); for (let i = 0; i < 4; i++) p.deco(0, 44.9, 15, .2, .12, i % 2 ? PINK : PUR, 1.0 + i * .7, i % 2 ? PINK : PUR);
  for (let i = 0; i < 12; i++) p.deco(-6.6 + i * 1.2, 44.8, .22, .22, .5, ["#d9b04c", "#7ad1c0", "#d96a6a", "#8fb4ff"][i % 4]!, 1.1 + (i % 3) * .7);
  p.label(0, 45.6, "LOUNGE BAR"); p.deco(-6.2, 44.7, .9, .12, 1.3, PINK, 3.0, PINK); p.deco(-6.2, 44.7, .1, .12, .9, PINK, 2.2, PINK);   // neon cocktail glass
  p.npc("Bartender Tunde", -3, 47.2, "male", "#101114"); p.npc("Bartender Amara", 3, 47.2, "female", "#101114");
  for (let i = 0; i < 8; i++) p.deco(-7 + i * 2, 50.8, .55, .55, .8, "#2a2a30");
  spot(-3, 51.6, "🍸", "Bar counter", "Order a drink at the bar. Open ⭐ Things to do for the drinks menu and the bartending shift.");
  spot(3, 51.6, "🥂", "Cocktail menu", "Signature cocktails, soft drinks, mocktails and bottle service. Pay from your wallet through Things to do.");
  // sofa clusters + round marble tables
  for (const s of [-1, 1]) { lounger(s * 8, 62.5, 3.8); round(s * 8, 59.5); lounger(s * 8, 56.5, 3.8); }
  round(-2.4, 58); chairs(-2.4, 58); round(2.4, 63); chairs(2.4, 63);
  // entertainment zone (DJ booth, speakers, small dance floor) in the west bay
  p.floorTint(-20, 61, 14, 12, "#1a1226"); p.floorTint(-20, 60, 8, 8, "#2d1650"); p.floorTint(-20, 60, 6, 6, "#4a1f78"); glow(-20, 55.2, 12, .1, PINK, 2.9);
  p.box(-20, 66, 5, 1.3, 1.1, "#222"); p.deco(-20, 65.7, 3.2, .8, .06, "#102640", 1.12, "#2d6f8a"); p.deco(-22.6, 65.7, 1.1, 1.1, .1, PINK, 1.12, PINK); p.deco(-17.4, 65.7, 1.1, 1.1, .1, PUR, 1.12, PUR);
  for (const x of [-25.3, -14.7]) p.box(x, 66, 1.3, 1.1, 2.4, BLK); p.label(-20, 68.2, "DJ BOOTH & DANCE FLOOR"); p.npc("DJ Kelechi", -20, 67.2, "male", "#101114");
  spot(-20, 63.4, "🎧", "DJ booth", "The DJ plays the lounge sound system. The dance floor is open to everyone.");
  p.npc("Dancer Ify", -21.5, 59, "female", "#a0306e"); p.npc("Dancer Bayo", -18.5, 60, "male", "#2f3f7a"); p.label(-20, 54, "DANCE FLOOR");
  // host/reception desk + restrooms + staff room
  p.box(8, 66.6, 5, 1.0, 1.1, "#3a2a55"); p.deco(8, 66.6, 5.2, 1.2, .07, GOLD, 1.1, GLD2); p.label(8, 68.4, "RECEPTION"); p.npc("Receptionist Tola", 8, 65.2, "female", "#101114");
  spot(8, 68, "🛎️", "Reception", "Welcome to Lounge Bar. Tables are first come first served; the first-floor lounge is up the stairs.");
  p.room(14, 46, 28, 52, "w", 49, 1.8); p.room(14, 54, 28, 60, "w", 57, 1.8); p.label(21, 51.2, "MEN"); p.label(21, 59.2, "WOMEN");
  p.room(-28, 44, -14, 54, "e", 49, 1.8); p.label(-21, 53, "STAFF ONLY"); p.shelf(-27.2, 49, 6, WAL, true); p.npc("Service Staff Ibe", -22, 47, "male", "#101114");
  p.wl(-14, 30.5, 14, 30.5, [[0, 3]]); p.label(0, 32, "STAFF / SERVICE ENTRANCE (rear)"); p.npc("Server Chioma", 6, 41, "female", "#101114"); p.npc("Server Dayo", -6, 41, "male", "#101114");
  stairBox(-23, 31.6); p.label(-23, 41, "STAIRS ▲ FIRST FLOOR");
  spot(-20, 42.2, "🪜", "Stairs ▲ First floor", "Up to the premium lounge with the glass balcony.", { tp: LOUNGE_LANDING.up });
  p.label(0, 69, "◀ EXIT ▶"); p.plant(-27, 68); p.plant(27, 68);

  // ============================ FIRST FLOOR (z -18..28) ============================
  p.wl(-30, 28.5, 30, 28.5, []); p.wl(-30, -18.5, 30, -18.5, []);
  p.floorTint(0, 5, 59, 45, "#1c1c22"); p.floorTint(0, 14, 24, 24, "#201a2c"); glow(0, 2.2, 24, .12, GOLD, 3.0); glow(0, 25.8, 24, .12, PINK, 3.0);
  p.label(0, 4.6, "PREMIUM LOUNGE · FIRST FLOOR");
  p.wl(-12, 26.5, 12, 26.5, [], true, 1.2); p.deco(0, 26.5, 24, .12, .08, GOLD, 1.2, GLD2); p.label(0, 24.6, "GLASS BALCONY — overlooks the main lounge");
  spot(0, 25.4, "🥂", "Balcony view", "From the glass balcony you can see the bar, the dance floor and the front door below.");
  p.wl(-12, 3, -12, 25, [[16, 4]], false, 3.1); p.wl(12, 3, 12, 25, [[10, 4]], false, 3.1); p.wl(-12, 2.6, 12, 2.6, []);
  for (const s of [-1, 1]) { lounger(s * 8, 22, 3.6); round(s * 8, 19.5); lounger(s * 8, 17, 3.6); }
  for (const [x, z] of [[-2.5, 14], [2.5, 14], [-2.5, 9], [2.5, 9]] as [number, number][]) { round(x, z); chairs(x, z); }
  for (const x of [-7, 0, 7]) p.deco(x, 2.9, 4.5, .12, 1.8, "#0b1018", 1.5, "#2d6f8a"); p.label(0, 3.8, "WIDESCREENS");
  for (const [x, z] of [[-6, 12], [0, 18], [6, 12]] as [number, number][]) { p.deco(x, z, 2.6, 2.6, .1, GOLD, 5.2, GLD2); p.deco(x, z, 1.4, 1.4, .1, GLD2, 5.0, GLD2); }
  p.box(26, 14, 1.4, 8, 1.15, MARB); p.deco(26, 14, 1.6, 8.2, .08, BLK, 1.15); p.deco(25.2, 14, .1, 8, .2, PUR, .4, PUR); p.label(24, 14, "REFRESHMENT COUNTER");
  p.npc("Server Halima", 27.4, 12, "female", "#101114"); p.npc("Bartender Kofi", 27.4, 16, "male", "#101114");
  spot(24.2, 12, "🍹", "Refreshment counter", "Soft drinks and light bites for the first floor. Open ⭐ Things to do to order.");
  for (let i = 0; i < 3; i++) { p.box(-27, 8 + i * 6, 2.4, 4.4, 1.2, "#3a2a55"); p.deco(-27.9, 8 + i * 6, .5, 4.4, 1.0, "#3a2a55", .5); p.deco(-26.2, 8 + i * 6, 1.0, 1.0, .06, GOLD, .78); }
  p.label(-26.5, 3.2, "BOOTHS"); p.npc("Host Seun", -17, 23, "male", "#101114");
  p.room(14, -16, 28, -6, "s", 21, 1.8); p.label(21, -7, "RESTROOMS"); p.room(-28, -16, -14, -6, "s", -21, 1.8); p.label(-21, -7, "STAFF");
  // VIP door (black framed, illuminated sign) -> sealed VIP level; entry uses the existing VIP rule (balance of ₦5,000,000+)
  p.deco(29.6, 6, .3, 3.4, 3.2, BLK); p.deco(29.4, 6, .12, 2.6, 2.6, "#2a1346"); p.deco(29.3, 6, .1, 2, .6, GOLD, 3.3, GLD2); p.label(27.5, 8.4, "VIP");
  p.npc("VIP Attendant Zara", 26.8, 3.4, "female", "#101114");
  spot(27.6, 6, "👑", "VIP lounge door", "The VIP lounge is for members who keep a balance of ₦5,000,000 or more.", { tp: LOUNGE_LANDING.vipIn, vipOnly: true } as never);
  spot(-20, 22.4, "🪜", "Stairs ▼ Ground floor", "Down to the main lounge and bar.", { tp: LOUNGE_LANDING.down });
  stairBox(-16, 4); p.label(-16, 13.6, "STAIRS ▼");

  // ============================ VIP LOUNGE (z -70..-20) ============================
  p.wl(-30, -19.5, 30, -19.5, []); p.wl(-30, -70.3, 30, -70.3, []);
  p.room(-7, -56, 7, -32, "s", 0, 2.4); p.floorTint(0, -44, 13.4, 23.4, "#241633"); p.floorTint(0, -43, 8, 8, "#3a1a5e");
  p.deco(0, -55.6, 13, .3, 5.0, BLK); p.label(0, -54.6, "VIP"); p.deco(0, -55.3, 3.2, .1, 2.2, GOLD, 1.4, GLD2); for (const x of [-1.2, 0, 1.2]) p.deco(x, -55.2, .5, .1, .8, GLD2, 3.6, GLD2);   // gold VIP lettering block + crown
  p.deco(0, -55.2, 2.4, .1, .35, GOLD, 3.2, GLD2); for (const x of [-5, 5]) p.deco(x, -55.3, .14, .08, 4.4, GOLD, .3, GLD2);
  for (const s of [-1, 1]) { p.sofa(s * 4.6, -50, 3.6, LEATH); p.sofa(s * 4.6, -37, 3.6, LEATH); p.box(s * 5.6, -44, 1.2, 4, .7, LEATH); round(s * 3, -43.5); p.deco(s * 3, -43.5, 1.9, 1.9, .06, GOLD, .84, GLD2); }
  p.box(-6.2, -34.6, 1.0, 4, 1.15, MARB); p.deco(-6.2, -34.6, 1.2, 4.2, .08, BLK, 1.15); p.label(-6.2, -36.8, "PRIVATE BAR"); p.npc("VIP Bartender Rotimi", -4.6, -34.6, "male", "#101114");
  p.deco(6.8, -48, .12, 5, 2.4, "#0b1018", 1.0, "#2d6f8a"); p.label(6, -48, "TV");
  p.npc("VIP Attendant Zara", 0, -52.6, "female", "#101114");
  spot(-5.2, -34.6, "🍾", "Private beverage counter", "Champagne and premium spirits served at your sofa. Open ⭐ Things to do to order.");
  spot(0, -33.2, "🚪", "Back to the lounge", "Leave the VIP lounge and return to the first-floor lounge.", { tp: LOUNGE_LANDING.vipOut });
  p.label(0, -31.6, "VIP LOUNGE ENTRANCE");

  return { w: p.w, d: p.d, floor: p.floor, wall: p.wall, accent: p.accent, boxes: p.boxes, walls: p.walls, blocks: p.blocks, spots: p.spots, staff: p.staff, labels: p.labels, floors: p.floors, locks: p.locks };
}
