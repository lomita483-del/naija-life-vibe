import { useEffect, useRef, useState } from "react";
import { Camera, Eye, Signal, User, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { loadSettings, saveSettings } from "@/lib/phoneApps";
import { serverRttMs, syncServerClock } from "@/lib/serverClock";
import { shotReq } from "@/lib/shot";

/** Optional compact health + energy bars for scenes that still use them. */
export function VitalsBar({ health, energy }: { health: number; energy: number }) {
  const h = Math.max(0, Math.min(100, health)), e = Math.max(0, Math.min(100, energy));
  return <div className="pointer-events-none fixed z-[90] flex h-[5px] overflow-hidden rounded-sm bg-black/55 ring-1 ring-black/40" style={{ right: ".75rem", width: "var(--mm,156px)", top: "calc(.45rem + var(--mm,156px) + 3px + env(safe-area-inset-top))" }}>
    <div className="h-full bg-[#5bd05b]" style={{ width: h / 2 + "%" }} /><div className="h-full bg-[#3b78e7]" style={{ width: e / 2 + "%", marginLeft: "auto" }} /></div>;
}

/** Round camera buttons beside the joystick: photo and first/third person. */
export function CameraButtons() {
  const [first, setFirst] = useState(() => { try { return loadSettings().view === "first"; } catch { return false; } });
  useEffect(() => { const f = () => { try { setFirst(loadSettings().view === "first"); } catch { /* ignore */ } }; window.addEventListener("phone-settings-changed", f); return () => window.removeEventListener("phone-settings-changed", f); }, []);
  const B = "grid h-9 w-9 place-items-center text-sm rounded-full border border-[#d8b85c]/35 bg-[#071012]/75 text-white shadow-lg backdrop-blur active:bg-black/80";
  return <div className="oasis-camera-buttons fixed z-[90] flex flex-col gap-2">
    <button type="button" aria-label="Take a photo" title="Take a photo" className={B} onClick={() => { shotReq.on = true; toast.success("📸 Photo saved"); }}><Camera size={18} /></button>
    <button type="button" aria-label="Switch camera (V)" title="Switch camera (also press V)" className={B} onClick={() => { try { const n = { ...loadSettings(), view: first ? "third" as const : "first" as const }; saveSettings(n); setFirst(!first); } catch { /* ignore */ } }}>{first ? <User size={18} /> : <Eye size={18} />}</button>
  </div>;
}

/** Live branding, frame rate, measured database round trip and connection state. */
export function InfoStrip({ id, city, clock, warning }: { id: string; city: string; clock: Date; warning?: string }) {
  const [fps, setFps] = useState(0), n = useRef(0), t0 = useRef(performance.now());
  const [ping, setPing] = useState<number | null>(() => serverRttMs());
  const [online, setOnline] = useState(() => typeof navigator === "undefined" ? true : navigator.onLine);
  useEffect(() => {
    let raf = 0;
    const loop = () => { n.current++; const now = performance.now(); if (now - t0.current >= 1000) { setFps(Math.round(n.current * 1000 / (now - t0.current))); n.current = 0; t0.current = now; } raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  useEffect(() => {
    let alive = true;
    const measure = () => { void syncServerClock().then(() => { if (alive) setPing(serverRttMs()); }); };
    measure();
    const sample = window.setInterval(measure, 60000), read = window.setInterval(() => setPing(serverRttMs()), 1000);
    return () => { alive = false; window.clearInterval(sample); window.clearInterval(read); };
  }, []);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update); window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);
  const date = clock.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" }), time = clock.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
  const pingLabel = ping === null ? "—" : `${Math.round(ping)} ms`;
  return <>
    <div className="oasis-info-brand pointer-events-none fixed z-[89]" title={`${city} · Player ${id} · ${date} ${time}`}>
      <span className="oasis-brand">OASIS CITY <b>RP</b></span><span className="oasis-info-metric">{fps} FPS</span><span className="oasis-info-metric">PING {pingLabel}</span>{warning && <span className="text-[#ff7389]">{warning}</span>}
    </div>
    <div className="oasis-network pointer-events-none fixed z-[89]" title={online ? `Live connection · ${pingLabel}` : "Offline"}>
      {online ? <Signal size={14} className="text-[#75e6ef]" /> : <WifiOff size={14} className="text-[#ff7389]" />}<span>{online ? pingLabel : "OFFLINE"}</span>
    </div>
  </>;
}
