// Street deliveries: GTA-style side job. Pick up a parcel, get a drop-off marked on the map, reach it for cash (paid and rate-limited by the server).
import { MICHAEL_LANDMARKS } from "@/components/world/michaelCityLayout";
import { supabase } from "@/integrations/supabase/client";
import { setNav, clearNav } from "@/lib/nav";
import { addProgress } from "@/lib/missions";
import { playerPos } from "@/components/world/playerPos";

export type Delivery = { name: string; x: number; z: number; from: [number, number]; dist: number } | null;
let D: Delivery = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => f());
export const deliverySubscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const getDelivery = () => D;

export function startDelivery(): string {
  const from: [number, number] = [playerPos.x, playerPos.z];
  const pool = MICHAEL_LANDMARKS.filter(l => Math.abs(l.cx) < 260 && l.cz > -260 && l.cz < 260 && ["landmark", "recreation", "commerce", "civic", "service"].includes(String(l.kind)) || Math.abs(l.cx) < 260 && l.cz > -260 && l.cz < 260);
  const far = pool.filter(l => { const d = Math.hypot(l.cx - from[0], l.cz - from[1]); return d > 90 && d < 330; });
  const list = far.length ? far : pool;
  const t = list[Math.floor(Math.random() * list.length)]!;
  D = { name: t.name, x: t.cx, z: t.cz, from, dist: Math.hypot(t.cx - from[0], t.cz - from[1]) };
  setNav("Deliver parcel: " + t.name, t.cx, t.cz, "michael_city");
  emit();
  return t.name;
}
export function cancelDelivery() { D = null; clearNav(); emit(); }
/** Returns the cash paid when the parcel was just delivered, else null. */
export async function checkDelivery(): Promise<number | null> {
  if (!D || Math.hypot(playerPos.x - D.x, playerPos.z - D.z) > 11) return null;
  const d = D; D = null; clearNav(); emit();
  const { data, error } = await supabase.rpc("street_delivery_complete" as never, { _distance: Math.round(d.dist) } as never);
  if (error) throw new Error(error.message);
  addProgress("deliveries", 1);
  return Number((data as { pay?: number } | null)?.pay ?? 0);
}
