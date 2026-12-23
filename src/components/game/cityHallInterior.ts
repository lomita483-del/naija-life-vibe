import { Pl, type UniPlan } from "@/components/game/planKit";

/**
 * MICHAEL CITY CITY HALL (Civic Centre). One 80 x 144 plan holding three sealed floors, linked by the grand staircase and the lifts
 * (floor-change hotspots teleport the player to the matching landing; only the floor you are on is drawn, see cityHallBand):
 *   G  (z  24..72)  Reception & Lobby, security checkpoint, information desk, Public Service & Administrative Area, admin offices, restrooms, stairs + lifts
 *   F1 (z -24..22)  City Council Chamber, meeting rooms, admin departments, records, conference room, restrooms, lobby balcony (gallery)
 *   F2 (z -72..-26) Mayor's Executive Office with private reception, Deputy Mayor, executive meeting room, senior offices, archive, viewing balcony
 * Real economy/admin actions run through the venue's "Things to do" services (venue_services rows for michael-city-hall).
 */
export const CITY_HALL_SLUG = "michael-city-hall";
/** Vertical extent of each floor: the renderer only draws the floor the player stands on. */
export const cityHallBand = (z: number): [number, number] => z >= 23 ? [23, 73] : z >= -25 ? [-25, 23] : [-73, -25];
export const CITY_HALL_LANDING = { stairs: [[-12.5, 50], [-19, 12], [-19, -31]], lift: [[12, 49], [19, 12], [19, -31]] } as const;

const MARB = "#f1eee6", BLK = "#15161a", GOLD = "#c9a64b", GLD2 = "#e8c870", LEATH = "#1d1d21", WAL = "#5a3a25", BLUE = "#5b93cf", WALL = "#ece6d6", RED = "#8c1f2b";
let cache: UniPlan | null = null;
export const cityHallPlan = (): UniPlan => (cache ??= build());

function build(): UniPlan {
  const p = new Pl(80, 144, "#e6e0d2", WALL, GOLD);
  const glow = (x: number, z: number, w: number, d: number, c: string, y = 3.0) => p.deco(x, z, w, d, .08, c, y, c);
  const flagPole = (x: number, z: number) => { p.deco(x, z, .15, .15, 3.6, "#cfd2d4"); p.deco(x + .55, z, 1.0, .06, .22, "#0a7a3e", 3.0); p.deco(x + .55, z, 1.0, .06, .22, "#f4f2ea", 2.78); p.deco(x + .55, z, 1.0, .06, .22, "#0a7a3e", 2.56); };
  const crest = (x: number, z: number, wall = true) => { const a = wall ? [1.5, .1] : [.1, 1.5]; p.deco(x, z, a[0]!, a[1]!, 1.5, GOLD, 1.7, GLD2); p.deco(x, z, wall ? .5 : .12, wall ? .12 : .5, .8, "#0a7a3e", 2.0); };
  const chair = (x: number, z: number, c = LEATH) => { p.deco(x, z, .6, .6, .5, c); p.deco(x, z + .25, .6, .12, .5, c, .5); };
  const spot = (x: number, z: number, icon: string, label: string, line: string, extra: object = {}) => p.spot(x, z, icon, label, line, extra as never);
  const hall = (x: number, z: number, icon: string, label: string, line: string, tab: string) => spot(x, z, icon, label, line, { hall: tab });
  // seats: a free tile in front of a sofa/chair; `yaw` is the facing direction (0 = south/+z, PI = north/-z, PI/2 = east, -PI/2 = west)
  const seat = (x: number, z: number, yaw: number, name = "Sit down") => spot(x, z, "🪑", name, "Take a seat. Walk away to stand up.", { sit: yaw });
  const tp = (x: number, z: number, icon: string, label: string, line: string, to: readonly [number, number]) => spot(x, z, icon, label, line, { tp: [to[0], to[1]] });
  const L = CITY_HALL_LANDING;

  // ============================ GROUND FLOOR (z 24..72) ============================
  p.wl(-40, 24, 40, 24, []);                                                                          // seals the ground floor from the one above
  p.wl(-40, 71.8, -3, 71.8, [], true); p.wl(3, 71.8, 40, 71.8, [], true); glow(0, 71.4, 80, .14, "#fff3cf", 5.6);   // glass front, 6 m entrance
  // ---- grand double-height lobby (x -15..15, z 40..70): white marble, black borders, gold inlay, emblem
  p.floorTint(0, 55, 30, 30, MARB); p.floorTint(0, 55, 30, 1.2, BLK); p.floorTint(0, 40.6, 30, .8, BLK); p.floorTint(-14.4, 55, 1.2, 30, BLK); p.floorTint(14.4, 55, 1.2, 30, BLK);
  p.floorTint(0, 55, 27, .25, GOLD); p.floorTint(0, 55, .25, 26, GOLD);
  p.floorTint(0, 57, 9, 9, GOLD); p.floorTint(0, 57, 7.6, 7.6, BLK); p.floorTint(0, 57, 5.4, 5.4, GOLD); p.floorTint(0, 57, 3.6, 3.6, "#0a7a3e");
  p.wl(-15, 41, -15, 70, [[64, 3], [49, 4]], false, 5.4); p.wl(15, 41, 15, 70, [[58, 4]], false, 5.4); p.wl(-15, 40.6, 15, 40.6, [[-12.5, 4], [12, 4]], false, 5.4);
  // reception desk (white marble, black top, gold trim) with lettering, black marble feature wall with gold strips + crest
  p.box(0, 49, 12, 1.5, 1.15, MARB); p.deco(0, 49, 12.4, 1.7, .08, BLK, 1.15); p.deco(0, 49.8, 12.2, .1, .5, GOLD, .6, GLD2); p.deco(0, 49, 12.5, 1.8, .06, GOLD, 1.23);
  p.label(0, 51.2, "MICHAEL CITY CITY HALL"); p.label(0, 52.4, "RECEPTION & INFORMATION");
  p.deco(0, 43.5, 15, .3, 5.2, BLK); for (const x of [-6, -3.6, 3.6, 6]) p.deco(x, 43.3, .14, .08, 4.6, GOLD, .3, GLD2); crest(0, 43.3); p.label(0, 44.6, "CITY OF MICHAEL CITY");
  p.npc("Receptionist Ngozi", 0, 47.2, "female", "#1f3a5c"); p.npc("Receptionist Emeka", 3.5, 47.2, "male", "#1f3a5c");
  hall(0, 51.6, "💁", "Reception", "Welcome to City Hall. Your City ID, services and notices are on the desk screen. Counters are east of the lobby; Council Chamber is on the first floor, the Mayor on the second.", "home");
  // chandelier + flags + portraits
  p.deco(0, 57, 8, 8, .12, GOLD, 5.3, GLD2); p.deco(0, 57, 5, 5, .12, GLD2, 5.0, GLD2); p.deco(0, 57, 1.2, 1.2, .5, GLD2, 4.5, GLD2);
  hall(-13.6, 53.4, "💼", "Public service jobs board", "Vacancies in the ministries and the civil service. Apply with a short letter.", "jobs"); flagPole(-13.4, 69); flagPole(13.4, 69); flagPole(-6.5, 45.2); flagPole(6.5, 45.2);
  for (const z of [47, 54, 61]) { p.deco(-14.8, z, .1, 1.6, 1.2, "#4a3524", 1.6); p.deco(14.8, z, .1, 1.6, 1.2, "#4a3524", 1.6); }
  p.label(-14, 47.8, "Portraits"); p.label(14, 47.8, "Portraits");
  // two waiting areas (black leather) + security checkpoint at the door
  for (const s of [-1, 1]) { p.sofa(s * 10, 64, 3.6, LEATH); p.sofa(s * 10, 58.6, 3.6, LEATH); p.box(s * 10, 61.3, 2.2, 1.2, .45, MARB); p.label(s * 10, 66.6, "WAITING AREA"); seat(s * 10, 62.9, Math.PI, "Sit (waiting area)"); seat(s * 10, 57.5, Math.PI, "Sit (waiting area)"); p.plant(s * 13.6, 66); }
  p.deco(-1.6, 66, .2, .2, 2.2, GOLD); p.deco(1.6, 66, .2, .2, 2.2, GOLD); p.deco(0, 66, 3.4, .2, .2, GOLD, 2.2, GLD2); p.label(0, 67.4, "SECURITY CHECKPOINT");
  p.npc("Security Officer Bello", -3.6, 66, "male", "#1c2a3a"); p.npc("Security Officer Yusuf", 3.6, 66, "male", "#1c2a3a");
  // grand staircase (west) with balcony gallery above + lifts (east)
  for (let k = 0; k < 8; k++) p.box(-13, 31.5 + k * 1.1, 3.8, 1.0, .22 * (k + 1), MARB); p.deco(-14.9, 35.6, .1, 9, 1.0, "#bcd9ee", 0, "#bcd9ee"); p.deco(-14.9, 35.6, .14, 9, .08, GOLD, 1.0);
  p.label(-13, 29.6, "GRAND STAIRCASE");
  p.box(12.5, 29.6, 6, 1.0, 3.0, "#2b3340"); p.deco(12.5, 30.2, 5, .1, 2.4, "#b9c4d4", 0, "#d6e2f5"); p.label(12.5, 32, "LIFTS");
  tp(-13, 43, "🪜", "Grand staircase ▲ First floor", "The marble staircase leads to the First Floor: Council Chamber, meeting rooms and the lobby balcony.", L.stairs[1]);
  tp(10.5, 33.5, "🛗", "Lift ▲ First floor", "Lift to the First Floor: Council Chamber and administrative departments.", L.lift[1]);
  tp(14, 33.5, "🛗", "Lift ▲▲ Second floor", "Lift to the Second Floor: the Mayor's Executive Office.", L.lift[2]);
  // west wing: information desk, security office, admin offices, records, restrooms
  p.floorTint(-27.5, 55, 24.6, 30, "#e9e3d3"); p.label(-21, 69, "INFORMATION & SECURITY");
  p.counter(-21, 64, 5, "#3a3d44"); p.pc(-21.8, 63.2); p.npc("Information Officer Funmi", -21, 62.4, "female", "#1f3a5c"); p.label(-21, 66.2, "INFORMATION DESK");
  hall(-21, 66.8, "ℹ️", "Information desk", "Directions, opening hours and the latest city notices.", "notices");
  p.room(-40, 56, -28, 70, "e", 64, 2.2); p.label(-34, 69.2, "SECURITY OFFICE"); p.desk(-35, 62, WAL, 3); p.screen(-34, 56.8, 4); p.npc("Chief of Security Adebayo", -35, 60.8, "male", "#1c2a3a");
  p.room(-40, 44, -28, 54, "e", 49, 2.2); p.label(-34, 53.2, "LICENSING & SIM OFFICE"); hall(-35, 50.6, "🪪", "Licensing & SIM desk", "Driver and business licences, hawker permits, voter card, SIM registration and company registration.", "licences"); p.desk(-35, 48, WAL, 3); p.pc(-33, 48); p.npc("Admin Officer Kemi", -35, 46.8, "female", "#46657a");
  p.room(-40, 35, -28, 43, "e", 39, 2.2); p.label(-34, 42.2, "RECORDS"); p.shelf(-39.2, 39, 6, WAL, true); p.shelf(-34, 36.2, 6, WAL); p.npc("Records Clerk Tayo", -33, 40.5, "male", "#46657a"); hall(-36, 37.4, "🗄️", "Records & documents", "Collect the signed certificates and permits issued to you.", "docs");
  p.room(-39, 26, -33, 33, "e", 29.5, 1.6); p.room(-33, 26, -27, 33, "e", 29.5, 1.6); p.label(-36, 32.4, "MEN"); p.label(-30, 32.4, "WOMEN");
  // east wing: PUBLIC SERVICE & ADMINISTRATIVE AREA (x 16..40, z 46..70)
  p.floorTint(28, 58, 23.4, 23.4, "#eae4d4"); p.floorTint(28, 50.4, 23.4, 3.6, "#cfd9e6"); p.label(28, 69, "PUBLIC SERVICE & ADMINISTRATIVE AREA");
  const counters: [number, string, string, string, string][] = [
    [20, "CITIZEN SERVICES", "👥", "Citizen services", "Civic enquiries, certificates, complaints and volunteering. Ask the clerk, or open ⭐ Things to do for city services."],
    [25.5, "DOCUMENTS", "📄", "Documents", "Request copies of civic documents and certificates. Documents are issued through the city's official services."],
    [31, "APPLICATIONS", "📝", "Applications", "Submit applications for permits and licences. Business permits and licences use the existing licence systems."],
    [36.5, "INFORMATION", "ℹ️", "Information counter", "Queue numbers, fees, forms and office hours."]];
  const tabOf: Record<string, string> = { "CITIZEN SERVICES": "counter:home", DOCUMENTS: "counter:docs", APPLICATIONS: "counter:services", INFORMATION: "counter:notices" };
  for (const [x, lab, ic, name, line] of counters) { p.counter(x, 49.6, 4.2, "#3a3d44"); p.pc(x - 1, 48.9); p.deco(x, 48.4, 1.6, .1, .6, "#102640", 2.2, "#2d6f8a"); p.label(x, 51.6, lab); p.npc(name + " clerk", x, 48.0, "female", "#1f3a5c"); hall(x, 52.3, ic, name, line, tabOf[lab]!); }
  for (let z = 55; z <= 59; z += 2) for (const x of [20, 22, 24, 26]) p.deco(x, z, .1, .1, 1, GOLD);            // retractable queue barriers (posts)
  p.deco(23, 55, 6, .05, .06, RED, .95); p.deco(23, 59, 6, .05, .06, RED, .95); p.label(23, 56.8, "QUEUE");
  p.deco(28, 45.5, 6, .2, .9, "#0b1a14", 3.0, "#e8c870"); p.label(28, 46.4, "NOW SERVING 042");
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) chair(30 + c * 2, 62 + r * 2, "#2d4770");                // waiting chairs
  p.label(33, 66.8, "WAITING AREA"); seat(31, 60.6, Math.PI, "Sit (waiting chairs)"); seat(35, 60.6, Math.PI, "Sit (waiting chairs)");
  p.box(19, 66.5, 1.6, 1.0, 1.4, "#2b3340"); p.deco(19, 65.9, 1.2, .1, .7, "#102640", .6, "#2d6f8a"); p.label(19, 68, "KIOSK");
  hall(19, 64.8, "🖥️", "Information kiosk", "Touch screen: your City ID, fees and every service on offer.", "home");
  p.desk(38.2, 56, WAL, 2.6); p.pc(38.2, 55); p.label(38.2, 58.2, "APPLICATION STATION");
  hall(38.2, 57.4, "🧾", "Application station", "Fill in an application for a certificate or permit and pay the fee. An official will review it.", "services");
  p.deco(39.6, 52, .1, 3, 1.4, "#e3ecf9", 1.0); p.label(39, 54.6, "Notice boards"); p.box(21, 69, .7, .7, 1.2, "#cfe0ee"); p.label(21, 67.8, "Water");
  p.npc("Queue Marshal Obinna", 23, 60.4, "male", "#1c2a3a");
  p.room(16, 26, 40, 44, "s", 22, 2.4); p.label(28, 43.2, "STAFF AREA (offices, restrooms, supervisor)"); p.desk(24, 32, WAL, 3); p.pc(26, 32); p.desk(34, 32, WAL, 3); p.pc(36, 32);
  p.npc("Supervisor Chidinma", 24, 34.4, "female", "#46657a"); hall(29, 29.6, "🗂️", "Staff review desk", "City Hall staff review pending applications here: approve to issue a signed document, or reject with a reason.", "review"); p.npc("Staff Clerk Ikenna", 34, 34.4, "male", "#46657a");
  p.label(0, 70.6, "◀ EXIT ▶");

  // ============================ FIRST FLOOR (z -24..22) ============================
  p.wl(-40, 22.5, 40, 22.5, []); p.wl(-40, -24.5, 40, -24.5, []);
  p.floorTint(0, -1, 79, 46, "#ece6d6"); p.floorTint(0, 14, 79, 14, "#f1eee6"); p.floorTint(0, 14, 79, .5, GOLD);
  p.label(0, 20.6, "FIRST FLOOR · CORRIDOR & LOBBY BALCONY");
  p.wl(-15, 21.4, 15, 21.4, [], true, 1.2); p.deco(0, 21.4, 30, .12, .08, GOLD, 1.2, GLD2); p.label(0, 19.6, "LOBBY BALCONY (glass railing over the reception hall)");
  spot(0, 20.4, "🏛️", "Lobby balcony", "From the glass-railed balcony you can look over the grand reception hall below.");
  // council chamber (x -14..14, z -22..6)
  p.room(-14, -22, 14, 6, "s", 0, 4); p.floorTint(0, -8, 27, 27, "#c9b79a"); p.floorTint(0, -8, 20, 18, "#5a3a25");
  p.deco(0, -21.6, 22, .3, 5.0, BLK); crest(0, -21.3); p.label(0, -20.4, "MICHAEL CITY CITY COUNCIL"); for (const x of [-9, 9]) p.deco(x, -21.4, .14, .08, 4.4, GOLD, .3, GLD2);
  p.deco(0, -21.1, 11, .1, 2.6, "#102640", 1.7, "#2d6f8a"); p.label(0, -19.4, "WIDESCREEN");
  p.deco(0, -16, 12, 5, .35, "#3a2a20"); p.box(0, -17.5, 7, 1.3, 1.0, WAL); p.deco(0, -17.5, 7.2, 1.4, .06, GOLD, 1.0); chair(0, -19.1, "#101114"); p.label(0, -14.2, "PRESIDING PLATFORM");
  p.npc("Council Speaker Hon. Adaobi", 0, -19.8, "female", "#101114");
  p.box(0, -2, 13, 1.2, .8, WAL); for (const s of [-1, 1]) { p.box(s * 7.2, -5.5, 1.2, 7, .8, WAL); p.box(s * 7.2, -8.8, 1.2, 1.2, .8, WAL); }
  p.deco(0, -2, 13.2, 1.3, .05, BLK, .8); for (const s of [-1, 1]) p.deco(s * 7.2, -5.5, 1.3, 7.2, .05, BLK, .8);
  for (let i = -5; i <= 5; i++) { chair(i * 1.15, -.5); p.deco(i * 1.15, -2.2, .12, .12, .3, GLD2, .8); }
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { chair(s * 8.6, -3.8 - k * 1.6, LEATH); p.deco(s * 7.4, -3.8 - k * 1.6, .12, .12, .3, GLD2, .8); }
  for (let r = 0; r < 3; r++) for (const s of [-1, 1]) p.bench(s * 6, 2.3 + r * 1.3, 8, "#3a2a20");
  seat(-4.5, 1.3, Math.PI, "Sit (public gallery)"); seat(4.5, 1.3, Math.PI, "Sit (public gallery)");
  p.npc("Councillor Okafor", -8.6, -4, "male", "#101114"); p.npc("Councillor Bakare", 8.6, -4, "female", "#101114"); p.npc("Council Clerk Hauwa", 4, -17.6, "female", "#46657a");
  hall(0, -3.6, "🏛️", "Council table", "The City Council debates ordinances and budgets here. Public sessions are announced on the notice board.", "notices");
  spot(0, -15, "🔨", "Presiding platform", "The Speaker opens the session from this raised platform.");
  // west rooms
  const rooms: [number, number, string, string][] = [[-40, -32, "ADMIN DEPT: LICENSING", "Licensing Officer Dami"], [-32, -24, "ADMIN DEPT: FINANCE", "Finance Officer Bola"], [-24, -16, "RECORDS", ""],
    [16, 24, "MEETING ROOM", ""], [24, 32, "CONFERENCE ROOM", ""], [32, 40, "STAFF OFFICES", "Staff Officer Mike"]];
  for (const [a, b, name, npc] of rooms) { p.room(a, -6, b, 6, "s", (a + b) / 2, 1.8); p.label((a + b) / 2, 5, name); const m = (a + b) / 2;
    if (name.startsWith("MEETING") || name.startsWith("CONFERENCE")) { p.table(m, 0, 4.6, WAL); for (const dx of [-1.4, 0, 1.4]) { chair(m + dx, -2.2); chair(m + dx, 2.2); } p.screen(m, -5.6, 3.2); }
    else if (name === "RECORDS") { p.shelf(m, -5.2, 6, WAL); p.shelf(m, -1.5, 6, WAL); p.box(m, 3, 3, 1, .8, "#bcc3cf"); }
    else { p.desk(m - 1.5, -1, WAL, 2.6); p.pc(m + 1.5, -1); chair(m - 1.5, 0.6, "#2d4770"); p.npc(npc, m, -3.6, "female", "#46657a"); } }
  p.room(-40, 14, -32, 22, "n", -36, 1.6); p.room(-32, 14, -24, 22, "n", -28, 1.6); p.label(-36, 21.2, "MEN"); p.label(-28, 21.2, "WOMEN");
  tp(-22.5, 12, "🪜", "Stairs ▼ Ground floor", "Down the marble staircase to the grand reception hall.", L.stairs[0]);
  tp(-22.5, 15.2, "🪜", "Stairs ▲ Second floor", "Up to the Second Floor: the Mayor's Executive Office.", L.stairs[2]);
  tp(22.5, 12, "🛗", "Lift ▼ Ground floor", "Lift to the Ground Floor lobby.", L.lift[0]);
  tp(22.5, 15.2, "🛗", "Lift ▲ Second floor", "Lift to the Second Floor: the Mayor's Executive Office.", L.lift[2]);
  p.box(-25, 12, 1.5, 4, 1.0, MARB); for (let k = 0; k < 5; k++) p.box(-27, 10.5 + k * 1.1, 2.2, .9, .22 * (k + 1), MARB); p.box(25, 12, 1.5, 4, 3.0, "#2b3340"); p.label(-25, 9, "STAIRS"); p.label(25, 9, "LIFTS");

  // ============================ SECOND FLOOR (z -72..-26) ============================
  p.wl(-40, -25.5, 40, -25.5, []); p.wl(-40, -72.3, 40, -72.3, []);
  p.floorTint(0, -49, 79, 46, "#ece6d6"); p.floorTint(0, -32, 79, 10, "#f1eee6"); p.label(0, -30, "SECOND FLOOR · EXECUTIVE");
  p.wl(-40, -27, -16, -27, [], true, 1.2); p.deco(-28, -27, 24, .12, .08, GOLD, 1.2, GLD2); p.label(-35, -28.4, "BALCONY / VIEWING AREA"); spot(-35, -28.2, "🌆", "Viewing balcony", "From this balcony you can see over the Civic District.");
  const row: [number, number, string][] = [[-40, -26, "SENIOR OFFICES"], [-24, -10, "DEPUTY MAYOR'S OFFICE"], [10, 24, "EXECUTIVE MEETING ROOM"], [26, 40, "ARCHIVE"]];
  for (const [a, b, name] of row) { p.room(a, -50, b, -38, "s", (a + b) / 2, 2); p.label((a + b) / 2, -39, name); const m = (a + b) / 2;
    if (name.startsWith("EXEC")) { p.table(m, -44, 5.5, WAL); for (const dx of [-1.8, 0, 1.8]) { chair(m + dx, -46.4); chair(m + dx, -41.6); } p.screen(m, -49.4, 3.5); }
    else if (name === "ARCHIVE") { p.shelf(m, -49, 11, WAL); p.shelf(m, -44, 11, WAL); p.shelf(m, -40, 11, WAL); }
    else { p.desk(m - 2, -45, WAL, 3); p.pc(m + 2, -45); chair(m - 2, -43.6, "#2d4770"); p.npc(name.startsWith("DEP") ? "Deputy Mayor Hon. Ibe" : "Senior Officer Sade", m, -47.6, "male", "#1c2a3a"); } }
  p.room(-8, -50, 8, -38, "s", 0, 2.2); p.floorTint(0, -44, 15.4, 11.4, "#d8d0bc"); p.label(0, -39, "PRIVATE RECEPTION"); p.counter(0, -43, 5, "#3a2a20"); p.npc("Private Secretary Zainab", 0, -44.5, "female", "#1f3a5c"); p.sofa(-5, -48.4, 2.6, LEATH); p.sofa(5, -48.4, 2.6, LEATH); seat(-5, -47.3, 0, "Sit (private reception)"); seat(5, -47.3, 0, "Sit (private reception)");
  spot(0, -41.4, "📞", "Private reception", "The Mayor's private secretary screens visitors. Appointments are by arrangement with the office.");
  // Mayor's executive office (x -8..8, z -70..-52)
  p.room(-8, -70, 8, -52, "s", 0, 2.2); p.floorTint(0, -61, 15.4, 17.4, "#d8d0bc"); p.floorTint(0, -57, 8, 5, "#7a1f2b"); p.floorTint(0, -62.5, 9, 9, "#3a2a20");
  p.deco(0, -69.6, 14, .3, 5.0, BLK); crest(0, -69.3); p.label(0, -68.4, "OFFICE OF THE MAYOR");
  p.box(0, -66, 5.4, 1.8, 1.0, WAL); p.deco(0, -66, 5.6, 1.9, .07, BLK, 1.0); p.deco(0, -65.1, 1.6, .2, .25, GOLD, 1.07, GLD2); p.label(0, -64.2, "MAYOR OF MICHAEL CITY"); chair(0, -67.4, "#101114");
  for (const x of [-1.4, 1.4]) chair(x, -63.3, LEATH);
  p.npc("Mayor of Michael City", 0, -68.2, "male", "#101114");
  spot(0, -63.8, "🎩", "Mayor's desk", "The Mayor receives delegations here. Policy, public works and city budgets are decided from this office.");
  p.sofa(-5.2, -56, 2.8, LEATH); p.sofa(5.2, -56, 2.8, LEATH); seat(-5.2, -54.8, 0, "Sit (visitor lounge)"); seat(5.2, -54.8, 0, "Sit (visitor lounge)"); p.lock(0, -52, 1.3, .6, "mayor", "Mayor's office"); p.label(0, -51.1, "MAYOR'S OFFICE · BY APPOINTMENT"); p.box(0, -55, 2.4, 1.2, .45, MARB); p.deco(-3.4, -57.4, 1.0, 1.0, .5, "#3a2a20"); p.deco(3.4, -57.4, 1.0, 1.0, .5, "#3a2a20"); p.label(0, -53.2, "VISITOR LOUNGE");
  p.shelf(-7.5, -60, 6, WAL, true); p.shelf(7.5, -60, 6, WAL, true); p.deco(-7.9, -66, .1, 4, 2.6, BLUE, .5, BLUE); p.deco(7.9, -66, .1, 4, 2.6, BLUE, .5, BLUE); p.deco(-7.9, -56, .1, 3, 2.6, BLUE, .5, BLUE);
  flagPole(-3, -69); flagPole(3, -69); p.deco(0, -59, 3, 3, .1, GOLD, 5.3, GLD2);
  tp(-22.5, -31, "🪜", "Stairs ▼ First floor", "Down to the First Floor: Council Chamber.", L.stairs[1]);
  tp(-22.5, -33.6, "🪜", "Stairs ▼▼ Ground floor", "Down to the grand reception hall.", L.stairs[0]);
  tp(22.5, -31, "🛗", "Lift ▼ First floor", "Lift to the First Floor.", L.lift[1]);
  tp(22.5, -33.6, "🛗", "Lift ▼▼ Ground floor", "Lift to the Ground Floor lobby.", L.lift[0]);
  p.box(-25, -31, 1.5, 4, 1.0, MARB); for (let k = 0; k < 5; k++) p.box(-27, -32.5 + k * 1.1, 2.2, .9, .22 * (k + 1), MARB); p.box(25, -31, 1.5, 4, 3.0, "#2b3340");

  return { w: p.w, d: p.d, floor: p.floor, wall: p.wall, accent: p.accent, boxes: p.boxes, walls: p.walls, blocks: p.blocks, spots: p.spots, staff: p.staff, labels: p.labels, floors: p.floors, locks: p.locks };
}
