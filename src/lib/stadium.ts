import { useEffect, useSyncExternalStore } from "react";
import { rp } from "@/lib/civic";
import { serverNow, syncServerClock } from "@/lib/serverClock";
import { setStadiumMatch } from "@/lib/stadiumMatch";

/**
 * Live stadium matches. The database owns the schedule, the (hidden) result, tickets, bets and payouts.
 * The browser only PLAYS the match: 22 NPC players, a ball and the crowd are a pure function of the match seed, the goal
 * timeline and the shared server clock, so everybody in the stadium sees the same match at the same moment.
 */
export type SGoal = { t: number; team: "home" | "away" };
export type SMatch = {
  id: string; home: string; away: string; oh: number; od: number; oa: number; kickoff: number; duration: number; seed: number;
  ticket_price: number; cheer_home: number; cheer_away: number; state: "upcoming" | "live" | "done"; elapsed: number | null;
  ticket: "general" | "vip" | null; my_bet: { pick: string; stake: number; payout: number | null } | null; hg: number | null; ag: number | null; goals: SGoal[];
};
export type SPlan = { id: string; goals: SGoal[]; seed: number; duration: number; kickoff: number };

let loaded = false, matches: SMatch[] = [], plan: SPlan | null = null, atStadium = false, ver = 0, users = 0, timer = 0, tick = 0, loading = false, planLoading = "";
const subs = new Set<() => void>();
const bump = () => { ver++; subs.forEach(f => f()); };
const nowSec = () => serverNow() / 1000;

async function load() {
  if (loading) return; loading = true;
  try {
    const o = await rp<any>("stadium_overview");
    matches = (o?.matches ?? []) as SMatch[]; atStadium = !!o?.at_stadium; loaded = true; bump();
    const cur = matches.find(m => m.state === "live");
    if (cur && plan?.id !== cur.id && planLoading !== cur.id) {
      planLoading = cur.id;
      try { const p = await rp<SPlan | null>("stadium_match_plan", { _match: cur.id }); if (p) { plan = p; bump(); } } catch { /* retried on the next poll */ }
      planLoading = "";
    }
  } catch { /* offline: keep what we have */ }
  loading = false;
}

/** The match that is being played, or about to be / just played (so the players walk out and the final score stays on the board). */
export function matchWindow(t = nowSec()): SMatch | null {
  for (const m of matches) if (t >= m.kickoff - 45 && t <= m.kickoff + m.duration + 75) return m;
  return null;
}
export function nextMatch(t = nowSec()): SMatch | null { return matches.find(m => m.kickoff > t && m.state !== "done") ?? null; }
export function lastDone(t = nowSec()): SMatch | null { let r: SMatch | null = null; for (const m of matches) if (m.kickoff + m.duration <= t && m.state !== "upcoming") r = m; return r; }
export const minuteAt = (elapsed: number, duration: number) => Math.max(0, Math.min(90, Math.floor(elapsed / duration * 90)));
export function scoreAt(goals: SGoal[], elapsed: number): [number, number] { let h = 0, a = 0; for (const g of goals) if (g.t <= elapsed) { if (g.team === "home") h++; else a++; } return [h, a]; }
/** Does this player hold a ticket for a match that has not finished? (client-side door check; cheering is checked by the server) */
export function ticketTier(t = nowSec()): "general" | "vip" | null {
  let best: "general" | "vip" | null = null;
  for (const m of matches) if (m.ticket && m.kickoff + m.duration > t && m.state !== "done") { if (m.ticket === "vip") return "vip"; best = "general"; }
  return best;
}

/** Pushes the live score/clock onto the scoreboards a couple of times a second. */
function publish() {
  const t = nowSec(), w = matchWindow(t), nx = nextMatch(t);
  const base = nx ? { nextHome: nx.home, nextAway: nx.away, nextAt: nx.kickoff * 1000 } : { nextHome: "", nextAway: "", nextAt: 0 };
  if (w && t >= w.kickoff) {
    const el = t - w.kickoff, over = el >= w.duration, p = plan?.id === w.id ? plan.goals : w.goals;
    const [h, a] = over ? [w.hg ?? scoreAt(p, w.duration)[0], w.ag ?? scoreAt(p, w.duration)[1]] : scoreAt(p, el);
    const min = minuteAt(el, w.duration);
    setStadiumMatch({ home: w.home.toUpperCase(), away: w.away.toUpperCase(), homeScore: h, awayScore: a, status: over ? "ft" : min >= 45 && min < 46 ? "half" : "live", startedAt: w.kickoff * 1000, elapsedSec: 0, scale: 5400 / w.duration, tournament: "Michael City League", ...base });
  } else {
    setStadiumMatch({ status: "idle", homeScore: 0, awayScore: 0, startedAt: null, elapsedSec: 0, scale: 1, tournament: "Michael City League", ...base });
  }
}

export function startStadiumFeed() {
  if (users++ > 0) return;
  void syncServerClock().then(() => void load()); void load();
  timer = window.setInterval(() => { void load(); }, 4000);
  tick = window.setInterval(publish, 400);
}
export function stopStadiumFeed() { if (--users > 0) return; users = 0; window.clearInterval(timer); window.clearInterval(tick); }
export const reloadStadium = () => { void load(); };

export function useStadiumFeed() {
  useEffect(() => { startStadiumFeed(); return stopStadiumFeed; }, []);
  useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => ver);
  return { matches, plan, atStadium };
}

// --- the match itself ------------------------------------------------------------------------
export const PITCH = { X: 22, Z: 14 };
const TAU = Math.PI * 2;
const ph = (seed: number, k: number) => ((seed * (k + 1) * 0.6180339 + k * 1.7) % TAU + TAU) % TAU;
const ease = (u: number) => u * u * (3 - 2 * u);

/** 4-4-2 for both teams. Home defends the west goal (-x) and attacks east; away is the mirror image. */
const FORM: [number, number, number][] = [ // [x, z, pull towards the ball]
  [-.93, 0, .04],
  [-.62, -.62, .22], [-.62, -.21, .22], [-.62, .21, .22], [-.62, .62, .22],
  [-.2, -.62, .38], [-.2, -.21, .38], [-.2, .21, .38], [-.2, .62, .38],
  [.3, -.25, .55], [.3, .25, .55],
];

/** Ball position at match time t (seconds), including the build-up to every goal. */
export function ballAt(goals: SGoal[], seed: number, t: number): { x: number; z: number; goal: number; side: number } {
  const L = PITCH.X - 2.5, W = PITCH.Z - 2.5;
  const wander = (u: number) => [L * (.62 * Math.sin(.11 * u + ph(seed, 1)) + .22 * Math.sin(.37 * u + ph(seed, 2))), W * (.6 * Math.sin(.23 * u + ph(seed, 3)) + .25 * Math.sin(.61 * u + ph(seed, 4)))] as const;
  for (const g of goals) {
    const sx = g.team === "home" ? 1 : -1, gx = sx * (PITCH.X + .6);
    if (t >= g.t - 6 && t < g.t) { const [bx, bz] = wander(g.t - 6), u = ease((t - (g.t - 6)) / 6); return { x: bx + (gx - bx) * u, z: bz * (1 - u), goal: u, side: sx }; }
    if (t >= g.t && t < g.t + 4) return { x: gx, z: 0, goal: 1, side: sx };
    if (t >= g.t + 4 && t < g.t + 7) { const u = ease((t - g.t - 4) / 3); return { x: gx * (1 - u), z: 0, goal: 0, side: sx }; }
    if (t >= g.t + 7 && t < g.t + 11) { const u = ease((t - g.t - 7) / 4), [wx, wz] = wander(t); return { x: wx * u, z: wz * u, goal: 0, side: sx }; }
  }
  const [x, z] = wander(t); return { x, z, goal: 0, side: 0 };
}

/** Fills `out` (x,z per slot, 22 players then the referee) for match time t. Slots 0-10 are home, 11-21 away. */
export function playersAt(goals: SGoal[], seed: number, t: number, out: Float32Array): { bx: number; bz: number; goalNear: boolean } {
  const tt = Math.max(0, t), b = ballAt(goals, seed, tt), live = t >= 0;
  for (let i = 0; i < 22; i++) {
    const home = i < 11, f = FORM[i % 11]!, sx = home ? 1 : -1;
    const baseX = f[0] * sx * (PITCH.X - 2) * (home ? 1 : 1), baseZ = f[1] * (PITCH.Z - 2) * (home ? 1 : -1);
    let pull = live ? f[2] : 0;
    // everybody pushes up behind a goal move; the scoring side's forwards run onto the ball
    if (b.goal > 0) { const attacking = (b.side > 0) === home; pull = Math.min(.92, pull + (attacking ? .5 : .25) * b.goal * (i % 11 === 0 ? 0 : 1)); }
    const wob = live ? Math.sin(tt * .7 + i * 1.7) * .9 : 0, wob2 = live ? Math.cos(tt * .5 + i * 2.3) * .7 : 0;
    out[i * 2] = Math.max(-PITCH.X + 1, Math.min(PITCH.X - 1, baseX + (b.x - baseX) * pull + wob));
    out[i * 2 + 1] = Math.max(-PITCH.Z + 1, Math.min(PITCH.Z - 1, baseZ + (b.z - baseZ) * pull + wob2));
  }
  out[44] = Math.max(-PITCH.X + 3, Math.min(PITCH.X - 3, b.x * .5)); out[45] = PITCH.Z - 3.5;
  return { bx: b.x, bz: b.z, goalNear: b.goal > 0 };
}

/** Seconds since the last goal (for crowd celebrations), or a large number. */
export function sinceGoal(goals: SGoal[], t: number): number { let r = 1e9; for (const g of goals) if (t >= g.t && t - g.t < r) r = t - g.t; return r; }

export const stadiumLoaded = () => loaded;
