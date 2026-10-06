import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Compass, MapPin, Shield, Sparkles, Siren, Music2, LockKeyhole } from "lucide-react";
import { GameShell } from "@/components/GameShell";
import { getCurrentUser, getMyPlayer, getLocations, getMyLifeIdentity, attemptCrime, getMyLifeStatus, formatNaira, type Location, type Player, type LifeIdentity } from "@/lib/game";

export const Route = createFileRoute("/game")({ component: Game });

function actionSound(kind:"success"|"caught"|"escape"|"talk"){ try { const C=window.AudioContext||(window as any).webkitAudioContext; const c=new C(); const o=c.createOscillator(); const g=c.createGain(); o.connect(g);g.connect(c.destination); const m={success:[440,620],caught:[150,80],escape:[300,520],talk:[280,360]}[kind]; o.frequency.setValueAtTime(m[0]!,c.currentTime);o.frequency.linearRampToValueAtTime(m[1]!,c.currentTime+.18);g.gain.setValueAtTime(.05,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.24);o.start();o.stop(c.currentTime+.25);}catch{} }

function Game() {
  const navigate=useNavigate();
  const [ready,setReady]=useState(false);
  const [player,setPlayer]=useState<Player|null>(null);
  const [locations,setLocations]=useState<Location[]>([]);
  const [identity,setIdentity]=useState<LifeIdentity|null>(null);
  const [status,setStatus]=useState<any>(null);
  const [caption,setCaption]=useState("Choose an action. OASIS CITY responds with quick text, not long cutscenes.");

  useEffect(()=>{async function load(){const u=await getCurrentUser();if(!u){await navigate({to:"/login"});return;}const [p,l,i,s]=await Promise.all([getMyPlayer(),getLocations(),getMyLifeIdentity(),getMyLifeStatus()]);if(!p){await navigate({to:"/create-character"});return;}setPlayer(p);setLocations(l);setIdentity(i);setStatus(s);setReady(true);}void load().catch(()=>navigate({to:"/login"}));},[navigate]);

  if(!ready||!player)return <div className="min-h-screen bg-[#070807] text-white grid place-items-center"><div className="text-sm text-white/40">Entering OASIS CITY...</div></div>;
  const current=locations.find(l=>l.id===player.location_id);

  async function crime(type:"pickpocket"|"bank_robbery"|"vip_sneak"|"counterfeit_goods",label:string){
    try{const r=await attemptCrime(type);if(r.arrested){setCaption("🚔 CAUGHT — "+label+". You are in jail for "+r.jail_minutes+" minutes. Fine: "+formatNaira(r.fine)+".");actionSound("caught");}else if(r.escaped){setCaption("🏃 ESCAPED — "+label+". You got away this time.");actionSound("escape");}else{setCaption("ACTION — "+label+" completed.");actionSound("success");}setStatus(await getMyLifeStatus());}
    catch(e){setCaption(e instanceof Error?e.message:"Action failed.");}
  }

  return <GameShell>
    <section className="relative overflow-hidden rounded-[2rem] border border-amber-300/15 bg-[#0d100e] p-6 sm:p-9">
      <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-amber-300/10 blur-3xl"/>
      <div className="relative">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.25em] text-amber-300"><Sparkles size={14}/> Your city. Your story.</div>
        <h1 className="mt-3 max-w-3xl text-3xl font-black tracking-tight sm:text-5xl">Welcome back, {player.display_name}.</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-white/50">A Nigerian shared-life simulator: work, money, relationships, entertainment, nightlife, adventure and optional risky role-play.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button onClick={()=>navigate({to:"/city"})} className="inline-flex items-center gap-2 rounded-xl bg-amber-300 px-5 py-3 text-sm font-black text-black">Explore city <ArrowRight size={16}/></button>
          <button onClick={()=>navigate({to:"/nightlife"})} className="inline-flex items-center gap-2 rounded-xl border border-amber-300/20 bg-amber-300/[.05] px-5 py-3 text-sm font-bold text-amber-200"><Music2 size={16}/> Nightlife</button>
          <button onClick={()=>navigate({to:"/profile"})} className="rounded-xl border border-white/10 bg-white/[.04] px-5 py-3 text-sm font-bold text-white/80">View profile</button>
        </div>
      </div>
    </section>

    {status?.jailed&&<section className="mt-6 rounded-[2rem] border border-red-400/20 bg-red-400/[.05] p-6"><div className="flex items-center gap-3 text-red-200"><LockKeyhole size={20}/><div><p className="font-black">YOU ARE IN JAIL</p><p className="text-xs text-red-200/60">Release: {status.jail_until?new Date(status.jail_until).toLocaleString():"processing"}</p></div></div></section>}

    <section className="mt-6 grid gap-4 lg:grid-cols-[1.25fr_.75fr]">
      <div className="rounded-[2rem] border border-white/10 bg-white/[.025] p-6"><div className="flex items-center justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[.22em] text-amber-300">Current location</p><h2 className="mt-1 text-xl font-black">{current?.name??"OASIS CITY"}</h2></div><MapPin className="text-amber-300/70" size={20}/></div><p className="mt-3 text-sm leading-6 text-white/45">{current?.description}</p><div className="mt-5 rounded-2xl border border-white/10 bg-black/20 p-4 text-xs text-white/45">Identity: <b className="text-white/70">{identity?.background}</b> · {identity?.state_of_origin} · {identity?.neighborhood}</div></div>
      <div className="rounded-[2rem] border border-white/10 bg-white/[.025] p-6"><div className="flex items-center gap-2"><Shield size={17} className="text-amber-300"/><h2 className="font-bold">Life status</h2></div><div className="mt-5 space-y-4">{[["Health",player.health],["Energy",player.energy],["Hunger",player.hunger]].map(([l,v])=><div key={String(l)}><div className="mb-1 flex justify-between text-[11px]"><span className="text-white/45">{l}</span><span>{v}%</span></div><div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-amber-300" style={{width:String(v)+"%"}}/></div></div>)}</div></div>
    </section>

    <section className="mt-6 rounded-[2rem] border border-white/10 bg-white/[.025] p-6">
      <div className="flex items-center gap-2"><Siren size={17} className="text-red-300"/><h2 className="font-black">Quick risky role-play</h2></div>
      <p className="mt-2 text-xs text-white/35">There are no crime scenes. Tap an action, read the caption, hear a short result sound, and move on. If caught, jail is immediate.</p>
      <div className="mt-4 rounded-2xl border border-amber-300/10 bg-amber-300/[.035] p-4"><p className="text-[10px] font-bold uppercase tracking-widest text-amber-300">Action caption</p><p className="mt-2 text-sm text-white/75">{caption}</p></div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">{[["pickpocket","Pickpocket"],["bank_robbery","Bank robbery"],["vip_sneak","Sneak into VIP"],["counterfeit_goods","Sell fake goods"]].map(([t,l])=><button key={t} disabled={Boolean(status?.jailed)} onClick={()=>void crime(t as any,l as string)} className="rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-xs font-bold text-white/65 hover:border-red-300/30 disabled:opacity-30">{l}</button>)}</div>
    </section>

    <section className="mt-6 rounded-[2rem] border border-white/10 bg-white/[.025] p-6"><p className="text-[10px] font-bold uppercase tracking-[.22em] text-amber-300">Your starter life</p><div className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-2xl border border-white/10 p-4"><p className="text-xs text-white/40">Origin</p><p className="font-bold">{identity?.origin.name}</p><p className="mt-1 text-xs text-white/35">{identity?.origin.description}</p></div><div className="rounded-2xl border border-white/10 p-4"><p className="text-xs text-white/40">Bank balance</p><p className="text-2xl font-black text-amber-300">{formatNaira(player.balance)}</p><p className="mt-1 text-xs text-white/35">Samsung Galaxy · {identity?.phone.phone_number}</p></div></div></section>
  </GameShell>
}
