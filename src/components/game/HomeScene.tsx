import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { PlayerAvatar3D, avatarUrlFor } from "@/components/game/PlayerAvatar3D";
import { InteriorRoom, INTERIOR_OBJECTS, INTERIOR_BOUNDS, clampInterior, type InteriorObjectKey } from "@/components/game/InteriorRoom";
import { isWorkJob } from "@/lib/lagosHustle";
import { isLiteGraphics } from "@/lib/graphics";
import type { Player } from "@/lib/game";

export type AvatarMode="idle"|"walk"|"eat"|"sleep"|"bathe"|"sit"|"work";
export function animationForActivity(id?:string|null):AvatarMode{
 if(!id)return "idle";
 if(isWorkJob(id))return "work";
 const map:Record<string,AvatarMode>={eat_amala:"eat",sleep:"sleep",bath:"bathe",restroom:"sit",watch_tv:"sit"};
 return map[id]??"idle";
}
type Activity={id:string;label:string;duration:number;started:number;kind?:"home"|"work"};

function Walker({player,position,mode,hidden=false}:{player:Player;position:[number,number];mode:AvatarMode;hidden?:boolean}){
 const ref=useRef<THREE.Group>(null);
 const moving=useRef(false),speedRef=useRef(0);
 const[walking,setWalking]=useState(false);
 useFrame((_,dt)=>{
  const g=ref.current;if(!g)return;
  const dx=position[0]-g.position.x,dz=position[1]-g.position.z;
  g.position.x=THREE.MathUtils.damp(g.position.x,position[0],7,dt);
  g.position.z=THREE.MathUtils.damp(g.position.z,position[1],7,dt);
  speedRef.current=Math.hypot(dx,dz)*7;
  const isMoving=Math.hypot(dx,dz)>.15;
  if(isMoving)g.rotation.y=Math.atan2(dx,dz);
  if(isMoving!==moving.current){moving.current=isMoving;setWalking(isMoving);}
 });
 return <group ref={ref} visible={!hidden}><PlayerAvatar3D url={avatarUrlFor(player.gender)} gender={player.gender} name={player.display_name||player.username||"You"} animation={mode==="idle"&&walking?"walk":mode} speedRef={speedRef} style={{skin:player.skin_tone,hair:player.hair_style,hairColor:player.hair_color,shirt:player.shirt_color||player.avatar,outfit:player.outfit_style}} scale={.85}/></group>;
}
type CamMode="Above"|"Inside"|"Eyes"|"Yard";
/** Camera for the player's room. Above = high and slightly tilted over the whole room, Inside = front-on view into the room,
 * Eyes = first person at head height, looking where you walk. */
function RoomCamera({mode,position,facing}:{mode:CamMode;position:[number,number];facing:{current:number}}){
 const{camera}=useThree();
 const ctl=useRef<any>(null);
 const head=useRef<[number,number]>([position[0],position[1]]);
 useEffect(()=>{
  const c=camera as THREE.PerspectiveCamera;
  if(mode==="Above")camera.position.set(0,25,9);
  else if(mode==="Yard")camera.position.set(0,31,18);
  else if(mode==="Inside")camera.position.set(0,9.5,16);
  c.fov=mode==="Eyes"?72:mode==="Yard"?50:44;c.near=.1;c.updateProjectionMatrix();
  if(ctl.current){ctl.current.target.set(0,mode==="Yard"?0:mode==="Above"?0:1,mode==="Yard"?6:0);ctl.current.update();}
  if(mode==="Eyes"){head.current=[position[0],position[1]];}
 },[mode]);// eslint-disable-line react-hooks/exhaustive-deps
 useFrame((_,dt)=>{
  if(mode!=="Eyes")return;
  head.current[0]=THREE.MathUtils.damp(head.current[0],position[0],7,dt);
  head.current[1]=THREE.MathUtils.damp(head.current[1],position[1],7,dt);
  const f=facing.current,[x,z]=head.current;
  camera.position.set(x,1.65,z);camera.lookAt(x+Math.sin(f)*4,1.45,z+Math.cos(f)*4);
 });
 if(mode==="Eyes")return null;
 return <OrbitControls ref={ctl} enablePan={false} enableZoom minDistance={mode==="Yard"?18:mode==="Above"?10:7} maxDistance={mode==="Yard"?38:mode==="Above"?30:22} minPolarAngle={mode==="Above"||mode==="Yard"?.05:.35} maxPolarAngle={mode==="Above"||mode==="Yard"?1.1:1.45}/>;
}
function HomeWorld({player,tier,position,setPosition,selected,setSelected,cameraMode,lite,animation,facing}:{player:Player;tier:number;position:[number,number];setPosition:(p:[number,number])=>void;selected:InteriorObjectKey|null;setSelected:(id:InteriorObjectKey|null)=>void;cameraMode:CamMode;lite:boolean;animation:AvatarMode;facing:{current:number}}){
 return <>
  <ambientLight intensity={lite?1.4:1.8}/><directionalLight position={[5,12,8]} intensity={lite?1.2:2.4} castShadow={!lite}/>
  <InteriorRoom tier={tier} selected={selected} onSelect={setSelected} onFloorClick={(x,z)=>{setSelected(null);setPosition(clampInterior(x,z));}}/>
  <Walker player={player} position={position} mode={animation} hidden={cameraMode==="Eyes"}/>
  <RoomCamera mode={cameraMode} position={position} facing={facing}/>
 </>;
}

export function HomeScene({player,housingTier,onExit,onOpenPhone,onAction,action,progress,onCancel}:{player:Player;housingTier:number;onExit:()=>void;onOpenPhone:()=>void;onAction:(action:string,label:string,duration:number)=>void;action:Activity|null;progress:number;onCancel:()=>void}){
 const[position,setPosition]=useState<[number,number]>([0,1.5]);
 const[selected,setSelected]=useState<InteriorObjectKey|null>(null);
 const[cameraMode,setCameraMode]=useState<CamMode>("Above");
 const facing=useRef(Math.PI);
 const modeRef=useRef<CamMode>("Above");modeRef.current=cameraMode;
 const[lite,setLite]=useState(false);
 const[homeName,setHomeName]=useState("Your Home");
 const[homeItems,setHomeItems]=useState(0);
 const[rideWalking,setRideWalking]=useState(false);
 const[rideMessage,setRideMessage]=useState("");
 useEffect(()=>{setLite(isLiteGraphics());},[]);
 useEffect(()=>{let alive=true;void import("@/lib/game").then(async m=>{try{const h=await m.getMyHome();if(alive){setHomeName(h.home?.name||"Your Home");setHomeItems(h.items.length);}}catch{}});return()=>{alive=false;};},[]);
 // Keyboard walking (WASD / arrows) on desktop.
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{
   const t=e.target as HTMLElement|null;if(t&&(["INPUT","TEXTAREA"].includes(t.tagName)||t.isContentEditable))return;
   const step=.5;let dx=0,dz=0;
   if(["ArrowLeft","a","A"].includes(e.key))dx=-step;else if(["ArrowRight","d","D"].includes(e.key))dx=step;else if(["ArrowUp","w","W"].includes(e.key))dz=-step;else if(["ArrowDown","s","S"].includes(e.key))dz=step;else return;
   e.preventDefault();
   if(modeRef.current==="Eyes"){facing.current-=dx*.5;const f=facing.current,fw=-dz;setPosition(([x,z])=>clampInterior(x+Math.sin(f)*fw,z+Math.cos(f)*fw));}
   else setPosition(([x,z])=>clampInterior(x+dx,z+dz));
   setSelected(null);
  };
  window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key);
 },[]);
 const nearest=INTERIOR_OBJECTS.map(o=>({...o,d:Math.hypot(position[0]-o.position[0],position[1]-o.position[2])})).sort((a,b)=>a.d-b.d)[0];
 const prompt=nearest&&nearest.d<2.6?nearest:null;
 const mode:AvatarMode=rideWalking?"walk":animationForActivity(action?.id);
 useEffect(()=>{const arriving=(e:Event)=>{const d=(e as CustomEvent).detail as {mode?:string}|undefined;setRideMessage(d?.mode==="walk"?"Walking out to your destination…":d?.mode==="car"?"Heading to your car outside…":"Your driver is on the way. Walking out to meet your ride…");setPosition([0,8.7]);setRideWalking(true);const t=window.setTimeout(()=>setRideWalking(false),2600);return()=>window.clearTimeout(t);};window.addEventListener("lagos-ride-arriving",arriving);return()=>window.removeEventListener("lagos-ride-arriving",arriving);},[]);
 return <div className="fixed inset-0 z-[120] bg-[#101511] text-white">
  <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 bg-[#101a14]/90 p-3 backdrop-blur-xl"><button onClick={onExit} className="rounded-full bg-white/10 px-3 py-2 text-xs font-bold">🚪 Go Outside</button><div className="min-w-0 text-center"><b className="block truncate text-sm">{homeName}</b><span className="text-[9px] text-white/45">{["","Face-Me-I-Face-You","Studio Apartment","Luxury Flat","Penthouse"][Math.min(4,Math.max(1,housingTier))]} · {homeItems} furnishings</span></div><div className="flex gap-1">{(["Above","Yard","Inside","Eyes"] as const).map(m=><button key={m} onClick={()=>setCameraMode(m)} className={"rounded-lg px-2 py-2 text-[9px] font-bold "+(cameraMode===m?"bg-emerald-400 text-black":"bg-white/10")}>{m}</button>)}</div></div>
  <button type="button" onClick={onOpenPhone} className="absolute right-4 top-[4.7rem] z-40 flex items-center gap-2 rounded-full border border-white/15 bg-[#10251d]/95 px-4 py-2.5 text-xs font-black text-white shadow-xl backdrop-blur"><span>📱</span> Phone</button>
  <div className="absolute inset-0 pt-14 pb-28"><Canvas shadows={!lite} dpr={lite?[1,1]:[1,1.35]} camera={{position:[0,23,8.5],fov:44,near:.1}} onPointerMissed={e=>{if(e.type==="click")setSelected(null);}}><HomeWorld player={player} tier={housingTier} position={position} setPosition={setPosition} selected={selected} setSelected={id=>{setSelected(id);if(id){const o=INTERIOR_OBJECTS.find(x=>x.id===id);if(o)setPosition(clampInterior(o.position[0]+(o.position[0]>0?-1.4:1.4),o.position[2]+1.2));}}} cameraMode={cameraMode} lite={lite} animation={mode} facing={facing}/></Canvas></div>
  <div className="absolute bottom-4 left-4 z-30 grid h-28 w-28 touch-none place-items-center rounded-full border border-white/20 bg-[#111a15]/75 shadow-xl backdrop-blur" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);}} onPointerMove={e=>{if(e.buttons===0)return;const r=e.currentTarget.getBoundingClientRect();const dx=(e.clientX-r.left-r.width/2)/(r.width/2);const dz=(e.clientY-r.top-r.height/2)/(r.height/2);if(cameraMode==="Eyes"){facing.current-=dx*.06;const f=facing.current,fw=-dz*.12;setPosition(([x,z])=>clampInterior(x+Math.sin(f)*fw,z+Math.cos(f)*fw));}else setPosition(([x,z])=>clampInterior(x+dx*.12,z+dz*.12));setSelected(null);}}><div className="grid h-10 w-10 place-items-center rounded-full bg-emerald-400/90 text-xs font-black text-black">MOVE</div></div>
  {prompt&&!action&&<div className="absolute bottom-5 left-1/2 z-40 -translate-x-1/2 rounded-2xl border border-emerald-300/30 bg-[#101a14]/95 p-3 shadow-2xl"><p className="mb-2 text-xs font-bold">{prompt.icon} {prompt.label}</p><button onClick={()=>onAction(prompt.action,prompt.label,prompt.duration)} className="rounded-xl bg-emerald-400 px-5 py-2 text-xs font-black text-black">Confirm activity</button></div>}
  {action&&<div className="absolute inset-x-4 bottom-24 z-40 rounded-2xl border border-white/10 bg-[#101a14]/95 p-4 shadow-2xl"><div className="flex items-center justify-between"><b className="text-sm">{action.kind==="work"?"💼 ":""}{action.label}</b><button onClick={onCancel} className="text-xs font-bold text-red-300">Tap to cancel ×</button></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-emerald-400 transition-[width]" style={{width:(progress*100)+"%"}}/></div><p className="mt-1 text-right text-[9px] text-white/40">{Math.round(progress*100)}% · {Math.max(0,Math.ceil(action.duration*(1-progress)))}s left</p></div>}
 </div>;
}
export { INTERIOR_BOUNDS };
