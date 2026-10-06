import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Home, Map, Phone, Sparkles, Wallet } from "lucide-react";
import { GameShell } from "@/components/GameShell";
import { WorldMap } from "@/components/WorldMap";
import { getCurrentUser, getMyLifeIdentity, getMyLifeStatus, getMyPlayer, formatNaira, type LifeIdentity, type Player } from "@/lib/game";

export const Route=createFileRoute("/game")({component:Game});

function Game(){
 const navigate=useNavigate(); const [player,setPlayer]=useState<Player|null>(null); const [identity,setIdentity]=useState<LifeIdentity|null>(null); const [status,setStatus]=useState<any>(null); const [loading,setLoading]=useState(true);
 useEffect(()=>{void (async()=>{try{const u=await getCurrentUser();if(!u){await navigate({to:"/login"});return;}const [p,i,s]=await Promise.all([getMyPlayer(),getMyLifeIdentity(),getMyLifeStatus()]);if(!p){await navigate({to:"/create-character"});return;}setPlayer(p);setIdentity(i);setStatus(s);}finally{setLoading(false);}})()},[navigate]);
 if(loading||!player)return <div className="min-h-screen bg-[#070807] text-white grid place-items-center">Entering OASIS CITY...</div>;
 return <GameShell>
   <section className="mb-5 flex flex-wrap items-end justify-between gap-3">
    <div><div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[.25em] text-amber-300"><Sparkles size={13}/> OASIS CITY LIFE</div><h1 className="mt-1 text-2xl font-black sm:text-3xl">{player.display_name}'s Life</h1><p className="mt-1 text-xs text-white/40">Walk the streets, enter buildings, meet Nigerians, build your home and live your story.</p></div>
    <div className="flex gap-2"><span className="rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-xs font-black text-amber-300"><Wallet size={13} className="mr-1 inline"/>{formatNaira(player.balance)}</span><button onClick={()=>navigate({to:"/home"})} className="rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-xs font-bold"><Home size={13} className="mr-1 inline"/> House</button><button onClick={()=>navigate({to:"/city"})} className="rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-xs font-bold"><Map size={13} className="mr-1 inline"/> City</button></div>
   </section>
   {status?.jailed&&<div className="mb-4 rounded-2xl border border-red-400/20 bg-red-950/40 p-3 text-xs text-red-200">🚔 You are in jail until {status.jail_until?new Date(status.jail_until).toLocaleString("en-NG"):"release"}.</div>}
   <WorldMap player={player} onPlayerChange={setPlayer}/>
   <section className="mt-4 grid gap-3 sm:grid-cols-3">
    <div className="rounded-2xl border border-white/10 bg-white/[.025] p-4"><p className="text-[9px] font-black uppercase tracking-widest text-amber-300">Identity</p><p className="mt-1 text-sm font-bold">{identity?.background??"Nigerian Life"}</p><p className="text-[11px] text-white/35">{identity?.state_of_origin} · {identity?.neighborhood}</p></div>
    <div className="rounded-2xl border border-white/10 bg-white/[.025] p-4"><p className="text-[9px] font-black uppercase tracking-widest text-amber-300">Phone</p><p className="mt-1 text-sm font-bold">{identity?.phone.model??"Samsung"}</p><p className="text-[11px] text-white/35">Open your phone for apps, messages and city life.</p></div>
    <div className="rounded-2xl border border-white/10 bg-white/[.025] p-4"><p className="text-[9px] font-black uppercase tracking-widest text-amber-300">Life</p><p className="mt-1 text-sm font-bold">Health {player.health}% · Energy {player.energy}%</p><p className="text-[11px] text-white/35">Your choices affect your everyday life.</p></div>
   </section>
 </GameShell>
}
