import { useSyncExternalStore } from "react";
import { applyRoadFixes } from "@/components/world/michaelCityLayout";
import { rp } from "@/lib/civic";

export type EditKind = "road" | "car" | "npc" | "construction" | "land" | "bridge" | "model";
export type CityEdit = { id: string; kind: EditKind; data: any };
export type FurnOv = { x: number; z: number; rot: number };
export type FurnSel = { building: string; idx: number; x: number; z: number; rot: number; w: number; d: number } | null;

type State = { admin: boolean; edits: CityEdit[]; furn: Record<string, Record<string, FurnOv>>; sel: FurnSel; furnMode: boolean; building: string | null; draft: [number, number][]; curveDraft: boolean; pinEdit: string | null; v: number };
const S: State = { admin: false, edits: [], furn: {}, sel: null, furnMode: false, building: null, draft: [], curveDraft: false, pinEdit: null, v: 0 };
const subs = new Set<() => void>();
const emit = () => { S.v++; subs.forEach(f => f()); };
export const edState = S;
export function useEditor() { useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => S.v); return S; }

export async function loadAdmin() { try { S.admin = !!(await rp<boolean>("city_is_admin")); } catch { S.admin = false; } emit(); return S.admin; }
export async function loadEdits(city: string) { try { const r = await rp<CityEdit[]>("city_edit_list", { _city: city }); if (Array.isArray(r)) { S.edits = r; emit(); } } catch { /* offline */ } }
export async function saveEdit(kind: EditKind, data: any, city: string, id: string | null = null) { const rid = await rp<string>("city_edit_save", { _id: id, _kind: kind, _data: data, _city: city }); await loadEdits(city); return rid; }
export async function deleteEdit(id: string, city: string) { await rp("city_edit_delete", { _id: id }); await loadEdits(city); }
export const ROADS = "__roads__";
export async function loadFurn(building: string) {
  try { const r = await rp<{ key: string; x: number; z: number; rot: number }[]>("city_furn_list", { _building: building }); const m: Record<string, FurnOv> = {}; for (const o of r ?? []) m[o.key] = { x: Number(o.x), z: Number(o.z), rot: Number(o.rot) }; S.furn[building] = m; if (building === ROADS) applyRoadFixes(m); emit(); } catch { /* ignore */ }
}
export async function setFurn(building: string, key: string, o: FurnOv) { (S.furn[building] ??= {})[key] = o; if (building === ROADS) applyRoadFixes(S.furn[building]!); emit(); await rp("city_furn_set", { _building: building, _key: key, _x: o.x, _z: o.z, _rot: o.rot }); }
export async function resetFurn(building: string, key: string | null) { if (key) delete S.furn[building]?.[key]; else S.furn[building] = {}; if (building === ROADS) applyRoadFixes(S.furn[building] ?? {}); emit(); await rp("city_furn_reset", { _building: building, _key: key }); }
export function selectFurn(s: FurnSel) { S.sel = s; emit(); }
export function setFurnMode(on: boolean) { S.furnMode = on; if (!on) S.sel = null; emit(); }
export function draftAdd(p: [number, number]) { S.draft = [...S.draft, p]; emit(); }
export function draftClear() { S.draft = []; emit(); }
export async function gotoCity(city: "oasis" | "michael_city") { return rp<{ location_id: string; location_name: string; city: string }>("admin_goto_city", { _city: city }); }
export function setBuilding(b: string | null) { if (S.building === b) return; S.building = b; if (!b) { S.sel = null; S.furnMode = false; } emit(); }

export { curvePts, landOutline } from "@/lib/curves";
export function setCurveDraft(b: boolean) { S.curveDraft = b; emit(); }
/** Show draggable pins (the road's skeleton) for one placed road / land / bridge, or hide them with null. */
export function setPinEdit(id: string | null) { S.pinEdit = S.pinEdit === id ? null : id; emit(); }
