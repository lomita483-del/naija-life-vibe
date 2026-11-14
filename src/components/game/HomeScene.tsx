import { toast } from "sonner";
import { getMyHome } from "@/lib/game";
import { myAvatarUrl } from "@/lib/characters";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEmote, stopEmote } from "@/lib/emote";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { PlayerAvatar3D, lookExtras, avatarUrlFor } from "@/components/game/PlayerAvatar3D";
import { FurnitureProp } from "@/components/game/FurnitureProp";
import { FurnitureShop } from "@/components/game/FurnitureShop";
import { useCatalog, useOwned, furnitureSell, furnitureSetStored, type Furn } from "@/lib/furniture";
import { InteriorRoom, INTERIOR_OBJECTS, INTERIOR_BOUNDS, clampInterior, clampItem, clampHome, clampHomeItem, innerWalls as innerWallList, setHomeSize, getHomeSize, placementOf, HOME_DECOR, MOVABLE_LABELS, type InteriorObjectKey, type Placements, type Rearrange } from "@/components/game/InteriorRoom";
import { isWorkJob } from "@/lib/lagosHustle";
import { Joystick, type StickValue } from "@/components/game/Joystick";
import { joystickSize } from "@/lib/phoneApps";
import { camOrbit, resetOrbit, attachOrbitDrag } from "@/components/world/playerPos";
import { isLiteGraphics } from "@/lib/graphics";
import type { Player } from "@/lib/game";
import { formatNaira, type HustleState } from "@/lib/lagosHustle";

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
 const[walking,setWalking]=useState(false); const emote=useEmote();useEffect(()=>{if(walking)stopEmote();},[walking]);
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
 return <group ref={ref} visible={!hidden}><PlayerAvatar3D url={myAvatarUrl(player.gender)} gender={player.gender} name={player.display_name||player.username||"You"} animation={mode==="idle"&&walking?"walk":(mode==="idle"&&emote?emote:mode)} speedRef={speedRef} style={{skin:player.skin_tone,hair:player.hair_style,hairColor:player.hair_color,shirt:player.shirt_color||player.avatar,outfit:player.outfit_style,...lookExtras(player).faceBuild}} clothes={lookExtras(player).clothes} scale={.85}/></group>;
}
type Rect={cx:number;cz:number;hx:number;hz:number};
let HOME_RECTS:Rect[]=[];
const PR=.32;
const rectFree=(x:number,z:number)=>!HOME_RECTS.some(r=>Math.abs(x-r.cx)<r.hx+PR&&Math.abs(z-r.cz)<r.hz+PR);
/** Move from -> to without passing through walls: slide along an axis, or stop at the last free point of the path. */
const slide=(from:[number,number],to:[number,number]):[number,number]=>{
 if(!HOME_RECTS.length||!rectFree(from[0],from[1]))return to;
 const dx=to[0]-from[0],dz=to[1]-from[1],n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.2));
 let last:[number,number]=from;
 for(let i=1;i<=n;i++){const p:[number,number]=[from[0]+dx*i/n,from[1]+dz*i/n];if(rectFree(p[0],p[1])){last=p;continue;}
  if(rectFree(p[0],last[1])){last=[p[0],last[1]];continue;}if(rectFree(last[0],p[1])){last=[last[0],p[1]];continue;}break;}
 return last;
};
const wallRects=(x:number,z:number,rot:number,len:number,t=.2):Rect[]=>{const q=Math.abs(Math.sin(rot))>.7;return[{cx:x,cz:z,hx:q?t/2:len/2,hz:q?len/2:t/2}];};
type CamMode="Third"|"Above"|"Inside"|"Eyes"|"Yard";
/** Camera for the player's room. Above = high and slightly tilted over the whole room, Inside = front-on view into the room,
 * Eyes = first person at head height, looking where you walk. */
function RoomCamera({mode,position,facing}:{mode:CamMode;position:[number,number];facing:{current:number}}){
 const{camera}=useThree();
 const ctl=useRef<any>(null);
 const head=useRef<[number,number]>([position[0],position[1]]);
 const{gl}=useThree();
 // third person: drag the screen to orbit around the character, pinch / wheel to zoom
 useEffect(()=>{if(mode!=="Third")return;resetOrbit();return attachOrbitDrag(gl.domElement,camOrbit,{minPitch:-.1,maxPitch:.8,minZoom:.5,maxZoom:1.8});},[mode,gl]);
 useEffect(()=>{
  const c=camera as THREE.PerspectiveCamera;
  if(mode==="Third"){head.current=[position[0],position[1]];c.fov=58;c.near=.1;c.updateProjectionMatrix();return;}
  if(mode==="Above")camera.position.set(0,getHomeSize()+9,getHomeSize()*.36);
  else if(mode==="Yard")camera.position.set(0,31,18);
  else if(mode==="Inside")camera.position.set(0,9.5,16);
  c.fov=mode==="Eyes"?72:mode==="Yard"?50:44;c.near=.1;c.updateProjectionMatrix();
  if(ctl.current){ctl.current.target.set(0,mode==="Yard"?0:mode==="Above"?0:1,mode==="Yard"?6:0);ctl.current.update();}
  if(mode==="Eyes"){head.current=[position[0],position[1]];}
 },[mode]);// eslint-disable-line react-hooks/exhaustive-deps
 useFrame((_,dt)=>{
  if(mode==="Third"){
   head.current[0]=THREE.MathUtils.damp(head.current[0],position[0],9,dt);head.current[1]=THREE.MathUtils.damp(head.current[1],position[1],9,dt);
   const hd=Math.PI+camOrbit.yaw,z=camOrbit.zoom,back=4.6*z*Math.cos(camOrbit.pitch*.7),h=2.4*z+Math.sin(camOrbit.pitch)*4.6*z;
   const[cx,cz]=clampHome(head.current[0]-Math.sin(hd)*back,head.current[1]-Math.cos(hd)*back);
   camera.position.set(cx,h,cz);camera.lookAt(head.current[0]+Math.sin(hd)*1.6,1.35,head.current[1]+Math.cos(hd)*1.6);
   return;
  }
  if(mode!=="Eyes")return;
  head.current[0]=THREE.MathUtils.damp(head.current[0],position[0],7,dt);
  head.current[1]=THREE.MathUtils.damp(head.current[1],position[1],7,dt);
  const f=facing.current,[x,z]=head.current;
  camera.position.set(x,1.65,z);camera.lookAt(x+Math.sin(f)*4,1.45,z+Math.cos(f)*4);
 });
 if(mode==="Eyes"||mode==="Third")return null;
 return <OrbitControls ref={ctl} enablePan={false} enableZoom minDistance={mode==="Yard"?18:mode==="Above"?6:5} maxDistance={mode==="Yard"?38:mode==="Above"?80:34} minPolarAngle={mode==="Above"||mode==="Yard"?.05:.35} maxPolarAngle={mode==="Above"||mode==="Yard"?1.1:1.45}/>;
}

/** Moves the character from the joystick: relative to the camera in third person, otherwise to the screen. */
function HomeStickMover({stick,mode,position,setPosition,facing}:{stick:StickValue;mode:CamMode;position:[number,number];setPosition:(p:[number,number])=>void;facing:{current:number}}){
 const cur=useRef<[number,number]>(position),since=useRef(0);
 const keys=useRef(new Set<string>());
 useEffect(()=>{
  const typing=(e:KeyboardEvent)=>{const t=e.target as HTMLElement|null;return !!t&&(["INPUT","TEXTAREA"].includes(t.tagName)||t.isContentEditable);};
  const dn=(e:KeyboardEvent)=>{if(typing(e))return;const k=e.key.toLowerCase();if(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"].includes(k)){keys.current.add(k);e.preventDefault();}};
  const up=(e:KeyboardEvent)=>{keys.current.delete(e.key.toLowerCase());};
  window.addEventListener("keydown",dn);window.addEventListener("keyup",up);
  return()=>{window.removeEventListener("keydown",dn);window.removeEventListener("keyup",up);};
 },[]);
 useFrame((_,dt)=>{
  dt=Math.min(dt,.05);
  const K=keys.current;
  let jx=stick.x,jy=stick.y;
  if(Math.hypot(jx,jy)<.06){jx=(K.has("d")||K.has("arrowright")?1:0)-(K.has("a")||K.has("arrowleft")?1:0);jy=(K.has("w")||K.has("arrowup")?1:0)-(K.has("s")||K.has("arrowdown")?1:0);}
  const mag=Math.min(1,Math.hypot(jx,jy));
  if(mag<.08){cur.current=position;since.current=0;return;}
  const sp=3.2*mag*dt;let x=cur.current[0],z=cur.current[1];
  if(mode==="Third"){const hd=Math.PI+camOrbit.yaw,fx=Math.sin(hd),fz=Math.cos(hd),rx=-fz,rz=fx;x+=(fx*jy+rx*jx)/mag*sp;z+=(fz*jy+rz*jx)/mag*sp;}
  else if(mode==="Eyes"){facing.current-=jx*dt*2.2;const f=facing.current;x+=Math.sin(f)*jy*sp;z+=Math.cos(f)*jy*sp;}
  else{x+=jx/mag*sp;z+=-jy/mag*sp;}
  const next:[number,number]=mode==="Yard"?[THREE.MathUtils.clamp(x,-20,20),THREE.MathUtils.clamp(z,-16,18)]:slide(cur.current,clampHome(x,z));
  cur.current=next;since.current+=dt;
  if(since.current>.07){since.current=0;setPosition(next);}
 });
 return null;
}

function HomeYard({player,position,setPosition,animation,lite}:{player:Player;position:[number,number];setPosition:(p:[number,number])=>void;animation:AvatarMode;lite:boolean}){
 return <group>
  <ambientLight intensity={lite?1.2:1.5}/><directionalLight position={[-10,18,10]} intensity={lite?1.2:2.2} castShadow={!lite}/>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.12,0]} receiveShadow onClick={e=>{e.stopPropagation();setPosition([THREE.MathUtils.clamp(e.point.x,-20,20),THREE.MathUtils.clamp(e.point.z,-16,18)]);}}><planeGeometry args={[44,38]}/><meshStandardMaterial color="#477d43"/></mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.04,7]}><planeGeometry args={[12,15]}/><meshStandardMaterial color="#b8b1a1"/></mesh>
  {Array.from({length:7},(_,i)=><mesh key={i} rotation={[-Math.PI/2,0,0]} position={[0,-.01,1+i*1.8]}><planeGeometry args={[3.4,1.2]}/><meshStandardMaterial color={i%2?"#d5cbb7":"#9d9b91"}/></mesh>)}
  <mesh position={[0,2,-10]}><boxGeometry args={[19,5.5,8]}/><meshStandardMaterial color="#d9c9a8"/></mesh><mesh position={[0,5,-10]}><boxGeometry args={[19.6,.5,8.5]}/><meshStandardMaterial color="#543b2e"/></mesh>
  <mesh position={[0,2.6,-5.85]}><boxGeometry args={[4.2,4.5,.18]}/><meshStandardMaterial color="#654a35"/></mesh><mesh position={[0,1.15,-5.72]}><boxGeometry args={[1.35,2.3,.12]}/><meshStandardMaterial color="#261e1a"/></mesh>
  {[-6,6].map(x=><group key={x} position={[x,2,-5.78]}><mesh><boxGeometry args={[3.1,2.2,.15]}/><meshStandardMaterial color="#654b36"/></mesh><mesh position={[0,0,.1]}><planeGeometry args={[2.8,1.9]}/><meshStandardMaterial color="#8cc1c5"/></mesh></group>)}
  {[-20,20].map(x=><mesh key={x} position={[x,1,1]}><boxGeometry args={[.45,2,34]}/><meshStandardMaterial color="#c7bda8"/></mesh>)}<mesh position={[0,1,-17]}><boxGeometry args={[40,.25,.45]}/><meshStandardMaterial color="#c7bda8"/></mesh>
  {[-20,-15,-10,-5,0,5,10,15,20].map(x=><mesh key={x} position={[x,1.1,19]}><boxGeometry args={[.55,2.2,.65]}/><meshStandardMaterial color="#d7cbb5"/></mesh>)}
  {[-12,-9,-6,-3,3,6,9,12].map(x=><mesh key={x} position={[x,1,19]}><boxGeometry args={[.12,1.7,.18]}/><meshStandardMaterial color="#292e2c" metalness={.6}/></mesh>)}
  {[-15,15].map(x=><group key={x} position={[x,0,5]}><mesh position={[0,.18,0]}><boxGeometry args={[5,.35,7]}/><meshStandardMaterial color="#705b43"/></mesh>{[-2,0,2].map(z=><mesh key={z} position={[0,1,z]}><sphereGeometry args={[1.05,10,8]}/><meshStandardMaterial color="#2e713d"/></mesh>)}</group>)}
  {[-17,17].map(x=><group key={x} position={[x,0,-8]}><mesh position={[0,3,0]}><cylinderGeometry args={[.22,.38,6,8]}/><meshStandardMaterial color="#765238"/></mesh>{Array.from({length:6},(_,i)=><mesh key={i} position={[Math.sin(i*Math.PI/3)*1.6,5.5,Math.cos(i*Math.PI/3)*1.6]} rotation={[0,0,Math.sin(i*Math.PI/3)*.3]}><coneGeometry args={[.35,3.2,5]}/><meshStandardMaterial color="#347a3e"/></mesh>)}</group>)}
  <group position={[-8,0,10]}><mesh position={[0,.65,0]}><boxGeometry args={[3,.18,1.1]}/><meshStandardMaterial color="#79563b"/></mesh></group>
  <group position={[9,0,9]}><mesh position={[0,.65,0]}><cylinderGeometry args={[1.1,1.1,.15,20]}/><meshStandardMaterial color="#5d4632"/></mesh></group>
  <Walker player={player} position={position} mode={animation}/><RoomCamera mode="Yard" position={position} facing={{current:Math.PI}}/>
 </group>;
}

function HomeWorld({goneWalls,extras,player,tier,position,setPosition,selected,setSelected,cameraMode,lite,animation,facing,placements,rearrange,onMoveItem}:{goneWalls:string[];extras:{pid:string;item:Furn}[];placements:Placements;rearrange:Rearrange|undefined;onMoveItem:(x:number,z:number)=>void;player:Player;tier:number;position:[number,number];setPosition:(p:[number,number])=>void;selected:InteriorObjectKey|null;setSelected:(id:InteriorObjectKey|null)=>void;cameraMode:CamMode;lite:boolean;animation:AvatarMode;facing:{current:number}}){
 return cameraMode==="Yard"?<HomeYard player={player} position={position} setPosition={setPosition} animation={animation} lite={lite}/>:<>
  <ambientLight intensity={lite?1.4:1.8}/><directionalLight position={[5,12,8]} intensity={lite?1.2:2.4} castShadow={!lite}/>
  <InteriorRoom tier={tier} layout="home" goneWalls={goneWalls} placements={placements} selected={selected} onSelect={setSelected} {...(rearrange?{rearrange}:{})} onFloorClick={(x,z)=>{setSelected(null);if(rearrange){onMoveItem(x,z);return;}setPosition(p=>slide(p,clampHome(x,z)));}}/>
  {extras.map(e=>{const pl=placements[e.pid]??{x:0,z:0,rot:0};const on=rearrange?.picked===e.pid;return <group key={e.pid} position={[pl.x,0,pl.z]} rotation={[0,pl.rot,0]} onClick={ev=>{if(rearrange){ev.stopPropagation();rearrange.onPick(e.pid);}}}><FurnitureProp item={e.item}/>{on&&<mesh position={[0,.06,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[Math.max(e.item.size_w,e.item.size_d)*.75,Math.max(e.item.size_w,e.item.size_d)*.75+.12,32]}/><meshBasicMaterial color="#fbbf24"/></mesh>}</group>;})}
  <Walker player={player} position={position} mode={animation} hidden={cameraMode==="Eyes"}/>
  <RoomCamera mode={cameraMode} position={position} facing={facing}/>
 </>;
}

export function HomeScene({player,housingTier,state,balance,mood,onExit,onOpenPhone,onOpenNeeds,onAction,action,progress,onCancel}:{player:Player;housingTier:number;state:HustleState|null;balance:number;mood:number;onExit:()=>void;onOpenPhone:()=>void;onOpenNeeds:()=>void;onAction:(action:string,label:string,duration:number)=>void;action:Activity|null;progress:number;onCancel:()=>void}){
 const[homeN,setHomeN]=useState(14);setHomeSize(homeN);
 useEffect(()=>{let alive=true;void getMyHome().then(h=>{const t=[h.home?.name,h.home?.property_type,h.home?.neighborhood,h.home?.zone].join(" ");if(alive)setHomeN(/estate/i.test(t)||housingTier>=4?18:14);}).catch(()=>undefined);return()=>{alive=false;};},[housingTier]);
 const[position,setPosition]=useState<[number,number]>([0,1.5]);
 const[now,setNow]=useState(new Date());
 const[tasksOpen,setTasksOpen]=useState(false),[activitiesOpen,setActivitiesOpen]=useState(false);
 const[tasksDone,setTasksDone]=useState<string[]>([]),[streak,setStreak]=useState(0);
 const taskList=[["eat","Eat a meal","🍲","eat_amala"],["fresh","Freshen up","🚿","bath"],["rest","Get some rest","🛏️","sleep"]] as const;
 useEffect(()=>{const t=window.setInterval(()=>setNow(new Date()),15000);return()=>window.clearInterval(t);},[]);
 useEffect(()=>{try{const raw=localStorage.getItem("michael-home-dailies-"+player.id);if(raw){const d=JSON.parse(raw);setStreak(Number(d.streak||0));if(d.day===new Date().toDateString())setTasksDone(d.done||[]);}}catch{}},[player.id]);
 const toggleTask=(id:string)=>{setTasksDone(old=>{const next=old.includes(id)?old.filter(x=>x!==id):[...old,id];let nextStreak=streak;const day=new Date().toDateString();let completedDay="";try{const saved=JSON.parse(localStorage.getItem("michael-home-dailies-"+player.id)||"{}");completedDay=saved.completedDay||"";}catch{}if(next.length===taskList.length&&old.length!==taskList.length&&completedDay!==day){nextStreak=streak+1;completedDay=day;}try{localStorage.setItem("michael-home-dailies-"+player.id,JSON.stringify({day,done:next,streak:nextStreak,completedDay}));}catch{}setStreak(nextStreak);return next;});};

 const[selected,setSelected]=useState<InteriorObjectKey|null>(null);
 const[placements,setPlacements]=useState<Placements>({});
 const[arranging,setArranging]=useState(false),[picked,setPicked]=useState<string|null>(null);
 const catalog=useCatalog(),{owned,reload:reloadOwned}=useOwned();const[shopOpen,setShopOpen]=useState(false);
 const extras=owned.filter(o=>!o.stored).map(o=>({pid:"pf:"+o.id,item:catalog.find(c=>c.id===o.item_id)!})).filter(e=>e.item);
 const storedItems=owned.filter(o=>o.stored).map(o=>({id:o.id,item:catalog.find(c=>c.id===o.item_id)!})).filter(e=>e.item);
 const[furnBusy,setFurnBusy]=useState(false);
 const storePicked=async(sell:boolean)=>{if(!picked||!picked.startsWith("pf:")||furnBusy)return;const id=picked.slice(3);setFurnBusy(true);try{if(sell){const r=await furnitureSell(id);toast.success(r.message);window.dispatchEvent(new CustomEvent("lagos-refresh-player"));}else{await furnitureSetStored(id,true);toast.success("Moved to storage.");}setPicked(null);reloadOwned();}catch(e){toast.error((e as Error).message);}finally{setFurnBusy(false);}};
 const placeStored=async(id:string)=>{if(furnBusy)return;setFurnBusy(true);try{await furnitureSetStored(id,false);reloadOwned();toast.success("Placed in your home.");}catch(e){toast.error((e as Error).message);}finally{setFurnBusy(false);}};
 const wallsKey="michael-home-walls-"+player.id;
 const[goneWalls,setGoneWalls]=useState<string[]>([]);
 useEffect(()=>{try{const raw=localStorage.getItem(wallsKey);if(raw)setGoneWalls(JSON.parse(raw));}catch{}},[wallsKey]);
 const saveGone=(n:string[])=>{setGoneWalls(n);try{localStorage.setItem(wallsKey,JSON.stringify(n));}catch{}};
 const isWallId=(id:string|null)=>!!id&&(id.startsWith("iw:")||extras.find(e=>e.pid===id)?.item.category==="Walls");
 HOME_RECTS=[
  ...innerWallList(getHomeSize()).filter(w=>!goneWalls.includes(w.id)).flatMap(w=>{const pl=placements["iw:"+w.id]??{x:w.x,z:w.z,rot:w.rot};return wallRects(pl.x,pl.z,pl.rot,w.len);}),
  ...extras.filter(e=>e.item.category==="Walls").flatMap(e=>{const pl=placements[e.pid];if(!pl)return[];const w=e.item.size_w;
   if(e.item.shape!=="walldoor")return wallRects(pl.x,pl.z,pl.rot,w);
   const side=(w-1)/2,c=Math.cos(pl.rot),sn=Math.sin(pl.rot),off=w/2-side/2;
   return[-1,1].flatMap(k=>wallRects(pl.x+k*off*c,pl.z-k*off*sn,pl.rot,side));})];
 const layoutKey="michael-home-layout-"+player.id;
 useEffect(()=>{try{const raw=localStorage.getItem(layoutKey);if(raw)setPlacements(JSON.parse(raw));}catch{}},[layoutKey]);
 useEffect(()=>{const miss=extras.filter(e=>!placements[e.pid]);if(!miss.length)return;const n={...placements};miss.forEach((e,i)=>{const k=Object.keys(placements).filter(x=>x.startsWith("pf:")).length+i;n[e.pid]={x:-4+(k%6)*1.6,z:3.6-Math.floor(k/6)*1.6,rot:0};});setPlacements(n);try{localStorage.setItem(layoutKey,JSON.stringify(n));}catch{}},[extras.length,placements]);
 const savePlacements=(next:Placements)=>{setPlacements(next);try{localStorage.setItem(layoutKey,JSON.stringify(next));}catch{}};
 const moveItem=(id:string,fn:(p:{x:number;z:number;rot:number})=>{x:number;z:number;rot:number})=>{const cur=placementOf(placements,id),n=fn(cur),[x,z]=clampHomeItem(n.x,n.z);savePlacements({...placements,[id]:{x,z,rot:n.rot}});};
 const nudge=(dx:number,dz:number)=>{if(!picked)return;const st=isWallId(picked)?1:.2;moveItem(picked,p=>({...p,x:p.x+Math.sign(dx)*st,z:p.z+Math.sign(dz)*st}));};
 const turn=(a:number)=>{if(picked)moveItem(picked,p=>({...p,rot:p.rot+(isWallId(picked)?Math.sign(a)*Math.PI/2:a)}));};
 const resetItem=()=>{if(!picked)return;const n={...placements};delete n[picked];savePlacements(n);};
 const resetAll=()=>{savePlacements({});saveGone([]);};
 const startArranging=()=>{setArranging(true);setPicked(null);setCameraMode(m=>m==="Third"||m==="Eyes"?"Above":m);setTasksOpen(false);setActivitiesOpen(false);};
 const[cameraMode,setCameraMode]=useState<CamMode>("Third");
 const stick=useRef<StickValue>({x:0,y:0}).current;
 const facing=useRef(Math.PI);
 const modeRef=useRef<CamMode>("Third");modeRef.current=cameraMode;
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
   if(modeRef.current==="Eyes"){facing.current-=dx*.5;const f=facing.current,fw=-dz;setPosition(([x,z])=>modeRef.current==="Yard"?[THREE.MathUtils.clamp(x+Math.sin(f)*fw,-20,20),THREE.MathUtils.clamp(z+Math.cos(f)*fw,-16,18)]:slide([x,z],clampHome(x+Math.sin(f)*fw,z+Math.cos(f)*fw)));}
   else setPosition(([x,z])=>modeRef.current==="Yard"?[THREE.MathUtils.clamp(x+dx,-20,20),THREE.MathUtils.clamp(z+dz,-16,18)]:slide([x,z],clampHome(x+dx,z+dz)));
   setSelected(null);
  };
  window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key);
 },[]);
 const nearest:(typeof INTERIOR_OBJECTS)[number]&{d:number}|undefined=undefined;   // the home is empty: activities live in the Activities menu
 const prompt=nearest&&nearest.d<2.6?nearest:null;
 const mode:AvatarMode=rideWalking?"walk":animationForActivity(action?.id);
 useEffect(()=>{const arriving=(e:Event)=>{const d=(e as CustomEvent).detail as {mode?:string}|undefined;setRideMessage(d?.mode==="walk"?"Walking out to your destination…":d?.mode==="car"?"Heading to your car outside…":"Your driver is on the way. Walking out to meet your ride…");setPosition([0,8.7]);setRideWalking(true);const t=window.setTimeout(()=>setRideWalking(false),2600);return()=>window.clearTimeout(t);};window.addEventListener("lagos-ride-arriving",arriving);return()=>window.removeEventListener("lagos-ride-arriving",arriving);},[]);
 return <div className="fixed inset-0 z-[120] bg-[#101511] text-white">
  <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 bg-[#101a14]/90 p-3 backdrop-blur-xl"><button onClick={onExit} className="rounded-full bg-white/10 px-3 py-2 text-xs font-bold">🚪 Go Outside</button><div className="min-w-0 text-center"><b className="block truncate text-sm">{homeName}</b><span className="text-[9px] text-white/45">{["","Face-Me-I-Face-You","Studio Apartment","Luxury Flat","Penthouse"][Math.min(4,Math.max(1,housingTier))]} · {homeItems} furnishings</span></div><div className="flex gap-1">{(["Third","Above","Yard","Inside","Eyes"] as const).map(m=><button key={m} onClick={()=>setCameraMode(m)} className={"rounded-lg px-1.5 py-2 text-[9px] font-bold "+(cameraMode===m?"bg-emerald-400 text-black":"bg-white/10")}>{m==="Third"?"3rd":m}</button>)}</div></div>

  <div className="absolute left-3 right-3 top-[4.15rem] z-30 grid grid-cols-[1fr_auto] gap-2 pointer-events-none">
   <div className="pointer-events-auto rounded-2xl border border-white/10 bg-[#091511]/90 p-2.5 shadow-xl backdrop-blur-xl">
    <div className="flex items-center justify-between gap-2"><b className="text-[10px] text-emerald-200">{now.toLocaleDateString("en-NG",{timeZone:"Africa/Lagos",weekday:"short",day:"numeric",month:"short"})}</b><span className="text-[10px] font-black">{now.toLocaleTimeString("en-NG",{timeZone:"Africa/Lagos",hour:"2-digit",minute:"2-digit"})}</span><span className="text-[10px]">🙂 {mood>=80?"Very happy":mood>=60?"Happy":mood>=40?"Okay":"Low mood"}</span><b className="text-[10px] text-emerald-200">{formatNaira(balance)}</b></div>
    <div className="mt-2 grid grid-cols-5 gap-1">{[["Hunger","🍲",state?.hunger],["Energy","⚡",state?.energy],["Hygiene","🧼",state?.hygiene],["Fun","🎮",state?.fun],["Health","❤️",state?.health]].map(([label,icon,value])=><button key={String(label)} onClick={onOpenNeeds} className="text-left"><span className="text-[9px]">{icon} <span className="text-white/65">{label}</span></span><span className="mt-1 block h-1 overflow-hidden rounded-full bg-white/15"><span className="block h-full rounded-full bg-emerald-400" style={{width:Math.max(0,Math.min(100,Number(value??75)))+"%"}}/></span></button>)}</div>
   </div>
   <div className="pointer-events-auto flex flex-col gap-1.5"><button onClick={()=>{setTasksOpen(v=>!v);setActivitiesOpen(false);}} className="rounded-xl border border-amber-300/30 bg-[#172018]/95 px-3 py-2 text-[10px] font-black text-amber-200">📅 Daily tasks · {tasksDone.length}/3 🔥{streak}</button><button onClick={()=>{setActivitiesOpen(v=>!v);setTasksOpen(false);}} className="rounded-xl border border-emerald-300/30 bg-[#10251d]/95 px-3 py-2 text-[10px] font-black text-emerald-200">⚡ Activities</button><button type="button" onClick={arranging?()=>setArranging(false):startArranging} className={"rounded-xl border px-3 py-2 text-[10px] font-black "+(arranging?"border-amber-300 bg-amber-300 text-black":"border-white/20 bg-[#10251d]/95 text-white")}>🛋️ {arranging?"Done":"Rearrange"}</button><button type="button" onClick={onOpenPhone} className="rounded-xl border border-white/20 bg-[#10251d]/95 px-3 py-2 text-[10px] font-black text-white">📱 Phone</button></div>
  </div>
  {tasksOpen&&<div className="absolute right-3 top-[9.5rem] z-50 w-[min(330px,calc(100%-24px))] rounded-2xl border border-amber-300/20 bg-[#0b1715]/95 p-3 shadow-2xl backdrop-blur-xl"><div className="mb-2 flex items-center justify-between"><b className="text-xs">Daily home goals</b><button onClick={()=>setTasksOpen(false)}>✕</button></div><p className="mb-2 text-[9px] text-white/50">Complete all three to build your daily streak.</p>{taskList.map(([id,label,icon])=><div key={id} className="mb-1 flex items-center gap-2 rounded-xl bg-white/[.06] p-2"><span>{icon}</span><b className="min-w-0 flex-1 text-[10px]">{label}</b><button onClick={()=>toggleTask(id)} className={"rounded-lg px-2 py-1 text-[9px] font-black "+(tasksDone.includes(id)?"bg-emerald-400 text-black":"bg-white/10")}>{tasksDone.includes(id)?"Done ✓":"Claim"}</button></div>)}<div className="mt-2 text-[10px] font-bold text-amber-200">🔥 {streak} day streak</div></div>}
  {activitiesOpen&&<div className="absolute right-3 top-[9.5rem] z-50 w-[min(330px,calc(100%-24px))] rounded-2xl border border-emerald-300/20 bg-[#0b1715]/95 p-3 shadow-2xl backdrop-blur-xl"><div className="mb-2 flex items-center justify-between"><b className="text-xs">Quick activities</b><button onClick={()=>setActivitiesOpen(false)}>✕</button></div>{taskList.map(([id,label,icon,action])=><button key={id} onClick={()=>{onAction(action,label,action==="sleep"?30:action==="bath"?12:8);setActivitiesOpen(false);}} className="mb-1 flex w-full items-center gap-2 rounded-xl bg-white/[.06] p-2 text-left text-[10px] font-bold">{icon} {label}<span className="ml-auto text-emerald-200">Start →</span></button>)}<button onClick={()=>{onOpenNeeds();setActivitiesOpen(false);}} className="mt-1 w-full rounded-xl bg-white/10 p-2 text-[10px] font-bold">Open all needs & activities</button></div>}
  <div className="absolute inset-0 pt-14 pb-28"><Canvas shadows={!lite} dpr={lite?[1,1]:[1,1.35]} camera={{position:[0,getHomeSize()+7,getHomeSize()*.34],fov:44,near:.1}} onPointerMissed={e=>{if(e.type==="click")setSelected(null);}}><HomeWorld goneWalls={goneWalls} extras={extras} player={player} tier={housingTier} position={position} setPosition={setPosition} selected={selected} setSelected={id=>{setSelected(id);if(id){const o=placementOf(placements,id);setPosition(clampHome(o.x+(o.x>0?-1.4:1.4),o.z+1.2));}}} cameraMode={cameraMode} lite={lite} animation={mode} facing={facing} placements={placements} rearrange={arranging?{picked,onPick:setPicked}:undefined} onMoveItem={(x,z)=>{if(picked)moveItem(picked,p=>({...p,x,z}));}}/><HomeStickMover stick={stick} mode={cameraMode} position={position} setPosition={setPosition} facing={facing}/></Canvas></div>
  {!arranging&&<div className="absolute bottom-12 left-9 z-30"><Joystick value={stick} size={joystickSize()}/></div>}
  {arranging&&<div className="absolute inset-x-3 bottom-3 z-40 max-h-[42vh] overflow-y-auto rounded-2xl border border-amber-300/30 bg-[#101a14]/95 p-3 shadow-2xl">
   <div className="mb-2 flex items-center justify-between"><b className="text-xs text-amber-200">{picked?(picked.startsWith("iw:")?"🧱 Moving inner wall":picked.startsWith("pf:")?`${extras.find(e=>e.pid===picked)?.item.icon??""} Moving ${extras.find(e=>e.pid===picked)?.item.name??"item"}`:`${MOVABLE_LABELS[picked]?.icon??""} Moving ${MOVABLE_LABELS[picked]?.label??picked}`):"Tap furniture or an inner wall 🧱 to pick it up"}</b><button onClick={()=>setArranging(false)} className="rounded-lg bg-amber-300 px-3 py-1 text-[10px] font-black text-black">Done</button></div>
   {picked?<div className="flex items-center gap-2"><div className="grid grid-cols-3 gap-1">{[["",0,0],["▲",0,-.5],["",0,0],["◀",-.5,0],["●",0,0],["▶",.5,0],["",0,0],["▼",0,.5],["",0,0]].map(([l,dx,dz],i)=>l&&l!=="●"?<button key={i} onClick={()=>nudge(Number(dx),Number(dz))} className="h-9 w-9 rounded-lg bg-white/10 text-sm font-black">{l}</button>:<span key={i} className="h-9 w-9"/>)}</div>
    <div className="flex flex-1 flex-col gap-1"><div className="flex gap-1"><button onClick={()=>turn(-Math.PI/4)} className="flex-1 rounded-lg bg-white/10 py-2 text-[10px] font-black">⟲ Rotate</button><button onClick={()=>turn(Math.PI/4)} className="flex-1 rounded-lg bg-white/10 py-2 text-[10px] font-black">Rotate ⟳</button></div><div className="flex gap-1"><button onClick={resetItem} className="flex-1 rounded-lg bg-white/10 py-2 text-[10px] font-bold">Reset item</button><button onClick={()=>setPicked(null)} className="flex-1 rounded-lg bg-white/10 py-2 text-[10px] font-bold">Drop</button></div>{picked.startsWith("iw:")&&<div className="flex gap-1"><button onClick={()=>{saveGone([...goneWalls,picked.slice(3)]);setPicked(null);toast.success("Wall removed to storage.");}} className="flex-1 rounded-lg bg-sky-400/25 py-2 text-[10px] font-black text-sky-100">📦 Remove wall (store)</button></div>}{picked.startsWith("pf:")&&(()=>{const it=extras.find(e=>e.pid===picked)?.item;return <div className="flex gap-1"><button disabled={furnBusy} onClick={()=>void storePicked(false)} className="flex-1 rounded-lg bg-sky-400/25 py-2 text-[10px] font-black text-sky-100 disabled:opacity-50">📦 Store</button><button disabled={furnBusy} onClick={()=>void storePicked(true)} className="flex-1 rounded-lg bg-red-400/25 py-2 text-[10px] font-black text-red-100 disabled:opacity-50">Sell ₦{Math.floor((it?.price??0)*.6).toLocaleString("en-NG")}</button></div>;})()}</div></div>
   :<div className="flex flex-wrap gap-1">{([] as string[]).map(id=><button key={id} onClick={()=>setPicked(id)} className="rounded-lg bg-white/10 px-2 py-1.5 text-[10px] font-bold">{MOVABLE_LABELS[id]?.icon} {MOVABLE_LABELS[id]?.label}</button>)}{extras.map(e=><button key={e.pid} onClick={()=>setPicked(e.pid)} className="rounded-lg bg-amber-300/15 px-2 py-1.5 text-[10px] font-bold text-amber-100">{e.item.icon} {e.item.name}</button>)}{goneWalls.filter(id=>innerWallList(getHomeSize()).some(w=>w.id===id)).map(id=><button key={id} onClick={()=>{saveGone(goneWalls.filter(x=>x!==id));const n={...placements};delete n["iw:"+id];savePlacements(n);toast.success("Wall put back.");}} className="rounded-lg bg-sky-400/20 px-2 py-1.5 text-[10px] font-bold text-sky-100">📦 Place wall piece</button>)}{storedItems.map(e=><button key={e.id} disabled={furnBusy} onClick={()=>void placeStored(e.id)} className="rounded-lg bg-sky-400/20 px-2 py-1.5 text-[10px] font-bold text-sky-100">📦 Place {e.item.name}</button>)}<button onClick={()=>setShopOpen(true)} className="rounded-lg bg-amber-300 px-2 py-1.5 text-[10px] font-black text-black">🛒 Buy furniture & decor</button><button onClick={resetAll} className="rounded-lg bg-red-400/20 px-2 py-1.5 text-[10px] font-bold text-red-200">Reset all</button></div>}
   {shopOpen&&<FurnitureShop onClose={()=>setShopOpen(false)} onBought={reloadOwned} balance={balance}/>}
  {picked&&<p className="mt-2 text-[9px] text-white/45">Tip: tap an empty spot on the floor to place it there.</p>}
  </div>}
  {prompt&&!action&&!arranging&&<div className="absolute bottom-5 left-1/2 z-40 -translate-x-1/2 rounded-2xl border border-emerald-300/30 bg-[#101a14]/95 p-3 shadow-2xl"><p className="mb-2 text-xs font-bold">{prompt.icon} {prompt.label}</p><button onClick={()=>onAction(prompt.action,prompt.label,prompt.duration)} className="rounded-xl bg-emerald-400 px-5 py-2 text-xs font-black text-black">Confirm activity</button></div>}
  {action&&<div className="absolute inset-x-4 bottom-24 z-40 rounded-2xl border border-white/10 bg-[#101a14]/95 p-4 shadow-2xl"><div className="flex items-center justify-between"><b className="text-sm">{action.kind==="work"?"💼 ":""}{action.label}</b><button onClick={onCancel} className="text-xs font-bold text-red-300">Tap to cancel ×</button></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-emerald-400 transition-[width]" style={{width:(progress*100)+"%"}}/></div><p className="mt-1 text-right text-[9px] text-white/40">{Math.round(progress*100)}% · {Math.max(0,Math.ceil(action.duration*(1-progress)))}s left</p></div>}
 </div>;
}
export { INTERIOR_BOUNDS };
