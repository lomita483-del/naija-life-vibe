import { useSyncExternalStore } from "react";
/** "Smooth mode": drops the extra effects (snow, Christmas dressing, crowds, parked cars, signals, distant hills) and renders at lower resolution.
 *  Turns on by itself if the game still runs slowly in Lite, or manually from the lobby. Saved in this browser only. */
const KEY = "oasis-smooth";
const listeners = new Set<() => void>();
export const isSmooth = (): boolean => { try { return window.localStorage.getItem(KEY) === "1"; } catch { return false; } };
export function setSmooth(on: boolean) { try { window.localStorage.setItem(KEY, on ? "1" : "0"); } catch { /* ignore */ } listeners.forEach(f => f()); }
export const useSmooth = (): boolean => useSyncExternalStore(f => { listeners.add(f); return () => { listeners.delete(f); }; }, isSmooth, () => false);
