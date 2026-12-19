import { useEffect, useState } from "react";
import { toast } from "sonner";
import { rp } from "@/lib/civic";

/** City grid. Must stay in step with public._grid_on in supabase/migrations/20261218200000_home_power.sql. */
export function gridOn(ms = Date.now()): boolean {
  const sec = Math.floor(ms / 1000), blk = Math.floor(sec / 10800), m = Math.floor((sec % 10800) / 60), hv = (blk * 7919 + 13) % 101;
  if (hv % 100 >= 20) return true;
  const s = (hv * 37) % 120, len = 20 + (hv * 53) % 40;
  return !(m >= s && m < s + len);
}
/** Minutes until the grid next switches on or off (scans up to 36 hours). */
export function gridFlipInMin(ms = Date.now()): number {
  const now = gridOn(ms);
  for (let i = 1; i <= 36 * 60; i++) if (gridOn(ms + i * 60000) !== now) return i;
  return 36 * 60;
}
export const fmtMin = (m: number) => m >= 120 ? Math.round(m / 60) + " h" : m >= 60 ? Math.floor(m / 60) + " h " + (m % 60) + " min" : m + " min";

export type PowerDevice = { id: string; item: string; name: string; kind: "generator" | "inverter"; on: boolean; fuel: number; tank: number; charge: number; batt: number; solar: number; stored: boolean };
export type PowerState = { grid_on: boolean; units: number; source: "grid" | "inverter" | "generator" | "none"; unit_price: number; fuel_price: number; balance: number; devices: PowerDevice[] };

// ---------------------------------------------------------------- appliances ----------------------------------------------------------
export type ApplianceKind = "light" | "fan" | "tv" | "speaker" | "console" | "pc" | "fridge" | "power";
type ItemLike = { id: string; name: string; category: string; shape?: string };
/** units/hour drawn while switched on */
export const WEIGHT: Record<ApplianceKind, number> = { light: .1, fan: .15, tv: .2, speaker: .15, console: .2, pc: .2, fridge: .2, power: 0 };
export function applianceKind(it: ItemLike): ApplianceKind | null {
  const id = it.id.toLowerCase(), n = it.name.toLowerCase();
  if (it.shape === "generator" || it.shape === "inverter" || it.category === "Power") return "power";
  if (/fridge/.test(id)) return "fridge";
  if (/ceiling_fan|_fan$/.test(id)) return "fan";
  if (/speaker/.test(id)) return "speaker";
  if (/console/.test(id)) return "console";
  if (/(tv_[ab]|tv-wall|gaming_screen|old_screen|monitor)/.test(id) || (/\btv\b/.test(n) && !/stand/.test(n))) return "tv";
  if (/(_pc$|laptop)/.test(id)) return "pc";
  if (/(lamp|ceiling_light|wall_light|vaselamp)/.test(id) && it.category !== "Walls") return "light";
  return null;
}
export const switchable = (k: ApplianceKind | null) => !!k && k !== "fridge" && k !== "power";

const AKEY = "home-appliances-v1";
const aSubs = new Set<() => void>();
let aMap: Record<string, boolean> = (() => { try { return JSON.parse(localStorage.getItem(AKEY) || "{}"); } catch { return {}; } })();
/** Everything is switched on by default (so a powered home comes alive by itself); speakers start off so music never blasts unasked. */
export const applianceOn = (pid: string, k: ApplianceKind | null) => pid in aMap ? !!aMap[pid] : k !== "speaker";
export function setAppliance(pid: string, on: boolean) { aMap = { ...aMap, [pid]: on }; try { localStorage.setItem(AKEY, JSON.stringify(aMap)); } catch { /* optional */ } aSubs.forEach(f => f()); }
export function useAppliances() { const [, n] = useState(0); useEffect(() => { const f = () => n(x => x + 1); aSubs.add(f); return () => { aSubs.delete(f); }; }, []); return aMap; }

// ---------------------------------------------------------------- supply status -------------------------------------------------------
let state: PowerState | null = null;
const pSubs = new Set<() => void>();
const emit = () => pSubs.forEach(f => f());
export const powerNow = () => state;
export function usePower(): PowerState | null { const [, n] = useState(0); useEffect(() => { const f = () => n(x => x + 1); pSubs.add(f); return () => { pSubs.delete(f); }; }, []); return state; }
/** True when something is actually supplying electricity. Unknown (not loaded yet) counts as powered so nothing flashes dark on load. */
export const hasPower = (s: PowerState | null) => !s || s.source !== "none";

function apply(next: PowerState, announce: boolean) {
  const prev = state; state = next;
  if (announce && prev) {
    if (prev.source !== "none" && next.source === "none") toast.error(next.grid_on ? "Your meter has run out of units. The house is dark." : "Power cut! The house is dark. Buy units, start a generator, or switch on an inverter.", { duration: 7000 });
    else if (prev.source === "none" && next.source !== "none") toast.success(next.source === "grid" ? "Power is back." : next.source === "generator" ? "Generator running." : "Inverter running.");
    else if (prev.source === "grid" && next.source !== "grid" && next.source !== "none") toast.message(next.source === "generator" ? "Grid is off. Your generator took over." : "Grid is off. Your inverter took over.");
  }
  emit();
}
export async function refreshPower(announce = false) { try { apply(await rp<PowerState>("power_status"), announce); } catch { /* signed out or offline */ } }
export async function tickPower(load: number) { try { apply(await rp<PowerState>("power_tick", { _load: Math.round(load * 100) / 100 }), true); } catch { /* keep last state */ } }
export async function buyUnits(naira: number) { const r = await rp<{ message: string }>("power_buy_units", { _naira: naira }); await refreshPower(); window.dispatchEvent(new Event("lagos-refresh-player")); return r.message; }
export async function toggleDevice(id: string) { const r = await rp<{ message: string }>("power_device_toggle", { _fid: id }); await refreshPower(true); return r.message; }
export async function buyFuel(id: string, liters: number) { const r = await rp<{ message: string }>("power_fuel_buy", { _fid: id, _liters: liters }); await refreshPower(); window.dispatchEvent(new Event("lagos-refresh-player")); return r.message; }

/** While mounted: load status, send a tick every minute with the current load, and react straight away when the grid flips. */
export function usePowerTicks(getLoad: () => number) {
  useEffect(() => {
    void refreshPower();
    let last = gridOn();
    const t1 = window.setInterval(() => void tickPower(getLoad()), 60000);
    const t2 = window.setInterval(() => { const g = gridOn(); if (g !== last) { last = g; void tickPower(getLoad()); } }, 5000);
    return () => { window.clearInterval(t1); window.clearInterval(t2); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}

export const lagosNight = () => { const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Africa/Lagos" }).format(new Date())) % 24; return h >= 19 || h < 6; };
