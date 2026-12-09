import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/** Native app (APK) update notice. The APK adds "OasisCityApp/<version>" to its user agent; admins publish the newest app (link + what's new) from the admin console.
 *  Only apps OLDER than that release see the banner. A release marked required blocks the game until the new app is installed. Does nothing in a normal browser. */
const num = (v: string) => v.replace(/^v/i, "").split(".").map(n => parseInt(n, 10) || 0);
const newer = (a: string, b: string) => { const x = num(a), y = num(b); for (let i = 0; i < 3; i++) { if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0); } return false; };
export const installedAppVersion = (): string | null => { try { return navigator.userAgent.match(/OasisCityApp\/([\d.]+)/)?.[1] ?? null; } catch { return null; } };
export const checkForAppRelease = () => { try { window.dispatchEvent(new Event("oasis-check-release")); } catch { /* ignore */ } };
export type LatestRelease = { android: { version: string; url: string; whats_new: string; required: boolean } | null; web: { version: string; whats_new: string } | null };
export async function fetchLatestRelease(): Promise<LatestRelease | null> {
  try { const { data, error } = await supabase.rpc("app_release_latest" as never); if (error) return null; return data as unknown as LatestRelease; } catch { return null; }
}
const seenKey = "oasis-release-later";
const getSeen = () => { try { return localStorage.getItem(seenKey) ?? ""; } catch { return ""; } };

export function AppRelease() {
  const mine = installedAppVersion();
  const [rel, setRel] = useState<NonNullable<LatestRelease["android"]> | null>(null), [later, setLater] = useState(getSeen());
  useEffect(() => {
    if (!mine) return;
    let alive = true;
    const run = async () => {
      const l = await fetchLatestRelease();
      if (!alive || !l) return;
      setRel(l.android && newer(l.android.version, mine) ? l.android : null);
    };
    void run();
    const t = window.setInterval(() => void run(), 30 * 60000), vis = () => { if (document.visibilityState === "visible") void run(); };
    document.addEventListener("visibilitychange", vis); window.addEventListener("oasis-check-release", run);
    return () => { alive = false; window.clearInterval(t); document.removeEventListener("visibilitychange", vis); window.removeEventListener("oasis-check-release", run); };
  }, [mine]);
  if (!mine || !rel) return null;
  const get = () => { try { window.open(rel.url, "_blank", "noopener"); } catch { window.location.href = rel.url; } };
  const notes = rel.whats_new.trim();
  if (rel.required) return <div className="fixed inset-0 z-[10000] flex flex-col items-center justify-center gap-3 bg-[#080a08]/97 px-6 text-center text-white">
    <div className="text-4xl">⬇️</div>
    <div className="text-lg font-black">Update required</div>
    <div className="max-w-sm text-sm opacity-80">Oasis City {rel.version} is out. You have {mine}. Download and install the new app to keep playing.</div>
    {notes && <div className="max-w-sm whitespace-pre-line rounded-xl bg-white/5 p-3 text-left text-xs"><b className="mb-1 block">What's new</b>{notes}</div>}
    <button type="button" onClick={get} className="rounded-full bg-amber-300 px-6 py-3 text-sm font-black text-black active:scale-95">Download update</button>
    <div className="max-w-xs text-[11px] opacity-50">When the download finishes, open it and tap Install. Your account and progress are kept.</div>
  </div>;
  if (later === rel.version) return null;
  return <div className="pointer-events-none fixed inset-x-0 top-3 z-[9999] flex justify-center px-3"><div className="pointer-events-auto max-w-sm rounded-2xl border border-amber-300/50 bg-[#0b0f14]/95 p-3 text-[11px] text-white shadow-2xl backdrop-blur">
    <div className="flex items-center gap-2 font-black"><span className="flex-1">⬇️ App update {rel.version} is available (you have {mine})</span><button type="button" aria-label="Later" onClick={() => { try { localStorage.setItem(seenKey, rel.version); } catch { /* ignore */ } setLater(rel.version); }} className="px-1 opacity-60">✕</button></div>
    {notes && <div className="mt-1.5 whitespace-pre-line text-white/75"><b>What's new</b>{"\n"}{notes}</div>}
    <button type="button" onClick={get} className="mt-2 w-full rounded-full bg-amber-300 px-3 py-1.5 font-black text-black active:scale-95">Download update</button>
  </div></div>;
}
