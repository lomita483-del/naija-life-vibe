import { useEffect, useRef, useState } from "react";
import { Camera, Eye, User } from "lucide-react";
import { toast } from "sonner";
import { loadSettings, saveSettings } from "@/lib/phoneApps";
import { shotReq } from "@/lib/shot";

/** Health + energy bars under the minimap (like the reference HUD). */
export function VitalsBar({ health, energy }: { health: number; energy: number }) {
  const h = Math.max(0, Math.min(100, health)), e = Math.max(0, Math.min(100, energy));
  return <div className="pointer-events-none fixed z-[90] flex h-[5px] overflow-hidden rounded-sm bg-black/55 ring-1 ring-black/40" style={{ right: ".75rem", width: "var(--mm,156px)", top: "calc(.45rem + var(--mm,156px) + 3px + env(safe-area-inset-top))" }}>
    <div className="h-full bg-[#5bd05b]" style={{ width: h / 2 + "%" }} /><div className="h-full bg-[#3b78e7]" style={{ width: e / 2 + "%", marginLeft: "auto" }} /></div>;
}

/** Round camera buttons on the left edge: photo and first/third person. */
export function CameraButtons() {
  const [first, setFirst] = useState(() => { try { return loadSettings().view === "first"; } catch { return false; } });
  useEffect(() => { const f = () => { try { setFirst(loadSettings().view === "first"); } catch { /* ignore */ } }; window.addEventListener("phone-settings-changed", f); return () => window.removeEventListener("phone-settings-changed", f); }, []);
  const B = "grid h-9 w-9 place-items-center text-sm rounded-full border border-white/25 bg-black/55 text-white shadow-lg backdrop-blur active:bg-black/80";
  return <div className="fixed left-3 z-[90] flex flex-col gap-2" style={{ top: "calc(50% - 1rem)" }}>
    <button aria-label="Take a photo" title="Take a photo" className={B} onClick={() => { shotReq.on = true; toast.success("📸 Photo saved"); }}><Camera size={20} /></button>
    <button aria-label="Switch camera (V)" title="Switch camera (also press V)" className={B} onClick={() => { try { const n = { ...loadSettings(), view: first ? "third" as const : "first" as const }; saveSettings(n); setFirst(!first); } catch { /* ignore */ } }}>{first ? <User size={20} /> : <Eye size={20} />}</button>
  </div>;
}

/** Bottom-left status line and bottom-right frame rate. */
export function InfoStrip({ id, city, clock, warning }: { id: string; city: string; clock: Date; warning?: string }) {
  const [fps, setFps] = useState(0), n = useRef(0), t0 = useRef(performance.now());
  useEffect(() => { let raf = 0; const loop = () => { n.current++; const now = performance.now(); if (now - t0.current >= 1000) { setFps(Math.round(n.current * 1000 / (now - t0.current))); n.current = 0; t0.current = now; } raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf); }, []);
  const date = clock.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" }), time = clock.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
  return <>
    <div className="pointer-events-none fixed bottom-[2px] left-3 z-[89] flex flex-wrap items-baseline gap-x-3 text-[10px] font-extrabold uppercase tracking-wide text-white/85" style={{ textShadow: "0 1px 3px #000" }}>
      <span className="text-[#ffd21f]">{city}</span><span>ID: #{id}</span><span>{date} · {time}</span>{warning && <span className="text-[#ff4d6a]">{warning}</span>}
    </div>
    <div className="pointer-events-none fixed bottom-[2px] right-3 z-[89] text-[10px] font-extrabold tabular-nums text-white/85" style={{ textShadow: "0 1px 3px #000" }}><span className={fps < 30 ? "text-[#ff9a3c]" : ""}>{fps}</span> FPS</div>
  </>;
}
