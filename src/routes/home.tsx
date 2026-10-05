import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { Home as HomeIcon, ShoppingCart, Move, Sofa, BedDouble, Bath, Utensils, Gamepad2, Sparkles, PawPrint, Tv, Frame, Wallet } from "lucide-react";
import { GameShell } from "@/components/GameShell";
import { buyHomeItem, formatNaira, getHomeCatalog, getHomes, getMyHome, moveHomeItem, payWeeklyRent, rentHouse, type HomeCatalogItem, type HomeItem, type HomeState } from "@/lib/game";

export const Route=createFileRoute("/home")({component:Home});

const categories=[
 ["all","All","Everything"],["bedroom","Bedroom","Beds & bedroom"],["sitting_room","Sitting room","Sofas & seating"],
 ["toilet_bathroom","Toilet & bathroom","Bath essentials"],["kitchen","Kitchen","Cooking appliances"],["dining","Dining","Dining sets"],
 ["gaming","Gaming","Consoles & setups"],["fun","Fun","Entertainment"],["pets","Pets","Pet corner"],
 ["electronics","Electronics","TV, fan & power"],["wall","Wall","Wall items"],["decor","Decor","Finishing touches"]
] as const;
const emoji:Record<string,string>={bedroom:"🛏️",sitting_room:"🛋️",toilet_bathroom:"🪣",kitchen:"🍳",dining:"🍽️",gaming:"🎮",fun:"🔊",pets:"🐾",electronics:"📺",wall:"🖼️",decor:"🪴"};
const iconFor=(category:string)=>({bedroom:BedDouble,sitting_room:Sofa,toilet_bathroom:Bath,kitchen:Utensils,dining:Utensils,gaming:Gamepad2,fun:Sparkles,pets:PawPrint,electronics:Tv,wall:Frame,decor:Sparkles}[category]??HomeIcon);

function Home(){
 const [state,setState]=useState<HomeState>({home:null,items:[]}); const [houses,setHouses]=useState<any[]>([]);
 const [catalog,setCatalog]=useState<HomeCatalogItem[]>([]); const [category,setCategory]=useState("all");
 const [busy,setBusy]=useState(""); const [message,setMessage]=useState(""); const board=useRef<HTMLDivElement>(null);
 const [dragging,setDragging]=useState<string|null>(null);

 async function load(){const [h,hs,c]=await Promise.all([getMyHome(),getHomes(),getHomeCatalog(category)]);setState(h);setHouses(hs);setCatalog(c);}
 useEffect(()=>{void load().catch(e=>setMessage(e instanceof Error?e.message:"Unable to load home."));},[]);
 useEffect(()=>{void getHomeCatalog(category).then(setCatalog).catch(()=>{});},[category]);

 const visible=useMemo(()=>catalog,[catalog]);
 async function rent(id:string){setBusy(id);setMessage("");try{const r=await rentHouse(id);setMessage(r.message);await load();}catch(e){setMessage(e instanceof Error?e.message:"Rent failed.");}finally{setBusy("");}}
 async function payRent(){setBusy("rent");try{const r=await payWeeklyRent();setMessage(r.message);await load();}catch(e){setMessage(e instanceof Error?e.message:"Rent payment failed.");}finally{setBusy("");}}\n async function buy(item:HomeCatalogItem){if(!state.home){setMessage("Rent a home first.");return;}setBusy(item.id);try{await buyHomeItem(state.home.id,item.id);setMessage(item.name+" added to your home. Drag it into place.");await load();}catch(e){setMessage(e instanceof Error?e.message:"Purchase failed.");}finally{setBusy("");}}
 function moveLocal(id:string,x:number,y:number){setState(s=>({...s,items:s.items.map(i=>i.id===id?{...i,x,y}:i)}));}
 async function finishDrag(id:string){const item=state.items.find(i=>i.id===id);if(!item)return;try{await moveHomeItem(id,item.x,item.y,item.rotation);}catch(e){setMessage(e instanceof Error?e.message:"Could not save furniture position.");}}
 function pointerMove(e:PointerEvent){if(!dragging||!board.current)return;const r=board.current.getBoundingClientRect();moveLocal(dragging,Math.max(4,Math.min(96,((e.clientX-r.left)/r.width)*100)),Math.max(5,Math.min(95,((e.clientY-r.top)/r.height)*100)));}
 function pointerUp(){if(dragging){void finishDrag(dragging);setDragging(null);}}

 return <GameShell>
  <section className="rounded-[2rem] border border-amber-300/15 bg-[#0d100e] p-6 sm:p-8">
   <div className="flex items-start justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[.25em] text-amber-300">Homes & lifestyle</p><h1 className="mt-2 text-3xl font-black">Your house. Your arrangement.</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-white/45">Rent homes around Lagos, buy appliances and decor with in-game naira, then place everything wherever you want. The home is yours to arrange.</p></div><HomeIcon className="text-amber-300" size={28}/></div>
   {message&&<div className="mt-5 rounded-2xl border border-amber-300/15 bg-amber-300/[.05] p-4 text-sm text-amber-100">{message}</div>}
  </section>

  {state.home&&<section className="mt-6 rounded-[2rem] border border-white/10 bg-white/[.025] p-5 sm:p-6">
   <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-[10px] uppercase tracking-widest text-amber-300">Current home</p><h2 className="mt-1 text-2xl font-black">{state.home.name}</h2><p className="mt-1 text-xs text-white/40">{state.home.neighborhood} · {state.home.zone} · {state.home.property_type}</p></div><div className="text-right"><p className="text-xs text-white/35">Weekly rent</p><p className="font-black text-amber-300">{state.home.weekly_rent===0?"FREE":formatNaira(state.home.weekly_rent)}</p><p className="mt-1 text-[10px] text-white/25">Paid until {state.home.rent_paid_until?new Date(state.home.rent_paid_until).toLocaleDateString("en-NG"):"not paid"}</p></div></div><button onClick={()=>void payRent()} disabled={busy==="rent"||state.home.weekly_rent===0} className="mt-4 rounded-xl border border-amber-300/20 bg-amber-300/[.05] px-4 py-2 text-xs font-bold text-amber-200 disabled:opacity-30">{busy==="rent"?"Paying...":"Pay weekly rent"}</button>
   <div ref={board} onPointerMove={pointerMove} onPointerUp={pointerUp} className="relative mt-5 min-h-[390px] overflow-hidden rounded-3xl border border-amber-300/10 bg-[radial-gradient(circle_at_20%_20%,rgba(245,200,80,.09),transparent_30%),linear-gradient(135deg,#171a17,#0b0d0b)] touch-none">
    <div className="absolute inset-0 opacity-20" style={{backgroundImage:"linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px)",backgroundSize:"40px 40px"}}/>
    {state.items.map(item=><button key={item.id} type="button" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);setDragging(item.id)}} className={"absolute -translate-x-1/2 -translate-y-1/2 rounded-2xl border px-3 py-2 text-center shadow-xl transition "+(dragging===item.id?"border-amber-300 bg-amber-300/15 scale-105":"border-white/15 bg-black/65")} style={{left:item.x+"%",top:item.y+"%",transform:"translate(-50%,-50%) rotate("+item.rotation+"deg)"}}><span className="block text-2xl">{emoji[item.category]??"🏠"}</span><span className="mt-1 block max-w-28 truncate text-[10px] font-bold text-white/75">{item.name}</span></button>)}
    {state.items.length===0&&<div className="absolute inset-0 grid place-items-center text-center text-white/35"><div><Move className="mx-auto mb-3" size={28}/><p className="font-bold">Empty room</p><p className="mt-1 text-xs">Buy something below, then drag it anywhere.</p></div></div>}
   </div>
   <p className="mt-3 inline-flex items-center gap-2 text-[11px] text-white/35"><Move size={13}/> Press and drag furniture to arrange your room.</p>
  </section>}

  <section className="mt-6"><div className="mb-4 flex items-end justify-between"><div><p className="text-[10px] uppercase tracking-widest text-amber-300">Lagos property map</p><h2 className="text-2xl font-black">Choose where you live</h2></div><span className="text-xs text-white/30">{houses.length} homes</span></div>
   <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{houses.map(h=><article key={h.id} className="rounded-3xl border border-white/10 bg-white/[.025] p-5"><div className="flex items-start justify-between gap-2"><div><p className="text-[10px] uppercase tracking-widest text-amber-300/65">{h.zone}</p><h3 className="mt-1 font-black">{h.name}</h3></div><HomeIcon size={17} className="text-white/25"/></div><p className="mt-2 text-xs text-white/35">{h.neighborhood} · {h.property_type}</p><p className="mt-3 min-h-10 text-xs leading-5 text-white/45">{h.description}</p><div className="mt-4 border-t border-white/10 pt-4"><div className="flex justify-between text-xs"><span className="text-white/35">First rent</span><b>{h.napo_free?"₦700,000":formatNaira(h.entry_rent)}</b></div><div className="mt-1 flex justify-between text-xs"><span className="text-white/35">Weekly</span><b className={h.napo_free?"text-emerald-300":""}>{h.napo_free?"FREE for Napo Baby":formatNaira(h.weekly_rent)}</b></div></div><button onClick={()=>void rent(h.id)} disabled={busy===h.id} className="mt-4 w-full rounded-xl bg-amber-300 py-2.5 text-xs font-black text-black disabled:opacity-40">{busy===h.id?"Processing...":"Rent this home"}</button></article>)}</div>
  </section>

  <section className="mt-8"><div className="flex items-end justify-between gap-3"><div><p className="text-[10px] uppercase tracking-widest text-amber-300">Home shop</p><h2 className="text-2xl font-black">Appliances, electronics & decor</h2></div><span className="inline-flex items-center gap-1 text-xs text-white/35"><Wallet size={13}/> In-game currency only</span></div>
   <div className="mt-4 flex gap-2 overflow-x-auto pb-2">{categories.map(([id,label])=>{const I=iconFor(id);return <button key={id} onClick={()=>setCategory(id)} className={"flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold "+(category===id?"border-amber-300/45 bg-amber-300/10 text-amber-200":"border-white/10 bg-white/[.025] text-white/45")}><I size={14}/>{label}</button>})}</div>
   <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{visible.map(item=><article key={item.id} className="rounded-3xl border border-white/10 bg-white/[.025] p-4"><div className="flex items-start justify-between gap-3"><div><span className="text-2xl">{emoji[item.category]??"🏠"}</span><h3 className="mt-2 font-black">{item.name}</h3></div><span className="rounded-full border border-white/10 px-2 py-1 text-[9px] font-bold text-amber-300">{item.tier}</span></div><p className="mt-2 text-xs leading-5 text-white/40">{item.description}</p><p className="mt-2 text-[10px] text-white/30">Why it costs more: {item.value_reason}</p><div className="mt-4 flex items-center justify-between gap-2"><b className="text-sm text-amber-300">{item.price===0?"STARTER":formatNaira(item.price)}</b><button onClick={()=>void buy(item)} disabled={item.price===0||!state.home||busy===item.id} className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-2 text-[11px] font-bold disabled:opacity-30"><ShoppingCart size={13}/>{item.price===0?"Starter":"Buy"}</button></div></article>)}</div>
  </section>
 </GameShell>
}
