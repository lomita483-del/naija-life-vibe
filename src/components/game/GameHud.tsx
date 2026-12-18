import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Banknote, BedDouble, Bell, Crown, Droplets, Gem, Heart, Map, Package, Plus, Settings, Smartphone, Smile, UserRound, Users, Zap } from "lucide-react";
import { Bar, Skill } from "@/components/game/GamePrimitives";
import { Phone } from "@/components/game/Phone";
import { characterProgress, percent } from "@/lib/hud";
import { formatNaira, WORK_JOBS, loadRecentLagosChat, subscribeLagosChat, type HustleChat, type HustleState, type NearbyPlayer } from "@/lib/lagosHustle";
import type { Location, Player } from "@/lib/game";
import { relRequest } from "@/lib/phoneApps";

export const STATS=[["hunger","Hunger","🍲"],["energy","Energy","⚡"],["hygiene","Hygiene","🧼"],["bladder","Bladder","🚻"],["fun","Fun","🎮"],["social_status","Social Status","✨"],["health","Health","❤️"]] as const;

export type Activity={id:string;label:string;duration:number;started:number;kind:"home"|"work"};
export type PhoneDestination="bank"|"messages"|"settings"|"stores"|"relations";

const AVATAR_COLORS:Record<string,string>={"avatar-coral":"#b85248","avatar-emerald":"#19745b","avatar-cobalt":"#315b9a","avatar-gold":"#a77b24","avatar-violet":"#70509b","avatar-sunset":"#a45c37"};

/** Saved character identity at top-left; live wallet and shortcuts at top-right. */
export function TopHud({player,state,balance,unread,onOpenProfile,onCash,onPremium,onNotifications,onSettings}:{player:Player;state:HustleState|null;balance:number;unread:number;onOpenProfile:()=>void;onCash:()=>void;onPremium:()=>void;onNotifications:()=>void;onSettings:()=>void}){
 const name=String(player.display_name||player.username||"Player");
 const title=String(player.title??"").trim();
 const derivedProgress=characterProgress(state);
 const savedState=state as (HustleState & {level?:number;xp_percent?:number;xp?:number}) | null;
 const savedLevel=Number(player.level??savedState?.level??derivedProgress.level);
 const savedXp=Number(player.xp_percent??savedState?.xp_percent??derivedProgress.xp);
 const progress={level:Number.isFinite(savedLevel)&&savedLevel>0?Math.floor(savedLevel):derivedProgress.level,xp:Math.max(0,Math.min(100,Number.isFinite(savedXp)?savedXp:derivedProgress.xp))};
 const avatar=String(player.avatar??"");
 const avatarImage=/^(https?:\/\/|\/)(?!.*\.glb(?:$|\?))/i.test(avatar)?avatar:null;
 const initials=name.split(/\s+/).filter(Boolean).slice(0,2).map(part=>part[0]?.toUpperCase()??"").join("")||"OC";
 const premiumValue=player.diamond_balance??player.diamonds??player.premium_balance;
 const premium=premiumValue!==null&&premiumValue!==undefined&&Number.isFinite(Number(premiumValue))?Number(premiumValue):null;
 return <header className="game-hud-top oasis-hud-top pointer-events-none fixed inset-x-0 top-0 z-[90]">
  <button type="button" className="oasis-identity pointer-events-auto text-left cursor-pointer" aria-label={`Open ${name} character profile, skills and needs`} title="View character skills and needs" onClick={onOpenProfile}>
   <div className="oasis-avatar" style={{background:AVATAR_COLORS[avatar]??String(player.shirt_color??"#263e38")}}>
    {avatarImage?<img src={avatarImage} alt=""/>:<UserRound aria-hidden="true" size={25}/>}<span>{initials}</span>
   </div>
   <div className="min-w-0 flex-1">
    <div className="flex items-center gap-1.5"><h1 data-testid="hud-character-name" className="truncate text-[13px] font-black uppercase tracking-wide text-white">{name}</h1>{title&&<Crown className="shrink-0 text-[#f2cf73]" size={14} aria-label={title}/>}</div>
    <div className="mt-0.5 flex items-center gap-2 text-[9px] font-bold uppercase tracking-wider text-white/55"><span className="text-[#f2cf73]">Level {progress.level}</span>{title&&<span className="truncate">{title}</span>}<span className="ml-auto tabular-nums">{progress.xp} XP</span></div>
    <div className="oasis-xp-track" role="progressbar" aria-label="Character skill XP" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.xp}><span style={{width:progress.xp+"%"}}/></div>
   </div>
  </button>
  <section className="oasis-wallet pointer-events-auto" aria-label="Wallet and game shortcuts">
   <div className="oasis-currency"><Banknote size={16} className="text-[#f2cf73]"/><strong>{formatNaira(balance)}</strong><button type="button" aria-label="Add cash" onClick={onCash}><Plus size={13}/></button></div>
   <div className="oasis-currency" title={premium===null?"Premium currency is not available yet":"Premium diamond balance"}><Gem size={15} className="text-[#75e6ef]"/><strong>{premium===null?"—":premium.toLocaleString("en-NG")}</strong><button type="button" aria-label="Open premium store" onClick={onPremium}><Plus size={13}/></button></div>
   <button type="button" className="oasis-round-button relative" aria-label={unread?`Notifications, ${unread} unread`:"Notifications"} onClick={onNotifications}><Bell size={18}/>{unread>0&&<span className="oasis-unread">{unread>99?"99+":unread}</span>}</button>
   <button type="button" className="oasis-round-button" aria-label="Settings" onClick={onSettings}><Settings size={18}/></button>
  </section>
 </header>;
}

/** Six separate live needs pills. The game's hunger need feeds hydration and energy feeds sleep recovery. */
export function NeedsStrip({state,player,onOpen}:{state:HustleState|null;player:Player;onOpen:()=>void}){
 const energy=percent(state?.energy??player.energy);
 const needs=[
  {id:"health",label:"Health",value:percent(state?.health??player.health),icon:Heart},
  {id:"energy",label:"Energy",value:energy,icon:Zap},
  {id:"hydration",label:"Hydration",hint:"Hydration / hunger need",value:percent(state?.hunger??player.hunger),icon:Droplets},
  {id:"mood",label:"Mood and fun",value:percent(state?.fun??player.happiness??player.mood),icon:Smile},
  {id:"sleep",label:"Sleep",hint:"Sleep / energy recovery",value:energy,icon:BedDouble},
  {id:"social",label:"Social",value:percent(state?.social),icon:Users},
 ];
 return <div className="game-needs-strip oasis-needs fixed z-[90]">{needs.map(({id,label,hint,value,icon:Icon})=><button type="button" key={id} data-testid={`need-${id}`} title={hint??label} aria-label={`${label} ${value} percent`} onClick={onOpen} className={`oasis-need oasis-need-${id}`}><Icon size={15}/><span className="oasis-need-track"><span style={{width:value+"%"}}/></span><b>{value}</b><span className="sr-only">%</span></button>)}</div>;
}

/** Bottom sheet for the current location. */
export function LocationSheet({locationName,locationId,mood,spots,onSpot,players,youName,onOpenPeople,onSelectPlayer,msg,setMsg,onSend,onGoHome,onGoTo}:{locationName:string;locationId:string;mood:string;spots:Location[];onSpot:(l:Location)=>void;players:NearbyPlayer[];youName:string;onOpenPeople:()=>void;onSelectPlayer:(p:NearbyPlayer)=>void;msg:string;setMsg:(v:string)=>void;onSend:()=>void;onGoHome:()=>void;onGoTo:()=>void}){
  const[open,setOpen]=useState(false);
  const[chatOpen,setChatOpen]=useState(false);
  const[chatUnread,setChatUnread]=useState(false);
  const[messages,setMessages]=useState<HustleChat[]>([]);
  const chatEnd=useRef<HTMLDivElement>(null);
  const chatTimer=useRef<number|undefined>(undefined);
  const resetChatTimer=()=>{if(chatTimer.current)window.clearTimeout(chatTimer.current);chatTimer.current=window.setTimeout(()=>setChatOpen(false),5000);};
  useEffect(()=>{let alive=true;void loadRecentLagosChat(locationId).then(rows=>{if(alive)setMessages(rows.slice(-30));}).catch(()=>{});const off=subscribeLagosChat(row=>{if(String(row.location_id??"")!==String(locationId))return;setMessages(prev=>[...prev.filter(x=>x.id!==row.id),row].slice(-30));if(chatOpen){if(chatTimer.current)window.clearTimeout(chatTimer.current);chatTimer.current=window.setTimeout(()=>setChatOpen(false),5000);}else setChatUnread(true);});return()=>{alive=false;off();if(chatTimer.current)window.clearTimeout(chatTimer.current);};},[locationId,chatOpen]);
  useEffect(()=>{chatEnd.current?.scrollIntoView({block:"end"});},[messages]);
  useEffect(()=>{const open=()=>{setOpen(true);setChatOpen(true);setChatUnread(false);if(chatTimer.current)window.clearTimeout(chatTimer.current);chatTimer.current=window.setTimeout(()=>setChatOpen(false),5000);};window.addEventListener("oasis-open-world-chat",open);return()=>window.removeEventListener("oasis-open-world-chat",open);},[]);
  const openChat=()=>{setChatOpen(true);setChatUnread(false);resetChatTimer();};
  const friendRequest=async(p:NearbyPlayer)=>{try{await relRequest(p.username,"friend");toast.success("Friend request sent",{description:"Your request was sent to "+(p.display_name||p.username)+"."});}catch(e){toast.error(e instanceof Error?e.message:"Could not send friend request.");}};
  if(!open)return <button type="button" aria-label={`Current location: ${locationName}. Open nearby panel`} onClick={()=>setOpen(true)} className="game-location-sheet game-location-collapsed fixed z-[90] flex items-center gap-1.5 rounded-full border border-[#d8b85c]/45 bg-[#08130f]/85 px-3 py-1.5 text-[11px] font-black text-white shadow-xl backdrop-blur"><span className="text-[#75e6ef]">📍</span><span className="truncate">{locationName}</span><span className="text-[#f2cf73]">▲</span></button>;
  return <div className="game-location-sheet game-location-open fixed z-[90] overflow-y-auto rounded-[1.7rem] border border-white/15 bg-[#08130f]/90 p-3 shadow-2xl backdrop-blur-2xl">
  <div className="flex items-start gap-2"><button type="button" aria-label="Collapse" onClick={()=>setOpen(false)} className="order-last grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-black">▼</button><div className="min-w-0 flex-1"><p className="text-[8px] font-black uppercase tracking-[.2em] text-emerald-300">You are at</p><h2 className="truncate text-lg font-black">{locationName}</h2><p className="truncate text-[10px] text-white/45">{mood}</p></div><button onClick={onOpenPeople} className="rounded-xl bg-white/10 px-3 py-2 text-[10px] font-bold">👥 {players.length} here</button></div>
  <div className="mt-2 grid grid-cols-2 gap-2"><button onClick={onGoHome} className="rounded-xl bg-emerald-400 px-3 py-2 text-[11px] font-black text-black">🏠 Ride home</button><button onClick={onGoTo} className="rounded-xl bg-white/10 px-3 py-2 text-[11px] font-black">📍 Go to…</button></div>
  {spots.length>0&&<><p className="mt-2 text-[8px] font-black uppercase tracking-[.2em] text-white/40">Spots nearby · tap to see them on the map</p><div className="mt-1 flex touch-pan-x gap-1.5 overflow-x-auto overscroll-x-contain">{spots.map(s=><button key={String(s.id)} onClick={()=>onSpot(s)} className="shrink-0 rounded-full border border-white/10 bg-white/[.06] px-3 py-1.5 text-[9px] font-bold">{s.name}</button>)}</div></>}
  <div className="mt-2 flex gap-2 overflow-x-auto"><div className="flex shrink-0 flex-col items-center gap-0.5"><span className="grid h-9 w-9 place-items-center rounded-full border-2 border-emerald-300 bg-emerald-400/15 text-[10px] font-black">YOU</span><span className="max-w-[44px] truncate text-[8px] text-white/50">{youName}</span></div>{players.slice(0,14).map(p=><button key={p.user_id} onClick={()=>onSelectPlayer(p)} onContextMenu={e=>{e.preventDefault();void friendRequest(p);}} onTouchStart={()=>{if(chatTimer.current)window.clearTimeout(chatTimer.current);chatTimer.current=window.setTimeout(()=>void friendRequest(p),650);}} onTouchEnd={()=>{if(chatTimer.current)window.clearTimeout(chatTimer.current);}} className="flex shrink-0 flex-col items-center gap-0.5"><span className={"grid h-9 w-9 place-items-center rounded-full border-2 bg-white/10 text-[10px] font-black "+(p.online?"border-emerald-300/70":"border-white/15")}>{(p.display_name||p.username||"?").slice(0,2).toUpperCase()}</span><span className="max-w-[44px] truncate text-[8px] text-white/50">{p.display_name||p.username}</span></button>)}</div>
  <div className="mt-3 rounded-xl border border-white/10 bg-black/25 p-2">
   <div className="flex items-center justify-between gap-2"><div><b className="text-[9px] uppercase tracking-wider text-emerald-200">Nearby world chat</b><span className="ml-2 text-[8px] text-white/40">{players.length} here</span></div><button type="button" onClick={()=>chatOpen?setChatOpen(false):openChat()} className="relative rounded-full bg-white/10 px-3 py-1.5 text-[9px] font-bold text-white">{chatOpen?"Close chat":"Open chat"}{chatUnread&&!chatOpen&&<i className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-400"/>}</button></div>
   {chatOpen&&<div onPointerDown={resetChatTimer} onKeyDown={resetChatTimer} className="mt-2"><div className="max-h-28 space-y-1 overflow-y-auto text-[10px]">{messages.length?messages.slice(-12).map(m=><p key={m.id} className="break-words"><b className="text-amber-200">{m.display_name||"Player"}:</b> <span className="text-white/85">{m.message}</span></p>):<p className="text-white/40">No messages here yet. Say hello to players nearby.</p>}<div ref={chatEnd}/></div><p className="mt-1 text-[8px] text-white/35">Commands: /help · /respawn · /where · /players · /friends · /commands</p><div className="mt-2 flex gap-2"><input value={msg} onFocus={resetChatTimer} onChange={e=>{setMsg(e.target.value);resetChatTimer();}} onKeyDown={e=>{if(e.key==="Enter"&&msg.trim()){onSend();resetChatTimer();}}} placeholder="Message nearby players or type /command..." className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[10px] outline-none"/><button onClick={()=>{if(msg.trim()){onSend();resetChatTimer();}}} className="rounded-xl bg-emerald-400 px-3 text-[10px] font-black text-black">Send</button></div></div>}
  </div>
 </div>;
}

/** Reference quick actions: the existing phone and inventory handlers beside the joystick. */
export function BottomNav({onPhone,onBag}:{onPhone:()=>void;onBag:()=>void}){
 return <nav className="game-bottom-nav oasis-quick-actions pointer-events-auto fixed z-[95]" aria-label="Quick actions">
  <button type="button" onClick={onPhone} className="oasis-quick-button"><Smartphone size={20}/><span>Phone</span></button>
  <button type="button" onClick={onBag} className="oasis-quick-button"><Package size={20}/><span>Bag</span></button>
 </nav>;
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
export function PhoneSheet({player,locations,nearby,balance,initialApp,unread,onUpdatesSeen,onClose,onTransfer,onShowOnMap,onPlayerUpdate}:{player:Player;locations:Location[];nearby:NearbyPlayer[];balance:number;initialApp?:PhoneDestination;unread?:number;onUpdatesSeen?:()=>void;onClose:()=>void;onTransfer:(id:string,amount:number)=>Promise<void>;onShowOnMap:(locationId:string)=>void;onPlayerUpdate:(player:Player)=>void}){
  return <Phone player={player} locations={locations} nearby={nearby} balance={balance} {...(initialApp?{initialApp}:{})} {...(unread===undefined?{}:{unread})} {...(onUpdatesSeen?{onUpdatesSeen}:{})} onClose={onClose} onTransfer={onTransfer} onShowOnMap={onShowOnMap} onPlayerUpdate={onPlayerUpdate}/>;
}
