// Missions: simple goals built on what the game already has (walking, driving, delivering, fighting, moving). Progress is kept on the device; rewards are paid once by the server.
import { useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";

export type Mission = { id: string; title: string; desc: string; key: "walk" | "drive" | "deliveries" | "punches" | "moves"; goal: number; reward: number; unit?: string };
export const MISSIONS: Mission[] = [
  { id: "walk", title: "Learn the streets", desc: "Walk around the city.", key: "walk", goal: 400, reward: 1500, unit: "m" },
  { id: "deliver3", title: "Parcel runner", desc: "Finish 3 street deliveries (📦 Deliver button).", key: "deliveries", goal: 3, reward: 6000 },
  { id: "driver", title: "Road warrior", desc: "Drive your car through the city.", key: "drive", goal: 2000, reward: 4000, unit: "m" },
  { id: "fighter", title: "Street fighter", desc: "Land punches on other players (👊).", key: "punches", goal: 5, reward: 3000 },
  { id: "acrobat", title: "Parkour", desc: "Jump or roll 15 times.", key: "moves", goal: 15, reward: 2000 },
];
type P = Record<Mission["key"], number>;
const LS = "missionProgress", LC = "missionClaimed";
const load = <T,>(k: string, d: T): T => { try { return { ...d, ...JSON.parse(localStorage.getItem(k) || "{}") } as T; } catch { return d; } };
let prog: P = load<P>(LS, { walk: 0, drive: 0, deliveries: 0, punches: 0, moves: 0 });
let claimed: Record<string, boolean> = load<Record<string, boolean>>(LC, {});
let ver = 0, saveT = 0;
const subs = new Set<() => void>();
const emit = () => { ver++; subs.forEach(f => f()); window.clearTimeout(saveT); saveT = window.setTimeout(() => { try { localStorage.setItem(LS, JSON.stringify(prog)); localStorage.setItem(LC, JSON.stringify(claimed)); } catch { /* ignore */ } }, 800); };
export const useMissions = () => { useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => ver, () => 0); return { prog, claimed }; };
export function addProgress(k: Mission["key"], n: number) { if (n <= 0) return; prog = { ...prog, [k]: prog[k] + n }; emit(); }
export const isClaimed = (id: string) => !!claimed[id];
export async function syncClaimed() {
  try { const { data } = await supabase.rpc("mission_claimed" as never); if (Array.isArray(data)) { for (const id of data as string[]) claimed[id] = true; emit(); } } catch { /* offline */ }
}
export async function claimMission(id: string): Promise<number> {
  const { data, error } = await supabase.rpc("mission_claim" as never, { _mission: id } as never);
  if (error) { if (/already claimed/i.test(error.message)) { claimed[id] = true; emit(); } throw new Error(error.message); }
  claimed[id] = true; emit();
  return Number((data as { pay?: number } | null)?.pay ?? 0);
}
