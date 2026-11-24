import { useSyncExternalStore } from "react";
import { rp } from "@/lib/civic";

export type EditKind = "road" | "car" | "npc" | "construction" | "land" | "bridge" | "model";
export type CityEdit = { id: string; kind: EditKind; data: any };
export type FurnOv = { x: number; z: number; rot: number };
export type FurnSel = { building: string; idx: number; x: number; z: number; rot: number; w: number; d: number } | null;

type State = { admin: boolean; edits: CityEdit[]; furn: Record<string, Record<string, FurnOv>>; sel: FurnSel; furnMode: boolean; building: string | null; draft: [number, number][]; curveDraft: boolean; v: number };
const S: State = { admin: false, edits: [], furn: {}, sel: null, furnMode: false, building: null, draft: [], curveDraft: false, v: 0 };
const subs = new Set<() => void>();
const emit = () => { S.v++; subs.forEach(f => f()); };
export const edState = S;
export function useEditor() { useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => S.v); return S; }

export async function loadAdmin() { try { S.admin = !!(await rp<boolean>("city_is_admin")); } catch { S.admin = false; } emit(); return S.admin; }
export async function loadEdits(city: string) { try { const r = await rp<CityEdit[]>("city_edit_list", { _city: city }); if (Array.isArray(r)) { S.edits = r; emit(); } } catch { /* offline */ } }
export async function saveEdit(kind: EditKind, data: any, city: string, id: string | null = null) { const rid = await rp<string>("city_edit_save", { _id: id, _kind: kind, _data: data, _city: city }); await loadEdits(city); return rid; }
export async function deleteEdit(id: string, city: string) { await rp("city_edit_delete", { _id: id }); await loadEdits(city); }
export async function loadFurn(building: string) {
  try { const r = await rp<{ key: string; x: number; z: number; rot: number }[]>("city_furn_list", { _building: building }); const m: Record<string, FurnOv> = {}; for (const o of r ?? []) m[o.key] = { x: Number(o.x), z: Number(o.z), rot: Number(o.rot) }; S.furn[building] = m; emit(); } catch { /* ignore */ }
}
export async function setFurn(building: string, key: string, o: FurnOv) { (S.furn[building] ??= {})[key] = o; emit(); await rp("city_furn_set", { _building: building, _key: key, _x: o.x, _z: o.z, _rot: o.rot }); }
export async function resetFurn(building: string, key: string | null) { if (key) delete S.furn[building]?.[key]; else S.furn[building] = {}; emit(); await rp("city_furn_reset", { _building: building, _key: key }); }
export function selectFurn(s: FurnSel) { S.sel = s; emit(); }
export function setFurnMode(on: boolean) { S.furnMode = on; if (!on) S.sel = null; emit(); }
export function draftAdd(p: [number, number]) { S.draft = [...S.draft, p]; emit(); }
export function draftClear() { S.draft = []; emit(); }
export async function gotoCity(city: "oasis" | "michael_city") { return rp<{ location_id: string; location_name: string; city: string }>("admin_goto_city", { _city: city }); }
export function setBuilding(b: string | null) { if (S.building === b) return; S.building = b; if (!b) { S.sel = null; S.furnMode = false; } emit(); }

/** Catmull-Rom smoothing for curved roads and lands (closed = loop). */
export function curvePts(p: [number, number][], closed = false, per = 6): [number, number][] {
  if (p.length < 3) return p;
  const n = p.length, g = (i: number) => closed ? p[(i + n) % n]! : p[Math.max(0, Math.min(n - 1, i))]!, out: [number, number][] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < per; k++) {
    const t = k / per, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), t2 = t * t, t3 = t2 * t;
    const f = (j: 0 | 1) => .5 * (2 * b[j] + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t3);
    out.push([f(0), f(1)]);
  }
  if (!closed) out.push(p[n - 1]!);
  return out;
}
/** Land outline: two points = a rectangle between them, three or more = a polygon (optionally curved). */
export function landOutline(d: any): [number, number][] {
  const P: [number, number][] = d.pts ?? [];
  if (P.length === 2) { const [a, b] = P as [[number, number], [number, number]]; return [[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]]; }
  return d.curve && P.length >= 3 ? curvePts(P, true, 8) : P;
}
export function setCurveDraft(b: boolean) { S.curveDraft = b; emit(); }
