import { useEffect, useState } from "react";

/** Native app (APK from GitHub Releases) update notice. The APK adds "OasisCityApp/<version>" to its user agent; we compare it with the newest GitHub release.
 *  A release whose notes contain "[required]" blocks the game until the new APK is installed. Does nothing in a normal browser. */
const REPO = "lomita483-del/naija-life-vibe";
const num = (v: string) => v.replace(/^v/i, "").split(".").map(n => parseInt(n, 10) || 0);
const newer = (a: string, b: string) => { const x = num(a), y = num(b); for (let i = 0; i < 3; i++) { if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0); } return false; };
export const installedAppVersion = (): string | null => { try { return navigator.userAgent.match(/OasisCityApp\/([\d.]+)/)?.[1] ?? null; } catch { return null; } };
export const checkForAppRelease = () => { try { window.dispatchEvent(new Event("oasis-check-release")); } catch { /* ignore */ } };

type Rel = { version: string; url: string; required: boolean; notes: string };
export function AppRelease() {
  const mine = installedAppVersion();
  const [rel, setRel] = useState<Rel | null>(null), [later, setLater] = useState(false);
  useEffect(() => {
    if (!mine) return;
    let alive = true;
    const run = async () => {
      try {
        const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { accept: "application/vnd.github+json" } });
        if (!r.ok) return;
        const j = await r.json();
        const version = String(j.tag_name ?? ""), apk = (j.assets ?? []).find((a: any) => /\.apk$/i.test(a?.name ?? ""));
        if (!alive || !version || !newer(version, mine)) { if (alive) setRel(null); return; }
        setRel({ version: version.replace(/^v/i, ""), url: apk?.browser_download_url ?? j.html_url, required: /\[required\]/i.test(String(j.body ?? "")), notes: String(j.body ?? "").replace(/\[required\]/gi, "").trim().slice(0, 300) });
      } catch { /* offline: try again later */ }
    };
    void run();
    const t = window.setInterval(() => void run(), 30 * 60000), vis = () => { if (document.visibilityState === "visible") void run(); };
    document.addEventListener("visibilitychange", vis); window.addEventListener("oasis-check-release", run);
    return () => { alive = false; window.clearInterval(t); document.removeEventListener("visibilitychange", vis); window.removeEventListener("oasis-check-release", run); };
  }, [mine]);
  if (!mine || !rel) return null;
  const get = () => { try { window.open(rel.url, "_blank", "noopener"); } catch { window.location.href = rel.url; } };
  if (rel.required) return <div className="fixed inset-0 z-[10000] flex flex-col items-center justify-center gap-3 bg-[#080a08]/97 px-6 text-center text-white">
    <div className="text-4xl">⬇️</div>
    <div className="text-lg font-black">Update required</div>
    <div className="max-w-sm text-sm opacity-80">Oasis City {rel.version} is out. You have {mine}. Download and install the new app to keep playing.</div>
    {rel.notes && <div className="max-w-sm whitespace-pre-line text-xs opacity-60">{rel.notes}</div>}
    <button type="button" onClick={get} className="rounded-full bg-amber-300 px-6 py-3 text-sm font-black text-black active:scale-95">Download update</button>
    <div className="max-w-xs text-[11px] opacity-50">When the download finishes, open it and tap Install. Your account and progress are kept.</div>
  </div>;
  if (later) return null;
  return <div className="pointer-events-none fixed inset-x-0 top-3 z-[9999] flex justify-center px-3"><div className="pointer-events-auto flex items-center gap-2 rounded-full border border-amber-300/50 bg-[#0b0f14]/95 px-3.5 py-2 text-[11px] font-black text-white shadow-2xl backdrop-blur"><span>⬇️ App update {rel.version} available</span><button type="button" onClick={get} className="rounded-full bg-amber-300 px-3 py-1 text-black active:scale-95">Download</button><button type="button" aria-label="Later" onClick={() => setLater(true)} className="px-1 opacity-60">✕</button></div></div>;
}
