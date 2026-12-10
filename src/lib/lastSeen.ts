import { supabase } from "@/integrations/supabase/client";

/** Shared flags the map and the game page update so "where was I" can be saved and restored. */
export const LAST_SEEN = { inHome: false, interior: "", restored: false };

export type LastSeen = { city: string; x: number; z: number; interior: string | null; in_home: boolean };

export async function saveLastSeen(city: string, x: number, z: number, interior: string, inHome: boolean) {
  try { await (supabase as any).rpc("last_seen_save", { _city: city, _x: x, _z: z, _interior: interior || null, _in_home: inHome }); } catch { /* best effort */ }
}
export async function getLastSeen(): Promise<LastSeen | null> {
  try { const { data } = await (supabase as any).rpc("last_seen_get"); return data && typeof data.x === "number" ? (data as LastSeen) : null; } catch { return null; }
}
