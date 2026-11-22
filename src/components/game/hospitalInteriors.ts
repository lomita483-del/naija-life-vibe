import { Pl, type UniPlan } from "@/components/game/planKit";

/**
 * MICHAEL CITY GENERAL HOSPITAL interior: one walkable 64 x 64 m floor, every department its own walled room.
 * North = -z, public entrance at the south edge (z = +32). Bands, north to south:
 *   administration  z -32..-20 : Director | Medical Records | Staff Room | Doctors' Changing | Nurses' Changing | Medical Store | Meeting Room
 *   corridor C0     z -20..-17
 *   wards           z -17..-3  : Operating Theatre | ICU | Male Ward | (link corridor) | Female Ward | Maternity + Baby Care | Private Rooms x2
 *   corridor C1     z  -3..0
 *   diagnostics     z   0..14  : Radiology (X-ray, CT, MRI, Ultrasound) | Laboratory | Atrium | Consultation x3 + Antenatal, Delivery, Nurses' Station
 *   corridor C2     z  14..17
 *   front of house  z  17..32  : Pharmacy | Main Lobby + Reception | Emergency Department (ambulance entrance on the east wall)
 * Staff-only rooms carry a lock zone ("staff" | "ward") checked against the player's hospital access.
 */
export const HOSP_SLUG = "michael-hospital";
export type HospAction = "register" | "info" | "queue" | "consult" | "emergency" | "ambulance" | "pharmacy" | "lab" | "imaging" | "ward" | "duties" | "theatre" | "records" | "billing";

const TILE = "#e4eaec", WALLC = "#f0f4f5", BLUE = "#2a6fb0", CURT = "#2f6fb8", LINEN = "#f6f8f8", STEEL = "#aab4b8", NAVYC = "#1e3a5f", GREENC = "#1f9d57", REDC = "#d63a3a", WOODH = "#b79a72", CHAIR = "#33414a";
type Door = "n" | "s" | "e" | "w";
let cache: UniPlan | null = null;
export const hospitalPlan = (): UniPlan => (cache ??= build());

function build(): UniPlan {
  const p = new Pl(64, 64, TILE, WALLC, BLUE);
  const room = (x0: number, z0: number, x1: number, z1: number, door: Door, label: string, o: { at?: number; gw?: number; zone?: string; tint?: string; glass?: boolean } = {}) => {
    const at = o.at ?? (door === "n" || door === "s" ? (x0 + x1) / 2 : (z0 + z1) / 2), gw = o.gw ?? 1.8;
    p.room(x0, z0, x1, z1, door, at, gw, o.glass); p.label((x0 + x1) / 2, z0 + .8, label);
    if (o.tint) p.floorTint((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0 - .4, z1 - z0 - .4, o.tint);
    if (o.zone && o.zone !== "public") { const [lx, lz] = door === "n" ? [at, z0] : door === "s" ? [at, z1] : door === "e" ? [x1, at] : [x0, at]; p.lock(lx, lz, door === "n" || door === "s" ? gw / 2 : .6, door === "n" || door === "s" ? .6 : gw / 2, o.zone, label); }
  };
  const spot = (x: number, z: number, icon: string, label: string, line: string, hosp: HospAction) => p.spot(x, z, icon, label, line, { hosp });
  const chair = (x: number, z: number, c = CHAIR) => { p.deco(x, z, .55, .55, .45, c); p.deco(x, z + .22, .55, .1, .5, c, .45); };
  const monitor = (x: number, z: number, y = 1.3) => { p.deco(x, z, .5, .08, .4, "#10222c", y, "#2dd6a0"); };
  const ivpole = (x: number, z: number) => { p.deco(x, z, .06, .06, 1.9, "#c7ced1"); p.deco(x, z, .4, .06, .06, "#c7ced1", 1.85); p.deco(x + .15, z, .14, .1, .24, "#cfe9f5", 1.55); };
  const o2 = (x: number, z: number) => { p.deco(x, z, .22, .22, .9, "#3a8a4a"); p.deco(x, z, .12, .12, .15, "#c7ced1", .9); };
  const curtain = (x: number, z: number, len: number, ns = true) => p.deco(x, z, ns ? .06 : len, ns ? len : .06, 1.9, CURT, 0);
  const bed = (x: number, z: number, head: "n" | "s" = "n", c = LINEN) => {
    const k = head === "n" ? 1 : -1;
    p.box(x, z, 1.1, 2.1, .5, "#6a7a80"); p.deco(x, z - k * .1, 1.0, 1.7, .25, c, .5); p.deco(x, z - k * .8, .7, .4, .15, "#fff", .75);
    p.deco(x + .8, z - k * .7, .45, .45, .7, WOODH); monitor(x, z - k * 1.25, 1.35);
  };
  const nurseStn = (x: number, z: number, w = 3.4) => { p.counter(x, z, w, "#dfe8ea"); p.pc(x - w * .25, z + 1.1); chair(x + w * .25, z + 1.1); };
  const desk = (x: number, z: number, c = WOODH) => { p.desk(x, z, c, 1.8); chair(x, z - 1.1, "#3a4a58"); chair(x - .9, z + 1.2, "#5a7f9a"); chair(x + .9, z + 1.2, "#5a7f9a"); };
  const sign = (x: number, z: number, w: number, c: string) => p.deco(x, z, w, .1, w * .28, c, 2.0, c);

  // ---------------------------------------------------------------- corridors & public floor tints
  p.floorTint(0, -18.5, 63, 3, "#d9e6ee"); p.floorTint(0, -1.5, 63, 3, "#d9e6ee"); p.floorTint(0, 15.5, 63, 3, "#d9e6ee");
  p.floorTint(0, 6, 14, 14, "#d3e4ec"); p.floorTint(-4, 25, 31, 14, "#e9e3d2");

  // ---------------------------------------------------------------- administration band (z -32..-20, doors south into C0)
  room(-32, -32, -24, -20, "s", "Hospital Director", { zone: "staff" }); desk(-28, -27); p.shelf(-31.5, -28, 2.6, "#7a5a3a", true); p.plant(-25, -30); spot(-28, -24.6, "🗂️", "Director's office", "The Hospital Director's office: manage the hospital.", "duties");
  room(-24, -32, -14, -20, "s", "Medical Records", { zone: "staff" }); for (const x of [-22, -19, -16]) p.shelf(x, -31.4, 2.4, "#6f8a9a"); p.counter(-19, -23.6, 6); p.pc(-21, -26.5); spot(-19, -22, "📁", "Medical records", "Records officers open patient files here.", "records");
  room(-14, -32, -4, -20, "s", "Staff Room", { zone: "staff" }); p.sofa(-10, -30, 3.4); p.table(-8, -26, 2.2); p.stools(-8, -26, 1.5); p.counter(-12.5, -22.4, 3); p.plant(-5.2, -30);
  room(-4, -32, 4, -20, "s", "Doctors' Changing Room", { zone: "staff" }); for (const x of [-2.4, -.8, .8, 2.4]) p.locker(x, -31.5, 1.2); p.bench(0, -26, 4);
  room(4, -32, 12, -20, "s", "Nurses' Changing Room", { zone: "staff" }); for (const x of [5.6, 7.2, 8.8, 10.4]) p.locker(x, -31.5, 1.2); p.bench(8, -26, 4);
  room(12, -32, 20, -20, "s", "Medical Store", { zone: "staff" }); for (const x of [14, 17]) { p.shelf(x, -31.4, 2.6, "#8aa0ac"); p.shelf(x, -27, 2.6, "#8aa0ac"); }
  room(20, -32, 32, -20, "s", "Staff Meeting Room", { zone: "staff" }); p.table(26, -26, 6); for (let k = -2; k <= 2; k++) { chair(26 + k * 1.2, -28.3); chair(26 + k * 1.2, -23.6); } p.screen(26, -31.7, 4);

  // ---------------------------------------------------------------- wards band (z -17..-3, doors south into C1)
  room(-32, -17, -22, -3, "s", "Operating Theatre", { zone: "staff", tint: "#cfe6ee", at: -27, gw: 2.4 });
  p.box(-27, -10, 1.3, 2.4, .95, "#2f8a84"); p.deco(-27, -10, 1.0, 2.0, .08, "#bfe9e3", .95); p.deco(-27, -10, 3.4, .2, .1, "#fff", 3.2, "#fff6c0"); p.deco(-27, -9, 3.0, .2, .1, "#fff", 3.2, "#fff6c0");
  for (const x of [-30.2, -23.8]) { p.box(x, -13.5, .9, .9, 1.1, "#e8eeee"); monitor(x, -13.9, 1.5); } p.box(-27, -14.8, 1.6, .7, 1.2, "#cfd8da"); p.counter(-30.6, -6, 2.4, "#cdd8da"); p.deco(-23.4, -5.2, 1.6, .6, .9, STEEL); p.label(-27, -4.6, "Scrub & Sterile Entry");
  spot(-27, -7.2, "🏥", "Operating theatre", "Authorised surgical staff and patients only.", "theatre");
  room(-22, -17, -12, -3, "s", "Intensive Care Unit (ICU)", { zone: "ward", tint: "#d9ecf3", at: -17 });
  for (const [x, z] of [[-19.6, -14.4], [-14.4, -14.4], [-19.6, -7.4], [-14.4, -7.4]] as [number, number][]) { bed(x, z, z < -10 ? "n" : "s"); o2(x + 1.3, z); ivpole(x - 1.1, z); } nurseStn(-17, -10.8, 3.2); curtain(-17, -14.2, 1.6, false);
  spot(-17, -8.6, "❤️‍🩹", "ICU status", "Intensive care: admitted patients only.", "ward");
  room(-12, -17, -2, -3, "s", "Male Ward", { tint: "#dde9f2", at: -8.2 }); for (let k = 0; k < 3; k++) { bed(-10 + k * 3.2, -15.2, "n"); bed(-10 + k * 3.2, -4.9, "s"); } for (const x of [-8.4, -5.2]) { curtain(x, -15, 2.4); curtain(x, -5, 2.4); } nurseStn(-7, -10, 2.8); chair(-3.1, -10); chair(-3.1, -9);
  spot(-7, -8.2, "🛏️", "Male ward", "Check admission status and bed allocation.", "ward");
  // link corridor x -2..1 runs C0 -> C1
  room(1, -17, 13, -3, "s", "Female Ward", { tint: "#f1e6ee", at: 8 }); for (let k = 0; k < 3; k++) { bed(3 + k * 3.2, -15.2, "n"); bed(3 + k * 3.2, -4.9, "s"); } for (const x of [4.6, 7.8]) { curtain(x, -15, 2.4); curtain(x, -5, 2.4); } nurseStn(8, -10, 2.8); chair(12, -10);
  spot(8, -8.2, "🛏️", "Female ward", "Check admission status and bed allocation.", "ward");
  room(13, -17, 24, -3, "s", "Maternity Ward & Baby Care", { tint: "#f5e6ec", at: 18.5 }); for (let k = 0; k < 3; k++) bed(15 + k * 3.4, -15.2, "n", "#ffe6f0"); for (let k = 0; k < 3; k++) { p.deco(15 + k * 3.4, -11.2, .8, .5, .5, "#fff", .3); p.deco(15 + k * 3.4, -11.2, .8, .5, .18, "#ffb6cc", .8); }
  p.box(20.5, -5.4, 3.6, 1.0, .8, "#fbe9f1"); for (let k = 0; k < 4; k++) p.deco(19.2 + k * .9, -5.4, .6, .4, .45, "#fff", .8); p.label(20.5, -6.8, "Baby care"); nurseStn(16, -6.2, 2.6);
  room(24, -17, 32, -10, "n", "Private Room 1", { at: 28, tint: "#e9f1ea" }); bed(29.4, -15.2, "n"); p.sofa(25.8, -12, 2); chair(27, -11.2);
  room(24, -10, 32, -3, "s", "Private Room 2", { at: 28, tint: "#e9f1ea" }); bed(29.4, -8.4, "n"); p.sofa(25.8, -5.2, 2); chair(27, -4.4);
  spot(28, -12.4, "🛏️", "Private rooms", "Private patient rooms.", "ward");

  // ---------------------------------------------------------------- diagnostics band (z 0..14)
  room(-32, 0, -24, 7, "n", "X-Ray", { at: -28, tint: "#d3e1ea" }); p.box(-28, 3.4, 1.4, 2.2, .8, "#d9e3e6"); p.deco(-28, 1.6, 1.6, .5, 2.6, "#cfd8da"); p.counter(-30.8, 5.6, 2, "#cdd8da"); spot(-28, 1.2, "🩻", "X-Ray", "Request an X-ray.", "imaging");
  room(-24, 0, -16, 7, "n", "CT Scanner", { at: -20, tint: "#d3e1ea" }); p.box(-20, 3.4, 3.4, 3, 1.6, "#e9eef0"); p.deco(-20, 3.4, 1.8, .5, 1.2, "#7ab4d4", .2); p.box(-20, 5.4, 1.1, 2.4, .6, "#c3cfd3"); p.pc(-17.4, 5.6);
  room(-32, 7, -24, 14, "s", "MRI", { at: -28, tint: "#d3e1ea" }); p.box(-28, 10.4, 3.4, 3, 1.6, "#eef2f3"); p.deco(-28, 10.4, 1.8, .5, 1.2, "#3a6a9a", .2); p.box(-28, 8.6, 1.1, 2.4, .6, "#c3cfd3"); p.pc(-30.8, 12.6);
  room(-24, 7, -16, 14, "s", "Ultrasound", { at: -20, tint: "#d3e1ea" }); bed(-21.5, 9.6, "n"); p.pc(-18.2, 10.4); monitor(-18, 8.8, 1.1); chair(-19, 12);
  room(-16, 0, -6, 14, "s", "Laboratory", { at: -11, tint: "#e4efe4", gw: 2.4 }); for (const z of [2.2, 6]) { p.lab(-13, z, 3); p.lab(-9, z, 3); } p.deco(-9, 2.2, .3, .3, .35, "#222", 1.0); p.box(-7.2, 10.4, .9, 3.2, 1.9, "#d9e6ec"); p.box(-14.6, 10.8, 1.5, 1.5, 1.8, "#cfe0e6"); p.counter(-11, 11.8, 5);
  spot(-11, 12.9, "🧪", "Sample collection", "Submit a test request and collect results.", "lab");
  // atrium (open): info desk, plants, lift / stairs decoration
  p.counter(1, 4, 4, "#dfe8ea"); p.pc(0, 5.3); p.label(1, 2.6, "Information Desk"); spot(1, 6, "ℹ️", "Information desk", "Find any department.", "info");
  for (const [x, z] of [[-4.6, .8], [6.6, .8], [-4.6, 12.6], [6.6, 12.6]] as [number, number][]) p.plant(x, z);
  p.box(-1.5, 12.4, 1.8, 1.4, 2.8, "#c9d3d6"); p.box(1.5, 12.4, 1.8, 1.4, 2.8, "#c9d3d6"); p.deco(-1.5, 11.65, 1.4, .06, 2.4, "#8fb4c9", 0, "#8fb4c9"); p.deco(1.5, 11.65, 1.4, .06, 2.4, "#8fb4c9", 0, "#8fb4c9"); p.label(0, 12.4, "Lifts ↑ Upper wards");
  for (let i = 0; i < 6; i++) p.deco(3.8 + i * .45, 12.4 - i * .1, .45, 1.6, .25 + i * .22, "#d8dee0");
  // consultation rooms (door north) + maternity clinics (door south)
  for (let k = 0; k < 3; k++) { const x0 = 8 + k * 8; room(x0, 0, x0 + 8, 7, "n", "Consultation Room " + (k + 1), { at: x0 + 4, tint: "#e8f0f4" });
    desk(x0 + 4, 4.6); bed(x0 + 6.6, 2.4, "n"); p.pc(x0 + 2.2, 5.6); p.deco(x0 + 1.2, 1.2, .5, .5, 1.4, STEEL); spot(x0 + 4, 1.4, "🩺", "Consult doctor", "A doctor can open your record and consult.", "consult"); }
  room(8, 7, 16, 14, "s", "Antenatal Clinic", { at: 12, tint: "#f5e6ec" }); desk(12, 9); bed(14.6, 11.6, "n", "#ffe6f0"); p.pc(9.4, 10.8); spot(12, 12.6, "🤰", "Antenatal", "Antenatal consultation.", "consult");
  room(16, 7, 24, 14, "s", "Delivery Room", { at: 20, tint: "#f5e6ec" }); bed(20, 10, "n", "#ffe6f0"); o2(17.2, 9); monitor(22.6, 8, 1.4); ivpole(22.2, 10.5); p.deco(22.2, 12.6, .8, .5, .8, "#fff", .1);
  room(24, 7, 32, 14, "s", "Nurses' Station & Baby Care", { at: 28, tint: "#e8f0f4" }); nurseStn(28, 10, 4.2); p.shelf(31.4, 9.5, 2.6, "#8aa0ac", true);

  // ---------------------------------------------------------------- front of house (z 17..32)
  room(-32, 17, -20, 32, "e", "Pharmacy", { at: 24.5, gw: 2.6, tint: "#dff0e4" }); for (const z of [21.2, 27.8]) { p.box(-22.8, z, 1.2, 3.6, 1.15, "#8ab8a0"); p.deco(-22.8, z, 1.4, 3.8, .08, "#d9e6da", 1.15); } for (const z of [19.6, 22.6, 26.4, 29.4]) p.shelf(-31.4, z, 2.6, "#c9e0d4", true); for (const z of [20.6, 28.4]) p.shelf(-26, z, 2.8, "#d9e6da");
  p.pc(-25, 24.5); p.deco(-24.5, 22, .3, .3, 1.7, "#1f9d57", 0, "#1f9d57"); sign(-26, 31.7, 5, GREENC); spot(-21.2, 21.2, "💊", "Pharmacy counter", "Collect prescriptions from your hospital record.", "pharmacy");
  // main lobby
  p.counter(-3, 22, 14, "#2c4a68"); p.deco(-3, 22, 14.2, 1.3, .08, "#e9eef2", 1.15); for (const x of [-8, -3, 2]) { p.pc(x, 20.2); }
  sign(-3, 17.5, 12, NAVYC); p.label(-3, 18.2, "MICHAEL CITY GENERAL HOSPITAL"); p.label(-3, 21, "RECEPTION & REGISTRATION");
  spot(-7, 23.2, "📝", "Registration desk", "Register as a patient and get your patient number.", "register"); spot(2, 23.2, "💳", "Billing & cashier", "View and pay hospital bills.", "billing"); spot(8.4, 22.4, "🎫", "Queue ticket machine", "Join the department queue.", "queue");
  p.npc("Receptionist", -6, 20.7, "female", "#2a7ab8"); p.npc("Receptionist", -1, 20.7, "male", "#2a7ab8"); p.npc("Security Officer", 10.4, 27.4, "male", "#2a3138"); p.npc("Visitor", -14, 26, "female", "#b5546b"); p.npc("Patient", 5.2, 29, "male", "#6b7d8a");
  for (let r = 0; r < 3; r++) for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) chair(-3 + sx * (5 + k * 1.2), 27 + r * 1.6, CHAIR);
  for (const [x, z] of [[-18.6, 18.4], [-18.6, 30.8], [10.6, 18.4], [10.6, 30.8], [-3, 31]] as [number, number][]) p.plant(x, z);
  p.deco(-17.6, 26.5, .3, 4, 2.2, "#2f5da8", 0, "#2f5da8"); p.label(-17.6, 26.5, "Directions");
  // emergency department
  room(12, 17, 32, 32, "n", "Emergency Department", { at: 22, gw: 3, tint: "#f6e3e3" });
  p.counter(18, 26.5, 5, "#8a2f2f"); p.pc(18, 25.2); sign(22, 31.7, 7, REDC); p.label(22, 30.6, "EMERGENCY"); spot(18, 28, "🚑", "Emergency admission", "Emergency reception: urgent treatment and admission.", "emergency");
  p.wl(24, 17, 24, 22, [[19.5, 2]]); p.wl(24, 22, 32, 22, [[28, 2.2]]); p.bed(28.4, 19.6); monitor(30.6, 18.4); o2(26, 18.4); ivpole(30, 21); spot(28.4, 21, "⛑️", "Resuscitation bay", "Resuscitation area.", "emergency");
  for (let k = 0; k < 3; k++) { bed(14 + k * 3.2, 19.6, "n"); curtain(15.7 + k * 3.2, 19.4, 2.6); monitor(14 + k * 3.2, 17.9, 1.5); o2(15.2 + k * 3.2, 18.4); } p.box(30.4, 29.4, 2, 1.4, 1.6, "#c9d3d6"); p.label(30.4, 28.2, "Emergency supplies");
  p.deco(31.9, 25.3, .1, 3.4, 2.6, "#9aa4a8", 0, "#f4d03f"); spot(31.2, 25.3, "🚨", "Ambulance bay", "Ambulance entrance: start an emergency response.", "ambulance"); p.label(30, 25.3, "Ambulance entrance →");
  p.npc("ER Doctor", 21, 20.6, "male", "#2a7ab8"); p.npc("ER Nurse", 16, 22.6, "female", "#2fa05a"); p.npc("Paramedic", 29, 26.8, "male", "#c0453a");
  // staff
  p.npc("Pharmacist", -24.6, 23, "female", "#ffffff"); p.npc("Doctor", 12, 3.3, "male", "#2a7ab8"); p.npc("Doctor", 20, 3.3, "female", "#2a7ab8"); p.npc("Radiographer", -27.2, 4, "male", "#4a6a8a"); p.npc("Lab Scientist", -11.8, 9.4, "female", "#4a8a6a");
  p.npc("Nurse", -7, -8.4, "female", "#2fa05a"); p.npc("Nurse", 8, -8.4, "female", "#2fa05a"); p.npc("Surgeon", -27, -11.6, "male", "#2f8a84"); p.npc("Records Officer", -19, -25.8, "female", "#6a6a8a");
  return { w: p.w, d: p.d, floor: p.floor, wall: p.wall, accent: p.accent, boxes: p.boxes, walls: p.walls, blocks: p.blocks, spots: p.spots, staff: p.staff, labels: p.labels, floors: p.floors, locks: p.locks };
}
