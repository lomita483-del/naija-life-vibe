import { useSyncExternalStore } from "react";
import { serverNow } from "@/lib/serverClock";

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
  /** match seconds shown per real second (a 90 minute match is squeezed into a few real minutes) */
  scale: number;
  nextHome: string; nextAway: string; nextAt: number;
};
let S: StadiumMatch = { home: "MICHAEL CITY", away: "VISITORS", homeScore: 0, awayScore: 0, status: "idle", startedAt: null, elapsedSec: 0, tournament: "Michael City Stadium", scale: 1, nextHome: "", nextAway: "", nextAt: 0 };
let v = 0;
const subs = new Set<() => void>();
export function setStadiumMatch(p: Partial<StadiumMatch>) {
  const n = { ...S, ...p }; if ((Object.keys(n) as (keyof StadiumMatch)[]).every(k => n[k] === S[k])) return;
  S = n; v++; subs.forEach(f => f());
}
export function getStadiumMatch() { return S; }
export function useStadiumMatch(): StadiumMatch { useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => v); return S; }
export function matchClock(m: StadiumMatch, now = serverNow()): string {
  const real = m.status === "live" && m.startedAt ? m.elapsedSec + Math.max(0, (now - m.startedAt) / 1000) : m.elapsedSec;
  const s = m.status === "ft" ? 5400 : Math.min(5400, real * m.scale);
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(Math.floor(s % 60)).padStart(2, "0");
}
export function nextCountdown(m: StadiumMatch, now = serverNow()): string {
  if (!m.nextAt) return "";
  const s = Math.max(0, Math.round((m.nextAt - now) / 1000));
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}
