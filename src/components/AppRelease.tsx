import { useEffect, useState } from "react";
import { UpdateCard } from "@/components/UpdateCard";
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
  // Navigate (not window.open): inside the app this hands the link to the phone's browser/downloader, which saves the APK.
  const get = () => { try { window.location.href = rel.url; } catch { window.open(rel.url, "_blank", "noopener"); } };
  const chips = <><span className="rounded-full bg-white/10 px-2 py-0.5 text-white/70">You have {mine}</span><span className="text-amber-300">→</span><span className="rounded-full bg-amber-300 px-2 py-0.5 text-black">New {rel.version}</span></>;
  if (rel.required) return <UpdateCard full badge="⬇️" title="Update required" chips={chips} notes={rel.whats_new} action={get} actionLabel="Download update" footer="When it finishes downloading, open the file and tap Install. Your account and progress are kept." />;
  if (later === rel.version) return null;
  return <div className="pointer-events-none fixed inset-x-0 top-3 z-[9999] flex justify-center px-3"><UpdateCard badge="🚀" title="A new version is ready" chips={chips} notes={rel.whats_new} action={get} actionLabel="Download update" onClose={() => { try { localStorage.setItem(seenKey, rel.version); } catch { /* ignore */ } setLater(rel.version); }} footer="Open the file when it finishes and tap Install." /></div>;
}
