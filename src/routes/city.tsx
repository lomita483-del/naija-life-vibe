import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, MapPinned, MessageCircle } from "lucide-react";
import { GameShell } from "@/components/GameShell";
import { useEffect, useState } from "react";
import { getLocations, getMyPlayer, travelTo, getCityNpcs, talkToNpc, type Location, type CityNpc } from "@/lib/game";

export const Route=createFileRoute("/city")({component:City,head:()=>({meta:[
 {title:"Explore the City — Michael City RP"},
 {name:"description",content:"Explore Michael City locations, meet local NPCs and travel around the city."},
 {property:"og:title",content:"Explore the City — Michael City RP"},
 {property:"og:description",content:"Explore Michael City locations, meet local NPCs and travel around the city."},
 {property:"og:type",content:"website"},
 {name:"twitter:card",content:"summary"},
]})});

function City(){
 const [locations,setLocations]=useState<Location[]>([]); const [currentId,setCurrentId]=useState<string|null>(null);
 const [selected,setSelected]=useState<Location|null>(null); const [npcs,setNpcs]=useState<CityNpc[]>([]);
 const [dialogue,setDialogue]=useState(""); const [loading,setLoading]=useState(true); const [traveling,setTraveling]=useState(false); const [error,setError]=useState("");

 async function load(){setError("");try{const [places,player]=await Promise.all([getLocations(),getMyPlayer()]);setLocations(places);setCurrentId(player?.location_id??null);setSelected((c:any)=>c??places.find(p=>p.id===player?.location_id)??places[0]??null);}catch(e){setError(e instanceof Error?e.message:"Unable to load city.");}finally{setLoading(false);}}
 useEffect(()=>{void load();},[]);
 useEffect(()=>{if(selected)void getCityNpcs(selected.id).then(setNpcs).catch(()=>setNpcs([]));},[selected]);

 async function travel(){if(!selected||selected.id===currentId||traveling)return;setTraveling(true);setError("");try{const r=await travelTo(selected.id);const p=Array.isArray(r)?r[0]:r;if(p?.location_id)setCurrentId(p.location_id);else await load();}catch(e){setError(e instanceof Error?e.message:"Travel failed.");}finally{setTraveling(false);}}

 return <GameShell>
  <section className="mb-7"><div className="flex items-center gap-3"><div className="grid h-12 w-12 place-items-center rounded-2xl border border-amber-300/20 bg-amber-300/10 text-amber-300"><MapPinned size={21}/></div><div><p className="text-[10px] font-bold uppercase tracking-[.25em] text-amber-300">MICHAEL CITY</p><h1 className="text-3xl font-black">The city is yours to explore.</h1></div></div><p className="mt-3 max-w-2xl text-sm leading-6 text-white/45">Every location can have people, conversations and activities. Select a place, travel there, then interact through quick text dialogue.</p></section>
  {error&&<div className="mb-5 rounded-2xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-200">{error}</div>}
  {loading?<div className="rounded-3xl border border-white/10 bg-white/[.03] p-10 text-center text-sm text-white/40">Loading MICHAEL CITY...</div>:<>
   <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{locations.map(place=>{const here=place.id===currentId;const picked=place.id===selected?.id;return <button type="button" key={place.id} onClick={()=>{setSelected(place);setDialogue("");}} className={"group rounded-3xl border p-5 text-left transition "+(picked?"border-amber-300/45 bg-amber-300/[.06]":here?"border-emerald-300/25 bg-emerald-300/[.04]":"border-white/10 bg-white/[.025] hover:border-amber-300/25")}><div className="flex items-start justify-between"><div><p className="text-[10px] uppercase tracking-widest text-amber-300/65">{here?"Current location":"Location"}</p><h2 className="mt-1 text-lg font-black">{place.name}</h2></div><ArrowRight size={16} className="text-white/25"/></div><p className="mt-3 min-h-10 text-xs leading-5 text-white/40">{place.description}</p></button>})}</div>
   {selected&&<section className="mt-5 rounded-3xl border border-amber-300/15 bg-[#0d100e] p-5 sm:p-6"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[.22em] text-amber-300">Selected location</p><h2 className="mt-1 text-2xl font-black">{selected.name}</h2><p className="mt-2 text-sm leading-6 text-white/45">{selected.description}</p></div><button onClick={()=>void travel()} disabled={traveling||selected.id===currentId} className="rounded-2xl bg-amber-300 px-5 py-3 font-black text-black disabled:opacity-40">{selected.id===currentId?"You are here":traveling?"Travelling...":"Travel here"}</button></div>
    {npcs.length>0&&<div className="mt-6"><p className="text-[10px] font-bold uppercase tracking-[.22em] text-amber-300">NPCs here</p><div className="mt-3 grid gap-2 sm:grid-cols-2">{npcs.map(n=><div key={n.id} className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[.025] p-3"><div><p className="text-sm font-bold">{n.name}</p><p className="text-[11px] text-white/35">{n.role}</p></div><button disabled={selected.id!==currentId} onClick={async()=>{try{const r=await talkToNpc(n.id);setDialogue(r.reply)}catch(e){setDialogue(e instanceof Error?e.message:"Dialogue unavailable.")}}} className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-[11px] font-bold disabled:opacity-30"><MessageCircle size={13}/> Talk</button></div>)}</div>{dialogue&&<div className="mt-3 rounded-2xl border border-amber-300/10 bg-amber-300/[.04] p-4 text-sm text-white/70">{dialogue}</div>}</div>}
   </section>}
  </>}
 </GameShell>
}
