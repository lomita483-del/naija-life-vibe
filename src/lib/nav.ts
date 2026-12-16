import { WORLD_K } from "@/lib/worldScale";
import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { playerPos } from "@/components/world/playerPos";
import { michaelRoute } from "@/components/world/michaelCityLayout";
import { ridePlan, anchorOfPoint } from "@/components/world/worldData";

/**
 * Waypoint navigation: when a place is marked, the road route from where you stand and the distance left are shown
 * (on the minimap, the big map, in the world and in the HUD) whether you walk, drive your own car or ride.
 */
export type NavPt = [number, number];
export type NavState = { name: string; x: number; z: number; city: string; route: NavPt[]; dist: number; from: NavPt } | null;
let S: NavState = null;
const subs = new Set<() => void>();
const emit = (n: NavState) => { S = n; subs.forEach(f => f()); };
export const getNav = () => S;
export function useNav(): NavState { return useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => S, () => null); }

const len = (r: NavPt[]) => { let l = 0; for (let i = 1; i < r.length; i++) l += Math.hypot(r[i]![0] - r[i - 1]![0], r[i]![1] - r[i - 1]![1]); return l; };

function routeTo(city: string, from: NavPt, to: NavPt): NavPt[] {
  try {
    if (city === "michael_city") return michaelRoute(from, to);
    const plan = ridePlan(anchorOfPoint(from), anchorOfPoint(to), "uber"), out: NavPt[] = [from];
    const total = plan.total || 1;
    for (let k = 0; k <= 60; k++) { const f = plan.at(total * k / 60); if (f.car.visible) { const q: NavPt = [f.car.x, f.car.z]; const l = out[out.length - 1]!; if (Math.hypot(q[0] - l[0], q[1] - l[1]) > 1.5) out.push(q); } }
    out.push(to); return out;
  } catch { return [from, to]; }
}
/** Distance left along the route, measured from the point of the route nearest to the player. */
function remaining(route: NavPt[], p: NavPt) {
  let best = 1e9, at = 0, acc = 0, total = len(route);
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1]!, b = route[i]!, dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2));
    const d = Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t), seg = Math.sqrt(l2);
    if (d < best) { best = d; at = acc + seg * t; }
    acc += seg;
  }
  return Math.max(0, total - at) + (best > 25 ? best : 0);
}
export function setNav(name: string, x: number, z: number, city: string) {
  const from: NavPt = [playerPos.x, playerPos.z], route = routeTo(city, from, [x, z]);
  emit({ name, x, z, city, route, dist: remaining(route, from), from });
}
export function clearNav() { if (S) emit(null); }
/** Called about twice a second: refreshes the distance, re-plans when you leave the route, clears on arrival. */
export function tickNav() {
  if (!S) return;
  const p: NavPt = [playerPos.x, playerPos.z];
  if (playerPos.city && playerPos.city !== S.city) { emit(null); return; }
  const direct = Math.hypot(S.x - p[0], S.z - p[1]);
  if (direct < 9) { toast.success("You have arrived at " + S.name); emit(null); return; }
  let route = S.route, from = S.from;
  let nearest = 1e9; for (let i = 1; i < route.length; i++) { const a = route[i - 1]!, b = route[i]!, dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2)); nearest = Math.min(nearest, Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t)); }
  if (nearest > 18 && Math.hypot(p[0] - from[0], p[1] - from[1]) > 12) { route = routeTo(S.city, p, [S.x, S.z]); from = p; }
  const dist = remaining(route, p);
  if (route !== S.route || Math.abs(dist - S.dist) > .5) emit({ ...S, route, from, dist });
}
export const fmtDist = (d: number) => { const m = d * WORLD_K; return m >= 1000 ? (m / 1000).toFixed(1) + " KM" : Math.round(m / 5) * 5 + " M"; };
