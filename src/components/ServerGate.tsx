import { useEffect, useRef, useState, type ReactNode } from "react";
import { supabase as typedSupabase } from "@/integrations/supabase/client";
const supabase: any = typedSupabase;

type Slot = { status: "in" | "queued"; position: number; inside: number; capacity: number; waiting: number };

/**
 * The server holds a fixed number of players (500). Everyone else waits in a numbered lobby until a place frees up.
 * Leaving the lobby (closing the app) gives up your place. If the server can't be reached the gate fails open.
 */
export function ServerGate({ children }: { children: ReactNode }) {
  const [info, setInfo] = useState<Slot | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data }: any) => { if (alive) setSignedIn(!!data?.session); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e: string, s: any) => {
      if (!s) { void supabase.rpc("server_leave").then(() => undefined, () => undefined); setInfo(null); }
      setSignedIn(!!s);
    });
    return () => { alive = false; sub?.subscription?.unsubscribe?.(); };
  }, []);

  useEffect(() => {
    if (!signedIn) return;
    let alive = true;
    const tick = async () => {
      let next = 20000;
      try {
        const { data, error } = await supabase.rpc("server_join");
        if (error) throw error;
        if (!alive) return;
        setInfo(data as Slot);
        next = (data as Slot).status === "queued" ? 4000 : 20000;
      } catch {
        if (alive) setInfo(null); // fail open: never lock players out because of a hiccup
      }
      if (alive) timer.current = window.setTimeout(() => void tick(), next);
    };
    void tick();
    return () => { alive = false; if (timer.current) window.clearTimeout(timer.current); };
  }, [signedIn]);

  if (signedIn && info?.status === "queued") return <Lobby info={info} />;
  return <>{children}</>;
}

function Lobby({ info }: { info: Slot }) {
  const ahead = Math.max(0, info.position - 1);
  const mins = Math.max(1, Math.ceil(info.position * 0.5));
  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center gap-5 bg-[#070a08] px-6 text-center text-white">
      <p className="text-[11px] font-bold uppercase tracking-[.3em] text-emerald-300">Server full</p>
      <h1 className="text-3xl font-black">Waiting lobby</h1>
      <div className="rounded-3xl border border-emerald-300/25 bg-emerald-400/10 px-10 py-6">
        <p className="text-xs text-white/60">Your place in line</p>
        <p className="mt-1 text-6xl font-black text-emerald-300">#{info.position}</p>
        <p className="mt-2 text-xs text-white/60">{ahead === 0 ? "You're next!" : `${ahead} player${ahead === 1 ? "" : "s"} ahead of you`}</p>
      </div>
      <div className="grid w-full max-w-xs grid-cols-2 gap-3 text-xs">
        <div className="rounded-2xl bg-white/5 p-3"><b className="block text-lg">{info.inside}/{info.capacity}</b>in the city</div>
        <div className="rounded-2xl bg-white/5 p-3"><b className="block text-lg">{info.waiting}</b>waiting</div>
      </div>
      <p className="max-w-xs text-xs text-white/55">You'll enter automatically when a spot opens (about {mins} min or less). Keep this screen open: if you leave and come back you will lose your place in the line.</p>
      <button onClick={() => { void supabase.rpc("server_leave").then(() => undefined, () => undefined); void supabase.auth.signOut().then(() => { window.location.href = "/"; }); }} className="rounded-full bg-white/10 px-5 py-2 text-xs font-bold">Leave the line</button>
    </div>
  );
}
