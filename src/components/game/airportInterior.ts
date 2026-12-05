import { Pl, type UniPlan } from "@/components/game/planKit";

/**
 * OASIS INTERNATIONAL AIRPORT: main terminal. One 92 x 108 plan holding two sealed floors joined only by the lift and the escalators:
 *   G (z   3..52)  double-height lobby: information desk, departure / arrival boards, check-in and ticketing, baggage drop and claim, security,
 *                  immigration, customs, business and VIP lounges, shops, passenger assistance, escalators and lift
 *   1 (z -53..0 )  Skyline Restaurant, terminal cafe, viewing balcony, airline offices, careers / management offices, air traffic control room, restrooms
 * Colours: polished marble floor, gold trim, blue and white. The booking, check-in and career screens open the real airport panel (air_* RPCs).
 */
export const AIRPORT_SLUG = "michael-airport";
export const AIRPORT_FLOORS = [{ n: 0, label: "G", name: "Lobby, check-in & lounges" }, { n: 1, label: "1", name: "Restaurant, offices & control room" }] as const;
export const AIRPORT_LANDING: Record<number, [number, number]> = { 0: [40, 10], 1: [40, -8] };

const NAVY = "#14284b", BLUEC = "#1c4f8f", GOLD = "#d9b04c", GOLD2 = "#f0cf72", MARBLE = "#efe7d4", WALL = "#e4ebf1", DARK = "#222a33", SILVER = "#c4ccd2", TEAL = "#2f7bc0";
let cache: UniPlan | null = null;
export const airportPlan = (): UniPlan => (cache ??= build());

function build(): UniPlan {
  const p = new Pl(92, 108, MARBLE, WALL, GOLD);
  const spot = (x: number, z: number, icon: string, label: string, line: string, extra: object = {}) => p.spot(x, z, icon, label, line, extra as never);
  const glow = (x: number, z: number, w: number, d: number, c: string, y = 3.0) => p.deco(x, z, w, d, .08, c, y, c);
  const ring = (x: number, z: number, r: number) => { for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; p.deco(x + Math.cos(a) * r, z + Math.sin(a) * r, .6, .6, .14, GOLD2, 3.0, GOLD2); } p.deco(x, z, r * 1.1, r * 1.1, .1, "#fff1c8", 3.0, "#fff1c8"); p.deco(x, z, .12, .12, 1.0, DARK, 3.1); };
  const trolley = (x: number, z: number) => { p.deco(x, z, .9, 1.3, .12, SILVER, .5); p.deco(x, z - .5, .9, .1, .9, SILVER, .5); };
  const bags = (x: number, z: number) => { p.deco(x, z, .7, .45, .5, "#2f2f35", .12); p.deco(x + .5, z, .5, .4, .4, "#8b2a22", .12); };
  const deskRow = (x: number, z: number, n: number, gap: number, sign: string) => { for (let i = 0; i < n; i++) { p.counter(x + i * gap, z, 5, "#1c3a63"); p.pc(x + i * gap, z - .1); } p.deco(x + (n - 1) * gap / 2, z - 1.0, n * gap, .12, .8, BLUEC, 2.4, TEAL); p.label(x + (n - 1) * gap / 2, z - 1.6, sign); };
  const chairRow = (x: number, z: number, n: number) => { for (let i = 0; i < n; i++) p.deco(x + i * 1.0, z, .7, .7, .5, "#2f5d86", 0); p.box(x + (n - 1) / 2, z, n * 1.0 + .2, .9, .4, "#44566a"); };

  // ================= GROUND FLOOR (z 3..52) =================
  p.floorTint(0, 27.5, 91, 49, "#f1e9d6"); p.floorTint(0, 28, 24, 48, BLUEC); p.floorTint(0, 28, 26, 50, GOLD); p.floorTint(0, 28, 22, 46, "#173f78");
  p.floorTint(0, 28, 11, 11, GOLD); p.floorTint(0, 28, 9, 9, "#f1e9d6");
  p.wl(-46, 2, 46, 2, []);                                                                               // seals the ground floor from the one above
  p.wl(-46, 52.4, -6, 52.4, [], true); p.wl(6, 52.4, 46, 52.4, [], true); p.wl(-6, 52.4, 6, 52.4, [[0, 11]], true);   // glass front, 11 m entrance
  glow(0, 51.8, 58, .14, GOLD2, 3.0); glow(0, 2.8, 80, .14, "#7fb2ff", 3.0);
  ring(0, 28, 5.2); ring(0, 40, 3.2); ring(0, 16, 3.2);                                                    // circular chandeliers
  for (const x of [-22, 22]) for (const z of [18, 38]) { p.box(x, z, 1.3, 1.3, 3.2, "#c8d3de"); p.deco(x, z, 1.5, 1.5, .2, GOLD, 2.9, GOLD2); }   // silver columns with gold bands
  // information desk (centre, a ring of counters around two staff)
  p.counter(0, 24.2, 8); p.counter(0, 31.8, 8); p.box(-4.2, 28, 1.1, 6.4, 1.15, "#1c3a63"); p.box(4.2, 28, 1.1, 6.4, 1.15, "#1c3a63");
  p.deco(0, 28, 6, 4.4, .06, "#2a3a55", .02); p.label(0, 28.2, "INFORMATION");
  p.npc("Information Officer Bisi", -1.4, 28, "female", BLUEC); p.npc("Information Officer Tunde", 1.6, 28, "male", NAVY);
  spot(0, 34.6, "ℹ️", "Information desk", "Staff can direct you to check-in, security, immigration, the lounges and the restaurant upstairs. Open Trips to see your bookings.", { air: "trips" });
  // departure + arrival boards
  p.deco(-18, 2.5, 14, .2, 3.2, "#0b1626", 1.2, "#1d4a86"); p.label(-18, 5.4, "DEPARTURES"); spot(-18, 5.2, "🛫", "Departures board", "Flight number, destination, gate, time and status (on time, boarding, delayed, cancelled).", { air: "board" });
  p.deco(18, 2.5, 14, .2, 3.2, "#0b1626", 1.2, "#0e6a49"); p.label(18, 5.4, "ARRIVALS"); spot(18, 5.2, "🛬", "Arrivals board", "Arriving flights and baggage claim belts.", { air: "board" });
  for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) p.deco(sx * (6 + k * 3.2), 2.55, 2.4, .12, 1.4, "#0b1626", 1.5, sx < 0 ? "#2f7bc0" : "#2e9a6f");
  // baggage claim carousel
  p.box(0, 10, 12, 3.4, .5, "#3a424a"); p.deco(0, 10, 11, 2.6, .12, "#1b2026", .5); for (const x of [-4, 0, 4]) bags(x, 10); p.label(0, 8.2, "BAGGAGE CLAIM");
  spot(0, 12.9, "🧳", "Baggage claim", "Checked bags ride the belt after your flight lands. Your bag tags are listed under Trips.", { air: "trips" });
  // check-in hall (west) and ticketing (east)
  deskRow(-38, 14, 3, 7, "CHECK-IN"); p.npc("Check-in Agent Ngozi", -38, 12.6, "female", BLUEC); p.npc("Check-in Agent Sule", -24, 12.6, "male", NAVY);
  spot(-31, 16.8, "🧳", "Check-in & baggage drop", "Check in for your flight, drop up to three bags and get your boarding pass. Bags beyond the first cost ₦5,000 each.", { air: "trips" });
  deskRow(24, 14, 3, 7, "TICKETING"); p.npc("Ticketing Agent Amaka", 24, 12.6, "female", GOLD); p.npc("Ticketing Agent Emeka", 38, 12.6, "male", NAVY);
  spot(31, 16.8, "🎫", "Ticketing & booking", "Book, cancel or reschedule a flight using your wallet. Only routes that are open are listed.", { air: "book" });
  for (const [x, z] of [[-10, 18], [-12, 20], [10, 18], [12, 20], [-42, 34], [42, 6]] as [number, number][]) trolley(x, z);
  for (const [x, z] of [[-36, 18], [-26, 18], [28, 18], [40, 18]] as [number, number][]) bags(x, z);
  // security / immigration / customs (west block, doors onto the lobby)
  p.room(-46, 20, -34, 29, "e", 24.5, 2.2); p.room(-46, 30, -34, 39, "e", 34.5, 2.2); p.room(-46, 40, -34, 49, "e", 44.5, 2.2);
  p.floorTint(-40, 24.5, 11, 8.6, "#cfd8e0"); p.floorTint(-40, 34.5, 11, 8.6, "#d9d2bd"); p.floorTint(-40, 44.5, 11, 8.6, "#cfd8cf");
  p.box(-40, 24.5, 1.1, 3.2, 2.2, "#7c8791"); p.deco(-40, 24.5, .8, 2.6, .14, "#2f7bc0", 2.2, "#2f7bc0");                  // walk-through scanner gantry
  p.box(-43, 22, 3, .8, .8, "#2d3a48"); p.box(-43, 27, 3, .8, .8, "#2d3a48"); p.label(-40, 21.1, "SECURITY"); p.npc("Security Officer Garba", -43, 24.5, "male", "#2a3138");
  spot(-38.5, 24.5, "🛡️", "Security screening", "Bags are scanned and you walk through the detector. Anyone wanted by the police is stopped here at check-in.", { air: "trips" });
  p.counter(-43, 34.5, 3.2); p.counter(-37.5, 34.5, 3.2); p.label(-40, 31.1, "IMMIGRATION"); p.npc("Immigration Officer Halima", -44.6, 35.8, "female", "#2f5d86");
  spot(-40.25, 36.4, "🛂", "Immigration control", "Your national ID is checked at check-in. Travellers need an ID on file to fly.", { air: "trips" });
  p.box(-42, 44.5, 5, 1.2, .9, "#8a8f94"); p.deco(-42, 44.5, 4.8, 1.0, .06, "#c6ccd1", .9); p.label(-40, 41.1, "CUSTOMS"); p.npc("Customs Officer Yakubu", -44, 46.4, "male", "#3c5a3c");
  spot(-38.4, 44.5, "📦", "Customs", "Declare goods when arriving. Duty is assessed by the customs officers.", {});
  // lounges and passenger assistance (east)
  p.room(30, 20, 46, 31, "w", 25.5, 2.2); p.floorTint(38, 25.5, 15, 10, "#3a2c55"); p.label(38, 21.4, "VIP LOUNGE");
  p.sofa(41, 29.4, 4.5, "#5a3a86"); p.sofa(35, 29.4, 3.4, "#5a3a86"); p.box(38, 26.5, 3, 1.4, .45, "#2b2038"); p.counter(43, 22.4, 4, "#2b2038"); p.npc("VIP Host Chinedu", 43, 23.6, "male", GOLD);
  spot(36.5, 24.2, "👑", "VIP lounge", "A quiet lounge with a private host, drinks and the departure screens.", { home: "relax" });
  p.room(30, 33, 46, 44, "w", 38.5, 2.2); p.floorTint(38, 38.5, 15, 10, "#cfdcea"); p.label(38, 34.4, "BUSINESS LOUNGE");
  p.sofa(41, 42.4, 4.5, "#2f5d86"); p.sofa(35, 42.4, 3.4, "#2f5d86"); p.box(38, 39.5, 3, 1.4, .45, "#44566a"); p.desk(43.6, 36, "#9a7048");
  spot(36.5, 37.2, "💼", "Business lounge", "Wi-Fi, desks and complimentary water for business-class travellers.", { home: "relax" });
  p.counter(36, 49, 6, "#1c3a63"); p.label(36, 47.4, "PASSENGER ASSISTANCE"); p.npc("Assistance Officer Ify", 36, 50.2, "female", BLUEC);
  spot(36, 46.2, "♿", "Passenger assistance", "Help for delayed or cancelled flights, lost bags and travellers who need support. Cancelled flights are refunded automatically.", { air: "trips" });
  // shops (south)
  p.counter(-21, 46, 7, "#26364f"); p.shelf(-21, 49.2, 6.4, "#7a6a4a"); p.label(-21, 44.4, "DUTY FREE"); p.npc("Shop Assistant Kemi", -21, 47.8, "female", GOLD);
  spot(-21, 42.8, "🛍️", "Duty Free", "Perfume, souvenirs and gifts. Paid from your wallet and added to your inventory.", { air: "shop:Duty Free" });
  p.counter(21, 46, 7, "#26364f"); p.shelf(21, 49.2, 6.4, "#4a6a7a"); p.label(21, 44.4, "TRAVEL SHOP"); p.npc("Shop Assistant Dayo", 21, 47.8, "male", TEAL);
  spot(21, 42.8, "🧳", "Travel shop", "Suitcases and neck pillows for the road.", { air: "shop:Travel Shop" });
  // seating + waiting passengers
  for (const x of [-16, 16]) { chairRow(x - 2, 42, 5); chairRow(x - 2, 45, 5); }
  p.npc("Passenger Folake", -15, 40.4, "female", "#b0467a"); p.npc("Passenger Ibrahim", 15, 43.4, "male", "#6a8f3a"); p.npc("Passenger Chika", -26, 20.5, "female", "#d99a2f"); p.npc("Passenger Musa", 28, 22, "male", "#4a6a9a");
  p.plant(-44, 4.6); p.plant(44, 4.6); p.plant(-10, 49.6); p.plant(10, 49.6);
  // vertical circulation
  p.deco(-40, 8, 4.6, 7.4, .12, "#7f8a94", .1); for (let k = 0; k < 6; k++) p.deco(-40, 5.6 + k * 1.1, 4.2, .12, .12, "#aab3bb", .2 + k * .06);
  spot(-40, 11.8, "⏫", "Escalator up", "Escalator to the restaurant, cafe, offices and the viewing balcony.", { tp: [-40, -5.4] });
  spot(40, 8, "🛗", "Lift", "Terminal lift: lobby, then restaurant, offices and control room.", { al: 0 });
  spot(0, 49.6, "🚪", "Terminal exit", "Leave the terminal.", { gov: "exit" });

  // ================= UPPER FLOOR (z -53..0) =================
  p.floorTint(0, -26.5, 91, 51, "#f3ebd9"); p.floorTint(0, -26.5, 14, 50, BLUEC); p.floorTint(0, -26.5, 16, 50, GOLD); p.floorTint(0, -26.5, 12, 48, "#173f78");
  p.wl(-46, 1.5, 46, 1.5, []);
  p.wl(-46, -50.4, 46, -50.4, [], true); glow(0, -49.8, 80, .14, "#9fd0ff", 3.0);                            // viewing balcony glass
  for (let x = -44; x <= 44; x += 4) p.deco(x, -51.6, .12, .12, 1.0, SILVER, 0);                             // balcony railing
  p.deco(0, -52.4, 88, .5, .4, "#8f9aa4", 0); p.label(0, -49.0, "VIEWING BALCONY");
  spot(0, -47.6, "🔭", "Viewing balcony", "Watch the airport from the glass balcony: aircraft land and take off on the runway, and the apron is busy with service vehicles.", {});
  ring(0, -26, 4.4); ring(-28, -34, 2.6); ring(28, -34, 2.6);
  // Skyline Restaurant (west)
  p.room(-46, -46, -14, -24, "s", -26, 3, true); p.floorTint(-30, -35, 31, 21, "#e3d2ae"); p.label(-30, -44.6, "SKYLINE RESTAURANT");
  p.counter(-40, -43.6, 8, "#5a3a22"); p.npc("Chef Adaeze", -40, -45.2, "female", "#f2f2f2"); p.npc("Waiter Sani", -34, -40.4, "male", "#22303f");
  for (const [x, z] of [[-40, -33], [-33, -33], [-26, -33], [-40, -28], [-33, -28], [-20, -33]] as [number, number][]) { p.box(x, z, 1.8, 1.8, .78, "#f4efe4"); for (const d of [-1.3, 1.3]) p.deco(x + d, z, .6, .6, .5, "#7d5b3c"); }
  spot(-30, -26.6, "🍽️", "Skyline Restaurant", "Jollof rice, suya and more. Paid from your wallet; restores hunger.", { air: "shop:Skyline Restaurant" });
  // Terminal cafe (centre-east of the carpet)
  p.room(-12, -46, 12, -34, "s", 0, 3, true); p.floorTint(0, -40, 23, 11, "#d8c6a0"); p.label(0, -44.8, "TERMINAL CAFE");
  p.counter(0, -44.2, 8, "#3a2418"); p.npc("Barista Joy", 0, -45.4, "female", "#f4f1ea"); p.table(-6, -38, 1.8); p.table(6, -38, 1.8);
  spot(0, -35.2, "☕", "Terminal cafe", "Coffee and meat pies.", { air: "shop:Terminal Cafe" });
  p.counter(19, -40, 5, "#26364f"); p.label(19, -42.2, "KIOSK"); p.npc("Kiosk Attendant Wale", 19, -41.4, "male", "#2f5d86");
  spot(19, -37.4, "🥤", "Airport kiosk", "Bottled water and snacks.", { air: "shop:Airport Kiosk" });
  // airline offices + careers / management (east and west)
  p.room(26, -46, 46, -34, "w", -40, 2.2); p.floorTint(36, -40, 20, 12, "#d6dde4"); p.label(36, -44.6, "OASIS AIR OFFICE"); p.desk(40, -42); p.desk(32, -42); p.npc("Airline Officer Funmi", 40, -43.4, "female", BLUEC);
  spot(33.5, -38.4, "✈️", "Airline office", "Oasis Air sales and schedules. Book a seat or review your trips.", { air: "book" });
  p.room(26, -32, 46, -22, "w", -27, 2.2); p.floorTint(36, -27, 20, 10, "#d6d6c6"); p.label(36, -30.6, "CARGO & GROUND HANDLING"); p.desk(40, -28); p.npc("Cargo Officer Audu", 40, -29.4, "male", "#7a6a4a");
  spot(32, -25, "📦", "Cargo & ground handling", "Freight bookings and ramp coordination.", {});
  p.room(-46, -20, -32, -4, "e", -11.5, 2.4); p.floorTint(-39, -12, 13, 15, "#d6dde4"); p.label(-39, -18.6, "CAREERS & HR");
  p.desk(-42, -15); p.desk(-42, -9); p.npc("HR Officer Bolanle", -43.6, -13, "female", "#7a3a6a");
  spot(-37.2, -12, "💼", "Airport careers", "Apply for one of 12 airport jobs, start a shift, complete missions and rank up.", { air: "careers" });
  p.room(-30, -20, -16, -4, "e", -11.5, 2.4); p.floorTint(-23, -12, 13, 15, "#cfd6e0"); p.label(-23, -18.6, "AIRPORT MANAGEMENT");
  p.desk(-26, -16); p.desk(-26, -8); p.npc("Duty Manager Ikenna", -27.6, -12, "male", NAVY);
  spot(-21.2, -12, "🗂️", "Management office", "Flight operations, destinations and appointments. Server-checked: managers, air traffic controllers and admins only.", { air: "manage" });
  p.room(28, -20, 46, -4, "w", -12, 2.4, true); p.floorTint(37, -12, 17, 15, "#10202f"); p.label(37, -18.6, "AIR TRAFFIC CONTROL");
  for (const [x, z] of [[33, -17], [38, -17], [43, -17]] as [number, number][]) { p.box(x, z, 3.4, 1.0, .9, "#1b2833"); p.deco(x, z - .3, 3, .1, .9, "#06141c", .9, "#1fb37a"); }
  p.npc("Controller Obinna", 38, -15.4, "male", "#12293f"); p.npc("Controller Aisha", 43, -15.4, "female", "#12293f");
  spot(33, -12.4, "📡", "Control room", "Controllers sequence take-offs and landings and set flight status: on time, boarding, delayed or cancelled.", { air: "manage" });
  p.room(-10, -20, -2, -4, "s", -6, 2.2); p.room(2, -20, 10, -4, "s", 6, 2.2); p.label(-6, -19, "MEN"); p.label(6, -19, "WOMEN");
  spot(-6, -12, "🚻", "Restroom (men)", "Freshen up.", { home: "restroom" }); spot(6, -12, "🚻", "Restroom (women)", "Freshen up.", { home: "restroom" });
  p.sofa(-6, -2.4, 4, "#2f5d86"); p.sofa(6, -2.4, 4, "#2f5d86");
  p.plant(-44, -2); p.plant(44, -2);
  p.deco(-40, -6, 4.6, 7.4, .12, "#7f8a94", .1); for (let k = 0; k < 6; k++) p.deco(-40, -3.6 - k * 0.0 + (k - 3) * 1.1, 4.2, .12, .12, "#aab3bb", .2 + k * .06);
  spot(-40, -2.4, "⏬", "Escalator down", "Escalator down to the lobby.", { tp: [-40, 10.6] });
  spot(40, -8, "🛗", "Lift", "Terminal lift: lobby, then restaurant, offices and control room.", { al: 1 });
  return { w: p.w, d: p.d, floor: p.floor, wall: p.wall, accent: p.accent, boxes: p.boxes, walls: p.walls, blocks: p.blocks, spots: p.spots, staff: p.staff, labels: p.labels, floors: p.floors, locks: p.locks };
}
