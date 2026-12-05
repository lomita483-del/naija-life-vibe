import { Pl, type UniPlan } from "@/components/game/planKit";

/**
 * OASIS CITY POLLING UNIT (fictional "Oasis City Electoral Commission"). One 58 x 44 plan:
 *   hall (z -4..21): queue lane, registration desk, voter verification desk, information desk, status board, results board, waiting benches
 *   back row (z -22..-4, doors onto the hall): counting room, security office, staff room, VOTING ROOM (4 booths + ballot boxes), ballot storage,
 *   presiding officer's office, election supervisor's office, restrooms.
 * Every screen opens the real polling panel (voter_regs / civic_elections / election_candidates / election_ballots and the ec_* RPCs).
 */
export const POLLING_SLUG = "michael-polling-unit";
const GREEN = "#1f6b3f", GREEN2 = "#2e8a52", GOLD = "#d4a93c", CREAM = "#efe6cc", WALL = "#e9e3cf", DARK = "#1c2a22", NAVY = "#1c3f94", RED = "#b3262e", WOOD = "#8a6549";
let cache: UniPlan | null = null;
export const pollingPlan = (): UniPlan => (cache ??= build());

function build(): UniPlan {
  const p = new Pl(58, 44, "#e7dfc8", WALL, GREEN);
  const spot = (x: number, z: number, icon: string, label: string, line: string, poll: string) => p.spot(x, z, icon, label, line, { poll } as never);
  const glow = (x: number, z: number, w: number, d: number, c: string, y = 2.9) => p.deco(x, z, w, d, .08, c, y, c);

  p.floorTint(0, 8.5, 56, 25, "#ece4cc"); p.floorTint(0, 8.5, 56, 3, "#d8cfae"); p.floorTint(-14, 10, 5, 20, "#cfe3d3");
  // front wall with the 6 m public entrance
  p.wl(-29, 21.8, -3, 21.8, [], true); p.wl(3, 21.8, 29, 21.8, [], true); glow(0, 21.5, 56, .12, GREEN2); glow(0, -3.7, 56, .12, GOLD);
  // ---- hall: back wall of the room row with a door gap for every room (z = -4)
  const rooms: [number, number, string, string][] = [[-29, -20, "COUNTING ROOM", "e"], [-20, -14, "SECURITY OFFICE", "e"], [-14, -8, "STAFF ROOM", "e"], [-8, 6, "VOTING ROOM", "e"], [6, 11, "BALLOT STORE", "e"], [11, 17, "PRESIDING OFFICER", "e"], [17, 23, "SUPERVISOR", "e"], [23, 29, "RESTROOMS", "e"]];
  p.wl(-29, -4, 29, -4, rooms.map(([a, b]) => [(a + b) / 2, a === -8 ? 5 : 2.2] as [number, number]));
  for (const [a, b] of rooms) { if (a > -29) p.wl(a, -22, a, -4, []); p.label((a + b) / 2, -3.2, "" + rooms.find(r => r[0] === a)![2]); }
  p.wl(-29, -22, 29, -22, []);

  // ---- queue lane + NPC voters
  for (const x of [-16.6, -12.6]) for (let z = 6; z <= 19; z += 2.6) p.deco(x, z, .18, .18, 1.0, GOLD);
  for (const x of [-16.6, -12.6]) p.deco(x, 12.5, .06, .06 + 13, .06, RED, .95);
  p.npc("Queue Controller Femi", -14.6, 5.2, "male", GREEN); p.npc("Voter Chika", -14.6, 9, "female", "#c0562a"); p.npc("Voter Danjuma", -14.6, 11.4, "male", "#3b6aa8"); p.npc("Voter Halima", -14.6, 13.8, "female", "#7a3b8f");
  // ---- registration desk (west-centre)
  p.counter(-4.5, 12, 7, GREEN); p.pc(-6.2, 11.3); p.pc(-2.8, 11.3); p.label(-4.5, 14.2, "REGISTRATION");
  p.npc("Registration Officer Ify", -6.2, 10.2, "female", GREEN); p.npc("Registration Officer Bala", -2.8, 10.2, "male", GREEN2);
  spot(-4.5, 14.6, "🪪", "Voter registration", "Register once as a voter at this polling unit. You get a unique digital voter card; duplicate registration is refused.", "register");
  // ---- verification desk
  p.counter(6.5, 12, 6, NAVY); p.pc(5.2, 11.3); p.pc(7.8, 11.3); p.label(6.5, 14.2, "VERIFICATION");
  p.npc("Verification Officer Tari", 6.5, 10.2, "female", NAVY);
  spot(6.5, 14.6, "✅", "Voter verification", "Check your voter status: card number, polling unit and whether you may vote in each election.", "verify");
  // ---- information desk
  p.counter(17, 12, 6, "#7a5aa8"); p.label(17, 14.2, "INFORMATION"); p.npc("Information Officer Ada", 17, 10.2, "female", "#7a5aa8");
  spot(17, 14.6, "ℹ️", "Information desk", "Election schedule, how to vote, parties and candidates. Staff will tell you which stage the election is in.", "info");
  // ---- observer / campaign / jobs corners
  p.desk(-24, 14, WOOD, 3); p.label(-24, 16.6, "OBSERVERS"); p.npc("Observer Coordinator Kunle", -24, 12.8, "male", "#2a6a82");
  spot(-24, 15.4, "🔎", "Observer programme", "Apply as an accredited observer, file a report on anything you see and earn a reward when an official verifies it.", "observer");
  p.desk(24, 14, WOOD, 3); p.label(24, 16.6, "PARTY DESK"); p.npc("Party Agent Obi", 24, 12.8, "male", "#c2a13a");
  spot(24, 15.4, "📣", "Campaign & parties", "Join a political party, follow the campaign and see who is on the ballot.", "campaign");
  p.desk(26, 3, WOOD, 3); p.label(26, 5.2, "ELECTION JOBS"); p.npc("HR Officer Grace", 26, 1.6, "female", GREEN);
  spot(26, 4.4, "💼", "Election jobs", "Apply for an election career, start a shift, finish missions and earn salary, XP and promotion.", "jobs");
  // ---- boards
  p.deco(-22, -3.4, 10, .2, 2.4, "#0b1a14", 1.2, "#1f6b3f"); p.label(-22, -1.6, "STATUS BOARD");
  spot(-22, -1.8, "📊", "Election status board", "Current stage of every election: sign-up, voting, closed. Updated live.", "status");
  p.deco(22, -3.4, 10, .2, 2.4, "#0b1a14", 1.2, "#7a5aa8"); p.label(22, -1.6, "RESULTS");
  spot(22, -1.8, "🏆", "Results board", "Official results, taken from the recorded votes of closed elections.", "results");
  // ---- waiting benches and plants
  p.bench(-24, 3, 5, "#6f5337"); p.bench(-8, 3, 5, "#6f5337"); p.bench(8, 3, 5, "#6f5337");
  p.plant(-27.5, 20); p.plant(27.5, 20); p.plant(-27.5, -1.5); p.plant(27.5, -1.5);

  // ---- counting room
  p.floorTint(-24.5, -13, 9, 18, "#d9d2ba"); p.table(-24.5, -12, 4); p.table(-24.5, -17, 4); p.pc(-27, -9);
  p.npc("Counting Officer Yemi", -24.5, -14.5, "female", NAVY);
  spot(-24.5, -7, "🧮", "Counting room", "Votes are counted by the server from recorded ballots. Open the results board to see closed elections.", "results");
  // ---- security office
  p.desk(-17, -15, WOOD, 3); p.npc("Election Security Lead Musa", -17, -12.5, "male", "#2a3138"); p.npc("Police Constable Eze", -17, -9.5, "male", "#1c3f94");
  spot(-17, -7, "🛡️", "Security office", "Report intimidation, disruption or a disturbance. Security and officials review every report.", "report");
  // ---- staff room
  p.sofa(-11, -19, 4, "#3f6b5c"); p.table(-11, -14, 2.4); p.npc("Polling Clerk Sade", -11, -11, "female", GREEN2);
  spot(-11, -7, "☕", "Staff room", "Election staff start and end their shift here.", "jobs");
  // ---- voting room: four booths, ballot boxes, officials
  p.floorTint(-1, -13, 13.6, 17.4, "#e3ecde");
  for (let i = 0; i < 4; i++) { const x = -4.5 + i * 3; p.box(x, -17.2, 2.6, .16, 2.3, "#ffffff"); p.box(x - 1.3, -16, .16, 2.2, 2.3, "#ffffff"); p.box(x + 1.3, -16, .16, 2.2, 2.3, "#ffffff"); p.deco(x, -16.2, 1.6, .9, .6, WOOD, .9); p.deco(x, -15.1, 2.4, .1, 1.5, GREEN2, .6);
    spot(x, -13.6, "🗳️", `Voting booth ${i + 1}`, "A private booth. Choose your candidate and cast your ballot; only you see your choice.", "vote"); }
  for (const [i, col] of [[0, NAVY], [1, GREEN], [2, RED]] as [number, string][]) { p.box(-4 + i * 4, -8.2, 1.4, 1.0, 1.0, col); p.deco(-4 + i * 4, -8.2, .7, .08, .12, "#111", 1.0); }
  p.npc("Presiding Officer Okon", 2.4, -9.2, "male", GREEN); p.npc("Polling Clerk Nneka", -7, -9.4, "female", GREEN2);
  p.label(-1, -20.6, "PRIVACY BOOTHS");
  // ---- ballot storage
  p.shelf(8.5, -19, 3.4, "#8a8d90"); p.shelf(8.5, -14, 3.4, "#8a8d90"); p.box(8.5, -9, 1.6, 1.0, 1.0, "#5b6e7c");
  spot(8.5, -6.6, "📦", "Ballot storage", "Sealed ballot boxes are kept here. Nothing is counted until voting closes.", "info");
  // ---- presiding officer's office
  p.desk(14, -17, WOOD, 3); p.pc(14, -17.4); p.npc("Presiding Officer Okon", 14, -14, "male", GREEN); p.sofa(14, -8.5, 3.4);
  spot(14, -6.8, "🏛️", "Presiding officer", "Officials open elections, review reports and run the unit. Staff rank is earned through shifts.", "admin");
  // ---- supervisor's office
  p.desk(20, -17, WOOD, 3); p.npc("Election Supervisor Binta", 20, -14, "female", NAVY); p.plant(22, -9);
  spot(20, -6.8, "📋", "Election supervisor", "Supervisors review incident reports and verify observers.", "admin");
  // ---- restrooms
  p.room(23, -22, 26, -10, "s", 24.5, 1.8); p.room(26, -22, 29, -10, "s", 27.5, 1.8);
  p.spot(24.5, -8, "🚻", "Restroom", "Freshen up.", { home: "restroom" }); p.spot(27.5, -8, "🚻", "Restroom", "Freshen up.", { home: "restroom" });
  return { w: p.w, d: p.d, floor: p.floor, wall: p.wall, accent: p.accent, boxes: p.boxes, walls: p.walls, blocks: p.blocks, spots: p.spots, staff: p.staff, labels: p.labels, floors: p.floors, locks: p.locks };
}
void DARK; void CREAM;
