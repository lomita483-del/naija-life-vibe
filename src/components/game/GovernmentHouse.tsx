import { useEffect, useRef, useState, type ReactNode } from "react";
import { rp } from "@/lib/civic";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { TexturedFloor, skinFor } from "@/components/game/RoomDressing";
import type { InteriorSpot, InteriorStaff } from "@/components/game/MichaelCityInteriorRoom";

/**
 * GOVERNMENT HOUSE (Oasis City): a two-storey public building. Ground floor: entrance lobby with security checkpoint, grand atrium,
 * reception, town hall, six public/staff offices in the west wing and five ministries + conference room in the east wing.
 * Upper floor (reached by the glass lift): gallery + balconies over the atrium, the Governor's suite,
 * and the executive / administrative offices. Collision is level-aware; restricted rooms lock their door for players without the office/role.
 * Local coordinates: x east, z south, entrance at z=+17. Ground y=0, upper floor y=U.
 */
export const GOV_SLUG = "michael-government";
export const U = 4.4;
const STEP = 29 / 6, GW = 2.2, HT = .15;
type Rect = [number, number, number, number]; // cx, cz, half w, half d
type Lv = 0 | 1;
export type GovAction = "petition" | "inbox" | "jobs" | "announce" | "audience" | "lift" | "exit" | "meeting";
export type GovAccess = { offices: string[]; role: string | null; is_admin: boolean };
type Rule = null | { off?: string[]; role?: string[]; exec?: boolean; staff?: boolean };
type Kind = "office" | "ministry" | "admin" | "meeting" | "council" | "press" | "lounge" | "records" | "service" | "petition" | "restroom" | "security" | "hall" | "govoffice" | "waiting" | "glounge" | "grest";
type Room = { id: string; name: string; lv: Lv; x0: number; x1: number; z0: number; z1: number; kind: Kind; rule: Rule; tint: string; dept?: string };
type Door = { x: number; z: number; axis: "x" | "z"; gw: number; rule: Rule };

/** Live state shared with EnterableInterior (module level so the movement loop can read it every frame). */
export const GOV = { level: 0 as Lv, y: 0, on: false, rev: 0, access: { offices: [], role: null, is_admin: false } as GovAccess, x: 0, z: 0, others: [] as { x: number; z: number; l: number }[] };
export const setGovAccess = (a: GovAccess) => { GOV.access = a; GOV.rev++; locked = null; };

const GOVR: Rule = { off: [] }, EXEC: Rule = { exec: true }, STAFF: Rule = { staff: true }, VP: Rule = { off: ["vice_president"] };
function allowed(r: Rule): boolean {
  if (!r) return true;
  const a = GOV.access;
  if (a.is_admin || a.offices.includes("president")) return true;
  if (r.off?.some(o => a.offices.includes(o))) return true;
  if (r.role && a.role && r.role.includes(a.role)) return true;
  if (r.exec && a.offices.length > 0) return true;
  if (r.staff && (a.offices.length > 0 || !!a.role)) return true;
  return false;
}

// ------------------------------------------------------------------ rooms
const wing = (side: -1 | 1, lv: Lv, i: number, name: string, kind: Kind, rule: Rule, tint: string, dept?: string): Room => {
  const z0 = -12 + i * STEP;
  return { id: `${lv}${side}${i}`, name, lv, x0: side < 0 ? -22 : 10, x1: side < 0 ? -10 : 22, z0, z1: z0 + STEP, kind, rule, tint, ...(dept ? { dept } : {}) };
};
const ROOMS: Room[] = [
  wing(-1, 0, 0, "Government Records & Documentation Office", "records", STAFF, "#8a7a5a", "records"),
  wing(-1, 0, 1, "Citizens' Complaint & Petition Office", "petition", null, "#7a4a4a", "complaints"),
  wing(-1, 0, 2, "Government Public Service Office", "service", null, "#4a6a7a", "public_service"),
  wing(-1, 0, 3, "Public Waiting Lounge", "lounge", null, "#5a6a58"),
  wing(-1, 0, 4, "Staff Restroom", "restroom", STAFF, "#9aa6a8"),
  wing(-1, 0, 5, "Security Screening Room", "security", null, "#6a6e72"),
  wing(1, 0, 0, "Ministry of Finance", "ministry", { off: ["minister_finance"] }, "#2f5a44", "finance"),
  wing(1, 0, 1, "Ministry of Internal Affairs", "ministry", { off: ["minister_police"], role: ["police"] }, "#2f3f5a", "internal"),
  wing(1, 0, 2, "Ministry of Works", "ministry", { off: ["mayor"] }, "#6a5a2f", "works"),
  wing(1, 0, 3, "Ministry of Education", "ministry", { off: ["minister_education"], role: ["teacher"] }, "#5a2f4a", "education"),
  wing(1, 0, 4, "Ministry of Health", "ministry", { off: ["minister_health"], role: ["medical"] }, "#2f5a5a", "health"),
  wing(1, 0, 5, "Conference Room", "meeting", EXEC, "#3a4a5a"),
  wing(-1, 1, 0, "Deputy Governor's Office", "office", VP, "#2f5a44"),
  wing(-1, 1, 1, "Chief of Staff Office", "office", EXEC, "#3a4a5a"),
  wing(-1, 1, 2, "Secretary to the State Government", "office", EXEC, "#3a4a5a"),
  wing(-1, 1, 3, "Government Legal Adviser's Office", "office", { role: ["legal"], exec: true }, "#5a3a2f"),
  wing(-1, 1, 4, "Administrative Offices", "admin", STAFF, "#6a7a8a"),
  wing(-1, 1, 5, "Administrative Offices (Annex)", "admin", STAFF, "#6a7a8a"),
  wing(1, 1, 0, "Executive Cabinet Meeting Room", "meeting", EXEC, "#2f5a44"),
  wing(1, 1, 1, "State Executive Council Chamber", "council", EXEC, "#1f4a38"),
  wing(1, 1, 2, "Press Briefing Room", "press", { role: ["journalist"], exec: true }, "#2f3f5a"),
  wing(1, 1, 3, "Private Executive Lounge", "lounge", EXEC, "#5a3a4a"),
  wing(1, 1, 4, "Policy & Planning Office", "office", EXEC, "#3a4a5a"),
  wing(1, 1, 5, "Administrative Offices (East)", "admin", STAFF, "#6a7a8a"),
  { id: "hall", name: "Town Hall & Ceremony Hall", lv: 0, x0: -10, x1: 10, z0: -22, z1: -12, kind: "hall", rule: null, tint: "#2f5a44", dept: "public_service" },
  { id: "gov", name: "Governor's Executive Office", lv: 1, x0: -10, x1: 1.5, z0: -22, z1: -12, kind: "govoffice", rule: GOVR, tint: "#4a3524" },
  { id: "gwait", name: "Governor's Private Waiting Room", lv: 1, x0: 1.5, x1: 10, z0: -17, z1: -12, kind: "waiting", rule: VP, tint: "#2f4a3a" },
  { id: "glng", name: "Governor's Private Lounge", lv: 1, x0: 1.5, x1: 6.5, z0: -22, z1: -17, kind: "glounge", rule: VP, tint: "#4a3a2f" },
  { id: "grest", name: "Governor's Private Restroom", lv: 1, x0: 6.5, x1: 10, z0: -22, z1: -17, kind: "grest", rule: GOVR, tint: "#9aa6a8" },
];
const roomsOn = (lv: Lv) => ROOMS.filter(r => r.lv === lv);

// ------------------------------------------------------------------ walls (visual + collision from one description)
type Wall = { lv: Lv; axis: "x" | "z"; at: number; a: number; b: number; gaps: number[]; gw: number; color?: string };
const centers = [0, 1, 2, 3, 4, 5].map(i => -12 + (i + .5) * STEP);
const WALLS: Wall[] = [];
for (const lv of [0, 1] as Lv[]) {
  WALLS.push(
    { lv, axis: "x", at: -10, a: -12, b: 17, gaps: centers, gw: GW }, { lv, axis: "x", at: 10, a: -12, b: 17, gaps: centers, gw: GW },
    { lv, axis: "x", at: -22, a: -12, b: 17, gaps: [], gw: 0, color: "#e8e2d2" }, { lv, axis: "x", at: 22, a: -12, b: 17, gaps: [], gw: 0, color: "#e8e2d2" },
    { lv, axis: "z", at: 17, a: -22, b: 22, gaps: lv === 0 ? [0] : [], gw: 3.6, color: "#e8e2d2" },
    { lv, axis: "z", at: -12, a: -22, b: -10, gaps: [], gw: 0, color: "#e8e2d2" }, { lv, axis: "z", at: -12, a: 10, b: 22, gaps: [], gw: 0, color: "#e8e2d2" },
    { lv, axis: "x", at: -10, a: -22, b: -12, gaps: [], gw: 0, color: "#e8e2d2" }, { lv, axis: "x", at: 10, a: -22, b: -12, gaps: [], gw: 0, color: "#e8e2d2" },
    { lv, axis: "z", at: -22, a: -10, b: 10, gaps: [], gw: 0, color: "#e8e2d2" },
    { lv, axis: "z", at: -12, a: -10, b: 10, gaps: lv === 0 ? [-7.5, 7.5] : [-5, 6], gw: lv === 0 ? 2.6 : 2 },
  );
  for (let i = 1; i < 6; i++) WALLS.push({ lv, axis: "z", at: -12 + i * STEP, a: 10, b: 22, gaps: [], gw: 0 }, { lv, axis: "z", at: -12 + i * STEP, a: -22, b: -10, gaps: [], gw: 0 });
}
WALLS.push(
  { lv: 1, axis: "x", at: 1.5, a: -22, b: -12, gaps: [-14.5], gw: 1.6 }, { lv: 1, axis: "z", at: -17, a: 1.5, b: 10, gaps: [4, 8.2], gw: 1.6 }, { lv: 1, axis: "x", at: 6.5, a: -22, b: -17, gaps: [], gw: 0 },
);
const DOORS: (Door & { lv: Lv })[] = [];
for (const r of ROOMS) if (r.id.length === 3 && r.id !== "hall") DOORS.push({ lv: r.lv, x: r.x0 < 0 ? -10 : 10, z: (r.z0 + r.z1) / 2, axis: "x", gw: GW, rule: r.rule });
DOORS.push(
  { lv: 0, x: -7.5, z: -12, axis: "z", gw: 2.6, rule: null }, { lv: 0, x: 7.5, z: -12, axis: "z", gw: 2.6, rule: null }, { lv: 0, x: 0, z: 17, axis: "z", gw: 3.6, rule: null },
  { lv: 1, x: -5, z: -12, axis: "z", gw: 2, rule: GOVR }, { lv: 1, x: 6, z: -12, axis: "z", gw: 2, rule: VP },
  { lv: 1, x: 1.5, z: -14.5, axis: "x", gw: 1.6, rule: GOVR }, { lv: 1, x: 4, z: -17, axis: "z", gw: 1.6, rule: VP }, { lv: 1, x: 8.2, z: -17, axis: "z", gw: 1.6, rule: GOVR },
);
function pieces(w: Wall): [number, number][] {
  const out: [number, number][] = []; let cur = w.a;
  for (const g of [...w.gaps].sort((p, q) => p - q)) { if (g - w.gw / 2 > cur) out.push([cur, g - w.gw / 2]); cur = g + w.gw / 2; }
  if (w.b > cur) out.push([cur, w.b]);
  return out;
}
const wallRect = (w: Wall, p: [number, number]): Rect => w.axis === "x" ? [w.at, (p[0] + p[1]) / 2, HT, (p[1] - p[0]) / 2] : [(p[0] + p[1]) / 2, w.at, (p[1] - p[0]) / 2, HT];

// ------------------------------------------------------------------ lift, walkable areas, collision
const WALK0: Rect[] = [[0, 2.5, 22, 14.5], [0, -17, 10, 5]];
const WALK1: Rect[] = [[1.3, -9, 8.85, 3.15], [-8.7, -7.9, 1.45, 2.05], [-8.9, 5.25, 1.25, 11.4], [8.9, 5.25, 1.25, 11.4], [-16, 2.5, 6.15, 14.65], [16, 2.5, 6.15, 14.65], [0, -17, 10.15, 5.15]];
/** The lift shaft is solid on both floors (the player is carried inside it while riding). */
const COMMON: Rect[] = [[-8.7, -10.9, 1.0, .95]];
/** Upper-floor slabs. The central gallery slab leaves a hole for the lift shaft. */
const SLABS: Rect[] = [[1.3, -9, 8.85, 3.15], [-8.7, -7.9, 1.45, 2.05], [-8.9, 5.25, 1.25, 11.4], [8.9, 5.25, 1.25, 11.4], [-16, 2.5, 6.15, 14.65], [16, 2.5, 6.15, 14.65], [0, -17, 10.15, 5.15]];
export const LIFT_X = -8.7, LIFT_Z = -10.9, LIFT_CALL_Z = -8.5;
type LiftPhase = "idle" | "boarding" | "closing" | "moving" | "opening";
/** Lift state machine: boarding → doors close → ride → doors open. `y` is the car floor height, `door` 0 closed..1 open. */
export const LIFT = { phase: "idle" as LiftPhase, t: 0, from: 0 as Lv, to: 0 as Lv, y: 0, door: 1, at: 0 as Lv, busy: false, onLevel: null as null | (() => void), onDone: null as null | (() => void) };
/** Starts a ride to the other floor. Returns false when the lift is already moving. */
export function liftRide(onLevel: () => void, onDone: () => void): boolean {
  if (LIFT.busy) return false;
  LIFT.from = GOV.level; LIFT.to = GOV.level ? 0 : 1; LIFT.at = LIFT.from; LIFT.y = LIFT.from * U; LIFT.door = 1;
  LIFT.phase = "boarding"; LIFT.t = 0; LIFT.busy = true; LIFT.onLevel = onLevel; LIFT.onDone = onDone;
  return true;
}
const ease = (t: number) => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
/** Advances the lift; called once per frame by the lift car in the scene. */
export function liftTick(dt: number) {
  if (!LIFT.busy) return;
  LIFT.t += dt;
  if (LIFT.phase === "boarding") { if (LIFT.t >= .7) { LIFT.phase = "closing"; LIFT.t = 0; } }
  else if (LIFT.phase === "closing") { LIFT.door = Math.max(0, 1 - LIFT.t / .8); if (LIFT.t >= .8) { LIFT.door = 0; LIFT.phase = "moving"; LIFT.t = 0; } }
  else if (LIFT.phase === "moving") {
    const k = Math.min(1, LIFT.t / 3);
    LIFT.y = (LIFT.from + (LIFT.to - LIFT.from) * ease(k)) * U;
    if (k >= 1) { LIFT.y = LIFT.to * U; LIFT.at = LIFT.to; GOV.level = LIFT.to; LIFT.phase = "opening"; LIFT.t = 0; LIFT.onLevel?.(); }
  } else if (LIFT.phase === "opening") {
    LIFT.door = Math.min(1, LIFT.t / .8);
    if (LIFT.t >= .8) { LIFT.door = 1; LIFT.phase = "idle"; LIFT.busy = false; const d = LIFT.onDone; LIFT.onDone = null; LIFT.onLevel = null; d?.(); }
  }
}
const COLUMNS: [number, number][] = [[4, 13], [-4, 13], [4, 6.5], [-4, 6.5], [4, -1], [-4, -1], [4, -8], [-4, -8]];
const PROPS0: Rect[] = [
  [0, -6.4, 3.4, .8],                                                  // reception desk
  ...COLUMNS.map(([x, z]) => [x, z, .45, .45] as Rect),
  [-2.2 - .7, 11.5, .12, .12], [-2.2 + .7, 11.5, .12, .12], [2.2 - .7, 11.5, .12, .12], [2.2 + .7, 11.5, .12, .12],   // security arches
  [-9.3, 2.5, .6, 1.1], [-9.3, 7.4, .6, 1.1], [9.3, 2.5, .6, 1.1], [9.3, 7.4, .6, 1.1],                                // atrium sofas
];
let FURN: { 0: Rect[]; 1: Rect[] } = { 0: [], 1: [] };
let locked: Rect[] | null = null;
function lockedDoors(): Rect[] {
  if (locked) return locked;
  locked = DOORS.filter(d => !allowed(d.rule)).map(d => (d.axis === "x" ? [d.x, d.z, .35, d.gw / 2] : [d.x, d.z, d.gw / 2, .35]) as Rect);
  return locked;
}
let WALLR: { 0: Rect[]; 1: Rect[] } | null = null;
function wallRects(): { 0: Rect[]; 1: Rect[] } {
  if (WALLR) return WALLR;
  WALLR = { 0: [], 1: [] };
  for (const w of WALLS) for (const p of pieces(w)) WALLR[w.lv].push(wallRect(w, p));
  return WALLR;
}
const hit = (list: Rect[], x: number, z: number, pad = .1) => { for (const r of list) if (Math.abs(x - r[0]) <= r[2] + pad && Math.abs(z - r[1]) <= r[3] + pad) return true; return false; };
/** True when (x,z) can't be walked on at the player's current level. */
export function govBlocked(x: number, z: number): boolean {
  const lv = GOV.level;
  if (x < -21.8 || x > 21.8 || z < -21.8 || z > 16.8) return true;
  if (!hit(lv ? WALK1 : WALK0, x, z, 0)) return true;
  if (hit(wallRects()[lv], x, z, .1) || hit(COMMON, x, z, .1) || hit(FURN[lv], x, z, .1) || hit(lockedDoors(), x, z, .1)) return true;
  return lv === 0 && hit(PROPS0, x, z);
}
/** For the camera: walls and furniture only (the open atrium void is not "blocked"). */
export function govCamBlocked(x: number, z: number): boolean {
  const lv = GOV.level;
  return x < -21.8 || x > 21.8 || z < -21.8 || z > 16.8 || hit(wallRects()[lv], x, z) || hit(FURN[lv], x, z);
}
export const GOV_BOUNDS: [number, number, number] = [21.8, -21.8, 16.8];
/** Flat floors only (no slopes), so the avatar never sinks or wobbles. */
export const govFloorY = (_x: number, _z: number, lv: number) => lv ? U + .01 : 0;
/** Called every time the player's position changes. */
export function govTrack(x: number, z: number) { GOV.x = x; GOV.z = z; }
export function govRoomAt(x: number, z: number, lv: number): string | null {
  if (Math.abs(x - LIFT_X) < 1.2 && Math.abs(z - LIFT_Z) < 1.1) return "Lift";
  for (const r of roomsOn(lv as Lv)) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return r.name;
  if (lv === 0) return z > 8.6 ? "Main Entrance Lobby" : z < -5 ? "Reception & Information" : "Grand Atrium";
  return z < -6 ? "Upper Gallery" : "Atrium Balcony";
}
export const govRuleText = (r: Room) => !r.rule ? "Open to everyone" : r.rule.off && r.rule.off.length === 0 ? "Governor only" : r.rule.exec ? "Government officials" : r.rule.staff ? "Government staff" : "Authorised officials";

// ------------------------------------------------------------------ small 3D parts
const B = ({ p, s, c, glow, o, r = 0 }: { p: [number, number, number]; s: [number, number, number]; c: string; glow?: boolean; o?: number; r?: number }) =>
  <mesh position={p} rotation={[0, r, 0]}><boxGeometry args={s} /><meshStandardMaterial color={c} roughness={.55} {...(glow ? { emissive: c, emissiveIntensity: .8 } : {})} {...(o !== undefined ? { transparent: true, opacity: o } : {})} /></mesh>;
const Chair = ({ x, y = 0, z, r, c = "#1f3a2c" }: { x: number; y?: number; z: number; r: number; c?: string }) =>
  <group position={[x, y, z]} rotation={[0, r, 0]}><B p={[0, .48, 0]} s={[.6, .12, .6]} c={c} /><B p={[0, .86, -.27]} s={[.6, .7, .1]} c={c} /><B p={[0, .24, 0]} s={[.1, .48, .1]} c="#222" /></group>;
const Sofa = ({ x, y = 0, z, r, c = "#7a5a3a" }: { x: number; y?: number; z: number; r: number; c?: string }) =>
  <group position={[x, y, z]} rotation={[0, r, 0]}><B p={[0, .3, 0]} s={[2, .5, .9]} c={c} /><B p={[0, .75, -.38]} s={[2, .6, .2]} c={c} />{[-1, 1].map(s => <B key={s} p={[s * .95, .55, 0]} s={[.14, .5, .9]} c={c} />)}</group>;
const Plant = ({ x, y = 0, z }: { x: number; y?: number; z: number }) =>
  <group position={[x, y, z]}><mesh position={[0, .35, 0]}><cylinderGeometry args={[.3, .24, .7, 10]} /><meshStandardMaterial color="#6b5040" roughness={.8} /></mesh>
    <mesh position={[0, 1.15, 0]}><icosahedronGeometry args={[.52, 0]} /><meshStandardMaterial color="#2c7a45" roughness={.8} flatShading /></mesh></group>;
const NigFlag = ({ x, y = 0, z, ry = 0, h = 3 }: { x: number; y?: number; z: number; ry?: number; h?: number }) =>
  <group position={[x, y, z]} rotation={[0, ry, 0]}><B p={[0, h / 2, 0]} s={[.07, h, .07]} c="#c9a64b" />
    {[[-.36, "#0b7a3e"], [0, "#f4f4f0"], [.36, "#0b7a3e"]].map(([dx, c], i) => <B key={i} p={[dx as number, h - .45, .02]} s={[.36, .6, .04]} c={c as string} />)}</group>;
const Arms = ({ x, y, z, ry = 0, s = 1 }: { x: number; y: number; z: number; ry?: number; s?: number }) =>
  <group position={[x, y, z]} rotation={[0, ry, 0]} scale={s}><mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[.7, .7, .1, 28]} /><meshStandardMaterial color="#c9a64b" metalness={.4} roughness={.4} /></mesh>
    <mesh position={[0, 0, .06]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[.55, .55, .06, 28]} /><meshStandardMaterial color="#0b6b3a" /></mesh>
    <B p={[0, 0, .1]} s={[.16, .6, .04]} c="#111" /><B p={[0, -.05, .1]} s={[.6, .16, .04]} c="#f4f4f0" /></group>;
const Portrait = ({ x, y = 2.3, z, ry }: { x: number; y?: number; z: number; ry: number }) =>
  <group position={[x, y, z]} rotation={[0, ry, 0]}><B p={[0, 0, 0]} s={[.9, 1.2, .08]} c="#c9a64b" /><B p={[0, 0, .05]} s={[.74, 1.04, .04]} c="#3a4a58" /><B p={[0, .12, .08]} s={[.32, .38, .03]} c="#b88a68" /><B p={[0, -.25, .08]} s={[.52, .3, .03]} c="#1a1a1a" /></group>;
const Door3 = ({ x, y, z, axis, gw, rule }: Door & { y: number }) => {
  const a = useRef<THREE.Mesh>(null), b = useRef<THREE.Mesh>(null), open = useRef(0);
  const ok = allowed(rule);
  useFrame((_, dt) => {
    let near = Math.hypot(GOV.x - x, GOV.z - z) < 2.3 && Math.abs(GOV.y - y) < 2.2;
    if (!near) for (const o of GOV.others) if (Math.hypot(o.x - x, o.z - z) < 2.2 && Math.abs((o.l ? U : 0) - y) < 2.2) { near = true; break; }
    open.current = THREE.MathUtils.damp(open.current, near && ok ? 1 : 0, 6, Math.min(dt, .05));
    const off = open.current * gw / 2;
    if (a.current && b.current) { if (axis === "x") { a.current.position.z = z - gw / 4 - off; b.current.position.z = z + gw / 4 + off; } else { a.current.position.x = x - gw / 4 - off; b.current.position.x = x + gw / 4 + off; } }
  });
  const size: [number, number, number] = axis === "x" ? [.12, 2.6, gw / 2] : [gw / 2, 2.6, .12];
  const col = rule ? (ok ? "#7a5a30" : "#5a2a2a") : "#9fd0dc";
  return <group>
    <mesh ref={a} position={axis === "x" ? [x, y + 1.3, z - gw / 4] : [x - gw / 4, y + 1.3, z]}><boxGeometry args={size} /><meshStandardMaterial color={col} roughness={.4} transparent={!rule} opacity={rule ? 1 : .55} /></mesh>
    <mesh ref={b} position={axis === "x" ? [x, y + 1.3, z + gw / 4] : [x + gw / 4, y + 1.3, z]}><boxGeometry args={size} /><meshStandardMaterial color={col} roughness={.4} transparent={!rule} opacity={rule ? 1 : .55} /></mesh>
    {rule && <B p={axis === "x" ? [x, y + 2.9, z] : [x, y + 2.9, z]} s={[.2, .1, .2]} c={ok ? "#2fd06a" : "#e04040"} glow />}
  </group>;
};
const Label3 = ({ x, y, z, text, sub }: { x: number; y: number; z: number; text: string; sub?: string }) =>
  <Html position={[x, y, z]} center distanceFactor={13} zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
    <div style={{ whiteSpace: "nowrap", textAlign: "center", background: "rgba(12,60,36,.88)", border: "1px solid #c9a64b", color: "#f5e8b8", font: "800 11px system-ui", padding: "3px 8px", borderRadius: 6 }}>{text}{sub && <div style={{ font: "600 9px system-ui", color: "#cfe8d6" }}>{sub}</div>}</div></Html>;

// ------------------------------------------------------------------ furnishing
type Fr = { node: ReactNode[]; nodeUp?: ReactNode[]; blocks: Rect[]; up?: Rect[]; lv: Lv; spots: InteriorSpot[]; staff: InteriorStaff[] };
const S = (x: number, z: number, lv: Lv, icon: string, label: string, line: string, gov?: GovAction, dept?: string): InteriorSpot =>
  ({ x, z, icon, label, line, lv, ...(gov ? { gov } : {}), ...(dept ? { dept } : {}) });
const P = (name: string, x: number, z: number, lv: Lv, gender: "male" | "female", shirt: string): InteriorStaff => ({ name, x, z, gender, shirt, lv });

function furnishWing(r: Room): Fr {
  const side = r.x0 < 0 ? -1 : 1, zc = (r.z0 + r.z1) / 2, y = r.lv ? U : 0, lv = r.lv;
  const X = (dx: number) => side * (10 + dx), Z = (dz: number) => zc + dz;
  const toDoor = side > 0 ? -Math.PI / 2 : Math.PI / 2, toFar = toDoor + Math.PI;
  const n: ReactNode[] = [], blocks: Rect[] = [], spots: InteriorSpot[] = [], staff: InteriorStaff[] = [];
  let k = 0;
  const box = (dx: number, h: number, dz: number, sx: number, sy: number, sz: number, c: string, solid = false) => { n.push(<B key={k++} p={[X(dx), y + h, Z(dz)]} s={[sx, sy, sz]} c={c} />); if (solid) blocks.push([X(dx), Z(dz), sx / 2, sz / 2]); };
  const chair = (dx: number, dz: number, face: number, c?: string) => { n.push(<Chair key={k++} x={X(dx)} y={y} z={Z(dz)} r={face} {...(c ? { c } : {})} />); };
  const sofa = (dx: number, dz: number, face: number, c?: string) => { n.push(<Sofa key={k++} x={X(dx)} y={y} z={Z(dz)} r={face} {...(c ? { c } : {})} />); };
  const plant = (dx: number, dz: number) => { n.push(<Plant key={k++} x={X(dx)} y={y} z={Z(dz)} />); };
  const desk = (dx: number, dz = 0, w = 2.2, c = "#6a4a2e") => { box(dx, .74, dz, 1.1, .1, w, c); box(dx, .36, dz, .9, .72, w - .2, "#3a2a1c"); blocks.push([X(dx), Z(dz), .6, w / 2 + .05]); };
  const monitor = (dx: number, dz = 0) => { box(dx, .98, dz, .06, .36, .6, "#111"); box(dx + side * -.03, .98, dz, .02, .3, .54, "#4a8ac0", false); };
  const flag = (dx: number, dz: number) => { n.push(<NigFlag key={k++} x={X(dx)} y={y} z={Z(dz)} ry={toDoor} h={2.8} />); };
  const window = () => { n.push(<B key={k++} p={[side * 21.8, y + 2.3, zc]} s={[.1, 1.7, STEP - 1]} c="#9cc8e0" glow o={.8} />); };
  const lbl = (dx: number, dz: number, ic: string, label: string, line: string, gov?: GovAction) => spots.push(S(X(dx), Z(dz), lv, ic, label, line, gov, r.dept));
  const who = (name: string, dx: number, dz: number, g: "male" | "female", c: string) => staff.push(P(name, X(dx), Z(dz), lv, g, c));
  window();
  switch (r.kind) {
    case "ministry": case "office": {
      const exec = r.kind === "ministry";
      desk(9, 0); chair(10.2, 0, toDoor); monitor(9.1, .5); chair(7.3, -.8, toFar); chair(7.3, .8, toFar);
      box(11.6, 1.2, -1.6, .5, 2.4, 1.6, "#5a3d26", true); box(11.6, .7, 1.6, .5, 1.4, 1.4, "#6b6f72", true); flag(11.2, -2); n.push(<Arms key={k++} x={X(11.9)} y={y + 2.9} z={Z(0)} ry={toDoor} s={.7} />);
      sofa(3.2, -1.6, 0, "#3a5a4a"); blocks.push([X(3.2), Z(-1.6), 1.1, .5]); plant(1, 1.9); plant(1, -1.9);
      lbl(8, 0, exec ? "🏛️" : "💼", exec ? "Minister's desk" : "Official's desk", exec ? "Petitions sent to this ministry arrive here. Authorised staff can review and answer them." : "A working office: papers, a laptop and a framed photo of the Governor.", exec ? "inbox" : undefined);
      if (exec) { box(5, .4, 0, 1, .8, .8, "#6a4a2e"); }
      who(exec ? "Permanent Secretary" : "Aide", 10.6, -1.3, exec ? "male" : "female", "#2a2f36");
      break;
    }
    case "admin": {
      for (const dx of [3.5, 7.5]) for (const dz of [-1.4, 1.4]) { desk(dx, dz, 1.6, "#8a7a62"); monitor(dx + .1, dz); chair(dx + 1.1, dz, toDoor, "#35506a"); }
      box(11.6, 1, 0, .5, 2, 3, "#6b6f72", true); plant(1, 1.9);
      lbl(5, 0, "🖥️", "Staff desks", "Clerks process forms, type memos and stamp documents. The printer never stops.");
      who("Clerk", 4.9, -1.4, "female", "#46657a"); who("Clerk", 8.9, 1.4, "male", "#46657a");
      break;
    }
    case "meeting": case "council": {
      const big = r.kind === "council", len = big ? 7.5 : 6;
      box(6.8, .74, 0, len, .1, big ? 2.6 : 2.2, "#5a3d26"); box(6.8, .36, 0, len - .6, .72, big ? 2.2 : 1.8, "#3a2a1c"); blocks.push([X(6.8), Z(0), len / 2 + .1, (big ? 2.6 : 2.2) / 2 + .1]);
      const cnt = big ? 5 : 4; for (let i = 0; i < cnt; i++) { const dx = 6.8 - len / 2 + .8 + i * ((len - 1.6) / (cnt - 1)); chair(dx, -1.7, 0, "#1f3a2c"); chair(dx, 1.7, Math.PI, "#1f3a2c"); }
      box(11.7, 2.2, 0, .1, 2, 4, "#1c2a38"); box(11.65, 2.2, 0, .05, 1.8, 3.7, "#2d7f56", false);
      if (big) { n.push(<Arms key={k++} x={X(11.7)} y={y + 3.1} z={Z(0)} ry={toDoor} s={.9} />); flag(11.3, -2); flag(11.3, 2); box(1.2, .55, 0, .8, 1.1, .8, "#6a4a2e", true); }
      lbl(big ? 1.8 : 3, 0, big ? "🏛️" : "🗓️", big ? "Council Chamber" : "Meeting table", big ? "Executive Council sessions are held here. Officials may call a session from this room." : "Cabinet and committee meetings are held round this table. Officials can call a meeting.", "meeting");
      who(big ? "Council Secretary" : "Meeting Secretary", 10.2, -2, "female", "#2f3f5a");
      break;
    }
    case "press": {
      box(10.4, .6, 0, 1, 1.2, 1.4, "#3a2a1c", true); box(10.4, 1.3, 0, .8, .1, 1.2, "#c9a64b"); box(11.7, 2.4, 0, .1, 2.2, 4, "#173a2b"); n.push(<Arms key={k++} x={X(11.6)} y={y + 2.4} z={Z(0)} ry={toDoor} s={.8} />);
      flag(11, -2); flag(11, 2);
      for (const dx of [3, 5, 7]) for (const dz of [-1.6, 0, 1.6]) chair(dx, dz, toFar, "#2a3a4a");
      for (const dz of [-1.6, 1.6]) box(2, .8, dz, .5, 1.6, .5, "#222");
      lbl(9.2, 0, "🎙️", "Press podium", "Officials brief the press here. Use it to broadcast a statement to the whole city.", "announce");
      who("Press Secretary", 9.4, 1.6, "female", "#2f3f5a");
      break;
    }
    case "lounge": {
      sofa(10.6, -1.4, toDoor, "#5a3a4a"); blocks.push([X(10.6), Z(-1.4), .6, 1.1]); sofa(10.6, 1.4, toDoor, "#5a3a4a"); blocks.push([X(10.6), Z(1.4), .6, 1.1]);
      sofa(5.6, -1.9, 0, "#4a5a6a"); blocks.push([X(5.6), Z(-1.9), 1.1, .6]); sofa(5.6, 1.9, Math.PI, "#4a5a6a"); blocks.push([X(5.6), Z(1.9), 1.1, .6]);
      box(5.6, .4, 0, 1.4, .08, 1.4, "#3a2a1c", true); plant(1, 1.9); plant(1, -1.9);
      lbl(5.6, 0, "🛋️", "Sit and wait", "You settle on a sofa. A television murmurs the news and a clerk calls out numbers.");
      break;
    }
    case "records": {
      for (const dz of [-1.7, 1.7]) box(7.6, 1.2, dz, 7, 2.4, .6, "#6b5a3e", true);
      desk(2.8, 0, 2); chair(3.9, 0, toFar); who("Records Officer", 2, -.6, "male", "#46657a");
      lbl(2.8, 0, "🗄️", "Records desk", "Birth, land and business records are filed here. Staff can retrieve and certify documents. File a records request.", "petition");
      break;
    }
    case "service": case "petition": {
      const pet = r.kind === "petition";
      box(3.4, .6, 0, 1.1, 1.2, 3.2, pet ? "#6a3a3a" : "#4a6a7a", true); box(3.4, 1.24, 0, 1.3, .08, 3.4, "#d9c29a");
      for (const dx of [8, 10.5]) { box(dx, .74, -1.4, 1, .1, 1.6, "#8a7a62"); box(dx, .74, 1.4, 1, .1, 1.6, "#8a7a62"); blocks.push([X(dx), Z(-1.4), .55, .85], [X(dx), Z(1.4), .55, .85]); }
      for (const dz of [-1.7, 0, 1.7]) chair(1.2, dz, toFar, "#4b6a78");
      box(11.7, 2.8, 0, .1, .8, 3.2, "#c9a64b");
      lbl(2.0, 0, pet ? "📜" : "🏛️", pet ? "Petition desk" : "Public service counter", pet ? "Write a petition or complaint to any department. Officials will answer it." : "Ask about permits and certificates, or open the job desk to apply for a government post.", "petition");
      if (!pet) spots.push(S(X(9), Z(0), lv, "💼", "Government jobs desk", "Open positions in the public service: apply for a government job.", "jobs", r.dept));
      who(pet ? "Petitions Clerk" : "Service Clerk", 4.8, 0, "female", "#46657a"); who(pet ? "Ombudsman Officer" : "Jobs Officer", 9.4, 0, "male", "#2a2f36");
      break;
    }
    case "restroom": {
      for (const dz of [-1.7, 0, 1.7]) { box(10.6, 1, dz - .8, 2.6, 2, .06, "#8aa6a8"); box(10.6, .26, dz, .5, .52, .5, "#f4f4f0"); }
      box(6, .55, 1.9, 4, 1.1, .6, "#cfd8d8", true); box(6, 1.6, 2.35, 3.6, 1.4, .06, "#9cc8e0", false);
      lbl(5, 0, "🚻", "Staff restroom", "Clean, quiet and strictly for government staff.");
      break;
    }
    case "security": {
      n.push(<group key={k++} position={[X(3), y, Z(0)]}><B p={[-.7, 1.2, 0]} s={[.1, 2.4, .1]} c="#222" /><B p={[.7, 1.2, 0]} s={[.1, 2.4, .1]} c="#222" /><B p={[0, 2.35, 0]} s={[1.5, .14, .12]} c="#d94a3b" glow /></group>);
      box(7, .5, -1.3, 3, 1, .9, "#5a5e62", true); box(7, 1.1, -1.3, 2.6, .5, .8, "#1c2a34"); box(9.5, .5, 1.2, 1.2, 1, 1.6, "#6b6f72", true);
      lbl(5, .5, "🛂", "Screening room", "Visitors with bags or special items are screened here by the Government House guards.");
      who("Screening Officer", 7, .2, "male", "#1a1f26");
      break;
    }
    default: break;
  }
  return { node: n, blocks, lv, spots, staff };
}

// ------------------------------------------------------------------ the north suite (town hall + Governor's suite) and atrium
function furnishNorth(): Fr {
  const n: ReactNode[] = [], blocks: Rect[] = [], ub: Rect[] = [], spots: InteriorSpot[] = [], staff: InteriorStaff[] = []; let k = 0; let tgt = blocks; const nu: ReactNode[] = []; let cur = n;
  const bx = (x: number, y: number, z: number, sx: number, sy: number, sz: number, c: string, solid = false) => { cur.push(<B key={k++} p={[x, y, z]} s={[sx, sy, sz]} c={c} />); if (solid) tgt.push([x, z, sx / 2, sz / 2]); };
  // ---- Town hall (ground): stage at the north wall, rows of seats, flags
  bx(0, .05, -20.6, 12, .1, 2.6, "#0b5a34"); bx(0, .65, -21.5, 3, 1.3, .9, "#4a3524", true); bx(0, 1.4, -21.5, 2.6, .1, .7, "#c9a64b");
  n.push(<Arms key={k++} x={0} y={3.1} z={-21.8} s={1.3} />);
  for (const x of [-7, -5, 5, 7]) n.push(<NigFlag key={k++} x={x} z={-21.4} h={3.4} />);
  for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) for (let j = 0; j < 3; j++) { const x = sx * (2.2 + j * .9) + (sx > 0 ? 0 : 0); n.push(<Chair key={k++} x={x} z={-16.5 + i * 1.1} r={Math.PI} c="#1f3a2c" />); }
  blocks.push([-3.1, -15.3, 1.7, 2.2], [3.1, -15.3, 1.7, 2.2]);
  spots.push(S(0, -19.6, 0, "🎤", "Town hall podium", "Address the citizens: inaugurations, town halls, election celebrations and announcements are held here.", "announce", "public_service"), S(0, -14.4, 0, "🪑", "Take a seat", "You take a seat in the hall and wait for the next address."));
  staff.push(P("Protocol Officer", -4.5, -19.5, 0, "male", "#1a1f26"));
  // ---- Governor's Executive Office (upper)
  tgt = ub; cur = nu; const y = U;
  bx(-4, y + .76, -19.2, 3, .12, 1.4, "#4a3020"); bx(-4, y + .38, -19.2, 2.8, .76, 1.2, "#2c1c10"); ub.push([-4, -19.2, 1.55, .75]);
  bx(-4, y + .98, -18.9, .5, .34, .06, "#111"); bx(-4.8, y + .9, -19, .35, .12, .25, "#e0e0e0"); bx(-3.4, y + .84, -19.4, .45, .04, .3, "#c9a64b");
  nu.push(<Chair key={k++} x={-4} y={y} z={-20.4} r={0} c="#1a1f26" />); nu.push(<Chair key={k++} x={-4.8} y={y} z={-17.4} r={Math.PI} c="#4a3524" />, <Chair key={k++} x={-3.2} y={y} z={-17.4} r={Math.PI} c="#4a3524" />);
  nu.push(<Arms key={k++} x={-4} y={y + 3} z={-21.8} s={1.1} />, <NigFlag key={k++} x={-6.6} y={y} z={-21.2} h={3} />, <NigFlag key={k++} x={-1.6} y={y} z={-21.2} h={3} />);
  bx(-4, y + 2.2, -21.95, 8.4, 1.8, .1, "#9cc8e0"); nu.push(<B key={k++} p={[-4, y + 2.2, -21.9]} s={[8.2, 1.7, .05]} c="#8ec0e8" glow o={.7} />);
  bx(-9.5, y + 1.2, -18, .5, 2.4, 6, "#5a3d26", true);
  bx(-7.5, y + .4, -14, .9, .8, 2.6, "#4a5a4a", true); nu.push(<Sofa key={k++} x={-8.6} y={y} z={-14.2} r={Math.PI / 2} c="#3a5a4a" />);
  bx(-4, y + .75, -14.6, 3.6, .1, 1.4, "#3a2a1c"); ub.push([-4, -14.6, 1.9, .8]); for (const dx of [-5.2, -2.8]) for (const dz of [-15.5, -13.7]) nu.push(<Chair key={k++} x={dx} y={y} z={dz} r={dz < -14.6 ? 0 : Math.PI} c="#1f3a2c" />);
  nu.push(<Plant key={k++} x={-9} y={y} z={-12.9} />, <Plant key={k++} x={.8} y={y} z={-21.2} />);
  spots.push(S(-4, -18, 1, "🏛️", "Governor's desk", "The Governor's desk: sign orders, address citizens and receive visitors. Authorised players can broadcast a statement from here.", "announce", "governor"),
    S(-4, -13.4, 1, "🗓️", "Executive conference table", "A private table for the Governor's meetings. Authorised officials can call a meeting here.", "meeting"),
    S(-7.5, -12.8, 1, "🛋️", "Executive sofas", "Soft leather sofas for informal talks with guests."));
  staff.push(P("Personal Assistant", -2.2, -17.4, 1, "female", "#1a1f26"));
  // ---- Governor's private waiting room, lounge, restroom (upper)
  nu.push(<Sofa key={k++} x={9} y={y} z={-14.5} r={-Math.PI / 2} c="#3a4a3a" />, <Sofa key={k++} x={5} y={y} z={-12.7} r={Math.PI} c="#3a4a3a" />);
  ub.push([9, -14.5, .6, 1.1], [5, -12.7, 1.1, .6]); bx(6.6, y + .4, -14.5, 1.4, .08, 1.2, "#3a2a1c", true);
  nu.push(<Sofa key={k++} x={4} y={y} z={-20.6} r={0} c="#4a3a2f" />); ub.push([4, -20.6, 1.1, .6]); bx(4, y + .4, -19, 1.2, .08, 1, "#3a2a1c");
  for (const dz of [-20.5, -19, -17.6]) { bx(9.4, y + 1, dz, .06, 2, .06, "#8aa6a8"); }
  bx(8.2, y + .26, -21.4, .5, .52, .5, "#f4f4f0"); bx(7.6, y + .5, -19.5, .5, 1, .9, "#cfd8d8", true);
  spots.push(S(5, -14.2, 1, "🛋️", "Private waiting room", "Guests wait here until the Governor's aide calls them in.", "audience"), S(4, -19.6, 1, "☕", "Private lounge", "A quiet corner for the Governor to rest between sessions."));
  return { node: n, nodeUp: nu, blocks, up: ub, lv: 0, spots, staff };
}

function furnishAtrium(): Fr {
  const n: ReactNode[] = [], spots: InteriorSpot[] = [], staff: InteriorStaff[] = []; let k = 0;
  // reception desk, insignia wall, flags, portraits
  n.push(<B key={k++} p={[0, .6, -6.4]} s={[6.8, 1.2, 1.6]} c="#0b5a34" />, <B key={k++} p={[0, 1.26, -6.4]} s={[7.2, .1, 1.9]} c="#e9e5da" />, <B key={k++} p={[0, 1.5, -6.9]} s={[6, .5, .1]} c="#c9a64b" glow />);
  n.push(<Arms key={k++} x={0} y={4.5} z={-11.85} s={2.1} />, <B key={k++} p={[0, 2.4, -11.9]} s={[7.5, 4.8, .12]} c="#d7cfb8" />);
  for (const x of [-4.4, 4.4]) n.push(<NigFlag key={k++} x={x} z={-11.2} h={4.6} />);
  for (const x of [-7.5, -2.5, 2.5, 7.5]) n.push(<Portrait key={k++} x={x} y={3.2} z={-11.82} ry={0} />);
  for (const s of [-1, 1]) for (const z of [-8, 1, 10.5, 15.5]) n.push(<Portrait key={k++} x={s * 9.82} y={2.6} z={z} ry={-s * Math.PI / 2} />);
  for (const s of [-1, 1]) { for (const z of [-8, -2, 5, 11]) n.push(<NigFlag key={k++} x={s * 9.4} z={z} ry={-s * Math.PI / 2} h={3.4} />); }
  // columns, runner carpet, plants, sofas
  for (const [x, z] of COLUMNS) { n.push(<mesh key={k++} position={[x, 4.4, z]}><cylinderGeometry args={[.4, .45, 8.8, 18]} /><meshStandardMaterial color="#efeae0" roughness={.3} metalness={.1} /></mesh>, <B key={k++} p={[x, .15, z]} s={[1, .3, 1]} c="#c9a64b" />, <B key={k++} p={[x, 8.5, z]} s={[1, .3, 1]} c="#c9a64b" />); }
  n.push(<B key={k++} p={[0, .03, 4.5]} s={[3.2, .05, 24]} c="#0b6b3a" />, <B key={k++} p={[-1.5, .04, 4.5]} s={[.1, .05, 24]} c="#c9a64b" />, <B key={k++} p={[1.5, .04, 4.5]} s={[.1, .05, 24]} c="#c9a64b" />);
  for (const [x, z] of [[-9.3, 2.5], [-9.3, 7.4]]) n.push(<Sofa key={k++} x={x!} z={z!} r={Math.PI / 2} c="#7a5a3a" />, <B key={k++} p={[x! + 1.3, .35, z!]} s={[.7, .08, .7]} c="#3a2a1c" />);
  for (const [x, z] of [[9.3, 2.5], [9.3, 7.4]]) n.push(<Sofa key={k++} x={x!} z={z!} r={-Math.PI / 2} c="#7a5a3a" />, <B key={k++} p={[x! - 1.3, .35, z!]} s={[.7, .08, .7]} c="#3a2a1c" />);
  for (const [x, z] of [[-9.2, 12.4], [9.2, 12.4], [-9.2, 16], [9.2, 16], [-2.4, 16.2], [2.4, 16.2]]) n.push(<Plant key={k++} x={x!} z={z!} />);
  // security checkpoint
  for (const x of [-2.2, 2.2]) n.push(<group key={k++} position={[x, 0, 11.5]}><B p={[-.7, 1.2, 0]} s={[.12, 2.4, .12]} c="#222" /><B p={[.7, 1.2, 0]} s={[.12, 2.4, .12]} c="#222" /><B p={[0, 2.35, 0]} s={[1.5, .14, .14]} c="#d94a3b" glow /></group>);
  n.push(<B key={k++} p={[-5.5, .5, 11.5]} s={[2, 1, .8]} c="#5a5e62" />, <B key={k++} p={[5.5, .5, 11.5]} s={[2, 1, .8]} c="#5a5e62" />);
  // lift call buttons beside the doors (the car itself is <LiftCar/>)
  for (const y of [0, U]) n.push(<B key={k++} p={[-6.9, y + 1.3, -9.85]} s={[.22, .5, .06]} c="#2a2a2a" />, <B key={k++} p={[-6.9, y + 1.42, -9.8]} s={[.1, .1, .05]} c="#2fd06a" glow />, <B key={k++} p={[-6.9, y + 1.2, -9.8]} s={[.1, .1, .05]} c="#e0a33b" glow />);
  // lights: chandeliers
  for (const z of [11, 1.5, -6]) n.push(<group key={k++} position={[0, 7.3, z]}><mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.2, .08, 8, 28]} /><meshStandardMaterial color="#c9a64b" metalness={.5} roughness={.3} /></mesh>{[0, 1, 2, 3, 4, 5].map(i => <mesh key={i} position={[Math.cos(i * 1.047) * 1.2, -.15, Math.sin(i * 1.047) * 1.2]}><sphereGeometry args={[.14, 8, 8]} /><meshStandardMaterial color="#fff3c0" emissive="#ffe9a0" emissiveIntensity={1.4} /></mesh>)}<B p={[0, .6, 0]} s={[.05, 1.2, .05]} c="#c9a64b" /></group>);
  spots.push(
    S(0, -4.6, 0, "🏛️", "Reception & Information", "Welcome to Government House. Departments are on the ground floor wings; the Governor's suite and executive offices are upstairs. Take the lift in the north-west corner of the atrium.", undefined),
    S(0, 13.3, 0, "🛂", "Security checkpoint", "Guards check every visitor at the arches. Restricted offices only open for authorised officials."),
    S(0, 16, 0, "🚪", "Exit to the street", "Leave Government House and return to the street.", "exit"),
    S(-8.7, -8.5, 0, "🛗", "Lift (ground floor)", "Call the lift to ride up to the upper floor.", "lift"),
    S(-8.7, -8.5, 1, "🛗", "Lift (upper floor)", "Call the lift to ride down to the ground floor.", "lift"),
    S(-9.3, 4.9, 0, "🛋️", "Executive lounge", "Leather sofas and a coffee table for visitors who are waiting."),
    S(8.8, 11.2, 0, "🔔", "Information bell", "A guard points you to the correct department.", undefined),
    S(0, -8.6, 1, "🏛️", "Upper gallery", "The gallery overlooks the atrium. Below, citizens queue at reception.", undefined),
    S(-5, -10.8, 1, "🔐", "Governor's Executive Office door", "Authorised officials only. Request an audience to alert the Governor's aide.", "audience"),
  );
  staff.push(P("Receptionist", 0, -7.9, 0, "female", "#0b5a34"), P("Security Guard", -3.6, 12.3, 0, "male", "#1a1f26"), P("Security Guard", 3.6, 12.3, 0, "male", "#1a1f26"), P("Protocol Officer", 8.8, 13.6, 0, "female", "#1a1f26"), P("Gallery Guard", 3, -9.4, 1, "male", "#1a1f26"));
  // door signboards
  return { node: n, blocks: [], lv: 0, spots, staff };
}

const FR: Fr[] = [furnishAtrium(), furnishNorth(), ...ROOMS.filter(r => r.id.length === 3 && r.id !== "hall").map(furnishWing)];
FURN = { 0: [], 1: [] };
FR.forEach(f => { FURN[f.lv].push(...f.blocks); if (f.up) FURN[1].push(...f.up); });
export const GOV_SPOTS: InteriorSpot[] = FR.flatMap(f => f.spots);
export const GOV_STAFF: InteriorStaff[] = FR.flatMap(f => f.staff).slice(0, 16);
export const GOV_START: [number, number] = [0, 15.2];

// ------------------------------------------------------------------ scene
const TONE = { wall: "#ece6d6", trim: "#c9a64b", slab: "#d9d3c2" };
function WallMesh({ w, lv }: { w: Wall; lv: Lv }) {
  const y0 = lv ? U : 0, h = lv ? 4.0 : U;
  return <>{pieces(w).map((p, i) => {
    const len = p[1] - p[0], c = (p[0] + p[1]) / 2;
    return <mesh key={i} position={w.axis === "x" ? [w.at, y0 + h / 2, c] : [c, y0 + h / 2, w.at]}><boxGeometry args={w.axis === "x" ? [.3, h, len] : [len, h, .3]} /><meshStandardMaterial color={w.color ?? TONE.wall} roughness={.8} /></mesh>;
  })}{w.gaps.map((g, i) => <mesh key={"l" + i} position={w.axis === "x" ? [w.at, y0 + 2.6 + (h - 2.6) / 2, g] : [g, y0 + 2.6 + (h - 2.6) / 2, w.at]}><boxGeometry args={w.axis === "x" ? [.3, h - 2.6, w.gw] : [w.gw, h - 2.6, .3]} /><meshStandardMaterial color={TONE.wall} roughness={.8} /></mesh>)}
    {w.axis === "x" ? <mesh position={[w.at, y0 + .12, (w.a + w.b) / 2]}><boxGeometry args={[.36, .24, w.b - w.a]} /><meshStandardMaterial color="#8a7a58" roughness={.6} /></mesh> : <mesh position={[(w.a + w.b) / 2, y0 + .12, w.at]}><boxGeometry args={[w.b - w.a, .24, .36]} /><meshStandardMaterial color="#8a7a58" roughness={.6} /></mesh>}</>;
}
const Slab = ({ r, y = U - .15, c = TONE.slab }: { r: Rect; y?: number; c?: string }) => <mesh position={[r[0], y, r[1]]}><boxGeometry args={[r[2] * 2, .3, r[3] * 2]} /><meshStandardMaterial color={c} roughness={.5} /></mesh>;

const LiftDoor = ({ y, floor }: { y: number; floor: Lv }) => {
  const a = useRef<THREE.Mesh>(null), b = useRef<THREE.Mesh>(null);
  useFrame(() => { const o = LIFT.at === floor ? LIFT.door : 0; if (a.current) a.current.position.x = LIFT_X - .5 - o * .5; if (b.current) b.current.position.x = LIFT_X + .5 + o * .5; });
  return <group position={[0, y, 0]}>
    <mesh ref={a} position={[LIFT_X - .5, 1.3, -9.9]}><boxGeometry args={[1, 2.6, .08]} /><meshStandardMaterial color="#cfd5d8" metalness={.7} roughness={.25} /></mesh>
    <mesh ref={b} position={[LIFT_X + .5, 1.3, -9.9]}><boxGeometry args={[1, 2.6, .08]} /><meshStandardMaterial color="#cfd5d8" metalness={.7} roughness={.25} /></mesh>
    <B p={[LIFT_X, 2.72, -9.9]} s={[2.5, .24, .14]} c="#c9a64b" /><B p={[LIFT_X - 1.2, 1.3, -9.9]} s={[.12, 2.6, .14]} c="#c9a64b" /><B p={[LIFT_X + 1.2, 1.3, -9.9]} s={[.12, 2.6, .14]} c="#c9a64b" />
    <B p={[LIFT_X, 3.55, -9.9]} s={[2.5, 1.5, .1]} c="#9aa3a8" />
  </group>;
};
/** The animated glass lift car: rides between the floors through a hole in the upper slab. */
function LiftCar() {
  const car = useRef<THREE.Group>(null), da = useRef<THREE.Mesh>(null), db = useRef<THREE.Mesh>(null);
  const [txt, setTxt] = useState("G");
  const last = useRef("G");
  useFrame((_, dt) => {
    liftTick(Math.min(dt, .05));
    if (car.current) car.current.position.y = LIFT.y;
    const o = LIFT.door;
    if (da.current) da.current.position.x = -.5 - o * .5;
    if (db.current) db.current.position.x = .5 + o * .5;
    const t = LIFT.busy && LIFT.phase === "moving" ? (LIFT.to > LIFT.from ? "▲" : "▼") : LIFT.y > U / 2 ? "1" : "G";
    if (t !== last.current) { last.current = t; setTxt(t); }
  });
  const glass = <meshStandardMaterial color="#bfe6f2" transparent opacity={.32} roughness={.1} metalness={.2} />;
  return <>
    {/* shaft: side panels and a full-height back, open at the front landings */}
    <B p={[LIFT_X - 1.25, (U + 4.2) / 2, LIFT_Z]} s={[.1, U + 4.2, 2.1]} c="#9aa3a8" />
    <B p={[LIFT_X + 1.25, (U + 4.2) / 2, LIFT_Z]} s={[.1, U + 4.2, 2.1]} c="#9aa3a8" />
    <B p={[LIFT_X, (U + 4.2) / 2, -11.92]} s={[2.5, U + 4.2, .08]} c="#8a9298" />
    <LiftDoor y={0} floor={0} /><LiftDoor y={U} floor={1} />
    <group ref={car} position={[LIFT_X, 0, LIFT_Z]}>
      <B p={[0, .03, 0]} s={[2, .06, 1.8]} c="#2a2a2e" /><B p={[0, .07, 0]} s={[1.7, .02, 1.5]} c="#c9a64b" />
      <B p={[0, 2.74, 0]} s={[2, .1, 1.8]} c="#8a8f94" /><B p={[0, 2.67, 0]} s={[1.5, .04, 1.3]} c="#fff3c8" glow />
      <B p={[0, 1.35, -.86]} s={[1.9, 2.6, .05]} c="#b9c2c7" /><B p={[0, 1.35, -.82]} s={[1.5, 1.9, .02]} c="#e8f2f6" glow o={.35} />
      <mesh position={[-.97, 1.35, 0]}><boxGeometry args={[.03, 2.6, 1.7]} />{glass}</mesh>
      <mesh position={[.97, 1.35, 0]}><boxGeometry args={[.03, 2.6, 1.7]} />{glass}</mesh>
      {[-1, 1].map(s => <B key={s} p={[s * .98, 1.35, .88]} s={[.06, 2.6, .06]} c="#c9a64b" />)}
      <B p={[0, 1.0, -.82]} s={[1.9, .05, .06]} c="#c9a64b" />
      <B p={[.8, 1.25, -.8]} s={[.18, .5, .04]} c="#2a2a2a" />
      <mesh ref={da} position={[-.5, 1.3, .9]}><boxGeometry args={[1, 2.6, .05]} /><meshStandardMaterial color="#d7dde0" metalness={.7} roughness={.25} transparent opacity={.85} /></mesh>
      <mesh ref={db} position={[.5, 1.3, .9]}><boxGeometry args={[1, 2.6, .05]} /><meshStandardMaterial color="#d7dde0" metalness={.7} roughness={.25} transparent opacity={.85} /></mesh>
      <Html position={[0, 2.45, .86]} center distanceFactor={9} zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}><div style={{ background: "#111", color: "#ff9a3c", font: "800 12px ui-monospace,monospace", padding: "1px 8px", borderRadius: 4, border: "1px solid #c9a64b" }}>{txt}</div></Html>
      <pointLight position={[0, 2.4, 0]} intensity={4} distance={5} color="#fff0c8" />
    </group>
  </>;
}

/** Name plates over the Executive Council chamber chairs: the live Governor, Deputy Governor and Commissioners take the seats in order (server roster, refreshed every 30 s). */
function CabinetPlates() {
  const [seats, setSeats] = useState<{ title: string; name: string }[]>([]);
  useEffect(() => { let alive = true; const go = () => void rp<{ title: string; name: string }[]>("gov_cabinet_seats").then(r => { if (alive) setSeats(Array.isArray(r) ? r : []); }).catch(() => {}); go(); const t = window.setInterval(go, 30000); return () => { alive = false; window.clearInterval(t); }; }, []);
  const r = ROOMS.find(x => x.kind === "council"); if (!r) return null;
  const side = r.x0 < 0 ? -1 : 1, zc = (r.z0 + r.z1) / 2, len = 7.5, cnt = 5, out: ReactNode[] = [];
  for (let i = 0; i < cnt; i++) for (const row of [0, 1]) {
    const idx = i * 2 + row, who = seats[idx], dx = 6.8 - len / 2 + .8 + i * ((len - 1.6) / (cnt - 1));
    out.push(<Html key={idx} position={[side * (10 + dx), U + 1.55, zc + (row ? 1.7 : -1.7)]} center distanceFactor={9} zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
      <div style={{ background: who ? "rgba(12,32,22,.86)" : "rgba(30,30,30,.55)", color: who ? "#f6e7b4" : "#9aa", border: "1px solid rgba(214,183,110,.6)", borderRadius: 6, padding: "1px 6px", font: "700 9px system-ui", whiteSpace: "nowrap", textAlign: "center" }}>
        {who ? <>{who.name}<div style={{ fontWeight: 500, fontSize: 7, opacity: .8 }}>{who.title}</div></> : "Vacant seat"}</div></Html>);
  }
  return <>{out}</>;
}

export function GovernmentHouseScene({ level, overview, lite, onFloorClick }: { level: Lv; overview: boolean; lite: boolean; onFloorClick: (x: number, z: number) => void }) {
  const skin = skinFor("government");
  const click = (e: { point: { x: number; z: number }; stopPropagation?: () => void }) => onFloorClick(e.point.x, e.point.z);
  const rooms = roomsOn(level);
  return <group>
    {/* floors */}
    <TexturedFloor skin={skin} w={44} d={29} x={0} z={2.5} onClick={level === 0 ? click : undefined as never} />
    <TexturedFloor skin={skin} w={20} d={10} x={0} z={-17} onClick={level === 0 ? click : undefined as never} />
    {ROOMS.filter(r => r.lv === 0 && r.id !== "hall").map(r => <mesh key={r.id} position={[(r.x0 + r.x1) / 2, .02, (r.z0 + r.z1) / 2]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[r.x1 - r.x0 - .4, r.z1 - r.z0 - .4]} /><meshStandardMaterial color={r.tint} roughness={.95} /></mesh>)}
    {/* upper floor: solid slabs on the upper level; from the ground floor only their undersides (down-facing planes) are drawn, so the ceiling is there but never blocks the overview camera */}
    {level === 1 ? <>
      {SLABS.map((r, i) => <Slab key={i} r={r} />)}
      {ROOMS.filter(r => r.lv === 1).map(r => <mesh key={r.id} position={[(r.x0 + r.x1) / 2, U + .01, (r.z0 + r.z1) / 2]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[r.x1 - r.x0 - .4, r.z1 - r.z0 - .4]} /><meshStandardMaterial color={r.tint} roughness={.9} /></mesh>)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, U + .03, -2.5]} onClick={click}><planeGeometry args={[44, 39]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
      {[-1, 1].map(s => <mesh key={s} position={[s * 7.8, U + .55, 5.25]}><boxGeometry args={[.06, 1.1, 22.5]} /><meshStandardMaterial color="#9cc8e0" transparent opacity={.4} /></mesh>)}
      {[-1, 1].map(s => <mesh key={"g" + s} position={[s * 1.9, U + .55, -6]}><boxGeometry args={[2.8, 1.1, .06]} /><meshStandardMaterial color="#9cc8e0" transparent opacity={.4} /></mesh>)}
    </> : SLABS.map((r, i) => <mesh key={i} position={[r[0], U - .3, r[1]]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[r[2] * 2, r[3] * 2]} /><meshStandardMaterial color={TONE.slab} roughness={.6} /></mesh>)}
    <LiftCar />
    {level === 1 && !lite && <CabinetPlates />}
    {/* walls: the upper floor's walls exist only while you are upstairs */}
    {WALLS.filter(w => w.lv === 0 || level === 1).map((w, i) => <WallMesh key={i} w={w} lv={w.lv} />)}
    {/* doors, signboards */}
    {DOORS.filter(d => d.lv <= level).map((d, i) => <Door3 key={i} {...d} y={d.lv ? U : 0} />)}
    {ROOMS.filter(r => r.lv === level).map(r => {
      const mid = (r.z0 + r.z1) / 2, wing = r.id.length === 3 && r.id !== "hall";
      const pos: [number, number, number] = wing ? [r.x0 < 0 ? -9.2 : 9.2, (level ? U : 0) + 3.15, mid] : r.id === "hall" ? [0, 3.4, -11.4] : r.id === "gov" ? [-5, U + 3.3, -11.5] : r.id === "gwait" ? [6, U + 3.3, -11.5] : [r.x0 + 1.6, U + 3.3, r.z1 - .4];
      return <Label3 key={r.id} x={pos[0]} y={pos[1]} z={pos[2]} text={r.name} {...(r.rule ? { sub: "🔒 " + govRuleText(r) } : {})} />;
    })}
    {/* roof: down-facing planes only (visible from inside, invisible from the overview camera above) */}
    <mesh position={[0, U + 4.0, -2.5]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[44, 39]} /><meshStandardMaterial color="#f1ecdc" roughness={.8} /></mesh>
    <mesh position={[0, U + 3.99, -2.5]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[20, 28]} /><meshStandardMaterial color="#fff3c8" emissive="#ffeab0" emissiveIntensity={.5} /></mesh>
    {/* furniture & decoration: only the floor you are on (the atrium is open to both) */}
    {FR.map((f, i) => i === 0 ? <group key={i}>{f.node}</group> : i === 1 ? <group key={i}>{level === 0 ? f.node : f.nodeUp}</group> : f.lv === level ? <group key={i}>{f.node}</group> : null)}
    {!lite && [11, 1.5, -6].map(z => <pointLight key={z} position={[0, level ? U + 2 : 5, z]} intensity={level ? 30 : 36} distance={22} color="#ffe6b0" />)}
    <mesh position={[0, .04, 16.6]}><boxGeometry args={[3.6, .06, .4]} /><meshStandardMaterial color="#d6b76e" /></mesh>
  </group>;
}
