import { supabase } from "@/integrations/supabase/client";

/**
 * Shared world clock. Phones and PCs disagree about the time by seconds, and the traffic is a pure function of "what time is it",
 * so two players standing side by side saw different cars. Every client measures its offset to the database clock
 * (taking the sample with the shortest round trip) and everything that must line up between players uses `serverNow()`.
 */
let offsetMs = 0, synced = false, lastRttMs: number | null = null, inflight: Promise<void> | null = null;
export const serverNow = () => Date.now() + offsetMs;
export const clockSynced = () => synced;
export const serverRttMs = () => lastRttMs;
export function syncServerClock(): Promise<void> {
  if (inflight) return inflight;
  inflight = (async () => {
    let best: { rtt: number; off: number } | null = null;
    for (let i = 0; i < 5; i++) {
      const t0 = Date.now();
      try {
        const { data, error } = await (supabase as any).rpc("server_time");
        const t1 = Date.now();
        if (error || typeof data !== "number") continue;
        const rtt = t1 - t0, off = data * 1000 + rtt / 2 - t1;
        if (!best || rtt < best.rtt) best = { rtt, off };
      } catch { /* try again */ }
    }
    if (best) { offsetMs = best.off; lastRttMs = best.rtt; synced = true; }
  })().finally(() => { inflight = null; });
  return inflight;
}
