import { useSyncExternalStore } from "react";

/**
 * Live match state shown on the stadium scoreboards.
 * This is the single place the scoreboards read from. Nothing writes real match data yet:
 * a future server-validated match system should call `setStadiumMatch` from its realtime subscription.
 */
export type StadiumMatch = {
  home: string; away: string; homeScore: number; awayScore: number;
  /** "idle" shows the welcome board, "live" runs the clock from `startedAt`, "ft" freezes at `elapsedSec`. */
  status: "idle" | "live" | "half" | "ft";
  startedAt: number | null; elapsedSec: number; tournament: string;
};
let S: StadiumMatch = { home: "MICHAEL CITY", away: "VISITORS", homeScore: 0, awayScore: 0, status: "idle", startedAt: null, elapsedSec: 0, tournament: "Michael City Stadium" };
let v = 0;
const subs = new Set<() => void>();
export function setStadiumMatch(p: Partial<StadiumMatch>) { S = { ...S, ...p }; v++; subs.forEach(f => f()); }
export function getStadiumMatch() { return S; }
export function useStadiumMatch(): StadiumMatch { useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => v); return S; }
export function matchClock(m: StadiumMatch, now = Date.now()): string {
  const s = m.status === "live" && m.startedAt ? m.elapsedSec + Math.max(0, (now - m.startedAt) / 1000) : m.elapsedSec;
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(Math.floor(s % 60)).padStart(2, "0");
}
