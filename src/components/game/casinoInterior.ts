import { Pl, type UniPlan } from "@/components/game/planKit";

/**
 * OASIS GRAND CASINO interior. One 56 x 120 plan holding three sealed floors joined only by the lift and the stairs:
 *   G  (z  20..58)  lobby, reception, main gaming hall (slots, roulette, card tables), VIP reception, restrooms, security office, lift, stairs
 *   F1 (z -20..18)  restaurant, balcony over the atrium, lounge, VIP reception desk, three private gaming rooms
 *   F2 (z -60..-22) VIP lounge, private event room, entertainment room, executive office, staff facilities, security monitoring, storage
 * Purple ambient light, gold trims, marble floors, chandeliers. Rooms marked VIP are locked to players with VIP access (zone "vip").
 */
export const CASINO_SLUG = "michael-casino";
export const CASINO_VIP_MIN = 5_000_000;
export const CASINO_FLOORS = [{ n: 0, label: "G", name: "Casino floor" }, { n: 1, label: "1", name: "Restaurant & VIP rooms" }, { n: 2, label: "2", name: "VIP lounge & offices", vip: true }] as const;
/** Where the lift deposits you per floor. */
export const CASINO_LANDING: Record<number, [number, number]> = { 0: [22, 43], 1: [22, 11], 2: [22, -30] };
export type CasinoGame = "slots" | "roulette" | "dice" | "coin";

const PURPLE = "#3b1458", PURP2 = "#6d2aa8", GOLD = "#d9b04c", GOLD2 = "#f0cf72", DARK = "#1b1722", MARBLE = "#ece5d6", WALL = "#d9cfe6", FELT = "#0e5a36", WOODD = "#3a2418";
let cache: UniPlan | null = null;
export const casinoPlan = (): UniPlan => (cache ??= build());

function build(): UniPlan {
  const p = new Pl(56, 120, MARBLE, WALL, GOLD);
  const spot = (x: number, z: number, icon: string, label: string, line: string, extra: object = {}) => p.spot(x, z, icon, label, line, extra as never);
  const glow = (x: number, z: number, w: number, d: number, c: string, y = 3.0) => p.deco(x, z, w, d, .08, c, y, c);
  const chandelier = (x: number, z: number, r = 1.6) => { p.deco(x, z, .1, .1, .9, DARK, 3.1); p.deco(x, z, r * 2, r * 2, .12, GOLD, 2.6, GOLD2); p.deco(x, z, r * 1.2, r * 1.2, .5, "#fff1c8", 2.2, "#fff1c8"); };
  const slot = (x: number, z: number, face: 1 | -1) => { p.box(x, z, 1.1, .9, 1.9, "#2a1040"); p.deco(x, z + face * .5, .9, .08, .6, "#101018", 1.2, PURP2); p.deco(x, z + face * .52, .9, .06, .2, GOLD, 1.0, GOLD2); p.deco(x, z + face * 1.3, .5, .5, .45, "#2f2338"); };
  const roulette = (x: number, z: number) => { p.box(x, z, 4.0, 1.9, .95, WOODD); p.deco(x, z, 3.6, 1.5, .06, FELT, .95); p.deco(x - 1.0, z, 1.1, 1.1, .12, GOLD, .98, GOLD2); p.deco(x - 1.0, z, .5, .5, .2, "#7a1620", 1.1); for (let k = 0; k < 4; k++) p.deco(x + .4 + k * .45, z, .35, .5, .04, k % 2 ? "#a5162b" : "#111", 1.0); };
  const card = (x: number, z: number) => { p.box(x, z, 3.2, 1.7, .95, WOODD); p.deco(x, z, 2.9, 1.4, .06, FELT, .95); for (const d of [-1, 0, 1]) p.deco(x + d * .9, z + 1.2, .5, .5, .5, "#2f2338"); };
  const sofa = (x: number, z: number, w = 3.2, c = PURP2) => p.sofa(x, z, w, c);
  const dineTable = (x: number, z: number) => { p.box(x, z, 1.6, 1.6, .78, "#f4efe4"); p.deco(x, z, .5, .5, .3, GOLD, .8, GOLD2); for (const [dx, dz] of [[-1.3, 0], [1.3, 0], [0, -1.3], [0, 1.3]] as [number, number][]) p.deco(x + dx, z + dz, .55, .55, .5, "#5b2a82"); };

  // ================= GROUND FLOOR (z 20..58) =================
  p.floorTint(0, 39, 55, 38, "#efe8d8"); p.floorTint(0, 32, 44, 24, PURPLE); p.floorTint(0, 32, 40, 20, "#4a1c6e"); p.floorTint(0, 50, 18, 12, "#d6c28a"); p.floorTint(0, 50, 12, 8, "#2d2437");
  p.wl(-28, 19, 28, 19, []);                                                                   // seals the ground floor from the one above
  p.wl(-28, 58.4, -5, 58.4, [], true); p.wl(5, 58.4, 28, 58.4, [], true); p.wl(-5, 58.4, 5, 58.4, [[0, 8]], true);   // curved-glass front (flat here), 8 m doors
  glow(0, 57.2, 40, .14, GOLD2, 3.0); glow(0, 20.4, 52, .14, "#b27aff", 3.0);
  chandelier(0, 51, 2.0); chandelier(0, 40, 1.8); chandelier(-12, 30, 1.4); chandelier(12, 30, 1.4); chandelier(0, 28, 1.6);
  for (const x of [-16, 16]) for (const z of [38, 46]) { p.box(x, z, 1.2, 1.2, 3.2, "#2a2230"); p.deco(x, z, 1.4, 1.4, .2, GOLD, 2.9, GOLD2); }   // gold-banded columns
  // luxury dressing: red-carpet runner with gold edging, a marble medallion in the hall, mirrored gold wall panels, neon strips
  p.floorTint(0, 47.5, 8.4, 21, GOLD); p.floorTint(0, 47.5, 7.2, 20.2, "#7a1020");
  p.floorTint(0, 31.5, 11, 9, GOLD2); p.floorTint(0, 31.5, 9.6, 7.8, "#2a0e4a"); p.floorTint(0, 31.5, 5.2, 4.4, GOLD); p.floorTint(0, 31.5, 4.2, 3.4, "#4a1c6e");
  for (const z of [30, 34, 49, 53]) { p.deco(27.55, z, .16, 3.2, 2.5, "#2a1c36", 0.2); p.deco(27.45, z, .06, 2.6, 1.9, "#bfa4d8", 0.5, "#7f5fb0"); p.deco(27.4, z, .08, 3.4, .12, GOLD, 2.6, GOLD2); p.deco(27.4, z, .08, 3.4, .12, GOLD, 0.2, GOLD2); }
  glow(0, 57.6, 30, .1, "#ff4fa3", 2.6); glow(-27.5, 48, .1, 18, "#9b6bff", 2.8); glow(0, 20.7, 40, .1, "#ffd24a", 2.5);
  chandelier(0, 31.5, 2.4); chandelier(-12, 44, 1.5); chandelier(12, 50, 1.5);
  for (const x of [-22, -18, 18, 22]) p.plant(x, 57);
  // reception
  p.counter(-12, 51.5, 10, "#241a30"); p.deco(-12, 51.1, 9.4, .1, .6, PURP2, .6, PURP2); p.label(-12, 53.4, "RECEPTION"); p.npc("Receptionist Zainab", -12, 50.2, "female", PURP2); p.npc("Concierge Kelechi", -8, 50.2, "male", DARK);
  p.deco(-12, 48.7, 8, .2, 2.4, "#0f0b16", 0); p.deco(-12, 48.8, 6.4, .1, .8, GOLD, 1.5, GOLD2); p.label(-12, 47.8, "OASIS GRAND CASINO");
  // lobby lounge + planters
  sofa(12, 54.6, 3.6); sofa(18, 54.6, 3.6); p.box(15, 52.2, 3.2, 1.2, .45, "#2f2338"); p.label(15, 56.2, "LOBBY LOUNGE"); p.plant(-22, 55.6); p.plant(22, 55.6); p.plant(-4, 55.6); p.plant(4, 55.6);
  // VIP reception
  p.counter(16, 45, 6, "#1b1722"); p.deco(16, 44.6, 5.8, .1, .6, GOLD, .6, GOLD2); p.label(16, 47, "VIP RECEPTION"); p.npc("VIP Host Chioma", 16, 43.8, "female", GOLD);
  // restrooms (west)
  p.room(-28, 39, -21, 45, "e", 42, 1.6); p.room(-28, 45, -21, 51, "e", 48, 1.6); p.label(-24.5, 45.4, "MEN"); p.label(-24.5, 51.4, "WOMEN");
  p.deco(-26, 40, 4, .5, .9, "#eef1f3"); p.deco(-26, 46, 4, .5, .9, "#eef1f3");
  // main gaming hall
  for (let i = 0; i < 7; i++) { slot(-26 + i * 2.5, 22.6, 1); slot(-26 + i * 2.5, 31.6, -1); }
  for (let i = 0; i < 7; i++) { p.deco(-26 + i * 2.5, 24.3, .5, .5, .5, "#2f2338"); p.deco(-26 + i * 2.5, 29.9, .5, .5, .5, "#2f2338"); }
  p.label(-17, 20.9, "SLOT MACHINES");
  for (const x of [-3, 5, 13]) { roulette(x, 25); p.npc("Croupier " + ["Tunde", "Ada", "Femi"][[-3, 5, 13].indexOf(x)], x, 23.2, [-3, 5, 13].indexOf(x) === 1 ? "female" : "male", "#a5162b"); }
  p.label(5, 21.0, "ROULETTE");
  for (const [x, z] of [[-2, 36], [5, 36], [12, 36], [19, 27]] as [number, number][]) card(x, z);
  p.npc("Dealer Bisi", 5, 34.2, "female", "#a5162b"); p.npc("Dealer Ola", -2, 34.2, "male", "#a5162b"); p.label(5, 38.2, "CARD & DICE TABLES");
  // security office (north-east of the hall)
  p.room(21, 20, 28, 27, "s", 24.5, 1.6); p.desk(25, 22.4, "#2a2230", 2.4); p.screen(25, 20.6, 4, "#153e54"); p.npc("Security Chief Garba", 24.5, 24.4, "male", DARK); p.label(24.5, 26.0, "SECURITY OFFICE");
  // lift (east wall) and stairs
  p.box(26, 43, 4, 6, 3.2, "#241a30", { blk: true }); p.deco(23.9, 43, .12, 3, 2.6, "#c8b27a", 0, GOLD2); p.deco(23.8, 43, .08, .5, .5, "#46d36a", 2.7, "#46d36a"); p.label(22.4, 46.6, "LIFT");
  for (let k = 0; k < 7; k++) p.box(25.6, 30.2 + k * 1.1, 4.8, 1.0, .24 * (k + 1), "#d8cfbc");
  p.deco(22.9, 33.6, .1, 8, 1.0, GOLD, 0, GOLD2); p.label(25.6, 38.6, "STAIRS ▲ RESTAURANT & VIP");
  p.label(0, 56, "◀ EXIT ▶");

  // ================= FIRST FLOOR (z -20..18) =================
  p.floorTint(0, -1, 55, 38, "#e9dfc9"); p.wl(-28, -19.2, 28, -19.2, []); p.wl(-28, 18.2, 28, 18.2, []);
  glow(0, 17, 52, .14, GOLD2, 3.0); glow(0, -18.5, 52, .14, "#b27aff", 3.0);
  // balcony overlooking the atrium (south strip)
  p.deco(0, 17.2, 54, .15, 1.1, "#8fc3d0", 0); p.deco(0, 17.0, 54.4, .3, .1, GOLD, 1.1, GOLD2); p.label(0, 16.0, "BALCONY · ATRIUM VIEW");
  for (const x of [-18, -6, 6, 16]) { sofa(x, 14.2, 3.6, "#5b2a82"); p.box(x, 11.8, 2.2, 1.0, .42, "#2f2338"); }
  p.plant(-26, 16); p.plant(-2, 16); p.plant(26, 16); chandelier(-12, 9, 1.4); chandelier(10, 9, 1.4);
  // restaurant (west)
  p.room(-28, -19, -4, 5, "s", -15, 2.4); p.floorTint(-16, -7, 23, 23, "#f4eadb"); p.label(-16, -17.8, "RESTAURANT & DINING");
  for (const [x, z] of [[-24, -12], [-17, -12], [-10, -12], [-24, -4], [-17, -4], [-10, -4]] as [number, number][]) dineTable(x, z);
  p.counter(-16, -18.0, 12, "#2a1c14"); p.npc("Chef Emeka", -16, -17.0, "male", "#f4f1ea"); p.npc("Waiter Seun", -9, -8.6, "male", DARK); chandelier(-16, -8, 2.0);
  // lounge (middle)
  p.floorTint(4, -2, 14, 14, "#d9c9a0"); p.label(3, -7.9, "PRIVATE LOUNGE");
  sofa(0, -5.8, 3.6, "#5b2a82"); sofa(6.5, -5.8, 3.6, "#5b2a82"); p.box(3, -3.6, 2.4, 1.2, .45, "#2f2338"); p.counter(-0.5, 1, 4, "#241a30"); p.npc("Barman Dapo", -0.5, -.3, "male", DARK);
  // VIP reception desk + three private gaming rooms (VIP only)
  p.counter(12, 5, 6, "#1b1722"); p.label(12, 6.9, "VIP RECEPTION"); p.npc("VIP Host Mercy", 12, 3.8, "female", GOLD);
  const vipRoom = (x0: number, x1: number, n: number) => {
    p.room(x0, -19, x1, -9, "s", (x0 + x1) / 2, 2.0); p.floorTint((x0 + x1) / 2, -14, x1 - x0 - .6, 9, "#4a1c6e");
    p.lock((x0 + x1) / 2, -9, 1.1, .5, "vip", "VIP GAMING ROOM " + n);
    card((x0 + x1) / 2, -14.5); sofa((x0 + x1) / 2, -17.6, 3.0, "#5b2a82"); p.label((x0 + x1) / 2, -18.2, "VIP ROOM " + n); p.npc("Private Dealer " + n, (x0 + x1) / 2, -12.8, n === 2 ? "male" : "female", "#a5162b");
  };
  vipRoom(-3.5, 6.5, 1); vipRoom(6.5, 16.5, 2); vipRoom(16.5, 28, 3);
  // lift + stairs
  p.box(26, 11, 4, 6, 3.2, "#241a30", { blk: true }); p.deco(23.9, 11, .12, 3, 2.6, "#c8b27a", 0, GOLD2); p.deco(23.8, 11, .08, .5, .5, "#46d36a", 2.7, "#46d36a"); p.label(22.4, 14.6, "LIFT");
  for (let k = 0; k < 6; k++) p.box(25.6, 0 + k * 1.1, 4.8, 1.0, .24 * (k + 1), "#d8cfbc"); p.label(25.6, 6.2, "STAIRS ▲ VIP LEVEL");
  p.box(25.6, 16.2, 4.8, 1.2, .5, "#d8cfbc"); p.label(25.6, 17.2, "STAIRS ▼ CASINO FLOOR");

  // ================= SECOND FLOOR: VIP (z -60..-22) =================
  p.floorTint(0, -41, 55, 38, "#e4d6c4"); p.wl(-28, -21.4, 28, -21.4, []); p.wl(-28, -59.4, 28, -59.4, []);
  glow(0, -23, 52, .14, GOLD2, 3.0); glow(0, -58.8, 52, .14, "#b27aff", 3.0);
  // north row of rooms (door south)
  p.room(-28, -59, -4, -44, "s", -16, 2.4); p.floorTint(-16, -51.5, 23, 14, "#4a1c6e"); p.label(-16, -58, "VIP LOUNGE");
  sofa(-22, -57, 3.6, "#5b2a82"); sofa(-14, -57, 3.6, "#5b2a82"); sofa(-8, -50, 3, "#5b2a82"); p.counter(-22, -48, 8, "#241a30"); p.npc("VIP Barman Tobi", -22, -49.2, "male", DARK); card(-15, -51); chandelier(-16, -51, 2.0);
  p.room(-4, -59, 12, -44, "s", 4, 2.0); p.label(4, -58, "PRIVATE EVENT ROOM"); p.table(4, -52, 5, "#3a2418"); for (const x of [2, 4, 6]) { p.deco(x, -55.1, .6, .6, .5, "#5b2a82"); p.deco(x, -48.9, .6, .6, .5, "#5b2a82"); } p.screen(4, -58.6, 6); chandelier(4, -51, 1.6);
  p.room(12, -59, 28, -44, "s", 20, 2.4); p.label(20, -58, "ENTERTAINMENT ROOM"); p.screen(20, -58.5, 9, "#1c3a6e"); sofa(16, -50, 3.8, "#5b2a82"); sofa(24, -50, 3.8, "#5b2a82"); p.box(20, -52, 4, 1.4, .45, "#2f2338"); p.label(20, -46.4, "Lounge & big screen");
  // south row (door north)
  p.room(-28, -38, -14, -22, "n", -21, 2.0); p.label(-21, -37, "EXECUTIVE OFFICE"); p.desk(-21, -34.6, WOODD, 3.2); p.pc(-21, -32.6); p.npc("Casino Manager Obi", -21, -35.9, "male", DARK); sofa(-24, -24.2, 3.0, "#5b2a82");
  p.room(-14, -38, -2, -22, "n", -8, 2.0); p.label(-8, -37, "STAFF FACILITIES"); for (const x of [-12, -10, -8, -6, -4]) p.locker(x, -36.6, 1.6); p.table(-8, -29, 2.6, "#6b5a4a");
  p.room(-2, -38, 10, -22, "n", 4, 2.0); p.label(4, -37, "SECURITY MONITORING"); for (const k of [-1, 0, 1]) p.screen(4 + k * 3.4, -37.4, 3, "#153e54"); p.desk(4, -33.4, "#2a2230", 3.4); p.npc("Monitor Officer Sade", 4, -34.8, "female", DARK);
  p.room(10, -30, 16, -22, "n", 13, 1.6); p.label(13, -29.4, "STORAGE"); for (const x of [11.4, 14.6]) p.shelf(x, -29, 2.2);
  // lift lobby (east) and stairs
  p.wl(16.4, -38, 16.4, -22, [[-30, 0]]);
  p.box(26, -30, 4, 6, 3.2, "#241a30", { blk: true }); p.deco(23.9, -30, .12, 3, 2.6, "#c8b27a", 0, GOLD2); p.deco(23.8, -30, .08, .5, .5, "#46d36a", 2.7, "#46d36a"); p.label(22.4, -33.6, "LIFT");
  p.label(22, -24.6, "STAIRS ▼ VIP RECEPTION");

  // ================= SPOTS =================
  spot(0, 56.4, "🚪", "Exit — casino doors", "Step outside onto the forecourt.", { gov: "exit" });
  spot(-12, 53.6, "💼", "Reception", "Welcome to Oasis Grand Casino. Gaming floor straight ahead, restaurant and VIP rooms upstairs.");
  spot(16, 48.2, "👑", "VIP reception", "VIP access opens the private gaming rooms and the VIP lounge. It is granted to players with a balance of ₦5,000,000 or more.", { casino: "vip" });
  spot(15, 50.0, "🛋️", "Lobby lounge", "Take a seat and watch the floor.", { home: "relax" });
  for (const [x, z] of [[-20, 25.9], [-9, 25.9], [-14, 28.4], [-3, 28.4]] as [number, number][]) spot(x, z, "🎰", "Slot machine", "Spin the reels. Pays up to ×20. Gamble responsibly.", { casino: "slots" });
  for (const x of [-3, 5, 13]) spot(x, 27.4, "🔴", "Roulette table", "Place your bet on red, black or green (×1.95 / ×14).", { casino: "roulette" });
  spot(-2, 33.4, "🎲", "Dice table", "Call a number from 1 to 6. Pays ×5.5.", { casino: "dice" });
  spot(5, 33.4, "🪙", "Coin table", "Heads or tails. Pays ×1.95.", { casino: "coin" });
  spot(12, 33.4, "🎲", "Dice table", "Call a number from 1 to 6. Pays ×5.5.", { casino: "dice" });
  spot(19, 29.4, "🪙", "Card & coin table", "Heads or tails at the corner table.", { casino: "coin" });
  spot(24.5, 25.6, "🛡️", "Security office", "Casino security: CCTV on every floor, ID checks at the VIP desk.");
  spot(-24.5, 42, "🚻", "Restroom (men)", "Freshen up.", { home: "restroom" });
  spot(-24.5, 48, "🚻", "Restroom (women)", "Freshen up.", { home: "restroom" });
  spot(22, 43, "🛗", "Lift", "Casino lift: casino floor, restaurant & VIP rooms, VIP lounge.", { cl: 0 });
  spot(20.8, 33.4, "🪜", "Stairs to the restaurant", "Stairs up to the restaurant, lounge and VIP gaming rooms.", { tp: [20.8, 6.6] });
  spot(-16, -7.6, "🍽️", "Restaurant", "Order a meal from the kitchen. Restores hunger.", { home: "eat_amala" });
  spot(-0.5, 2.6, "🍸", "Lounge bar", "A drink at the private lounge bar.", { home: "dance" });
  spot(3, -2.0, "🛋️", "Private lounge", "Sink into the sofas.", { home: "relax" });
  spot(12, 7.6, "👑", "VIP reception", "VIP host desk: VIP access starts at a ₦5,000,000 balance.", { casino: "vip" });
  spot(1.5, -11.6, "🎲", "VIP dice table", "Private room 1: high-limit dice.", { casino: "dice" });
  spot(11.5, -11.6, "🪙", "VIP coin table", "Private room 2: high-limit coin toss.", { casino: "coin" });
  spot(22.2, -11.6, "🔴", "VIP roulette", "Private room 3: roulette for VIP members.", { casino: "roulette" });
  spot(22, 11, "🛗", "Lift", "Casino lift: casino floor, restaurant & VIP rooms, VIP lounge.", { cl: 1 });
  spot(20.8, 6.6, "🪜", "Stairs up", "Stairs up to the VIP level. VIP members only.", { tp: [20.8, -26.6], vipOnly: true });
  spot(20.8, 17.0, "🪜", "Stairs down", "Stairs down to the casino floor.", { tp: [20.8, 36] });
  spot(-22, -46.4, "🍸", "VIP lounge bar", "Private bar for VIP members.", { home: "dance" });
  spot(-15, -49, "🃏", "VIP card table", "Private high-limit table.", { casino: "coin" });
  spot(4, -47.4, "📅", "Private event room", "Book private parties and board meetings here.");
  spot(20, -47, "📺", "Entertainment room", "Big-screen sports and shows.", { home: "watch_tv" });
  spot(-21, -30.6, "💼", "Executive office", "The casino manager's office.");
  spot(-8, -31, "🧰", "Staff facilities", "Lockers and the staff break table.");
  spot(4, -32, "📹", "Security monitoring", "Every camera in the building is recorded here.");
  spot(22, -30, "🛗", "Lift", "Casino lift: casino floor, restaurant & VIP rooms, VIP lounge.", { cl: 2 });
  spot(20.8, -26.6, "🪜", "Stairs down", "Stairs down to the restaurant and VIP rooms.", { tp: [20.8, 8.6] });
  return { w: p.w, d: p.d, floor: p.floor, wall: p.wall, accent: p.accent, boxes: p.boxes, walls: p.walls, blocks: p.blocks, spots: p.spots, staff: p.staff, labels: p.labels, floors: p.floors, locks: p.locks };
}
