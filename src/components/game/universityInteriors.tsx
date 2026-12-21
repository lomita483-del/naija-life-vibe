import { AIRPORT_SLUG, airportPlan } from "@/components/game/airportInterior";
import { POLLING_SLUG, pollingPlan } from "@/components/game/pollingInterior";
import { marketKind, marketPlan } from "@/components/game/marketInterior";
import { oasisPlan, OASIS_INTERIOR_SLUG } from "@/components/game/oasisInterior";
import { oasisTowerPlan, OASIS_TOWER_SLUG } from "@/components/game/oasisTowerInterior";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useEditor, setBuilding, loadFurn, selectFurn } from "@/lib/cityEditor";
import * as THREE from "three";
import { Html } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useCourtZones } from "@/lib/court";
import { lagosHour } from "@/lib/dayNight";
import type { InteriorSpot, InteriorStaff } from "@/components/game/MichaelCityInteriorRoom";
import { UNI_SLUG_PREFIX } from "@/components/world/universityParts";

/**
 * Oasis City University interiors. One data-driven floor plan per campus building (each has its own size), rendered as real
 * geometry: partition walls with door gaps block walking, furniture blocks walking, rooms carry spots and staff.
 * Plan coordinates are room-local: x in [-W/2, W/2], z in [-D/2, D/2]; the street door is the south side (z = +D/2).
 */
import { POLICE_HQ_SLUG, policeHqPlan } from "@/components/game/policeHqInterior";
import { CITY_HALL_SLUG, cityHallPlan } from "@/components/game/cityHallInterior";
import { LOUNGE_BAR_SLUG, loungeBarPlan } from "@/components/game/loungeBarInterior";
import { CASINO_SLUG, casinoPlan } from "@/components/game/casinoInterior";
import { COURT_SLUG, courtPlan } from "@/components/game/courtInteriors";
import { HOSP_SLUG, hospitalPlan } from "@/components/game/hospitalInteriors";
import { Pl, addDeskNpcs, theatre, WOOD, DARK, LIGHT, GREEN, GOLD, BLUE, RED, GREY, SOFA, WHITE, BOOK, type UniPlan, type UBox, type BoxOpt } from "@/components/game/planKit";
export type { UniPlan };


/** Plans ------------------------------------------------------------------------------------------------------------- */
function library(): Pl {
  const p = new Pl(46, 32, "#c9bfa6", "#e9e3d0", GREEN);
  // north reading hall with stacks, a research room (east) and a computer lab (west)
  p.room(14, -15, 22.6, -3, "s", 18, 2.2, true); p.label(18.3, -15.6, "Research Room");
  p.room(-22.6, -15, -14, -3, "s", -18.3, 2.2, true); p.label(-18.3, -15.6, "Computer Lab");
  for (let i = 0; i < 4; i++) { p.pc(-20.8 + (i % 2) * 3.4, -12.5 + Math.floor(i / 2) * 3.2); }
  for (let i = 0; i < 4; i++) p.table(16 + (i % 2) * 4, -11.5 + Math.floor(i / 2) * 4.2, 2.2, "#7d5b3c");
  for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) p.shelf(-9 + i * 5.6 - (k % 2) * 0, -14 + k * 3.4, 3.4);
  p.label(-1, -15.6, "Stacks · Reference");
  for (let i = 0; i < 4; i++) { p.table(-8 + i * 5.4, 1.5, 2.6); p.stools(-8 + i * 5.4, 1.5, 1.6, 4); }
  for (let i = 0; i < 6; i++) p.desk(-20 + i * 1.9, 11.3, "#a98458", 1.5);
  for (const s of [-1, 1]) p.shelf(s * 22.7, 5, 6, BOOK, true);
  p.counter(0, 9, 6, "#5b4a35"); p.screen(0, -15.7, 5, "#1d4a60"); p.plant(-22, 14); p.plant(22, 14); p.plant(-4, -2.5);
  p.label(0, 8.3, "Circulation Desk"); p.label(-2, 3.2, "Reading Hall"); p.label(-18, 10, "Study Carrels");
  p.spot(0, 7.4, "📚", "Circulation desk", "Librarian: \"Borrow, return or renew here. Open ⭐ Things to do to study, do library research or work a shift.\"");
  p.spot(18.3, -9, "🔬", "Research room", "Journals, theses and databases. Library research earns Study skill.");
  p.spot(-18.3, -9, "💻", "Computer lab", "Twenty terminals for assignments and online submissions.");
  p.spot(-3, 4.2, "📖", "Reading hall", "Silence please. Students bend over textbooks.");
  p.spot(-14, 11.3, "🪑", "Study carrels", "A quiet carrel for focused study.");
  p.npc("Librarian Ngozi", 0, 9.7, "female", "#2f5d86"); p.npc("Student Ada", -4, 3.4, "female", "#8a4b8a"); p.npc("Student Bayo", 6, -1, "male", "#4b6a78"); p.npc("Library Assistant", 12, -1, "male", "#1d5a3a");
  return p;
}

function studentCentre(): Pl {
  const p = new Pl(46, 32, "#d6cdb5", "#efe8d6", "#e8802a");
  p.room(-22.6, -15, -13, -4, "s", -17.8, 2.2); p.label(-17.8, -15.6, "SUG Office");
  p.desk(-19, -12.5, "#6c4a30", 2.4); p.desk(-16, -8, "#6c4a30", 2); p.shelf(-22, -9, 5, BOOK, true); p.deco(-17.8, -14.7, 4.4, .1, 1.2, "#d9a441", 1.2, "#d9a441");
  p.room(13, -15, 22.6, -4, "s", 17.8, 2.2); p.label(17.8, -15.6, "Meeting Room 1"); p.table(17.8, -9.5, 5, "#7d5b3c");
  p.room(-1, -15, 11, -8, "s", 5, 2.2); p.label(5, -15.6, "Meeting Room 2"); p.table(5, -11.5, 4.4, "#7d5b3c");
  p.sofa(-9, -13, 3.4); p.sofa(-5, -13, 3.4); p.deco(-7, -9.6, 2, 1, .4, "#9a7048"); p.screen(-7, -14.8, 3.4); p.label(-7, -15.6, "Lounge");
  // cafeteria (centre), food court (east), store (west)
  for (const [x, z] of [[-8, -1], [-3, -1], [2, -1], [-8, 3.6], [-3, 3.6], [2, 3.6]] as [number, number][]) { p.table(x, z, 2.2, "#a98458"); p.stools(x, z, 1.7, 4); }
  p.counter(-5, -4.2, 14, "#b9582f"); p.deco(-5, -4.9, 14, .1, 1.4, "#e8802a", 1.8, "#e8802a"); p.label(-5, -5.4, "Campus Cafeteria");
  for (const [x, c, n] of [[10, "#d94b3d", "Suya & Grill"], [15, "#4d9a58", "Jollof Corner"], [20, "#c07a3b", "Snack Bar"]] as [number, string, string][]) { p.counter(x, 2, 3.8, c); p.label(x, 1, n); }
  for (let i = 0; i < 3; i++) { p.table(11 + i * 4.2, 7, 2, "#a98458"); p.stools(11 + i * 4.2, 7, 1.6, 4); }
  p.room(-22.6, 0, -15.5, 9, "e", 5, 2.2); p.label(-19, -.7, "Student Store"); for (const z of [2.5, 6]) p.shelf(-20.5, z, 3.4, "#a06d45", true); p.counter(-17, 7.6, 2.4);
  p.counter(-8, 11.2, 4, "#2f6f5a"); p.label(-8, 10.4, "Information Centre"); p.board(-12, 14.6, 4);
  p.box(14, 12.4, 2.6, 1.4, .8, "#2f6f5a"); p.deco(14, 12.4, 2.4, 1.2, .06, "#e8e8e8", .8); p.label(14, 11.4, "Table Tennis"); p.box(19.5, 12.4, 3, 1.6, .85, "#1f6f4a"); p.label(19.5, 11.4, "Pool Table");
  p.plant(-22, 14); p.plant(22, 14); p.plant(-12, -.5);
  p.spot(-5, -2.6, "🍲", "Cafeteria counter", "Hot jollof, plantain and cold zobo. The campus bukka is buzzing.", { uni: "sub" });
  p.spot(-17.8, -9.4, "🗳️", "SUG office", "Student Union Government: election notices, petitions and society sign-ups. Open ⭐ Things to do to take part in SUG business.");
  p.spot(15, 3.2, "🍢", "Food court", "Suya, jollof and puff-puff. Open ⭐ Things to do for meals and a stall shift.");
  p.spot(-19, 5, "🛍️", "Student store", "Stationery, hoodies, calculators and printing.");
  p.spot(-8, 9.8, "ℹ️", "Information centre", "Timetables, hostel allocation lists and lost property are handled here.");
  p.spot(17, 11, "🏓", "Recreation corner", "Table tennis and pool. Winner stays on.");
  p.npc("Cafeteria Lady", -5, -5.4, "female", "#e8802a"); p.npc("Suya Vendor", 10, 3.2, "male", "#d94b3d"); p.npc("SUG President", -17.8, -10.6, "male", "#1d5a3a"); p.npc("Info Desk", -8, 12.4, "female", "#2f6f5a"); p.npc("Student Chika", -3, 5.8, "female", "#8a4b8a");
  return p;
}

function auditorium(): Pl {
  const p = new Pl(52, 38, "#8c7a63", "#e8e0cc", "#1b3358");
  p.box(0, -15.5, 24, 5, .5, "#6c4a30", { blk: false }); p.box(0, -12.6, 14, 1, 1.1, "#4a301e"); p.screen(0, -17.8, 14, "#1b2f55"); p.deco(-12, -17.5, 3, .6, 2.4, "#7a1f1f", 0); p.deco(12, -17.5, 3, .6, 2.4, "#7a1f1f", 0);
  p.label(0, -18.4, "Convocation Stage");
  for (let r = 0; r < 9; r++) for (const s of [-1, 1]) { const rowW = 14 + r * .8; p.bench(s * (2.2 + rowW / 2), -8 + r * 2.1, rowW, r < 2 ? "#7a1f1f" : "#3a4a6a"); }
  p.deco(0, -2, 2.6, 17, .04, "#7a1f1f", 0);
  p.room(-25.6, -18, -19, -8, "e", -13, 2.2); p.label(-22.3, -18.6, "Green Room"); p.sofa(-23.5, -14, 3); p.table(-21.5, -10.5, 1.6);
  p.room(19, -18, 25.6, -8, "w", -13, 2.2); p.label(22.3, -18.6, "Backstage · AV Control"); p.lab(22.5, -14, 4, "#3a4a5a");
  p.label(0, 12.6, "Foyer"); p.counter(-10, 15, 7, "#5b4a35"); p.label(-10, 14.2, "Event Desk"); p.board(12, 17.4, 8); p.plant(-23, 16); p.plant(23, 16);
  p.spot(0, -10.8, "🎓", "Convocation stage", "Cap and gown ready. The Vice-Chancellor begins the matriculation oath.", { uni: "matric" });
  p.spot(-10, 13.8, "🎫", "Event desk", "Convocation passes, society events and guest-lecture tickets.");
  p.spot(12, 15.8, "📋", "Notice board", "Upcoming: matriculation, public lectures, SUG debate, graduation ceremony.");
  p.npc("Registrar", 0, -13.6, "male", "#1b3358"); p.npc("Usher Tola", -10, 16, "female", "#1d5a3a"); p.npc("Student Femi", 5, -2, "male", "#4b6a78"); p.npc("Protocol Officer", 14, 12, "male", "#2a3138");
  return p;
}

function lectureTheatre(name: string): Pl {
  const p = new Pl(38, 28, "#a58a6b", "#e3dccb", GREEN);
  p.box(0, -10.8, 12, 2.4, .35, "#6c4a30", { blk: false }); p.box(-3, -9.6, 1.4, .8, 1.1, "#4a301e"); p.board(0, -12.6, 14, true, "#f4f6f4"); p.screen(10, -12.5, 5); p.label(0, -13.4, name + " · Podium");
  theatre(p, -6.4, 8, 2.1, 17);
  p.room(-18.6, 9, -12, 13.5, "e", 11.2, 1.8); p.label(-15.3, 8.4, "Lecturers' Room"); p.desk(-16, 11.6); p.plant(17, 12); p.board(11, 13.7, 6);
  p.spot(-3, -8.4, "📚", "Lecturer's podium", "Prof. Eze: \"Today's lecture follows the syllabus. The CBT terminals open for exams.\"", { uni: "lectures" });
  p.spot(-15.3, 10.6, "👨‍🏫", "Lecturers' room", "Staff pigeon-holes and a kettle. Academic staff roles are on the ⭐ Things to do list.");
  p.npc("Prof. Eze", 0, -8.6, "male", "#6b4c32"); p.npc("Student Amaka", -6, 0, "female", "#3b6fa5"); p.npc("Student Tunde", 7, 2.4, "male", "#8a4b3a");
  return p;
}

type Fac = { title: string; depts: string[]; accent: string; kind: "eng" | "sci" | "arts" | "social" | "law" | "mgmt" | "med" };
function faculty(f: Fac): Pl {
  const p = new Pl(40, 28, "#cfc8b4", "#ebe5d3", f.accent);
  // two lecture rooms (north-west, north-centre), dean's suite (north-east), department offices along the east, specialised wing (west)
  p.room(-19.6, -13.4, -3, -2, "s", -11.3, 2.2); p.label(-11.3, -14, "Lecture Room 1"); theatre(p, -10.6, 3, 2.3, 7.4, 1.2, -11.3); p.board(-11.3, -13.1, 7);
  p.room(-3, -13.4, 7, -2, "s", 2, 2.2); p.label(2, -14, "Lecture Room 2"); theatre(p, -10.6, 3, 2.3, 4.2, 1.2, 2); p.board(2, -13.1, 6);
  p.room(7, -13.4, 19.6, -5, "s", 13.3, 2.2); p.label(13.3, -14, "Dean's Office"); p.desk(13.3, -10.2, "#5b4a35", 2.6); p.shelf(18.7, -9, 4, BOOK, true); p.sofa(10, -6.5, 2.4);
  const dz = [-.5, 3.4, 7.3]; f.depts.slice(0, 3).forEach((d, i) => { const z = dz[i]!; p.room(11.5, z - 1.7, 19.6, z + 1.7, "w", z, 1.6); p.desk(17.5, z, "#6c4a30", 1.8); p.label(15.6, z - 2, d); p.spot(14, z, "🏫", "Dept. of " + d, "Departmental office: course advisers, timetables and project supervisors for " + d + "."); p.npc("Dept. Secretary", 17.5, z + .9, i % 2 ? "male" : "female", f.accent); });
  // specialised wing
  if (f.kind === "sci" || f.kind === "eng") { p.room(-19.6, 0, -4, 9, "e", 4.5, 2); p.label(-12, -.7, f.kind === "sci" ? "Science Laboratory" : "Engineering Workshop"); for (let i = 0; i < 3; i++) p.lab(-15 + i * 3.8, 3 + (i % 2) * 3.2, 3, f.kind === "eng" ? "#c9d0d6" : "#dfe3dc"); p.spot(-12, 5, f.kind === "sci" ? "🧪" : "⚙️", f.kind === "sci" ? "Laboratory" : "Workshop", "Practical sessions: wear your lab coat. Open ⭐ Things to do to run a practical session.", { uni: "lectures" }); }
  if (f.kind === "arts") { p.room(-19.6, 0, -4, 9, "e", 4.5, 2); p.label(-12, -.7, "Studio & Gallery"); for (let i = 0; i < 3; i++) p.deco(-18.4, 1.5 + i * 2.6, .12, 1.8, 1.4, ["#c0553f", "#4a9bb8", "#d9a441"][i]!, 1.1); p.table(-10, 5, 2.4); p.spot(-12, 5, "🎭", "Studio & gallery", "Student paintings, a drama rehearsal corner and a language lab."); }
  if (f.kind === "social") { p.room(-19.6, 0, -4, 9, "e", 4.5, 2); p.label(-12, -.7, "Seminar Room"); p.table(-12, 4.5, 6, "#7d5b3c"); p.stools(-12, 4.5, 3.4, 8); p.spot(-12, 7.4, "🗣️", "Seminar room", "A debate on the economy is in progress."); }
  if (f.kind === "law") { p.box(-12, -.5, 8, 1.2, 1.1, "#4a301e"); p.box(-12, 2, 1.8, 1, 1, "#6c4a30"); p.label(-12, -1.8, "Moot Court"); for (const s of [-1, 1]) p.bench(-12 + s * 5, 6, 3.6); p.spot(-12, 4, "⚖️", "Moot court", "Law students argue a mock appeal before a practising judge.", { uni: "lectures" }); p.npc("Moot Judge", -12, -1.9, "male", "#1a1a1a"); }
  if (f.kind === "mgmt") { p.room(-19.6, 0, -4, 9, "e", 4.5, 2); p.label(-12, -.7, "Trading Room"); for (let i = 0; i < 4; i++) p.pc(-16 + (i % 2) * 6, 2.4 + Math.floor(i / 2) * 3.4); p.screen(-12, -.3, 8, "#2d7f56"); p.spot(-12, 5.2, "📈", "Trading room", "Live market screens: students run a simulated portfolio.", { uni: "lectures" }); }
  if (f.kind === "med") { p.room(-19.6, 0, -4, 9, "e", 4.5, 2, true); p.label(-12, -.7, "Simulation Ward"); for (let i = 0; i < 4; i++) p.bed(-17.4 + i * 2.8, 3.8); p.lab(-9, 7.3, 3, "#e6f1ee"); p.spot(-12, 6.6, "🩺", "Simulation ward", "Mannequin patients for clinical practice.", { uni: "lectures" }); p.npc("Clinical Instructor", -9, 5.6, "female", "#2fa05a"); }
  // common: reception + atrium
  p.counter(0, 8.6, 6, "#5b4a35"); p.label(0, 7.8, "Faculty Reception"); p.board(-12, 13.7, 7); p.plant(-18.5, 12.8); p.plant(18.5, 12.8); for (const x of [-8, 8]) p.sofa(x, 12.2, 3.2, "#4b6a78");
  p.spot(0, 7.3, "💁", "Faculty reception", "Reception: lecture timetables, course registration and exam seat numbers.");
  p.spot(-11, -8.4, "📚", "Lecture room 1", "A lecture is under way. Take notes and attend for credit.", { uni: "lectures" });
  p.spot(2, -8.4, "📝", "Lecture room 2", "Tutorials and CBT exam sessions run here.", { uni: "lectures" });
  p.spot(13.3, -8.4, "🎓", "Dean's office", "The Dean: \"Choose your major, pay your tuition and register your courses.\"", { uni: "admissions" });
  p.npc("Receptionist", 0, 9.5, "female", "#4a6a7a"); p.npc("The Dean", 13.3, -11.2, "male", "#2a3138"); p.npc("Lecturer", -11, -11.8, "female", "#6b4c32"); p.npc("Student", 4, 4.5, "male", "#4b6a78");
  return p;
}

function research(): Pl {
  const p = new Pl(44, 30, "#cdd3d0", "#eef1ee", "#3b7898");
  for (let i = 0; i < 3; i++) { const x0 = -21.6 + i * 14.4; p.room(x0, -14.4, x0 + 13.6, -3, "s", x0 + 6.8, 2.2, true); p.label(x0 + 6.8, -15, ["Physics & Materials Lab", "Chemistry Lab", "Biotech Lab"][i]!); for (let k = 0; k < 3; k++) p.lab(x0 + 3 + k * 3.8, -10.4 + (k % 2) * 3.6, 3, i === 1 ? "#dfe9e4" : "#dfe3dc"); p.spot(x0 + 6.8, -6, ["⚛️", "🧪", "🧬"][i]!, ["Physics lab", "Chemistry lab", "Biotech lab"][i]!, "Practical lab session: record readings, write up the report. Open ⭐ Things to do for lab practicals.", { uni: "lectures" }); }
  p.room(14.4, -2, 21.6, 6, "w", 1.5, 2); p.label(18, -2.6, "Server Room"); for (let i = 0; i < 3; i++) p.box(19.6, -.6 + i * 2.3, .9, 1.1, 2.1, "#222a30", { glow: "#2d7f56" } as BoxOpt);
  for (let i = 0; i < 6; i++) { p.desk(-18 + (i % 3) * 5.2, 1 + Math.floor(i / 3) * 4.6, "#d8d6cf", 2); p.deco(-18 + (i % 3) * 5.2, .5 + Math.floor(i / 3) * 4.6, .7, .08, .5, "#10222c", .78, "#2d6f8a"); }
  p.label(-10, -1.6, "Innovation Incubator"); p.sofa(-4, 8.8, 3.6, "#e8802a"); p.sofa(2, 8.8, 3.6, "#e8802a"); p.table(-4, 5, 3); p.screen(-4, 10.7, 5, "#2d4a8a");
  p.counter(8, 11.6, 5, "#4a5a6a"); p.label(8, 10.8, "Reception"); p.plant(-20, 12.5); p.plant(20, 12.5);
  p.spot(-10, 6.2, "💡", "Innovation incubator", "Student start-ups pitch ideas on whiteboards. Open ⭐ Things to do to join a research project.");
  p.spot(8, 10.2, "💁", "Reception", "Visitors sign in; lab access is by badge.");
  p.spot(18, 2.8, "🖥️", "Server room", "Racks hum quietly. Only IT staff may touch the racks.");
  p.npc("Lab Technician", -14.8, -7, "male", "#f4f7f6"); p.npc("Dr. Adeyemi", -.4, -7.4, "female", "#f4f7f6"); p.npc("Research Assistant", 8, 8.8, "female", "#3b7898"); p.npc("Incubator Mentor", -10, 3, "male", "#e8802a");
  return p;
}

function gymnasium(): Pl {
  const p = new Pl(38, 26, "#3a3f45", "#d8dde0", "#e8502f");
  p.floorTint(-8, -2, 20, 17, "#2d3a30");
  for (let i = 0; i < 4; i++) { p.box(-18 + i * 3.4, -11.8, 1.3, 2.4, 1.4, "#444b52"); p.deco(-18 + i * 3.4, -10.4, .2, .2, .9, "#c9cdd1", 0); }
  p.label(-12, -13.4, "Treadmills & Cardio");
  for (let i = 0; i < 4; i++) { p.box(2 + i * 3.6, -11.8, 2.2, 1.6, 1.0, "#2f3a44"); p.deco(2 + i * 3.6, -11.8, 2.2, .3, .3, "#c9cdd1", 1.0); } p.label(8, -13.4, "Weights Rack");
  for (let i = 0; i < 3; i++) { p.box(-18 + i * 4, -3.5, 2.4, 2.4, 1.0, "#4a1c1c"); p.box(-18 + i * 4, -3.5 + 3, .4, .4, 1.8, "#c0453a"); } p.label(-14, -6.6, "Weight Stations");
  for (let i = 0; i < 3; i++) p.box(14 + i * 1.6, -2, .6, .6, 1.7, "#c0453a"); p.label(16, -4.4, "Boxing Bags");
  p.deco(-4, 3.5, 12, 7, .06, "#3f6a8a", 0); p.label(-4, .6, "Yoga & Mat Zone");
  p.room(10, 0, 18.6, 8, "w", 5.5, 2); p.label(14.3, -.6, "Sauna & Showers"); p.box(15, 3, 5, 1.2, .8, "#8a5a2f"); p.box(15, 6, 5, 1.2, .8, "#8a5a2f");
  p.room(-18.6, 7, -9, 12.4, "e", 9.5, 2); p.label(-13.8, 6.4, "Locker Room"); for (let i = 0; i < 3; i++) p.locker(-13.8, 7.5 + i * 1.6, 8);
  p.counter(2, 10.8, 5, "#2f4f66"); p.label(2, 10, "Front Desk");
  p.spot(-14, -9.2, "🏃", "Cardio floor", "Treadmills and bikes: steady cardio builds stamina. Open ⭐ Things to do to train.");
  p.spot(6, -9.4, "🏋️", "Weights rack", "Barbells and plates. Time your reps for strength.");
  p.spot(16, -1, "🥊", "Boxing bags", "Hit the bag on the beat.");
  p.spot(14.3, 3.6, "🧖", "Sauna & showers", "Relax, clean up and recover.");
  p.spot(2, 9.3, "💁", "Front desk", "Membership, towels and bottled water.");
  p.npc("Trainer Kola", -6, 0, "male", "#ff7a1a"); p.npc("Front Desk", 2, 12, "female", "#2f4f66"); p.npc("Gym Student", -14, -8, "female", "#8a4b8a");
  return p;
}

function sportsHall(): Pl {
  const p = new Pl(48, 34, "#b98f58", "#e3ddc9", "#2f6fbf");
  p.floorTint(0, -1, 30, 18, "#c59a5f"); p.deco(0, -1, 30, .18, .02, "#fff", 0); p.deco(0, -1, .18, 18, .02, "#fff", .01); p.deco(0, -10, 30, .12, .02, "#fff", .01); p.deco(0, 8, 30, .12, .02, "#fff", .01); p.deco(-15, -1, .12, 18, .02, "#fff", .01); p.deco(15, -1, .12, 18, .02, "#fff", .01);
  for (const s of [-1, 1]) { p.box(s * 16.4, -1, .2, .2, 3.4, "#8b939a"); p.deco(s * 15.6, -1, 1.6, .1, 1.1, "#ffffff", 3.0); }
  p.deco(0, -1, .08, 18, 1.0, "#e8e8e8", 0, undefined); p.label(0, -11.4, "Main Court · Basketball / Volleyball");
  for (const s of [-1, 1]) for (let r = 0; r < 4; r++) p.box(s * (20.2 + r * 1.1), -1, 1.1, 20, .45 + r * .45, r % 2 ? "#8aa0b8" : "#cfd5d9");
  p.label(-22, -12, "Home Stand"); p.label(22, -12, "Away Stand");
  p.room(-23.6, 9, -14, 16.4, "e", 12.7, 2); p.label(-18.8, 8.4, "Home Changing Room"); for (let i = 0; i < 3; i++) p.locker(-18.8, 10 + i * 1.6, 8);
  p.room(14, 9, 23.6, 16.4, "w", 12.7, 2); p.label(18.8, 8.4, "Away Changing Room"); for (let i = 0; i < 3; i++) p.locker(18.8, 10 + i * 1.6, 8);
  p.room(-8, 11, 8, 16.4, "s", 0, 2.4); p.label(0, 10.4, "Sports Office"); p.desk(-4, 13.5, "#6c4a30", 2.2); p.desk(4, 13.5, "#6c4a30", 2.2); p.board(0, 16.2, 8);
  p.screen(0, -16.6, 6, "#1d4a60"); p.label(0, -16.8, "Scoreboard");
  p.spot(0, -1, "🏀", "Main court", "Inter-faculty matches are played here. Open ⭐ Things to do to join a sports competition.");
  p.spot(0, 12.6, "📋", "Sports office", "Fixtures, team sheets and equipment booking.");
  p.spot(-18.8, 12.6, "👕", "Home changing room", "Lockers, boots and bibs.");
  p.npc("Sports Director", 0, 14.3, "male", "#2f6fbf"); p.npc("Referee", -4, 3, "male", "#111"); p.npc("Student Athlete", 8, -4, "female", "#e8502f"); p.npc("Steward", 6, 8, "female", "#ff7a1a");
  return p;
}

function pavilion(): Pl {
  const p = new Pl(52, 24, "#c9c2ae", "#e8e2d0", GREEN);
  p.room(-25.6, -11.4, -14, -2, "s", -19.8, 2.2); p.label(-19.8, -12, "Sports Administration"); p.desk(-22, -8.4, "#6c4a30", 2.4); p.desk(-18, -5, "#6c4a30", 2); p.shelf(-25, -6, 5, BOOK, true);
  p.room(-14, -11.4, -4, -2, "s", -9, 2.2); p.label(-9, -12, "Team Meeting Room"); p.table(-9, -7, 5, "#7d5b3c");
  p.room(-4, -11.4, 6, -2, "s", 1, 2.2, true); p.label(1, -12, "Medical Room"); p.bed(-1.5, -8); p.bed(2, -8); p.lab(4.2, -4.4, 2.2, "#e6f1ee");
  p.room(6, -11.4, 16, -2, "s", 11, 2.2); p.label(11, -12, "Trophy Room"); for (let i = 0; i < 3; i++) p.box(9 + i * 2.4, -9.4, 1.6, .8, 1.5, "#5b4a35"), p.deco(9 + i * 2.4, -9.4, .5, .5, .6, GOLD, 1.5, GOLD);
  p.room(16, -11.4, 25.6, -2, "s", 20.8, 2.2); p.label(20.8, -12, "Changing Rooms"); for (let i = 0; i < 3; i++) p.locker(20.8, -10.2 + i * 1.5, 8); p.bench(20.8, -4.2, 6);
  p.label(0, 2, "Stand-side Lounge"); for (let i = 0; i < 4; i++) p.sofa(-12 + i * 8, 5, 3.6, "#3f6b5c"); for (let i = 0; i < 3; i++) p.table(-8 + i * 8, 1, 2);
  p.deco(0, 11.6, 50, .3, 2.6, "#8fc3d0", 0.6); p.label(0, 10.6, "Pitch-side windows");
  p.spot(-19.8, -6.6, "📋", "Sports administration", "Fixtures, team registration and inter-faculty competition sign-ups.");
  p.spot(1, -6.8, "🩹", "Medical room", "The physio tapes an ankle and checks injuries.");
  p.spot(11, -6, "🏆", "Trophy room", "Cups and shields from inter-faculty tournaments.");
  p.spot(20.8, -6.6, "👕", "Changing rooms", "Kit, showers and lockers.");
  p.spot(0, 7.2, "⚽", "Stand-side lounge", "Watch the pitch through the glass. Match days get loud.");
  p.npc("Sports Secretary", -22, -9.4, "female", "#1d5a3a"); p.npc("Physio", 0, -9.4, "male", "#f4f7f6"); p.npc("Coach Bako", 0, 4, "male", "#ff7a1a");
  return p;
}

function hostel(female: boolean): Pl {
  const p = new Pl(46, 32, female ? "#d6c9bc" : "#cdc7b2", female ? "#f0e1d4" : "#e9dfc4", female ? "#c98a8a" : "#6d8a73");
  const fill = (x0: number, z0: number, z1: number, door: "n" | "s", k: number) => {
    const cz = (z0 + z1) / 2, cx = x0 + 4.4; p.bed(x0 + 1.4, cz + (door === "s" ? -.6 : .6)); p.bed(x0 + 7.4, cz + (door === "s" ? -.6 : .6)); p.desk(cx, door === "s" ? z0 + 1 : z1 - 1, "#a98458", 1.6); p.label(cx, z0 - .5, `Room ${k}`);
  };
  for (let i = 0; i < 5; i++) {
    const x0 = -22.6 + i * 9, base = female ? 20 : 10;
    p.room(x0, -15, x0 + 8.8, -6.8, "s", x0 + 4.4, 1.6); fill(x0, -15, -6.8, "s", base + i);
    if (i !== 2) { p.room(x0, 9, x0 + 8.8, 15.4, "n", x0 + 4.4, 1.6); fill(x0, 9, 15.4, "n", base + 5 + i); }
  }
  p.counter(0, 3.5, 8, "#5b4a35"); p.label(0, 2.6, "Hostel Reception"); p.deco(0, -3, 40, 5.2, .02, "#8d8a80", 0);
  p.sofa(-14, 3, 3.4); p.sofa(14, 3, 3.4); p.board(-18, 15.6, 6); p.plant(-22, 4); p.plant(22, 4);
  p.label(0, -3, "Corridor · Residents' rooms above");
  p.spot(0, 2.1, "🛎️", "Hostel desk", `Hostel warden: room allocation, visitor register and keys. ${female ? "Female" : "Male"} wing, ground floor; upper floors are residents' rooms.`);
  p.spot(-13, 12, "🛏️", "Your room", "Your bed and desk. Rest here to recover energy.");
  p.spot(14, 3, "🛋️", "Corridor lounge", "Residents chat about lectures and rent.");
  p.npc("Hostel Warden", 0, 4.6, female ? "female" : "male", "#4a6a7a"); p.npc("Resident", -10, -3, female ? "female" : "male", female ? "#c98a8a" : "#6d8a73"); p.npc("Resident", 12, -3, female ? "female" : "male", "#3b6fa5");
  return p;
}

function hostelReception(): Pl {
  const p = new Pl(40, 28, "#d9d2bd", "#efe8d6", "#3f8f78");
  p.counter(0, -4, 7, "#5b4a35"); p.label(0, -5, "Reception"); p.deco(0, -6.8, 5, .1, 1.2, GOLD, 1.4, GOLD);
  p.room(-18.6, -12.4, -8, -6.4, "s", -13.3, 2, true); p.label(-13.3, -13, "Security Desk"); p.desk(-13.3, -9.4, "#2f3a40", 2.4); p.screen(-13.3, -12.2, 3.4, "#2a3a2a");
  p.room(8, -12.4, 18.6, -6.4, "s", 13.3, 2); p.label(13.3, -13, "Mail & Parcels"); for (let i = 0; i < 3; i++) p.shelf(13.3 - 3 + i * 3, -11.6, 2.6);
  p.room(-19.6, 0, -8, 9.4, "e", 4.7, 2); p.label(-13.8, -.6, "Common Room · TV"); p.sofa(-13.8, 4, 4); p.sofa(-13.8, 7.4, 4); p.deco(-13.8, 1.8, 2, 1, .4, "#9a7048"); p.screen(-19.4, 4.5, 3, "#183a57");
  p.room(8, 0, 19.6, 9.4, "w", 4.7, 2); p.label(13.8, -.6, "Game & Recreation Room"); p.box(14, 3.6, 3, 1.6, .85, "#2f6f5a"); p.box(14, 7, 3, 1.6, .85, "#1f6f4a"); p.table(17.5, 4, 1.6);
  p.room(-8, 2, 8, 9.4, "s", 0, 2.4); p.label(0, 1.4, "Laundry"); for (let i = 0; i < 4; i++) p.box(-6 + i * 2.4, 4, 1.6, 1.2, 1.1, "#dfe3e6"), p.deco(-6 + i * 2.4, 4.6, .9, .1, .9, "#7aa7bd", .1); p.table(3, 7, 2.2, "#a98458");
  p.board(-12, 13.6, 6); p.plant(-18, 12); p.plant(18, 12);
  p.spot(0, -2.5, "🛎️", "Reception", "Check in, collect keys, report faults or book the common room.");
  p.spot(-13.3, -8.6, "💂", "Security desk", "Security logs every visitor. Open ⭐ Things to do for a security shift.");
  p.spot(-13.8, 4.4, "📺", "Common room", "The TV is on the match. Residents argue about tactics.");
  p.spot(13.8, 5.4, "🎮", "Recreation room", "Table football and board games.");
  p.spot(0, 5.4, "🧺", "Laundry", "Washers hum; the dryer smells of soap.");
  p.npc("Receptionist", 0, -5.4, "female", "#3f8f78"); p.npc("Security Guard", -13.3, -10.4, "male", "#2a3138"); p.npc("Resident", -14, 5.6, "female", "#8a4b8a"); p.npc("Resident", 14, 6, "male", "#4b6a78");
  return p;
}

function maintenance(): Pl {
  const p = new Pl(32, 22, "#9a9d9e", "#dcd6c2", "#e8a02f");
  for (let i = 0; i < 3; i++) p.box(-9 + i * 5, -8, 3.6, 1.4, 1.0, "#8a5a2f"), p.deco(-9 + i * 5, -8, 3.2, 1, .1, "#5b6e7c", 1.0);
  p.label(-4, -9.6, "Workshop"); p.room(8, -10.4, 15.6, -3, "s", 11.8, 2); p.label(11.8, -11, "Electrical Room"); for (let i = 0; i < 3; i++) p.box(14.4, -9 + i * 2, .8, 1.2, 2.2, "#3a4a5a", { glow: "#e8a02f" });
  for (let i = 0; i < 4; i++) p.shelf(-13.6, -3 + i * 3, 3.2, "#7a7f84", true); p.label(-13, -5, "Stores");
  p.desk(4, 5, "#6c4a30", 2.4); p.desk(8, 5, "#6c4a30", 2.4); p.board(0, 10.6, 6); p.label(6, 3.8, "Estates Office");
  p.box(-4, 4, 3, 1.6, .5, "#e8a02f"); p.label(-4, 2.8, "Utility cart");
  p.spot(-4, -6, "🔧", "Workshop", "Technicians repair benches, doors and lights across the campus.");
  p.spot(6, 3.6, "📞", "Estates office", "Report a broken light or leaking tap. Open ⭐ Things to do for a campus works shift.");
  p.npc("Estates Officer", 6, 6.4, "male", "#e8a02f"); p.npc("Technician", -4, -6.4, "male", "#2a3138");
  return p;
}

const BUILD: Record<string, () => Pl> = {
  library, "student-centre": studentCentre, auditorium, "lecture-a": () => lectureTheatre("Lecture Theatre A"), "lecture-b": () => lectureTheatre("Lecture Theatre B"), research,
  engineering: () => faculty({ title: "Engineering", depts: ["Civil Engineering", "Mechanical Engineering", "Electrical & Computer Eng."], accent: "#3b7898", kind: "eng" }),
  sciences: () => faculty({ title: "Sciences", depts: ["Physics", "Chemistry", "Biology & Maths"], accent: "#2f8a5a", kind: "sci" }),
  arts: () => faculty({ title: "Arts", depts: ["Languages", "History", "Philosophy"], accent: "#b0702f", kind: "arts" }),
  social: () => faculty({ title: "Social Sciences", depts: ["Economics", "Political Science", "Sociology & Psychology"], accent: "#7a5aa8", kind: "social" }),
  law: () => faculty({ title: "Law", depts: ["Public Law", "Private Law", "Jurisprudence"], accent: "#5a3b24", kind: "law" }),
  management: () => faculty({ title: "Management", depts: ["Business Admin", "Accounting", "Banking & Marketing"], accent: "#2f5d86", kind: "mgmt" }),
  medicine: () => faculty({ title: "Medicine", depts: ["Anatomy", "Nursing", "Public Health"], accent: "#2fa05a", kind: "med" }),
  "sports-hall": sportsHall, gym: gymnasium, "sports-pavilion": pavilion, "male-hostel": () => hostel(false), "female-hostel": () => hostel(true), "hostel-reception": hostelReception, maintenance,
};

const cache = new Map<string, UniPlan>();
export const isUniPartSlug = (slug: string) => slug === OASIS_INTERIOR_SLUG || slug === OASIS_TOWER_SLUG || slug === COURT_SLUG || slug === POLICE_HQ_SLUG || slug === CITY_HALL_SLUG || slug === LOUNGE_BAR_SLUG || slug === CASINO_SLUG || slug === AIRPORT_SLUG || slug === POLLING_SLUG || slug === HOSP_SLUG || (slug.startsWith(UNI_SLUG_PREFIX) && !!BUILD[slug.slice(UNI_SLUG_PREFIX.length)]) || marketKind(slug) !== null;
export function uniStart(plan: UniPlan): [number, number] {
  for (let z = plan.d / 2 - 1.2; z > -plan.d / 2; z -= .5) for (const x of [0, 1, -1, 2, -2, 3, -3, 4, -4]) if (!plan.blocks.some(([cx, cz, hw, hd]) => Math.abs(x - cx) < hw + .6 && Math.abs(z - cz) < hd + .6)) return [x, z];
  return [0, plan.d / 2 - 1.5];
}
export function uniPlan(slug: string): UniPlan | null {
  if (slug === OASIS_INTERIOR_SLUG) return oasisPlan();
  if (slug === OASIS_TOWER_SLUG) return oasisTowerPlan();
  if (slug === POLICE_HQ_SLUG) return policeHqPlan();
  if (slug === CITY_HALL_SLUG) return cityHallPlan();
  if (slug === LOUNGE_BAR_SLUG) return loungeBarPlan();
  if (slug === CASINO_SLUG) return casinoPlan();
  if (slug === AIRPORT_SLUG) return airportPlan();
  if (slug === POLLING_SLUG) return pollingPlan();
  { const mkk = marketKind(slug); if (mkk) return marketPlan(mkk); }
  if (slug === COURT_SLUG) return addDeskNpcs(courtPlan());
  if (slug === HOSP_SLUG) return addDeskNpcs(hospitalPlan());
  const id = slug.slice(UNI_SLUG_PREFIX.length), hit = cache.get(id);
  if (hit) return hit;
  const b = BUILD[id]; if (!b) return null;
  const p = b(); const out: UniPlan = { w: p.w, d: p.d, floor: p.floor, wall: p.wall, accent: p.accent, boxes: p.boxes, walls: p.walls, blocks: p.blocks, spots: p.spots, staff: p.staff, labels: p.labels, floors: p.floors, locks: p.locks };
  cache.set(id, addDeskNpcs(out)); return out;
}

const Bx = ({ b, h }: { b: UBox; h?: number }) => <mesh position={[b.x, (b.y ?? 0) + (h ?? b.h) / 2, b.z]} castShadow receiveShadow><boxGeometry args={[b.w, h ?? b.h, b.d]} /><meshStandardMaterial color={b.c} roughness={.72} {...(b.glow ? { emissive: b.glow, emissiveIntensity: .8 } : {})} {...(b.o ? { transparent: true, opacity: b.o } : {})} /></mesh>;


/** Furniture boxes grouped by material into InstancedMeshes: one draw call per colour instead of one mesh per box. */
function InstBoxes({ boxes, night }: { boxes: UBox[]; night: boolean }) {
  const groups = useMemo(() => { const m = new Map<string, UBox[]>(); for (const b of boxes) { const k = `${b.c}|${b.glow ?? ""}|${b.o ?? ""}`; (m.get(k) ?? m.set(k, []).get(k)!).push(b); } return [...m.values()]; }, [boxes]);
  return <>{groups.map((g, i) => <InstGroup key={i} g={g} night={night} />)}</>;
}
function InstGroup({ g, night }: { g: UBox[]; night: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current; if (!m) return; const o = new THREE.Object3D();
    g.forEach((b, i) => { o.position.set(b.x, (b.y ?? 0) + b.h / 2, b.z); o.scale.set(b.w, b.h, b.d); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere();
  }, [g]);
  const b0 = g[0]!;
  return <instancedMesh ref={ref} args={[undefined, undefined, g.length]} castShadow={false} receiveShadow frustumCulled={false}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color={b0.c} roughness={.72} {...(b0.glow ? { emissive: b0.glow, emissiveIntensity: night ? 1.5 : .8 } : {})} {...(b0.o ? { transparent: true, opacity: b0.o } : {})} /></instancedMesh>;
}
/** Keeps only the labels and icons near the camera mounted: hundreds of DOM overlays are too heavy for phones. */
function useNearCamera(on: boolean, r: number) {
  const [cell, setCell] = useState<[number, number]>([1e6, 1e6]);
  useFrame(({ camera }) => { if (!on) return; const cx = Math.round(camera.position.x / 4), cz = Math.round(camera.position.z / 4); setCell(p => p[0] === cx && p[1] === cz ? p : [cx, cz]); });
  return (x: number, z: number) => !on || Math.hypot(x - cell[0] * 4, z - cell[1] * 4) < r;
}

export function UniInteriorRoom({ plan: fullPlan, title, overview, onFloorClick, band }: { plan: UniPlan; title: string; overview: boolean; onFloorClick: (x: number, z: number) => void; band?: [number, number] | null }) {
  /** Multi-floor plans: only the floor the player is on is drawn, so other floors never show through. */
  const plan = useMemo(() => { if (!band) return fullPlan; const [a, b] = band, i = (z: number) => z >= a && z <= b; return { ...fullPlan, boxes: fullPlan.boxes.filter(x => i(x.z)), walls: fullPlan.walls.filter(x => i(x.z)), floors: fullPlan.floors.filter(x => i(x.z)), labels: fullPlan.labels.filter(x => i(x.z)), spots: fullPlan.spots.filter(x => i(x.z)), staff: fullPlan.staff.filter(x => i(x.z)), locks: (fullPlan.locks ?? []).filter(x => i(x.z)) } as UniPlan; }, [fullPlan, band?.[0], band?.[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  const [hour, setHour] = useState(() => lagosHour());
  useFrame(({ clock }) => { if (Math.floor(clock.elapsedTime) % 30 === 0) { const h = Math.floor(lagosHour()); setHour(p => Math.floor(p) === h ? p : lagosHour()); } });
  const night = hour < 6 || hour >= 19;
  const near = useNearCamera(plan.labels.length + plan.spots.length > 70, 26), zonesNow = useCourtZones();
  const ed = useEditor();
  useEffect(() => { setBuilding(title); void loadFurn(title); return () => setBuilding(null); }, [title]);
  const ovs = ed.furn[title];
  const boxes = useMemo(() => !ovs ? plan.boxes : plan.boxes.map((b, i) => { const o = ovs["b" + i]; if (!o) return b; const q = Math.round(o.rot) % 2 !== 0; return { ...b, x: o.x, z: o.z, ...(q ? { w: b.d, d: b.w } : {}) }; }), [plan.boxes, ovs]);
  const pick = (i: number) => (e: ThreeEvent<MouseEvent>) => { if (!ed.admin || !ed.furnMode) return; e.stopPropagation(); const b = boxes[i]!, o = ovs?.["b" + i]; selectFurn({ building: title, idx: i, x: b.x, z: b.z, rot: o?.rot ?? 0, w: b.w, d: b.d }); };
  const { w, d } = plan, floor = (e: ThreeEvent<MouseEvent>) => onFloorClick(e.point.x, e.point.z), wh = overview ? 1.5 : 6;
  const wallMat = <meshStandardMaterial color={plan.wall} roughness={.8} />;
  return <>
    <mesh position={[0, -.05, band ? (band[0] + band[1]) / 2 : 0]} onClick={floor} receiveShadow><boxGeometry args={[w, .1, band ? band[1] - band[0] : d]} /><meshStandardMaterial color={plan.floor} roughness={.9} /></mesh>
    {plan.floors.map((f, i) => <mesh key={"f" + i} position={[f.x, .012 + i * .004, f.z]}><boxGeometry args={[f.w, .02, f.d]} /><meshStandardMaterial color={f.c} roughness={.9} /></mesh>)}
    <mesh position={[0, wh / 2, -d / 2 - .15]} castShadow><boxGeometry args={[w + .6, wh, .3]} />{wallMat}</mesh>
    <mesh position={[-w / 2 - .15, wh / 2, 0]} castShadow><boxGeometry args={[.3, wh, d]} />{wallMat}</mesh>
    <mesh position={[w / 2 + .15, wh / 2, 0]} castShadow><boxGeometry args={[.3, wh, d]} />{wallMat}</mesh>
    <mesh position={[0, .4, -d / 2 + .02]}><boxGeometry args={[w, .8, .06]} /><meshStandardMaterial color={plan.accent} /></mesh>
    {!overview && Array.from({ length: Math.max(2, Math.floor(w / 9)) }, (_, i) => { const n = Math.max(2, Math.floor(w / 9)); return <mesh key={"w" + i} position={[-w / 2 + (i + .5) * w / n, 3.6, -d / 2 + .02]}><boxGeometry args={[Math.min(5, w / n - 2), 1.6, .05]} /><meshStandardMaterial color={night ? "#1b2a44" : "#9fd0e0"} emissive={night ? "#22365e" : "#9fd0e0"} emissiveIntensity={night ? .25 : .35} /></mesh>; })}
    {plan.walls.map((x, i) => <Bx key={"wl" + i} b={x} h={overview ? 1 : x.h} />)}
    {ed.furnMode ? boxes.map((x, i) => <group key={"e" + i} onClick={pick(i)}><Bx b={x} />{ed.sel?.idx === i && <mesh position={[x.x, (x.y ?? 0) + x.h + .05, x.z]}><boxGeometry args={[x.w + .2, .1, x.d + .2]} /><meshBasicMaterial color="#fbbf24" /></mesh>}</group>) : boxes.length > 80 ? <InstBoxes boxes={boxes} night={night} /> : boxes.map((x, i) => <Bx key={"b" + i} b={x} />)}
    {(plan.locks ?? []).filter(l => !zonesNow.has(l.zone) && l.zone !== "public").map((l, i) => <mesh key={"lk" + i} position={[l.x, 1.5, l.z]}><boxGeometry args={[Math.max(.1, l.hx * 2), 3, Math.max(.1, l.hz * 2)]} /><meshStandardMaterial color="#cc3333" transparent opacity={.28} depthWrite={false} /></mesh>)}
    {!overview && <mesh position={[0, 6.1, 0]}><boxGeometry args={[w, .2, d]} /><meshStandardMaterial color="#eef0e8" /></mesh>}
    {!overview && Array.from({ length: Math.floor(w / 10) * Math.floor(d / 9) }, (_, i) => { const nx = Math.floor(w / 10), x = -w / 2 + (i % nx + .5) * w / nx, z = -d / 2 + (Math.floor(i / nx) + .5) * d / Math.floor(d / 9); return <mesh key={"l" + i} position={[x, 5.95, z]}><boxGeometry args={[3, .1, 1.2]} /><meshStandardMaterial color="#fff6d8" emissive="#f3d27a" emissiveIntensity={night ? 1.8 : 1.1} /></mesh>; })}
    <Html position={[0, overview ? 1.8 : 4.9, -d / 2 + .4]} center distanceFactor={16} zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}><div style={{ whiteSpace: "nowrap", background: "rgba(14,50,34,.9)", color: "#f2d98a", font: "900 13px system-ui", padding: "3px 12px", borderRadius: 10, letterSpacing: ".06em", border: "1px solid #c9a64b" }}>{title.toUpperCase()}</div></Html>
    {plan.labels.filter(l => near(l.x, l.z)).map((l, i) => <Html key={"lb" + i} position={[l.x, 3.2, l.z]} center distanceFactor={14} zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}><div style={{ whiteSpace: "nowrap", background: "rgba(16,24,22,.78)", color: "#f2e7b8", font: "800 10px system-ui", padding: "2px 6px", borderRadius: 7 }}>{l.text}</div></Html>)}
    {plan.spots.filter(s => near(s.x, s.z)).map((s, i) => <Html key={"sp" + i} position={[s.x, 1.7, s.z]} center distanceFactor={14} zIndexRange={[4, 0]} style={{ pointerEvents: "none" }}><div style={{ fontSize: 20, filter: "drop-shadow(0 2px 3px rgba(0,0,0,.6))" }}>{s.icon}</div></Html>)}
    <mesh position={[0, .03, d / 2 - .3]}><boxGeometry args={[3, .05, .5]} /><meshStandardMaterial color="#d6b76e" /></mesh>
    <Html position={[0, .2, d / 2 - .8]} center distanceFactor={14} zIndexRange={[4, 0]} style={{ pointerEvents: "none" }}><div style={{ whiteSpace: "nowrap", color: "#fff", font: "800 10px system-ui", background: "rgba(0,0,0,.55)", padding: "1px 6px", borderRadius: 6 }}>EXIT ↓</div></Html>
  </>;
}
