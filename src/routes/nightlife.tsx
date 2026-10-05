import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Crown, Music2, MessageCircle, Mic2, Sparkles, Wallet, ShieldAlert } from "lucide-react";
import { GameShell } from "@/components/GameShell";
import { formatNaira, getLocations, getMyLifeStatus, getMyPlayer, getCityNpcs, nightlifeAction, talkToNpc, travelTo, type CityNpc, type Location } from "@/lib/game";

export const Route = createFileRoute("/nightlife")({ component: Nightlife });

function sound(kind: "dance" | "money" | "alert" | "jail" | "talk") {
  try {
    const C = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new C();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    const map = { dance:[220,330], money:[520,700], alert:[180,110], jail:[90,70], talk:[300,380] }[kind];
    o.frequency.setValueAtTime(map[0],ctx.currentTime);
    o.frequency.linearRampToValueAtTime(map[1],ctx.currentTime+.16);
    g.gain.setValueAtTime(.045,ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.22);
    o.start(); o.stop(ctx.currentTime+.23);
  } catch {}
}

const clubs = ["obula-clubhouse","dorime-clubhouse","agba-baller-clubhouse"];

function Nightlife() {
  const navigate = useNavigate();
  const [places,setPlaces]=useState<Location[]>([]);
  const [player,setPlayer]=useState<any>(null);
  const [npcs,setNpcs]=useState<CityNpc[]>([]);
  const [selected,setSelected]=useState<Location|null>(null);
  const [caption,setCaption]=useState("Pick a clubhouse. No cutscene — just quick text, action words and sound.");
  const [busy,setBusy]=useState(false);
  const [jail,setJail]=useState<any>(null);

  async function load() {
    const [p,l,s]=await Promise.all([getMyPlayer(),getLocations(),getMyLifeStatus()]);
    setPlayer(p); setPlaces(l.filter(x=>clubs.includes(x.slug))); setJail(s);
    const current=l.find(x=>x.id===p?.location_id);
    setSelected(current && clubs.includes(current.slug) ? current : l.find(x=>x.slug==="obula-clubhouse") ?? null);
  }
  useEffect(()=>{void load().catch(()=>navigate({to:"/login"}));},[navigate]);

  useEffect(()=>{if(selected) void getCityNpcs(selected.id).then(setNpcs).catch(()=>setNpcs([]));},[selected]);

  const here=player?.location_id===selected?.id;
  const jailText=jail?.jailed && jail.jail_until ? new Date(jail.jail_until).toLocaleTimeString() : null;

  async function travel() {
    if(!selected || here || busy) return;
    setBusy(true); setCaption("ACTION: travelling to the clubhouse...");
    try { await travelTo(selected.id); await load(); setCaption("ARRIVED: the music is already loud."); sound("dance"); }
    catch(e){setCaption(e instanceof Error?e.message:"Travel failed.");}
    finally{setBusy(false);}
  }
  async function act(action:"dance"|"buy-drinks"|"vip-table"|"big-spend"|"club-hop") {
    setBusy(true);
    try { const r=await nightlifeAction(action); setCaption("ACTION: "+r.caption+(r.efcc_flagged?"  ⚠ EFCC WATCHLIST: unusual spending was flagged.":"")); sound(r.efcc_flagged?"alert":action==="dance"?"dance":"money"); await load(); }
    catch(e){setCaption("SYSTEM: "+(e instanceof Error?e.message:"Action failed.")); sound("alert");}
    finally{setBusy(false);}
  }
  async function talk(npc:CityNpc) {
    try { const r=await talkToNpc(npc.id); setCaption(r.reply); sound("talk"); } catch(e){setCaption(e instanceof Error?e.message:"Dialogue failed.");}
  }

  return <GameShell>
    <section className="rounded-[2rem] border border-amber-300/15 bg-[#0d100e] p-6 sm:p-8">
      <button onClick={()=>navigate({to:"/game"})} className="mb-5 inline-flex items-center gap-2 text-xs font-bold text-white/40 hover:text-amber-300"><ArrowLeft size={14}/> Back to life</button>
      <div className="flex items-start justify-between gap-4">
        <div><p className="text-[10px] font-bold uppercase tracking-[.25em] text-amber-300">Nightlife</p><h1 className="mt-2 text-3xl font-black">Shut down the place.</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">Obula. Dorime. Agba Baller. Dance, talk, flex, spend and meet people. Everything is quick text-to-text — no forced crime scenes.</p></div>
        <Music2 className="text-amber-300" size={28}/>
      </div>
      {jail?.jailed && <div className="mt-5 rounded-2xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-200"><b>🚔 YOU ARE IN JAIL.</b> Release time: {jailText}. You cannot perform city actions until then.</div>}
      <div className="mt-6 grid gap-3 md:grid-cols-3">{places.map(p=><button key={p.id} onClick={()=>setSelected(p)} className={"rounded-2xl border p-4 text-left "+(selected?.id===p.id?"border-amber-300/40 bg-amber-300/[.06]":"border-white/10 bg-white/[.025]")}><p className="text-[10px] uppercase tracking-widest text-amber-300/60">Clubhouse</p><h2 className="mt-1 font-black">{p.name}</h2><p className="mt-2 text-xs text-white/35">{p.description}</p></button>)}</div>
      {selected && <div className="mt-5 rounded-3xl border border-white/10 bg-black/20 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs text-white/40">Selected</p><h2 className="text-xl font-black">{selected.name}</h2></div><button onClick={()=>void travel()} disabled={here||busy||Boolean(jail?.jailed)} className="rounded-xl bg-amber-300 px-4 py-2 text-xs font-black text-black disabled:opacity-40">{here?"You are here":"Enter clubhouse"}</button></div>
        <div className="mt-5 rounded-2xl border border-amber-300/10 bg-amber-300/[.035] p-4"><p className="text-[10px] font-bold uppercase tracking-widest text-amber-300">Live caption</p><p className="mt-2 text-sm leading-6 text-white/75">{caption}</p></div>
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {[["dance","💃 Dance"],["buy-drinks","🥂 Buy drinks"],["vip-table","👑 VIP table"],["big-spend","💸 Big flex"],["club-hop","🚘 Club hop"]].map(([a,label])=><button key={a} disabled={!here||busy||Boolean(jail?.jailed)} onClick={()=>void act(a as any)} className="rounded-xl border border-white/10 bg-white/[.035] px-3 py-3 text-xs font-bold text-white/70 hover:border-amber-300/30 disabled:opacity-30">{label}</button>)}
        </div>
        <div className="mt-6"><p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-amber-300">People around you</p><div className="grid gap-2 sm:grid-cols-2">{npcs.map(n=><div key={n.id} className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[.025] p-3"><div><p className="text-sm font-bold">{n.name}</p><p className="text-[11px] text-white/35">{n.role}</p></div><button disabled={!here||Boolean(jail?.jailed)} onClick={()=>void talk(n)} className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-[11px] font-bold disabled:opacity-30"><MessageCircle size={13}/> Talk</button></div>)}</div></div>
        <div className="mt-6 flex flex-wrap gap-2 text-[11px] text-white/35"><span className="inline-flex items-center gap-1"><Wallet size={13}/> {formatNaira(player?.balance??0)}</span><span className="inline-flex items-center gap-1"><ShieldAlert size={13}/> EFCC risk {jail?.efcc_risk??0}%</span></div>
      </div>}
    </section>
  </GameShell>
}
