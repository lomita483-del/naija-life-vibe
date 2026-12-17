import { useEffect, useState } from "react";
export type Lights = "auto" | "on" | "off";
export type Bright = "dim" | "normal" | "bright";
type Look = { lights: Lights; bright: Bright };
const KEY = "homeLook";
let cur: Look = (() => { try { const v = JSON.parse(localStorage.getItem(KEY) || "{}"); return { lights: ["auto", "on", "off"].includes(v.lights) ? v.lights : "auto", bright: ["dim", "normal", "bright"].includes(v.bright) ? v.bright : "normal" }; } catch { return { lights: "auto", bright: "normal" }; } })();
const subs = new Set<() => void>();
export const setHomeLook = (p: Partial<Look>) => { cur = { ...cur, ...p }; try { localStorage.setItem(KEY, JSON.stringify(cur)); } catch { /* optional */ } subs.forEach(f => f()); };
export function useHomeLook(): Look { const [, n] = useState(0); useEffect(() => { const f = () => n(x => x + 1); subs.add(f); return () => { subs.delete(f); }; }, []); return cur; }
const lagosHour = () => Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Africa/Lagos" }).format(new Date())) % 24;
/** Multiplier applied to the interior's ambient and sun light. */
export function lightFactor(l: Look): number {
  const night = lagosHour() >= 19 || lagosHour() < 6;
  const lamps = l.lights === "on" ? 1.1 : l.lights === "off" ? (night ? .45 : .8) : (night ? .9 : 1);
  return lamps * (l.bright === "dim" ? .75 : l.bright === "bright" ? 1.3 : 1);
}
