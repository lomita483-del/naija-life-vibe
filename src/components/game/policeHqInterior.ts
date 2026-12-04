import { Pl, type UniPlan } from "@/components/game/planKit";

/**
 * NIGERIA POLICE FORCE · Oasis City Headquarters. One 48 x 120 plan holding four sealed floors that are only connected by
 * the lobby lift (the server decides who may ride it, see police_lift) and the ground-floor staircase.
 *   G  (z  30..58) public lobby, reception, waiting area, holding cells, processing, restrooms, lift, stairs
 *   F1 (z   0..28) Administration
 *   F2 (z -30.. -2) Investigation
 *   F3 (z -59.5..-31.5) Command
 * Every department is its own closed room with a door onto the corridor. Rooms above the entry rank carry a client-side
 * lock (zone pd:rN) on top of the server-side lift check.
 */
export const POLICE_HQ_SLUG = "michael-police-station";
export const POLICE_FLOORS = [
  { n: 0, label: "G", name: "Lobby", z0: 30 }, { n: 1, label: "1", name: "Administration", z0: 0 },
  { n: 2, label: "2", name: "Investigation", z0: -30 }, { n: 3, label: "3", name: "Command", z0: -59.5 },
] as const;
/** Where the lift deposits you on each floor (floor number -> [x, z]). */
export const POLICE_LANDING: Record<number, [number, number]> = { 0: [19.2, 33], 1: [19.5, 22.5], 2: [19.5, -7.5], 3: [19.5, -37] };
export type PoliceAction = "lift" | "stairs" | "reception" | "complaint" | "crime" | "stolen" | "recruit" | "desk" | "reports" | "fleet" | "ranks";

const NAVY = "#14284a", BLUE = "#2a5fa8", WHITE = "#f5f7fa", MARBLE = "#e4e6ea", STEEL = "#8c97a6", WOODB = "#5a4636";
let cache: UniPlan | null = null;
export const policeHqPlan = (): UniPlan => (cache ??= build());

function build(): UniPlan {
  const p = new Pl(48, 120, MARBLE, "#dfe5ee", BLUE);
  const spot = (x: number, z: number, icon: string, label: string, line: string, pd: PoliceAction, extra: object = {}) => p.spot(x, z, icon, label, line, { pd, ...extra } as never);
  const glow = (x: number, z: number, w: number, d: number, c: string, y = 3.0) => p.deco(x, z, w, d, .08, c, y, c);
  const cabinet = (x: number, z: number, w = 2.4) => p.box(x, z, w, .6, 1.9, STEEL);

  // ================= GROUND FLOOR: PUBLIC LOBBY (z 30..58) =================
  p.floorTint(0, 44, 47, 28, "#eef0f3"); p.floorTint(0, 48, 16, 16, "#1b3566"); p.floorTint(0, 48, 11, 11, "#f5f7fa"); p.floorTint(0, 48, 6, 6, "#2a5fa8");
  p.wl(-24, 29, 24, 29, []);                                                                  // seals the lobby from the floor above
  p.wl(-24, 58.4, -4, 58.4, [], true); p.wl(4, 58.4, 24, 58.4, [], true); p.wl(-4, 58.4, 4, 58.4, [[0, 6]], true);   // glass front, 6 m door
  glow(0, 57.2, 22, .14, "#cfe4ff", 3.0); glow(0, 31, 40, .14, "#cfe4ff", 3.0);
  // reception: counter, receptionist, emblem panel
  p.box(0, 41, 14, 1.3, 1.15, NAVY); p.deco(0, 41, 14.3, 1.5, .08, WHITE, 1.15); p.deco(0, 40.3, 13, .1, .5, BLUE, .6, "#5aa0ff");
  p.deco(0, 37.6, 11, .2, 3.0, "#0c0f14", 0); p.deco(0, 37.7, 8.4, .1, 1.4, "#c9a64b", 1.4, "#e8c870"); p.deco(0, 37.7, 6.2, .1, .5, WHITE, .7, WHITE);
  p.label(0, 38.6, "NIGERIA POLICE FORCE"); p.label(0, 42.6, "RECEPTION & INFORMATION");
  p.npc("Receptionist Amaka", 0, 39.6, "female", BLUE); p.npc("Duty Officer Bello", 5.2, 39.6, "male", NAVY);
  // waiting area
  for (const [x, z] of [[-14, 53], [-14, 49], [-9, 53], [-9, 49]] as [number, number][]) p.sofa(x, z, 3.2, "#2d4770");
  p.box(-11.5, 51, 2.4, 1.2, .45, "#bcc3cf"); p.label(-11.5, 54.6, "WAITING AREA");
  p.plant(-19.5, 56); p.plant(18, 56); p.plant(-1, 34);
  p.board(14, 53, 4, true, "#e3ecf9"); p.label(14, 54.4, "Notice board");
  // flag + wanted-info stand
  p.deco(9, 56, .2, .2, 3.6, "#cfd2d4"); p.deco(9.6, 56, 1.1, .08, .7, "#0a7a3e", 2.8); p.label(9, 54.8, "Flag of Nigeria");
  // vehicle release desk
  p.box(14, 43.5, 5, 1.1, 1.15, NAVY); p.deco(14, 43.5, 5.2, 1.3, .08, WHITE, 1.15); p.label(14, 45.2, "VEHICLE RELEASE DESK");
  p.npc("Fleet Clerk Musa", 14, 42.2, "male", NAVY);
  // holding cells + processing wing (west, z 30..44)
  p.wl(-12, 29.2, -12, 44, [[40.5, 2]]); p.wl(-24, 44, -12, 44, []);
  p.wl(-24, 37, -12, 37, [[-18, 1.6]]);
  p.wl(-20, 30, -20, 37, [], true); p.wl(-16, 30, -16, 37, [], true);
  for (const x of [-22, -18, -14]) { p.deco(x, 31.4, 2.4, .9, .45, "#8f98a4"); p.deco(x, 31.4, 2.2, .8, .12, "#e9eef4", .45); }
  p.label(-18, 33.5, "HOLDING CELLS"); p.label(-18, 42.6, "PROCESSING");
  p.desk(-20, 41, "#4a5766", 2.4); p.pc(-15.5, 41); p.box(-14.2, 38.6, 1.6, .6, .9, "#c9ced6"); p.label(-14.2, 39.6, "Fingerprints");
  p.npc("Sergeant Okoro", -18, 39.6, "male", NAVY);
  // restrooms
  p.room(2, 30, 8, 36, "s", 5, 1.4); p.room(8, 30, 14, 36, "s", 11, 1.4); p.label(5, 36.9, "MEN"); p.label(11, 36.9, "WOMEN");
  p.deco(5, 31, 3, .5, .9, "#e8ecef"); p.deco(11, 31, 3, .5, .9, "#e8ecef");
  // lift (east wall) and staircase
  p.box(22.5, 33, 3, 4.4, 3.2, "#2b3340", { blk: true }); p.deco(20.9, 33, .12, 2.4, 2.6, "#b9c4d4", 0, "#d6e2f5"); p.deco(20.7, 33, .08, .5, .5, "#46d36a", 2.7, "#46d36a"); p.label(19.4, 36.2, "POLICE PERSONNEL LIFT");
  for (let k = 0; k < 8; k++) p.box(21.8, 48 + k * 1.2, 4.4, 1.1, .22 * (k + 1), "#c3c9d2");
  p.deco(19.4, 52.5, .1, 10.5, 1.0, "#cfd6e0", 0); p.label(21.8, 46.4, "STAIRS ▲ STAFF ONLY");
  p.label(0, 56, "◀ EXIT ▶");

  // ================= UPPER FLOORS =================
  type Room = { name: string; x0: number; x1: number; row: "n" | "s"; zone?: string; lines?: string };
  const floor = (z0: number, title: string, color: string, rooms: Room[], lift: [number, string]) => {
    p.floorTint(0, z0 + 14, 47, 28, "#f2f4f7"); p.floorTint(0, z0 + 14, 46, 6, "#cdd8ea");
    p.wl(-24, z0, 24, z0, []); p.wl(-24, z0 + 28, 24, z0 + 28, []);
    glow(0, z0 + 14, 40, .14, "#d6e6ff", 3.0); p.label(-18, z0 + 14, title); p.label(10, z0 + 14, "CORRIDOR");
    for (const r of rooms) {
      const z1 = r.row === "n" ? z0 : z0 + 17, z2 = r.row === "n" ? z0 + 11 : z0 + 28;
      p.room(r.x0, z1, r.x1, z2, r.row === "n" ? "s" : "n", (r.x0 + r.x1) / 2, 1.8);
      p.floorTint((r.x0 + r.x1) / 2, (z1 + z2) / 2, r.x1 - r.x0 - .6, z2 - z1 - .6, color);
      p.label((r.x0 + r.x1) / 2, r.row === "n" ? z0 + 1.2 : z2 - 1.2, r.name);
      if (r.zone) p.lock((r.x0 + r.x1) / 2, r.row === "n" ? z0 + 11 : z0 + 17, .95, .5, r.zone, r.name);
    }
    // lift lobby (east) and lift car
    p.wl(16.4, z0 + 17, 16.4, z0 + 28, []);
    p.box(22.5, z0 + 23, 3, 4.4, 3.2, "#2b3340", { blk: true }); p.deco(20.9, z0 + 23, .12, 2.4, 2.6, "#b9c4d4", 0, "#d6e2f5"); p.deco(20.7, z0 + 23, .08, .5, .5, "#46d36a", 2.7, "#46d36a");
    p.label(19.4, z0 + 26, "LIFT · " + lift[1]); p.sofa(19.2, z0 + 18.4, 3.2, "#2d4770");
    p.deco(8, z0 + 14, 16, 1.6, .02, "#9db4d8", .02);
  };

  // ---- F1 ADMINISTRATION (z 0..28)
  floor(0, "ADMINISTRATION · FLOOR 1", "#e6eef8", [
    { name: "ADMIN OFFICE", x0: -24, x1: -16, row: "n", zone: "pd:r1" }, { name: "HUMAN RESOURCES", x0: -16, x1: -8, row: "n", zone: "pd:r2" },
    { name: "RECRUITMENT OFFICE", x0: -8, x1: 0, row: "n" }, { name: "PERSONNEL RECORDS", x0: 0, x1: 8, row: "n", zone: "pd:r2" },
    { name: "TRAINING ROOM", x0: 8, x1: 16, row: "n" }, { name: "CONFERENCE ROOM", x0: -24, x1: -8, row: "s" }, { name: "STAFF LOUNGE", x0: -8, x1: 16, row: "s" },
  ], [1, "ADMIN"]);
  p.desk(-20, 3, WOODB, 2.6); p.pc(-20, 6); cabinet(-22.6, 9); p.npc("Admin Officer Eze", -20, 4.6, "female", BLUE);
  p.desk(-12, 3, WOODB, 2.6); p.pc(-12, 6); cabinet(-9, 9); p.npc("HR Officer Danjuma", -12, 4.6, "male", NAVY);
  p.counter(-4, 4, 5, NAVY); p.sofa(-4, 8.6, 3, "#2d4770"); p.board(-4, 0.9, 5, true); p.npc("Recruitment Officer Ibe", -4, 2.8, "female", BLUE);
  for (const x of [2, 4, 6]) { cabinet(x, 1.2, 1.6); } p.desk(4, 5, WOODB, 2.4); p.npc("Records Clerk Salisu", 4, 3.6, "male", NAVY);
  p.board(12, 0.9, 6, true); for (const x of [10, 12, 14]) p.table(x, 6, 1.6, "#6b5a4a"); p.screen(12, 10.4, 4);
  p.table(-16, 22, 9, "#4a3a2e"); for (const x of [-20, -17, -14, -11]) { p.deco(x, 20.4, .6, .6, .5, "#2d3646"); p.deco(x, 23.6, .6, .6, .5, "#2d3646"); } p.screen(-16, 27.6, 6);
  p.sofa(-4, 25, 4, "#3a5a8c"); p.sofa(5, 25, 4, "#3a5a8c"); p.table(0.5, 22, 2.4, "#6b5a4a"); p.counter(12, 18.4, 5, NAVY); p.label(12, 19.6, "Coffee & snacks"); p.plant(14.8, 26.5);
  spot(-20, 7.4, "🗂️", "Admin Office", "Station administration: duty rosters, memos and station supplies.", "desk");
  spot(-12, 7.4, "👥", "Human Resources", "Staff welfare, leave and discipline. Constables and above only.", "ranks");
  spot(-4, 5, "📝", "Recruitment Office", "Apply to join the Nigeria Police Force. Cadets are hired on the spot.", "recruit");
  spot(4, 6.6, "📁", "Personnel Records", "Service records, ranks and postings of every officer.", "ranks");
  spot(12, 8, "🎓", "Training Room", "Patrol drills and procedure lessons earn you service points.", "desk");
  spot(-16, 26.2, "🏛️", "Conference Room", "Briefings and case conferences happen around this table.", "reports");
  spot(5, 23, "☕", "Staff Lounge", "Rest, tea and banter between shifts.", "reception", { home: "relax" });
  spot(19.5, 22.5, "🛗", "Lift", "Police personnel lift. Choose a floor.", "lift");

  // ---- F2 INVESTIGATION (z -30..-2)
  floor(-30, "INVESTIGATION · FLOOR 2", "#eaeef0", [
    { name: "INVESTIGATION OFFICE", x0: -24, x1: -16, row: "n", zone: "pd:r1" }, { name: "DETECTIVE OFFICE", x0: -16, x1: -8, row: "n", zone: "pd:r1" },
    { name: "INTERROGATION ROOM", x0: -8, x1: 0, row: "n", zone: "pd:r1" }, { name: "EVIDENCE STORAGE", x0: 0, x1: 8, row: "n", zone: "pd:r2" },
    { name: "CASE RECORDS", x0: 8, x1: 16, row: "n", zone: "pd:r1" }, { name: "INTERVIEW ROOM", x0: -24, x1: -14, row: "s", zone: "pd:r1" },
    { name: "CRIME ANALYSIS", x0: -14, x1: 2, row: "s", zone: "pd:r1" },
  ], [2, "INVESTIGATION"]);
  p.desk(-20, -27, WOODB, 2.6); p.pc(-20, -24); p.board(-20, -29.1, 6, true); p.npc("Insp. Adewale", -20, -25.4, "male", NAVY);
  p.desk(-14, -27, WOODB, 2.4); p.desk(-11, -27, WOODB, 2.4); p.pc(-12.5, -23.6); p.npc("Det. Chioma", -12.5, -25.4, "female", BLUE);
  p.table(-4, -24, 2.6, "#6b6f76"); p.deco(-6.2, -24, .6, .6, .5, "#2d3646"); p.deco(-1.8, -24, .6, .6, .5, "#2d3646"); p.deco(-7.7, -26, .15, 3, 1.4, "#1b1f26", .9, "#2b3a4a");
  for (const x of [2, 4.2, 6.4]) p.box(x, -29, 1.6, .7, 2.0, "#7a8696"); p.box(4, -24, 2.2, .7, .9, "#c9ced6"); p.label(4, -22.4, "Exhibit table"); p.npc("Evidence Clerk Garba", 4, -26.4, "male", NAVY);
  for (const x of [10, 12, 14]) cabinet(x, -29.2, 1.8); p.desk(12, -25, WOODB, 2.4);
  p.table(-19, -9, 2.4, "#6b6f76"); p.deco(-21, -9, .6, .6, .5, "#2d3646"); p.deco(-17, -9, .6, .6, .5, "#2d3646"); p.sofa(-22.5, -4.5, 2.4, "#3a5a8c");
  p.board(-6, -12.9, 10, true, "#e9efe8"); p.screen(-1, -12.9, 4); p.table(-9, -8, 5, "#55626e"); for (const x of [-11, -9, -7]) p.pc(x, -5); p.npc("Analyst Fatima", -5, -3.8, "female", BLUE);
  spot(-20, -25.4, "🔍", "Investigation Office", "Open investigations, leads and task allocation.", "reports");
  spot(-12.5, -24.6, "🕵️", "Detective Office", "Detectives log suspects and track the wanted list.", "desk");
  spot(-4, -22, "🎙️", "Interrogation Room", "Suspects are questioned here under recording.", "desk");
  spot(4, -25, "🧳", "Evidence Storage", "Sealed exhibits, logged and tagged by case.", "reports");
  spot(12, -26, "🗄️", "Case Records", "Every closed and open case is filed here.", "reports");
  spot(-19, -7.5, "💬", "Interview Room", "Witness and complainant interviews.", "reports");
  spot(-9, -3.6, "📊", "Crime Analysis", "Crime map, hotspots and wanted charts.", "desk");
  spot(19.5, -7.5, "🛗", "Lift", "Police personnel lift. Choose a floor.", "lift");

  // ---- F3 COMMAND (z -59.5..-31.5)
  floor(-59.5, "COMMAND · FLOOR 3", "#ece8dc", [
    { name: "COMMISSIONER'S OFFICE", x0: -24, x1: -12, row: "n", zone: "pd:r4" }, { name: "DEPUTY COMMISSIONER", x0: -12, x1: -4, row: "n", zone: "pd:r3" },
    { name: "SENIOR OFFICERS", x0: -4, x1: 4, row: "n", zone: "pd:r3" }, { name: "OPERATIONS ROOM", x0: 4, x1: 16, row: "n", zone: "pd:r3" },
    { name: "COMMAND CONFERENCE", x0: -24, x1: -8, row: "s", zone: "pd:r3" }, { name: "RANK ADMINISTRATION", x0: -8, x1: 4, row: "s", zone: "pd:r3" },
    { name: "PRIVATE STAFF LOUNGE", x0: 4, x1: 16, row: "s", zone: "pd:r3" },
  ], [3, "COMMAND"]);
  p.floorTint(-18, -54, 10, 8, "#7a1f2b");
  p.desk(-18, -56, "#3a2a22", 4.4); p.pc(-18, -53); p.deco(-14.5, -58.6, .2, .2, 2.6, "#cfd2d4"); p.deco(-14.1, -58.6, 1.2, .08, .8, "#0a7a3e", 1.8); p.npc("Commissioner Aliyu", -18, -57.4, "male", NAVY);
  p.desk(-8, -56, "#3a2a22", 3.2); p.pc(-8, -53.4); p.npc("Deputy Commissioner Obi", -8, -57.2, "female", BLUE);
  p.table(0, -54, 4, "#4a3a2e"); p.desk(-2, -57.5, WOODB, 2); p.desk(2, -57.5, WOODB, 2); p.npc("Senior Officer Yusuf", 0, -57.6, "male", NAVY);
  p.screen(10, -58.7, 9); p.table(10, -54, 6, "#3d4652"); for (const x of [7, 9, 11, 13]) p.pc(x, -51.8); p.npc("Ops Controller Ngozi", 15, -51, "female", BLUE);
  p.table(-16, -38, 10, "#3a2a22"); for (const x of [-21, -18, -15, -12]) { p.deco(x, -39.6, .6, .6, .5, "#2d3646"); p.deco(x, -36.4, .6, .6, .5, "#2d3646"); } p.screen(-16, -31.9, 7);
  p.desk(-4, -34.5, "#3a2a22", 3); p.pc(-2, -34.5); p.board(-4, -31.9, 6, true); p.npc("Registrar Tunde", -4, -35.8, "male", NAVY);
  p.sofa(8, -34, 4, "#5a4a3a"); p.sofa(12, -34, 4, "#5a4a3a"); p.table(10, -37.5, 2.4, "#3a2a22"); p.plant(14.8, -31.8);
  spot(-18, -53.8, "⭐", "Commissioner's Office", "The Commissioner of Police receives senior staff here.", "ranks");
  spot(-8, -51.8, "🎖️", "Deputy Commissioner", "Operational command and discipline.", "ranks");
  spot(0, -51.4, "🧑‍✈️", "Senior Officers", "Superintendents and senior inspectors coordinate patrols.", "desk");
  spot(10, -50.2, "📡", "Operations Room", "City-wide dispatch: incident reports from the public arrive here.", "reports");
  spot(-16, -33.4, "🏛️", "Command Conference", "Strategy meetings of the command staff.", "reports");
  spot(-4, -33.4, "🎖️", "Rank Administration", "Promote officers to ranks below your own.", "ranks");
  spot(10, -35.4, "🛋️", "Private Staff Lounge", "Senior staff retreat.", "reception", { home: "relax" });
  spot(19.5, -37, "🛗", "Lift", "Police personnel lift. Choose a floor.", "lift");

  // ---- ground floor spots
  spot(0, 43.1, "💼", "Reception", "Welcome to Oasis City Police Headquarters. How can we help you today?", "reception");
  spot(-11.5, 52.4, "🪑", "Waiting area", "Take a seat. An officer will attend to you shortly.", "reception", { home: "relax" });
  spot(-3.2, 43.1, "📣", "File a complaint", "Report misconduct or a problem to the front desk.", "complaint");
  spot(3.2, 43.1, "🚨", "Report a crime", "Report a crime to the police.", "crime");
  spot(14, 45.4, "🚗", "Report a stolen vehicle / vehicle release", "Report a stolen vehicle, or draw a patrol vehicle if you are on duty.", "stolen");
  spot(-18, 42.6, "🧾", "Processing — arrest & fines", "Officers process arrested suspects here.", "desk");
  spot(19.2, 38, "🛗", "Police personnel lift", "Press the call button. Police Department members only.", "lift");
  spot(19.2, 48.6, "🪜", "Staircase", "Stairs to the Administration floor. Staff only.", "stairs");
  spot(0, 56.4, "🚪", "Exit — headquarters door", "Step outside onto the forecourt.", "reception", { gov: "exit" });
  spot(8.6, 44.6, "🚔", "Patrol vehicles", "Duty vehicles for officers.", "fleet");
  return { w: p.w, d: p.d, floor: p.floor, wall: p.wall, accent: p.accent, boxes: p.boxes, walls: p.walls, blocks: p.blocks, spots: p.spots, staff: p.staff, labels: p.labels, floors: p.floors, locks: p.locks };
}
