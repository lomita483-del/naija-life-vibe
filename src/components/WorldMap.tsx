import { useEffect, useMemo, useState } from "react";
import { Car, Home, MapPin, MessageCircle, ShoppingBag, Shield, TreePine, Utensils, X, DoorOpen } from "lucide-react";
import { getCityNpcs, getLocations, getMyHome, getMyPlayer, moveHomeItem, talkToNpc, type CityNpc, type Location, type Player, type HomeState } from "@/lib/game";

type Mode="street"|"house";
type P={x:number;y:number};

const buildings=[
 {id:"home",x:10,y:12,w:20,h:19,label:"Your Compound",kind:"house",color:"from-[#b4774e] to-[#6d402d]",icon:Home},
 {id:"shop",x:39,y:12,w:17,h:15,label:"Mama Ngozi Shop",kind:"shop",color:"from-[#c79b56] to-[#755326]",icon:ShoppingBag},
 {id:"restaurant",x:67,y:12,w:20,h:15,label:"Buka & Grill",kind:"food",color:"from-[#9a593e] to-[#542d25]",icon:Utensils},
 {id:"police",x:78,y:65,w:15,h:15,label:"Police Station",kind:"police",color:"from-[#53697c] to-[#263644]",icon:Shield},
 {id:"club",x:53,y:68,w:18,h:15,label:"Clubhouse",kind:"club",color:"from-[#714c88] to-[#281b38]",icon:MessageCircle},
 {id:"estate",x:9,y:67,w:22,h:15,label:"New Estate",kind:"house",color:"from-[#8c775f] to-[#4c4036]",icon:Home},
] as const;

const blocked=buildings.map(b=>({x1:b.x-3,x2:b.x+b.w+3,y1:b.y-4,y2:b.y+b.h+4}));

function collides(p:P){return blocked.some(b=>p.x>b.x1&&p.x<b.x2&&p.y>b.y1&&p.y<b.y2)}

function Person({x,y,name,player=false,color="bg-emerald-600"}:{x:number;y:number;name:string;player?:boolean;color?:string}){
 return <div className="absolute z-30 -translate-x-1/2 -translate-y-1/2" style={{left:`${x}%`,top:`${y}%`}}>
   <div className="relative h-12 w-9">
    <div className={`absolute left-2 top-0 h-5 w-5 rounded-full border-2 border-black/30 ${player?"bg-[#7b4a2f]":"bg-[#6a3d2a]"}`}/>
    <div className={`absolute left-1 top-5 h-7 w-7 rounded-xl border border-white/20 ${color}`}/>
    <div className="absolute left-1 top-11 h-3 w-2 rounded bg-[#202020]"/><div className="absolute left-6 top-11 h-3 w-2 rounded bg-[#202020]"/>
   </div>
   <div className={`absolute left-1/2 top-[49px] -translate-x-1/2 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[8px] font-black ${player?"bg-amber-300 text-black":"bg-black/75 text-white/75"}`}>{name}</div>
 </div>
}

function Building({b,onEnter}:{b:typeof buildings[number];onEnter:(id:string)=>void}){
 const Icon=b.icon;
 return <button onClick={()=>onEnter(b.id)} className="absolute z-10 -translate-x-1/2 -translate-y-1/2 text-left transition hover:scale-[1.02]" style={{left:`${b.x+b.w/2}%`,top:`${b.y+b.h/2}%`,width:`${b.w}%`,height:`${b.h}%`}}>
   <div className={`relative h-full rounded-lg border border-black/30 bg-gradient-to-b ${b.color} shadow-[0_10px_25px_rgba(0,0,0,.35)]`}>
     <div className="absolute -top-3 left-[-3%] right-[-3%] h-5 rounded-t-lg bg-[#493126] border border-black/40"/>
     <div className="absolute inset-2 grid grid-cols-3 gap-1.5"><span className="rounded-sm border border-white/15 bg-sky-900/70"/><span className="rounded-sm border border-white/15 bg-sky-900/50"/><span className="rounded-sm border border-white/15 bg-sky-900/70"/></div>
     <div className="absolute bottom-0 left-1/2 h-[28%] w-[18%] -translate-x-1/2 rounded-t-md bg-[#2d1b14]"/>
     <div className="absolute -bottom-7 left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border border-black/20 bg-black/70 px-2 py-1 text-[8px] font-black text-white/80"><Icon size={9}/>{b.label}</div>
   </div>
 </button>
}

export function WorldMap({player,onPlayerChange}:{player:Player;onPlayerChange:(p:Player)=>void}){
 const [mode,setMode]=useState<Mode>("street"); const [pos,setPos]=useState<P>({x:34,y:51}); const [npcs,setNpcs]=useState<(CityNpc&P)[]>([]); const [dialogue,setDialogue]=useState(""); const [near,setNear]=useState<CityNpc&P|null>(null); const [selected,setSelected]=useState<string|null>(null);
 const [locations,setLocations]=useState<Location[]>([]); const [home,setHome]=useState<HomeState|null>(null);
 useEffect(()=>{void getLocations().then(setLocations).catch(()=>{});void getCityNpcs(player.location_id).then(ns=>setNpcs(ns.slice(0,8).map((n,i)=>({...n,x:28+(i%4)*13,y:43+Math.floor(i/4)*13})))).catch(()=>setNpcs([])); void getMyHome().then(setHome).catch(()=>{});},[player.location_id]);

 function move(dx:number,dy:number){const next={x:Math.max(4,Math.min(96,pos.x+dx)),y:Math.max(5,Math.min(94,pos.y+dy))};if(mode==="street"&&collides(next))return;setPos(next);if(mode==="street")setNear(npcs.find(n=>Math.hypot(n.x-next.x,n.y-next.y)<8)??null)}
 useEffect(()=>{const k=(e:KeyboardEvent)=>{const s=2.2;if(e.key==="ArrowLeft"||e.key.toLowerCase()==="a")move(-s,0);if(e.key==="ArrowRight"||e.key.toLowerCase()==="d")move(s,0);if(e.key==="ArrowUp"||e.key.toLowerCase()==="w")move(0,-s);if(e.key==="ArrowDown"||e.key.toLowerCase()==="s")move(0,s)};window.addEventListener("keydown",k);return()=>window.removeEventListener("keydown",k)},[mode,pos,npcs]);

 async function talk(n:CityNpc&P){try{const r=await talkToNpc(n.id);setDialogue(r.reply)}catch(e){setDialogue(e instanceof Error?e.message:"They are busy right now.")}}
 function enter(id:string){setSelected(id);if(id==="home"){setMode("house");setPos({x:50,y:75});setDialogue("You unlocked the front door. Walk around your home and arrange your furniture from the House page.");}else{const b=buildings.find(v=>v.id===id);setDialogue(`${b?.label}: You arrived. Tap the action when you are ready.`)}}

 if(mode==="house")return <div className="relative min-h-[560px] overflow-hidden rounded-[2rem] border border-amber-300/15 bg-[#15110e]">
   <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(255,255,255,.035)_1px,transparent_1px),linear-gradient(rgba(255,255,255,.035)_1px,transparent_1px)] bg-[size:42px_42px]"/>
   <div className="absolute left-[7%] top-[9%] h-[38%] w-[86%] pointer-events-none rounded-[2rem] border-8 border-[#5b3b29] bg-[#b99470] shadow-2xl">
    <div className="absolute left-1/2 top-0 h-full w-px bg-[#6e4934]/40"/><div className="absolute left-0 top-1/2 h-px w-full bg-[#6e4934]/40"/>
    <div className="absolute left-[7%] top-[12%] h-[32%] w-[35%] rounded-xl border-4 border-[#76513c] bg-[#8b5e42]"><div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-4xl">🛏️</div><span className="absolute bottom-2 left-2 text-[9px] font-black text-white/70">BEDROOM</span></div>
    <div className="absolute right-[7%] top-[12%] h-[32%] w-[35%] rounded-xl border-4 border-[#76513c] bg-[#a56f4a]"><div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-4xl">🛋️</div><span className="absolute bottom-2 left-2 text-[9px] font-black text-white/70">SITTING ROOM</span></div>
    <div className="absolute bottom-[10%] left-[7%] h-[30%] w-[35%] rounded-xl border-4 border-[#76513c] bg-[#806548]"><div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-4xl">🍳</div><span className="absolute bottom-2 left-2 text-[9px] font-black text-white/70">KITCHEN</span></div>
    <div className="absolute bottom-[10%] right-[7%] h-[30%] w-[35%] rounded-xl border-4 border-[#76513c] bg-[#8b8d83]"><div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-4xl">🚿</div><span className="absolute bottom-2 left-2 text-[9px] font-black text-white/70">BATHROOM</span></div>
    <div className="absolute left-1/2 bottom-0 h-8 w-8 -translate-x-1/2 rounded-t bg-[#3b2419]"/>
   </div>
   <div className="absolute inset-[8%] overflow-hidden rounded-[1.5rem] border-8 border-[#5b3b29] bg-[#b99470]"><div className="absolute inset-0 opacity-30" style={{backgroundImage:"linear-gradient(90deg,rgba(80,45,25,.35) 1px,transparent 1px),linear-gradient(rgba(80,45,25,.35) 1px,transparent 1px)",backgroundSize:"42px 42px"}}/>{home?.items.map(item=><button key={item.id} onClick={()=>void moveHomeItem(item.id,Math.max(5,Math.min(95,item.x+2)),Math.max(5,Math.min(95,item.y+2)),item.rotation)} className="absolute z-20 rounded-lg bg-black/20 p-2 text-xl shadow" style={{left:`${item.x}%`,top:`${item.y}%`,transform:`rotate(${item.rotation}deg)`}} title={item.name}>{item.name.includes("bed")?"🛏️":item.name.includes("TV")?"📺":item.name.includes("fridge")?"🧊":item.name.includes("sofa")?"🛋️":item.name.includes("table")?"🪑":"📦"}</button>)}</div><Person x={pos.x} y={pos.y} name={"@"+player.username} player/>
   <button onClick={()=>setMode("street")} className="absolute left-4 top-4 z-50 rounded-xl border border-white/10 bg-black/70 px-4 py-2 text-xs font-black"><X size={14} className="mr-1 inline"/> Exit house</button>
   <button onClick={()=>window.location.assign("/home")} className="absolute right-4 top-4 z-50 rounded-xl bg-amber-300 px-4 py-2 text-xs font-black text-black"><DoorOpen size={14} className="mr-1 inline"/> Furnish</button>
   <div className="absolute bottom-20 left-4 right-4 rounded-2xl border border-white/10 bg-black/75 p-4 text-xs text-white/70">Walk through your actual rooms: bedroom, sitting room, kitchen and bathroom. Furniture bought in the Home shop is arranged from the Furnish screen.</div>
 </div>;

 return <div className="relative min-h-[560px] overflow-hidden rounded-[2rem] border border-emerald-300/15 bg-[#355338] shadow-2xl touch-none">
   <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_15%,rgba(255,230,150,.18),transparent_20%),linear-gradient(#50754d,#29452d)]"/>
   <div className="absolute left-[-10%] top-[42%] h-[17%] w-[120%] rotate-[-5deg] bg-[#303334] shadow-inner"><div className="absolute left-0 right-0 top-1/2 border-t-2 border-dashed border-yellow-200/45"/></div>
   <div className="absolute left-[43%] top-[-10%] h-[120%] w-[14%] rotate-[9deg] bg-[#36383a]"><div className="absolute left-1/2 top-0 h-full border-l-2 border-dashed border-yellow-200/35"/></div>
   <div className="absolute left-[3%] top-[39%] text-3xl">🌳</div><div className="absolute right-[2%] top-[45%] text-3xl">🌴</div><div className="absolute left-[31%] bottom-[3%] text-3xl">🌳</div>
   {buildings.map(b=><Building key={b.id} b={b} onEnter={enter}/>)}
   {npcs.map(n=><button key={n.id} onClick={()=>void talk(n)} className="absolute z-30 h-12 w-10 -translate-x-1/2 -translate-y-1/2" style={{left:`${n.x}%`,top:`${n.y}%`}}><Person x={0} y={0} name={n.name} color="bg-blue-600"/></button>)}
   <Person x={pos.x} y={pos.y} name={"@"+player.username} player/>
   <div className="absolute left-4 top-4 z-40 rounded-2xl border border-white/10 bg-black/70 px-4 py-3 backdrop-blur-xl"><p className="text-[9px] font-black uppercase tracking-[.2em] text-emerald-300">OASIS CITY • {locations.find(l=>l.id===player.location_id)?.name??"NEIGHBOURHOOD"}</p><p className="mt-1 text-xs text-white/55">Walk around. Buildings are physical spaces.</p></div>
   {near&&<button onClick={()=>void talk(near)} className="absolute bottom-20 right-4 z-50 rounded-xl bg-amber-300 px-4 py-3 text-xs font-black text-black">💬 Talk to {near.name}</button>}
   {dialogue&&<div className="absolute bottom-4 left-4 right-4 z-40 rounded-2xl border border-white/10 bg-black/80 p-4 text-sm text-white/75 backdrop-blur-xl">{dialogue}</div>}
   <div className="absolute bottom-4 right-4 z-50 grid grid-cols-3 gap-1 opacity-90">
     <span/><button onClick={()=>move(0,-3)} className="rounded-xl bg-black/65 px-4 py-3">↑</button><span/>
     <button onClick={()=>move(-3,0)} className="rounded-xl bg-black/65 px-4 py-3">←</button><button onClick={()=>move(0,3)} className="rounded-xl bg-black/65 px-4 py-3">↓</button><button onClick={()=>move(3,0)} className="rounded-xl bg-black/65 px-4 py-3">→</button>
   </div>
 </div>
}
