import { Pl, GOLD, DARK, type UniPlan } from "@/components/game/planKit";

/**
 * High Court of Justice interior: one walkable floor plan (104 x 80 m) holding every department as its own walled room.
 * Layout (north = -z, entrance at the south wall, z = +40):
 *   north band   z -40..-16 : High Courtroom 2 | Criminal | HIGH COURTROOM 1 | Civil | Family
 *   corridor C1  z -16..-12
 *   middle band  z -12..8   : west = administration (back offices north, public registry south), centre = atrium, east = chambers (north) + legal dept (south)
 *   corridor     z   8..12
 *   south band   z  12..40  : west = witness/defendant/consultation/lounge/restrooms/waiting, centre = grand lobby + security screening,
 *                             east = Special Proceedings courtroom, press room, conference, library, evidence, archive, staff restrooms
 * Restricted doors carry a lock zone (public | lawyer | legal | admin | security | chambers) checked against the player's court access.
 */
export const COURT_SLUG = "michael-high-court";
export type CourtTab = "docket" | "file" | "bench" | "bar" | "stand" | "dock" | "schedule" | "prosecute" | "defender" | "warrants" | "staff" | "info";

const WOODD = "#5a3a24", WOODM = "#7a5033", LEATHER = "#1c1c20", MARBLE = "#e4ddcd", WALL = "#efe9db", NAVY = "#1b3358", GREENF = "#1f8a4c", SOFAB = "#26282c", PLANT = "#3f7a3a";
type Door = "n" | "s" | "e" | "w";
type Rm = { x0: number; z0: number; x1: number; z1: number; door: Door; at: number; gw: number };

let cache: UniPlan | null = null;
export const courtPlan = (): UniPlan => (cache ??= build());

function build(): UniPlan {
  const p = new Pl(104, 80, MARBLE, WALL, GOLD);
  const flag = (x: number, z: number) => { p.deco(x, z, .08, .08, 3.2, "#b9b9b9", 0); p.deco(x + .22, z, .42, .05, .22, GREENF, 2.5); p.deco(x + .22, z, .42, .05, .22, "#f4f4f0", 2.28); p.deco(x + .22, z, .42, .05, .22, GREENF, 2.06); };
  const chair = (x: number, z: number, c = LEATHER) => { p.deco(x, z, .55, .55, .45, c); p.deco(x, z, .55, .12, .5, c, .45); };
  const crest = (x: number, z: number, big = 1.6) => { p.deco(x, z, big, .1, big, GOLD, 2.0); p.deco(x, z, big * .6, .12, big * .6, "#20262d", 2.0 + big * .2); };
  const mic = (x: number, z: number) => { p.deco(x, z, .08, .08, .3, "#222", .78); };
  const lap = (x: number, z: number) => { p.deco(x, z, .5, .35, .04, "#222", .78); p.deco(x, z - .15, .5, .04, .3, "#10222c", .8, "#2d6f8a"); };
  const sofaDark = (x: number, z: number, w = 3) => p.sofa(x, z, w, SOFAB);

  /** A room with one door; `lockZone` blocks the doorway for players without that zone. */
  const room = (x0: number, z0: number, x1: number, z1: number, door: Door, label: string, o: { at?: number; gw?: number; zone?: string; glass?: boolean } = {}): Rm => {
    const at = o.at ?? (door === "n" || door === "s" ? (x0 + x1) / 2 : (z0 + z1) / 2), gw = o.gw ?? 1.8;
    p.room(x0, z0, x1, z1, door, at, gw, o.glass);
    p.label((x0 + x1) / 2, z0 + .7, label);
    if (o.zone && o.zone !== "public") {
      const [lx, lz] = door === "n" ? [at, z0] : door === "s" ? [at, z1] : door === "e" ? [x1, at] : [x0, at];
      p.lock(lx, lz, door === "n" || door === "s" ? gw / 2 : .6, door === "n" || door === "s" ? .6 : gw / 2, o.zone, label);
    }
    return { x0, z0, x1, z1, door, at, gw };
  };
  /** Local frame of a room: u runs from the door toward the back wall, v is lateral. */
  const L = (r: Rm) => {
    const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, vert = r.door === "n" || r.door === "s", s = r.door === "n" || r.door === "w" ? 1 : -1;
    const H = (vert ? r.z1 - r.z0 : r.x1 - r.x0) / 2, V = (vert ? r.x1 - r.x0 : r.z1 - r.z0) / 2;
    return { H, V, pt: (u: number, v: number): [number, number] => vert ? [cx + v, cz + s * u] : [cx + s * u, cz + v],
      bx: (u: number, v: number, len: number, wid: number, h: number, c: string, o: { y?: number; blk?: boolean; glow?: string } = {}) => { const [x, z] = vert ? [cx + v, cz + s * u] : [cx + s * u, cz + v]; p.box(x, z, vert ? len : wid, vert ? wid : len, h, c, o); } };
  };
  const spot = (x: number, z: number, icon: string, label: string, line: string, court?: CourtTab, dept?: string) => p.spot(x, z, icon, label, line, { ...(court ? { court } : {}), ...(dept ? { dept } : {}) });

  // ------------------------------------------------------------------ office template
  const office = (r: Rm, o: { exec?: boolean; shelves?: number; title?: string; tab?: CourtTab; line?: string; icon?: string; npc?: string; female?: boolean; sofa?: boolean; conf?: boolean } = {}) => {
    const f = L(r), H = f.H - .3, w = o.exec ? 3.4 : 2.2;
    if (o.conf) { f.bx(0, 0, Math.min(2 * f.V - 3, 7), 2.2, .78, WOODD); for (let k = -2; k <= 2; k++) { const [a, b] = f.pt(1.4, k * 1.3), [c, d] = f.pt(-1.4, k * 1.3); chair(a, b); chair(c, d); } const [sx, sz] = f.pt(H - 1.2, 0); lap(sx, sz); return; }
    f.bx(H - 3.2, 0, w, .95, .78, o.exec ? WOODD : WOODM); const [cx2, cz2] = f.pt(H - 4.1, 0); chair(cx2, cz2); const [lx, lz] = f.pt(H - 3.2, -.4); lap(lx, lz); const [mx, mz] = f.pt(H - 3.2, .8); p.deco(mx, mz, .3, .3, .06, "#d9d6c8", .78);
    const [ax, az] = f.pt(H - 1.3, 0); chair(ax, az, "#3a2a1c");
    const n = o.shelves ?? 2; for (let k = 0; k < n; k++) f.bx(H + .1, (k - (n - 1) / 2) * 2.8, 2.4, .5, 2.2, "#6a4a30");
    for (const sgn of [-1, 1]) { const [vx, vz] = f.pt(H - 6.4, sgn * 1.1); chair(vx, vz, "#7a5a3a"); }
    const [px, pz] = f.pt(H - 6.8, f.V - .8); p.plant(px, pz); const [fx, fz] = f.pt(H - .8, f.V - .9); flag(fx, fz);
    if (o.exec) { f.bx(H - 6.4, -f.V + 2.2, 2.4, 1, .5, "#26282c"); f.bx(H - 6.4, -f.V + 4.6, 1.6, 1.0, .45, "#26282c"); const [tx, tz] = f.pt(H - 8, -f.V + 3.2); p.deco(tx, tz, 1.4, 1.4, .5, "#d9d6c8"); }
    if (o.title) { const [sx, sz] = f.pt(H - 4.4, 0); spot(sx, sz, o.icon ?? "🗂️", o.title, o.line ?? "", o.tab); }
    if (o.npc) { const [nx, nz] = f.pt(H - 1.9, 0); p.npc(o.npc, nx, nz, o.female ? "female" : "male", "#2a3138"); }
  };
  /** Public service counter room (registry etc.). */
  const counterRoom = (r: Rm, title: string, line: string, tab: CourtTab | undefined, npc: string) => {
    const f = L(r), H = f.H - .3; f.bx(H - 4.6, 0, 2 * f.V - 1.2, 1, 1.15, WOODM); f.bx(H - 4.6, 0, 2 * f.V - 1, 1.2, .08, "#d9c29a", { y: 1.15, blk: false });
    for (let k = -1; k <= 1; k++) { const [a, b] = f.pt(H - 2.2, k * 2.0); lap(a, b); chair(...f.pt(H - 1.6, k * 2.0)); } f.bx(H + .1, 0, 2 * f.V - 1.4, .5, 2.2, "#6a4a30");
    const [sx, sz] = f.pt(H - 6.2, 0); spot(sx, sz, "🛎️", title, line, tab); const [nx, nz] = f.pt(H - 3.3, 0); p.npc(npc, nx, nz, "female", "#2f5d86"); chair(...f.pt(H - 8, f.V - 1), "#7a5a3a");
    const [px, pz] = f.pt(H - 8.4, -f.V + .8); p.plant(px, pz);
  };
  const waiting = (r: Rm, title: string, line: string) => {
    const f = L(r), H = f.H - .3; for (let k = 0; k < 2; k++) for (const sgn of [-1, 1]) { f.bx(H - 2 - k * 3, sgn * (f.V - 2.2), 3.2, 1, .5, SOFAB); } f.bx(H - 4.2, 0, 1.4, .8, .45, "#9a7048");
    const [px, pz] = f.pt(H - .8, f.V - .9); p.plant(px, pz); const [sx, sz] = f.pt(H - 4.4, 0); spot(sx, sz, "🪑", title, line);
  };
  const restroom = (r: Rm, title: string) => {
    const f = L(r), H = f.H - .3; for (let k = 0; k < 3; k++) { f.bx(H - 1.2, -f.V + 1.1 + k * 1.5, 1.2, 1.4, 2.0, "#b8b3a2"); } for (let k = 0; k < 2; k++) f.bx(-H + 1.8, f.V - 1.0 - k * 1.5, .7, .5, .9, "#e7e7e2");
    p.label(...f.pt(0, 0), title);
  };
  const flagPair = (x: number, z: number, gap: number) => { flag(x - gap, z); flag(x + gap, z); };

  // ------------------------------------------------------------------ courtrooms (north band)
  type Kind = "main" | "high2" | "criminal" | "civil" | "family";
  const courtroom = (x0: number, x1: number, name: string, kind: Kind, carpet: string, doors: number[]) => {
    const z0 = -40, z1 = -16, cx = (x0 + x1) / 2, wide = kind === "main";
    p.wl(x0, z0, x0, z1); p.wl(x1, z0, x1, z1); p.wl(x0, z0, x1, z0);
    p.wl(x0, z1, x1, z1, doors.map(d => [d, 2.4] as [number, number]));
    p.floorTint(cx, (z0 + z1) / 2, x1 - x0 - .8, z1 - z0 - .8, carpet); p.label(cx, z0 + .9, name);
    // judge's area: raised bench (restricted)
    const bw = wide ? 11 : 7.6;
    p.box(cx, z0 + 2.6, bw, 1.4, 1.05, WOODD); p.deco(cx, z0 + 3.4, bw + .4, .25, .12, GOLD, 1.05); p.deco(cx, z0 + 1.8, bw + 1, 2.8, .25, "#4a301e", 0);
    chair(cx, z0 + 1.4, LEATHER); p.deco(cx, z0 + 1.0, .7, .3, .9, LEATHER, .45); lap(cx - 1.2, z0 + 2.6); mic(cx + 1.2, z0 + 2.9); p.deco(cx - 2.1, z0 + 2.6, .5, .4, .04, "#e8e2d2", 1.05);
    if (wide) { chair(cx - 3.6, z0 + 1.4); chair(cx + 3.6, z0 + 1.4); }
    crest(cx, z0 + .35, wide ? 2.4 : 1.8); flag(cx - bw / 2 - 1.2, z0 + .8); flag(cx + bw / 2 + .6, z0 + .8);
    p.lock(cx, z0 + 2.4, bw / 2 + 1, 2.2, "chambers", "Judge's bench");
    // officials: registrar and clerk, court recording, security position
    p.box(cx - 3.4, z0 + 6, 2.6, 1, .8, WOODM); p.box(cx + 3.4, z0 + 6, 2.6, 1, .8, WOODM); lap(cx - 3.4, z0 + 5.8); lap(cx + 3.4, z0 + 5.8);
    p.deco(cx - 4.4, z0 + 5.8, .4, .3, .2, "#111", .8, "#cc3333"); chair(cx - 3.4, z0 + 7); chair(cx + 3.4, z0 + 7);
    p.label(cx - 3.4, z0 + 4.9, "Registrar"); p.label(cx + 3.4, z0 + 4.9, "Court Clerk");
    // witness stand (right of bench) with evidence display on the wall
    const wx = Math.min(x1 - 2.6, cx + bw / 2 + 2.2);
    p.box(wx, z0 + 3.6, 1.8, 1.6, 1.15, WOODD); chair(wx, z0 + 3.4, "#3a2a1c"); mic(wx, z0 + 4.2); p.label(wx, z0 + 5.4, "Witness Stand");
    p.screen(x0 + (x1 - x0) * .22, z0 + .3, wide ? 3.4 : 2.6, "#1b2f55"); p.screen(x1 - (x1 - x0) * .22, z0 + .3, wide ? 3.4 : 2.6, "#1b2f55");
    // lawyers' tables (prosecution west, defence east) with chairs, mics, documents, briefcases
    const tz = z0 + 10.2, tw = wide ? 5.2 : 3.6, off = wide ? 5 : 3.5;
    for (const [sgn, side] of [[-1, "Prosecution"], [1, "Defence"]] as [number, string][]) {
      p.box(cx + sgn * off, tz, tw, 1.1, .78, WOODM); p.deco(cx + sgn * off, tz - .2, tw - .6, .5, .02, "#f4f1e8", .8); mic(cx + sgn * off + .8, tz); lap(cx + sgn * off - .8, tz);
      for (let k = 0; k < (wide ? 3 : 2); k++) chair(cx + sgn * off - tw / 2 + 1 + k * 1.5, tz + 1.1); p.deco(cx + sgn * off + sgn * (tw / 2 + .5), tz + .3, .5, .3, .3, "#2a1d12", 0);
      p.label(cx + sgn * off, tz - 1.0, side);
    }
    // defendant's designated area (dock), evidence table
    const kx = kind === "civil" || kind === "family" ? null : x1 - 3.2;
    if (kx !== null) { p.floorTint(kx, tz + 3, 4.2, 3.6, "#3a2a2a"); p.box(kx, tz + 1.2, 4.2, .15, 1.0, WOODD); p.box(kx - 2.1, tz + 3.1, .15, 3.6, 1.0, WOODD); p.label(kx, tz + 4.9, "Defendant's Dock"); spot(kx, tz + 3.2, "⛓️", "Defendant's dock", "The accused stands here to respond to the allegations.", "dock", name); }
    p.box(cx - 0, z0 + 14.5, 1.8, .8, .8, "#cfc9b6"); p.label(cx, z0 + 15.7, "Evidence Table");
    // bar rail with a gate, then the public gallery
    const rz = z0 + 16.6; p.box((x0 + cx - 1.2) / 2, rz, cx - 1.2 - x0 - .4, .15, .95, WOODD); p.box((x1 + cx + 1.2) / 2, rz, x1 - cx - 1.2 - .4, .15, .95, WOODD);
    const cols = wide ? [-10.6, -5.2, 5.2, 10.6] : [-4.8, 4.8], cw = wide ? 4.8 : 6.2;
    for (let r = 0; r < 3; r++) for (const c of cols) p.bench(cx + c, rz + 2.2 + r * 1.9, cw);
    p.label(cx, rz + 1.2, "Public Gallery"); p.deco(x0 + 1.2, z1 - 2.4, 1.5, 1.5, .1, "#2d6fb8", 0); p.label(x0 + 1.2, z1 - 3.4, "Accessible");
    // speakers + lighting strips (sound and lighting systems)
    for (const x of [x0 + .5, x1 - .5]) p.deco(x, z0 + 6, .3, .5, .6, "#222", 3.0);
    p.deco(cx, (z0 + z1) / 2, wide ? 14 : 6, .4, .06, "#fff4d6", 5.6, "#fff0c0"); p.plant(x0 + .9, z0 + 8); p.plant(x1 - .9, z0 + 8);
    spot(cx, z0 + 4.6, "⚖️", "Judge's bench", "The presiding judge sits here: open court, call the case, question witnesses, adjourn and deliver judgment.", "bench", name);
    spot(cx - off, tz + 2.2, "👔", "Prosecution table", "Prosecution counsel argue, submit evidence and cross-examine here.", "bar", name);
    spot(cx + off, tz + 2.2, "👔", "Defence table", "Defence counsel (or a self-represented defendant) argue and object here.", "bar", name);
    spot(wx, z0 + 6.1, "🎤", "Witness stand", "Listed witnesses take the stand to testify and answer questions.", "stand", name);
    spot(cx, z0 + 8.2, "📝", "Clerk's table", "The clerk calls the cause list and records the proceedings.", "docket", name);
    p.npc(kind === "main" ? "Registrar Okoro" : "Court Clerk", cx - 3.4, z0 + 7.5, "female", "#2a3138"); p.npc("Bailiff Musa", x0 + 2.2, z1 - 3, "male", "#1d2b3a");
    if (kind === "criminal") p.npc("Court Security Officer", x1 - 5.6, tz + 5.6, "male", "#1d2b3a");
    if (kind === "family") { p.floorTint(cx, z0 + 12, 8, 5, "#6fa3a0"); }
  };
  // numbering: High Courtroom 2 | Criminal Courtroom | High Courtroom 1 (main) | Civil Courtroom | Family Courtroom
  courtroom(-52, -34, "High Courtroom 2", "high2", "#d8cfbc", [-43]);
  courtroom(-34, -16, "Criminal Courtroom", "criminal", "#c9b6b0", [-25]);
  courtroom(-16, 16, "High Courtroom 1", "main", "#d2c6a8", [-8, 8]);
  courtroom(16, 34, "Civil Courtroom", "civil", "#b8c3d4", [25]);
  courtroom(34, 52, "Family Courtroom", "family", "#c4d6cf", [43]);
  // main-court signage seen from the atrium
  p.deco(0, -15.75, 9, .1, 2.2, "#20262d", 2.1); p.deco(0, -15.65, 4, .06, 1.2, GOLD, 2.6); p.label(0, -14.4, "COURTROOMS");

  // ------------------------------------------------------------------ administration (west, middle band)
  const adm = (x0: number, x1: number, z0: number, z1: number, door: Door, name: string, o: Parameters<typeof office>[1] & { zone?: string } = {}) => office(room(x0, z0, x1, z1, door, name, { zone: o.zone ?? "admin" }), o);
  adm(-52, -44, -12, -2, "n", "Administration Office", { title: "Administration desk", line: "Court administration: staffing, budgets and logistics.", npc: "Admin Officer", female: true });
  adm(-44, -36, -12, -2, "n", "Court Finance Office", { title: "Finance desk", line: "Fines and fees are receipted here. Pay court fines at the Registry counter.", npc: "Finance Officer" });
  adm(-36, -28, -12, -2, "n", "Human Resources", { title: "HR desk", line: "Court appointments and staff welfare. The Chief Judge appoints court staff from the Chambers.", npc: "HR Manager", female: true });
  adm(-28, -20, -12, -2, "n", "Court Records Department", { shelves: 4, title: "Records desk", line: "Every case file is indexed here by case number.", npc: "Records Officer" });
  adm(-20, -12, -12, -2, "n", "Court Scheduling Office", { title: "Scheduling desk", line: "The registrar sets hearing dates, rooms and issues summonses here.", tab: "schedule", icon: "📅", npc: "Registrar Okoro" });
  counterRoom(room(-52, -2, -44, 8, "s", "Court Registry"), "Registry counter", "File documents, check your case status and pay court fines.", "docket", "Registry Clerk");
  counterRoom(room(-44, -2, -36, 8, "s", "Case Filing Office"), "Case filing counter", "File a legal complaint (₦5,000 fee) and request a hearing.", "file", "Filing Clerk");
  counterRoom(room(-36, -2, -28, 8, "s", "Public Information Desk"), "Information counter", "Ask how the court works, where to go and who to see.", "info", "Information Officer");
  office(room(-28, -2, -20, 8, "s", "Bailiff Office", { zone: "security" }), { title: "Bailiff desk", line: "Bailiffs serve summonses and keep order. Serve warrants here.", tab: "warrants", icon: "🛡️", npc: "Chief Bailiff" });
  office(room(-20, -2, -12, 8, "s", "Court Security Office", { zone: "security" }), { title: "Security control", line: "CCTV control and arrest handover with the police.", tab: "warrants", icon: "📹", npc: "Security Supervisor" });
  for (let k = 0; k < 3; k++) p.deco(-17 + k * 1.9, 7.4, 1.6, .1, .9, "#10222c", 1.0, "#2d6f8a");

  // ------------------------------------------------------------------ chambers + legal department (east, middle band)
  const ch = (x0: number, x1: number, name: string, o: Parameters<typeof office>[1] = {}) => office(room(x0, -12, x1, -2, "n", name, { zone: "chambers" }), o);
  const chief = room(12, -12, 22, -2, "n", "Chief Judge's Office", { zone: "chambers", gw: 2 });
  office(chief, { exec: true, shelves: 3, title: "Chief Judge's desk", line: "The Chief Judge appoints judges and court staff and oversees the High Court.", tab: "staff", icon: "👑", npc: "Chief Judge's PA", female: true });
  p.room(19.3, -3.6, 21.9, -2, "w", -2.8, 1.2); p.label(20.6, -3.3, "WC");
  ch(22, 30, "Senior Judge's Office", { shelves: 3, title: "Senior Judge's desk", line: "A senior judge reviews bail and interlocutory matters.", tab: "bench", icon: "⚖️" });
  ch(30, 38, "Associate Judge's Office", { shelves: 2, title: "Associate Judge's desk", line: "An associate judge prepares rulings.", tab: "bench", icon: "⚖️" });
  { const r = room(38, -12, 44, -2, "n", "Judges' Private Meeting Room", { zone: "chambers" }); office(r, { conf: true }); }
  { const r = room(44, -12, 48, -2, "n", "Judges' Waiting Lounge", { zone: "chambers", gw: 1.6 }); const f = L(r); f.bx(2.8, 0, 2.2, .9, .5, SOFAB); p.plant(...f.pt(1, 1)); }
  { const r = room(48, -12, 52, -2, "n", "Document Review Room", { zone: "chambers", gw: 1.6 }); const f = L(r); f.bx(2.6, 0, 2, .9, .78, WOODM); lap(...f.pt(2.6, 0)); chair(...f.pt(1.6, 0)); }
  const legal = (x0: number, x1: number, name: string, o: Parameters<typeof office>[1] = {}) => office(room(x0, -2, x1, 8, "s", name, { zone: "legal", gw: 1.6 }), o);
  legal(12, 19, "Attorney General's Office", { exec: false, shelves: 3, title: "Attorney General's desk", line: "The Attorney General advises government and oversees prosecutions.", icon: "🏛️", npc: "AG's Secretary", female: true });
  legal(19, 26, "Director of Public Prosecutions", { shelves: 3, title: "DPP desk", line: "The DPP approves charges. Prosecutors take criminal cases here.", tab: "prosecute", icon: "⚖️", npc: "DPP Aide" });
  legal(26, 33, "Prosecutor's Office", { shelves: 2, title: "Prosecutor's desk", line: "Review police arrest reports and take the prosecution of a case.", tab: "prosecute", icon: "⚖️" });
  legal(33, 40, "Legal Adviser", { shelves: 2, title: "Legal adviser's desk", line: "The Legal Adviser gives free guidance to government bodies.", icon: "📘" });
  legal(40, 46, "Public Defender's Office", { shelves: 2, title: "Public defender's desk", line: "Public defenders take on defendants who cannot afford a lawyer.", tab: "defender", icon: "🛡️", npc: "Public Defender Ada", female: true });
  legal(46, 52, "Legal Research Office", { shelves: 3, title: "Research desk", line: "Precedents and statutes. Open ⭐ Things to do to do legal research.", icon: "📚" });

  // ------------------------------------------------------------------ west south band
  const wr = room(-52, 12, -42, 24, "s", "Witness Waiting Room", { gw: 1.8 }); waiting(wr, "Witness waiting room", "Witnesses wait here until they are called to the stand.");
  const dr = room(-42, 12, -32, 24, "s", "Defendant Waiting Room", { gw: 1.8 }); waiting(dr, "Defendant waiting room", "Defendants wait here until their case is called; a bailiff keeps watch."); p.npc("Bailiff", -37, 14, "male", "#1d2b3a");
  office(room(-32, 12, -26, 24, "s", "Private Consultation Room", { gw: 1.6 }), { conf: true });
  office(room(-26, 12, -20, 24, "s", "Lawyers' Consultation Room", { gw: 1.6, zone: "lawyer" }), { conf: true });
  { const r = room(-52, 28, -38, 40, "n", "Lawyers' Lounge", { zone: "lawyer", gw: 2 }); const f = L(r); for (let k = 0; k < 2; k++) for (const sgn of [-1, 1]) f.bx(f.H - 2.2 - k * 3, sgn * 4, 3.4, 1, .5, "#4a3a2a"); f.bx(f.H - 4, 0, 1.6, 1, .45, WOODM); f.bx(f.H - .8, -f.V + 3, 3, .6, 1.0, "#b8b3a2"); p.label(...f.pt(2, 5), "Coffee Bar"); p.plant(...f.pt(f.H - .8, f.V - .8)); }
  restroom(room(-38, 28, -30, 40, "n", "Public Restrooms", { gw: 1.6 }), "M / F");
  waiting(room(-30, 28, -20, 40, "n", "Public Waiting Area", { gw: 4 }), "Public waiting area", "Chairs for visitors waiting for a hearing or the registry.");

  // ------------------------------------------------------------------ east south band
  { // Special Proceedings Courtroom (compact, secure: no public gallery)
    const r = room(20, 12, 38, 24, "s", "Special Proceedings Courtroom", { gw: 2.4, at: 29 }), cx = 29;
    p.floorTint(cx, 18, 17, 11, "#c7c7cf"); p.box(cx, 14, 6, 1.1, 1.0, WOODD); chair(cx, 13.2); crest(cx, 12.35, 1.5); flag(cx - 4.2, 12.7); flag(cx + 3.2, 12.7); lap(cx - 1, 14);
    p.lock(cx, 13.6, 4, 1.6, "chambers", "Judge's bench");
    p.box(cx - 3.4, 17, 3, 1, .78, WOODM); p.box(cx + 3.4, 17, 3, 1, .78, WOODM); p.label(cx - 3.4, 16.1, "Prosecution"); p.label(cx + 3.4, 16.1, "Defence"); chair(cx - 3.4, 18.1); chair(cx + 3.4, 18.1);
    p.box(34.6, 15, 1.6, 1.4, 1.1, WOODD); p.label(34.6, 16.4, "Witness Stand"); p.screen(cx, 12.2, 4, "#1b2f55"); p.box(cx, 20.6, 4, .8, .78, WOODM); p.label(cx, 19.8, "Evidence & Secure Dock");
    spot(cx, 15.6, "⚖️", "Judge's bench", "Special proceedings: bail, warrants and urgent applications.", "bench", "Special Proceedings Courtroom");
    spot(cx - 3.4, 19, "👔", "Counsel table", "Counsel address the court here.", "bar", "Special Proceedings Courtroom"); spot(34.6, 16.9, "🎤", "Witness stand", "Witnesses testify here.", "stand", "Special Proceedings Courtroom");
    spot(cx, 22.2, "⛓️", "Secure dock", "A defendant in custody appears here.", "dock", "Special Proceedings Courtroom"); p.npc("Bailiff Tunde", 22, 22.6, "male", "#1d2b3a"); void r;
  }
  { // Press Briefing Room
    const r = room(38, 12, 52, 24, "s", "Press Briefing Room", { gw: 2.2 }), f = L(r);
    f.bx(f.H - 1.2, 0, 4, 1, 1.0, WOODD); p.deco(...f.pt(f.H - .5, 0), 5, .1, 1.8, "#20262d", 1.2); for (let k = 0; k < 3; k++) for (let j = -2; j <= 2; j++) chair(...f.pt(f.H - 4.4 - k * 1.8, j * 1.7), "#4a4a52");
    spot(...f.pt(f.H - 2.4, 0), "🎙️", "Press podium", "Press briefings by the court's information officer are held here.", "info"); p.npc("Press Officer", ...f.pt(f.H - 2.2, 1.6), "female", "#8a4b8a");
  }
  office(room(20, 28, 29, 40, "n", "Staff Conference Room", { gw: 1.8, zone: "admin" }), { conf: true });
  { const r = room(29, 28, 38, 40, "n", "Court Library", { gw: 1.8 }), f = L(r); for (let k = 0; k < 3; k++) f.bx(f.H - .6 - k * 3.2, 0, 2 * f.V - 2.2, .55, 2.2, "#6a4a30"); f.bx(1.0, 0, 3, 1.2, .78, WOODM); chair(...f.pt(1.0, 1.4)); chair(...f.pt(1.0, -1.4)); spot(...f.pt(2.6, 0), "📚", "Court library", "Law reports and statutes. Open ⭐ Things to do for legal research."); }
  { const r = room(38, 28, 43, 40, "n", "Evidence Storage", { gw: 1.6, zone: "security" }), f = L(r); for (let k = 0; k < 3; k++) f.bx(f.H - .6 - k * 3.2, 0, 2 * f.V - 1.2, .6, 2.0, "#7c8793"); }
  { const r = room(43, 28, 48, 40, "n", "Document Archive", { gw: 1.6, zone: "admin" }), f = L(r); for (let k = 0; k < 3; k++) f.bx(f.H - .6 - k * 3.2, 0, 2 * f.V - 1.2, .6, 2.2, "#6a4a30"); }
  restroom(room(48, 28, 52, 40, "n", "Staff Restrooms", { gw: 1.6, zone: "admin" }), "Staff");

  // ------------------------------------------------------------------ grand lobby (x -20..20, z 12..40) + atrium
  p.floorTint(0, 24, 12, 12, "#d4c28a"); p.floorTint(0, 24, 8, 8, "#2a2f36"); p.deco(0, 24, 4.4, 4.4, .02, GOLD, .02);
  p.counter(0, 17.5, 9, WOODD); p.deco(0, 16.8, 9.4, .1, .5, "#20262d", 1.2); p.deco(0, 16.8, 3, .12, .4, GOLD, 1.25); lap(-1.6, 17.5); lap(1.6, 17.5); p.label(0, 16.0, "RECEPTION");
  p.counter(13.5, 15.5, 4.5, WOODM); lap(13.5, 15.5); p.label(13.5, 14.5, "Court Information Desk"); p.counter(-13.5, 15.5, 4.5, WOODM); lap(-13.5, 15.5); p.label(-13.5, 14.5, "Registry Enquiries");
  flagPair(0, 13.4, 5.2); p.deco(0, 12.3, 3.4, .1, 2, "#20262d", 1.4); p.deco(0, 12.25, 1.6, .06, 1.2, GOLD, 1.8); p.label(0, 11.6, "HIGH COURT");
  for (const [x, z] of [[-9, 23], [9, 23], [-9, 29], [9, 29]] as [number, number][]) { sofaDark(x, z, 3.4); p.deco(x, z + 1.6, 1.4, .8, .4, "#9a7048"); }
  for (const x of [-18, -6, 6, 18]) p.plant(x, 12.8); for (const x of [-17, 17]) p.plant(x, 36);
  for (const [x, z] of [[0, 20], [-8, 25], [8, 25]] as [number, number][]) p.deco(x, z, 2.4, 2.4, .8, GOLD, 4.7, "#ffd27a");
  p.board(-19.6, 18, 4, false); p.label(-19, 20.2, "Court Directory"); p.board(19.6, 18, 4, false); p.label(19, 20.2, "Court Directory");
  // security screening: two arches + scanner at the entrance
  for (const x of [-5.5, 5.5]) { p.deco(x - .9, 33.8, .2, .2, 2.4, DARK); p.deco(x + .9, 33.8, .2, .2, 2.4, DARK); p.deco(x, 33.8, 2, .2, .25, DARK, 2.4); p.deco(x, 33.8, 1.7, .1, 2, "#8a96a0", 0); }
  p.box(-12, 33.6, 3.6, 1.1, .9, "#3a3f45"); p.box(12, 33.6, 3.6, 1.1, .9, "#3a3f45"); p.deco(-12, 33.6, 3.6, 1.1, .05, "#111", .9, "#222"); p.label(0, 31.6, "SECURITY SCREENING");
  p.npc("Security Officer Bello", -2.8, 35, "male", "#1d2b3a"); p.npc("Security Officer Hauwa", 2.8, 35, "female", "#1d2b3a"); p.npc("Receptionist Chioma", 0, 19, "female", "#7a5a3a"); p.npc("Information Officer", 13.5, 17, "male", "#2f5d86");
  spot(0, 31.4, "🛂", "Security screening", "Court security: empty your pockets and walk through the arch. Restricted zones are locked to unauthorised visitors.", "info");
  spot(0, 15.5, "🛎️", "Reception", "Reception: welcome to the High Court of Justice. Courtrooms are north, administration west, chambers and legal east.", "info");
  spot(13.5, 14.1, "ℹ️", "Court information desk", "Ask about hearings, filing a complaint and visiting hours.", "info");
  spot(-13.5, 14.1, "📂", "Registry enquiries", "Check the status of your case.", "docket");
  p.label(0, 9.2, "COURTROOMS ↑"); p.label(-30, 10, "← ADMINISTRATION"); p.label(30, 10, "CHAMBERS & LEGAL →");
  for (const [x, z] of [[-9, -6], [9, -6], [-9, 2], [9, 2]] as [number, number][]) p.plant(x, z); sofaDark(-9, -3, 3); sofaDark(9, -3, 3);
  p.board(-11.7, -6, 3.6, false); p.label(-11, -3.8, "Today's Cause List"); spot(-10.5, 3.2, "📅", "Cause list", "Today's hearings are posted here.", "docket");
  p.label(0, -9.5, "Atrium · Public Waiting"); p.label(0, -13.9, "↑ Courtrooms");
  return { w: p.w, d: p.d, floor: p.floor, wall: p.wall, accent: p.accent, boxes: p.boxes, walls: p.walls, blocks: p.blocks, spots: p.spots, staff: p.staff, labels: p.labels, floors: p.floors, locks: p.locks };
}
