import type { InteriorSpot, InteriorStaff } from "@/components/game/MichaelCityInteriorRoom";

/** Shared data-driven floor-plan kit (no React): the Pl builder, plan type and furniture helpers used by the university and court interiors. */
export type Rect = [number, number, number, number];
export type BoxOpt = { y?: number; blk?: boolean; glow?: string; o?: number };
export type UBox = { x: number; z: number; w: number; d: number; h: number; c: string; y: number; glow?: string; o?: number };
export type Wl = UBox & { glass: boolean };
export type UniPlan = { w: number; d: number; floor: string; wall: string; accent: string; boxes: UBox[]; walls: Wl[]; blocks: Rect[]; spots: InteriorSpot[]; staff: InteriorStaff[]; labels: { x: number; z: number; text: string }[]; floors: { x: number; z: number; w: number; d: number; c: string }[]; locks?: PlanLock[] };
/** A restricted doorway/area: blocked unless the player's court access includes `zone`. */
export type PlanLock = { x: number; z: number; hx: number; hz: number; zone: string; label: string };

export const WOOD = "#8a6549", DARK = "#2f3a40", LIGHT = "#e9e4d6", GREEN = "#1d5a3a", GOLD = "#c9a64b", BLUE = "#2f5d86", RED = "#9a3a3a", GREY = "#8d949a", SOFA = "#3f6b5c", WHITE = "#f4f1e8", BOOK = "#a06d45";

export class Pl {
  boxes: UBox[] = []; walls: Wl[] = []; blocks: Rect[] = []; spots: InteriorSpot[] = []; staff: InteriorStaff[] = []; labels: { x: number; z: number; text: string }[] = []; floors: UniPlan["floors"] = []; locks: PlanLock[] = [];
  constructor(public w: number, public d: number, public floor: string, public wall: string, public accent: string) {}
  box(x: number, z: number, w: number, d: number, h: number, c: string, o: BoxOpt = {}) {
    this.boxes.push({ x, z, w, d, h, c, y: o.y ?? 0, ...(o.glow ? { glow: o.glow } : {}), ...(o.o ? { o: o.o } : {}) });
    if (o.blk !== false && h > .3 && (o.y ?? 0) < .6) this.blocks.push([x, z, w / 2, d / 2]);
  }
  deco(x: number, z: number, w: number, d: number, h: number, c: string, y = 0, glow?: string) { this.box(x, z, w, d, h, c, { blk: false, y, ...(glow ? { glow } : {}) }); }
  /** Axis-aligned partition from (x0,z0) to (x1,z1) with door gaps [centre, width] measured along the wall. */
  wl(x0: number, z0: number, x1: number, z1: number, gaps: [number, number][] = [], glass = false, h = 3.1) {
    const horiz = Math.abs(z1 - z0) < .01, a = horiz ? Math.min(x0, x1) : Math.min(z0, z1), b = horiz ? Math.max(x0, x1) : Math.max(z0, z1);
    const cuts = [...gaps].sort((p, q) => p[0] - q[0]); let cur = a;
    const seg = (s: number, e: number) => {
      if (e - s < .2) return; const mid = (s + e) / 2, len = e - s;
      const bx: Wl = horiz ? { x: mid, z: z0, w: len, d: .3, h, c: glass ? "#8fc3d0" : this.wall, y: 0, glass } : { x: x0, z: mid, w: .3, d: len, h, c: glass ? "#8fc3d0" : this.wall, y: 0, glass };
      this.walls.push(bx); this.blocks.push([bx.x, bx.z, bx.w / 2, bx.d / 2]);
    };
    for (const [m, gw] of cuts) { seg(cur, m - gw / 2); cur = m + gw / 2; }
    seg(cur, b);
  }
  /** A closed room (four walls) with a door in the given side. */
  room(x0: number, z0: number, x1: number, z1: number, door: "n" | "s" | "e" | "w", at?: number, gw = 1.8, glass = false) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, g = (side: string, mid: number): [number, number][] => door === side ? [[at ?? mid, gw]] : [];
    this.wl(x0, z0, x1, z0, g("n", cx), glass); this.wl(x0, z1, x1, z1, g("s", cx), glass); this.wl(x0, z0, x0, z1, g("w", cz), glass); this.wl(x1, z0, x1, z1, g("e", cz), glass);
  }
  lock(x: number, z: number, hx: number, hz: number, zone: string, label: string) { this.locks.push({ x, z, hx, hz, zone, label }); }
  floorTint(x: number, z: number, w: number, d: number, c: string) { this.floors.push({ x, z, w, d, c }); }
  label(x: number, z: number, text: string) { this.labels.push({ x, z, text }); }
  spot(x: number, z: number, icon: string, label: string, line: string, extra: Partial<InteriorSpot> = {}) { this.spots.push({ x, z, icon, label, line, ...extra }); }
  npc(name: string, x: number, z: number, gender: "male" | "female", shirt: string) { this.staff.push({ name, x, z, gender, shirt }); }
  // ---- furniture
  desk(x: number, z: number, c = WOOD, w = 1.6) { this.box(x, z, w, .8, .78, c); this.deco(x, z + .75, .6, .55, .5, "#46525a"); }
  pc(x: number, z: number) { this.box(x, z, 1.5, .8, .76, "#d8d6cf"); this.deco(x, z - .15, .7, .08, .5, "#10222c", .78, "#2d6f8a"); this.deco(x, z + .7, .6, .55, .5, "#3a4046"); }
  counter(x: number, z: number, w: number, c = WOOD) { this.box(x, z, w, 1.1, 1.15, c); this.deco(x, z, w + .2, 1.3, .08, "#d9c29a", 1.15); }
  shelf(x: number, z: number, w = 2.4, c = BOOK, ry = false) { const [a, b] = ry ? [.55, w] : [w, .55]; this.box(x, z, a, b, 2.2, c); for (const y of [.5, 1.1, 1.7]) this.deco(x, z, ry ? .62 : w - .1, ry ? w - .1 : .62, .3, y === 1.1 ? "#e5b343" : "#c0553f", y); }
  table(x: number, z: number, r = 1.8, c = "#9a7048") { this.box(x, z, r, r * .7, .78, c); }
  stools(x: number, z: number, r: number, n = 4) { for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; this.deco(x + Math.cos(a) * r, z + Math.sin(a) * r * .8, .5, .5, .5, "#394548"); } }
  sofa(x: number, z: number, w = 3, c = SOFA) { this.box(x, z, w, .95, .5, c); this.deco(x, z + (z > 0 ? .4 : -.4), w, .2, .9, c); }
  bench(x: number, z: number, w: number, c = "#7d5b3c") { this.box(x, z, w, .7, .85, c); }
  bed(x: number, z: number, c = "#e8ecea") { this.box(x, z, 1.1, 2.1, .5, "#6a7a80"); this.deco(x, z + .1, 1.0, 1.7, .25, c, .5); this.deco(x, z - .8, .7, .4, .15, "#fff", .75); }
  locker(x: number, z: number, w: number, c = "#5b6e7c") { this.box(x, z, w, .55, 2.0, c); }
  board(x: number, z: number, w = 4, wallz = true, c = "#eef2ee") { this.deco(x, z, wallz ? w : .1, wallz ? .1 : w, 1.3, c, 1.2); }
  screen(x: number, z: number, w = 3, c = "#153e54") { this.deco(x, z, w, .12, w * .5, c, 1.6, c); }
  plant(x: number, z: number) { this.box(x, z, .6, .6, .5, "#8a5a3a"); this.deco(x, z, .8, .8, 1.2, "#3f7a3a", .5); }
  lab(x: number, z: number, w = 3, c = "#dfe3dc") { this.box(x, z, w, 1.2, .95, c); this.deco(x, z, w, 1.2, .06, "#2f4f5a", .95); for (let k = -1; k <= 1; k++) this.deco(x + k * w * .3, z, .3, .3, .35, ["#d9a441", "#4a9bb8", "#9a4ab0"][k + 1]!, 1.0); }
}

/** Tiered rows of lecture benches with a central aisle and lectern. */
export function theatre(p: Pl, zFront: number, rows: number, pitch: number, halfW: number, aisle = 1.4, cx = 0) {
  for (let r = 0; r < rows; r++) { const z = zFront + r * pitch, w = halfW - aisle / 2 - .6; for (const s of [-1, 1]) p.bench(cx + s * (aisle / 2 + .3 + w / 2), z, w, r % 2 ? "#8a6a48" : "#7d5b3c"); p.deco(cx, z, aisle, .6, .04, "#6a4a3a", 0); }
}

const SHIRTS = ["#2f5d86", "#46657a", "#6b4c32", "#2d7a5a", "#7a3b4a", "#3a4a6a"];
const FIRST = ["Ada", "Bayo", "Chidi", "Dayo", "Ebere", "Femi", "Gozie", "Halima", "Ife", "Jide", "Kemi", "Lola", "Musa", "Ngozi", "Obi", "Peju", "Remi", "Sade", "Tayo", "Uche"];
/** Puts an NPC behind the counter/desk of every interaction spot that has no staff member next to it (once per plan). */
export function addDeskNpcs(plan: UniPlan): UniPlan {
  if ((plan as UniPlan & { _desk?: boolean })._desk) return plan; (plan as UniPlan & { _desk?: boolean })._desk = true;
  let n = 0;
  for (const sp of plan.spots) {
    if (plan.staff.some(s => Math.hypot(s.x - sp.x, s.z - sp.z) < 2.6)) continue;
    let best: UBox | null = null, bd = 3;
    for (const b of plan.boxes) {
      if (b.h < .5 || b.h > 2.2 || (b.y ?? 0) > .5) continue;
      const dx = Math.max(Math.abs(sp.x - b.x) - b.w / 2, 0), dz = Math.max(Math.abs(sp.z - b.z) - b.d / 2, 0), d = Math.hypot(dx, dz);
      if (d < bd) { bd = d; best = b; }
    }
    let x = sp.x, z = sp.z - 1.4, ok = false;
    if (best) {
      const vx = best.x - sp.x, vz = best.z - sp.z, alongX = Math.abs(vx) > Math.abs(vz);
      x = alongX ? best.x + Math.sign(vx || 1) * (best.w / 2 + .6) : best.x; z = alongX ? best.z : best.z + Math.sign(vz || -1) * (best.d / 2 + .6);
      ok = !plan.walls.some(w => Math.abs(x - w.x) < w.w / 2 + .3 && Math.abs(z - w.z) < w.d / 2 + .3);
    }
    if (!ok) for (const [ox, oz] of [[0, -1.4], [0, 1.4], [1.4, 0], [-1.4, 0], [1.4, -1.4], [-1.4, -1.4]] as [number, number][]) {
      const cx = sp.x + ox, cz = sp.z + oz;
      if (!plan.blocks.some(([bx, bz, hw, hd]) => Math.abs(cx - bx) < hw + .35 && Math.abs(cz - bz) < hd + .35) && Math.abs(cx) < plan.w / 2 - .6 && Math.abs(cz) < plan.d / 2 - .6) { x = cx; z = cz; ok = true; break; }
    }
    if (!ok) continue;
    plan.staff.push({ name: sp.label.replace(/^(The )/, "") + " " + (n % 2 ? "Attendant" : "Clerk") + " " + FIRST[n % FIRST.length], x, z, gender: n % 3 === 1 ? "male" : "female", shirt: SHIRTS[n % SHIRTS.length]! }); n++;
  }
  return plan;
}
