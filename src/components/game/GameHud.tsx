import { useState } from "react";
import { Home, Map, ShoppingBag, Smartphone, LayoutGrid } from "lucide-react";
import { Bar, Skill } from "@/components/game/GamePrimitives";
import { Phone } from "@/components/game/Phone";
import { formatNaira, WORK_JOBS, type HustleState, type NearbyPlayer } from "@/lib/lagosHustle";
import type { Location, Player } from "@/lib/game";

export const STATS=[["hunger","Hunger","🍲"],["energy","Energy","⚡"],["hygiene","Hygiene","🧼"],["bladder","Bladder","🚻"],["fun","Fun","🎮"],["social_status","Social Status","✨"],["health","Health","❤️"]] as const;

export type Activity={id:string;label:string;duration:number;started:number;kind:"home"|"work"};

/** Top pill (clock, mood, players here) and balance. */
export function TopHud({clock,mood,playersHere,balance}:{clock:Date;mood:number;playersHere:number;balance:number}){
 return <header className="game-hud-top pointer-events-none fixed left-0 right-0 top-0 z-[90] flex items-start justify-between gap-2 pl-3 pb-3 pt-[calc(.75rem+env(safe-area-inset-top))] sm:pl-5 sm:pb-5 sm:pt-[calc(1.25rem+env(safe-area-inset-top))]" style={{ paddingRight: "calc(var(--mm,156px) + 160px)" }}>
  <div className="pointer-events-auto flex max-w-[62%] items-center gap-2 rounded-full border border-white/10 bg-[#091511]/85 px-3 py-2 shadow-xl backdrop-blur-xl"><span className="text-xs">◷</span><b className="text-xs">{clock.toLocaleTimeString("en-NG",{timeZone:"Africa/Lagos",hour:"2-digit",minute:"2-digit"})}</b><span className="text-white/30">·</span><span className="text-[10px] text-emerald-200">🙂 {mood>=80?"Very happy":mood>=60?"Happy":mood>=40?"Okay":"Low mood"}</span></div>
  <div className="pointer-events-auto rounded-full border border-emerald-300/20 bg-[#091511]/90 px-3 py-2 text-xs font-black text-emerald-200 shadow-xl">{formatNaira(balance)}</div>
 </header>;
}

/** Compact needs strip (icon + mini bar). Tap opens the full sheet. */
export function NeedsStrip({state,onOpen}:{state:HustleState|null;onOpen:()=>void}){
 return <div className="game-needs-strip fixed left-3 top-[calc(76px+env(safe-area-inset-top))] z-[90] flex flex-col gap-1.5 rounded-2xl border border-white/10 bg-[#091511]/85 p-2 shadow-xl backdrop-blur-xl">
  {STATS.slice(0,6).map(([k,,icon])=>{const value=Number(state?.[k]??75);const color=value<20?"bg-red-400":value<45?"bg-amber-300":"bg-emerald-400";return <button key={k} onClick={onOpen} className="flex w-[116px] items-center gap-2 text-left"><span className="w-4 text-center text-xs">{icon}</span><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"><span className={"block h-full rounded-full "+color} style={{width:Math.max(0,Math.min(100,value))+"%"}}/></span></button>;})}
  <button onClick={onOpen} className="mt-1 rounded-lg bg-white/10 px-2 py-1 text-[9px] font-black">NEEDS · GOALS · SKILLS</button>
 </div>;
}

/** Bottom sheet for the current location. */
export function LocationSheet({locationName,mood,spots,onSpot,players,youName,onOpenPeople,onSelectPlayer,msg,setMsg,onSend,onGoHome,onGoTo}:{locationName:string;mood:string;spots:Location[];onSpot:(l:Location)=>void;players:NearbyPlayer[];youName:string;onOpenPeople:()=>void;onSelectPlayer:(p:NearbyPlayer)=>void;msg:string;setMsg:(v:string)=>void;onSend:()=>void;onGoHome:()=>void;onGoTo:()=>void}){
  const[open,setOpen]=useState(false);   // collapsed by default so it never blocks the game view
  if(!open)return <button type="button" onClick={()=>setOpen(true)} style={{ left: 150 }} className="game-location-sheet fixed bottom-[calc(18px+env(safe-area-inset-bottom))] z-[90] flex max-w-[190px] items-center gap-1.5 rounded-full border border-white/20 bg-[#08130f]/85 px-3 py-1.5 text-[11px] font-black text-white shadow-xl backdrop-blur"><span>📍</span><span className="truncate">{locationName}</span><span className="text-emerald-300">▲</span></button>;
  return <div className="game-location-sheet fixed bottom-[calc(64px+env(safe-area-inset-bottom))] left-3 right-3 z-[90] mx-auto max-w-2xl rounded-[1.7rem] border border-white/15 bg-[#08130f]/90 p-3 shadow-2xl backdrop-blur-2xl">
  <div className="flex items-start gap-2"><button type="button" aria-label="Collapse" onClick={()=>setOpen(false)} className="order-last grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-black">▼</button><div className="min-w-0 flex-1"><p className="text-[8px] font-black uppercase tracking-[.2em] text-emerald-300">You are at</p><h2 className="truncate text-lg font-black">{locationName}</h2><p className="truncate text-[10px] text-white/45">{mood}</p></div><button onClick={onOpenPeople} className="rounded-xl bg-white/10 px-3 py-2 text-[10px] font-bold">👥 {players.length} here</button></div>
  <div className="mt-2 grid grid-cols-2 gap-2"><button onClick={onGoHome} className="rounded-xl bg-emerald-400 px-3 py-2 text-[11px] font-black text-black">🏠 Ride home</button><button onClick={onGoTo} className="rounded-xl bg-white/10 px-3 py-2 text-[11px] font-black">📍 Go to…</button></div>
  {spots.length>0&&<><p className="mt-2 text-[8px] font-black uppercase tracking-[.2em] text-white/40">Spots nearby · tap to see them on the map</p><div className="mt-1 flex touch-pan-x gap-1.5 overflow-x-auto overscroll-x-contain">{spots.map(s=><button key={String(s.id)} onClick={()=>onSpot(s)} className="shrink-0 rounded-full border border-white/10 bg-white/[.06] px-3 py-1.5 text-[9px] font-bold">{s.name}</button>)}</div></>}
  <div className="mt-2 flex gap-2 overflow-x-auto"><div className="flex shrink-0 flex-col items-center gap-0.5"><span className="grid h-9 w-9 place-items-center rounded-full border-2 border-emerald-300 bg-emerald-400/15 text-[10px] font-black">YOU</span><span className="max-w-[44px] truncate text-[8px] text-white/50">{youName}</span></div>{players.slice(0,14).map(p=><button key={p.user_id} onClick={()=>onSelectPlayer(p)} className="flex shrink-0 flex-col items-center gap-0.5"><span className={"grid h-9 w-9 place-items-center rounded-full border-2 bg-white/10 text-[10px] font-black "+(p.online?"border-emerald-300/70":"border-white/15")}>{(p.display_name||p.username||"?").slice(0,2).toUpperCase()}</span><span className="max-w-[44px] truncate text-[8px] text-white/50">{p.display_name||p.username}</span></button>)}</div>
  <div className="mt-2 flex gap-2"><input value={msg} onChange={e=>setMsg(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&msg.trim())onSend();}} placeholder="Chat with people nearby..." className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[10px] outline-none"/><button onClick={()=>{if(msg.trim())onSend();}} className="rounded-xl bg-emerald-400 px-3 text-[10px] font-black text-black">Send</button></div>
 </div>;
}

/** Bottom navigation: Home, Buy, Map and the phone button. */
export function BottomNav({tab,onHome,onBuy,onMap,onPhone}:{tab:string;onHome:()=>void;onBuy:()=>void;onMap:()=>void;onPhone:()=>void}){
 const items:[string,string,typeof Home,()=>void][]=[["dashboard","Ride home",Home,onHome],["market","Buy",ShoppingBag,onBuy],["map","Map",Map,onMap],["phone","Phone",Smartphone,onPhone],["lobby","Lobby",LayoutGrid,()=>{window.location.assign("/lobby");}]];
 return <nav className="game-bottom-nav pointer-events-none fixed bottom-[calc(.5rem+env(safe-area-inset-bottom))] left-1/2 z-[95] -translate-x-1/2"><div className="pointer-events-auto grid grid-cols-5 gap-1 rounded-full border border-white/10 bg-[#070d0a]/80 px-1.5 py-1 shadow-xl backdrop-blur-xl">
  {items.map(([id,label,Icon,onClick])=><button key={id} onClick={onClick} className={"flex w-14 flex-col items-center gap-0.5 rounded-full py-1 text-[8px] font-black "+(tab===id?"bg-emerald-400/15 text-emerald-200":"text-white/45")}><Icon size={15}/>{label}</button>)}
 </div></nav>;
}

/** Progress bar for any running activity (home action or work shift) when the home scene is closed. */
export function ActivityBar({activity,progress,onCancel,className=""}:{activity:Activity;progress:number;onCancel:()=>void;className?:string}){
 return <div className={"game-activity-bar fixed z-[92] rounded-2xl border border-white/10 bg-[#101a14]/95 p-3 shadow-2xl backdrop-blur-xl "+className}><div className="flex items-center justify-between gap-2"><b className="truncate text-[11px]">{activity.kind==="work"?"💼 ":""}{activity.label}</b><button onClick={onCancel} className="shrink-0 text-[10px] font-bold text-red-300">Cancel ×</button></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-emerald-400 transition-[width]" style={{width:(progress*100)+"%"}}/></div><p className="mt-1 text-right text-[9px] text-white/40">{Math.max(0,Math.ceil(activity.duration*(1-progress)))}s left</p></div>;
}

const TABS=["Needs","Goals","Skills","People","Career"] as const;
function meets(state:HustleState|null,action:string){
 if(!state)return true;
 switch(action){
  case "frontend_dev":return state.tech_skill>=25;
  case "tech_lead":return state.tech_skill>=70;
  case "wholesale":return state.haggling>=30;
  case "import_export":return state.street_smarts>=60&&state.haggling>=60;
  case "management":return state.corporate_influence>=15;
  case "bank_manager":return state.corporate_influence>=50;
  case "md":return state.corporate_influence>=80;
  case "brand_deal":return state.social_status>=70;
  default:return true;
 }
}
/** Full Needs / Goals / Skills / People / Career sheet. */
export function NeedsSheet({state,players,initialTab="Needs",busy,onClose,onStartJob,onSelectPlayer}:{state:HustleState|null;players:NearbyPlayer[];initialTab?:typeof TABS[number];busy:boolean;onClose:()=>void;onStartJob:(action:string,label:string,seconds:number)=>void;onSelectPlayer:(p:NearbyPlayer)=>void}){
 const[tab,setTab]=useState<typeof TABS[number]>(initialTab);
 return <div className="fixed inset-0 z-[150] flex items-end bg-black/65 p-3 backdrop-blur-sm" onClick={onClose}><section onClick={e=>e.stopPropagation()} className="max-h-[78vh] w-full overflow-y-auto rounded-[2rem] border border-white/10 bg-[#0b1510] p-5">
  <div className="mb-3 flex items-center justify-between"><h2 className="text-xl font-black">Your life</h2><button onClick={onClose}>✕</button></div>
  <div className="mb-4 flex gap-1.5 overflow-x-auto">{TABS.map(t=><button key={t} onClick={()=>setTab(t)} className={"shrink-0 rounded-full px-3 py-1.5 text-[11px] font-black "+(tab===t?"bg-emerald-400 text-black":"bg-white/10")}>{t}</button>)}</div>
  {tab==="Needs"&&state&&<div className="grid grid-cols-2 gap-2">{STATS.map(([k,l,i])=><Bar key={k} label={l} value={Number(state[k])} icon={i}/>)}</div>}
  {tab==="Goals"&&<div className="space-y-2">{["Complete a work shift","Visit a new place","Eat, bathe and rest at home","Post on Hustle-Gram"].map(g=><div key={g} className="rounded-xl bg-white/5 p-3 text-xs font-bold">🎯 {g}</div>)}<p className="text-[10px] text-white/35">Daily goals reset every day.</p></div>}
  {tab==="Skills"&&<div className="grid grid-cols-2 gap-2"><Skill label="Tech" value={state?.tech_skill??0} icon="💻"/><Skill label="Haggling" value={state?.haggling??0} icon="🤝"/><Skill label="Street smarts" value={state?.street_smarts??0} icon="🧠"/><Skill label="Corporate influence" value={state?.corporate_influence??0} icon="🏢"/></div>}
  {tab==="People"&&<div className="space-y-2">{players.length===0&&<p className="text-xs text-white/40">Nobody else is here right now.</p>}{players.map(p=><button key={p.user_id} onClick={()=>onSelectPlayer(p)} className="flex w-full items-center gap-3 rounded-xl bg-white/5 p-3 text-left"><span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-400/15 text-[10px] font-black">{(p.display_name||p.username||"?").slice(0,2).toUpperCase()}</span><span className="min-w-0 flex-1"><b className="block truncate text-xs">{p.display_name||p.username}</b><small className="text-[9px] text-white/40">@{p.username} · {p.title||"Citizen"}</small></span><span className={p.online?"h-2 w-2 rounded-full bg-emerald-400":"h-2 w-2 rounded-full bg-white/25"}/></button>)}</div>}
  {tab==="Career"&&<div className="space-y-2">{Object.entries(WORK_JOBS).map(([action,job])=>{const ok=meets(state,action);return <div key={action} className={"flex items-center gap-3 rounded-xl border p-3 "+(ok?"border-white/10 bg-white/5":"border-white/5 bg-white/[.02] opacity-60")}><div className="min-w-0 flex-1"><b className="block text-xs">{job.label}</b><small className="text-[9px] text-white/45">{job.pay} · {job.seconds}s · -{job.energy} energy{job.requires?" · needs "+job.requires:""}</small></div><button disabled={busy||!ok} onClick={()=>onStartJob(action,job.label,job.seconds)} className="rounded-lg bg-emerald-400 px-3 py-2 text-[10px] font-black text-black disabled:opacity-40">{ok?"Start shift":"Locked"}</button></div>;})}<p className="text-[10px] text-white/35">Shifts run in real time on the server. Pay is collected when the timer ends, with a short rest between shifts and lower pay for repeating the same job.</p></div>}
 </section></div>;
}

/** The smartphone: lock screen, home screen and apps (bank, messages, maps, rides, gigs, contacts). */
export function PhoneSheet({player,locations,nearby,balance,onClose,onTransfer,onShowOnMap,onPlayerUpdate}:{player:Player;locations:Location[];nearby:NearbyPlayer[];balance:number;onClose:()=>void;onTransfer:(id:string,amount:number)=>Promise<void>;onShowOnMap:(locationId:string)=>void;onPlayerUpdate:(player:Player)=>void}){
  return <Phone player={player} locations={locations} nearby={nearby} balance={balance} onClose={onClose} onTransfer={onTransfer} onShowOnMap={onShowOnMap} onPlayerUpdate={onPlayerUpdate}/>;
}
