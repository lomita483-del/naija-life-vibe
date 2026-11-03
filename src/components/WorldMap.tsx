import { Canvas } from "@react-three/fiber";
import { supabase } from "@/integrations/supabase/client";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState, Component, type ComponentRef, type ReactNode } from "react";
import { Banknote, Compass, Minus, Plus, X, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, RotateCcw, Bus, CarFront, Users, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { getLocations, getMyPlayer, formatNaira, watchOnlinePlayers, type Location, type Player } from "@/lib/game";
import { getLagosBillboards, travelHustle, getNearbyPlayers, type Billboard, type NearbyPlayer } from "@/lib/lagosHustle";
import { WorldMapFallback } from "@/components/WorldMapFallback";
import { EnterableInterior } from "@/components/EnterableInterior";
import { CityScene, locationPoint, tripSeconds, type ControlsRef } from "@/components/WorldMap3DScene";
import { isLiteGraphics } from "@/lib/graphics";

const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
function webglAvailable(){if(typeof window==="undefined")return true;try{const c=document.createElement("canvas");return !!(c.getContext("webgl2")||c.getContext("webgl"));}catch{return false;}}
class MapErrorBoundary extends Component<{fallback:ReactNode;children:ReactNode},{failed:boolean}>{override state={failed:false};static getDerivedStateFromError(){return{failed:true}}override render(){return this.state.failed?this.props.fallback:this.props.children;}}

function DPad({onMove}:{onMove:(x:number,z:number)=>void}){return <div className="pointer-events-auto grid grid-cols-3 gap-1.5 rounded-2xl bg-white/92 p-1.5 shadow-xl ring-1 ring-black/5"><span/><button type="button" onClick={()=>onMove(0,-2.8)} className="grid h-10 w-10 place-items-center rounded-xl bg-[#ebf1ee] text-[#1d2d2d]"><ArrowUp size={18}/></button><span/><button type="button" onClick={()=>onMove(-2.8,0)} className="grid h-10 w-10 place-items-center rounded-xl bg-[#ebf1ee] text-[#1d2d2d]"><ArrowLeft size={18}/></button><button type="button" onClick={()=>onMove(0,0)} className="grid h-10 w-10 place-items-center rounded-xl bg-[#ebf1ee] text-[#1d2d2d]"><Compass size={17}/></button><button type="button" onClick={()=>onMove(2.8,0)} className="grid h-10 w-10 place-items-center rounded-xl bg-[#ebf1ee] text-[#1d2d2d]"><ArrowRight size={18}/></button><span/><button type="button" onClick={()=>onMove(0,2.8)} className="grid h-10 w-10 place-items-center rounded-xl bg-[#ebf1ee] text-[#1d2d2d]"><ArrowDown size={18}/></button><span/></div>}

export type WorldMapProps={
  player:Player;
  onPlayerChange:(p:Player)=>void;
  /** Full-screen background mode: no map UI, just the 3D world. */
  immersive?:boolean;
  /** Map UI is shown inside /game, so the duplicate clock/balance bar is hidden. */
  embedded?:boolean;
  /** Select (and pan to) a location from outside, e.g. a "Spots here" chip. */
  focusLocationId?:string|null;
  /** Receives the live roster so the rest of the game reuses this map's presence channel. */
  onNearby?:(rows:NearbyPlayer[])=>void;
  /** Receives the loaded location list. */
  onLocations?:(rows:Location[])=>void;
  /** Animation for the local avatar while an activity is running (e.g. "work"). */
  avatarAnimation?:string;
};

// A location is only enterable if it is a real building type.
const ENTERABLE=/\b(house|home|shop|market|bank|hospital|clinic|school|club|office|apartment|studio|hotel|mall|church|mosque|gym|library|restaurant|salon|bar)\b/;
export function isEnterableLocation(location:Location|null){
  if(!location)return false;
  const icon=String(location.icon??"").toLowerCase();
  const name=String(location.name??"").toLowerCase();
  return ENTERABLE.test(icon+" "+name);
}

function ThreeMap({player,onPlayerChange,immersive=false,embedded=false,focusLocationId=null,onNearby,onLocations,avatarAnimation}:WorldMapProps){
  const [locations,setLocations]=useState<Location[]>([]);
  const [selected,setSelected]=useState<Location|null>(null);
  const [region,setRegion]=useState("All");
  const [activeCity,setActiveCity]=useState<"oasis"|"downtown">("oasis");
  const [online,setOnline]=useState(1);
  const [now,setNow]=useState(new Date());
  const [billboards,setBillboards]=useState<Billboard[]>([]);
  const [cameraTarget,setCameraTarget]=useState<[number,number]>([0,0]);
  const [travelTarget,setTravelTarget]=useState<[number,number]>([0,0]);
  const [moving,setMoving]=useState(false);
  const [cameraMode,setCameraMode]=useState<"follow"|"overhead">("follow");
  const [interiorOpen,setInteriorOpen]=useState(false);
  const [interiorLocation,setInteriorLocation]=useState<Location|null>(null);
  const [traveling,setTraveling]=useState(false);
  const [rideMode,setRideMode]=useState<"danfo"|"uber"|"indrive"|"suv">("danfo");
  const [nearby,setNearby]=useState<NearbyPlayer[]>([]);
  const [profile,setProfile]=useState<NearbyPlayer|null>(null);
  const [lite]=useState(()=>isLiteGraphics());
  const controlsRef=useRef<ControlsRef>(null);
  const scenePresenceRef=useRef<any>(null);

  useEffect(()=>{void Promise.all([getLocations(),getLagosBillboards().catch(()=>[])]).then(([rows,boards])=>{setBillboards(boards);setLocations(rows);onLocations?.(rows);const initial = rows.find((l)=>l.id===player.location_id) ?? rows[0] ?? null; setSelected(initial); setActiveCity(initial?.city_id==="downtown"?"downtown":"oasis"); if(initial){ const p = locationPoint(initial); setCameraTarget(p); setTravelTarget(p); } }).catch(()=>{ setLocations([]); setSelected(null); });},[player.location_id]);
  useEffect(()=>{const t=window.setInterval(()=>setNow(new Date()),30000);return()=>window.clearInterval(t);},[]);
  useEffect(()=>watchOnlinePlayers(player.id,setOnline),[player.id]);
  useEffect(()=>{onNearby?.(nearby);},[nearby]);
  useEffect(()=>{if(!focusLocationId||!locations.length)return;const l=locations.find(x=>String(x.id)===String(focusLocationId));if(l){setSelected(l);const p=locationPoint(l);setCameraTarget(p);controlsRef.current?.target.set(p[0],0,p[1]);controlsRef.current?.update();}},[focusLocationId,locations]);
  useEffect(()=>{if(!player.location_id)return;let alive=true;const load=()=>void getNearbyPlayers(player.location_id).then(rows=>{if(alive)setNearby(rows);}).catch(()=>{if(alive)setNearby([]);});load();const timer=window.setInterval(load,15000);const channel=supabase.channel("lagos-scene:"+player.location_id,{config:{presence:{key:String(player.id)}}});channel.on("presence",{event:"sync"},()=>{const state=channel.presenceState() as Record<string,any[]>;const keys=Object.keys(state);setNearby(old=>old.map(p=>{const row=state[String(p.user_id)]?.[0];return {...p,online:keys.includes(String(p.user_id))||p.online,...(row?{map_x:Number(row.x??50),map_y:Number(row.y??50),skin_tone:row.skin_tone,hair_style:row.hair_style,hair_color:row.hair_color,shirt_color:row.shirt_color,outfit_style:row.outfit_style}:{})};}));});scenePresenceRef.current=channel;void channel.subscribe(async status=>{if(status==="SUBSCRIBED")await channel.track({user_id:player.id,location_id:player.location_id,x:player.map_x??50,y:player.map_y??50,skin_tone:player.skin_tone,hair_style:player.hair_style,hair_color:player.hair_color,shirt_color:player.shirt_color,outfit_style:player.outfit_style,updated_at:new Date().toISOString()});});return()=>{alive=false;scenePresenceRef.current=null;window.clearInterval(timer);void supabase.removeChannel(channel);};},[player.id,player.location_id]);

  useEffect(()=>{if(!scenePresenceRef.current)return;void scenePresenceRef.current.track({user_id:player.id,location_id:player.location_id,x:50+travelTarget[0]/4.1,y:50+travelTarget[1]/3.5,skin_tone:player.skin_tone,hair_style:player.hair_style,hair_color:player.hair_color,shirt_color:player.shirt_color,outfit_style:player.outfit_style,updated_at:new Date().toISOString()});},[travelTarget,player.id,player.location_id,player.skin_tone,player.hair_style,player.hair_color,player.shirt_color,player.outfit_style]);

  const current=locations.find((l)=>l.id===player.location_id) ?? null;
  const visibleLocations=useMemo(()=>locations.filter(l=>(l.city_id??"oasis")===activeCity),[locations,activeCity]);
  const regions=useMemo(()=>["All",...Array.from(new Set(visibleLocations.map((l)=>String(l.region ?? l.zone ?? l.district ?? (activeCity==="downtown"?"Downtown City":"Oasis City")).trim()).filter(Boolean)))],[visibleLocations,activeCity]);
  const atSelected=!!selected&&selected.id===player.location_id;
  const canEnter=atSelected&&isEnterableLocation(selected);

  const panTo=(l:Location)=>{const p=locationPoint(l);setCameraTarget(p);setTravelTarget(p);controlsRef.current?.target.set(p[0],0,p[1]);controlsRef.current?.update();};
  const selectRegion=(r:string)=>{setRegion(r);const l=(r==="All"?(visibleLocations.find(x=>x.id===current?.id)??visibleLocations[0]):visibleLocations.find((x)=>String(x.region ?? x.zone ?? x.district ?? (activeCity==="downtown"?"Downtown City":"Oasis City"))===r)) ?? visibleLocations[0];if(l){setSelected(l);panTo(l);}};

  const nudge=(x:number,z:number)=>{const p:[number,number]=[Math.max(-215,Math.min(215,cameraTarget[0]+x)),Math.max(-175,Math.min(175,cameraTarget[1]+z))]; setCameraTarget(p); setTravelTarget(p); controlsRef.current?.target.set(p[0],0,p[1]); controlsRef.current?.update();};
  const zoom=(dir:number)=>{const c=controlsRef.current;if(!c)return;dir<0?c.dollyIn(1.18):c.dollyOut(1.18);c.update();};
  const reset=()=>{if(current)panTo(current);};

  // "Travel" always travels when the selected place is not where the player is.
  const travel=async()=>{
    if(!selected||selected.id===player.location_id||moving||player.is_banned||player.is_frozen) return;
    setMoving(true); setTraveling(true);
    try {
      const dest=locationPoint(selected),began=Date.now(); setTravelTarget(dest);
      const crossCity=(current?.city_id??"oasis")!==(selected.city_id??"oasis");
      const ride=await travelHustle(selected.id,crossCity?"intercity":rideMode);
      // The car comes to your door, you get in, it drives to the destination and you get out: wait for all of it.
      const rideMs=crossCity?9000:Math.ceil(tripSeconds(current?locationPoint(current):[30,30],dest,rideMode)*1000)+600;
      await new Promise(resolve=>window.setTimeout(resolve,clamp(rideMs-(Date.now()-began),0,40000)));
      const updated = await getMyPlayer();
      if(updated) onPlayerChange(updated);
      if(ride?.message) window.dispatchEvent(new CustomEvent("lagos-ride-arrival",{detail:ride.message}));
      setSelected(updated ? (locations.find((l)=>l.id===updated.location_id) ?? selected) : selected);
      if(updated){ const target = locations.find((l)=>l.id===updated.location_id); if(target) panTo(target); }
    } catch (error) {
      setTravelTarget(current?locationPoint(current):[0,0]);
      toast.error(error instanceof Error ? error.message : "Travel failed.");
    } finally {
      setMoving(false);
      setTraveling(false);
    }
  };

  // Interiors can only be entered when the player is physically at that location.
  const openInterior = (location: Location) => {
    if(location.id!==player.location_id){toast.info("Travel to "+location.name+" first.");return;}
    setInteriorLocation(location);
    setInteriorOpen(true);
  };

  const handleAction = async () => {
    if (!selected) return;
    if (selected.id === player.location_id) {
      if (isEnterableLocation(selected)) openInterior(selected);
      else toast.info("You are already at "+selected.name+".");
      return;
    }
    await travel();
  };

  const mood=Number(player.happiness ?? player.mood ?? 92), time=now.toLocaleTimeString("en-NG",{hour:"numeric",minute:"2-digit"});
  const primaryLabel=traveling?"Ride in progress...":!selected?"Select a place":atSelected?(canEnter?"Enter Building":"You are here"):`Travel · ${rideMode.toUpperCase()}`;
  // When embedded in /game the nav bar sits at the bottom, so keep controls clear of it.
  const bottomPad=embedded?"pb-[calc(5.5rem+env(safe-area-inset-bottom))]":"pb-[calc(1rem+env(safe-area-inset-bottom))]";

  return <div className={"fixed inset-0 overflow-hidden bg-[#dfeadf] text-[#18352f] "+(immersive?"z-0":"z-10")}>
    <Canvas camera={{fov:45,near:.5,far:900,position:[70,60,70]}} dpr={lite?[1,1]:[1,1.5]} frameloop="always" shadows={!lite}>
      <CityScene locations={visibleLocations} player={player} selected={selected} onSelect={(location) => { if(immersive)return; setSelected(location); panTo(location); }} moving={moving} travelTarget={travelTarget} controlsRef={controlsRef} cameraTarget={cameraTarget} billboards={billboards} nearby={nearby} cityVariant={activeCity} onPlayerSelect={setProfile} lite={lite} avatarAnimation={avatarAnimation} rideMode={moving?rideMode:null} cameraMode={cameraMode}/>
      <OrbitControls ref={controlsRef} enabled={cameraMode==="overhead"} enableRotate enablePan enableZoom enableDamping dampingFactor={.075} minDistance={10} maxDistance={230} minPolarAngle={0} maxPolarAngle={Math.PI/2.02} target={[0,0,0]} />
    </Canvas>

    <div className="pointer-events-none absolute right-4 top-[max(1rem,env(safe-area-inset-top))] z-[70] sm:right-6">
      <button type="button" onClick={()=>{
        if(cameraMode==="follow"){
          const target=controlsRef.current?.target;
          const point=target?target.clone():new (window as any).THREE.Vector3(cameraTarget[0],0,cameraTarget[1]);
          const controls=controlsRef.current;
          if(controls){controls.target.set(point.x,0,point.z);controls.object.position.set(point.x,105,point.z+.01);controls.update();}
          setCameraMode("overhead");
        }else setCameraMode("follow");
      }} className="pointer-events-auto grid h-12 w-12 place-items-center rounded-full border border-white/30 bg-[#10231e]/85 text-white shadow-xl backdrop-blur" aria-label={cameraMode==="follow"?"Switch to overhead view":"Switch to follow view"} title={cameraMode==="follow"?"Overhead view":"Follow player"}>
        {cameraMode==="follow"?<Eye size={22}/>:<EyeOff size={22}/>}
      </button>
    </div>

    {!immersive && !embedded && <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex justify-between gap-2 p-3 sm:p-5">
      <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-[#1d3935]/10 bg-white/85 px-3 py-2 shadow-xl backdrop-blur-xl">
        <span className="text-lg">◷</span>
        <span className="text-sm font-black">{time}</span>
        <span className="mx-1 h-5 w-px bg-black/10" />
        <span className="text-lg">😄</span>
        <span className="text-sm font-black">{mood >= 80 ? "Very Happy" : mood >= 60 ? "Happy" : mood >= 40 ? "Okay" : "Low"}</span>
      </div>
      <div className="pointer-events-auto flex items-center gap-2">
        <div className="rounded-full border border-[#1d3935]/10 bg-white/85 px-4 py-2 text-sm font-black text-[#1e3b35] shadow-xl"><Banknote size={17} className="mr-1 inline text-emerald-700" />{formatNaira(Number(player.balance ?? 0))}</div>
        <div className="rounded-full border border-[#1d3935]/10 bg-[#0d1515]/90 px-3 py-2 text-sm font-black text-white shadow-xl"><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" />{online} online</div>
      </div>
    </div>}

    {!immersive && <div className={"absolute left-1/2 z-40 flex max-w-[calc(100%-24px)] -translate-x-1/2 gap-2 overflow-x-auto pb-1 "+(embedded?"top-[64px]":"top-[74px]")}>
      {(["oasis","downtown"] as const).map((city)=><button key={city} type="button" onClick={()=>{setActiveCity(city);setRegion("All");const target=locations.find(l=>(l.city_id??"oasis")===city);if(target){setSelected(target);const p=locationPoint(target);setCameraTarget(p);setTravelTarget(p);controlsRef.current?.target.set(p[0],0,p[1]);controlsRef.current?.update();}}} className={"shrink-0 rounded-full border px-4 py-2.5 text-xs font-black shadow-lg backdrop-blur-xl "+(activeCity===city?"border-amber-300 bg-amber-300 text-[#1d3935]":"border-white/30 bg-black/35 text-white")}>
        {city==="oasis"?"Oasis City":"Downtown City"}
      </button>)}
      {regions.map((item)=>(
        <button key={item} type="button" onClick={()=>selectRegion(item)} className={`shrink-0 rounded-full border px-5 py-2.5 text-sm font-black shadow-lg backdrop-blur-xl ${region===item?"border-[#1d3935]/10 bg-white/90 text-[#1d3935]":"border-white/30 bg-black/20 text-white/80"}`}>
          {item}
        </button>
      ))}
    </div>}

    {!immersive && <div className={"pointer-events-none absolute left-4 z-50 sm:left-6 "+(embedded?"bottom-[calc(14rem+env(safe-area-inset-bottom))]":"bottom-5")}>
      <div className="pointer-events-auto"><DPad onMove={nudge}/></div>
    </div>}

    {!immersive && <div className={"absolute right-4 z-50 flex flex-col gap-2 sm:right-6 "+(embedded?"bottom-[calc(14rem+env(safe-area-inset-bottom))]":"bottom-5")}>
      <button type="button" onClick={reset} className="grid h-12 w-12 place-items-center rounded-full border border-white bg-white/95 text-[#1d3935] shadow-xl"><RotateCcw size={22} /></button>
      <div className="overflow-hidden rounded-full border border-white bg-white/95 shadow-xl">
        <button type="button" onClick={()=>zoom(1)} className="grid h-12 w-12 place-items-center text-[#1d3935]"><Plus size={21} /></button>
        <div className="mx-3 border-t border-black/10" />
        <button type="button" onClick={()=>zoom(-1)} className="grid h-12 w-12 place-items-center text-[#1d3935]"><Minus size={21} /></button>
      </div>
    </div>}

    {!immersive && selected && <div className={"absolute bottom-0 left-0 right-0 z-50 rounded-t-[2rem] border-t border-white bg-white/96 p-4 shadow-[0_-20px_50px_rgba(42,72,63,.22)] "+bottomPad}>
      <div className="mx-auto max-w-3xl">
        <div className="mb-3 flex items-start gap-3">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-700"><Compass size={21} /></div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-3">
              <h2 className="truncate text-base font-black text-[#162b29]">{selected.name}</h2>
              <button type="button" onClick={()=>setSelected(null)} className="rounded-full p-1 text-[#1d3935]/50"><X size={18} /></button>
            </div>
            <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#1d3935]/65">{selected.description || "Explore this area and continue your day in Oasis City."}</p>
          </div>
        </div>

        {!atSelected&&((current?.city_id??"oasis")!==(selected.city_id??"oasis")?<div className="mb-2 rounded-xl border border-amber-500/30 bg-amber-50 px-3 py-3 text-center text-xs font-black text-[#4b3920]">🚌 Intercity Coach · ₦8,500 · approx. 25 min</div>:<div className="mb-2 grid grid-cols-4 gap-1.5">
          {([["danfo","Danfo",Bus],["uber","Uber",CarFront],["indrive","InDrive",CarFront],["suv","SUV",CarFront]] as const).map(([mode,label,Icon])=><button key={mode} type="button" onClick={()=>setRideMode(mode)} className={`rounded-lg border px-2 py-2 text-[10px] font-black ${rideMode===mode?"border-emerald-700 bg-emerald-800 text-white":"border-[#1d3935]/10 bg-[#edf3f1] text-[#1d3935]"}`}><Icon size={14} className="mx-auto mb-1"/>{label}</button>)}
        </div>)}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={async()=>{ await handleAction(); }} disabled={traveling || player.is_banned || player.is_frozen || !selected} className="rounded-xl bg-[#1d3935] px-4 py-3 text-sm font-black text-white shadow-lg disabled:cursor-not-allowed disabled:opacity-50">
            {primaryLabel}
          </button>
          <button type="button" onClick={()=>{ if (canEnter) openInterior(selected); else setSelected(null); }} className="rounded-xl border border-[#1d3935]/15 bg-[#edf3f1] px-4 py-3 text-sm font-black text-[#1d3935]">
            {canEnter ? "Open interior" : "Close"}
          </button>
        </div>
      </div>
    </div>}

    {!immersive && nearby.length>0&&<div className={"absolute right-3 z-40 max-h-[36vh] w-48 overflow-hidden rounded-2xl border border-white/20 bg-[#10231e]/90 text-white shadow-xl backdrop-blur "+(embedded?"top-[116px]":"top-[126px]")}><div className="flex items-center gap-2 border-b border-white/10 px-3 py-2 text-[10px] font-black"><Users size={14}/> Nearby players · {nearby.length}</div><div className="max-h-[28vh] overflow-y-auto p-2">{nearby.slice(0,12).map(p=><button key={p.user_id} type="button" onClick={()=>setProfile(p)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left"><span className="grid h-7 w-7 place-items-center rounded-full bg-emerald-300/20 text-[10px] font-black">{(p.display_name||p.username||"?").slice(0,1).toUpperCase()}</span><span className="min-w-0 flex-1 truncate text-[10px] font-bold">{p.display_name||p.username}</span><span className={p.online?"h-2 w-2 rounded-full bg-emerald-400":"h-2 w-2 rounded-full bg-white/25"}/></button>)}</div></div>}
    {interiorOpen && interiorLocation && <EnterableInterior player={player} location={interiorLocation} onExit={()=>setInteriorOpen(false)} />}
    {profile && <div className="absolute inset-0 z-[80] grid place-items-center bg-black/55 p-4" onClick={()=>setProfile(null)}><section onClick={e=>e.stopPropagation()} className="w-full max-w-xs rounded-3xl border border-white/15 bg-[#10231e] p-5 text-white shadow-2xl"><button onClick={()=>setProfile(null)} className="float-right rounded-full bg-white/10 px-2 py-1 text-xs">✕</button><div className="mb-3 grid h-16 w-16 place-items-center rounded-2xl bg-emerald-300/15 text-2xl">👤</div><h3 className="text-lg font-black">{profile.display_name||profile.username}</h3><p className="text-xs text-white/50">@{profile.username}</p><div className="mt-4 grid grid-cols-2 gap-2 text-xs"><div className="rounded-xl bg-white/5 p-3"><span className="text-white/40">Housing tier</span><b className="mt-1 block">{profile.housing_tier??1}</b></div><div className="rounded-xl bg-white/5 p-3"><span className="text-white/40">Status</span><b className="mt-1 block">{profile.online?"Online":"Offline"}</b></div><div className="col-span-2 rounded-xl bg-white/5 p-3"><span className="text-white/40">Title</span><b className="mt-1 block">{profile.title||"Lagos resident"}</b></div></div></section></div>}
  </div>;
}

export function WorldMap(props:WorldMapProps){
  const[webgl,setWebgl]=useState(true);
  useEffect(()=>setWebgl(webglAvailable()),[]);
  return webgl?<ThreeMap {...props}/>:<WorldMapFallback player={props.player} onPlayerChange={props.onPlayerChange} immersive={props.immersive}/>;
}

export type { Location };
