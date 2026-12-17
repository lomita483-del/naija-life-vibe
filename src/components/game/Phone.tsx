import { PhoneRealMap } from "@/components/MiniMap";
import { cityOfLocation } from "@/lib/city";
import { useHereLabel } from "@/lib/herePlace";
import { EconomyApp } from "@/components/game/EconomyApp";
import { CHARACTERS, characterUrl, getPreferredCharacter, setPreferredCharacter } from "@/lib/characters";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { PlayerAvatar3D, avatarUrlFor } from "@/components/game/PlayerAvatar3D";
import { getMyPlayer, loadCharacterSlot, saveCharacterSlot, recordWrapCharacterUsage, type Player } from "@/lib/game";
import { HireApp, FamilyApp } from "@/components/game/LifeServicesApp";
import { HomeComfortApp } from "@/components/game/HomeComfortApp";
import { LifeHubApp } from "@/components/game/LifeHubApp";
import { ArrowLeft, Building2, Gamepad2, Heart, Settings as SettingsIcon, ShoppingBag, Trophy, Banknote, Battery, Bus, Briefcase, CarFront, ChevronRight, MapPin, MessageCircle, Navigation, Plane, Radio, Search, Send, Signal, TrainFront, UserRoundCog, Users, Wifi, Shirt, Sparkles } from "lucide-react";
import { WardrobePanel } from "@/components/game/Wardrobe";
import { airOverview, type AirOverview } from "@/lib/airport";
import { NcTicketsApp } from "@/components/game/NcTicketsApp";
import { toast } from "sonner";
import { Home, Baby, BriefcaseBusiness, Bike, ShieldCheck, Landmark, ShieldAlert, HeartPulse, Scale, Vote, Dices, IdCard, Landmark as GovIcon } from "lucide-react";
import { StreetsApp, HealthApp, CourtsApp, CityServicesApp } from "@/components/game/CivicApps";
import { GovernmentApp, PoliticsApp, SocialApp, BetsApp } from "@/components/game/CivicApps2";
import { rp } from "@/lib/civic";
import { AdminWallet } from "@/components/game/AdminWallet";
import { MobileBank } from "@/components/game/MobileBank";
import { setNav } from "@/lib/nav";
import { fetchMarks, markSpot, teleportTo, useGameAdmin, type MapMark } from "@/lib/adminTools";
import { playerPos } from "@/components/world/playerPos";
import type { Location } from "@/lib/game";
import { formatNaira, loadRecentLagosChat, sendLagosChat, subscribeLagosChat, bookCityTransport, getPlayerJobStatus, hirePlayerJob, type PlayerJobStatus, type CityTransportMode, type HustleChat, type NearbyPlayer } from "@/lib/lagosHustle";
import { SocialFeed } from "@/components/game/GamePanels";
import { locationPoint, tripSeconds } from "@/components/WorldMap3DScene";
import { AchievementsApp, BankExtras, CompaniesApp, GamesApp, RelationshipsApp, SettingsApp, StoresApp } from "@/components/game/PhoneApps";
import { loadSettings, relList, type Relationship } from "@/lib/phoneApps";
import { FactionsApp } from "@/components/game/FactionsApp";
import { MessengerApp } from "@/components/game/MessengerApp";
import { MyWrapApp } from "@/components/game/MyWrapApp";

type AppId="wrap"|"wardrobe"|"bank"|"messages"|"gram"|"maps"|"rides"|"contacts"|"profile"|"travel"|"jobs"|"games"|"settings"|"relations"|"companies"|"stores"|"achievements"|"admin"|"mbank"|"streets"|"health"|"courts"|"services"|"gov"|"politics"|"social"|"bets"|"economy"|"office"|"factions"|"tickets"|"hire"|"family"|"homeapp"|"lifehub";
type Mode="danfo"|"uber"|"indrive"|"suv"|"bike"|"walk"|"car"|"driver"|"pilot";

const APPS:{id:AppId;label:string;icon:ReactNode;grad:string}[]=[
  {id:"wrap",label:"My Wrap 2026",icon:<Sparkles size={26}/>,grad:"from-amber-200 via-rose-300 to-emerald-500"},
  {id:"profile",label:"Profile Settings",icon:<UserRoundCog size={27}/>,grad:"from-violet-500 to-fuchsia-700"},
  {id:"wardrobe",label:"Wardrobe",icon:<Shirt size={26}/>,grad:"from-pink-500 to-violet-600"},
  {id:"jobs",label:"Jobs",icon:<Briefcase size={26}/>,grad:"from-amber-400 to-orange-600"},
  {id:"bank",label:"NairaBank",icon:<Banknote size={26}/>,grad:"from-emerald-400 to-emerald-700"},
  {id:"messages",label:"Updates",icon:<MessageCircle size={26}/>,grad:"from-lime-400 to-green-600"},
  {id:"gram",label:"Hustle-Gram",icon:<Radio size={26}/>,grad:"from-fuchsia-500 to-orange-400"},
  {id:"maps",label:"Maps",icon:<MapPin size={26}/>,grad:"from-sky-400 to-blue-600"},
  {id:"rides",label:"Rides",icon:<CarFront size={26}/>,grad:"from-zinc-700 to-black"},
  {id:"contacts",label:"Contacts",icon:<Users size={26}/>,grad:"from-slate-400 to-slate-600"},
  {id:"tickets",label:"Tickets",icon:<Sparkles size={26}/>,grad:"from-fuchsia-500 to-amber-500"},
  {id:"travel",label:"City Travel",icon:<Plane size={26}/>,grad:"from-sky-500 to-indigo-700"},
  {id:"games",label:"Games",icon:<Gamepad2 size={26}/>,grad:"from-indigo-500 to-purple-700"},
  {id:"relations",label:"Relationships",icon:<Heart size={26}/>,grad:"from-pink-500 to-rose-600"},
  {id:"companies",label:"Companies",icon:<Building2 size={26}/>,grad:"from-slate-600 to-slate-900"},
  {id:"stores",label:"Stores",icon:<ShoppingBag size={26}/>,grad:"from-orange-400 to-red-600"},
  {id:"achievements",label:"Achievements",icon:<Trophy size={26}/>,grad:"from-yellow-400 to-amber-600"},
  {id:"mbank",label:"Mobile Banking",icon:<Landmark size={26}/>,grad:"from-indigo-600 to-emerald-700"},
  {id:"factions",label:"Factions",icon:<ShieldCheck size={26}/>,grad:"from-blue-700 to-slate-900"},
  {id:"streets",label:"Streets & Police",icon:<ShieldAlert size={26}/>,grad:"from-slate-700 to-red-700"},
  {id:"health",label:"Health",icon:<HeartPulse size={26}/>,grad:"from-rose-500 to-red-600"},
  {id:"services",label:"City Services",icon:<IdCard size={26}/>,grad:"from-teal-600 to-emerald-700"},
  {id:"courts",label:"Courts",icon:<Scale size={26}/>,grad:"from-stone-600 to-amber-700"},
  {id:"gov",label:"Government",icon:<GovIcon size={26}/>,grad:"from-green-700 to-slate-800"},
  {id:"office",label:"My Office",icon:<ShieldCheck size={26}/>,grad:"from-amber-600 to-red-800"},
  {id:"economy",label:"Economy & Tax",icon:<Banknote size={26}/>,grad:"from-emerald-600 to-teal-800"},
  {id:"politics",label:"Politics & Vote",icon:<Vote size={26}/>,grad:"from-blue-600 to-green-600"},
  {id:"social",label:"Love & Social",icon:<Heart size={26}/>,grad:"from-pink-500 to-fuchsia-600"},
  {id:"bets",label:"Bets & Casino",icon:<Dices size={26}/>,grad:"from-purple-600 to-indigo-700"},
  {id:"hire",label:"Hire",icon:<BriefcaseBusiness size={26}/>,grad:"from-sky-500 to-indigo-700"},
  {id:"lifehub",label:"Life",icon:<Sparkles size={26}/>,grad:"from-fuchsia-500 to-orange-500"},
  {id:"homeapp",label:"My Home",icon:<Home size={26}/>,grad:"from-emerald-400 to-teal-600"},
  {id:"family",label:"Family",icon:<Baby size={26}/>,grad:"from-pink-400 to-orange-500"},
  {id:"admin",label:"Admin",icon:<ShieldCheck size={26}/>,grad:"from-amber-500 to-red-700"},
  {id:"settings",label:"Settings",icon:<SettingsIcon size={26}/>,grad:"from-zinc-400 to-zinc-600"},
];
const MODES:{id:Mode;label:string;icon:typeof Bus}[]=[{id:"danfo",label:"Bus",icon:Bus},{id:"bike",label:"Bike (Okada)",icon:Bike},{id:"uber",label:"Uber",icon:CarFront},{id:"indrive",label:"InDrive",icon:CarFront},{id:"suv",label:"SUV",icon:CarFront}];
const fmtEta=(s:number)=>s<60?`${Math.round(s)}s`:`${Math.max(1,Math.round(s/60))} min`;

function useClock(){const[now,setNow]=useState(new Date());useEffect(()=>{const t=window.setInterval(()=>setNow(new Date()),15000);return()=>window.clearInterval(t);},[]);return now;}

export function Phone({player,locations,nearby,balance,onClose,onTransfer,onShowOnMap,onPlayerUpdate}:{
  player:Player;locations:Location[];nearby:NearbyPlayer[];balance:number;onClose:()=>void;
  onTransfer:(id:string,amount:number)=>Promise<void>;
  onShowOnMap:(locationId:string)=>void;
  onPlayerUpdate:(player:Player)=>void;
}){
  const now=useClock();
  const isAdm=useGameAdmin();
  const [isOfficial,setIsOfficial]=useState(false);
  useEffect(()=>{let live=true;void rp<any>("gov_overview").then(g=>{if(live)setIsOfficial(((g?.my_offices??[]) as string[]).length>0);}).catch(()=>{});return()=>{live=false;};},[]);
  const markLoc=(l:Location)=>{try{const p=locationPoint(l);markSpot(String(l.name),p[0],p[1],String(l.city_id??"michael_city"));setNav(String(l.name),p[0],p[1],String(l.city_id??"michael_city"));}catch{/* optional */}};
  const[locked,setLocked]=useState(true);
  const[app,setApp]=useState<AppId|null>(null);
  const[unread,clearUnread]=useUpdatesUnread(true);
  const[payTo,setPayTo]=useState<NearbyPlayer|null>(null);
  const[gpsTarget,setGpsTarget]=useState<Location|null>(null);
  const time=now.toLocaleTimeString("en-NG",{timeZone:"Africa/Lagos",hour:"numeric",minute:"2-digit",hour12:!loadSettings().clock24});
  const date=now.toLocaleDateString("en-NG",{timeZone:"Africa/Lagos",weekday:"long",day:"numeric",month:"long"});
  const home=()=>setApp(null);
  const refreshPlayer=()=>{void getMyPlayer().then(p=>{if(p)onPlayerUpdate(p);});};
  const here=locations.find(l=>String(l.id)===String(player.location_id));
  const hereLabel=useHereLabel(here?.name??"");

  return <div className="fixed inset-0 z-[160] grid place-items-center bg-black/80 p-3" onClick={onClose}>
    <div onClick={e=>e.stopPropagation()} className="relative flex h-[min(640px,94vh)] w-[min(1080px,100%)] flex-col overflow-hidden rounded-[1.8rem] border-[7px] border-[#1b1b1f] bg-black shadow-[0_0_0_2px_#3a3a40,0_30px_80px_rgba(0,0,0,.7)]">
      {/* wallpaper */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#183a5a] via-[#4a2f6b] to-[#e0745a]"/>
      <div className="absolute inset-0 opacity-40" style={{backgroundImage:"radial-gradient(circle at 20% 15%,#7de3c8 0,transparent 38%),radial-gradient(circle at 85% 70%,#ffd27d 0,transparent 42%)"}}/>

      {/* status bar + island */}
      <div className="relative z-30 flex items-center justify-between px-8 pb-1 pt-2.5 text-[13px] font-semibold text-white">
        <span>{time}</span>
        <span className="flex items-center gap-2"><Signal size={13}/><span className="text-[10px]">5G</span><Wifi size={13}/><Battery size={17}/><button type="button" onClick={onClose} aria-label="Close" className="ml-3 rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-bold">Close ✕</button></span>
      </div>

      {locked?<button type="button" onClick={()=>setLocked(false)} className="relative z-20 flex flex-1 flex-col items-center px-6 pt-14 text-white">
        <span className="text-[11px] font-bold uppercase tracking-widest text-white/70">{date}</span>
        <span className="mt-1 text-[84px] font-extralight leading-none tracking-tight">{time}</span>
        <div className="mt-10 w-full space-y-2 text-left">
          <div className="rounded-2xl bg-white/25 p-3"><div className="flex items-center gap-2 text-[10px] font-bold text-white/70"><Banknote size={12}/>NAIRABANK · now</div><div className="mt-1 text-sm font-semibold">Balance {formatNaira(balance)}</div></div>
          {here&&<div className="rounded-2xl bg-white/25 p-3"><div className="flex items-center gap-2 text-[10px] font-bold text-white/70"><MapPin size={12}/>MAPS · now</div><div className="mt-1 text-sm font-semibold">You are at {hereLabel}</div></div>}
          {nearby.length>0&&<div className="rounded-2xl bg-white/25 p-3"><div className="flex items-center gap-2 text-[10px] font-bold text-white/70"><Users size={12}/>CONTACTS · now</div><div className="mt-1 text-sm font-semibold">{nearby.length} {nearby.length===1?"person is":"people are"} around you</div></div>}
        </div>
        <span className="mt-auto pb-5 text-xs font-semibold text-white/80">Tap to unlock</span>
      </button>:<>
        {app===null&&<div className="relative z-20 flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-8 pt-3 [-webkit-overflow-scrolling:touch]" style={{touchAction:"pan-y"}}>
          <div className="mb-4 grid gap-3 sm:grid-cols-2"><button type="button" onClick={()=>setApp("wrap")} className="group relative w-full overflow-hidden rounded-[1.55rem] border border-[#f3d69a]/45 bg-gradient-to-br from-[#162d27] via-[#182126] to-[#41272b] p-4 text-left shadow-[0_14px_36px_rgba(0,0,0,.28)]">
            <span className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 animate-[spin_24s_linear_infinite] rounded-full border border-[#f5d89c]/20"/><span className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-[pulse_3s_ease-in-out_infinite]"/><span className="pointer-events-none absolute -right-2 -top-3 h-24 w-24 rounded-full border border-[#f5d89c]/15"/>
            <span className="relative flex items-center justify-between"><span className="rounded-full bg-[#f3d69a]/15 px-2.5 py-1 text-[8px] font-black tracking-[.2em] text-[#f5d89c]">OASIS CITY · 2026</span><Sparkles size={18} className="animate-[pulse_2s_ease-in-out_infinite] text-[#f5d89c]"/></span>
            <span className="relative mt-3 block text-[21px] font-black leading-tight text-white">MY WRAP OF THE YEAR</span>
            <span className="relative mt-1 block text-[10px] text-white/65">Your story. Your milestones. Your year in the city.</span>
            <span className="relative mt-3 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#f3d49a] to-[#eaa3b5] px-4 py-2 text-[9px] font-black tracking-wider text-[#17110e]">REVEAL MY YEAR <ChevronRight size={13}/></span>
          </button>
          <div className="flex items-center rounded-[1.6rem] border border-white/25 bg-white/25 p-3 shadow-xl">
            <button type="button" onClick={()=>setApp("profile")} className="flex w-full items-center gap-3 text-left">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-700 text-white shadow-lg ring-1 ring-white/30"><UserRoundCog size={29}/></span>
              <span className="min-w-0 flex-1"><b className="block text-sm font-black text-white">Profile Settings</b><span className="mt-0.5 block text-[10px] text-white/75">Character, appearance & saved slots</span></span>
              <span className="rounded-full bg-white px-3 py-1.5 text-[10px] font-black text-violet-800">OPEN</span>
            </button>
          </div></div>
          <div className="grid grid-cols-6 gap-x-3 gap-y-4 sm:grid-cols-8">
            {APPS.filter(a=>a.id!=="profile"&&(a.id!=="admin"||isAdm)&&(a.id!=="office"||isOfficial||isAdm)).map(a=><button key={a.id} type="button" onClick={()=>setApp(a.id)} className="flex flex-col items-center gap-1">
              <span className={"relative grid h-[58px] w-[58px] place-items-center rounded-[1rem] bg-gradient-to-br text-white shadow-lg ring-1 ring-white/20 [&_svg]:h-[28px] [&_svg]:w-[28px] "+a.grad}>{a.icon}{a.id==="messages"&&unread>0&&<span className="absolute -right-1 -top-1 grid min-w-[16px] place-items-center rounded-full bg-red-500 px-1 text-[9px] font-black text-white">{unread>9?"9+":unread}</span>}</span>
              <span className="max-w-full truncate text-[12px] font-medium leading-tight text-white drop-shadow">{a.label}</span>
            </button>)}
          </div>
          <div className="mx-auto mb-4 mt-5 flex w-full max-w-md shrink-0 justify-around rounded-[2rem] bg-black/25 p-3">
            {(["maps","rides","messages","bank"] as AppId[]).map(id=>{const a=APPS.find(x=>x.id===id)!;return <button key={id} type="button" aria-label={a.label} onClick={()=>setApp(id)} className={"relative grid h-[42px] w-[42px] place-items-center rounded-[.85rem] bg-gradient-to-br text-white shadow-lg [&_svg]:h-[20px] [&_svg]:w-[20px] "+a.grad}>{a.icon}{id==="messages"&&unread>0&&<span className="absolute -right-1 -top-1 grid min-w-[16px] place-items-center rounded-full bg-red-500 px-1 text-[9px] font-black text-white">{unread>9?"9+":unread}</span>}</button>;})}
          </div>
        </div>}
        {app === "wrap" ? (
          <div className="relative z-20 flex min-h-0 flex-1 flex-col">
            <MyWrapApp onClose={home} />
          </div>
        ) : (
          app !== null && (
            <div className={"relative z-20 flex min-h-0 flex-1 flex-col "+(app==="admin"?"bg-[#050706] text-white":"bg-[#f4f5f7] text-[#14181c]")}>
          {app!=="admin"&&<AppBar title={APPS.find(a=>a.id===app)!.label} onBack={home}/>}
          <div className={"min-h-0 flex-1 "+(app==="admin"?"overflow-hidden":"overflow-y-auto")}>
            {app==="bank"&&<BankApp balance={balance} nearby={nearby} onTransfer={onTransfer} preset={payTo} clearPreset={()=>setPayTo(null)}/>}
            {app==="messages"&&<UpdatesApp onSeen={clearUnread}/>}
            {app==="gram"&&<div className="p-3"><SocialFeed/></div>}
            {app==="maps"&&<MapsApp locations={locations} here={here??null} markedId={gpsTarget?.id??null} onMark={l=>{setGpsTarget(l);markLoc(l);}} onRide={()=>setApp("rides")}/>}
            {app==="rides"&&<RidesApp locations={locations} here={here??null} initialDest={gpsTarget} onBooked={onClose}/>}
            {app==="jobs"&&<JobsApp/>}
            {app==="contacts"&&<MessengerApp nearby={<ContactsApp nearby={nearby} onPay={p=>{setPayTo(p);setApp("bank");}}/>}/>}
            {app==="travel"&&<CityTravelApp here={here??null} locations={locations} onShowOnMap={onShowOnMap} onBooked={p=>{onPlayerUpdate(p);onClose();}}/>}
            {app==="tickets"&&<NcTicketsApp/>}
            {app==="games"&&<GamesApp onChanged={refreshPlayer}/>}
            {app==="relations"&&<RelationshipsApp onChanged={refreshPlayer}/>}
            {app==="companies"&&<CompaniesApp onChanged={refreshPlayer}/>}
            {app==="wardrobe"&&<WardrobePanel player={player} mode="wardrobe" onChanged={refreshPlayer}/>}
            {app==="stores"&&<StoresApp balance={balance} onChanged={refreshPlayer}/>}
            {app==="achievements"&&<AchievementsApp onChanged={refreshPlayer}/>}
            {app==="mbank"&&<MobileBank onChanged={()=>window.dispatchEvent(new CustomEvent("lagos-refresh-player"))}/>}
            {app==="factions"&&<FactionsApp openApp={id=>setApp(id as AppId)}/>}
            {app==="streets"&&<StreetsApp/>}
            {app==="health"&&<HealthApp/>}
            {app==="courts"&&<CourtsApp/>}
            {app==="services"&&<CityServicesApp/>}
            {app==="gov"&&<GovernmentApp/>}
            {app==="office"&&<GovernmentApp startTab="power"/>}
            {app==="politics"&&<PoliticsApp/>}
            {app==="economy"&&<EconomyApp/>}
            {app==="social"&&<SocialApp/>}
            {app==="bets"&&<BetsApp/>}
            {app==="hire"&&<HireApp/>}
            {app==="family"&&<FamilyApp/>}
            {app==="homeapp"&&<HomeComfortApp/>}
            {app==="lifehub"&&<LifeHubApp/>}
            {app==="admin"&&isAdm&&<AdminApp onDone={onClose} onBack={home}/>}
            {app==="settings"&&<SettingsApp/>}
            {app==="profile"&&<ProfileApp player={player} onPlayerUpdate={onPlayerUpdate}/>}
            </div>
          </div>
          )
        )}
      </>}

      {/* home indicator: tap = home, tap again when on home = lock */}
      <button type="button" aria-label="Home" onClick={()=>{if(locked)setLocked(false);else if(app!==null)home();else setLocked(true);}} className="relative z-30 grid h-6 place-items-center bg-transparent"><span className={"h-1 w-28 rounded-full "+(app!==null?"bg-black/70":"bg-white/80")}/></button>
      <button type="button" aria-label="Close phone" onClick={onClose} className="absolute right-3 top-9 z-40 grid h-7 w-7 place-items-center rounded-full bg-black/40 text-xs font-black text-white">✕</button>
    </div>
  </div>;
}

function AppBar({title,onBack}:{title:string;onBack:()=>void}){
  return <div className="flex items-center gap-2 border-b border-black/5 bg-white/90 px-3 py-2.5"><button type="button" onClick={onBack} aria-label="Back" className="grid h-8 w-8 place-items-center rounded-full bg-black/5"><ArrowLeft size={16}/></button><b className="text-sm">{title}</b></div>;
}

function BankApp({balance,nearby,onTransfer,preset,clearPreset}:{balance:number;nearby:NearbyPlayer[];onTransfer:(id:string,amount:number)=>Promise<void>;preset:NearbyPlayer|null;clearPreset:()=>void}){
  const[to,setTo]=useState(preset?.user_id??"");
  const[amount,setAmount]=useState("");
  const[busy,setBusy]=useState(false);
  const who=nearby.find(p=>p.user_id===to);
  const n=Number(amount);
  const send=async()=>{
    if(!to){toast.error("Choose who to pay.");return;}
    if(!(n>0)){toast.error("Enter an amount.");return;}
    if(n>balance){toast.error("Insufficient funds.");return;}
    setBusy(true);
    try{await onTransfer(to,n);toast.success(`Sent ${formatNaira(n)}${who?" to "+(who.display_name||who.username):""}`);setAmount("");setTo("");clearPreset();}
    catch(e){toast.error(e instanceof Error?e.message:"Transfer failed");}
    finally{setBusy(false);}
  };
  return <> <div className="p-3">
    <div className="rounded-3xl bg-gradient-to-br from-emerald-600 to-emerald-900 p-5 text-white shadow-lg">
      <div className="text-[10px] font-bold uppercase tracking-widest text-white/70">Available balance</div>
      <div className="mt-1 text-3xl font-black">{formatNaira(balance)}</div>
      <div className="mt-4 flex justify-between text-[10px] text-white/70"><span>NairaBank · Savings</span><span>•••• {String(to||"0000").slice(-4)}</span></div>
    </div>
    <h3 className="mb-2 mt-4 text-xs font-black uppercase tracking-wider text-black/45">Send money</h3>
    {nearby.length>0&&<div className="mb-2 flex gap-2 overflow-x-auto pb-1">
      {nearby.map(p=><button key={p.user_id} type="button" onClick={()=>setTo(p.user_id)} className="flex shrink-0 flex-col items-center gap-1"><span className={"grid h-12 w-12 place-items-center rounded-full text-lg font-black text-white "+(to===p.user_id?"bg-emerald-600 ring-2 ring-emerald-300":"bg-slate-400")}>{(p.display_name||p.username||"?").slice(0,1).toUpperCase()}</span><span className="max-w-[56px] truncate text-[10px] font-semibold">{p.display_name||p.username}</span></button>)}
    </div>}
    <input value={to} onChange={e=>setTo(e.target.value)} placeholder="Player ID" className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm outline-none"/>
    <div className="mt-2 flex items-center rounded-xl border border-black/10 bg-white px-3"><span className="text-sm font-black text-black/40">₦</span><input value={amount} onChange={e=>setAmount(e.target.value)} type="number" inputMode="numeric" placeholder="0" className="w-full bg-transparent px-2 py-3 text-lg font-black outline-none"/></div>
    <div className="mt-2 flex gap-1.5">{[500,1000,5000,10000].map(v=><button key={v} type="button" onClick={()=>setAmount(String(v))} className="flex-1 rounded-lg bg-black/5 py-1.5 text-[11px] font-bold">{v>=1000?v/1000+"k":v}</button>)}</div>
    <button type="button" disabled={busy} onClick={()=>void send()} className="mt-3 w-full rounded-xl bg-emerald-600 py-3 text-sm font-black text-white disabled:opacity-50">{busy?"Sending…":who?`Pay ${who.display_name||who.username}`:"Send naira"}</button>
  </div>
  <BankExtras onChanged={()=>{window.dispatchEvent(new CustomEvent("lagos-refresh-player"));}}/>
  </>;
}

type UpdateItem={id:string;kind:"system"|"government"|"server"|"broadcast";title:string;body:string;at:string};
const UPD_KINDS:[string,string,string][]=[["all","All",""],["server","Server","bg-red-500"],["system","System","bg-slate-500"],["government","Government","bg-emerald-600"],["broadcast","Broadcast","bg-amber-500"]];
const UPD_SEEN="oasis-updates-seen";
const readSeen=()=>{try{return Number(localStorage.getItem(UPD_SEEN)||0);}catch{return 0;}};
const markSeen=()=>{try{localStorage.setItem(UPD_SEEN,String(Date.now()));}catch{/* storage blocked */}};
/** Count of updates newer than the last time the Updates app was opened (for the icon badge). */
function useUpdatesUnread(active:boolean){
  const[n,setN]=useState(0);
  useEffect(()=>{if(!active)return;let alive=true;const run=()=>{void rp<UpdateItem[]>("updates_feed").then(r=>{if(!alive)return;const seen=readSeen();setN(r.filter(x=>new Date(x.at).getTime()>seen).length);}).catch(()=>{});};run();const t=window.setInterval(run,30000);return()=>{alive=false;window.clearInterval(t);};},[active]);
  return [n,()=>{markSeen();setN(0);}] as const;
}
function UpdatesApp({onSeen}:{onSeen:()=>void}){
  const[rows,setRows]=useState<UpdateItem[]|null>(null);
  const[tab,setTab]=useState("all");
  const[open,setOpen]=useState<string|null>(null);
  const[err,setErr]=useState<string|null>(null);
  const[seen]=useState(readSeen);
  const load=()=>{setErr(null);void rp<UpdateItem[]>("updates_feed").then(setRows).catch(e=>setErr(e instanceof Error?e.message:"Could not load updates"));};
  useEffect(()=>{load();const t=window.setInterval(load,20000);markSeen();onSeen();return()=>window.clearInterval(t);},[]);   // eslint-disable-line react-hooks/exhaustive-deps
  const list=(rows??[]).filter(r=>tab==="all"||r.kind===tab);
  const dot=(k:string)=>UPD_KINDS.find(x=>x[0]===k)?.[2]||"bg-slate-400";
  return <div className="flex h-full flex-col">
    <div className="flex gap-1 overflow-x-auto bg-white px-2 py-2">{UPD_KINDS.map(([k,l])=><button key={k} type="button" onClick={()=>setTab(k)} className={"shrink-0 rounded-full px-3 py-1.5 text-[11px] font-black "+(tab===k?"bg-black text-white":"bg-black/5 text-black/70")}>{l}</button>)}</div>
    <div className="flex-1 space-y-2 overflow-y-auto p-3">
      {err&&<div className="mt-6 text-center text-xs text-red-600">{err} <button type="button" onClick={load} className="font-black underline">Retry</button></div>}
      {!rows&&!err&&<p className="mt-8 text-center text-xs text-black/40">Loading updates…</p>}
      {rows&&list.length===0&&<p className="mt-8 text-center text-xs text-black/40">No updates here yet.</p>}
      {list.map(u=>{const isNew=new Date(u.at).getTime()>seen,o=open===u.id;return <button key={u.id} type="button" onClick={()=>setOpen(o?null:u.id)} className="block w-full rounded-2xl bg-white p-3 text-left shadow-sm">
        <div className="flex items-center gap-2"><span className={"h-2.5 w-2.5 shrink-0 rounded-full "+dot(u.kind)}/><b className="min-w-0 flex-1 truncate text-[13px]">{u.title}</b>{isNew&&<span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[9px] font-black text-white">NEW</span>}</div>
        <div className="mt-0.5 flex justify-between text-[10px] text-black/45"><span className="font-bold uppercase">{u.kind}</span><span>{new Date(u.at).toLocaleString(undefined,{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}</span></div>
        <p className={"mt-1.5 whitespace-pre-wrap text-xs text-black/75 "+(o?"":"line-clamp-2")}>{u.body}</p></button>;})}
    </div></div>;
}

function MapsApp({locations:allLocations,here,markedId,onMark,onRide}:{locations:Location[];here:Location|null;markedId:string|null;onMark:(location:Location)=>void;onRide:()=>void}){
  const[q,setQ]=useState("");
  const locations=useMemo(()=>{const c=cityOfLocation(here??undefined);return allLocations.filter(l=>cityOfLocation(l)===c);},[allLocations,here]);
  const bounds=useMemo(()=>{
    const xs=locations.map(l=>Number(l.map_x??0)).filter(Number.isFinite),ys=locations.map(l=>Number(l.map_y??0)).filter(Number.isFinite);
    return {minX:Math.min(0,...xs),maxX:Math.max(1,...xs),minY:Math.min(0,...ys),maxY:Math.max(1,...ys)};
  },[locations]);
  const list=useMemo(()=>{const s=q.trim().toLowerCase();return locations.filter(l=>!s||String(l.name).toLowerCase().includes(s));},[locations,q]);
  const xy=(l:Location)=>({left:`${8+(Number(l.map_x??0)-bounds.minX)/Math.max(1,bounds.maxX-bounds.minX)*84}%`,top:`${8+(Number(l.map_y??0)-bounds.minY)/Math.max(1,bounds.maxY-bounds.minY)*84}%`});
  const cityId=cityOfLocation(here??undefined);
  return <div className="space-y-2.5 p-3">
    <div className="rounded-2xl border border-sky-100 bg-[#dce9e5] p-1.5 shadow-inner">
      <div className="mb-1 flex items-center justify-between px-1"><b className="text-[11px] text-sky-950">{cityId==="michael_city"?"OASIS CITY":"OASIS"} MAP</b><span className="text-[9px] font-bold text-sky-800">Drag to pan · tap a dot to pick</span></div>
      <PhoneRealMap locations={locations} currentId={here?String(here.id):null} selectedId={markedId} onSelect={onMark} cityId={cityId} className="h-60"/>
    </div>
    <div className="rounded-xl bg-sky-50 p-3 text-xs"><div className="font-black text-sky-800">Current location</div><div className="mt-0.5 text-sm font-bold">{here?.name??"Unknown"}</div><div className="mt-1 text-[10px] text-slate-500">Destination: {locations.find(l=>String(l.id)===markedId)?.name??"Not marked yet"}</div></div>
    <label className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 shadow-sm"><Search size={15} className="text-black/40"/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search places" className="w-full bg-transparent text-sm outline-none"/></label>
    <div className="max-h-44 space-y-1.5 overflow-y-auto">{list.map(l=><button key={String(l.id)} type="button" onClick={()=>onMark(l)} className={"flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left shadow-sm "+(markedId===String(l.id)?"bg-sky-100 ring-2 ring-sky-400":"bg-white")}><span className="grid h-8 w-8 place-items-center rounded-full bg-sky-100 text-sky-700"><MapPin size={15}/></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{l.name}</span><span className="block truncate text-[11px] text-black/45">{l.description||"Oasis City"}</span></span><span className="text-[10px] font-black text-sky-700">{markedId===String(l.id)?"GPS ✓":"Mark"}</span></button>)}</div>
    <button type="button" disabled={!markedId} onClick={onRide} className="flex w-full items-center justify-center gap-2 rounded-xl bg-black py-3 text-sm font-black text-white disabled:opacity-40"><CarFront size={16}/>{markedId?"Continue to transport":"Mark a GPS destination first"}</button>
  </div>;
}
function RidesApp({locations,here,initialDest,onBooked}:{locations:Location[];here:Location|null;initialDest:Location|null;onBooked:()=>void}){
  const[dest,setDest]=useState<Location|null>(initialDest);
  const[mode,setMode]=useState<Mode>("uber");
  const[q,setQ]=useState("");
  const[staffRoles,setStaffRoles]=useState<string[]>([]);
  useEffect(()=>{let on=true;void rp<{catalog:{id:string;role:string}[];mine:{staff_id:string;status:string}[]}>("staff_state").then(r=>{if(!on)return;const act=new Set(r.mine.filter(m=>m.status==="active").map(m=>m.staff_id));setStaffRoles(r.catalog.filter(c=>act.has(c.id)).map(c=>c.role));}).catch(()=>undefined);return()=>{on=false;};},[]);
  const from:[number,number]=here?locationPoint(here) as [number,number]:[30,30];
  const eta=(l:Location,m:Mode)=>{try{return tripSeconds(from,locationPoint(l) as [number,number],m);}catch{return 0;}};
  const list=useMemo(()=>{const s=q.trim().toLowerCase();return locations.filter(l=>String(l.id)!==String(here?.id)&&(!s||String(l.name).toLowerCase().includes(s)));},[locations,q,here]);
  return <div className="p-3">
    <div className="rounded-2xl bg-white p-3 shadow-sm">
      <div className="flex items-center gap-2 text-xs"><span className="h-2.5 w-2.5 rounded-full bg-blue-500"/><span className="font-bold">{here?.name??"Current location"}</span></div>
      <div className="ml-[5px] h-3 border-l border-dashed border-black/20"/>
      <div className="flex items-center gap-2 text-xs"><span className="h-2.5 w-2.5 rounded-sm bg-black"/><span className={"font-bold "+(dest?"":"text-black/35")}>{dest?.name??"Where to?"}</span></div>
    </div>
    {!dest?<>
      <label className="mb-2 mt-3 flex items-center gap-2 rounded-xl bg-white px-3 py-2 shadow-sm"><Search size={15} className="text-black/40"/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search destination" className="w-full bg-transparent text-sm outline-none"/></label>
      <div className="space-y-1.5">{list.map(l=><button key={String(l.id)} type="button" onClick={()=>setDest(l)} className="flex w-full items-center justify-between rounded-xl bg-white px-3 py-2.5 text-left text-sm font-bold shadow-sm"><span className="truncate">{l.name}</span><span className="text-[11px] font-semibold text-black/40">{fmtEta(eta(l,"uber"))}</span></button>)}</div>
    </>:<>
      <div className="mt-3 space-y-1.5">{MODES.map(m=>{const Icon=m.icon;return <button key={m.id} type="button" onClick={()=>setMode(m.id)} className={"flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left "+(mode===m.id?"border-black bg-white":"border-transparent bg-white/70")}><Icon size={22}/><span className="flex-1 text-sm font-black">{m.label}<span className="ml-2 text-[11px] font-semibold text-black/45">₦{({danfo:300,bike:1000,uber:2500,indrive:2500,suv:10000} as Record<string,number>)[m.id]?.toLocaleString()}</span></span><span className="text-xs font-bold text-black/55">{fmtEta(eta(dest,m.id))}</span></button>;})}</div>
      <div className="mt-3 grid grid-cols-2 gap-2">
       <button type="button" onClick={()=>setMode("walk")} className={"rounded-xl border p-3 text-left "+(mode==="walk"?"border-black bg-white":"border-transparent bg-white/70")}><span className="block text-sm font-black">🚶 Walk myself</span><span className="text-[10px] text-black/45">Free · {fmtEta(eta(dest,"walk"))}</span></button>
       <button type="button" onClick={()=>setMode("car")} className={"rounded-xl border p-3 text-left "+(mode==="car"?"border-black bg-white":"border-transparent bg-white/70")}><span className="block text-sm font-black">🚘 Drive my car</span><span className="text-[10px] text-black/45">Your owned vehicle · {fmtEta(eta(dest,"car"))}</span></button>
       {staffRoles.includes("driver")&&<button type="button" onClick={()=>setMode("driver")} className={"rounded-xl border p-3 text-left "+(mode==="driver"?"border-black bg-white":"border-transparent bg-white/70")}><span className="block text-sm font-black">🧑‍✈️ My driver</span><span className="text-[10px] text-black/45">Drives you in your car · no fare · {fmtEta(eta(dest,"uber"))}</span></button>}
       {staffRoles.includes("pilot")&&<button type="button" onClick={()=>setMode("pilot")} className={"rounded-xl border p-3 text-left "+(mode==="pilot"?"border-black bg-white":"border-transparent bg-white/70")}><span className="block text-sm font-black">🚁 My pilot</span><span className="text-[10px] text-black/45">Helicopter · ₦15,000 · {fmtEta(Math.max(8,Math.round(eta(dest,"uber")/2.4)))}</span></button>}
      </div>
      <button type="button" onClick={()=>{window.dispatchEvent(new CustomEvent("lagos-book-ride",{detail:{locationId:String(dest.id),mode}}));onBooked();}} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-black py-3.5 text-sm font-black text-white"><Navigation size={16}/>Confirm {MODES.find(m=>m.id===mode)?.label??(mode==="walk"?"Walk":mode==="driver"?"My driver":mode==="pilot"?"My pilot":"Drive my car")}</button>
      <button type="button" onClick={()=>setDest(null)} className="mt-2 w-full py-2 text-xs font-bold text-black/50">Change destination</button>
      <p className="text-center text-[10px] text-black/40">{mode==="walk"?"Walking is free.":mode==="driver"?"Your hired driver takes you to wherever you marked. Wages are in the Hire app.":mode==="pilot"?"Helicopter flight fee is charged when confirmed.":mode==="car"?"No ride fare. Your owned vehicle is required.":"Ride fare is charged when confirmed."}</p>
    </>}
  </div>;
}

function CityTravelApp({here,locations,onShowOnMap,onBooked}:{here:Location|null;locations:Location[];onShowOnMap:(id:string)=>void;onBooked:(player:Player)=>void}){
 const city=cityOfLocation(here);
 const supported=true;
 const destination: "oasis" | "michael_city"="oasis";
 const destinationName="OASIS CITY";
 const[mode,setMode]=useState<CityTransportMode>("flight");
 const[busy,setBusy]=useState(false);
 const terminalSlug=mode==="flight"?(city==="oasis"?"oasis-airport":"michael-airport"):mode==="transit"?(city==="oasis"?"bus-terminal":"michael-transit-hub"):(city==="oasis"?"oasis-train-station":"michael-train-station");
 const terminal=locations.find(l=>String(l.slug)===terminalSlug&&String(l.city_id??"michael_city")===city)??null;
 const atTerminal=!!terminal&&String(terminal.id)===String(here?.id);
 const options:[CityTransportMode,string,string,string][]=[
  ["flight","Flight","₦18,000","5 min"],
  ["transit","Intercity Transit","₦8,500","25 min"],
  ["train","Train","₦12,000","15 min"],
 ];
 const book=async()=>{
  if(!terminal){toast.error("The departure terminal is not available yet.");return;}
  if(!atTerminal){toast.info("Travel to "+terminal.name+" before booking.");onShowOnMap(String(terminal.id));return;}
  setBusy(true);
  try{
   const result=await bookCityTransport(destination,mode);
   const updated=await getMyPlayer();
   if(!updated)throw new Error("Your character could not be refreshed after booking.");
   toast.success("Ticket booked · "+destinationName,{description:formatNaira(Number(result.fare))+" · "+result.eta_minutes+" min"});
   onBooked(updated);
  }catch(e){toast.error(e instanceof Error?e.message:"Unable to book this trip.");}
  finally{setBusy(false);}
 };
 if(destination==="oasis")return <FlightBoard locations={locations} onShowOnMap={onShowOnMap}/>;
 if(!supported)return <div className="p-4"><h3 className="text-base font-black">Intercity travel</h3><p className="mt-2 text-sm text-slate-500">Direct booking currently connects Oasis City and Oasis City. Travel to either city terminal to use this service.</p></div>;
 return <div className="p-3">
  <div className="rounded-2xl bg-gradient-to-br from-[#102e45] to-[#254c73] p-4 text-white">
   <div className="text-[10px] font-black uppercase tracking-widest text-sky-200">Intercity booking</div>
   <div className="mt-2 flex items-center justify-between gap-2"><div><div className="text-[9px] text-white/55">FROM</div><b className="text-sm">{city==="oasis"?"OASIS CITY":"OASIS CITY"}</b></div><Plane size={20}/><div className="text-right"><div className="text-[9px] text-white/55">TO</div><b className="text-sm">{destinationName}</b></div></div>
  </div>
  <h3 className="mb-2 mt-4 text-[11px] font-black uppercase tracking-wider text-slate-500">Choose your transport</h3>
  <div className="space-y-2">{options.map(([id,label,fare,eta])=><button key={id} type="button" onClick={()=>setMode(id)} className={"flex w-full items-center gap-3 rounded-xl border p-3 text-left "+(mode===id?"border-sky-600 bg-sky-50":"border-slate-200 bg-white")}>
   <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-700">{id==="flight"?<Plane size={20}/>:id==="train"?<TrainFront size={20}/>:<Bus size={20}/>}</span>
   <span className="min-w-0 flex-1"><b className="block text-sm">{label}</b><span className="text-[10px] text-slate-500">Estimated travel · {eta}</span></span><b className="text-sm">{fare}</b><span className={"h-4 w-4 rounded-full border "+(mode===id?"border-sky-600 bg-sky-600 ring-2 ring-sky-200":"border-slate-300")}/>
  </button>)}</div>
  <div className="mt-3 rounded-xl bg-slate-100 p-3">
   <div className="text-[10px] font-bold text-slate-500">DEPARTURE TERMINAL</div>
   <b className="mt-1 block text-sm">{terminal?.name??"Terminal not found"}</b>
   <p className="mt-1 text-[10px] text-slate-500">{atTerminal?"You are at the correct departure terminal.":"You must be physically at this terminal before the server accepts a booking."}</p>
  </div>
  <button type="button" disabled={busy||!terminal} onClick={()=>void book()} className="mt-3 w-full rounded-xl bg-sky-700 py-3 text-sm font-black text-white disabled:opacity-50">{busy?"Booking…":atTerminal?"Book ticket to "+destinationName:"Go to "+(terminal?.name??"terminal")}</button>
  <p className="mt-2 text-center text-[9px] text-slate-400">Tickets are charged securely by the game server. Your character and inventory are preserved.</p>
 </div>;
}

function ProfileApp({player,onPlayerUpdate}:{player:Player;onPlayerUpdate:(p:Player)=>void}){
 const [name,setName]=useState(String(player.display_name||""));
 const [gender,setGender]=useState(String(player.gender||"male"));
 const [skin,setSkin]=useState(String(player.skin_tone||"brown"));
 const [hairStyle,setHairStyle]=useState(String(player.hair_style||"short"));
 const [hairColor,setHairColor]=useState(String(player.hair_color||"black"));
 const [shirt,setShirt]=useState(String(player.shirt_color||"white"));
 const [outfit,setOutfit]=useState(String(player.outfit_style||"casual"));
 const [model,setModel]=useState(getPreferredCharacter());
 const [slot,setSlot]=useState(1);
 const [busy,setBusy]=useState(false);
 const [saved,setSaved]=useState<number[]>([]);
 const refresh=async()=>{const p=await getMyPlayer();if(p)onPlayerUpdate(p);};
 useEffect(()=>{let alive=true;void import("@/integrations/supabase/client").then(async({supabase})=>{const{data}=await (supabase.from as any)("lagos_character_slots").select("slot_no").order("slot_no");if(alive)setSaved((data||[]).map((x:any)=>Number(x.slot_no)));});return()=>{alive=false;};},[]);
 const save=async()=>{setBusy(true);try{await saveCharacterSlot(slot,{displayName:name,gender,skin,hairStyle,hairColor,shirtColor:shirt,outfitStyle:outfit});await loadCharacterSlot(slot);await refresh();setSaved(x=>Array.from(new Set([...x,slot])));toast.success("Character look saved and applied.");}catch(e){toast.error((e as any)?.message||"Could not save character.");}finally{setBusy(false);}};
 const load=async()=>{setBusy(true);try{await loadCharacterSlot(slot);const p=await getMyPlayer();if(p){onPlayerUpdate(p);setName(p.display_name);setGender(p.gender);setSkin(p.skin_tone);setHairStyle(p.hair_style);setHairColor(p.hair_color);setShirt(p.shirt_color);setOutfit(p.outfit_style);}toast.success("Character switched.");}catch(e){toast.error((e as any)?.message||"Could not switch character.");}finally{setBusy(false);}};
 const options=(label:string,value:string,set:(v:string)=>void,items:string[])=> <label className="block min-w-0"><span className="mb-1 block text-[10px] font-bold text-slate-500">{label}</span><select value={value} onChange={e=>set(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs">{items.map(x=><option key={x} value={x}>{x.replaceAll("_"," ")}</option>)}</select></label>;
 return <div className="space-y-3 p-3">
  <div className="overflow-hidden rounded-2xl bg-gradient-to-b from-sky-100 to-white">
   <div className="h-64"><Canvas camera={{position:[0,1.0,5.6],fov:36}} onCreated={({camera})=>camera.lookAt(0,.9,0)}><ambientLight intensity={2}/><directionalLight position={[3,5,4]} intensity={2}/><PlayerAvatar3D url={characterUrl(model,gender)} name={name||"Your character"} style={{skin,hair:hairStyle,hairColor,shirt, outfit}} scale={1}/></Canvas></div>
   <div className="px-3 pb-3 text-center"><b className="text-sm text-slate-800">Character studio</b><p className="text-[10px] text-slate-500">Preview uses your in-game 3D character model.</p></div>
  </div>
  <label className="block"><span className="mb-1 block text-[10px] font-bold text-slate-500">Display name</span><input value={name} onChange={e=>setName(e.target.value.slice(0,24))} maxLength={24} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"/></label>
  <label className="block"><span className="mb-1 block text-[10px] font-bold text-slate-500">Character model</span><select value={model} onChange={e=>{const id=e.target.value;setModel(id);setPreferredCharacter(id);const label=CHARACTERS.find(c=>c.id===id)?.label||id;void recordWrapCharacterUsage(id,label).catch(()=>{});}} className="w-full rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs">{(["Standard","Modern","Services","Medieval"] as const).map(g=><optgroup key={g} label={g}>{CHARACTERS.filter(c=>c.group===g).map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</optgroup>)}</select></label>
  <div className="grid grid-cols-2 gap-2">{options("Character",gender,setGender,["man","woman"])}{options("Skin tone",skin,setSkin,["deep","dark","brown","light_brown","fair"])}{options("Hair style",hairStyle,setHairStyle,["short","fade","parted","buzzed","beard","afro","braids","long","bun","locs"])}{options("Hair colour",hairColor,setHairColor,["black","brown","dark_brown","blonde","red","burgundy","white"])}{options("Top colour",shirt,setShirt,["white","blue","green","yellow","purple","pink","black"])}{options("Outfit",outfit,setOutfit,["casual","native","streetwear","formal","sport","traditional"])}</div>
  <div className="rounded-2xl bg-slate-100 p-3"><b className="text-xs text-slate-700">Character slots</b><div className="mt-2 flex gap-2">{[1,2,3].map(n=><button key={n} onClick={()=>setSlot(n)} className={"flex-1 rounded-xl py-2 text-xs font-black "+(slot===n?"bg-slate-900 text-white":"bg-white text-slate-600")}>Slot {n}{saved.includes(n)?" ✓":""}</button>)}</div><div className="mt-2 grid grid-cols-2 gap-2"><button disabled={busy} onClick={()=>void save()} className="rounded-xl bg-emerald-600 py-3 text-xs font-black text-white disabled:opacity-50">Save & apply look</button><button disabled={busy||!saved.includes(slot)} onClick={()=>void load()} className="rounded-xl bg-slate-800 py-3 text-xs font-black text-white disabled:opacity-30">Switch character</button></div><p className="mt-2 text-[9px] leading-4 text-slate-500">Switching changes your character identity and appearance while keeping your current game progress, home and money.</p></div>
 </div>;
}

function JobsApp(){
 const [status,setStatus]=useState<PlayerJobStatus|null>(null);
 const [busy,setBusy]=useState("");
 const [filter,setFilter]=useState("all");
 const load=()=>void getPlayerJobStatus().then(setStatus).catch(e=>toast.error(e.message||"Could not load jobs."));
 useEffect(()=>{load();},[]);
 const jobs=[
  {id:"tech_shift",title:"Tech Intern",company:"CcHub · Yaba",pay:12100,desc:"Support a product team, test features and learn from senior developers.",category:"Tech",tag:"Entry level"},
  {id:"frontend_dev",title:"Frontend Developer",company:"Digital Studio",pay:18500,desc:"Build responsive interfaces and ship product improvements.",category:"Tech",tag:"Tech skill 25"},
  {id:"tech_lead",title:"Senior Tech Lead",company:"Innovation Labs",pay:44000,desc:"Lead engineering delivery, review code and mentor developers.",category:"Tech",tag:"Tech skill 70"},
  {id:"market_shift",title:"Market Trader",company:"Market Square",pay:7800,desc:"Serve customers, manage stock and close daily sales.",category:"Commerce",tag:"Open to all"},
  {id:"wholesale",title:"Wholesale Distributor",company:"Trade Centre",pay:12700,desc:"Coordinate bulk orders, suppliers and customer negotiations.",category:"Commerce",tag:"Haggling 30"},
  {id:"import_export",title:"Import / Export Officer",company:"Seaport Logistics",pay:43750,desc:"Coordinate shipments, paperwork and trade operations.",category:"Commerce",tag:"Street Smarts 60"},
  {id:"management",title:"Management Trainee",company:"Corporate House",pay:9100,desc:"Rotate through office teams and learn business operations.",category:"Business",tag:"Influence 15"},
  {id:"bank_manager",title:"Bank Manager",company:"NairaBank",pay:14100,desc:"Oversee customer service, accounts and branch operations.",category:"Business",tag:"Influence 50"},
  {id:"md",title:"Managing Director",company:"Oasis Holdings",pay:37500,desc:"Direct strategy, approve operations and lead the executive team.",category:"Business",tag:"Influence 80"},
  {id:"creator",title:"Content Creator",company:"Hustle Media",pay:8400,desc:"Create social content, film campaigns and engage the community.",category:"Creative",tag:"Open to all"},
  {id:"brand_deal",title:"Brand Partnerships Executive",company:"Lifestyle Brands",pay:19000,desc:"Coordinate campaigns, influencer partnerships and activations.",category:"Creative",tag:"Social status 70"},
 ];
 const hired=status?.job?.code;
 const choose=async(id:string)=>{setBusy(id);try{await hirePlayerJob(id);await getPlayerJobStatus().then(setStatus);toast.success("You're hired!",{description:"Your first work reminder will appear between 9:00 and 11:00 AM Lagos time."});}catch(e){toast.error(e instanceof Error?e.message:"Could not complete hiring.");}finally{setBusy("");}};
 const cats=["all","Tech","Commerce","Business","Creative"];
 return <div className="space-y-3 p-3">
  <div className="rounded-3xl bg-gradient-to-br from-[#073e34] to-[#102b36] p-4 text-white shadow-lg">
   <div className="flex items-center justify-between"><span className="text-[10px] font-black uppercase tracking-[.2em] text-emerald-200">Career centre</span><span className="rounded-full bg-emerald-300/15 px-2 py-1 text-[9px] font-bold text-emerald-100">Lagos jobs</span></div>
   <h3 className="mt-2 text-xl font-black">{status?.job? "You're employed":"Find your next opportunity"}</h3>
   <p className="mt-1 text-xs text-white/70">Choose a role and get hired instantly. Work shifts run daily from 9–11 AM start window, with 30 minutes on duty.</p>
   {status?.job&&<div className="mt-3 rounded-2xl bg-white/10 p-3"><div className="text-[9px] font-bold uppercase text-emerald-200">Current position</div><div className="mt-1 text-sm font-black">{status.job.title}</div><div className="text-[11px] text-white/65">{formatNaira(status.job.base_pay)} full-shift pay · {status.job.city_id.replace("_"," ")}</div>{status.shift?.status==="working"&&<div className="mt-2 text-[10px] font-bold text-amber-200">You're currently on duty.</div>}</div>}
  </div>
  <div className="flex gap-1.5 overflow-x-auto pb-1">{cats.map(x=><button key={x} onClick={()=>setFilter(x)} className={"shrink-0 rounded-full px-3 py-1.5 text-[10px] font-black "+(filter===x?"bg-emerald-600 text-white":"bg-white text-slate-600")}>{x==="all"?"All jobs":x}</button>)}</div>
  {jobs.filter(j=>filter==="all"||j.category===filter).map(j=><article key={j.id} className="rounded-2xl border border-black/5 bg-white p-3 shadow-sm">
   <div className="flex items-start gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700"><Briefcase size={19}/></span><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><h4 className="text-sm font-black">{j.title}</h4><b className="shrink-0 text-xs text-emerald-700">{formatNaira(j.pay)}<span className="block text-right text-[9px] font-medium text-slate-400">per full shift</span></b></div><p className="text-[10px] font-semibold text-slate-500">{j.company} · {j.category}</p></div></div>
   <p className="mt-2 text-[11px] leading-relaxed text-slate-600">{j.desc}</p>
   <div className="mt-2 flex items-center justify-between gap-2"><span className="rounded-full bg-slate-100 px-2 py-1 text-[9px] font-bold text-slate-500">{j.tag}</span><button disabled={!!busy||status?.shift?.status==="working"} onClick={()=>void choose(j.id)} className={"rounded-full px-4 py-2 text-[10px] font-black text-white disabled:opacity-50 "+(hired===j.id?"bg-emerald-700":"bg-emerald-600")}>{busy===j.id?"Applying…":hired===j.id?"Currently hired":hired?"Switch to this job":"Get hired"}</button></div>
  </article>)}
  <div className="rounded-2xl bg-slate-100 p-3 text-[10px] leading-relaxed text-slate-500">Work schedule: Start between 9:00 AM and 11:00 AM Nigeria time. Each shift lasts 30 minutes. Leaving early pays only for the time completed. Your workday ends with an automatic ride home.</div>
 </div>;
}

function ContactsApp({nearby,onPay}:{nearby:NearbyPlayer[];onPay:(p:NearbyPlayer)=>void}){
  const[friends,setFriends]=useState<Relationship[]>([]);
  useEffect(()=>{void relList().then(l=>setFriends(l.filter(r=>r.status==="active"))).catch(()=>{});},[]);
  return <div className="p-3">
    {friends.length>0&&<><div className="mb-1.5 px-1 text-[10px] font-black uppercase tracking-wider text-black/45">Friends & partners</div><div className="mb-4 space-y-1.5">{friends.map(r=><div key={r.id} className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm"><span className="grid h-10 w-10 place-items-center rounded-full bg-emerald-100 text-lg">{r.kind==="dating"?"💕":"🤝"}</span><div className="min-w-0 flex-1"><div className="truncate text-sm font-black">{r.other_name}</div><div className="text-[11px] text-black/50">@{r.other_username}</div></div><button type="button" onClick={()=>onPay({user_id:r.other_user_id,display_name:r.other_name,username:r.other_username} as unknown as NearbyPlayer)} className="rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-black text-white">Pay</button></div>)}</div><div className="mb-1.5 px-1 text-[10px] font-black uppercase tracking-wider text-black/45">Nearby</div></>}
    {nearby.length===0&&<p className="mt-8 text-center text-xs text-black/40">Nobody else is around right now.</p>}
    <div className="space-y-1.5">{nearby.map(p=><div key={p.user_id} className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm">
      <span className="grid h-10 w-10 place-items-center rounded-full bg-slate-400 font-black text-white">{(p.display_name||p.username||"?").slice(0,1).toUpperCase()}</span>
      <div className="min-w-0 flex-1"><div className="truncate text-sm font-black">{p.display_name||p.username}</div><div className="text-[11px] text-black/50">{p.title||"Around you"}{p.online?" · online":""}</div></div>
      <button type="button" onClick={()=>onPay(p)} className="rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-black text-white">Pay</button>
    </div>)}</div>
  </div>;
}

function AdminApp({onDone,onBack}:{onDone:()=>void;onBack:()=>void}){
  const[tab,setTab]=useState<"live"|"console">("live");
  const[rows,setRows]=useState<MapMark[]>([]);
  useEffect(()=>{void fetchMarks(new Date(Date.now()-3600_000).toISOString()).then(r=>setRows([...r].reverse())).catch(()=>setRows([]));},[]);
  if(tab==="console")return <div className="flex h-full min-h-[300px] flex-col bg-[#050706]">
    <div className="flex shrink-0 items-center gap-2 border-b border-white/10 bg-[#0b100e] px-3 py-1.5"><button type="button" onClick={()=>setTab("live")} className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold text-white">← Live tools</button><a href="/admin" target="_blank" rel="noreferrer" className="ml-auto rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-white">Open full page</a></div>
    <iframe title="Admin console" src="/admin" className="min-h-0 w-full flex-1 border-0 bg-[#050706]"/>
  </div>;
  return <div className="h-full space-y-3 overflow-y-auto bg-[#f4f5f7] p-3 text-[#14181c]">
    <div className="flex items-center"><button type="button" onClick={onBack} className="rounded-lg bg-black/10 px-3 py-1.5 text-xs font-bold">← Home</button><span className="ml-3 text-sm font-black">Admin</span></div>
    <AdminWallet/>
    <button type="button" onClick={()=>setTab("console")} className="w-full rounded-2xl bg-[#050706] px-4 py-4 text-left text-white shadow"><div className="text-sm font-black">🛡️ Admin Console</div><div className="text-[11px] text-white/60">Players, economy, housing, city, police, jobs, announcements, audit log and everything else.</div></button>
    <div className="rounded-2xl bg-amber-100 p-3 text-xs text-amber-950"><b>Admin tools.</b> While playing, tap the 🛡️ button on the right of the screen for Fly, Levitate and Speed (for you or a chosen player). Spots players mark on the map pop up with a 5-second countdown and teleport you automatically.</div>
    <b className="text-xs">Spots marked in the last hour</b>
    {rows.length===0&&<div className="text-xs text-black/50">No marked spots yet.</div>}
    {rows.map(m=><div key={m.id} className="flex items-center justify-between rounded-xl bg-white p-2.5 text-xs shadow-sm">
      <span><b>{m.player_name}</b><br/>{m.label}</span>
      <button type="button" onClick={()=>{if(m.city_id!==playerPos.city){toast.message("That spot is in another city.");return;}teleportTo(m.map_x,m.map_y);onDone();}} className="rounded-lg bg-amber-500 px-3 py-1.5 font-bold text-white">Teleport</button>
    </div>)}
  </div>;
}

function FlightBoard({locations,onShowOnMap}:{locations:Location[];onShowOnMap:(id:string)=>void}){
 const[d,setD]=useState<AirOverview|null>(null),[err,setErr]=useState("");
 useEffect(()=>{let on=true;const go=()=>airOverview().then(x=>{if(on){setD(x);setErr("");}}).catch(e=>{if(on)setErr(e instanceof Error?e.message:"Could not load flights");});go();const t=window.setInterval(go,60000);return()=>{on=false;window.clearInterval(t);};},[]);
 const airport=locations.find(l=>String(l.slug)==="michael-airport")??null;
 const col=(st:string)=>st==="boarding"?"bg-emerald-100 text-emerald-700":st==="check_in"?"bg-sky-100 text-sky-700":st==="delayed"?"bg-amber-100 text-amber-700":st==="cancelled"?"bg-rose-100 text-rose-700":"bg-slate-100 text-slate-600";
 const up=(d?.flights??[]).filter(f=>f.status!=="departed"&&f.status!=="arrived").slice(0,14);
 return <div className="p-4"><h3 className="text-base font-black">Departures · Oasis International</h3>
  <p className="mt-1 text-xs text-slate-500">Book, check in and board at the airport terminal. Flights leave every two hours.</p>
  {airport&&<button onClick={()=>onShowOnMap(String(airport.id))} className="mt-3 w-full rounded-xl bg-sky-600 py-2.5 text-sm font-bold text-white">Show the airport on the map</button>}
  {(d?.bookings??[]).filter(b=>b.status!=="cancelled"&&b.status!=="completed").length>0&&<div className="mt-3 rounded-xl bg-indigo-50 p-3 text-xs"><b>Your bookings</b>{(d?.bookings??[]).filter(b=>b.status==="booked"||b.status==="checked_in"||b.status==="boarded").map(b=><div key={b.id} className="mt-1 flex justify-between"><span>{b.flight_no} · {b.city} · seat {b.seat}</span><span className="font-bold capitalize">{b.status.replace("_"," ")}</span></div>)}</div>}
  {err&&<p className="mt-3 text-xs text-rose-600">{err}</p>}{!d&&!err&&<p className="mt-3 text-xs text-slate-400">Loading flights…</p>}
  <div className="mt-3 space-y-1.5">{up.map(f=><div key={f.id} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-2.5"><div className="w-14 text-center"><div className="text-sm font-black">{new Date(f.depart_at).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</div><div className="text-[9px] text-slate-400">Gate {f.gate}</div></div><div className="min-w-0 flex-1"><div className="truncate text-sm font-bold">{f.city}</div><div className="text-[10px] text-slate-500">{f.flight_no} · {f.country} · {f.seats_left} seats · {formatNaira(Number(f.price))}</div></div><span className={"rounded-full px-2 py-0.5 text-[10px] font-bold capitalize "+col(f.status)}>{f.status.replace("_"," ")}</span></div>)}</div></div>;
}
