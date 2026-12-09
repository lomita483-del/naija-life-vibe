import { checkForUpdate } from "@/components/AppUpdate";
import { setSmooth, useSmooth } from "@/lib/perfTier";
import { checkForAppRelease, installedAppVersion } from "@/components/AppRelease";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Suspense, lazy, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUser, getMyPlayer, formatNaira } from "@/lib/game";
import { loadSettings, saveSettings } from "@/lib/phoneApps";
import { wardrobeMine } from "@/lib/wardrobe";
import type { Worn } from "@/lib/clothing";

const LobbyScene = lazy(() => import("@/components/game/LobbyScene").then(m => ({ default: m.LobbyScene })));

export const Route = createFileRoute("/lobby")({
  component: Lobby,
  head: () => ({ meta: [{ title: "Lobby — Oasis City RP" }, { name: "description", content: "Main menu: play, customise your character, settings and controls." }] }),
});

const CONTROLS: [string, string][] = [
  ["Joystick / WASD", "Move (drag the screen to look around)"],
  ["Run button / Shift", "Sprint (uses stamina)"],
  ["👊 / F", "Punch (jab and cross combos)"],
  ["⤒ / Space", "Jump"],
  ["↻ / C", "Roll"],
  ["Drive / Get out", "Use your car; crashes dent it"],
  ["📦 Deliver", "Street delivery job for cash"],
  ["📋 Missions", "Goals with one-time rewards"],
  ["Map tab", "Full map, pin a place to get a route"],
];
const TIPS = [
  "Tap the minimap for the full map, then pin a place to get a route.",
  "Visit OASIS ISLAND over the bridge east of Summit Island.",
  "Needs bars refill when you finish an activity at home.",
  "Deliveries and missions pay cash. Fist fights only, no guns.",
];

const Glass = "border border-white/12 bg-[#0a1018]/70 backdrop-blur-xl";

function Lobby() {
  const navigate = useNavigate();
  const [p, setP] = useState<any>(null);
  const [worn, setWorn] = useState<Worn | null>(null);
  const [ready, setReady] = useState(false);
  const [panel, setPanel] = useState<"" | "settings" | "controls">("");
  const smooth = useSmooth();
  const [gfx, setGfx] = useState(() => { try { return loadSettings().graphics; } catch { return "auto" as const; } });
  const [dist, setDist] = useState(() => { try { return loadSettings().cameraDistance; } catch { return 1; } });
  const [install, setInstall] = useState<any>(null);
  const [now, setNow] = useState(() => new Date());
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)]!);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const u = await getCurrentUser();
        if (!alive) return;
        if (!u) { await navigate({ to: "/login", replace: true }); return; }
        const pl = await getMyPlayer();
        if (!alive) return;
        if (!pl) { await navigate({ to: "/create-character", replace: true }); return; }
        setP(pl); setReady(true);
        void wardrobeMine().then(w => { if (alive) setWorn(w.worn ?? null); }).catch(() => undefined);
      } catch { if (alive) await navigate({ to: "/login", replace: true }); }
    })();
    const bip = (e: Event) => { e.preventDefault(); setInstall(e); };
    window.addEventListener("beforeinstallprompt", bip);
    const clock = window.setInterval(() => setNow(new Date()), 15000);
    return () => { alive = false; window.clearInterval(clock); window.removeEventListener("beforeinstallprompt", bip); };
  }, [navigate]);

  const setSettings = (patch: Record<string, unknown>) => { try { saveSettings({ ...loadSettings(), ...patch } as ReturnType<typeof loadSettings>); } catch { /* ignore */ } };
  const sec = `${Glass} flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-[13px] font-bold text-white transition active:scale-[.98] hover:border-amber-300/40`;
  if (!ready) return <main className="grid min-h-[100dvh] place-items-center bg-[#05070a] text-white"><p className="text-xs font-bold uppercase tracking-[.35em] text-amber-300">Loading…</p></main>;

  const name = String(p?.display_name || p?.username || "Player");
  const lagos = now.toLocaleTimeString("en-NG", { timeZone: "Africa/Lagos", hour: "2-digit", minute: "2-digit" });
  const stat = (label: string, v: string) => <div className="min-w-0 flex-1"><div className="text-[9px] font-black uppercase tracking-[.18em] text-white/45">{label}</div><div className="truncate text-[13px] font-black">{v}</div></div>;

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#05070a] text-white">
      <div className="absolute inset-0"><Suspense fallback={<div className="h-full w-full bg-[radial-gradient(ellipse_at_70%_30%,#1b2f4a,#05070a_70%)]" />}><LobbyScene player={p} worn={worn} /></Suspense></div>
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(4,7,12,.88)_0%,rgba(4,7,12,.55)_34%,transparent_62%),linear-gradient(0deg,rgba(4,7,12,.7),transparent_30%)]" />

      {/* top bar */}
      <header className="absolute inset-x-0 top-0 flex items-center justify-between px-5 pt-[calc(.9rem+env(safe-area-inset-top))]">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl border border-amber-300/50 bg-amber-300/10 text-[13px] font-black text-amber-300">OC</span>
          <div className="leading-tight"><div className="text-[13px] font-black tracking-[.22em]">OASIS CITY</div><div className="text-[9px] font-bold tracking-[.3em] text-white/45">ROLEPLAY · NIGERIA</div></div>
        </div>
        <div className={`${Glass} flex items-center gap-3 rounded-full px-3.5 py-1.5 text-[11px] font-bold`}>
          <span className="flex items-center gap-1.5 text-emerald-300"><i className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />Server online</span>
          <span className="h-3 w-px bg-white/20" /><span className="text-white/70">Lagos {lagos}</span>
        </div>
      </header>

      {/* left menu */}
      <section className="absolute inset-y-0 left-0 flex w-[min(25rem,92vw)] flex-col justify-center gap-3 overflow-y-auto px-5 pb-6 pt-16">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[.4em] text-amber-300">Welcome back</p>
          <h1 className="mt-1 truncate text-3xl font-black leading-tight sm:text-4xl">{name}</h1>
          <p className="text-xs text-white/50">@{p?.username ?? "player"}</p>
        </div>
        <div className={`${Glass} flex gap-4 rounded-2xl px-4 py-3`}>
          {stat("Balance", formatNaira(Number(p?.balance ?? 0)))}
          {stat("Health", Math.round(Number(p?.health ?? 100)) + "%")}
          {stat("Energy", Math.round(Number(p?.energy ?? 100)) + "%")}
        </div>
        <button type="button" onClick={() => void navigate({ to: "/game" })} className="group flex items-center justify-between rounded-2xl bg-gradient-to-r from-amber-300 to-amber-500 px-5 py-4 text-left text-[#1b1200] shadow-[0_10px_40px_-8px_rgba(245,180,40,.55)] transition active:scale-[.98]">
          <span><span className="block text-lg font-black tracking-wide">▶  PLAY</span><span className="block text-[10px] font-bold opacity-70">Enter Oasis City</span></span>
          <span className="text-2xl transition group-hover:translate-x-1">→</span>
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className={sec} onClick={() => void navigate({ to: "/customize" })}><span>🎭</span>Character</button>
          <button type="button" className={sec} onClick={() => setPanel(panel === "settings" ? "" : "settings")}><span>⚙️</span>Settings</button>
          <button type="button" className={sec} onClick={() => setPanel(panel === "controls" ? "" : "controls")}><span>🎮</span>Controls</button>
          <button type="button" className={sec} onClick={() => { void supabase.auth.signOut().then(() => navigate({ to: "/login", replace: true })); }}><span>🚪</span>Sign out</button>
        </div>
        {install && <button type="button" className={sec} onClick={() => { void install.prompt(); setInstall(null); }}><span>📲</span>Install the app</button>}
        <button type="button" className={sec} onClick={() => { checkForUpdate(); checkForAppRelease(); }}><span>🔄</span>Check for updates{installedAppVersion() ? ` (app ${installedAppVersion()})` : ""}</button>
        {panel === "settings" && <div className={`${Glass} space-y-3 rounded-2xl p-3.5 text-xs`}>
          <div><div className="mb-1.5 font-black">Smooth mode</div><button type="button" onClick={() => setSmooth(!smooth)} className={"w-full rounded-lg border px-2 py-1.5 font-bold " + (smooth ? "border-amber-300 bg-amber-300 text-black" : "border-white/15 bg-white/5")}>{smooth ? "On: fewer effects, runs faster" : "Off (turns on by itself if the game is slow)"}</button></div>
          <div><div className="mb-1.5 font-black">Graphics</div><div className="flex gap-1.5">{(["auto", "lite", "high"] as const).map(g => <button key={g} type="button" onClick={() => { setGfx(g); setSettings({ graphics: g }); }} className={"flex-1 rounded-lg border px-2 py-1.5 font-bold capitalize " + (gfx === g ? "border-amber-300 bg-amber-300 text-black" : "border-white/15 bg-white/5")}>{g}</button>)}</div></div>
          <div><div className="mb-1.5 font-black">Camera distance</div><input type="range" min={0.5} max={1.6} step={0.1} value={dist} onChange={e => { const v = Number(e.target.value); setDist(v); setSettings({ cameraDistance: v }); }} className="w-full accent-amber-300" /></div>
        </div>}
        {panel === "controls" && <div className={`${Glass} max-h-44 space-y-1 overflow-auto rounded-2xl p-3.5 text-[11px]`}>
          {CONTROLS.map(([k, v]) => <div key={k} className="flex gap-2"><b className="w-28 shrink-0 text-amber-200">{k}</b><span className="text-white/70">{v}</span></div>)}
        </div>}
        <p className="flex gap-2 text-[11px] leading-snug text-white/45"><span className="text-amber-300">TIP</span>{tip}</p>
      </section>

      <p className="pointer-events-none absolute bottom-3 right-5 text-[10px] font-bold uppercase tracking-[.25em] text-white/35">Drag to turn your character</p>
    </main>
  );
}
