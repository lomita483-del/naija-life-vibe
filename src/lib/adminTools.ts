import { supabase as typedSupabase } from "@/integrations/supabase/client";
import { playerPos } from "@/components/world/playerPos";
const supabase = typedSupabase as any;

export type Boost = { fly: boolean; levitate: boolean; speed: number };
export type MapMark = { id: string; player_id: string; player_name: string; label: string; map_x: number; map_y: number; city_id: string; created_at: string };

/** A player marks a spot (world coordinates x/z are stored in map_x/map_y). Fire-and-forget. */
export function markSpot(label: string, x: number, z: number, city = "michael_city") {
  void supabase.rpc("map_mark_spot", { _label: label, _x: x, _y: z, _city: city }).then(() => undefined, () => undefined);
}
export async function fetchMarks(since: string): Promise<MapMark[]> {
  const { data, error } = await supabase.rpc("admin_recent_marks", { _since: since });
  if (error) throw error;
  return (data ?? []) as MapMark[];
}
export async function setBoost(target: string, b: Boost) {
  const { error } = await supabase.rpc("admin_set_boost", { _target: target, _fly: b.fly, _levitate: b.levitate, _speed: b.speed });
  if (error) throw error;
}
export async function findPlayers(q: string): Promise<{ id: string; name: string; username: string }[]> {
  const { data, error } = await supabase.rpc("admin_find_players", { _q: q });
  if (error) throw error;
  return data ?? [];
}
/** Everyone polls their own boost (set by an admin); the 3D scene reads playerPos.boost. */
export function startBoostPolling(): () => void {
  let alive = true;
  const tick = async () => {
    try {
      const { data } = await supabase.rpc("my_boost");
      if (alive && data) { playerPos.boost.fly = !!data.fly; playerPos.boost.levitate = !!data.levitate; playerPos.boost.speed = Number(data.speed) || 1; }
    } catch { /* ignore */ }
  };
  void tick();
  const t = window.setInterval(tick, 4000);
  return () => { alive = false; window.clearInterval(t); };
}
export function teleportTo(x: number, z: number) { playerPos.teleport = [x, z]; }

import { useEffect, useState } from "react";
let adminCache: Promise<boolean> | null = null;
/** Server-verified: only true when admin_recent_marks (admin-only RPC) succeeds. */
export function checkGameAdmin(): Promise<boolean> {
  if (!adminCache) adminCache = fetchMarks(new Date().toISOString()).then(() => true, () => false);
  return adminCache;
}
export function useGameAdmin(): boolean {
  const [a, setA] = useState(false);
  useEffect(() => { let alive = true; void checkGameAdmin().then(v => { if (alive) setA(v); }); return () => { alive = false; }; }, []);
  return a;
}
