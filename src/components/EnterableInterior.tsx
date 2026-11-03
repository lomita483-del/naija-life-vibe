import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Player, Location } from "@/lib/game";
import * as THREE from "three";
import { ArrowLeft, DoorOpen, MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";
import { beginHomeAction, beginWorkShift, beginVenueActivity, completeVenueActivity, hustleAction } from "@/lib/lagosHustle";
import { VenueInteriorRoom, venueKindFromName } from "@/components/game/VenueInteriorRoom";
import { PlayerAvatar3D, avatarUrlFor } from "@/components/game/PlayerAvatar3D";
import { clampInterior } from "@/components/game/InteriorRoom";
import { isLiteGraphics } from "@/lib/graphics";

type Guest = { key: string; name: string; x: number; z: number; color: string; gender?: string; hairColor?: string; shirt?: string };

function Mover({x,z,children}:{x:number;z:number;children:ReactNode}){
 const ref=useRef<THREE.Group>(null);
 useFrame((_,dt)=>{const g=ref.current;if(!g)return;const dx=x-g.position.x,dz=z-g.position.z;g.position.x=THREE.MathUtils.damp(g.position.x,x,7,dt);g.position.z=THREE.MathUtils.damp(g.position.z,z,7,dt);if(Math.hypot(dx,dz)>.12)g.rotation.y=Math.atan2(dx,dz);});
 return <group ref={ref} position={[x,0,z]}>{children}</group>;
}
function InteriorScene({player,guests,position,onPosition,kind,onInteract}:{player:Player;guests:Guest[];position:[number,number];onPosition:(p:[number,number])=>void;kind:ReturnType<typeof venueKindFromName>;onInteract:(id:string,label:string)=>void}) {
 useEffect(()=>{const key=(e:KeyboardEvent)=>{const target=e.target as HTMLElement|null;if(target&&(["INPUT","TEXTAREA","BUTTON"].includes(target.tagName)||target.isContentEditable))return;const step=.5;let [x,z]=position;if(["ArrowLeft","a","A"].includes(e.key))x-=step;else if(["ArrowRight","d","D"].includes(e.key))x+=step;else if(["ArrowUp","w","W"].includes(e.key))z-=step;else if(["ArrowDown","s","S"].includes(e.key))z+=step;else return;e.preventDefault();onPosition(clampInterior(x,z));};window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key)},[position,onPosition]);
 return <>
  <ambientLight intensity={1.7}/><directionalLight position={[4,9,5]} intensity={2.4} castShadow/>
  <VenueInteriorRoom kind={kind} onInteract={onInteract}/><mesh rotation={[-Math.PI/2,0,0]} position={[0,-.09,0]} onClick={e=>{e.stopPropagation();onPosition(clampInterior(e.point.x,e.point.z));}}><planeGeometry args={[18,14]}/><meshBasicMaterial transparent opacity={0}/></mesh>
  <Mover x={position[0]} z={position[1]}><PlayerAvatar3D url={avatarUrlFor(player.gender)} name={player.display_name||player.username||"You"} animation="idle" style={{skin:player.skin_tone,hair:player.hair_style,hairColor:player.hair_color,shirt:player.shirt_color||player.avatar,outfit:player.outfit_style}} scale={.85}/></Mover>
  {guests.map(g=><Mover key={g.key} x={g.x} z={g.z}><PlayerAvatar3D url={avatarUrlFor(g.gender)} name={g.name} animation="idle" style={{hairColor:g.hairColor,shirt:g.shirt}} scale={.85}/></Mover>)}
  <OrbitControls enablePan={false} minPolarAngle={.45} maxPolarAngle={.95} minDistance={11} maxDistance={22} target={[0,0,0]}/>
 </>;
}
export function EnterableInterior({player,location,onExit}:{player:Player;location:Location;onExit:()=>void}) {
 const [position,setPosition]=useState<[number,number]>([0,3]);
 const positionRef=useRef<[number,number]>([0,3]);
 const presenceRef=useRef<any>(null);
 const chatChannelRef=useRef<any>(null);
 positionRef.current=position;
 const [lite]=useState(()=>isLiteGraphics());
 const [guests,setGuests]=useState<Guest[]>([]);
 const [chat,setChat]=useState<{name:string;text:string}[]>([{name:"System",text:"Welcome inside. Walk with WASD, the arrow buttons, or tap the floor."}]);
 const [draft,setDraft]=useState("");
 const roomName=location.name||"Building Interior";
 const venueKind=venueKindFromName(location.name,location.icon);
 const [activityBusy,setActivityBusy]=useState(false);
 const [groupSessions,setGroupSessions]=useState<any[]>([]);
 const [groupBusy,setGroupBusy]=useState(false);
 const groupKind=venueKind==="gym"?"gym":venueKind==="stadium"?"football":venueKind==="club"?"club":null;
 const refreshGroupSessions=async()=>{
  if(!groupKind)return;
  const{data,error}=await supabase.rpc("lagos_venue_group_list",{_location_id:location.id,_kind:groupKind});
  if(!error)setGroupSessions(Array.isArray(data)?data:[]);
 };
 const startGroupSession=async()=>{
  if(!groupKind||groupBusy)return;
  setGroupBusy(true);
  try{const{data,error}=await supabase.rpc("lagos_venue_group_start",{_location_id:location.id,_kind:groupKind});if(error)throw error;
   toast.success("Group activity opened. Invite players nearby to join!");
   await refreshGroupSessions();
  }catch(e){toast.error(e instanceof Error?e.message:(e as any)?.message||"Could not start group activity.");}
  finally{setGroupBusy(false);}
 };
 const joinGroupSession=async(id:string)=>{
  if(groupBusy)return;setGroupBusy(true);
  try{const{error}=await supabase.rpc("lagos_venue_group_join",{_session_id:id});if(error)throw error;toast.success("You joined the group activity.");await refreshGroupSessions();}
  catch(e){toast.error(e instanceof Error?e.message:(e as any)?.message||"Could not join this activity.");}
  finally{setGroupBusy(false);}
 };
 const completeGroupSession=async(id:string)=>{
  if(groupBusy)return;setGroupBusy(true);
  try{const{data,error}=await supabase.rpc("lagos_venue_group_complete",{_session_id:id});if(error)throw error;
   toast.success(data?.already_completed?"This group activity was already completed.":"Group activity completed! Everyone still at the venue received their reward.");
   await refreshGroupSessions();
  }catch(e){toast.error(e instanceof Error?e.message:(e as any)?.message||"Could not complete this activity.");}
  finally{setGroupBusy(false);}
 };
 useEffect(()=>{if(!groupKind)return;void refreshGroupSessions();const timer=window.setInterval(()=>void refreshGroupSessions(),5000);return()=>window.clearInterval(timer);
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[location.id,groupKind]);
 const interact=async(id:string,label:string)=>{
  if(activityBusy)return;
  const runTimed=async(kind:"home"|"work",action:string)=>{
   setActivityBusy(true);
   try{
    const started=kind==="home"?await beginHomeAction(action):await beginWorkShift(action);
    const seconds=Math.max(1,Number(started?.duration_seconds||10));
    toast.info(label+" started · "+seconds+" seconds");
    await new Promise(resolve=>window.setTimeout(resolve,seconds*1000));
    const result=await hustleAction(action);
    toast.success(result?.message||label+" completed");
    setChat(old=>[...old,{name:"System",text:(result?.message||label+" completed")+(result?.reward? " · +₦"+Number(result.reward).toLocaleString("en-NG"):"")}].slice(-30));
   }finally{setActivityBusy(false);}
  };
  const runVenueTimed=async(action:string)=>{
   setActivityBusy(true);
   try{
    const started=await beginVenueActivity(action);
    const seconds=Math.max(1,Number(started?.duration_seconds||10));
    toast.info(label+" started · "+seconds+" seconds");
    await new Promise(resolve=>window.setTimeout(resolve,seconds*1000));
    const result=await completeVenueActivity(action);
    toast.success(result?.message||label+" completed");
    setChat(old=>[...old,{name:"System",text:(result?.message||label+" completed")+(result?.cost? " · ₦"+Number(result.cost).toLocaleString("en-NG"):"")}].slice(-30));
   }finally{setActivityBusy(false);}
  };
  try {
   if(venueKind==="home"){
    const action:Record<string,string>={bed:"sleep",shower:"bath",toilet:"restroom",kitchen:"eat_amala",dining:"eat_amala",tv:"watch_tv",desk:"tech_shift"};
    if(action[id]){await runTimed("home",action[id]);return;}
   }
   if(venueKind==="restaurant"&&(id.startsWith("table")||id==="counter"||id==="drinks")){await runTimed("home","eat_amala");return;}
   if(venueKind==="shop"&&id==="checkout"){await runTimed("work","market_shift");return;}
   if(venueKind==="office"&&(id.startsWith("desk")||id==="meeting")){await runTimed("work","tech_shift");return;}
   const venueActions:Record<string,Record<string,string>>={
    gym:{treadmill:"gym_run",weights:"gym_weights",bench:"gym_bench",cycle:"gym_cycle"},
    salon:{chair1:"salon_haircut",chair2:"salon_style",wash:"salon_wash"},
    school:{desk1:"school_class",desk2:"school_study",books:"school_library"},
    hospital:{reception:"hospital_checkup",bed:"hospital_treatment"},
    police:{reception:"police_report",desk:"police_interview"},
    garage:{lift:"garage_repair",desk:"garage_service",toolbench:"garage_service"},
    stadium:{pitch:"stadium_play",seats:"stadium_watch"},
    park:{bench:"park_relax",kiosk:"park_picnic",picnic:"park_picnic"},
    club:{dance:"club_dance",lounge:"club_lounge",bar:"club_refreshments"}
   };
   const mapped=venueActions[venueKind]?.[id];
   if(mapped){await runVenueTimed(mapped);return;}
   setChat(old=>[...old,{name:"System",text:"You interacted with: "+label+"."}].slice(-30));
   toast.info(label+" · explore the venue and interact with its activity stations.");
  }catch(error){toast.error(error instanceof Error?error.message:"This activity is unavailable right now.");setActivityBusy(false);}
 };
 const identity=()=>({name:player.display_name||player.username||"Player",x:positionRef.current[0],z:positionRef.current[1],color:"#e0a34b",gender:player.gender,hairColor:player.hair_color,shirt:player.shirt_color||player.avatar});
 useEffect(()=>{
  const channel=supabase.channel("interior:"+location.id,{config:{presence:{key:player.id}}});
  presenceRef.current=channel;
  const sync=()=>{const state=channel.presenceState() as Record<string,any[]>;const next:Guest[]=[];Object.entries(state).forEach(([key,rows])=>{if(key===player.id)return;const p=rows[0]||{};next.push({key,name:String(p.name||"Visitor"),x:Number(p.x||0),z:Number(p.z||0),color:String(p.color||"#8a70cf"),gender:p.gender,hairColor:p.hairColor,shirt:p.shirt});});setGuests(next);};
  channel.on("presence",{event:"sync"},sync).subscribe(async status=>{if(status==="SUBSCRIBED")await channel.track(identity());});
  return()=>{presenceRef.current=null;void supabase.removeChannel(channel)};
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[location.id,player.id,player.display_name,player.username]);
 useEffect(()=>{const c=supabase.channel("interior-chat:"+location.id);chatChannelRef.current=c;c.on("broadcast",{event:"message"},({payload})=>setChat(old=>[...old,{name:String(payload.name||"Player"),text:String(payload.text||"")}].slice(-30)));c.subscribe();return()=>{chatChannelRef.current=null;void supabase.removeChannel(c)}},[location.id]);
 useEffect(()=>{void presenceRef.current?.track(identity());// eslint-disable-next-line react-hooks/exhaustive-deps
 },[position,player.display_name,player.username]);
 const send=async()=>{const text=draft.trim();if(!text)return;setDraft("");setChat(old=>[...old,{name:"You",text}].slice(-30));await chatChannelRef.current?.send({type:"broadcast",event:"message",payload:{name:player.display_name||player.username||"Player",text}});};
 const near=guests.filter(g=>Math.hypot(g.x-position[0],g.z-position[1])<2.6);
 return <div className="fixed inset-0 z-[100] bg-[#101411] text-white">
  <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-3 bg-[#111713]/90 p-3 backdrop-blur-xl"><button onClick={onExit} className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-sm font-bold"><ArrowLeft size={16}/> Exit</button><div className="min-w-0 flex-1 text-center"><b className="block truncate text-sm">{roomName}</b><span className="text-[10px] text-emerald-300">{guests.length+1} player{guests.length===0?"":"s"} inside · Open interior</span></div><span className="rounded-full bg-emerald-400/10 p-2 text-emerald-300"><DoorOpen size={18}/></span></div>
  {groupKind&&<div className="absolute left-1/2 top-[4.6rem] z-30 w-[min(94vw,390px)] -translate-x-1/2 rounded-2xl border border-emerald-300/20 bg-[#101713]/95 p-2 shadow-xl backdrop-blur-xl">
   <div className="flex items-center justify-between gap-2"><div className="min-w-0"><b className="block text-[11px] text-emerald-200">{groupKind==="gym"?"Group workout":groupKind==="football"?"Stadium football":"Club social"}</b><span className="text-[9px] text-white/60">Play together · shared server-verified rewards</span></div><button disabled={groupBusy} onClick={()=>void startGroupSession()} className="shrink-0 rounded-xl bg-emerald-400 px-3 py-2 text-[10px] font-black text-black disabled:opacity-50">{groupBusy?"Please wait":"＋ Start group"}</button></div>
   {groupSessions.length>0&&<div className="mt-2 max-h-24 space-y-1 overflow-y-auto">{groupSessions.map(s=><div key={s.session_id} className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-2 py-1.5"><span className="min-w-0 text-[10px] text-white/85">{s.host_name||"Player"} · {s.participant_count} joined</span><div className="flex shrink-0 gap-1">{new Date(s.ready_at).getTime()<=Date.now()?<button disabled={groupBusy} onClick={()=>void completeGroupSession(s.session_id)} className="rounded-lg bg-amber-300 px-2 py-1 text-[9px] font-bold text-black">Finish</button>:<button disabled={groupBusy} onClick={()=>void joinGroupSession(s.session_id)} className="rounded-lg bg-white/10 px-2 py-1 text-[9px] font-bold text-white">Join</button>}</div></div>)}</div>}
  </div>}
  <div className="absolute inset-0 pt-14"><Canvas shadows={!lite} camera={{position:[11,13,13],fov:42}} dpr={lite?[1,1]:[1,1.5]}><InteriorScene player={player} guests={guests} position={position} onPosition={setPosition} kind={venueKind} onInteract={interact}/></Canvas></div>
  <div className="absolute bottom-4 left-3 z-20 w-[min(300px,70vw)] rounded-2xl border border-white/10 bg-[#111713]/90 p-3 backdrop-blur-xl"><div className="mb-2 flex items-center gap-2 text-xs font-black"><MessageCircle size={14} className="text-emerald-300"/> Nearby conversation</div><div className="max-h-28 space-y-1 overflow-y-auto text-[11px]">{chat.slice(-5).map((m,i)=><p key={i}><b className="text-amber-200">{m.name}:</b> {m.text}</p>)}</div><form onSubmit={e=>{e.preventDefault();void send()}} className="mt-2 flex gap-2"><input value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Say something..." className="min-w-0 flex-1 rounded-xl bg-white/10 px-3 py-2 text-xs outline-none"/><button className="rounded-xl bg-emerald-500 px-3 text-black"><Send size={14}/></button></form>{near.length>0&&<div className="mt-2 flex flex-wrap gap-1">{near.map(g=><button key={g.key} onClick={()=>setChat(old=>[...old,{name:"System",text:"You greeted "+g.name+" 👋"}].slice(-30))} className="rounded-full bg-emerald-400/15 px-2 py-1 text-[10px] text-emerald-200">Greet {g.name}</button>)}</div>}</div>
  <div className="absolute bottom-4 right-3 z-20 flex flex-col items-center gap-1 rounded-2xl border border-white/10 bg-[#111713]/90 p-2 backdrop-blur-xl"><button onClick={()=>setPosition(([x,z])=>clampInterior(x,z-.8))} className="h-9 w-10 rounded-lg bg-white/10">↑</button><div className="flex gap-1"><button onClick={()=>setPosition(([x,z])=>clampInterior(x-.8,z))} className="h-9 w-10 rounded-lg bg-white/10">←</button><button onClick={()=>setPosition(([x,z])=>clampInterior(x,z+.8))} className="h-9 w-10 rounded-lg bg-emerald-500/80 text-black">↓</button><button onClick={()=>setPosition(([x,z])=>clampInterior(x+.8,z))} className="h-9 w-10 rounded-lg bg-white/10">→</button></div><span className="mt-1 text-[9px] text-white/65">WASD / arrows</span></div>
 </div>;
}
