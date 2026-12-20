import { cityOfLocation } from "@/lib/city";
import { VenueServices } from "@/components/game/VenueServices";
import { Canvas, useFrame } from "@react-three/fiber";
import { supabase } from "@/integrations/supabase/client";
import { OrbitControls } from "@react-three/drei";
import { LAST_SEEN, getLastSeen, saveLastSeen } from "@/lib/lastSeen";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, Component, type ComponentRef, type ReactNode, type PointerEvent as RPointerEvent } from "react";
import { Banknote, Compass, Minus, Plus, X, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, RotateCcw, Bus, CarFront, Users, Eye, Map as MapIcon, Footprints, LogOut, DoorOpen, Gauge } from "lucide-react";
import { toast } from "sonner";
import { createPortal } from "react-dom";
import { rp } from "@/lib/civic";
import { getLocations, getMyPlayer, formatNaira, watchOnlinePlayers, travelWithTransport, type Location, type Player } from "@/lib/game";
import { getLagosBillboards, travelHustle, getNearbyPlayers, setLagosPresence, arriveAtPlayerJob, type Billboard, type NearbyPlayer } from "@/lib/lagosHustle";
import { WorldMapFallback } from "@/components/WorldMapFallback";
import { EnterableInterior } from "@/components/EnterableInterior";
import { markSpot } from "@/lib/adminTools";
import { workLock } from "@/lib/workLock";
import { unitDoors, nearestDoor as nearestUnitDoor, unitInvite, unitLocation, unitDues, type UnitDoor } from "@/lib/units";
import { UnitPanel } from "@/components/game/UnitPanel";
import { CityScene, locationPoint, tripSeconds, type ControlsRef } from "@/components/WorldMap3DScene";
import { setSmooth, useSmooth } from "@/lib/perfTier";
import { getGraphicsProfile, isLiteGraphics } from "@/lib/graphics";
import { MiniMap } from "@/components/MiniMap";
import { playerPos, moveInput } from "@/components/world/playerPos";
import { nearestDoor } from "@/components/world/worldData";
import { publishHere, placeLabel } from "@/lib/herePlace";
import { joinLiveWorld, sampleRemote, sendRide, onRide, onHit, type LiveSelf, type LiveIdentity } from "@/lib/liveWorld";
import { setNav, clearNav, tickNav, useNav, fmtDist } from "@/lib/nav";
import { getEmote } from "@/lib/emote";
import { MISSIONS, useMissions, addProgress, claimMission, syncClaimed } from "@/lib/missions";
import { startDelivery, cancelDelivery, checkDelivery, getDelivery, deliverySubscribe } from "@/lib/delivery";
import { combat, combatAnim, startPunch, startJump, startRoll, receiveHit, useCombat, finishKnockout, resumeKnockout } from "@/lib/combat";
import { playerEmergencyStatus, playerEmergencyRequest, playerEmergencyRespawn } from "@/lib/playerEmergency";
import { MarketPanel } from "@/components/game/MarketUi";
import { nearestMarketStall } from "@/components/world/marketGeo";
import { VIL_PLACES } from "@/components/world/village";
import { michaelGeoReady, buildMichaelCityGeoAsync } from "@/components/world/michaelCityGeo";
import { michaelRidePlan, michaelMapPoint, getMichaelLandmark } from "@/components/world/michaelCityLayout";

const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
function webglAvailable(){if(typeof window==="undefined")return true;try{const c=document.createElement("canvas");return !!(c.getContext("webgl2")||c.getContext("webgl"));}catch{return false;}}
class CanvasGuard extends Component<{onFail:(e:Error)=>void;children:ReactNode},{failed:boolean}>{override state={failed:false};static getDerivedStateFromError(){return{failed:true}}override componentDidCatch(e:Error){this.props.onFail(e);}override render(){return this.state.failed?<div className="absolute inset-0 z-40 grid place-items-center bg-[#0f2a24] text-sm font-bold text-white">Reloading the city…</div>:this.props.children;}}
class MapErrorBoundary extends Component<{fallback:ReactNode;children:ReactNode},{failed:boolean}>{override state={failed:false};static getDerivedStateFromError(){return{failed:true}}override render(){return this.state.failed?this.props.fallback:this.props.children;}}

function DPad({onMove}:{onMove:(x:number,z:number)=>void}){return <div className="pointer-events-auto grid grid-cols-3 gap-1.5 rounded-2xl bg-white/92 p-1.5 shadow-xl ring-1 ring-black/5"><span/><button type="button" onClick={()=>onMove(0,-2.8)} className="grid h-10 w-10 place-items-center rounded-xl bg-[#ebf1ee] text-[#1d2d2d]"><ArrowUp size={18}/></button><span/><button type="button" onClick={()=>onMove(-2.8,0)} className="grid h-10 w-10 place-items-center rounded-xl bg-[#ebf1ee] text-[#1d2d2d]"><ArrowLeft size={18}/></button><button type="button" onClick={()=>onMove(0,0)} className="grid h-10 w-10 place-items-center rounded-xl bg-[#ebf1ee] text-[#1d2d2d]"><Compass size={17}/></button><button type="button" onClick={()=>onMove(2.8,0)} className="grid h-10 w-10 place-items-center rounded-xl bg-[#ebf1ee] text-[#1d2d2d]"><ArrowRight size={18}/></button><span/><button type="button" onClick={()=>onMove(0,2.8)} className="grid h-10 w-10 place-items-center rounded-xl bg-[#ebf1ee] text-[#1d2d2d]"><ArrowDown size={18}/></button><span/></div>}

/** On-screen thumb stick: up/down walks or drives, left/right turns. Writes straight into moveInput. */
function Joystick(){
  const base=useRef<HTMLDivElement>(null);
  const[knob,setKnob]=useState<[number,number]>([0,0]);
  const radius=()=>Math.max(34,(base.current?.clientWidth??92)*.38);
  const set=(e:RPointerEvent)=>{const r=base.current!.getBoundingClientRect(),R=radius();let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);const d=Math.hypot(dx,dy);if(d>R){dx*=R/d;dy*=R/d;}setKnob([dx,dy]);moveInput.fwd=Math.abs(dy)<8?0:-dy/R;moveInput.turn=Math.abs(dx)<8?0:dx/R;};
  const end=()=>{setKnob([0,0]);moveInput.fwd=0;moveInput.turn=0;};
  useEffect(()=>{const up=()=>end();window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);window.addEventListener('blur',up);return()=>{window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);window.removeEventListener('blur',up);end();};},[]);// eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={base} className="pointer-events-auto relative h-[92px] w-[92px] touch-none select-none rounded-full border-2 border-white/70 bg-black/25 shadow-xl backdrop-blur"
    onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);set(e);}} onPointerMove={e=>{if(e.buttons||e.pressure>0)set(e);}} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onPointerLeave={e=>{if(!e.buttons)end();}}>
    <span className="absolute left-1/2 top-1.5 -translate-x-1/2 text-[10px] font-black text-white/80">▲</span><span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[10px] font-black text-white/80">▼</span>
    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] font-black text-white/80">◀</span><span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-black text-white/80">▶</span>
    <div className="absolute left-1/2 top-1/2 h-9 w-9 rounded-full border-2 border-white bg-white/90 shadow-lg" style={{transform:`translate(calc(-50% + ${knob[0]}px), calc(-50% + ${knob[1]}px))`}}/>
  </div>;
}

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
const ENTERABLE=/\b(house|home|shop|market|bank|hospital|clinic|school|clubhouse|nightclub|club|office|apartment|studio|hotel|mall|church|mosque|gym|fitness|library|restaurant|salon|bar|stadium|arena|pitch|police|station|university|campus|college|polytechnic|lounge|court|efcc|pharmacy|cinema|casino|park|promenade|garage|cafe|eatery)\b/;
export function isEnterableLocation(location:Location|null){
  if(!location)return false;
  if(String(location.city_id??"")==="michael_city"){
    const name=String(location.name??"").toLowerCase();
    return !/roundabout|(?<!oasis )island|beach|busstop|social grounds|residential area|estates/.test(name);
  }
  const icon=String(location.icon??"").toLowerCase();
  const name=String(location.name??"").toLowerCase();
  return ENTERABLE.test(icon+" "+name);
}

function ThreeMap({player,onPlayerChange,immersive=false,embedded=false,focusLocationId=null,onNearby,onLocations,avatarAnimation}:WorldMapProps){
  const [locations,setLocations]=useState<Location[]>([]);
  const [mkOut,setMkOut]=useState<string|null>(null);
  const [mkStall,setMkStall]=useState<string|null>(null);
  const [nearStall,setNearStall]=useState<{id:string;label:string;dept:string}|null>(null);
  const [selected,setSelected]=useState<Location|null>(null);
  const [region,setRegion]=useState("All");
  const [districtsOpen,setDistrictsOpen]=useState(false);
  const [online,setOnline]=useState(1);
  const [now,setNow]=useState(new Date());
  const [billboards,setBillboards]=useState<Billboard[]>([]);
  const [cameraTarget,setCameraTarget]=useState<[number,number]>([0,0]);
  const [travelTarget,setTravelTarget]=useState<[number,number]>([0,0]);
  const [moving,setMoving]=useState(false);
  const [,bumpChar]=useState(0);useEffect(()=>{const f=()=>bumpChar(n=>n+1);window.addEventListener("lagos-character-changed",f);return()=>window.removeEventListener("lagos-character-changed",f);},[]);
  const [interiorOpen,setInteriorOpen]=useState(false);
  const [doorNear,setDoorNear]=useState<UnitDoor|null>(null);
  const [doorPanel,setDoorPanel]=useState<UnitDoor|null>(null);
  const myUnits=useRef<{building_code:string;slot:number}[]>([]);
  const [myHomeCode,setMyHomeCode]=useState<string|null>(null);
  const [inviteOpen,setInviteOpen]=useState(false);
  const [inviteName,setInviteName]=useState("");
  const [interiorLocation,setInteriorLocation]=useState<Location|null>(null);
  const [traveling,setTraveling]=useState(false);
  const [rideMode,setRideMode]=useState<"danfo"|"uber"|"indrive"|"suv"|"bike"|"walk"|"car"|"pilot">("danfo");
  const [nearby,setNearby]=useState<NearbyPlayer[]>([]);
  const [profile,setProfile]=useState<NearbyPlayer|null>(null);
  const [lite,setLite]=useState(()=>isLiteGraphics());
  const [graphicsRevision,setGraphicsRevision]=useState(0);
  const [pageVisible,setPageVisible]=useState(()=>typeof document==="undefined"||document.visibilityState==="visible");
  const smooth=useSmooth();
  const graphics=getGraphicsProfile();
  void graphicsRevision;
  useEffect(()=>{
    const syncVisibility=()=>setPageVisible(document.visibilityState==="visible");
    const syncGraphics=()=>{setLite(isLiteGraphics());setGraphicsRevision(v=>v+1);};
    document.addEventListener("visibilitychange",syncVisibility);
    window.addEventListener("phone-settings-changed",syncGraphics);
    window.addEventListener("storage",syncGraphics);
    return()=>{
      document.removeEventListener("visibilitychange",syncVisibility);
      window.removeEventListener("phone-settings-changed",syncGraphics);
      window.removeEventListener("storage",syncGraphics);
    };
  },[]);
  // The city is built in small slices with a progress bar, so phones never freeze on start-up.
  const [glKey,setGlKey]=useState(0),glTries=useRef(0);
  const [geoP,setGeoP]=useState(()=>michaelGeoReady()?1:0);
  const [geoErr,setGeoErr]=useState(false);
  useEffect(()=>{if(michaelGeoReady()){setGeoP(1);return;}let alive=true;buildMichaelCityGeoAsync(p=>{if(alive)setGeoP(p);}).then(()=>{if(alive)setGeoP(1);}).catch(()=>{if(alive)setGeoErr(true);});return()=>{alive=false;};},[]);
  // Ground view = third-person behind the character (default); sky view = the old top-down map camera.
  const [viewMode,setViewMode]=useState<"ground"|"sky">("ground");
  const [driving,setDriving]=useState(false);
  const [running,setRunning]=useState(false);
  const [nearDoor,setNearDoor]=useState<string|null>(null);
  // Immersive hides map chrome; it must not force the camera into map mode.
  const mode:"ground"|"sky"=viewMode;
  const controlsRef=useRef<ControlsRef>(null);

  useEffect(()=>{let alive=true;void Promise.all([getLocations(),getLagosBillboards().catch(()=>[])]).then(([rows,boards])=>{if(!alive)return;setBillboards(boards);setLocations(rows);onLocations?.(rows);const activeCity=cityOfLocation(rows.find(l=>String(l.id)===String(player.location_id))??null);const initial=rows.find(l=>String(l.id)===String(player.location_id))??rows.find(l=>String(l.city_id??"michael_city")===activeCity)??null;if(initial){setSelected(initial);const p=locationPoint(initial);setCameraTarget(p);setTravelTarget(p);}else{setSelected(null);} }).catch(()=>{if(alive){setLocations([]);setSelected(null);}});return()=>{alive=false;};},[player.location_id]);
  useEffect(()=>{const t=window.setInterval(()=>setNow(new Date()),30000);return()=>window.clearInterval(t);},[]);
  useEffect(()=>watchOnlinePlayers(player.id,setOnline),[player.id]);
  useEffect(()=>{onNearby?.(nearby);},[nearby]);
  useEffect(()=>{if(!focusLocationId||!locations.length)return;const l=locations.find(x=>String(x.id)===String(focusLocationId));if(l){setSelected(l);const p=locationPoint(l);setCameraTarget(p);controlsRef.current?.target.set(p[0],0,p[1]);controlsRef.current?.update();}},[focusLocationId,locations]);
  useEffect(()=>{
    const respawn=(event:Event)=>{
      const detail=(event as CustomEvent<{locationId?:string}>).detail;
      const hospital=locations.find(l=>detail?.locationId&&String(l.id)===String(detail.locationId))
        ?? locations.find(l=>String(l.icon??"").toLowerCase()==="hospital"||/hospital/i.test(String(l.slug??"")+" "+String(l.name??"")));
      if(!hospital)return;
      const point=locationPoint(hospital);
      moveInput.fwd=0;moveInput.turn=0;moveInput.run=false;
      playerPos.teleport=[point[0],point[1]];
      setSelected(hospital);setInteriorLocation(null);setInteriorOpen(false);
      setDriving(false);setMoving(false);setTraveling(false);setViewMode("ground");
      setCameraTarget(point);setTravelTarget(point);
      controlsRef.current?.target.set(point[0],0,point[1]);controlsRef.current?.update();
      window.dispatchEvent(new CustomEvent("lagos-hospital-respawned",{detail:{locationId:hospital.id,name:hospital.name}}));
      void getMyPlayer().then(updated=>{if(updated)onPlayerChange(updated);}).catch(()=>{});
    };
    window.addEventListener("oasis-hospital-respawn",respawn);
    return()=>window.removeEventListener("oasis-hospital-respawn",respawn);
  },[locations]);
  const current=locations.find((l)=>String(l.id)===String(player.location_id)) ?? null;
  const cityId=cityOfLocation(current);
  const jailed=Boolean(player.jail_until&&new Date(player.jail_until).getTime()>Date.now());
  // Arrests update the player row server-side; refresh the map immediately and keep sentence expiry in sync.
  useEffect(()=>{
    let alive=true;
    const refresh=async()=>{try{const p=await getMyPlayer();if(alive&&p)onPlayerChange(p);}catch{/* transient realtime/network failure */}};
    const ch=supabase.channel("jail-watch:"+player.id).on("postgres_changes",{event:"UPDATE",schema:"public",table:"players",filter:"id=eq."+player.id},()=>{void refresh();}).subscribe();
    const timer=window.setInterval(()=>{void refresh();},5000);
    return()=>{alive=false;window.clearInterval(timer);void supabase.removeChannel(ch);};
  },[player.id,jailed,onPlayerChange]);
  useEffect(()=>{
    if(!jailed||interiorOpen||!locations.length)return;
    const station=locations.find(l=>String(l.slug)==="michael-police-station");
    if(!station||String(player.location_id)!==String(station.id))return;
    setSelected(station);setInteriorLocation(station);setViewMode("ground");setInteriorOpen(true);
    moveInput.fwd=0;moveInput.turn=0;
  },[jailed,player.location_id,locations,interiorOpen]);

  // Keep the existing database presence row fresh as well as broadcasting live scene presence.
  useEffect(()=>{
    if(!player.location_id)return;
    let alive=true;
    const beat=()=>{if(alive)void setLagosPresence(String(player.location_id),true).catch(()=>{});};
    beat();
    const timer=window.setInterval(beat,20000);
    return()=>{alive=false;window.clearInterval(timer);};
  },[player.id,player.location_id]);

  // One live room per city: presence for who is here, broadcast for how they move (see src/lib/liveWorld.ts).
  const selfRef=useRef({player,anim:avatarAnimation});selfRef.current={player,anim:avatarAnimation};
  useEffect(()=>{
    if(!player.id)return;
    const self:LiveSelf={
      id:String(player.id),
      identity:()=>{const q=selfRef.current.player;return{user_id:String(q.id),location_id:String(q.location_id??""),username:q.username,display_name:q.display_name,avatar:q.avatar,gender:q.gender,skin_tone:q.skin_tone,hair_style:q.hair_style,hair_color:q.hair_color,shirt_color:q.shirt_color,outfit_style:q.outfit_style,health:Math.round(Number(q.health??100)),energy:Math.round(Number(q.energy??100)),level:Math.max(1,Math.floor(Number(q.level??1)))} as LiveIdentity;},
      pose:()=>({x:playerPos.x,z:playerPos.z,yaw:playerPos.yaw,sp:Number((playerPos as any).speed??0),drv:Boolean(playerPos.inCar),vm:String((playerPos as any).vehicleModel??""),an:String(combatAnim()??getEmote()??selfRef.current.anim??""),rd:playerPos.rideWith??""}),
    };
    return joinLiveWorld(cityId,self,roster=>setNearby(roster.map(r=>({...r,balance:0,housing_tier:0,title:null,style_rating:0,phone_model:"",vehicle_item_id:null,net_worth:0,online:true} as unknown as NearbyPlayer))));
  },[player.id,cityId]);

  const cityLocations=useMemo(()=>locations.filter(l=>String(l.city_id??"michael_city")===cityId),[locations,cityId]);
  const regions=useMemo(()=>["All",...Array.from(new Set(cityLocations.map((l)=>String(l.region ?? l.zone ?? l.district ?? "Oasis City").trim()).filter(Boolean)))],[cityLocations]);
  useEffect(()=>{setRegion("All");},[cityId]);
  const atSelected=!!selected&&nearDoor===String(selected.id);
  const canEnter=atSelected&&isEnterableLocation(selected);

  const panTo=(l:Location)=>{const p=locationPoint(l);setCameraTarget(p);if(mode==="sky")setTravelTarget(p);controlsRef.current?.target.set(p[0],0,p[1]);controlsRef.current?.update();};
  const selectRegion=(r:string)=>{setRegion(r);const l=(r==="All"?current:cityLocations.find((x)=>String(x.region ?? x.zone ?? x.district ?? "Oasis City")===r)) ?? cityLocations[0];if(l){setSelected(l);panTo(l);}};

  const nudge=(x:number,z:number)=>{const p:[number,number]=[Math.max(-215,Math.min(215,cameraTarget[0]+x)),Math.max(-175,Math.min(175,cameraTarget[1]+z))]; setCameraTarget(p); setTravelTarget(p); controlsRef.current?.target.set(p[0],0,p[1]); controlsRef.current?.update();};
  const zoom=(dir:number)=>{const c=controlsRef.current;if(!c)return;dir<0?c.dollyIn(1.18):c.dollyOut(1.18);c.update();};
  const reset=()=>{if(current)panTo(current);};
  const toggleView=()=>{
    moveInput.fwd=0;moveInput.turn=0;
    if(mode==="ground"){const p:[number,number]=[playerPos.x,playerPos.z];setDriving(false);setCameraTarget(p);setTravelTarget(p);setViewMode("sky");}
    else setViewMode("ground");
  };
  // keyboard driving / walking (WASD or arrows, Shift to run)
  useEffect(()=>{
    if(mode!=="ground"||interiorOpen)return;
    const down=new Set<string>();
    const typing=(e:KeyboardEvent)=>{const t=e.target as HTMLElement|null;return !!t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.isContentEditable);};
    const sync=()=>{const f=(down.has("w")||down.has("arrowup")?1:0)-(down.has("s")||down.has("arrowdown")?1:0),t=(down.has("d")||down.has("arrowright")?1:0)-(down.has("a")||down.has("arrowleft")?1:0);moveInput.fwd=f;moveInput.turn=t;moveInput.run=down.has("shift");};
    const kd=(e:KeyboardEvent)=>{if(typing(e))return;down.add(e.key.toLowerCase());sync();};
    const ku=(e:KeyboardEvent)=>{down.delete(e.key.toLowerCase());sync();};
    window.addEventListener("keydown",kd);window.addEventListener("keyup",ku);
    return()=>{window.removeEventListener("keydown",kd);window.removeEventListener("keyup",ku);moveInput.fwd=0;moveInput.turn=0;moveInput.run=false;};
  },[mode,interiorOpen]);
  useEffect(()=>{moveInput.run=running;},[running]);
  // after a rotation / preview resize the canvas can keep its old size (half the screen blank): re-measure a few times
  useEffect(()=>{
    let t: number[]=[];
    const kick=()=>{t.forEach(window.clearTimeout);t=[80,350,900].map(ms=>window.setTimeout(()=>window.dispatchEvent(new Event("resize")),ms));};
    window.addEventListener("orientationchange",kick);window.visualViewport?.addEventListener("resize",kick);kick();
    return()=>{window.removeEventListener("orientationchange",kick);window.visualViewport?.removeEventListener("resize",kick);t.forEach(window.clearTimeout);};
  },[]);
  // house front doors in Oasis City (estate + residential): show an Enter button when standing at one
  useEffect(()=>{
    if(mode!=="ground"||interiorOpen){setDoorNear(null);return;}
    const t=window.setInterval(()=>{
      const d=playerPos.city==="michael_city"&&!playerPos.inCar?nearestUnitDoor(playerPos.x,playerPos.z,5.2):null;
      setDoorNear(prev=>prev?.code===d?.code?prev:d);
    },350);
    return()=>window.clearInterval(t);
  },[mode,interiorOpen]);
  // which building door (if any) is within reach
  const doors=useMemo(()=>cityLocations.map(l=>({id:String(l.id),p:locationPoint(l) as [number,number]})),[cityLocations]);
  useEffect(()=>{
    if(mode!=="ground"||moving||driving||cityId!=="michael_city"){setNearStall(null);return;}
    const t=window.setInterval(()=>{
      const lm=getMichaelLandmark("michael-market-square"),m=VIL_PLACES.market;
      const s=nearestMarketStall(playerPos.x,playerPos.z,lm?{cx:lm.cx,cz:lm.cz}:null,{cx:(m.x0+m.x1)/2,cz:(m.z0+m.z1)/2});
      setNearStall(p=>(p?.id===s?.id?p:s));
    },350);
    return()=>window.clearInterval(t);
  },[mode,moving,driving,cityId]);
  useEffect(()=>{
    if(moving||driving){setNearDoor(null);return;}
    const t=window.setInterval(()=>{const d=nearestDoor(playerPos.x,playerPos.z,doors,5.5);setNearDoor(d?d.id:null);
      let bn:string|null=null,bd=1e9;for(const dr of doors){const dd=Math.hypot(dr.p[0]-playerPos.x,dr.p[1]-playerPos.z);if(dd<bd){bd=dd;bn=dr.id;}}
      const nm=bn?locations.find(x=>String(x.id)===bn)?.name??null:null;publishHere(placeLabel(nm,bd));},300);
    return()=>window.clearInterval(t);
  },[moving,driving,doors,locations]);
  // Persist the real on-foot arrival as soon as the player walks up to a building.
  // This is independent of ride booking, so the phone, map and multiplayer presence share the same current place.
  const lastPhysicalLocation=useRef<string|null>(null);
  const rideEndedAt=useRef(0),wasMoving=useRef(false);
  useEffect(()=>{if(wasMoving.current&&!moving)rideEndedAt.current=Date.now();wasMoving.current=moving;},[moving]);
  useEffect(()=>{
    const id=nearDoor;
    if(!id||id===String(player.location_id??"")||id===lastPhysicalLocation.current||moving||driving||interiorOpen||Date.now()-rideEndedAt.current<4000)return;
    lastPhysicalLocation.current=id;
    let alive=true;
    void travelWithTransport(id,"walk").then(async()=>{
      if(!alive)return;
      const updated=await getMyPlayer();
      if(updated)onPlayerChange(updated);
    }).catch(()=>{if(lastPhysicalLocation.current===id)lastPhysicalLocation.current=null;});
    return()=>{alive=false;};
  },[nearDoor,player.location_id,moving,driving,interiorOpen]);
  // the phone and other screens can ask for the map or a ride
  useEffect(()=>{
    const book=(e:Event)=>{const d=(e as CustomEvent).detail as {locationId?:string;mode?:"danfo"|"uber"|"indrive"|"suv"|"bike"|"walk"|"car"|"job"|"driver"|"pilot"}|undefined;const l=d?.locationId?cityLocations.find(x=>String(x.id)===String(d.locationId)):null;if(!l)return;
      const vm=(d?.mode==="job"?"uber":d?.mode==="driver"?"car":d?.mode??"uber") as typeof rideMode;setSelected(l);setRideMode(vm);window.dispatchEvent(new CustomEvent("lagos-ride-arriving",{detail:{locationId:l.id,mode:vm}}));
      if(d?.mode==="job"){
        setDriving(false);moveInput.fwd=0;moveInput.turn=0;setMoving(true);setTraveling(true);setTravelTarget(locationPoint(l));
        void (async()=>{try{await new Promise(resolve=>window.setTimeout(resolve,10000));await arriveAtPlayerJob(l.id);const updated=await getMyPlayer();if(updated)onPlayerChange(updated);setSelected(updated?(locations.find(x=>String(x.id)===String(updated.location_id))??l):l);if(updated){const target=locations.find(x=>String(x.id)===String(updated.location_id));if(target)panTo(target);}window.dispatchEvent(new CustomEvent("lagos-ride-arrival",{detail:"Arrived at "+l.name}));window.dispatchEvent(new CustomEvent("lagos-job-arrived",{detail:{locationId:l.id}}));}catch(error){toast.error(error instanceof Error?error.message:"Your work ride failed.");}finally{setDriving(false);setMoving(false);setTraveling(false);}})();
      }else if(d?.mode==="driver"||d?.mode==="pilot"){
        setDriving(false);moveInput.fwd=0;moveInput.turn=0;setMoving(true);setTraveling(true);setTravelTarget(locationPoint(l));
        void (async()=>{try{const began=Date.now();const res=await rp<{message?:string}>(d.mode==="driver"?"staff_chauffeur_travel":"staff_pilot_flight",{_location_id:l.id});
          const dest=locationPoint(l),ms=Math.ceil(michaelRidePlan(Number.isFinite(playerPos.x)?[playerPos.x,playerPos.z]:(current?locationPoint(current):[30,30]),dest as [number,number],d.mode==="pilot"?"pilot":"uber").total*1000)+600;
          await new Promise(resolve=>window.setTimeout(resolve,clamp(ms-(Date.now()-began),0,90000)));
          const updated=await getMyPlayer();if(updated)onPlayerChange(updated);setSelected(updated?(locations.find(x=>x.id===updated.location_id)??l):l);if(updated){const target=locations.find(x=>x.id===updated.location_id);if(target)panTo(target);}
          window.dispatchEvent(new CustomEvent("lagos-ride-arrival",{detail:res?.message??"Arrived at "+l.name}));}catch(error){setTravelTarget(current?locationPoint(current):[0,0]);toast.error(error instanceof Error?error.message:"Trip failed.");}finally{setDriving(false);setMoving(false);setTraveling(false);}})();
      }else if(d?.mode==="walk"||d?.mode==="car"){
        setDriving(false);moveInput.fwd=0;moveInput.turn=0;setMoving(true);setTraveling(true);setTravelTarget(locationPoint(l));
        void (async()=>{try{const result=await travelWithTransport(l.id,d.mode as "walk"|"car");await new Promise(resolve=>window.setTimeout(resolve,Math.min(40000,Math.max(0,Number(result.eta_seconds??0)*1000))));const updated=await getMyPlayer();if(updated)onPlayerChange(updated);setSelected(updated?(locations.find(x=>x.id===updated.location_id)??l):l);if(updated){const target=locations.find(x=>x.id===updated.location_id);if(target)panTo(target);}window.dispatchEvent(new CustomEvent("lagos-ride-arrival",{detail:"Arrived at "+l.name}));}catch(error){toast.error(error instanceof Error?error.message:"Trip failed.");}finally{setDriving(false);setMoving(false);setTraveling(false);}})();
      }else{setRideMode(d?.mode??"uber");void travel(l,d?.mode??"uber");}
    };
    window.addEventListener("lagos-book-ride",book);return()=>window.removeEventListener("lagos-book-ride",book);
  });

  useEffect(()=>{if(cityId!=="michael_city")return;let on=true;void unitDues().then(d=>{if(!on)return;myUnits.current=d;setMyHomeCode(d[0]?.building_code??null);}).catch(()=>{});return()=>{on=false;};},[doorPanel,interiorOpen,cityId]);
  // "Ride home": a car takes the player to their own house's front door; they still have to walk up and go in.
  useEffect(()=>{
    const ride=(e:Event)=>{
      const code=String((e as CustomEvent).detail?.code??"");const d=unitDoors().find(x=>x.code===code);if(!d||moving)return;
      const dest:[number,number]=[d.x,d.z];
      setDriving(false);moveInput.fwd=0;moveInput.turn=0;setMoving(true);setTraveling(true);setRideMode("uber");setTravelTarget(dest);
      window.dispatchEvent(new CustomEvent("lagos-ride-arriving",{detail:{locationId:code,mode:"uber"}}));
      const from:[number,number]=Number.isFinite(playerPos.x)?[playerPos.x,playerPos.z]:[30,30];
      const ms=Math.ceil(michaelRidePlan(from,dest,"uber").total*1000)+600;
      window.setTimeout(()=>{playerPos.teleport=dest;setCameraTarget(dest);setMoving(false);setTraveling(false);window.dispatchEvent(new CustomEvent("lagos-ride-arrival",{detail:"Your ride dropped you at "+d.label+". Walk up to the door to go in."}));},Math.min(90000,ms));
    };
    window.addEventListener("lagos-ride-to-door",ride);return()=>window.removeEventListener("lagos-ride-to-door",ride);
  });
  useEffect(()=>{
    const tp=(e:Event)=>{const id=String((e as CustomEvent).detail?.locationId??"");const l=cityLocations.find(x=>String(x.id)===id)??locations.find(x=>String(x.id)===id);if(!l)return;const p=locationPoint(l) as [number,number];moveInput.fwd=0;moveInput.turn=0;playerPos.teleport=[p[0],p[1]];setTravelTarget([p[0],p[1]]);setCameraTarget([p[0],p[1]]);setSelected(l);};
    window.addEventListener("lagos-teleport-location",tp);return()=>window.removeEventListener("lagos-teleport-location",tp);
  });
  // "Travel" always travels when the selected place is not where the player is.
  const travel=async(target:Location|null=selected,rideBy:"danfo"|"uber"|"indrive"|"suv"|"bike"|"walk"|"car"=rideMode)=>{
    if(!target||target.id===player.location_id||moving||player.is_banned||player.is_frozen) return;
    if(String(target.city_id??"michael_city")!==cityId){toast.info("Use the Airport, Transit Hub or Train Station to book travel between cities.");return;}
    const selected=target,rideMode=rideBy==="walk"||rideBy==="car"?"uber":rideBy;
    setDriving(false);moveInput.fwd=0;moveInput.turn=0;
    setMoving(true); setTraveling(true);
    try {
      const dest=locationPoint(selected),began=Date.now(); setTravelTarget(dest);
      const ride=await travelHustle(selected.id,rideMode);
      // The car comes to your door, you get in, it drives to the destination and you get out: wait for all of it.
      const rideMs=Math.ceil((cityId==="michael_city"?michaelRidePlan(Number.isFinite(playerPos.x)?[playerPos.x,playerPos.z]:(current?locationPoint(current):[30,30]),dest,rideMode).total:tripSeconds(current?locationPoint(current):[30,30],dest,rideMode))*1000)+600;
      await new Promise(resolve=>window.setTimeout(resolve,clamp(rideMs-(Date.now()-began),0,90000)));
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
  // Already standing at the door (walked there): register arrival for free, then go in.
  const enterHere = async (location: Location) => {
    try {
      if(location.id!==player.location_id){ await travelWithTransport(String(location.id),"walk"); const updated=await getMyPlayer(); if(updated)onPlayerChange(updated); }
      setSelected(location); setInteriorLocation(location); setInteriorOpen(true);
    } catch(error){ toast.error(error instanceof Error?error.message:"Could not enter."); }
  };

  // Leaving an interior puts the player back at that building's door (or where they stood when they went in)
  const wasInterior=useRef(false),entryPos=useRef<[number,number]|null>(null);
  useEffect(()=>{
    if(interiorOpen){if(!wasInterior.current)entryPos.current=[playerPos.x,playerPos.z];wasInterior.current=true;return;}
    if(!wasInterior.current)return;
    wasInterior.current=false;
    const slug=String((interiorLocation as any)?.slug??"");
    const lm=getMichaelLandmark(slug);
    const um=/^unit-(.+)-\d+$/.exec(slug);
    const ud=um?unitDoors().find(d=>d.code===um[1]):null;
    const p:[number,number]|null=lm?[lm.door[0],lm.door[1]]:ud?[ud.x,ud.z]:(interiorLocation&&cityId==="michael_city"?(locationPoint(interiorLocation) as [number,number]):null)??entryPos.current;
    if(p){
      const go=()=>{moveInput.fwd=0;moveInput.turn=0;playerPos.teleport=[p[0],p[1]];setTravelTarget([p[0],p[1]]);setCameraTarget([p[0],p[1]]);};
      go();
      // re-assert once the scene has settled so a late refresh of the player row cannot drag them elsewhere
      const t=window.setTimeout(go,350);return()=>window.clearTimeout(t);
    }
    return undefined;
  },[interiorOpen]);// eslint-disable-line react-hooks/exhaustive-deps
  // Remember where the player is, and put them back there (outside, inside a building or at home) next time they open the game.
  const lsLast=useRef("");
  useEffect(()=>{
    LAST_SEEN.interior=interiorOpen?String((interiorLocation as any)?.slug??""):"";
    const save=()=>{if(!LAST_SEEN.restored)return;const k=[Math.round(playerPos.x*2),Math.round(playerPos.z*2),LAST_SEEN.interior,LAST_SEEN.inHome].join("|");if(k===lsLast.current)return;lsLast.current=k;void saveLastSeen(cityId,playerPos.x,playerPos.z,LAST_SEEN.interior,LAST_SEEN.inHome);};
    const t=window.setInterval(save,6000),hide=()=>{if(document.visibilityState==="hidden")save();};
    document.addEventListener("visibilitychange",hide);window.addEventListener("pagehide",save);
    return()=>{window.clearInterval(t);document.removeEventListener("visibilitychange",hide);window.removeEventListener("pagehide",save);};
  },[interiorOpen,interiorLocation,cityId]);// eslint-disable-line react-hooks/exhaustive-deps
  const restoredRef=useRef(false);
  useEffect(()=>{
    if(restoredRef.current||!locations.length)return;restoredRef.current=true;
    let alive=true;
    void getLastSeen().then(ls=>{
      if(!alive){return;}
      if(!ls||ls.city!==cityId){LAST_SEEN.restored=true;return;}
      window.setTimeout(()=>{
        if(!alive)return;
        playerPos.teleport=[ls.x,ls.z];setTravelTarget([ls.x,ls.z]);setCameraTarget([ls.x,ls.z]);
        if(ls.in_home)window.dispatchEvent(new CustomEvent("lagos-open-home"));
        else if(ls.interior){const l=locations.find(x=>String((x as any).slug)===ls.interior);if(l&&isEnterableLocation(l)){setSelected(l);setInteriorLocation(l);setInteriorOpen(true);}}
        window.setTimeout(()=>{LAST_SEEN.restored=true;},1500);
      },1600);
    });
    return()=>{alive=false;};
  },[locations.length]);// eslint-disable-line react-hooks/exhaustive-deps
  // after boarding a coach the player steps out inside the destination stand
  useEffect(()=>{const arrived=(e:Event)=>{const id=(e as CustomEvent).detail?.locationId;const l=id?locations.find(x=>String(x.id)===String(id)):null;void getMyPlayer().then(p=>{if(p)onPlayerChange(p);if(!l)return;setSelected(l);setInteriorLocation(l);setInteriorOpen(true);panTo(l);window.dispatchEvent(new CustomEvent("lagos-ride-arrival",{detail:"Arrived at "+l.name}));});};window.addEventListener("lagos-bus-arrived",arrived);return()=>window.removeEventListener("lagos-bus-arrived",arrived);});
  useEffect(()=>{const r=()=>{void getMyPlayer().then(p=>{if(p)onPlayerChange(p);});};window.addEventListener("lagos-refresh-player",r);return()=>window.removeEventListener("lagos-refresh-player",r);});
  // while a work shift runs the player is inside the workplace, not standing outside it
  useEffect(()=>{
    const open=(e?:Event)=>{const id=(e as CustomEvent|undefined)?.detail?.locationId;const target=(id?locations.find(x=>String(x.id)===String(id)):null)??current;if(target&&isEnterableLocation(target)){setInteriorLocation(target);setInteriorOpen(true);}};
    const close=()=>setInteriorOpen(false);
    window.addEventListener("lagos-open-interior",open);window.addEventListener("lagos-close-interior",close);
    return()=>{window.removeEventListener("lagos-open-interior",open);window.removeEventListener("lagos-close-interior",close);};
  });

  const handleAction = async () => {
    if (!selected) return;
    if (atSelected) {
      if (isEnterableLocation(selected)) void enterHere(selected);
      else toast.info("You are already at "+selected.name+".");
      return;
    }
    await travel();
  };

  const mood=Number(player.happiness ?? player.mood ?? 92), time=now.toLocaleTimeString("en-NG",{timeZone:"Africa/Lagos",hour:"numeric",minute:"2-digit"});
  const primaryLabel=traveling?"Travel in progress...":!selected?"Select a place":atSelected?(canEnter?"Enter Building":"You are here"):"Travel to destination";
  // When embedded in /game the nav bar sits at the bottom, so keep controls clear of it.
  const bottomPad=embedded?"pb-[calc(5.5rem+env(safe-area-inset-bottom))]":"pb-[calc(1rem+env(safe-area-inset-bottom))]";

  return <div className={"landscape-game-shell fixed inset-0 overflow-hidden bg-[#dfeadf] text-[#18352f] "+(immersive?"z-0":"z-10")}>
    {geoP<1&&<div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-[#0f2a24] text-white"><div className="text-lg font-bold tracking-wide">OASIS CITY</div><div className="h-2 w-56 overflow-hidden rounded-full bg-white/15"><div className="h-full bg-emerald-400 transition-all" style={{width:Math.round(geoP*100)+"%"}}/></div><div className="text-xs opacity-80">{geoErr?"Could not build the city. Reload the page.":"Building the city… "+Math.round(geoP*100)+"%"}</div></div>}
    {geoP>=1&&<CanvasGuard key={"g"+glKey} onFail={e=>{console.warn("City view crashed, restarting it.",e);if(glTries.current++<3)window.setTimeout(()=>setGlKey(k=>k+1),600);}}><Canvas onCreated={({gl})=>{gl.domElement.addEventListener("webglcontextlost",ev=>{ev.preventDefault();window.setTimeout(()=>setGlKey(k=>k+1),500);});}} style={{position:"absolute",inset:0,width:"100%",height:"100%"}} camera={{fov:45,near:.2,far:1400,position:[70,60,70]}} dpr={smooth?[.8,.8]:graphics.dpr} frameloop={interiorOpen||!pageVisible?"never":"always"} shadows={graphics.shadows&&!lite} gl={{antialias:graphics.antialias&&!lite,powerPreference:"high-performance",stencil:false,depth:true,preserveDrawingBuffer:false}}>
      {lite&&!smooth&&<FpsGuard slow={36} onSlow={()=>setSmooth(true)}/>}
      {!lite&&<FpsGuard onSlow={()=>{setLite(true);try{const m=JSON.parse(window.localStorage.getItem("phoneSettings")||"{}").graphics;if(!m||m==="auto")window.localStorage.setItem("graphicsQuality","lite");}catch{/* ignore */}}}/>}
      <CityScene locations={locations} player={player} selected={selected} onSelect={(location) => { if(immersive)return; try{const q=locationPoint(location);markSpot(String(location.name),q[0],q[1],String(location.city_id??"michael_city"));setNav(String(location.name),q[0],q[1],String(location.city_id??"michael_city"));}catch{/* optional */} setSelected(location); panTo(location); }} moving={moving} travelTarget={travelTarget} controlsRef={controlsRef} cameraTarget={cameraTarget} billboards={billboards} nearby={nearby} viewMode={mode} driving={driving} onPlayerSelect={setProfile} lite={lite} {...(avatarAnimation===undefined?{}:{avatarAnimation})} rideMode={moving?rideMode:null}/>
      <OrbitControls ref={controlsRef} enabled={mode==="sky"} enableRotate enablePan enableZoom enableDamping dampingFactor={.075} minDistance={10} maxDistance={420} minPolarAngle={Math.PI/12} maxPolarAngle={Math.PI/2.02} target={[0,0,0]} />
    </Canvas></CanvasGuard>}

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
        
      </div>
    </div>}

    {!immersive && <div className={"pointer-events-none absolute left-4 z-40 rounded-xl border border-white/25 bg-[#071a22]/85 px-3 py-2 text-white shadow-xl backdrop-blur-xl "+(embedded?"top-[64px]":"top-[74px]")}>
      <b className="block text-[11px] font-black tracking-wider">OASIS CITY</b>
      <span className="text-[8px] font-semibold text-amber-200">Live · Work · Play · Thrive</span>
    </div>}
    {!immersive && <div className="absolute left-3 top-[calc(.45rem+env(safe-area-inset-top))] z-50">
      <button type="button" onClick={()=>setDistrictsOpen(v=>!v)} className="rounded-xl border border-white/25 bg-[#071a22]/90 px-3 py-2 text-[10px] font-black text-white shadow-xl backdrop-blur">☰ Districts · {region} {districtsOpen?"▲":"▼"}</button>
      {districtsOpen&&<div className="mt-1 max-h-[55vh] w-44 overflow-y-auto rounded-xl border border-white/15 bg-[#071a22]/95 p-1.5 shadow-2xl backdrop-blur-xl">
       {regions.map(item=><button key={item} type="button" onClick={()=>{selectRegion(item);setDistrictsOpen(false);}} className={"block w-full rounded-lg px-2.5 py-2 text-left text-[10px] font-bold "+(region===item?"bg-emerald-400 text-[#092018]":"text-white/85 hover:bg-white/10")}>{item}</button>)}
      </div>}
    </div>}

    {mode==="ground"&&<CombatOverlay/>}
    {mode==="ground"&&<div className="pointer-events-none absolute inset-0 z-30" style={{background:"radial-gradient(ellipse at center, transparent 58%, rgba(0,0,0,.38) 100%)"}}/>}
    {(!immersive || mode==="ground") && <div className={"game-world-joystick pointer-events-none absolute left-9 z-50 sm:left-10 "+(embedded?"bottom-[calc(.5rem+env(safe-area-inset-bottom))]":"bottom-5")}>
      <div className="pointer-events-auto"><Joystick/></div>
    </div>}

    {(!immersive || mode==="ground") && <div className={"game-world-actions absolute right-3 z-50 flex flex-col items-end gap-1.5 "+(embedded?"bottom-[calc(14rem+env(safe-area-inset-bottom))]":"bottom-5")}>
      {mode==="ground"?<>
        {/* right-hand thumb cluster: services on top, movement in the middle, drive + punch at the bottom */}
        {cityId==="michael_city"&&<div className="flex items-center gap-1.5"><DeliveryButton/><MissionsButton/></div>}
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={()=>setRunning(r=>!r)} aria-label="Toggle run" className={"grid h-9 w-9 place-items-center rounded-full border shadow-xl "+(running?"border-emerald-700 bg-emerald-800 text-white":"border-white bg-white/95 text-[#1d3935]")}>{driving?<Gauge size={17}/>:<Footprints size={17}/>}</button>
          {!driving&&<><button type="button" aria-label="Jump" onPointerDown={e=>{e.preventDefault();startJump();}} className="grid h-9 w-9 place-items-center rounded-full border border-white bg-white/95 text-[11px] font-black text-[#1d3935] shadow-xl active:scale-95">⤒</button><button type="button" aria-label="Roll" onPointerDown={e=>{e.preventDefault();startRoll();}} className="grid h-9 w-9 place-items-center rounded-full border border-white bg-white/95 text-[11px] font-black text-[#1d3935] shadow-xl active:scale-95">↻</button></>}
        </div>
        <div className="flex items-end gap-2">
          <button type="button" disabled={moving} onClick={()=>{moveInput.fwd=0;moveInput.turn=0;setDriving(d=>!d);}} className="flex h-9 items-center gap-1 rounded-full border border-white bg-white/95 px-3 text-[11px] font-black text-[#1d3935] shadow-xl disabled:opacity-50">{driving?<><LogOut size={15}/>Get out</>:<><CarFront size={15}/>Drive</>}</button>
          {!driving&&<PunchButton/>}
        </div>
      </>:<>
        <button type="button" onClick={reset} className="grid h-9 w-9 place-items-center rounded-full border border-white bg-white/95 text-[#1d3935] shadow-xl"><RotateCcw size={17} /></button>
        <div className="overflow-hidden rounded-full border border-white bg-white/95 shadow-xl">
          <button type="button" onClick={()=>zoom(1)} className="grid h-9 w-9 place-items-center text-[#1d3935]"><Plus size={16} /></button>
          <div className="mx-3 border-t border-black/10" />
          <button type="button" onClick={()=>zoom(-1)} className="grid h-9 w-9 place-items-center text-[#1d3935]"><Minus size={16} /></button>
        </div>
      </>}
    </div>}

    {<button type="button" onClick={toggleView} aria-label={mode==="ground"?"View from above":"Back to behind-the-character view"} className={"absolute z-40 grid h-9 w-9 place-items-center rounded-full border-2 border-white bg-white/95 text-[#1d3935] shadow-xl "+(embedded?"top-[14px]":"top-[24px]")} style={{right:"calc(12px + var(--mm,156px) + 8px)"}}>
      {mode==="ground"?<Eye size={17}/>:<Footprints size={17}/>}
    </button>}

    {<NavHud/>}
    {mode==="ground" && <RidePanel me={String(player.id)} name={String((player as any).display_name||player.username||"A player")} driving={driving} nearby={nearby}/>}
    {<MiniMap {...(embedded===undefined?{}:{embedded})} locations={cityLocations} currentId={player.location_id?String(player.location_id):null} selectedId={selected?String(selected.id):null} busy={moving||traveling} rideMode={rideMode==="walk"||rideMode==="car"?"uber":rideMode} onRideMode={setRideMode}
      onSelect={(l)=>{setSelected(l);const p=locationPoint(l);setCameraTarget(p);try{setNav(String(l.name),p[0],p[1],String(l.city_id??"michael_city"));}catch{/* optional */}}} onBook={(l,m)=>{setRideMode(m);setSelected(l);void travel(l,m);}}/>}

    {mkOut&&<MarketPanel tab={mkOut} fixed onClose={()=>setMkOut(null)}/>}
    {mkStall&&<MarketPanel tab="shop" stall={mkStall} fixed onClose={()=>setMkStall(null)}/>}
    {mode==="ground" && nearStall && !moving && !driving && !mkStall && <button type="button" onClick={()=>setMkStall(nearStall.id)} className={"absolute left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border-2 border-white bg-[#c9731c] px-5 py-3 text-sm font-black text-white shadow-2xl "+(embedded?"bottom-[calc(21rem+env(safe-area-inset-bottom))]":"bottom-40")}>🛒 {nearStall.dept} · stall {nearStall.id.replace(/^V/,"")} · Browse</button>}
    {mode==="ground" && nearDoor && !moving && !driving && (()=>{const l=locations.find(x=>String(x.id)===nearDoor);if(!l)return null;const here=String(l.id)===String(player.location_id);
      return <button type="button" onClick={()=>{if(isEnterableLocation(l))void enterHere(l);else setSelected(l);}} className={"absolute left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border-2 border-white bg-[#1d3935] px-4 py-2 text-xs font-black text-white shadow-2xl "+"top-[calc(3.4rem+env(safe-area-inset-top))]"}>
        <DoorOpen size={18}/>{isEnterableLocation(l)?"Enter ":here?"At ":""}{isEnterableLocation(l)||here?l.name:l.name+" · tap to travel"}</button>;})()}

    {!immersive && selected && !(mode==="ground"&&(String(selected.id)===String(player.location_id)||nearDoor===String(selected.id))) && <div className={"absolute bottom-0 left-0 right-0 z-50 rounded-t-[2rem] border-t border-white bg-white/96 p-4 shadow-[0_-20px_50px_rgba(42,72,63,.22)] "+bottomPad}>
      <div className="mx-auto max-w-3xl">
        <div className="mb-3 flex items-start gap-3">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-700"><Compass size={21} /></div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-3">
              <h2 className="truncate text-base font-black text-[#162b29]">{selected.name}</h2>
              <button type="button" onClick={()=>setSelected(null)} className="rounded-full p-1 text-[#1d3935]/50"><X size={18} /></button>
            </div>
            <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#1d3935]/65">{selected.description || `Explore this area and continue your day in Oasis City.`}</p>
          </div>
        </div>

        {atSelected&&cityId==="michael_city"&&<div className="mb-2 grid"><VenueServices slug={String(selected.slug)} label="⭐ Things to do here" className="w-full rounded-xl bg-amber-400 px-4 py-3 text-sm font-black text-black shadow-lg"/></div>}
        {atSelected&&cityId==="michael_city"&&/^(michael|village)-market(-square|-admin|-mall|-food)?$/.test(String(selected.slug))&&<div className="mb-2 grid"><button type="button" onClick={()=>setMkOut("shop")} className="w-full rounded-xl bg-[#1d5fb0] px-4 py-3 text-sm font-black text-white shadow-lg">🛒 Open Market Square</button></div>}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={async()=>{ await handleAction(); }} disabled={traveling || player.is_banned || player.is_frozen || !selected} className="rounded-xl bg-[#1d3935] px-4 py-3 text-sm font-black text-white shadow-lg disabled:cursor-not-allowed disabled:opacity-50">
            {primaryLabel}
          </button>
          <button type="button" onClick={()=>{ if (canEnter) void enterHere(selected); else setSelected(null); }} className="rounded-xl border border-[#1d3935]/15 bg-[#edf3f1] px-4 py-3 text-sm font-black text-[#1d3935]">
            {canEnter ? "Open interior" : "Close"}
          </button>
        </div>
      </div>
    </div>}

    {false && !immersive && nearby.length>0&&<div className={"absolute right-3 z-40 max-h-[30vh] w-48 overflow-y-auto overscroll-contain touch-pan-y rounded-2xl border border-white/20 bg-[#10231e]/90 text-white shadow-xl backdrop-blur "+(embedded?"top-[236px]":"top-[246px]")}><div className="flex items-center gap-2 border-b border-white/10 px-3 py-2 text-[10px] font-black"><Users size={14}/> Nearby players · {nearby.length}</div><div className="max-h-[28vh] overflow-y-auto p-2">{nearby.slice(0,12).map(p=><button key={p.user_id} type="button" onClick={()=>setProfile(p)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left"><span className="grid h-7 w-7 place-items-center rounded-full bg-emerald-300/20 text-[10px] font-black">{(p.display_name||p.username||"?").slice(0,1).toUpperCase()}</span><span className="min-w-0 flex-1 truncate text-[10px] font-bold">{p.display_name||p.username}</span><span className={p.online?"h-2 w-2 rounded-full bg-emerald-400":"h-2 w-2 rounded-full bg-white/25"}/></button>)}</div></div>}
    {doorNear&&!doorPanel&&!interiorOpen&&mode==="ground"&&<button type="button" onClick={()=>setDoorPanel(doorNear)} className="absolute bottom-28 left-1/2 z-40 -translate-x-1/2 rounded-full bg-amber-300 px-6 py-3 text-sm font-black text-black shadow-xl">🚪 {doorNear.code===myHomeCode?"Your home · ":"Enter "}{doorNear.label}</button>}
    {doorPanel&&<UnitPanel code={doorPanel.code} label={doorPanel.label} onClose={()=>setDoorPanel(null)} onEnter={slot=>{const mine=myUnits.current.some(u=>u.building_code===doorPanel.code&&u.slot===slot);setDoorPanel(null);if(mine){window.dispatchEvent(new CustomEvent("lagos-open-home"));return;}setInteriorLocation(unitLocation(doorPanel.code,slot,doorPanel.label) as unknown as Location);setInteriorOpen(true);setInviteOpen(false);}}/>}
    {interiorOpen&&String((interiorLocation as any)?.slug??"").startsWith("unit-")&&createPortal(<button type="button" onClick={()=>setInviteOpen(o=>!o)} className="fixed right-3 top-20 z-[210] rounded-full bg-amber-300 px-4 py-2 text-xs font-black text-black shadow-lg">✉️ Invite</button>,document.body)}
    {inviteOpen&&interiorOpen&&createPortal(<div className="fixed right-3 top-32 z-[210] flex w-60 gap-2 rounded-2xl bg-black/85 p-2"><input value={inviteName} onChange={e=>setInviteName(e.target.value)} placeholder="@username" className="min-w-0 flex-1 rounded-lg bg-white/10 px-2 py-2 text-xs text-white outline-none"/><button type="button" onClick={()=>{const m=/^unit-(.+)-(\d)$/.exec(String((interiorLocation as any).slug));if(!m)return;void unitInvite(m[1]!,Number(m[2]),inviteName.trim()).then(r=>{toast.success(r.message);setInviteName("");setInviteOpen(false);}).catch(e=>toast.error((e as Error).message));}} className="rounded-lg bg-amber-300 px-3 text-xs font-black text-black">Send</button></div>,document.body)}
    {interiorOpen && interiorLocation && <EnterableInterior player={player} location={interiorLocation} onExit={()=>{if(jailed){toast.error("You cannot leave the holding cell while serving your sentence.");return;}if(workLock.on){toast.info("You are on shift. Finish or end your shift before leaving work.");return;}setInteriorOpen(false);}} />}
    {profile && <div className="absolute inset-0 z-[80] grid place-items-center bg-black/55 p-4" onClick={()=>setProfile(null)}><section onClick={e=>e.stopPropagation()} className="w-full max-w-xs rounded-3xl border border-white/15 bg-[#10231e] p-5 text-white shadow-2xl"><button onClick={()=>setProfile(null)} className="float-right rounded-full bg-white/10 px-2 py-1 text-xs">✕</button><div className="mb-3 grid h-16 w-16 place-items-center rounded-2xl bg-emerald-300/15 text-2xl">👤</div><h3 className="text-lg font-black">{profile.display_name||profile.username}</h3><p className="text-xs text-white/50">@{profile.username}</p><div className="mt-4 grid grid-cols-2 gap-2 text-xs"><div className="rounded-xl bg-white/5 p-3"><span className="text-white/40">Housing tier</span><b className="mt-1 block">{profile.housing_tier??1}</b></div><div className="rounded-xl bg-white/5 p-3"><span className="text-white/40">Status</span><b className="mt-1 block">{profile.online?"Online":"Offline"}</b></div><div className="col-span-2 rounded-xl bg-white/5 p-3"><span className="text-white/40">Title</span><b className="mt-1 block">{profile.title||"Lagos resident"}</b></div></div></section></div>}
  </div>;
}

/** Distance left to the marked place (route drawn on the maps and in the world). */
function NavHud(){
  const nav=useNav();
  useEffect(()=>{const t=window.setInterval(tickNav,500);return()=>window.clearInterval(t);},[]);
  if(!nav)return null;
  return <div className="pointer-events-auto absolute z-40 flex items-center gap-2 rounded-xl border border-amber-300/60 bg-[#10141a]/88 px-2.5 py-1.5 text-white shadow-xl backdrop-blur" style={{right:"calc(.75rem)",top:"calc(.45rem + 156px + .75rem + env(safe-area-inset-top))",maxWidth:240}}>
    <svg width="18" height="18" viewBox="0 0 38 38" className="shrink-0"><path d="M19 2 L36 19 L19 36 L2 19 Z" fill="#ffd21f" stroke="#1b1500" strokeWidth="2"/></svg>
    <div className="min-w-0 leading-tight"><div className="truncate text-[10px] font-bold text-amber-200">{nav.name}</div><div className="text-sm font-black tabular-nums">{fmtDist(nav.dist)} <span className="text-[10px] font-semibold text-white/60">left</span></div></div>
    <button type="button" aria-label="Stop navigation" onClick={clearNav} className="ml-1 grid h-6 w-6 place-items-center rounded-full bg-white/15 text-xs font-black">✕</button>
  </div>;
}

/** Ride sharing: a driver invites players standing nearby; an invited player taps Join and sits in the car until they get out. */
function RidePanel({me,name,driving,nearby}:{me:string;name:string;driving:boolean;nearby:NearbyPlayer[]}){
  const[,bump]=useState(0),[inv,setInv]=useState<{from:string;name:string;at:number}|null>(null),[riders,setRiders]=useState<Record<string,string>>({}),[sent,setSent]=useState<Record<string,number>>({});
  useEffect(()=>onRide(m=>{
    if(m.type==="invite")setInv({from:m.from,name:m.name??"A player",at:Date.now()});
    if(m.type==="accept"){setRiders(r=>({...r,[m.from]:m.name??"Passenger"}));toast.success((m.name??"A player")+" got in your car");}
    if(m.type==="leave"){setRiders(r=>{const n={...r};delete n[m.from];return n;});}
    if(m.type==="decline")toast.info((m.name??"A player")+" declined the ride");
  }),[]);
  useEffect(()=>{const t=window.setInterval(()=>bump(n=>n+1),600);return()=>window.clearInterval(t);},[]);
  useEffect(()=>{if(!driving)setRiders({});},[driving]);
  const riding=playerPos.rideWith,driverName=riding?String((nearby.find(p=>String(p.user_id)===riding) as any)?.display_name??"the driver"):"";
  const near=driving?nearby.filter(p=>{const id=String(p.user_id);if(id===me)return false;const s=sampleRemote(id);return !!s&&s.live&&!s.drv&&!s.rd&&Math.hypot(s.x-playerPos.x,s.z-playerPos.z)<10;}):[];
  const aboard=Object.entries(riders).filter(([id])=>{const s=sampleRemote(id);return s&&s.rd===me;});
  const inviteOk=inv&&Date.now()-inv.at<30000&&!driving&&!riding;
  const join=()=>{if(!inv)return;const s=sampleRemote(inv.from);if(!s||!s.drv||Math.hypot(s.x-playerPos.x,s.z-playerPos.z)>40){toast.error("That car has moved on");setInv(null);return;}moveInput.fwd=0;moveInput.turn=0;playerPos.rideWith=inv.from;sendRide({type:"accept",from:me,to:inv.from,name});setInv(null);};
  const out=()=>{const d=playerPos.rideWith;playerPos.rideWith=null;if(d)sendRide({type:"leave",from:me,to:d,name});bump(n=>n+1);};
  if(!near.length&&!aboard.length&&!inviteOk&&!riding)return null;
  return <div className="pointer-events-auto absolute left-3 z-50 w-[min(260px,36vw)] space-y-1.5 rounded-2xl border border-white/20 bg-[#10141a]/92 p-2.5 text-white shadow-2xl backdrop-blur" style={{bottom:"9.5rem"}}>
    {riding&&<div className="flex items-center gap-2 text-xs font-bold"><span className="flex-1">🚗 Riding with {driverName}</span><button type="button" onClick={out} className="rounded-lg bg-white/15 px-2.5 py-1 font-black">Get out</button></div>}
    {inviteOk&&<div className="space-y-1 text-xs"><div className="font-bold">🚗 {inv!.name} invites you for a ride</div><div className="flex gap-1.5"><button type="button" onClick={join} className="flex-1 rounded-lg bg-emerald-500 px-2 py-1 font-black text-black">Join</button><button type="button" onClick={()=>{sendRide({type:"decline",from:me,to:inv!.from,name});setInv(null);}} className="flex-1 rounded-lg bg-white/15 px-2 py-1 font-black">No thanks</button></div></div>}
    {aboard.length>0&&<div className="text-[11px] font-bold text-emerald-300">Passengers: {aboard.map(([,n])=>n).join(", ")}</div>}
    {near.map(p=>{const id=String(p.user_id),wait=(sent[id]??0)>Date.now()-15000;return <div key={id} className="flex items-center gap-2 text-xs"><span className="flex-1 truncate font-bold">{String((p as any).display_name||p.username)}</span><button type="button" disabled={wait} onClick={()=>{sendRide({type:"invite",from:me,to:id,name});setSent(o=>({...o,[id]:Date.now()}));toast.message("Ride invite sent");}} className="rounded-lg bg-amber-400 px-2 py-1 font-black text-black disabled:opacity-50">{wait?"Sent":"Invite"}</button></div>;})}
  </div>;
}

export function WorldMap(props:WorldMapProps){
  const[webgl,setWebgl]=useState(true);
  useEffect(()=>setWebgl(webglAvailable()),[]);
  return webgl?<ThreeMap {...props}/>:<WorldMapFallback player={props.player} onPlayerChange={props.onPlayerChange}/>;
}

export type { Location };

/** Watches the real frame rate. After a warm-up, if the game averages under ~48 fps for a few seconds it drops to Lite graphics (no shadows, 1x pixel ratio, fewer cars/people) so it stays smooth. */
function FpsGuard({onSlow,slow=48}:{onSlow:()=>void;slow?:number}){
 const st=useRef({t:0,n:0,bad:0,warm:0,fired:false});
 useFrame((_,dt)=>{
  const s=st.current;if(s.fired||dt>.5)return;                    // ignore long stalls (tab switch / loading)
  s.warm+=dt;if(s.warm<8)return;
  s.t+=dt;s.n++;
  if(s.t>=2){const fps=s.n/s.t;s.t=0;s.n=0;s.bad=fps<slow?s.bad+1:Math.max(0,s.bad-1);if(s.bad>=3){s.fired=true;onSlow();}}
 });
 return null;
}

/** Fist-fight button (on foot only). Hold-tap to throw jab / cross combos; the hit lands on the player in front of you. */
function PunchButton(){
 useCombat();
 useEffect(()=>{const kd=(e:KeyboardEvent)=>{if(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement)return;if(e.key===" ")startJump();if((e.key==="c"||e.key==="C")&&!(e.target instanceof HTMLInputElement))startRoll();if((e.key==="f"||e.key==="F")&&!(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement))startPunch();};window.addEventListener("keydown",kd);return()=>window.removeEventListener("keydown",kd);},[]);
 return <button type="button" aria-label="Punch" disabled={combat.ko} onPointerDown={e=>{e.preventDefault();startPunch();}} className="grid h-12 w-12 place-items-center rounded-full border-2 border-red-200 bg-red-600/90 text-lg shadow-xl active:scale-95 disabled:opacity-40">👊</button>;
}
/** Health bar, red hit flash and knocked-out screen. Subscribes to hits sent by other players. */
function CombatOverlay(){
 useCombat();
 const [emergency,setEmergency]=useState<any>(null);
 const [busy,setBusy]=useState(false);
 const [clock,setClock]=useState(Date.now());
 useEffect(()=>onHit(m=>receiveHit(m.dmg,playerPos)),[]);
 useEffect(()=>{const rescued=(e:Event)=>{const health=Number((e as CustomEvent).detail?.health??50);finishKnockout(health);setEmergency(null);toast.success("NPC paramedic treatment complete · 50% health restored.");};window.addEventListener("oasis-emergency-rescued",rescued);return()=>window.removeEventListener("oasis-emergency-rescued",rescued);},[]);
 useEffect(()=>{
  let alive=true;
  const poll=async()=>{
   try{
    const s=await playerEmergencyStatus();
    if(!alive)return;
    setEmergency(s?.mine??null);
    if(s?.mine)resumeKnockout();
    // NPC rescue completion is driven by the visible ambulance + paramedic scene in the 3D world.
    // The scene starts treatment after the vehicle reaches the persisted knockout coordinates.

   }catch(e){console.warn("Emergency status unavailable.",e);}
  };
  void poll();const t=window.setInterval(()=>{setClock(Date.now());void poll();},1000);
  return()=>{alive=false;window.clearInterval(t);};
 },[]);
 const act=async(fn:()=>Promise<any>,revive=false)=>{
  setBusy(true);try{const r=await fn();if(revive){finishKnockout(Number(r?.health??25));setEmergency(null);window.dispatchEvent(new CustomEvent("oasis-hospital-respawn",{detail:{locationId:r?.location_id}}));}else{const s=await playerEmergencyStatus();setEmergency(s?.mine??null);}toast.success(r?.message??"Emergency request updated.");}
  catch(e){toast.error((e as Error).message??"Emergency request failed.");}
  finally{setBusy(false);}
 };
 const flash=performance.now()-combat.hurtAt<350,hp=Math.round(combat.hp),remaining=Math.max(0,Number(emergency?.remaining??10));
 const decisionReady=!!emergency&&remaining<=0;
 return <>
  {flash&&<div className="pointer-events-none absolute inset-0 z-40" style={{boxShadow:"inset 0 0 90px 24px rgba(220,30,30,.55)"}}/>}
  {(hp<100||combat.ko)&&<div className="pointer-events-none absolute left-1/2 top-3 z-50 w-40 -translate-x-1/2"><div className="h-2 overflow-hidden rounded-full bg-black/50"><div className="h-full" style={{width:hp+"%",background:hp>50?"#35d07f":hp>25?"#f4b942":"#ef5350"}}/></div></div>}
  {combat.stamina<99&&!combat.ko&&<div className="pointer-events-none absolute left-1/2 top-[18px] z-50 w-40 -translate-x-1/2"><div className="mt-1 h-1 overflow-hidden rounded-full bg-black/40"><div className="h-full" style={{width:combat.stamina+"%",background:combat.tired?"#ef5350":"#7cc4ff"}}/></div></div>}
  {combat.carHp<100&&<div className="pointer-events-none absolute left-1/2 top-8 z-50 w-32 -translate-x-1/2 text-center"><div className="text-[9px] font-black text-white/90" style={{textShadow:"0 0 3px #000"}}>{combat.carHp>0?"CAR DAMAGE":"CAR WRECKED – get out to repair"}</div><div className="h-1.5 overflow-hidden rounded-full bg-black/50"><div className="h-full bg-orange-400" style={{width:combat.carHp+"%"}}/></div></div>}
  {combat.ko&&<div className="pointer-events-none absolute inset-0 z-[120] flex items-end justify-center overflow-y-auto p-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
   <div className="pointer-events-auto max-h-[68vh] w-full max-w-sm overflow-y-auto rounded-3xl border border-rose-300/30 bg-[#101b19]/90 p-4 text-center text-white shadow-2xl backdrop-blur-sm">
    <div className="text-3xl font-black tracking-widest text-rose-400">KNOCKED OUT</div>
    <p className="mt-2 text-sm text-white/75">You are critically injured. Stay down while help is arranged.</p>
    {!emergency?<div className="mt-4 text-xs text-white/60">Connecting to emergency services…</div>:<>
     <div className="mt-4 rounded-2xl bg-white/5 p-3">
      <div className="text-[10px] uppercase tracking-[.2em] text-white/45">{emergency.rescue_type?"Emergency response window":"Medical decision available in"}</div>
      <div className="mt-1 text-4xl font-black tabular-nums text-amber-300">{remaining>0?remaining+"s":"READY"}</div>
      {emergency.rescue_type==="npc"&&<p className="mt-1 text-xs text-emerald-200">{Number(emergency.ambulance_remaining)>0?"NPC ambulance en route · "+emergency.ambulance_remaining+"s":"NPC ambulance has arrived. Treatment in progress…"}</p>}
      {emergency.rescue_type==="ems"&&<p className="mt-1 text-xs text-sky-200">{emergency.responder_name?"Accepted by "+emergency.responder_name:"Waiting for an online hospital emergency worker to accept your call."}</p>}
      {!emergency.rescue_type&&<p className="mt-1 text-xs text-white/55">Emergency options unlock when this countdown ends.</p>}
     </div>
     {decisionReady&&!emergency.rescue_type&&<div className="mt-4 grid gap-2">
      <button disabled={busy} onClick={()=>void act(()=>playerEmergencyRequest("npc"))} className="rounded-xl bg-amber-300 px-4 py-3 text-sm font-black text-[#17221d] disabled:opacity-50">🚑 NPC ambulance · ₦50,000</button>
      <button disabled={busy} onClick={()=>void act(()=>playerEmergencyRequest("ems"))} className="rounded-xl border border-sky-300/40 bg-sky-500/15 px-4 py-3 text-sm font-bold text-sky-100 disabled:opacity-50">Request real EMS worker · ₦35,000 on acceptance</button>
     </div>}
     {decisionReady&&emergency.rescue_type&&<p className="mt-3 text-xs text-white/65">You may keep waiting for medical assistance, or choose to respawn now.</p>}
     {decisionReady&&<button disabled={busy} onClick={()=>void act(playerEmergencyRespawn,true)} className="mt-3 w-full rounded-xl border border-rose-300/40 bg-rose-500/15 px-4 py-3 text-sm font-black text-rose-100 disabled:opacity-50">Die & respawn</button>}
    </>}
   </div>
  </div>}
 </>;
}

/** Street delivery side job: start a drop-off, follow the marked route, get paid on arrival. */
function DeliveryButton(){
 const d=useSyncExternalStore(deliverySubscribe,getDelivery,()=>null);
 useEffect(()=>{if(!d)return;const t=window.setInterval(()=>{checkDelivery().then(p=>{if(p!==null)toast.success("Parcel delivered! +₦"+p.toLocaleString());}).catch(e=>toast.error(String(e?.message??e)));},800);return()=>window.clearInterval(t);},[d]);
 return <button type="button" onClick={()=>{if(d){cancelDelivery();toast("Delivery cancelled");}else{const n=startDelivery();toast("Parcel picked up – deliver to "+n);}}} className="flex h-9 items-center gap-1 rounded-full border border-amber-200 bg-amber-500/95 px-3 text-[11px] font-black text-[#2b1b00] shadow-xl">{d?"✕ Cancel job":"📦 Deliver"}</button>;
}

/** Distance tracker for the walk / drive missions. */
function useDistanceMissions(on:boolean){
 useEffect(()=>{if(!on)return;let lx=playerPos.x,lz=playerPos.z;const t=window.setInterval(()=>{const d=Math.hypot(playerPos.x-lx,playerPos.z-lz);lx=playerPos.x;lz=playerPos.z;if(d>0.2&&d<40)addProgress(playerPos.inCar?"drive":"walk",d);},1000);return()=>window.clearInterval(t);},[on]);
}
/** Missions list: progress bars and one-time cash rewards. */
function MissionsButton(){
 const[open,setOpen]=useState(false),{prog,claimed}=useMissions();
 useDistanceMissions(true);
 useEffect(()=>{void syncClaimed();},[]);
 const ready=MISSIONS.filter(m=>!claimed[m.id]&&prog[m.key]>=m.goal).length;
 return <>
  <button type="button" onClick={()=>setOpen(o=>!o)} className="relative flex h-9 items-center gap-1 rounded-full border border-sky-200 bg-sky-600/95 px-3 text-[11px] font-black text-white shadow-xl">📋 Missions{ready>0&&<span className="ml-1 rounded-full bg-red-500 px-1.5 text-[10px]">{ready}</span>}</button>
  {open&&createPortal(<div className="fixed inset-0 z-[90] grid place-items-center bg-black/50 p-3" onClick={()=>setOpen(false)}><div className="max-h-[88vh] w-full max-w-sm overflow-auto rounded-2xl bg-[#101c1a] p-3 text-white shadow-2xl" onClick={e=>e.stopPropagation()}>
   <div className="mb-2 flex items-center justify-between"><b className="text-sm">Missions</b><button type="button" onClick={()=>setOpen(false)} className="rounded-full bg-white/10 px-2 text-xs">✕</button></div>
   {MISSIONS.map(m=>{const v=Math.min(m.goal,Math.floor(prog[m.key])),done=v>=m.goal,cl=!!claimed[m.id];return <div key={m.id} className="mb-2 rounded-xl bg-white/5 p-2.5"><div className="flex items-center justify-between"><b className="text-xs">{m.title}</b><span className="text-[11px] font-bold text-emerald-300">₦{m.reward.toLocaleString()}</span></div><p className="text-[11px] text-white/70">{m.desc}</p><div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/40"><div className="h-full bg-sky-400" style={{width:(v/m.goal*100)+"%"}}/></div><div className="mt-1 flex items-center justify-between text-[10px] text-white/60"><span>{v}/{m.goal}{m.unit?" "+m.unit:""}</span>{cl?<span className="font-black text-emerald-300">✓ Claimed</span>:<button type="button" disabled={!done} onClick={()=>claimMission(m.id).then(p=>toast.success("Mission complete! +₦"+p.toLocaleString())).catch(e=>toast.error(String(e?.message??e)))} className="rounded-full bg-emerald-500 px-3 py-0.5 text-[10px] font-black text-[#052015] disabled:opacity-30">Claim</button>}</div></div>;})}
  </div></div>,document.body)}
 </>;
}
