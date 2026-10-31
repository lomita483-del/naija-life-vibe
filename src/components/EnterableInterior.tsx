import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Text } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Player, Location } from "@/lib/game";
import * as THREE from "three";
import { ArrowLeft, DoorOpen, MessageCircle, Send, X } from "lucide-react";

type Guest = { key: string; name: string; x: number; z: number; color: string };
function Avatar({x,z,color,name,local=false}:{x:number;z:number;color:string;name:string;local?:boolean}) {
 return <group position={[x,0,z]}>
  <mesh position={[0,.42,0]} castShadow><capsuleGeometry args={[.22,.42,5,8]}/><meshStandardMaterial color={color}/></mesh>
  <mesh position={[0,.95,0]} castShadow><sphereGeometry args={[.19,12,10]}/><meshStandardMaterial color="#8f6048"/></mesh>
  <mesh position={[0,1.17,0]}><sphereGeometry args={[.2,12,8,0,Math.PI*2,0,Math.PI*.55]}/><meshStandardMaterial color="#171512"/></mesh>
  <Text position={[0,1.48,0]} fontSize={.16} color={local?"#f6c86a":"#ffffff"} outlineWidth={.012} outlineColor="#151515" anchorX="center">{name}</Text>
 </group>
}
function InteriorScene({player,guests,position,onPosition}:{player:Player;guests:Guest[];position:[number,number];onPosition:(p:[number,number])=>void}) {
 const ref=useRef<THREE.Group>(null);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{const target=e.target as HTMLElement|null;if(target&&(["INPUT","TEXTAREA","BUTTON"].includes(target.tagName)||target.isContentEditable))return;const step=.35;let [x,z]=position;if(["ArrowLeft","a","A"].includes(e.key))x-=step;else if(["ArrowRight","d","D"].includes(e.key))x+=step;else if(["ArrowUp","w","W"].includes(e.key))z-=step;else if(["ArrowDown","s","S"].includes(e.key))z+=step;else return;e.preventDefault();onPosition([Math.max(-7,Math.min(7,x)),Math.max(-5,Math.min(5,z))]);};window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key)},[position,onPosition]);
 useFrame(()=>{if(ref.current){ref.current.position.x=position[0];ref.current.position.z=position[1];}});
 return <>
  <ambientLight intensity={1.7}/><directionalLight position={[4,9,5]} intensity={2.4} castShadow/>
  <mesh rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[16,12]}/><meshStandardMaterial color="#e7d9c3"/></mesh>
  <mesh position={[0,1.3,-5.9]}><boxGeometry args={[16,2.6,.2]}/><meshStandardMaterial color="#242725"/></mesh>
  <mesh position={[-7.9,1.3,0]}><boxGeometry args={[.2,2.6,12]}/><meshStandardMaterial color="#242725"/></mesh>
  <mesh position={[7.9,1.3,0]}><boxGeometry args={[.2,2.6,12]}/><meshStandardMaterial color="#242725"/></mesh>
  <mesh position={[-3,1.3,5.9]}><boxGeometry args={[10,2.6,.2]}/><meshStandardMaterial color="#242725"/></mesh>
  <mesh position={[5.9,1.3,5.9]}><boxGeometry args={[4,2.6,.2]}/><meshStandardMaterial color="#242725"/></mesh>
  <mesh position={[2.9,.5,-4.4]}><boxGeometry args={[2.3,1,.7]}/><meshStandardMaterial color="#9c613a"/></mesh>
  <mesh position={[2.9,1.05,-4.4]}><boxGeometry args={[2.1,.15,.6]}/><meshStandardMaterial color="#d4b07b"/></mesh>
  <mesh position={[-4,.35,-2.5]}><boxGeometry args={[3,.7,1.3]}/><meshStandardMaterial color="#9e4c36"/></mesh>
  <mesh position={[-4,.85,-2.85]}><boxGeometry args={[3,.35,.35]}/><meshStandardMaterial color="#71382c"/></mesh>
  <mesh position={[-4.9,.65,-2.5]}><boxGeometry args={[.35,1,.9]}/><meshStandardMaterial color="#71382c"/></mesh>
  <mesh position={[0,.02,0]}><boxGeometry args={[2.4,.04,1.5]}/><meshStandardMaterial color="#bb8a55"/></mesh>
  {Array.from({length:4},(_,i)=><mesh key={i} position={[-6+i*4,.015,3]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[1.1,.04]}/><meshStandardMaterial color="#a17c55"/></mesh>)}
  {/* Three-room apartment partitions and real room thresholds */}
  <mesh position={[0,1.3,-2.6]}><boxGeometry args={[.18,2.6,6.6]}/><meshStandardMaterial color="#d5c8b4"/></mesh>
  <mesh position={[0,1.3,4.7]}><boxGeometry args={[.18,2.6,2.2]}/><meshStandardMaterial color="#d5c8b4"/></mesh>
  <mesh position={[3.9,1.3,1.9]}><boxGeometry args={[7.8,2.6,.18]}/><meshStandardMaterial color="#d5c8b4"/></mesh>
  <mesh position={[-4.1,1.3,1.9]}><boxGeometry args={[7.8,2.6,.18]}/><meshStandardMaterial color="#d5c8b4"/></mesh>
  {/* Living room */}
  <mesh position={[-4.4,.48,1.1]}><boxGeometry args={[3.4,.9,1.15]}/><meshStandardMaterial color="#526c58"/></mesh>
  <mesh position={[-4.4,1.05,.62]}><boxGeometry args={[3.4,.3,.2]}/><meshStandardMaterial color="#34483b"/></mesh>
  <mesh position={[-1.4,.55,-.2]}><boxGeometry args={[1.25,1.1,.8]}/><meshStandardMaterial color="#79533b"/></mesh>
  <mesh position={[-1.4,1.12,-.2]}><boxGeometry args={[1.3,.12,.85]}/><meshStandardMaterial color="#d0a76b"/></mesh>
  {/* Bedroom */}
  <mesh position={[4.2,.42,-3.5]}><boxGeometry args={[3.4,.5,3.6]}/><meshStandardMaterial color="#79573d"/></mesh>
  <mesh position={[4.2,.72,-3.5]}><boxGeometry args={[3.25,.25,3.4]}/><meshStandardMaterial color="#e8e0d2"/></mesh>
  <mesh position={[4.2,1.1,-5.05]}><boxGeometry args={[3.3,1.1,.25]}/><meshStandardMaterial color="#594332"/></mesh>
  <mesh position={[6.4,.8,-3.6]}><boxGeometry args={[.8,1.6,.8]}/><meshStandardMaterial color="#8b6746"/></mesh>
  {/* Kitchen and dining */}
  <mesh position={[4.5,.5,3.9]}><boxGeometry args={[5.2,1,1.1]}/><meshStandardMaterial color="#92714e"/></mesh>
  <mesh position={[4.5,1.04,3.9]}><boxGeometry args={[5.15,.12,1.05]}/><meshStandardMaterial color="#c7c2b5" metalness={.12} roughness={.5}/></mesh>
  <mesh position={[4.4,.78,2.35]}><boxGeometry args={[2.2,.12,1.3]}/><meshStandardMaterial color="#79573d"/></mesh>
  {[-.7,.7].map((x)=><mesh key={x} position={[4.4+x,.38,2.35]}><boxGeometry args={[.12,.75,.12]}/><meshStandardMaterial color="#594332"/></mesh>)}
  {/* Windows and ceiling lights */}
  {[-4,4].map((x)=><mesh key={x} position={[x,1.85,-5.78]}><boxGeometry args={[2.1,1,.035]}/><meshStandardMaterial color="#8ab9c4" emissive="#315a64" emissiveIntensity={.18} roughness={.3}/></mesh>)}
  <mesh position={[0,2.45,0]}><boxGeometry args={[.8,.06,.8]}/><meshStandardMaterial color="#f1d99b" emissive="#f1d99b" emissiveIntensity={.35}/></mesh>
  <group ref={ref}><Avatar x={0} z={0} color="#08a884" name={player.display_name||player.username||"You"} local/></group>
  {guests.map(g=><Avatar key={g.key} x={g.x} z={g.z} color={g.color} name={g.name}/>)}
  <OrbitControls enablePan={false} minPolarAngle={.45} maxPolarAngle={.95} minDistance={11} maxDistance={19} target={[0,0,0]}/>
 </>;
}
export function EnterableInterior({player,location,onExit}:{player:Player;location:Location;onExit:()=>void}) {
 const [position,setPosition]=useState<[number,number]>([0,2]);
 const positionRef=useRef<[number,number]>([0,2]);
 const presenceRef=useRef<any>(null);
 positionRef.current=position;
 const [guests,setGuests]=useState<Guest[]>([]);
 const [chat,setChat]=useState<{name:string;text:string}[]>([{name:"System",text:"Welcome inside. Walk with WASD or the arrow keys and approach people to interact."}]);
 const [draft,setDraft]=useState("");
 const roomName=location.name||"Building Interior";
 useEffect(()=>{
  const channel=supabase.channel("interior:"+location.id,{config:{presence:{key:player.id}}});
  presenceRef.current=channel;
  const sync=()=>{const state=channel.presenceState() as Record<string,any[]>;const next:Guest[]=[];Object.entries(state).forEach(([key,rows])=>{if(key===player.id)return;const p=rows[0]||{};next.push({key,name:String(p.name||"Visitor"),x:Number(p.x||0),z:Number(p.z||0),color:String(p.color||"#8a70cf")});});setGuests(next);};
  channel.on("presence",{event:"sync"},sync).subscribe(async status=>{if(status==="SUBSCRIBED")await channel.track({name:player.display_name||player.username||"Player",x:positionRef.current[0],z:positionRef.current[1],color:"#e0a34b"});});
  return()=>{presenceRef.current=null;void supabase.removeChannel(channel)};
 },[location.id,player.id,player.display_name,player.username]);
 useEffect(()=>{const c=supabase.channel("interior-chat:"+location.id);c.on("broadcast",{event:"message"},({payload})=>setChat(old=>[...old,{name:String(payload.name||"Player"),text:String(payload.text||"")}].slice(-30)));c.subscribe();return()=>{void supabase.removeChannel(c)}},[location.id]);
 useEffect(()=>{void presenceRef.current?.track({name:player.display_name||player.username||"Player",x:position[0],z:position[1],color:"#e0a34b"});},[position,player.display_name,player.username]);
 const send=async()=>{const text=draft.trim();if(!text)return;setDraft("");setChat(old=>[...old,{name:"You",text}].slice(-30));const c=supabase.channel("interior-chat:"+location.id);await c.send({type:"broadcast",event:"message",payload:{name:player.display_name||player.username||"Player",text}});};
 const near=guests.filter(g=>Math.hypot(g.x-position[0],g.z-position[1])<2.6);
 return <div className="fixed inset-0 z-[100] bg-[#101411] text-white">
  <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-3 bg-[#111713]/90 p-3 backdrop-blur-xl"><button onClick={onExit} className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-sm font-bold"><ArrowLeft size={16}/> Exit</button><div className="min-w-0 flex-1 text-center"><b className="block truncate text-sm">{roomName}</b><span className="text-[10px] text-emerald-300">{guests.length+1} player{guests.length===0?"":"s"} inside · Open interior</span></div><span className="rounded-full bg-emerald-400/10 p-2 text-emerald-300"><DoorOpen size={18}/></span></div>
  <div className="absolute inset-0 pt-14"><Canvas shadows camera={{position:[11,13,13],fov:42}} dpr={[1,1.5]}><InteriorScene player={player} guests={guests} position={position} onPosition={setPosition}/></Canvas></div>
  <div className="absolute bottom-4 left-3 z-20 w-[min(300px,70vw)] rounded-2xl border border-white/10 bg-[#111713]/90 p-3 backdrop-blur-xl"><div className="mb-2 flex items-center gap-2 text-xs font-black"><MessageCircle size={14} className="text-emerald-300"/> Nearby conversation</div><div className="max-h-28 space-y-1 overflow-y-auto text-[11px]">{chat.slice(-5).map((m,i)=><p key={i}><b className="text-amber-200">{m.name}:</b> {m.text}</p>)}</div><form onSubmit={e=>{e.preventDefault();void send()}} className="mt-2 flex gap-2"><input value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Say something..." className="min-w-0 flex-1 rounded-xl bg-white/10 px-3 py-2 text-xs outline-none"/><button className="rounded-xl bg-emerald-500 px-3 text-black"><Send size={14}/></button></form>{near.length>0&&<div className="mt-2 flex flex-wrap gap-1">{near.map(g=><button key={g.key} onClick={()=>setChat(old=>[...old,{name:"System",text:"You greeted "+g.name+" 👋"}].slice(-30))} className="rounded-full bg-emerald-400/15 px-2 py-1 text-[10px] text-emerald-200">Greet {g.name}</button>)}</div>}</div>
  <div className="absolute bottom-4 right-3 z-20 flex flex-col items-center gap-1 rounded-2xl border border-white/10 bg-[#111713]/90 p-2 backdrop-blur-xl"><button onClick={()=>setPosition(([x,z])=>[x,Math.max(-5,z-.8)])} className="h-9 w-10 rounded-lg bg-white/10">↑</button><div className="flex gap-1"><button onClick={()=>setPosition(([x,z])=>[Math.max(-7,x-.8),z])} className="h-9 w-10 rounded-lg bg-white/10">←</button><button onClick={()=>setPosition(([x,z])=>[x,Math.min(5,z+.8)])} className="h-9 w-10 rounded-lg bg-emerald-500/80 text-black">↓</button><button onClick={()=>setPosition(([x,z])=>[Math.min(7,x+.8),z])} className="h-9 w-10 rounded-lg bg-white/10">→</button></div><span className="mt-1 text-[9px] text-white/65">WASD / arrows</span></div>
 </div>;
}
