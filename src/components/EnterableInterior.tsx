import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getCityNpcs, type Player, type Location } from "@/lib/game";
import * as THREE from "three";
import { ArrowLeft, DoorOpen, MessageCircle, Send, Dumbbell, Trophy, Music2, Play, Check, Clock3 } from "lucide-react";
import { toast } from "sonner";
import { PlayerAvatar3D, avatarUrlFor } from "@/components/game/PlayerAvatar3D";
import { MichaelCityInteriorRoom, michaelInteriorBlocked, michaelInteriorSpots, michaelInteriorStaff } from "@/components/game/MichaelCityInteriorRoom";
import { InteriorRoom, GymRoom, ClubRoom, StadiumRoom, clampInterior, clampStadium } from "@/components/game/InteriorRoom";
import { isLiteGraphics } from "@/lib/graphics";
import { getVenueGroupSessions, startVenueGroupSession, joinVenueGroupSession, completeVenueGroupSession, type VenueGroupSession } from "@/lib/lagosHustle";
import { getVenueGroupKind, animationForVenueGroup, type VenueGroupKind } from "@/lib/venueActivities";

type Guest = { key: string; name: string; x: number; z: number; color: string; gender?: string; hairColor?: string; shirt?: string; animation?: string };

let activeBlocked:((x:number,z:number)=>boolean)|null=null;
const clampForVenue=(kind:VenueGroupKind|null,x:number,z:number,from?:[number,number]):[number,number] =>{
 const c=kind==="football"?clampStadium(x,z):clampInterior(x,z);
 if(!activeBlocked||!from||!activeBlocked(c[0],c[1]))return c;
 const sx:[number,number]=[c[0],from[1]],sz:[number,number]=[from[0],c[1]];
 if(!activeBlocked(sx[0],sx[1]))return sx;
 if(!activeBlocked(sz[0],sz[1]))return sz;
 return from;
};

function Mover({x,z,children}:{x:number;z:number;children:ReactNode}){
 const ref=useRef<THREE.Group>(null);
 useFrame((_,dt)=>{const g=ref.current;if(!g)return;const dx=x-g.position.x,dz=z-g.position.z;g.position.x=THREE.MathUtils.damp(g.position.x,x,7,dt);g.position.z=THREE.MathUtils.damp(g.position.z,z,7,dt);if(Math.hypot(dx,dz)>.12)g.rotation.y=Math.atan2(dx,dz);});
 return <group ref={ref} position={[x,0,z]}>{children}</group>;
}

function InteriorScene({player,guests,npcs,position,onPosition,kind,animation,location}:{player:Player;guests:Guest[];npcs:Guest[];position:[number,number];onPosition:(p:[number,number])=>void;kind:VenueGroupKind|null;animation:string;location:Location}) {
 useEffect(()=>{const key=(e:KeyboardEvent)=>{const target=e.target as HTMLElement|null;if(target&&(["INPUT","TEXTAREA","BUTTON"].includes(target.tagName)||target.isContentEditable))return;const step=.5;let [x,z]=position;if(["ArrowLeft","a","A"].includes(e.key))x-=step;else if(["ArrowRight","d","D"].includes(e.key))x+=step;else if(["ArrowUp","w","W"].includes(e.key))z-=step;else if(["ArrowDown","s","S"].includes(e.key))z+=step;else return;e.preventDefault();onPosition(clampForVenue(kind,x,z,position));};window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key)},[position,onPosition,kind]);
 const floorClick=(x:number,z:number)=>onPosition(clampForVenue(kind,x,z,position));
 return <>
  <ambientLight intensity={1.7}/><directionalLight position={[4,9,5]} intensity={2.4} castShadow/>
  {kind==="football"?<StadiumRoom onFloorClick={floorClick}/>:kind==="gym"?<GymRoom onFloorClick={floorClick}/>:kind==="club"?<ClubRoom onFloorClick={floorClick}/>:String(location.city_id??"")==="michael_city"?<MichaelCityInteriorRoom location={location} onFloorClick={floorClick}/>:<InteriorRoom tier={2} interactive={false} onFloorClick={floorClick}/>}
  <Mover x={position[0]} z={position[1]}><PlayerAvatar3D url={avatarUrlFor(player.gender)} gender={player.gender} name={player.display_name||player.username||"You"} animation={animation} style={{skin:player.skin_tone,hair:player.hair_style,hairColor:player.hair_color,shirt:player.shirt_color||player.avatar,outfit:player.outfit_style}} scale={.85}/></Mover>
  {[...guests,...npcs].map(g=><Mover key={g.key} x={g.x} z={g.z}><PlayerAvatar3D url={avatarUrlFor(g.gender)} {...(g.gender==="male"||g.gender==="female"||g.gender==="woman"?{gender:g.gender}:{})} name={g.name} animation={g.animation||"idle"} style={{...(g.hairColor!==undefined?{hairColor:g.hairColor}:{}),...(g.shirt!==undefined?{shirt:g.shirt}:{})}} scale={.85}/></Mover>)}
  <OrbitControls enablePan={false} minPolarAngle={.45} maxPolarAngle={.95} minDistance={kind==="football"?22:11} maxDistance={kind==="football"?42:22} target={[0,0,0]}/>
 </>;
}

export function EnterableInterior({player,location,onExit}:{player:Player;location:Location;onExit:()=>void}) {
 const startPos:[number,number]=String(location.city_id??"")==="michael_city"?[1.2,6.4]:[0,3];
 const [position,setPosition]=useState<[number,number]>(startPos);
 const positionRef=useRef<[number,number]>(startPos);
 const presenceRef=useRef<any>(null);
 const chatChannelRef=useRef<any>(null);
 positionRef.current=position;
 const [lite]=useState(()=>isLiteGraphics());
 const [guests,setGuests]=useState<Guest[]>([]);
 const [npcs,setNpcs]=useState<Guest[]>([]);
 const [chat,setChat]=useState<{name:string;text:string}[]>([{name:"System",text:"Welcome inside. Walk with WASD, the arrow buttons, or tap the floor."}]);
 const [draft,setDraft]=useState("");
 const [groupSessions,setGroupSessions]=useState<VenueGroupSession[]>([]);
 const [groupBusy,setGroupBusy]=useState(false);
 const [dancing,setDancing]=useState(false);
 const [clock,setClock]=useState(Date.now());
 const roomName=location.name||"Building Interior";
 const groupKind=getVenueGroupKind(location);
 const mySession=groupSessions.find(s=>s.joined)??null;
 const avatarAnimation=mySession?animationForVenueGroup(mySession.kind):(groupKind==="club"&&dancing?"dance":"idle");
 const identity=()=>({name:player.display_name||player.username||"Player",x:positionRef.current[0],z:positionRef.current[1],color:"#e0a34b",gender:player.gender,hairColor:player.hair_color,shirt:player.shirt_color||player.avatar,animation:avatarAnimation});
 const refreshGroupSessions=async()=>{
  if(!groupKind)return;
  const rows=await getVenueGroupSessions(location.id,groupKind);
  setGroupSessions(rows);
 };
 useEffect(()=>{let alive=true;void getCityNpcs(location.id).then(rows=>{if(!alive)return;const spots:[number,number][]=String(location.city_id??"")==="michael_city"?[[-4,6],[4,6],[-9,6],[9,6]]:[[-4,1],[4,1],[-4,-3],[4,-3]];setNpcs(rows.slice(0,4).map((n,i)=>({key:"npc:"+n.id,name:n.name,x:spots[i]![0],z:spots[i]![1],color:"#a77acb",gender:n.gender||"female",hairColor:i%2?"brown":"black",shirt:i%2?"pink":"purple",animation:"idle"})));}).catch(()=>setNpcs([]));return()=>{alive=false;};},[location.id]);
 useEffect(()=>{
  const channel=supabase.channel("interior:"+location.id,{config:{presence:{key:player.id}}});
  presenceRef.current=channel;
  const sync=()=>{const state=channel.presenceState() as Record<string,any[]>;const next:Guest[]=[];Object.entries(state).forEach(([key,rows])=>{if(key===player.id)return;const p=rows[0]||{};next.push({key,name:String(p.name||"Visitor"),x:Number(p.x||0),z:Number(p.z||0),color:String(p.color||"#8a70cf"),gender:p.gender,hairColor:p.hairColor,shirt:p.shirt,animation:String(p.animation||"idle")});});setGuests(next);};
  channel.on("presence",{event:"sync"},sync).subscribe(async status=>{if(status==="SUBSCRIBED")await channel.track(identity());});
  return()=>{presenceRef.current=null;void supabase.removeChannel(channel)};
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[location.id,player.id,player.display_name,player.username]);
 useEffect(()=>{const c=supabase.channel("interior-chat:"+location.id);chatChannelRef.current=c;c.on("broadcast",{event:"message"},({payload})=>setChat(old=>[...old,{name:String(payload.name||"Player"),text:String(payload.text||"")}].slice(-30)));c.subscribe();return()=>{chatChannelRef.current=null;void supabase.removeChannel(c)}},[location.id]);
 useEffect(()=>{void presenceRef.current?.track(identity());// eslint-disable-next-line react-hooks/exhaustive-deps
 },[position,avatarAnimation,player.display_name,player.username]);
 useEffect(()=>{
  if(!groupKind)return;
  let alive=true,loading=false;
  const refresh=async()=>{if(loading)return;loading=true;try{const rows=await getVenueGroupSessions(location.id,groupKind);if(alive)setGroupSessions(rows);}catch(error){if(alive)console.warn("Could not refresh venue group sessions",error);}finally{loading=false;}};
  void refresh();
  const timer=window.setInterval(()=>void refresh(),4000);
  return()=>{alive=false;window.clearInterval(timer)};
 },[location.id,groupKind]);
 useEffect(()=>{if(!groupKind)return;const timer=window.setInterval(()=>setClock(Date.now()),1000);return()=>window.clearInterval(timer)},[groupKind]);
 const send=async()=>{const text=draft.trim().slice(0,240);if(!text)return;setDraft("");setChat(old=>[...old,{name:"You",text}].slice(-30));await chatChannelRef.current?.send({type:"broadcast",event:"message",payload:{name:player.display_name||player.username||"Player",text}});};
 const greet=async(g:Guest)=>{const text="waves at "+g.name+" 👋";setChat(old=>[...old,{name:"System",text:"You waved at "+g.name+"."}].slice(-30));await chatChannelRef.current?.send({type:"broadcast",event:"message",payload:{name:player.display_name||player.username||"Player",text}});};
 const isMichael=String(location.city_id??"")==="michael_city";
 activeBlocked=isMichael?(x:number,z:number)=>michaelInteriorBlocked(location,x,z):null;
 const staff:Guest[]=isMichael?michaelInteriorStaff(location).map((p,i)=>({key:"staff:"+i,name:p.name,x:p.x,z:p.z,color:"#7a8aa0",gender:p.gender,shirt:p.shirt,animation:"idle"})):[];
 const spotsHere=isMichael?michaelInteriorSpots(location):[];
 const nearSpot=spotsHere.find(sp=>Math.hypot(sp.x-position[0],sp.z-position[1])<2.6)??null;
 const useSpot=(sp:{label:string;line:string})=>{setChat(old=>[...old,{name:sp.label,text:sp.line}].slice(-30));void chatChannelRef.current?.send({type:"broadcast",event:"message",payload:{name:player.display_name||player.username||"Player",text:"is at the "+sp.label.toLowerCase()}});};
 const near=guests.filter(g=>Math.hypot(g.x-position[0],g.z-position[1])<2.6);
 const moveBy=(dx:number,dz:number)=>setPosition(([x,z])=>clampForVenue(groupKind,x+dx,z+dz,[x,z]));
 const startGroup=async()=>{if(!groupKind||groupBusy||mySession)return;setGroupBusy(true);try{await startVenueGroupSession(location.id,groupKind);toast.success("Group activity opened. Players inside this venue can join.");await refreshGroupSessions();}catch(error){toast.error(error instanceof Error?error.message:"Could not start the group activity.");}finally{setGroupBusy(false);}};
 const joinGroup=async(id:string)=>{if(groupBusy)return;setGroupBusy(true);try{await joinVenueGroupSession(id);toast.success("You joined the group activity.");await refreshGroupSessions();}catch(error){toast.error(error instanceof Error?error.message:"Could not join this group activity.");}finally{setGroupBusy(false);}};
 const finishGroup=async(id:string)=>{if(groupBusy)return;setGroupBusy(true);try{const result=await completeVenueGroupSession(id);if(result.expired)toast.error("This group session expired before it was completed.");else if(result.already_completed)toast.info("This group session was already completed.");else toast.success("Group activity completed. Eligible players still inside received their rewards.");await refreshGroupSessions();}catch(error){toast.error(error instanceof Error?error.message:"Could not complete this group activity.");}finally{setGroupBusy(false);}};
 const groupTitle=groupKind==="gym"?"Group workout":groupKind==="football"?"Stadium football":"Club social";
 const GroupIcon=groupKind==="gym"?Dumbbell:groupKind==="football"?Trophy:Music2;
 return <div className="fixed inset-0 z-[100] bg-[#101411] text-white">
  <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-3 bg-[#111713]/90 p-3 backdrop-blur-xl"><button onClick={onExit} className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-sm font-bold"><ArrowLeft size={16}/> Exit</button><div className="min-w-0 flex-1 text-center"><b className="block truncate text-sm">{roomName}</b><span className="text-[10px] text-emerald-300">{guests.length+1} player{guests.length===0?"":"s"} inside · Open interior</span></div><span className="rounded-full bg-emerald-400/10 p-2 text-emerald-300"><DoorOpen size={18}/></span></div>
  <div className="absolute inset-0 pt-14"><Canvas shadows={!lite} camera={{position:groupKind==="football"?[22,25,24]:String(location.city_id??"")==="michael_city"?[14,17,18]:[11,13,13],fov:42}} dpr={lite?[1,1]:[1,1.5]}><InteriorScene player={player} guests={guests} npcs={[...npcs,...staff]} position={position} onPosition={setPosition} kind={groupKind} animation={avatarAnimation} location={location}/></Canvas></div>
  {groupKind&&<div className="absolute left-1/2 top-[4.35rem] z-30 w-[min(94vw,390px)] -translate-x-1/2 rounded-2xl border border-emerald-300/20 bg-[#101713]/95 p-2.5 shadow-2xl backdrop-blur-xl">
   <div className="flex items-center justify-between gap-2"><div className="min-w-0"><div className="flex items-center gap-1.5 text-[11px] font-black text-emerald-200"><GroupIcon size={14}/>{groupTitle}</div><p className="mt-0.5 text-[9px] text-white/60">Players in this venue can join the same live session</p></div><button disabled={groupBusy||!!mySession} onClick={()=>void startGroup()} className="shrink-0 rounded-xl bg-emerald-400 px-3 py-2 text-[10px] font-black text-black disabled:opacity-45">{groupBusy?"Please wait":mySession?"Joined":"＋ Start group"}</button></div>
   {mySession&&<div className="mt-2 flex items-center gap-1.5 rounded-lg bg-emerald-400/10 px-2 py-1.5 text-[9px] text-emerald-100"><Check size={12}/><span>You're participating in this session. {Math.max(0,Math.ceil((new Date(mySession.ready_at).getTime()-clock)/1000))>0?"Stay in the venue until it is ready.":"Your group is ready to finish."}</span></div>}
   <div className="mt-2 max-h-28 space-y-1 overflow-y-auto">{groupSessions.length===0?<p className="rounded-lg bg-white/5 px-2 py-2 text-[9px] text-white/55">No open group session yet. Start one to invite players here.</p>:groupSessions.map(session=>{const seconds=Math.max(0,Math.ceil((new Date(session.ready_at).getTime()-clock)/1000));const ready=seconds===0;return <div key={session.session_id} className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-2 py-1.5"><div className="min-w-0"><b className="block truncate text-[10px] text-white/90">{session.host_name||"Player"} · {session.participant_count} player{session.participant_count===1?"":"s"}</b><span className="flex items-center gap-1 text-[9px] text-white/55"><Clock3 size={10}/>{ready?"Ready to finish":"Starts in "+seconds+"s"}</span></div>{session.joined?(ready?<button disabled={groupBusy} onClick={()=>void finishGroup(session.session_id)} className="flex shrink-0 items-center gap-1 rounded-lg bg-amber-300 px-2.5 py-1.5 text-[9px] font-black text-black disabled:opacity-50"><Check size={11}/> Finish</button>:<span className="shrink-0 rounded-lg bg-emerald-400/15 px-2 py-1.5 text-[9px] font-bold text-emerald-200">Joined</span>):ready?<span className="shrink-0 rounded-lg bg-white/5 px-2 py-1.5 text-[9px] text-white/45">Closed</span>:<button disabled={groupBusy||!!mySession} onClick={()=>void joinGroup(session.session_id)} className="shrink-0 rounded-lg bg-white/10 px-2.5 py-1.5 text-[9px] font-bold text-white disabled:opacity-40"><Play size={10} className="mr-1 inline"/>Join</button>}</div>})}</div>
   {groupKind==="club"&&<button onClick={()=>setDancing(v=>!v)} className={"mt-2 w-full rounded-xl px-3 py-2 text-[10px] font-black "+(dancing?"bg-fuchsia-300 text-[#211327]":"bg-fuchsia-500/15 text-fuchsia-100")}>{dancing?"Stop dancing":"♪ Dance on the floor"}</button>}
  </div>}
  {nearSpot&&<button onClick={()=>useSpot(nearSpot)} className="absolute bottom-24 left-1/2 z-30 -translate-x-1/2 rounded-full bg-amber-300 px-4 py-2 text-xs font-black text-[#1d2a24] shadow-xl">{nearSpot.icon} {nearSpot.label}</button>}
  <div className="absolute bottom-4 left-3 z-20 w-[min(300px,70vw)] rounded-2xl border border-white/10 bg-[#111713]/90 p-3 backdrop-blur-xl"><div className="mb-2 flex items-center gap-2 text-xs font-black"><MessageCircle size={14} className="text-emerald-300"/> Nearby conversation</div><div className="max-h-28 space-y-1 overflow-y-auto text-[11px]">{chat.slice(-5).map((m,i)=><p key={i}><b className="text-amber-200">{m.name}:</b> {m.text}</p>)}</div><form onSubmit={e=>{e.preventDefault();void send()}} className="mt-2 flex gap-2"><input value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Say something..." className="min-w-0 flex-1 rounded-xl bg-white/10 px-3 py-2 text-xs outline-none"/><button className="rounded-xl bg-emerald-500 px-3 text-black"><Send size={14}/></button></form>{near.length>0&&<div className="mt-2 flex flex-wrap gap-1">{near.map(g=><button key={g.key} onClick={()=>void greet(g)} className="rounded-full bg-emerald-400/15 px-2 py-1 text-[10px] text-emerald-200">Wave at {g.name}</button>)}</div>}</div>
  <div className="absolute bottom-4 right-3 z-20 flex flex-col items-center gap-1 rounded-2xl border border-white/10 bg-[#111713]/90 p-2 backdrop-blur-xl"><button onClick={()=>moveBy(0,-.8)} className="h-9 w-10 rounded-lg bg-white/10">↑</button><div className="flex gap-1"><button onClick={()=>moveBy(-.8,0)} className="h-9 w-10 rounded-lg bg-white/10">←</button><button onClick={()=>moveBy(0,.8)} className="h-9 w-10 rounded-lg bg-emerald-500/80 text-black">↓</button><button onClick={()=>moveBy(.8,0)} className="h-9 w-10 rounded-lg bg-white/10">→</button></div><span className="mt-1 text-[9px] text-white/65">WASD / arrows</span></div>
 </div>;
}
