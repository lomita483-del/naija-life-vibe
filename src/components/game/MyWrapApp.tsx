import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { supabase } from "@/integrations/supabase/client";
import {
  Award,
  BriefcaseBusiness,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Crown,
  House,
  MapPin,
  Pause,
  Play,
  Share2,
  Sparkles,
  Trophy,
  Wallet,
  X,
  Users,
  CalendarDays,
  MapPinned,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { Canvas } from "@react-three/fiber";
import { PlayerAvatar3D } from "@/components/game/PlayerAvatar3D";
import { characterUrl } from "@/lib/characters";

type WrapPayload = {
  year: number;
  player: { id: string; username: string; display_name: string; avatar?: string | null; gender?: string | null; created_at?: string; balance_at_generation?: number; title?: string | null };
  stats: {
    activity_count: number; first_activity_at?: string | null; money_earned: number; money_spent: number;
    homes_owned_now: number; vehicles_owned_now: number; work_shifts_completed: number; work_pay_received: number;
    achievements_earned: number; flights_booked: number; city_rides_booked: number; social_posts_created: number;
    favourite_activity?: string | null;
    locations_visited?: number; location_visits?: number; other_players_met?: number;
    events_attended?: number; event_tickets?: number;
  };
  memories?: {
    top_locations?: { location_id: string; name: string; visits: number; first_visited_at: string; last_visited_at: string }[];
    events?: { title: string; kind: string; at: string; source: string }[];
    characters?: { id: string; name: string; uses: number }[];
  };
  identity: { title: string; description: string };
  data_coverage: { activity_tracking_available: boolean; note: string };
  generated_at: string;
};

const naira = (n = 0) => "₦" + Math.round(Number(n) || 0).toLocaleString("en-NG");

function CountUp({ value, duration = 1550 }: { value: string; duration?: number }) {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    const match = value.match(/^([^0-9]*)([0-9,]+)(.*)$/);
    if (!match) { setShown(value); return; }
    const prefix = match[1] ?? "", suffix = match[3] ?? "";
    const target = Number((match[2] ?? "0").replace(/,/g, ""));
    if (!Number.isFinite(target)) { setShown(value); return; }
    let frame = 0;
    const frames = Math.max(30, Math.round(duration / 24));
    setShown(prefix + "0" + suffix);
    const timer = window.setInterval(() => {
      frame += 1;
      const eased = 1 - Math.pow(1 - Math.min(frame / frames, 1), 4);
      const current = Math.round(target * eased);
      setShown(prefix + current.toLocaleString("en-NG") + suffix);
      if (frame >= frames) { setShown(value); window.clearInterval(timer); }
    }, duration / frames);
    return () => window.clearInterval(timer);
  }, [value, duration]);
  return <span>{shown}</span>;
}

function Typewriter({ text, speed = 19 }: { text: string; speed?: number }) {
  const [shown, setShown] = useState("");
  useEffect(() => {
    setShown("");
    let index = 0;
    const timer = window.setInterval(() => {
      index += 1;
      setShown(text.slice(0, index));
      if (index >= text.length) window.clearInterval(timer);
    }, speed);
    return () => window.clearInterval(timer);
  }, [text, speed]);
  return <span>{shown}<span className="ml-0.5 inline-block h-[.9em] w-[2px] translate-y-[2px] animate-pulse bg-[#f3d69a]"/></span>;
}

export function MyWrapApp({ onClose }: { onClose: () => void }) {
  const [payload, setPayload] = useState<WrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [copied, setCopied] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const audioRef = useRef<AudioContext | null>(null);
  const touchStart = useRef<number | null>(null);
  const holdTimer = useRef<number | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const { data, error: rpcError } = await (supabase.rpc as any)("get_my_year_wrap", { p_year: 2026 });
        if (rpcError) throw rpcError;
        if (live) setPayload(data as unknown as WrapPayload);
      } catch (e) {
        if (live) setError(e instanceof Error ? e.message : "Your wrap could not be loaded.");
      } finally { if (live) setLoading(false); }
    })();
    return () => { live = false; };
  }, []);

  const slides = useMemo(() => {
    if (!payload) return [];
    const s = payload.stats;
    const name = payload.player.display_name || payload.player.username;
    return [
      { eyebrow: "OASIS CITY · WRAPPED 2026", title: "What a life,", accent: name.toUpperCase() + ".", copy: "Your 2026 in OASIS CITY. From the day you landed to everything you did.", metric: "", label: "", icon: Sparkles, mood: "sunset", foot: "Tap to move on. Hold to pause." },
      { eyebrow: "THE CITY REMEMBERS", title: "You showed up.", accent: s.activity_count.toLocaleString("en-NG") + " times.", copy: s.activity_count ? "Every little action helped write your story this year." : "Your next chapter is waiting. We couldn't find recorded activity for this edition.", metric: s.activity_count.toLocaleString("en-NG"), label: "RECORDED GAME ACTIVITIES", icon: Clock3, mood: "emerald" , foot: "Every number comes from recorded game activity."},
      { eyebrow: "THE MONEY MOVED", title: "Your hustle", accent: "had a rhythm.", copy: "The money you earned and spent across the city.", metric: naira(s.money_earned), label: "RECORDED MONEY IN", secondary: naira(s.money_spent), secondaryLabel: "RECORDED MONEY OUT", icon: Wallet, mood: "gold", foot: "Based on recorded economy transactions in 2026." },
      { eyebrow: "A PLACE TO CALL YOURS", title: "Building a life,", accent: "one key at a time.", copy: "Your current property and vehicle collection.", metric: String(s.homes_owned_now), label: "HOMES OWNED NOW", secondary: String(s.vehicles_owned_now), secondaryLabel: "VEHICLES OWNED NOW", icon: House, mood: "blue", foot: "These are current holdings, not a count of purchases made during 2026." },
      { eyebrow: "WORK. GROW. REPEAT.", title: "The work", accent: "behind the wins.", copy: "Your recorded career activity and the pay it brought in.", metric: String(s.work_shifts_completed), label: "COMPLETED SHIFTS", secondary: naira(s.work_pay_received), secondaryLabel: "RECORDED SHIFT PAY", icon: BriefcaseBusiness, mood: "purple", foot: "Only completed work shifts with recorded payouts are included." },
      { eyebrow: "OUT THERE, LIVING", title: "The city", accent: "was your playground.", copy: "Trips, flights and moments shared with the community.", metric: String(s.flights_booked), label: "FLIGHTS BOOKED", secondary: String(s.city_rides_booked), secondaryLabel: "CITY RIDES BOOKED", tertiary: String(s.social_posts_created), tertiaryLabel: "SOCIAL POSTS", icon: MapPin, mood: "rose", foot: "Counts reflect bookings and posts recorded in 2026." },
      { eyebrow: "YOUR CITY FOOTPRINT", title: "You left", accent: "your mark.", copy: "The corners of OASIS CITY you explored and returned to.", metric: String(s.locations_visited ?? 0), label: "UNIQUE LOCATIONS VISITED", secondary: String(s.location_visits ?? 0), secondaryLabel: "RECORDED PLACE ARRIVALS", icon: MapPinned, mood: "blue", kind: "locations", foot: "Location memories begin from the tracking rollout." },
      { eyebrow: "PEOPLE MAKE THE CITY", title: "You weren't", accent: "living alone.", copy: "Players recorded sharing a location with you while both of you were online.", metric: String(s.other_players_met ?? 0), label: "UNIQUE PLAYERS ENCOUNTERED", icon: Users, mood: "emerald", foot: "A shared-location encounter, not a claim of a private conversation." },
      { eyebrow: "THE CITY WAS OUTSIDE", title: "You made", accent: "the guest list.", copy: "Official city events you checked into and stadium match tickets you collected.", metric: String(s.events_attended ?? 0), label: "OFFICIAL EVENTS ATTENDED", secondary: String(s.event_tickets ?? 0), secondaryLabel: "STADIUM TICKETS BOOKED", icon: CalendarDays, mood: "purple", kind: "events", foot: "Ticket purchases are shown separately from recorded event attendance." },
      { eyebrow: "YOUR LOOK. YOUR LEGACY.", title: "Main", accent: "character energy.", copy: "The character models you chose most often in your Character Studio.", metric: payload.memories?.characters?.[0]?.name ?? "Your signature look", label: "MOST USED CHARACTER", secondary: String(payload.memories?.characters?.[0]?.uses ?? 0), secondaryLabel: "RECORDED MODEL SELECTIONS", icon: Crown, mood: "rose", kind: "characters", foot: "Character usage tracking starts from this feature update." },
      { eyebrow: "THE MEMORY VAULT", title: "A year", accent: "worth keeping.", copy: "Your personal archive of favourite places, city events and the characters you brought to life.", metric: String((payload.memories?.top_locations?.length ?? 0) + (payload.memories?.events?.length ?? 0)), label: "MEMORIES IN THIS RECAP", icon: Sparkles, mood: "gold", kind: "archive", foot: "Your archive is built from records the game actually saved." },
      { eyebrow: "THE LITTLE WINS ADD UP", title: "You unlocked", accent: "new milestones.", copy: "Achievements officially recorded on your profile.", metric: String(s.achievements_earned), label: "ACHIEVEMENTS EARNED", icon: Trophy, mood: "gold", foot: "No milestone is added unless the game recorded it." },
      { eyebrow: "YOUR 2026 IDENTITY", title: payload.identity.title, accent: "THIS WAS YOUR ENERGY.", copy: payload.identity.description, metric: payload.identity.title, label: "YOUR YEARLY TITLE", icon: Crown, mood: "emerald", foot: "Your identity is calculated from your recorded activity." },
      { eyebrow: "THE NEXT CHAPTER", title: "The city is", accent: "still yours.", copy: "Thank you for making OASIS CITY part of your story. More streets, more memories, more life ahead.", metric: "2026", label: "A YEAR TO REMEMBER", icon: Award, mood: "sunset", foot: "OASIS CITY · LIVE. WORK. HUSTLE. ENJOY." },
    ];
  }, [payload]);

  const next = useCallback(() => setIndex(i => Math.min(i + 1, slides.length - 1)), [slides.length]);
  const previous = useCallback(() => setIndex(i => Math.max(0, i - 1)), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "Enter") { e.preventDefault(); next(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); previous(); }
      if (e.key === " ") { e.preventDefault(); setPaused(v => !v); }
      if (e.key === "Escape") { if (expanded) setExpanded(false); else onClose(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, previous, onClose, expanded]);

  const share = async () => {
    if (!payload) return;
    const s = payload.stats;
    const shareText = `MY OASIS CITY WRAPPED 2026 ✨
${payload.player.display_name} · ${payload.identity.title}
${s.activity_count.toLocaleString("en-NG")} recorded activities
${naira(s.money_earned)} recorded money in
${s.homes_owned_now} homes · ${s.vehicles_owned_now} vehicles
${s.achievements_earned} achievements unlocked
This was my year in OASIS CITY. #OasisCityWrapped`;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1350;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not prepare your share card.");
      const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
      bg.addColorStop(0, "#123b30"); bg.addColorStop(.52, "#171d25"); bg.addColorStop(1, "#351f2b");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 1080, 1350);
      const glow = ctx.createRadialGradient(870, 190, 10, 870, 190, 570);
      glow.addColorStop(0, "rgba(240,190,124,.32)"); glow.addColorStop(1, "rgba(240,190,124,0)");
      ctx.fillStyle = glow; ctx.fillRect(0, 0, 1080, 850);
      ctx.strokeStyle = "rgba(245,218,169,.32)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(38, 38, 1004, 1274, 42); ctx.stroke();
      ctx.fillStyle = "#f2d39b"; ctx.font = "bold 30px Arial"; ctx.fillText("OASIS CITY", 90, 120);
      ctx.fillStyle = "rgba(255,255,255,.65)"; ctx.font = "bold 20px Arial"; ctx.fillText("MY WRAP OF THE YEAR · 2026", 90, 164);
      ctx.fillStyle = "#fff"; ctx.font = "900 74px Arial"; ctx.fillText("WHAT A LIFE,", 90, 340);
      ctx.fillStyle = "#f2c6a2"; ctx.font = "900 70px Arial";
      const playerName = payload.player.display_name.toUpperCase();
      ctx.fillText(playerName.length > 19 ? playerName.slice(0, 18) + "…" : playerName, 90, 425);
      ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.font = "26px Arial"; ctx.fillText("YOUR YEAR. YOUR CITY. YOUR STORY.", 90, 482);
      const cards: [string, string][] = [
        ["RECORDED ACTIVITIES", s.activity_count.toLocaleString("en-NG")],
        ["MONEY IN", naira(s.money_earned)],
        ["HOMES OWNED", String(s.homes_owned_now)],
        ["VEHICLES OWNED", String(s.vehicles_owned_now)],
      ];
      cards.forEach((card, i) => {
        const x = 90 + (i % 2) * 455, y = 570 + Math.floor(i / 2) * 225;
        ctx.fillStyle = "rgba(255,255,255,.085)"; ctx.beginPath(); ctx.roundRect(x, y, 410, 178, 28); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.58)"; ctx.font = "bold 18px Arial"; ctx.fillText(card[0], x + 28, y + 48);
        ctx.fillStyle = "#fff"; ctx.font = "bold 48px Arial"; ctx.fillText(card[1].length > 15 ? card[1].slice(0, 14) + "…" : card[1], x + 28, y + 118);
      });
      ctx.fillStyle = "#f2d39b"; ctx.font = "bold 31px Arial"; ctx.fillText(payload.identity.title, 90, 1090);
      ctx.fillStyle = "rgba(255,255,255,.68)"; ctx.font = "24px Arial";
      ctx.fillText("Thank you for making OASIS CITY part of your story.", 90, 1150);
      ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.font = "bold 18px Arial"; ctx.fillText("#OasisCityWrapped", 90, 1240);
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("Could not export your share card.");
      const file = new File([blob], "oasis-city-wrapped-2026.png", { type: "image/png" });
      if (navigator.share && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: "My OASIS CITY Wrapped 2026", text: shareText, files: [file] });
      } else if (navigator.share) {
        await navigator.share({ title: "My OASIS CITY Wrapped 2026", text: shareText });
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a"); link.href = url; link.download = file.name; link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        setCopied(true); window.setTimeout(() => setCopied(false), 2200);
      }
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return;
      setCopied(true); window.setTimeout(() => setCopied(false), 2200);
    }
  };

  useEffect(() => {
    if (paused || loading || !payload || slides.length < 2) return;
    const timer = window.setTimeout(() => setIndex(current => { if (current >= slides.length - 1) { setPaused(true); return current; } return current + 1; }), 7600);
    return () => window.clearTimeout(timer);
  }, [paused, loading, payload, slides.length, index]);

  const playCinematicChime = useCallback(() => {
    try {
      const Ctx = window.AudioContext;
      if (!Ctx) return;
      const ctx = audioRef.current ?? (audioRef.current = new Ctx());
      if (ctx.state === "suspended") void ctx.resume();
      [523.25, 659.25, 783.99].forEach((frequency, i) => {
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = ctx.currentTime + i * 0.095;
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.045, start + 0.035);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.48);
        oscillator.connect(gain); gain.connect(ctx.destination);
        oscillator.start(start); oscillator.stop(start + 0.5);
      });
    } catch { /* optional audio must never block the story */ }
  }, []);
  const toggleSound = () => {
    if (!soundEnabled) { playCinematicChime(); setSoundEnabled(true); }
    else setSoundEnabled(false);
  };
  useEffect(() => { if (soundEnabled && index > 0) playCinematicChime(); }, [index, soundEnabled, playCinematicChime]);
  useEffect(() => () => { if (audioRef.current) void audioRef.current.close(); }, []);

  useEffect(() => {
    if (!expanded) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [expanded]);

  const active = slides[index];
  const Icon = active?.icon ?? Sparkles;
  const holdStart = () => { holdTimer.current = window.setTimeout(() => setPaused(true), 260); };
  const holdEnd = () => { if (holdTimer.current) window.clearTimeout(holdTimer.current); };
  const tone: Record<string, string> = {
    sunset: "from-[#4c241c] via-[#201827] to-[#08090d]",
    emerald: "from-[#063b31] via-[#102b2c] to-[#08090d]",
    gold: "from-[#59401c] via-[#272018] to-[#08090d]",
    blue: "from-[#172f50] via-[#1c2037] to-[#08090d]",
    purple: "from-[#3c205b] via-[#21172f] to-[#08090d]",
    rose: "from-[#55253b] via-[#281a2a] to-[#08090d]",
  };

  const wrapView = <div className={`oasis-wrap ${expanded ? "fixed inset-0 z-[99999] h-[100dvh] w-screen" : "relative h-full w-full"} flex min-h-0 flex-col overflow-hidden bg-[#050607] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-white`} style={expanded ? { minHeight: "100dvh" } : undefined}>
    <style>{`@keyframes wrap-drift{0%,100%{transform:translate3d(0,0,0) scale(1)}50%{transform:translate3d(3%,-2%,0) scale(1.12)}}@keyframes wrap-float{0%,100%{transform:translateY(0);opacity:.2}50%{transform:translateY(-28px);opacity:.8}}@keyframes wrap-rise{from{opacity:0;transform:translateY(32px) scale(.975);filter:blur(8px)}to{opacity:1;transform:translateY(0) scale(1);filter:blur(0)}}@keyframes wrap-reveal{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:translateY(0)}}@keyframes wrap-orbit{to{transform:rotate(360deg)}}@keyframes wrap-progress{from{width:0}to{width:100%}}@keyframes wrap-slide-in{0%{opacity:0;transform:translate3d(34px,0,0) scale(.975);filter:blur(7px)}65%{opacity:1;filter:blur(0)}100%{opacity:1;transform:translate3d(0,0,0) scale(1)}}@keyframes wrap-title-in{0%{opacity:0;transform:translateY(22px);letter-spacing:-.08em}100%{opacity:1;transform:translateY(0);letter-spacing:-.055em}}@keyframes wrap-metric-in{0%{opacity:0;transform:translateY(24px) scale(.88);filter:blur(6px)}70%{opacity:1;filter:blur(0)}100%{opacity:1;transform:translateY(0) scale(1)}}@keyframes wrap-glow-pulse{0%,100%{opacity:.35;transform:scale(.96)}50%{opacity:.8;transform:scale(1.06)}}@media(prefers-reduced-motion:reduce){.oasis-wrap *{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}`}</style>
    <div className="pointer-events-none absolute -left-28 top-16 h-80 w-80 rounded-full bg-[#c47b47]/20 blur-[90px]" style={{animation:"wrap-drift 12s ease-in-out infinite, wrap-glow-pulse 7s ease-in-out infinite"}}/>
    <div className="pointer-events-none absolute -right-28 bottom-12 h-96 w-96 rounded-full bg-emerald-500/15 blur-[100px]" style={{animation:"wrap-drift 14s ease-in-out -5s infinite"}}/>
    <div className="pointer-events-none absolute inset-0 overflow-hidden">{Array.from({length:18},(_,i)=><span key={i} className="absolute h-1 w-1 rounded-full bg-[#f4d6a1]" style={{left:((i*37)%97)+"%",top:((i*53)%94)+"%",animation:"wrap-float "+(4+(i%5))+"s ease-in-out -"+((i%7)*.7)+"s infinite"}}/>)}</div>
    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_18%_22%,rgba(198,112,54,.22),transparent_38%),radial-gradient(ellipse_at_85%_75%,rgba(34,139,106,.18),transparent_40%)]"/>
    <header className="relative z-20 flex shrink-0 items-center justify-between px-4 pb-2 pt-3">
      <button onClick={() => expanded ? setExpanded(false) : onClose()} aria-label={expanded ? "Return to smartphone" : "Close wrap"} className="grid h-9 w-9 place-items-center rounded-full bg-white/10"><X size={17}/></button>
      <div className="text-center"><div className="text-[10px] font-black tracking-[.24em] text-white">OASIS CITY</div><div className="text-[8px] font-bold tracking-[.3em] text-emerald-200">MY WRAP OF THE YEAR</div></div>
      <div className="flex items-center gap-2">
        <button onClick={() => setExpanded(v => !v)} aria-label={expanded ? "Exit full screen" : "View full screen"} title={expanded ? "Return to smartphone" : "Expand to full screen"} className="grid h-9 w-9 place-items-center rounded-full bg-white/10">{expanded ? <Minimize2 size={16}/> : <Maximize2 size={16}/>}</button>
        <button onClick={toggleSound} aria-label={soundEnabled ? "Mute story sounds" : "Enable story sounds"} className={`grid h-9 w-9 place-items-center rounded-full ${soundEnabled ? "bg-[#f3d69a] text-[#19130e]" : "bg-white/10"}`}>{soundEnabled ? <Volume2 size={16}/> : <VolumeX size={16}/>}</button>
        <button onClick={share} disabled={!payload} aria-label="Share wrap" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 disabled:opacity-40"><Share2 size={16}/></button>
      </div>
    </header>

    {loading ? <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-4"><div className="h-12 w-12 animate-spin rounded-full border-2 border-white/15 border-t-emerald-300"/><p className="text-xs font-bold tracking-[.2em] text-white/60">GATHERING YOUR YEAR…</p></div>
    : error ? <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-7 text-center"><Sparkles className="mb-4 text-emerald-200" size={34}/><h2 className="text-xl font-black">Your story is waiting.</h2><p className="mt-2 text-xs leading-5 text-white/60">{error}</p><button onClick={onClose} className="mt-6 rounded-full bg-white px-6 py-3 text-xs font-black text-black">CLOSE</button></div>
    : payload && active ? <>
      <div className="relative z-20 mx-4 mt-1 flex shrink-0 gap-1.5">
        {slides.map((_, i) => <button key={i} onClick={() => { setIndex(i); setPaused(true); }} aria-label={`Go to story ${i + 1}`} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/20"><span key={`${i}-${index}-${paused}`} className="block h-full rounded-full" style={i < index ? {background:"#f3d69a",width:"100%"} : i === index ? {background:"#fff",animation:paused?"none":"wrap-progress 7.6s linear forwards"} : {width:0}}/></button>)}
      </div>
      <div className={`relative z-10 flex min-h-0 flex-1 flex-col px-4 pb-3 pt-3 md:mx-auto md:my-auto md:w-full ${expanded ? "md:max-w-none md:max-h-none" : "md:max-w-[460px] md:max-h-[calc(100dvh-100px)]"}`}>
        <div
          key={index} className={`wrap-story relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[1.7rem] border border-white/15 bg-gradient-to-br ${tone[active.mood] || tone["emerald"]} shadow-[0_24px_70px_rgba(0,0,0,.55)]`}
          onTouchStart={e => { touchStart.current = e.touches[0]?.clientX ?? null; holdStart(); }}
          onTouchEnd={e => { holdEnd(); const end = e.changedTouches[0]?.clientX ?? 0; if (touchStart.current !== null && Math.abs(end - touchStart.current) > 48) { end < touchStart.current ? next() : previous(); } touchStart.current = null; }}
          onMouseDown={holdStart} onMouseUp={holdEnd} onMouseLeave={holdEnd}
        >
          <div className="pointer-events-none absolute -right-28 top-14 h-72 w-72 rounded-full border border-white/[.12]" style={{animation:"wrap-orbit 28s linear infinite"}}/><div className="pointer-events-none absolute -right-16 top-28 h-52 w-52 rounded-full border border-white/[.10]"/><div className="pointer-events-none absolute -bottom-20 -left-10 h-64 w-64 rounded-full bg-white/[.055] blur-2xl"/>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[36%] bg-gradient-to-t from-black/70 to-transparent"/>
          <div className="pointer-events-none absolute bottom-0 left-0 right-0 flex h-[22%] items-end justify-around gap-[2px] opacity-25">{Array.from({length:17},(_,i)=><span key={i} className="block w-full rounded-t-sm bg-[#080b12]" style={{height:(24+(i*29)%76)+"%"}}/>)}</div>
          <div className="relative z-10 flex items-center justify-between px-5 pt-5"><span className="text-[9px] font-black tracking-[.2em] text-white/65">{active.eyebrow}</span><button onClick={() => setPaused(v => !v)} className="rounded-full bg-black/20 p-2" aria-label={paused ? "Resume" : "Pause"}>{paused ? <Play size={12}/> : <Pause size={12}/>}</button></div>
          <div className="relative z-10 flex min-h-0 flex-1 flex-col justify-center overflow-y-auto px-5 py-5" onClick={e => { const rect = e.currentTarget.getBoundingClientRect(); if (e.clientX - rect.left > rect.width * .58) next(); else previous(); }}>
            {index === 0 && <div className="mb-5 flex items-center gap-3"><div className="h-24 w-20 shrink-0 overflow-hidden rounded-2xl border border-white/25 bg-gradient-to-b from-white/20 to-black/30 shadow-xl">{payload.player.avatar && !payload.player.avatar.toLowerCase().endsWith(".glb") ? <img src={payload.player.avatar} alt="" className="h-full w-full object-cover"/> : <Canvas camera={{position:[0,1.1,4.8],fov:36}}><ambientLight intensity={1.8}/><directionalLight position={[3,5,4]} intensity={2}/><PlayerAvatar3D url={characterUrl(payload.memories?.characters?.[0]?.id ?? "default",payload.player.gender)} name={payload.player.display_name} scale={0.78}/></Canvas>}</div><div><div className="text-[9px] font-bold tracking-[.16em] text-white/60">YOUR CHARACTER · YOUR STORY</div><div className="text-sm font-black">{payload.player.display_name}</div><div className="text-[10px] text-white/60">@{payload.player.username}</div><div className="mt-1 text-[9px] font-bold tracking-wider text-[#f3d69a]">{payload.identity.title}</div></div></div>}
            <div className="wrap-reveal text-[clamp(2rem,8vw,3.1rem)] font-black leading-[.96] tracking-[-.055em]" style={{animation:"wrap-title-in .72s .12s cubic-bezier(.2,.75,.25,1) both"}}>{active.title}<span className="block bg-gradient-to-r from-white via-[#ffe0b4] to-[#ef9db2] bg-clip-text text-transparent"><Typewriter text={active.accent} speed={34}/></span></div>
            <p className="wrap-reveal mt-4 max-w-[28rem] text-[13px] leading-relaxed text-white/75" style={{animation:"wrap-reveal .65s .32s ease both"}}><Typewriter text={active.copy} speed={15}/></p>
            {active.metric && <div className="mt-7">
              <div className={`break-words text-[clamp(2rem,9vw,3.4rem)] font-black leading-none tracking-[-.05em] ${active.metric.length > 19 ? "text-[clamp(1.35rem,6vw,2rem)]" : ""}`}><CountUp key={String(index)+"-"+active.metric} value={active.metric}/></div>
              <div className="mt-2 text-[9px] font-black tracking-[.2em] text-white/55">{active.label}</div>
              {(active as any).secondary && <div className="mt-5 flex gap-5"><div><div className="text-xl font-black"><CountUp key={String(index)+"-secondary"} value={(active as any).secondary}/></div><div className="mt-1 text-[8px] font-black tracking-[.15em] text-white/50">{(active as any).secondaryLabel}</div></div>{(active as any).tertiary && <div><div className="text-xl font-black"><CountUp key={String(index)+"-tertiary"} value={(active as any).tertiary}/></div><div className="mt-1 text-[8px] font-black tracking-[.15em] text-white/50">{(active as any).tertiaryLabel}</div></div>}</div>}
            </div>}
            {(active as any).kind === "locations" && <div className="mt-5 space-y-2" style={{animation:"wrap-reveal .65s .25s ease both"}}>{(payload.memories?.top_locations ?? []).slice(0,4).map((place,i)=><div key={place.location_id} className="flex items-center justify-between rounded-xl border border-white/10 bg-black/20 px-3 py-2"><span className="flex min-w-0 items-center gap-2 text-[11px] font-bold"><span className="text-[#f3d69a]">0{i+1}</span><span className="truncate">{place.name}</span></span><span className="shrink-0 text-[10px] text-white/55">{place.visits} visits</span></div>)}{!payload.memories?.top_locations?.length && <p className="text-[10px] text-white/55">Your location history is just getting started. New visits will appear here.</p>}</div>}
            {(active as any).kind === "events" && <div className="mt-5 max-h-32 space-y-2 overflow-y-auto" style={{animation:"wrap-reveal .65s .25s ease both"}}>{(payload.memories?.events ?? []).slice(0,5).map((event,i)=><div key={String(event.at)+"-"+i} className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2"><span className="min-w-0 truncate text-[10px] font-bold">{event.title}</span><span className="shrink-0 text-[8px] tracking-wider text-[#f3d69a]">{event.source}</span></div>)}{!payload.memories?.events?.length && <p className="text-[10px] text-white/55">Your next city event memory is waiting to be made.</p>}</div>}
            {(active as any).kind === "characters" && <div className="mt-4 flex items-center gap-3" style={{animation:"wrap-reveal .7s .25s ease both"}}>{payload.memories?.characters?.[0] ? <><div className="h-36 w-28 shrink-0 overflow-hidden rounded-2xl border border-white/20 bg-gradient-to-b from-white/15 to-black/30"><Canvas camera={{position:[0,1.1,4.8],fov:36}}><ambientLight intensity={1.8}/><directionalLight position={[3,5,4]} intensity={2}/><PlayerAvatar3D url={characterUrl(payload.memories.characters[0].id,payload.player.gender)} name={payload.player.display_name} scale={0.78}/></Canvas></div><div className="min-w-0 space-y-2">{(payload.memories.characters ?? []).slice(0,4).map((character,i)=><div key={character.id} className="flex items-center justify-between gap-3 text-[10px]"><span className="truncate font-bold">{i+1}. {character.name}</span><span className="shrink-0 text-white/55">{character.uses}×</span></div>)}</div></> : <div className="rounded-xl border border-white/10 bg-black/20 p-3 text-[10px] text-white/55">Character selection memories begin when you choose a model in Character Studio after this update.</div>}</div>}
            {(active as any).kind === "archive" && <div className="mt-5 max-h-40 space-y-2 overflow-y-auto" style={{animation:"wrap-reveal .7s .25s ease both"}}>{(payload.memories?.top_locations ?? []).slice(0,3).map(place=><div key={place.location_id} className="flex items-center gap-2 text-[10px]"><MapPin size={12} className="text-[#f3d69a]"/><span className="truncate">{place.name}</span><span className="ml-auto text-white/50">{place.visits}×</span></div>)}{(payload.memories?.events ?? []).slice(0,4).map((event,i)=><div key={String(event.at)+"-archive-"+i} className="flex items-center gap-2 text-[10px]"><CalendarDays size={12} className="text-[#f3d69a]"/><span className="truncate">{event.title}</span><span className="ml-auto text-white/50">{new Date(event.at).toLocaleDateString("en-NG",{day:"numeric",month:"short"})}</span></div>)}{!payload.memories?.top_locations?.length && !payload.memories?.events?.length && <p className="text-[10px] text-white/55">Your memory vault will fill as you explore and attend events.</p>}<p className="border-t border-white/10 pt-2 text-[8px] leading-relaxed text-white/40">{payload.data_coverage.note}</p></div>}
            <div className="mt-7 flex items-center gap-2 text-white/45"><Icon size={15}/><span className="text-[9px] font-bold tracking-[.14em]">{active.foot}</span></div>
          </div>
          <div className="relative z-10 flex items-center justify-between px-5 pb-5"><span className="text-[9px] font-black tracking-[.25em] text-white/40">OASIS CITY · {payload.year}</span><span className="text-[9px] text-white/45">{String(index + 1).padStart(2,"0")} / {String(slides.length).padStart(2,"0")}</span></div>
        </div>
        <div className="flex shrink-0 items-center justify-between gap-3 px-1 pt-3">
          <button onClick={previous} disabled={index===0} className="grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/5 disabled:opacity-20" aria-label="Previous slide"><ChevronLeft size={19}/></button>
          <div className="flex-1 text-center text-[9px] text-white/40">TAP RIGHT TO CONTINUE · HOLD TO PAUSE</div>
          <button onClick={next} disabled={index===slides.length-1} className="grid h-10 w-10 place-items-center rounded-full bg-white text-black disabled:opacity-30" aria-label="Next slide"><ChevronRight size={19}/></button>
        </div>
        <div className="flex shrink-0 gap-2 pt-2">
          <button onClick={share} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#f3c17b] to-[#ed9db3] py-3 text-[11px] font-black text-[#17110e]"><Share2 size={14}/>{copied ? "CARD SAVED" : "SHARE MY WRAP"}</button>
          {index===slides.length-1 && <button onClick={onClose} className="rounded-full border border-white/20 px-5 py-3 text-[11px] font-black">DONE</button>}
        </div>
      </div>
    </> : null}
    <footer className={`relative z-20 flex shrink-0 justify-center pb-2 pt-1 ${expanded ? "hidden" : ""}`}><span className="h-1 w-24 rounded-full bg-white/65"/></footer>
  </div>;
  return expanded ? createPortal(wrapView, document.body) : wrapView;
}
