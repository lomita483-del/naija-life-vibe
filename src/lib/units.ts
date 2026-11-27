import { supabase as typedSupabase } from "@/integrations/supabase/client";
import { michaelEstateHomes, michaelStarterHomes } from "@/components/world/michaelCityLayout";
const supabase: any = typedSupabase;

async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args ?? {});
  if (error) throw new Error(error.message || "Request failed");
  return data as T;
}

export type UnitSlot = { slot: number; state: "mine" | "taken" | "vacant"; owner_name: string | null; mode: string | null; rent_until: string | null; invited: boolean };
export type UnitPanelData = { code: string; slots: UnitSlot[] };
export type Knock = { id: string; building_code: string; slot: number; visitor_name: string };
export type Due = { building_code: string; slot: number; area: "estate" | "residential"; mode: string; rent_until: string | null; price: number };
export type Market = { rent_price: number; buy_price: number; buildings: { code: string; vacant: number; slots: { slot: number; vacant: boolean }[] }[] };

export const unitPanel = (code: string) => call<UnitPanelData>("unit_panel", { _code: code });
export const unitEnter = (code: string, slot: number) => call<{ ok: boolean; who: string }>("unit_enter", { _code: code, _slot: slot });
export const unitKnock = (code: string, slot: number) => call<string>("unit_knock", { _code: code, _slot: slot });
export const unitKnockStatus = (id: string) => call<string | null>("unit_knock_status", { _id: id });
export const unitPendingKnocks = () => call<Knock[]>("unit_pending_knocks");
export const unitRespondKnock = (id: string, accept: boolean) => call<void>("unit_respond_knock", { _id: id, _accept: accept });
export const unitInvite = (code: string, slot: number, username: string) => call<{ message: string }>("unit_invite", { _code: code, _slot: slot, _username: username });
export const unitMarket = (area: "estate" | "residential") => call<Market>("unit_market", { _area: area });
export const unitRent = (code: string, slot: number) => call<{ message: string }>("unit_rent_interior", { _code: code, _slot: slot });
export const unitBuyInterior = (code: string, slot: number) => call<{ message: string }>("unit_buy_interior", { _code: code, _slot: slot });
export const unitDues = () => call<Due[]>("unit_dues");
export const unitPayDues = (code: string, slot: number) => call<{ message: string }>("unit_pay_dues", { _code: code, _slot: slot });

export type UnitDoor = { code: string; x: number; z: number; label: string; area: "estate" | "residential" };
let doors: UnitDoor[] | null = null;
/** Front-door points of every estate / residential house (building codes match the database). */
export function unitDoors(): UnitDoor[] {
  if (doors) return doors;
  const out: UnitDoor[] = [];
  michaelEstateHomes().forEach((h, i) => {
    const n = String(i + 1).padStart(2, "0");
    out.push({ code: "est-" + n, label: "Estate House " + (i + 1), area: "estate", x: h.x + Math.sin(h.yaw) * 4.6, z: h.z + Math.cos(h.yaw) * 4.6 });
  });
  michaelStarterHomes().forEach((h, i) => {
    const n = String(i + 1).padStart(2, "0");
    out.push({ code: "res-" + n, label: "Residential House " + (i + 1), area: "residential", x: h.x + Math.sin(h.yaw) * 4.6, z: h.z + Math.cos(h.yaw) * 4.6 });
  });
  return (doors = out);
}
export const nearestDoor = (x: number, z: number, r = 5): UnitDoor | null => {
  let best: UnitDoor | null = null, bd = r * r;
  for (const d of unitDoors()) { const dd = (d.x - x) ** 2 + (d.z - z) ** 2; if (dd < bd) { bd = dd; best = d; } }
  return best;
};
export const unitLocation = (code: string, slot: number, label: string) => ({
  id: `unit:${code}:${slot}`, slug: `unit-${code}-${slot}`, name: `${label} · Interior ${slot}`, city_id: "michael_city", description: "Private interior",
});
