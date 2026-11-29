import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Music2, Wallet, ShieldAlert, Wine, Zap, Timer } from "lucide-react";
import { GameShell } from "@/components/GameShell";
import { claimClubDrop, formatNaira, getLocations, getMyLifeStatus, getMyPlayer, getPublicGameSettings, nightlifeAction, travelTo, type Location } from "@/lib/game";
import { supabase } from "@/integrations/supabase/client";

export const Route=createFileRoute("/nightlife")({component:Nightlife,head:()=>({meta:[
 {title:"The Clubhouse — Michael City RP"},
 {name:"description",content:"Join the live music, nightlife and player events at Michael City’s Clubhouse."},
 {property:"og:title",content:"The Clubhouse — Michael City RP"},
 {property:"og:description",content:"Join the live music, nightlife and player events at Michael City’s Clubhouse."},
 {property:"og:type",content:"website"},
 {name:"twitter:card",content:"summary"},
]})});

type Event={id:string;player_id?:string;action_type:string;amount:number;caption:string;created_at?:string;display_name?:string;tier?:string;bottles?:number};
type Drop={id:string;value:number;pos_x:number;pos_y:number;claimed_by?:string|null};

function sound(kind:"money"|"dance"|"drink"|"alert"){
 try{const C=window.AudioContext||(window as any).webkitAudioContext;const c=new C();const o=c.createOscillator();const g=c.createGain();o.connect(g);g.connect(c.destination);const m={money:[520,800],dance:[220,420],drink:[300,620],alert:[150,90]}[kind];o.frequency.setValueAtTime(m[0]!,c.currentTime);o.frequency.linearRampToValueAtTime(m[1]!,c.currentTime+.18);g.gain.setValueAtTime(.045,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.24);o.start();o.stop(c.currentTime+.25);}catch{}
}

const spray=[
 ["spray-10000","₦10,000","Money spray","text-[10px]"],
 ["spray-100000","₦100,000","Hype Man","text-[10px]"],
 ["spray-1000000","₦1,000,000","Rich Man","text-[10px]"],
 ["spray-3000000","₦3,000,000","Odogwu","text-[10px]"],
 ["spray-10000000","₦10,000,000","Mega Hype","text-[10px]"],
] as const;
const drinks=[
 ["drink-obule","₦1M · 5 bottles","OBULE"],
 ["drink-dorime","₦5M · 20 bottles","DORIME"],
 ["drink-agbga","₦10M · 30 bottles","AGBGA DOLLAR ODOGWU"],
] as const;

function Nightlife(){
 const navigate=useNavigate();const [place,setPlace]=useState<Location|null>(null);const [player,setPlayer]=useState<any>(null);const [status,setStatus]=useState<any>(null);
 const [events,setEvents]=useState<Event[]>([]);const [drops,setDrops]=useState<Drop[]>([]);const [message,setMessage]=useState("Welcome to The Clubhouse. There is no hype cooldown — keep the energy moving.");
 const [trip,setTrip]=useState<any>(null);const [lastMillion,setLastMillion]=useState(0);const [adminEvent,setAdminEvent]=useState<any>(null);const [clubEnabled,setClubEnabled]=useState(true);

 async function load(){
  const [p,l,s,settings]=await Promise.all([getMyPlayer(),getLocations(),getMyLifeStatus(),getPublicGameSettings()]);
  setPlayer(p);setStatus(s);setClubEnabled(settings["clubhouse_enabled"] !== false);setPlace(l.find(x=>x.slug==="clubhouse")??null);
  const club=l.find(x=>x.slug==="clubhouse");
  if(club&&p?.location_id===club.id){
    const {data}=await (supabase.from as any)("nightlife_actions").select("*").eq("location_id",club.id).order("created_at",{ascending:false}).limit(18);
    if(data)setEvents(data);
    const {data:d}=await (supabase.from as any)("club_drops").select("id,value,pos_x,pos_y,claimed_by").is("claimed_by",null).order("created_at",{ascending:false}).limit(80);
    if(d)setDrops(d);
  }
 }
 useEffect(()=>{void load().catch(()=>navigate({to:"/login"}));},[navigate]);

 useEffect(()=>{
  if(!place||player?.location_id!==place.id)return;
  const ch=supabase.channel("clubhouse-live")
   .on("postgres_changes",{event:"INSERT",schema:"public",table:"nightlife_actions"},p=>{
     const e=p.new as Event;setEvents(prev=>[e,...prev.filter(x=>x.id!==e.id)].slice(0,18));
     if(e.action_type.startsWith("spray-"))sound("money");else if(e.action_type.startsWith("drink-"))sound("drink");else sound("dance");
   })
   .on("postgres_changes",{event:"INSERT",schema:"public",table:"club_drops"},p=>setDrops(prev=>[p.new as Drop,...prev].slice(0,80)))
   .on("postgres_changes",{event:"UPDATE",schema:"public",table:"club_drops"},p=>{const d=p.new as Drop;setDrops(prev=>d.claimed_by?prev.filter(x=>x.id!==d.id):prev.map(x=>x.id===d.id?d:x));})
   .subscribe();
  return()=>{void supabase.removeChannel(ch)};
 },[place?.id,player?.location_id]);

 useEffect(()=>{
  if(!place||player?.location_id!==place.id)return;
  const ch=supabase.channel("clubhouse-admin-events")
   .on("postgres_changes",{event:"*",schema:"public",table:"admin_events"},p=>{
    const e=p.new as any;
    if(e?.status==="live" || e?.status==="scheduled"){setAdminEvent(e);sound("alert");}
   }).subscribe();
  return()=>{void supabase.removeChannel(ch)};
 },[place?.id,player?.location_id]);

 async function enter(){
  if(!place||player?.location_id===place.id)return;
  setTrip({mode:"car",eta_seconds:8});setMessage("🚗 Your ride is moving across the map to The Clubhouse...");
  try{await travelTo(place.id);await load();setMessage("🎉 ARRIVED — The Clubhouse is live. Dance floor open.");sound("dance");}catch(e){setMessage(e instanceof Error?e.message:"Could not enter clubhouse.");}finally{setTrip(null);}
 }
 async function act(action:string){
  try{
   const r=await nightlifeAction(action as any);setMessage(r.caption);
   if(action==="spray-1000000"){setLastMillion(n=>n+1);} else if(!action.startsWith("spray-"))setLastMillion(0);
   if(r.efcc_flagged)setStatus(await getMyLifeStatus());
   // The database Realtime stream makes the event visible to every player in the clubhouse.
  }catch(e){setMessage(e instanceof Error?e.message:"Action failed.");sound("alert");}
 }
 async function collect(id:string){
  try{const r=await claimClubDrop(id);if(r.claimed){setDrops(prev=>prev.filter(x=>x.id!==id));setMessage("💵 You grabbed "+formatNaira(r.value)+" from the money rain!");}}catch{}
 }
 const here=Boolean(clubEnabled&&place&&player?.location_id===place.id);
 const millionTitle=lastMillion>=3?"ODOGWU CHAIN ACTIVE":"RICH MAN";
 return <GameShell>
  <section className="relative overflow-hidden rounded-[2rem] border border-pink-300/15 bg-[radial-gradient(circle_at_50%_20%,rgba(255,40,140,.16),transparent_35%),#090b0a] p-5 sm:p-7">
   <div className="pointer-events-none absolute inset-0 opacity-30" style={{backgroundImage:"linear-gradient(90deg,transparent 49%,rgba(255,255,255,.05) 50%,transparent 51%)"}}/>
   <button onClick={()=>navigate({to:"/game"})} className="relative mb-4 inline-flex items-center gap-2 text-xs font-bold text-white/40 hover:text-amber-300"><ArrowLeft size={14}/> Back to life</button>
   <div className="relative flex flex-wrap items-start justify-between gap-4"><div><p className="text-[10px] font-black uppercase tracking-[.3em] text-pink-300">One shared clubhouse</p><h1 className="mt-2 text-4xl font-black">THE CLUBHOUSE</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-white/45">One nightlife location. Obula, Dorime and Agbga Baller are hype tiers inside the same room. Every player in the clubhouse sees the money rain, hypes, bottles and celebrations live.</p></div><Music2 className="text-pink-300" size={30}/></div>
   {adminEvent&&<div className="relative mt-5 rounded-2xl border border-amber-300/25 bg-amber-300/10 p-4"><p className="text-[10px] font-black uppercase tracking-widest text-amber-300">📢 Live city event</p><h3 className="mt-1 font-black">{adminEvent.name}</h3><p className="mt-1 text-xs text-white/55">{adminEvent.description}</p><button onClick={()=>setAdminEvent(null)} className="mt-2 text-[10px] text-white/35">Dismiss</button></div>}
   {status?.jailed&&<div className="relative mt-5 rounded-2xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-200">🚔 You are in jail until {status.jail_until?new Date(status.jail_until).toLocaleTimeString():"later"}.</div>}
   {!clubEnabled&&<div className="relative mt-5 rounded-2xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-200">🔒 The Clubhouse is currently closed by the game administrators.</div>}
   {!here&&clubEnabled&&<button onClick={()=>void enter()} disabled={Boolean(status?.jailed)||Boolean(trip)} className="relative mt-5 rounded-2xl bg-amber-300 px-5 py-3 text-sm font-black text-black disabled:opacity-40">{trip?"🚗 "+trip.eta_seconds+"s — moving...":"Enter The Clubhouse"}</button>}
   {trip&&<div className="relative mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full w-1/2 animate-pulse rounded-full bg-amber-300"/></div>}
  </section>

  {here&&<section className="mt-5 rounded-[2rem] border border-white/10 bg-white/[.025] p-4 sm:p-6">
   <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] uppercase tracking-widest text-amber-300">Live room</p><h2 className="text-xl font-black">Everybody sees the hype</h2></div><div className="flex gap-2 text-xs text-white/40"><span className="inline-flex items-center gap-1"><Wallet size={13}/>{formatNaira(player?.balance??0)}</span><span className="inline-flex items-center gap-1"><ShieldAlert size={13}/>EFCC {status?.efcc_risk??0}%</span></div></div>
   <div className="relative mt-4 min-h-[420px] overflow-hidden rounded-3xl border border-pink-300/10 bg-[radial-gradient(circle_at_50%_40%,rgba(255,0,150,.18),transparent_40%),linear-gradient(135deg,#151216,#070807)]">
    <div className="absolute inset-x-0 top-5 text-center"><div className="inline-flex items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-xs font-black text-pink-200 backdrop-blur">🪩 DJ BOOTH · 6+ PLAYERS · LIVE</div></div>
    <div className="absolute inset-0 grid place-items-center"><div className="grid grid-cols-4 gap-3 text-4xl opacity-80 sm:text-5xl"><span>💃</span><span>🕺</span><span>💃</span><span>🕺</span><span>🕺</span><span>💃</span><span>🕺</span><span>💃</span></div></div>
    {drops.map(d=><button key={d.id} onClick={()=>void collect(d.id)} className="absolute animate-bounce text-2xl drop-shadow-[0_0_12px_rgba(255,210,0,.7)]" style={{left:d.pos_x+"%",top:d.pos_y+"%"}}>💵</button>)}
    {events.slice(0,8).map((e,i)=><div key={e.id} className="absolute left-2 right-2 rounded-2xl bg-black/70 px-4 py-2 text-center text-xs font-black text-white shadow-2xl backdrop-blur animate-pulse" style={{top:(52+i*8)+"%"}}>{e.caption}</div>)}
    <div className="absolute bottom-3 left-3 right-3 rounded-2xl border border-white/10 bg-black/65 p-3 backdrop-blur"><p className="text-[10px] font-bold uppercase tracking-widest text-amber-300">Club feed</p><p className="mt-1 text-xs text-white/65">{message}</p></div>
   </div>
   <p className="mt-2 text-[11px] text-white/30">Tap the floating 💵 before another player does. The fastest tapper wins that drop.</p>

   <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{spray.map(([action,amount,title])=><button key={action} onClick={()=>void act(action)} disabled={Boolean(status?.jailed)} className="group rounded-2xl border border-pink-300/15 bg-pink-300/[.04] p-4 text-left hover:border-pink-300/45 disabled:opacity-30"><div className="flex items-center justify-between"><span className="text-xl">💸</span><Zap size={14} className="text-pink-300"/></div><p className="mt-2 text-sm font-black">{amount}</p><p className="text-[10px] uppercase tracking-widest text-pink-300/70">{action==="spray-1000000"&&lastMillion>=2?millionTitle:title}</p><p className="mt-2 text-[10px] text-white/35">{action==="spray-10000"?"Money flies":action==="spray-100000"?"Hype man calls your name":action==="spray-1000000"?"Rich Man title":action==="spray-3000000"?"Odogwu is here":"Lights fasten + shiny particles"}</p></button>)}</div>

   <div className="mt-6 rounded-3xl border border-amber-300/10 bg-amber-300/[.025] p-4"><div className="flex items-center gap-2"><Wine size={17} className="text-amber-300"/><h3 className="font-black">Bottle service</h3></div><div className="mt-3 grid gap-3 md:grid-cols-3">{drinks.map(([action,label,title])=><button key={action} onClick={()=>void act(action)} disabled={Boolean(status?.jailed)} className="rounded-2xl border border-white/10 bg-black/20 p-4 text-left hover:border-amber-300/35 disabled:opacity-30"><p className="text-xs font-black text-amber-200">{title}</p><p className="mt-1 text-sm font-black">{label}</p><p className="mt-3 text-lg">{title==="OBULE"?"🍾🍾🍾🍾🍾":title==="DORIME"?"🍾🍾🍾🍾🍾🍾🍾🍾 · 💃💃💃💃💃💃💃💃":"🍾🪩💃🕺🎊✨🪩💃🕺🎊✨🍾"}</p><p className="mt-2 text-[10px] text-white/35">Name callout · animated bottle/dancer celebration · visible to the whole club</p></button>)}</div></div>
   <div className="mt-5 rounded-2xl border border-white/10 bg-white/[.02] p-4 text-xs text-white/35"><Timer size={14} className="mr-1 inline"/> No hype cooldown. Each tap creates a new event; multiple hypes can overlap on screen. Large spending can raise the in-game EFCC suspicion meter.</div>
  </section>}
 </GameShell>
}
