import { logSpend } from "./spendLog";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase as typedSupabase } from "@/integrations/supabase/client";
const supabase: any = typedSupabase;

/** Calls a Michael City RP function (all game rules live in the database). */
export async function rp<T = any>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args ?? {});
  if (error) throw new Error(error.message || "Request failed");
  return data as T;
}
export const refreshPlayer = () => { try { window.dispatchEvent(new CustomEvent("lagos-refresh-player")); } catch { /* ignore */ } };
export const naira = (n: number) => "₦" + Math.round(Number(n) || 0).toLocaleString("en-NG");

/** Loads a read function and exposes reload + a guarded action runner that toasts errors. */
export function useRp<T = any>(fn: string, args?: Record<string, unknown>, pollMs = 0) {
  const [data, setData] = useState<T | null>(null);
  const [busy, setBusy] = useState(false);
  const key = JSON.stringify(args ?? {});
  const load = useCallback(() => { void rp<T>(fn, args).then(setData).catch(e => toast.error((e as Error).message)); }, [fn, key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); if (!pollMs) return; const t = window.setInterval(load, pollMs); return () => window.clearInterval(t); }, [load, pollMs]);
  const act = useCallback(async <R = any>(f: string, a?: Record<string, unknown>, ok?: string): Promise<R | null> => {
    setBusy(true);
    try { const r = await rp<R>(f, a); if (ok) { toast.success(ok); logSpend(ok); } load(); refreshPlayer(); return r; }
    catch (e) { toast.error((e as Error).message); return null; }
    finally { setBusy(false); }
  }, [load]);
  return { data, busy, load, act };
}
