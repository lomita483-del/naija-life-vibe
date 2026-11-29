import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { UserRound, Shirt, Home as HomeIcon } from "lucide-react";
import { GameShell } from "@/components/GameShell";
import { getLocations, getMyPlayer, formatNaira, type Location, type Player } from "@/lib/game";

export const Route=createFileRoute("/profile")({component:Profile,head:()=>({meta:[
 {title:"Player Profile — Michael City RP"},
 {name:"description",content:"View your character, current location and life stats in Michael City."},
 {property:"og:title",content:"Player Profile — Michael City RP"},
 {property:"og:description",content:"View your character, current location and life stats in Michael City."},
 {property:"og:type",content:"website"},
 {name:"twitter:card",content:"summary"},
]})});

function Profile(){
 const [player,setPlayer]=useState<Player|null>(null);const [location,setLocation]=useState<Location|null>(null);
 useEffect(()=>{void Promise.all([getMyPlayer(),getLocations()]).then(([p,l])=>{setPlayer(p);setLocation(l.find(x=>x.id===p?.location_id)??null);});},[]);
 return <GameShell><p className="text-[11px] font-semibold uppercase tracking-[.25em] text-amber-300">Profile</p><h1 className="mt-2 text-3xl font-black">Your identity</h1>
 {player?<div className="mt-8 grid gap-5 lg:grid-cols-[.8fr_1.2fr]"><div className="rounded-3xl border border-white/10 bg-white/[.035] p-7"><div className="grid h-24 w-24 place-items-center rounded-3xl border border-amber-300/25 bg-amber-300/10 text-2xl font-black text-amber-200">{player.display_name.slice(0,2).toUpperCase()}</div><h2 className="mt-5 text-2xl font-black">{player.display_name}</h2><p className="mt-1 text-sm text-white/40">@{player.username}</p><p className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/50"><UserRound size={13}/>{player.gender}</p><div className="mt-5 grid gap-2"><Link to="/customize" className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-300 px-4 py-3 text-xs font-black text-black"><Shirt size={15}/>Customize character</Link><Link to="/home" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-4 py-3 text-xs font-bold text-white/65"><HomeIcon size={15}/>Manage home</Link></div></div>
 <div className="grid gap-3 sm:grid-cols-2">{[["Display name",player.display_name],["Username","@"+player.username],["Date of birth",player.date_of_birth],["Current location",location?.name??"Unknown"],["Balance",formatNaira(player.balance)],["Health",player.health+"%"],["Energy",player.energy+"%"],["Hunger",player.hunger+"%"],["Account created",new Date(player.created_at).toLocaleDateString("en-NG",{dateStyle:"medium"})]].map(([label,value])=><div key={label} className="rounded-2xl border border-white/10 bg-white/[.03] p-5"><p className="text-[10px] uppercase tracking-widest text-white/35">{label}</p><p className="mt-2 text-sm font-bold text-white/90">{value}</p></div>)}</div></div>:<div className="mt-8 text-sm text-white/40">Loading profile...</div>}</GameShell>
}
