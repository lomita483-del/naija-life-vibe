import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUser, getMyPlayer, formatNaira } from "@/lib/game";
import { PlayerAvatar3D } from "@/components/game/PlayerAvatar3D";
import { myAvatarUrl } from "@/lib/characters";
import { loadSettings, saveSettings } from "@/lib/phoneApps";

export const Route = createFileRoute("/lobby")({
  component: Lobby,
  head: () => ({ meta: [{ title: "Lobby — Michael City RP" }, { name: "description", content: "Main menu: play, customise your character, settings and controls." }] }),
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

function Lobby() {
  const navigate = useNavigate();
  const [p, setP] = useState<any>(null);
  const [ready, setReady] = useState(false);
  const [panel, setPanel] = useState<"" | "settings" | "controls">("");
  const [gfx, setGfx] = useState(() => { try { return loadSettings().graphics; } catch { return "auto" as const; } });
  const [dist, setDist] = useState(() => { try { return loadSettings().cameraDistance; } catch { return 1; } });
  const [install, setInstall] = useState<any>(null);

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
      } catch { if (alive) await navigate({ to: "/login", replace: true }); }
    })();
    const bip = (e: Event) => { e.preventDefault(); setInstall(e); };
    window.addEventListener("beforeinstallprompt", bip);
    return () => { alive = false; window.removeEventListener("beforeinstallprompt", bip); };
  }, [navigate]);

  const setSettings = (patch: Record<string, unknown>) => { try { saveSettings({ ...loadSettings(), ...patch } as ReturnType<typeof loadSettings>); } catch { /* ignore */ } };
  const btn = "w-full rounded-2xl border border-white/15 bg-white/8 px-5 py-3 text-left text-sm font-black text-white backdrop-blur active:scale-[.98]";
  if (!ready) return <main className="grid min-h-[100dvh] place-items-center bg-[#05070a] text-white"><p className="text-xs font-bold uppercase tracking-[.35em] text-amber-300">Loading…</p></main>;

  return (
    <main className="relative min-h-[100dvh] overflow-hidden bg-[#05070a] text-white" style={{ background: "radial-gradient(ellipse at 70% 20%, #1b2f4a 0%, #0a1220 45%, #04060a 100%)" }}>
      {/* night skyline */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[38%] opacity-90" style={{ background: "linear-gradient(to top,#04060a 10%,transparent), repeating-linear-gradient(90deg,#0d1624 0 38px,#101c2e 38px 62px,#0b1320 62px 92px,#13223a 92px 120px)", maskImage: "linear-gradient(to top,#000 40%,transparent)" }} />
      <div className="relative mx-auto flex min-h-[100dvh] max-w-5xl flex-col justify-center gap-4 px-5 py-4 sm:flex-row sm:items-center">
        <section className="flex-1">
          <p className="text-[11px] font-black uppercase tracking-[.45em] text-amber-300">Roleplay · Nigeria</p>
          <h1 className="mt-1 text-4xl font-black leading-none tracking-tight sm:text-6xl">MICHAEL CITY <span className="text-amber-300">RP</span></h1>
          <p className="mt-2 max-w-sm text-xs text-white/60">Live, work, drive and hustle in a persistent city with other players.</p>
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-black/35 px-4 py-2.5 text-xs">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-500/20 text-base">👤</span>
            <div><div className="font-black">{p?.display_name || p?.username || "Player"}</div><div className="text-white/60">{formatNaira(Number(p?.balance ?? 0))}</div></div>
            <span className="ml-auto flex items-center gap-1.5 text-[10px] font-bold text-emerald-300"><i className="h-2 w-2 rounded-full bg-emerald-400" />Server online</span>
          </div>
          <div className="mt-4 grid max-w-sm gap-2">
            <button type="button" onClick={() => void navigate({ to: "/game" })} className="rounded-2xl bg-amber-400 px-5 py-3.5 text-base font-black tracking-wide text-[#1b1200] shadow-xl shadow-amber-500/20 active:scale-[.98]">▶  PLAY</button>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={btn} onClick={() => void navigate({ to: "/customize" })}>🎭 Character</button>
              <button type="button" className={btn} onClick={() => setPanel(panel === "settings" ? "" : "settings")}>⚙️ Settings</button>
              <button type="button" className={btn} onClick={() => setPanel(panel === "controls" ? "" : "controls")}>🎮 Controls</button>
              <button type="button" className={btn} onClick={() => { void supabase.auth.signOut().then(() => navigate({ to: "/login", replace: true })); }}>🚪 Sign out</button>
            </div>
            {install && <button type="button" className={btn} onClick={() => { void install.prompt(); setInstall(null); }}>📲 Install the app</button>}
          </div>
          {panel === "settings" && <div className="mt-3 max-w-sm space-y-3 rounded-2xl border border-white/10 bg-black/45 p-3 text-xs">
            <div><div className="mb-1 font-black">Graphics</div><div className="flex gap-1.5">{(["auto", "lite", "high"] as const).map(g => <button key={g} type="button" onClick={() => { setGfx(g); setSettings({ graphics: g }); }} className={"flex-1 rounded-lg px-2 py-1.5 font-black capitalize " + (gfx === g ? "bg-amber-400 text-black" : "bg-white/10")}>{g}</button>)}</div><p className="mt-1 text-[10px] text-white/50">Lite is smoother on phones.</p></div>
            <div><div className="mb-1 font-black">Camera distance</div><input type="range" min={0.5} max={1.6} step={0.1} value={dist} onChange={e => { const v = Number(e.target.value); setDist(v); setSettings({ cameraDistance: v }); }} className="w-full" /></div>
          </div>}
          {panel === "controls" && <div className="mt-3 max-h-48 max-w-sm space-y-1 overflow-auto rounded-2xl border border-white/10 bg-black/45 p-3 text-[11px]">
            {CONTROLS.map(([k, v]) => <div key={k} className="flex gap-2"><b className="w-28 shrink-0 text-amber-200">{k}</b><span className="text-white/70">{v}</span></div>)}
          </div>}
        </section>
        <section className="h-56 flex-1 sm:h-[26rem]">
          <Canvas camera={{ position: [0, 1.0, 5.2], fov: 36 }} onCreated={({ camera }) => camera.lookAt(0, .9, 0)}>
            <ambientLight intensity={1.6} /><directionalLight position={[3, 5, 4]} intensity={2.2} /><directionalLight position={[-4, 2, -3]} intensity={1} color="#ffb870" />
            <PlayerAvatar3D url={myAvatarUrl(p?.gender)} gender={p?.gender === "female" || p?.gender === "woman" ? "female" : "male"} name="" style={{ ...(p?.skin_tone ? { skin: p.skin_tone } : {}), ...(p?.hair_style ? { hair: p.hair_style } : {}), ...(p?.hair_color ? { hairColor: p.hair_color } : {}), shirt: p?.shirt_color || p?.avatar, ...(p?.outfit_style ? { outfit: p.outfit_style } : {}) }} scale={1} />
          </Canvas>
        </section>
      </div>
    </main>
  );
}
