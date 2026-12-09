import { useCallback, useEffect, useRef, useState } from "react";
import { fetchLatestRelease } from "@/components/AppRelease";

/** Install prompt + "new version available" banner. Static installability only (no service worker): a new deploy changes the hashed asset URLs in index.html, which we compare. */
const sig = (html: string) => (html.match(/(?:src|href)="[^"]*\/assets\/[^"]+"/g) ?? []).sort().join("|");
const standalone = () => { try { return window.matchMedia("(display-mode: standalone)").matches || window.matchMedia("(display-mode: fullscreen)").matches || (navigator as any).standalone === true; } catch { return false; } };
export const checkForUpdate = () => { try { window.dispatchEvent(new Event("oasis-check-update")); } catch { /* ignore */ } };
export const hardReload = async () => {
  try { if ("caches" in window) { const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); } } catch { /* ignore */ }
  const u = new URL(window.location.href); u.searchParams.set("_u", String(Date.now())); window.location.replace(u.toString());
};

export function AppUpdate() {
  const base = useRef<string | null>(null);
  const [fresh, setFresh] = useState(false), [evt, setEvt] = useState<any>(null), [ios, setIos] = useState(false), [msg, setMsg] = useState(""), [hide, setHide] = useState(false), [notes, setNotes] = useState("");
  const check = useCallback(async (manual = false) => {
    try {
      const r = await fetch("/?_c=" + Date.now(), { cache: "no-store", headers: { accept: "text/html" } });
      const s = sig(await r.text());
      if (!s) { if (manual) setMsg("Could not check right now."); return; }
      if (base.current === null) { base.current = s; if (manual) setMsg("You have the latest version."); return; }
      if (s !== base.current) { setFresh(true); void fetchLatestRelease().then(l => setNotes(l?.web?.whats_new?.trim() ?? "")); } else if (manual) setMsg("You have the latest version.");
    } catch { if (manual) setMsg("You appear to be offline."); }
  }, []);
  useEffect(() => {
    void check();
    const t = window.setInterval(() => void check(), 120000);
    const vis = () => { if (document.visibilityState === "visible") void check(); };
    const man = () => void check(true);
    const bip = (e: Event) => { e.preventDefault(); setEvt(e); };
    document.addEventListener("visibilitychange", vis); window.addEventListener("oasis-check-update", man); window.addEventListener("beforeinstallprompt", bip);
    try { setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone()); } catch { /* ignore */ }
    return () => { window.clearInterval(t); document.removeEventListener("visibilitychange", vis); window.removeEventListener("oasis-check-update", man); window.removeEventListener("beforeinstallprompt", bip); };
  }, [check]);
  useEffect(() => { if (!msg) return; const t = window.setTimeout(() => setMsg(""), 3500); return () => window.clearTimeout(t); }, [msg]);
  const pill = "pointer-events-auto rounded-full border border-amber-300/50 bg-[#0b0f14]/95 px-3.5 py-2 text-[11px] font-black text-white shadow-2xl backdrop-blur";
  return <div className="pointer-events-none fixed inset-x-0 bottom-3 z-[9999] flex flex-col items-center gap-2 px-3" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
    {fresh && <div className={pill + " flex items-center gap-2"}><span>🔄 A new version is ready</span><button type="button" onClick={() => void hardReload()} className="rounded-full bg-amber-300 px-3 py-1 text-black active:scale-95">Update now</button><button type="button" aria-label="Later" onClick={() => setFresh(false)} className="px-1 opacity-60">✕</button></div>}
    {fresh && notes && <div className={pill + " max-w-sm whitespace-pre-line rounded-2xl text-left font-semibold"}><b>What's new</b>{"\n"}{notes}</div>}
    {!fresh && msg && <div className={pill}>{msg}</div>}
    {!hide && evt && !standalone() && <div className={pill + " flex items-center gap-2"}><span>📲 Install Oasis City on this device</span><button type="button" onClick={() => { void evt.prompt(); setEvt(null); }} className="rounded-full bg-amber-300 px-3 py-1 text-black active:scale-95">Install</button><button type="button" aria-label="Hide" onClick={() => setHide(true)} className="px-1 opacity-60">✕</button></div>}
    {!hide && !evt && ios && <div className={pill + " flex items-center gap-2"}><span>📲 Tap Share, then “Add to Home Screen” to install</span><button type="button" aria-label="Hide" onClick={() => setHide(true)} className="px-1 opacity-60">✕</button></div>}
  </div>;
}
