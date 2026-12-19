import { supabase as typedSupabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { getMyHome } from "@/lib/game";
import { myAvatarUrl, characterUrl } from "@/lib/characters";
import { rp } from "@/lib/civic";
import { useHomeLook, lightFactor } from "@/lib/homeLook";
import { HomeMenu, YardPanel } from "@/components/game/HomeMenu";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEmote, stopEmote, playEmote } from "@/lib/emote";
import { mountOf, baseY, isHost, actionsFor, type HomeAction } from "@/lib/homeItems";
import { Spin, LightFx, TvScreen } from "@/components/game/ApplianceFx";
import { applianceKind, applianceOn, setAppliance, useAppliances, usePower, usePowerTicks, powerNow, toggleDevice, buyFuel, hasPower, lagosNight, WEIGHT, type ApplianceKind } from "@/lib/power";
import { STATIONS, playStation, radioNow } from "@/lib/homeRadio";
import { estateStock, STOCK_MARK, STOCK_MARK2, stockPid, stockItemId, type Rect as StockRect } from "@/lib/estateDecor";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { PlayerAvatar3D, lookExtras, avatarUrlFor } from "@/components/game/PlayerAvatar3D";
import { FurnitureProp } from "@/components/game/FurnitureProp";
import { ArrangeUI } from "@/components/game/ArrangeUI";
import { useCatalog, useOwned, furnitureSell, furnitureSetStored, furnitureBuy, homeStyleGet, homeStyleSet, type Furn } from "@/lib/furniture";
import { XmasYard, XmasInterior, useXmas } from "@/components/world/ChristmasExtras";
import { moveInput } from "@/components/world/playerPos";
import { combat, jumpOffset, startJump, tickStamina } from "@/lib/combat";
import { FLOOR_H, ST, LIFT, coreOrigin, coreRot, coreToWorld, clampCore, setCorePos, stairY, upperWalls, upperWallSegs } from "@/components/game/estateCore";
import { InteriorRoom, INTERIOR_OBJECTS, INTERIOR_BOUNDS, clampInterior, clampItem, clampHome, clampHomeItem, innerWalls as innerWallList, setHomeSize, getHomeSize, placementOf, HOME_DECOR, MOVABLE_LABELS, type InteriorObjectKey, type Placements, type Rearrange } from "@/components/game/InteriorRoom";
import { findInteriorPath, snapInteriorCell } from "@/lib/interiorPathfinding";
import { isWorkJob } from "@/lib/lagosHustle";
import { Joystick, type StickValue } from "@/components/game/Joystick";
import { joystickSize } from "@/lib/phoneApps";
import { camOrbit, resetOrbit, attachOrbitDrag } from "@/components/world/playerPos";
import { getGraphicsProfile, isLiteGraphics } from "@/lib/graphics";
import type { Player } from "@/lib/game";
import { formatNaira, type HustleState } from "@/lib/lagosHustle";

export type AvatarMode="idle"|"walk"|"eat"|"sleep"|"bathe"|"sit"|"work";
export function animationForActivity(id?:string|null):AvatarMode{
 if(!id)return "idle";
 if(isWorkJob(id))return "work";
 const map:Record<string,AvatarMode>={eat_amala:"eat",sleep:"sleep",bath:"bathe",restroom:"sit",watch_tv:"sit",play_games:"sit",dance:"sit"};
 return map[id]??"idle";
}
type Activity={id:string;label:string;duration:number;started:number;kind?:"home"|"work"};

const HOME_SPEED={v:0,t:0};
let HOME_TAP=0;
function Walker({player,position,mode,hidden=false}:{player:Player;position:[number,number];mode:AvatarMode;hidden?:boolean}){
 const ref=useRef<THREE.Group>(null);
 const moving=useRef(false),speedRef=useRef(0);
 const[walking,setWalking]=useState(false); const emote=useEmote();useEffect(()=>{if(walking)stopEmote();},[walking]);
 useFrame((_,dt)=>{
  const g=ref.current;if(!g)return;
  if(HOME_POSE.on){
   g.rotation.order="YXZ";g.position.x=THREE.MathUtils.damp(g.position.x,HOME_POSE.x,9,dt);g.position.z=THREE.MathUtils.damp(g.position.z,HOME_POSE.z,9,dt);g.position.y=THREE.MathUtils.damp(g.position.y,HOME_POSE.y+LIFT.y,9,dt);
   const dy=((HOME_POSE.yaw-g.rotation.y+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;g.rotation.y+=dy*(1-Math.exp(-10*dt));g.rotation.x=THREE.MathUtils.damp(g.rotation.x,HOME_POSE.pitch,9,dt);
   speedRef.current=0;if(moving.current){moving.current=false;setWalking(false);}
   if(Math.hypot(position[0]-HOME_POSE.x,position[1]-HOME_POSE.z)>.7)HOME_POSE.on=false;
   return;
  }
  if(Math.abs(g.position.y-LIFT.y)>.001||Math.abs(g.rotation.x)>.001){g.position.y=LIFT.busy?LIFT.y:THREE.MathUtils.damp(g.position.y,LIFT.y,10,dt);g.rotation.x=THREE.MathUtils.damp(g.rotation.x,0,10,dt);}
  { const jo=LIFT.busy?0:jumpOffset(); if(jo>0)g.position.y=LIFT.y+jo; }
  const dx=position[0]-g.position.x,dz=position[1]-g.position.z;
  g.position.x=THREE.MathUtils.damp(g.position.x,position[0],7,dt);
  g.position.z=THREE.MathUtils.damp(g.position.z,position[1],7,dt);
  {const raw=performance.now()-HOME_SPEED.t<220?HOME_SPEED.v:Math.min(Math.hypot(dx,dz)*7,2.6);speedRef.current+=(raw-speedRef.current)*(1-Math.exp(-(raw>speedRef.current?10:14)*dt));if(speedRef.current<.05)speedRef.current=0;}
  const isMoving=Math.hypot(dx,dz)>.15;
  const steering=performance.now()-HOME_FACE.t<250;
  if(steering||isMoving){const tgt=steering?HOME_FACE.yaw:Math.atan2(dx,dz);const dd=((tgt-g.rotation.y+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;g.rotation.y+=dd*(1-Math.exp(-14*dt));}
  if(isMoving!==moving.current){moving.current=isMoving;setWalking(isMoving);}
 });
 return <group ref={ref} visible={!hidden}><PlayerAvatar3D url={myAvatarUrl(player.gender)} gender={player.gender} name={player.display_name||player.username||"You"} animation={mode==="idle"&&walking?"walk":(mode==="idle"&&emote?emote:mode)} speedRef={speedRef} style={{skin:player.skin_tone,hair:player.hair_style,hairColor:player.hair_color,shirt:player.shirt_color||player.avatar,outfit:player.outfit_style,...lookExtras(player).faceBuild}} clothes={lookExtras(player).clothes} worn={player.worn} scale={.85}/></group>;
}
type Rect={cx:number;cz:number;hx:number;hz:number};
let HOME_RECTS:Rect[]=[];
const TABLE_TOPPERS_R=["Electronics","Decor","Lighting","Equipment"];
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
/** Waypoints the player is currently walking along (tap-to-walk). Cleared by the joystick. */
let HOME_PATH:[number,number][]=[];
/** Direction the player is steering (set by the joystick/keys), so the avatar faces where it is going. */
/** Furniture is modelled at real size but the avatar is scaled down; shrink loose furniture to match so a chair/desk/bed is not taller than the person. Walls, doors, rugs stay full size. */
const FURN_K=(it:{category?:string;shape?:string})=>/wall|door|rug|floor/i.test((it.category||"")+" "+(it.shape||""))?1:.68;
const HOME_FACE={yaw:0,t:0};
/** While set, the avatar uses a piece of furniture: it snaps onto it (seat, bed, shower, toilet) with the right height, facing and pitch instead of standing beside it. */
const HOME_POSE={on:false,x:0,y:0,z:0,yaw:0,pitch:0};
const findPath=(from:[number,number],to:[number,number]):[number,number][]=>{
 const N=getHomeSize(),h=N/2-.4;
 const bounds={xMax:h,zMin:-h,zMax:h};
 const blocked=(x:number,z:number)=>!rectFree(x,z);
 const goal=snapInteriorCell(...clampHome(to[0],to[1]));
 const direct=findInteriorPath(from,goal,blocked,bounds);
 if(direct!==null)return direct;
 // If a player taps furniture, choose the nearest reachable 1m tile beside it.
 let best:[number,number][]|null=null,bestDistance=Infinity;
 for(let radius=1;radius<=4&&!best;radius++){
  for(let dx=-radius;dx<=radius;dx++)for(let dz=-radius;dz<=radius;dz++){
   if(Math.max(Math.abs(dx),Math.abs(dz))!==radius)continue;
   const candidate:[number,number]=[goal[0]+dx,goal[1]+dz];
   const path=findInteriorPath(from,candidate,blocked,bounds);
   if(path===null)continue;
   const distance=dx*dx+dz*dz;
   if(distance<bestDistance){bestDistance=distance;best=path;}
  }
 }
 return best??[];
};
const walkTo=(from:[number,number],to:[number,number])=>{HOME_PATH=findPath(from,clampHome(to[0],to[1]));};
function HomePathMover({position,setPosition}:{position:[number,number];setPosition:(p:[number,number])=>void}){
 const cur=useRef<[number,number]>(position),since=useRef(0);
 useFrame((_,dt)=>{
  dt=Math.min(dt,.05);
  const next=HOME_PATH[0];
  if(!next){cur.current=position;since.current=0;return;}
  const[tx,tz]=next;let[x,z]=cur.current;const dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz),step=2.1*dt;
  if(d>1e-4){HOME_FACE.yaw=Math.atan2(dx,dz);HOME_FACE.t=performance.now();}
  if(d<=step){x=tx;z=tz;HOME_PATH.shift();}else{x+=dx/d*step;z+=dz/d*step;}
  cur.current=[x,z];since.current+=dt;
  if(since.current>.05||!HOME_PATH.length){since.current=0;setPosition([x,z]);}
 });
 return null;
}
const wallRects=(x:number,z:number,rot:number,len:number,t=.12):Rect[]=>{const q=Math.abs(Math.sin(rot))>.7;return[{cx:x,cz:z,hx:q?t/2:len/2,hz:q?len/2:t/2}];};
type CamMode="Third"|"Above"|"Inside"|"Eyes"|"Yard";
/** Camera for the player's room. Above = high and slightly tilted over the whole room, Inside = front-on view into the room,
 * Eyes = first person at head height, looking where you walk. */
function RoomCamera({mode,position,facing,floorLevel=1}:{mode:CamMode;position:[number,number];facing:{current:number};floorLevel?:number}){
 const{camera}=useThree();
 const ctl=useRef<any>(null);
 const head=useRef<[number,number]>([position[0],position[1]]);
 const{gl}=useThree();
 // third person: drag the screen to orbit around the character, pinch / wheel to zoom
 useEffect(()=>{if(mode!=="Third")return;resetOrbit();return attachOrbitDrag(gl.domElement,camOrbit,{minPitch:-.1,maxPitch:.8,minZoom:.5,maxZoom:1.8});},[mode,gl]);
 useEffect(()=>{
  const c=camera as THREE.PerspectiveCamera;
  if(mode==="Third"){head.current=[position[0],position[1]];c.fov=58;c.near=.1;c.updateProjectionMatrix();return;}
  const floorY=LIFT.y;lastY.current=LIFT.y;
  if(mode==="Above")camera.position.set(0,getHomeSize()+9+floorY,getHomeSize()*.36);
  else if(mode==="Yard")camera.position.set(0,31,18);
  else if(mode==="Inside")camera.position.set(0,9.5+floorY,16);
  c.fov=mode==="Eyes"?72:mode==="Yard"?50:44;c.near=.1;c.updateProjectionMatrix();
  if(ctl.current){ctl.current.target.set(0,mode==="Yard"?0:floorY+(mode==="Above"?0:1),mode==="Yard"?6:0);ctl.current.update();}
  if(mode==="Eyes"){head.current=[position[0],position[1]];}
 },[mode,floorLevel]);// eslint-disable-line react-hooks/exhaustive-deps
 const lastY=useRef(LIFT.y);
 useFrame((_,dt)=>{
  if(mode==="Above"||mode==="Inside"){const d=LIFT.y-lastY.current;lastY.current=LIFT.y;if(Math.abs(d)>1e-5){camera.position.y+=d;if(ctl.current){ctl.current.target.y+=d;ctl.current.update();}}return;}
  lastY.current=LIFT.y;
  if(mode==="Third"){
   head.current[0]=THREE.MathUtils.damp(head.current[0],position[0],9,dt);head.current[1]=THREE.MathUtils.damp(head.current[1],position[1],9,dt);
   const hd=Math.PI+camOrbit.yaw,z=camOrbit.zoom,back=4.6*z*Math.cos(camOrbit.pitch*.7),h=2.4*z+Math.sin(camOrbit.pitch)*4.6*z;
   const[cx,cz]=clampHome(head.current[0]-Math.sin(hd)*back,head.current[1]-Math.cos(hd)*back);
   const floorY=LIFT.y;camera.position.set(cx,Math.min(h,2.8)+floorY,cz);camera.lookAt(head.current[0]+Math.sin(hd)*1.6,1.35+floorY,head.current[1]+Math.cos(hd)*1.6);
   return;
  }
  if(mode!=="Eyes")return;
  head.current[0]=THREE.MathUtils.damp(head.current[0],position[0],7,dt);
  head.current[1]=THREE.MathUtils.damp(head.current[1],position[1],7,dt);
  const f=facing.current,[x,z]=head.current;
  const floorY=LIFT.y;camera.position.set(x,1.65+floorY,z);camera.lookAt(x+Math.sin(f)*4,1.45+floorY,z+Math.cos(f)*4);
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
  const dn=(e:KeyboardEvent)=>{if(typing(e))return;const k=e.key.toLowerCase();if(k===" "){startJump();e.preventDefault();return;}if(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright","shift"].includes(k)){keys.current.add(k);e.preventDefault();}};
  const up=(e:KeyboardEvent)=>{keys.current.delete(e.key.toLowerCase());};
  window.addEventListener("keydown",dn);window.addEventListener("keyup",up);
  return()=>{window.removeEventListener("keydown",dn);window.removeEventListener("keyup",up);};
 },[]);
 useFrame((_,dt)=>{
  if(LIFT.busy){cur.current=position;return;}
  dt=Math.min(dt,.05);
  const K=keys.current;
  let jx=stick.x,jy=stick.y;
  if(Math.hypot(jx,jy)<.06){jx=(K.has("d")||K.has("arrowright")?1:0)-(K.has("a")||K.has("arrowleft")?1:0);jy=(K.has("w")||K.has("arrowup")?1:0)-(K.has("s")||K.has("arrowdown")?1:0);}
  const mag=Math.min(1,Math.hypot(jx,jy));
  if(mag<.08){cur.current=position;since.current=0;return;}
  HOME_PATH=[];
  const run=(moveInput.run||K.has("shift"))&&!combat.tired;tickStamina(run,dt);
  HOME_SPEED.v=(run?5.4:2.3)*mag;HOME_SPEED.t=performance.now();const sp=HOME_SPEED.v*dt;let x=cur.current[0],z=cur.current[1];
  if(mode==="Third"){const hd=Math.PI+camOrbit.yaw,fx=Math.sin(hd),fz=Math.cos(hd),rx=-fz,rz=fx;x+=(fx*jy+rx*jx)/mag*sp;z+=(fz*jy+rz*jx)/mag*sp;}
  else if(mode==="Eyes"){facing.current-=jx*dt*2.2;const f=facing.current;x+=Math.sin(f)*jy*sp;z+=Math.cos(f)*jy*sp;}
  else{x+=jx/mag*sp;z+=-jy/mag*sp;}
  const next:[number,number]=mode==="Yard"?[THREE.MathUtils.clamp(x,-20,20),THREE.MathUtils.clamp(z,-16,18)]:slide(cur.current,clampHome(x,z));
  if(Math.hypot(next[0]-cur.current[0],next[1]-cur.current[1])>1e-4){HOME_FACE.yaw=Math.atan2(next[0]-cur.current[0],next[1]-cur.current[1]);HOME_FACE.t=performance.now();}
  cur.current=next;since.current+=dt;
  if(since.current>.07){since.current=0;setPosition(next);}
 });
 return null;
}

/** Drag the picked piece with a finger: press on it (or near it) and slide. Rotating the camera still works anywhere else. */
function DragMove({enabled,pos,onDrag}:{enabled:boolean;pos:[number,number]|null;onDrag:(x:number,z:number)=>void}){
 const{gl,camera}=useThree();const cb=useRef(onDrag),pp=useRef(pos);cb.current=onDrag;pp.current=pos;
 useEffect(()=>{
  if(!enabled)return;const el=gl.domElement;let active=false,id=-1,raf=0,last:[number,number]|null=null;
  const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-(LIFT.y+.01)),rc=new THREE.Raycaster(),pt=new THREE.Vector3();
  const hit=(e:PointerEvent)=>{const r=el.getBoundingClientRect();rc.setFromCamera(new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1),camera);return rc.ray.intersectPlane(plane,pt)?[pt.x,pt.z] as [number,number]:null;};
  const down=(e:PointerEvent)=>{if(e.target!==el||!pp.current)return;const h=hit(e);if(!h)return;if(Math.hypot(h[0]-pp.current[0],h[1]-pp.current[1])>1.8)return;
   active=true;id=e.pointerId;e.stopPropagation();HOME_TAP=performance.now();};
  const move=(e:PointerEvent)=>{if(!active||e.pointerId!==id)return;const h=hit(e);if(!h)return;last=h;HOME_TAP=performance.now();if(!raf)raf=requestAnimationFrame(()=>{raf=0;if(last)cb.current(last[0],last[1]);});};
  const up=(e:PointerEvent)=>{if(e.pointerId!==id)return;active=false;HOME_TAP=performance.now();};
  window.addEventListener("pointerdown",down,true);window.addEventListener("pointermove",move,true);window.addEventListener("pointerup",up,true);window.addEventListener("pointercancel",up,true);
  return()=>{window.removeEventListener("pointerdown",down,true);window.removeEventListener("pointermove",move,true);window.removeEventListener("pointerup",up,true);window.removeEventListener("pointercancel",up,true);if(raf)cancelAnimationFrame(raf);};
 },[enabled,gl,camera]);
 return null;
}

/** DOM-level tap-to-move so a tap works in Above/Inside views even if the 3D click is swallowed. */
function TapMove({enabled,onTap}:{enabled:boolean;onTap:(x:number,z:number)=>void}){
 const{gl,camera}=useThree();const cb=useRef(onTap);cb.current=onTap;
 useEffect(()=>{
  if(!enabled)return;const el=gl.domElement;let d:{x:number;y:number;t:number;id:number}|null=null,multi=0;
  const down=(e:PointerEvent)=>{multi++;d=multi>1?null:{x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId};};
  const up=(e:PointerEvent)=>{multi=Math.max(0,multi-1);const s0=d;d=null;if(!s0||s0.id!==e.pointerId)return;
   if(Math.hypot(e.clientX-s0.x,e.clientY-s0.y)>10||performance.now()-s0.t>500)return;
   const r=el.getBoundingClientRect(),nx=((e.clientX-r.left)/r.width)*2-1,ny=-((e.clientY-r.top)/r.height)*2+1;
   window.setTimeout(()=>{if(performance.now()-HOME_TAP<450)return;
    const rc=new THREE.Raycaster();rc.setFromCamera(new THREE.Vector2(nx,ny),camera);
    const pt=new THREE.Vector3();if(rc.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-(LIFT.y+.01)),pt))cb.current(pt.x,pt.z);},70);};
  const cancel=()=>{multi=0;d=null;};
  el.addEventListener("pointerdown",down);el.addEventListener("pointerup",up);el.addEventListener("pointercancel",cancel);
  return()=>{el.removeEventListener("pointerdown",down);el.removeEventListener("pointerup",up);el.removeEventListener("pointercancel",cancel);};
 },[enabled,gl,camera]);
 return null;
}

function HomeYard({player,position,setPosition,animation,lite}:{player:Player;position:[number,number];setPosition:(p:[number,number])=>void;animation:AvatarMode;lite:boolean}){
 const xm=useXmas(),lk=lightFactor(useHomeLook());
 return <group>
  <ambientLight intensity={(lite?1.2:1.5)*lk}/><directionalLight position={[-10,18,10]} intensity={(lite?1.2:2.2)*lk} castShadow={!lite}/>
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
  {/* hedges along the front wall and either side of the path */}
  {[-17,-13,-9,-5,5,9,13,17].map(x=><mesh key={"hf"+x} position={[x,.55,17.2]}><boxGeometry args={[3.2,1.1,1]}/><meshStandardMaterial color="#2b6a38"/></mesh>)}
  {[-2.6,2.6].flatMap(x=>[-3,0,3,6,9,12].map(z=><mesh key={"hp"+x+z} position={[x*1.45,.4,z+4]}><boxGeometry args={[.7,.8,2.6]}/><meshStandardMaterial color="#2f7440"/></mesh>))}
  {/* flower beds */}
  {([[-9,2],[9,2],[-11,12],[11,12]] as const).map(([x,z],i)=><group key={"fb"+i} position={[x,0,z]}><mesh position={[0,.15,0]}><boxGeometry args={[4,.3,2]}/><meshStandardMaterial color="#6b4b34"/></mesh>{Array.from({length:8},(_,k)=><mesh key={k} position={[-1.5+k*.43,.45,(k%2?.35:-.35)]}><sphereGeometry args={[.2,8,6]}/><meshStandardMaterial color={["#e7487a","#f2c230","#f08a2a","#b765e0"][(k+i)%4] ?? "#e7487a"}/></mesh>)}</group>)}
  {/* lamp posts */}
  {([[-3.2,3],[3.2,3],[-3.2,11],[3.2,11]] as const).map(([x,z],i)=><group key={"lp"+i} position={[x,0,z]}><mesh position={[0,1.5,0]}><cylinderGeometry args={[.07,.1,3,8]}/><meshStandardMaterial color="#25292b" metalness={.6}/></mesh><mesh position={[0,3.1,0]}><sphereGeometry args={[.25,10,8]}/><meshStandardMaterial color="#ffe9a8" emissive="#ffd36b" emissiveIntensity={.9}/></mesh></group>)}
  {/* fountain */}
  <group position={[0,0,13.5]}><mesh position={[0,.25,0]}><cylinderGeometry args={[1.9,2.1,.5,24]}/><meshStandardMaterial color="#b9b2a2"/></mesh><mesh position={[0,.5,0]}><cylinderGeometry args={[1.6,1.6,.06,24]}/><meshStandardMaterial color="#4aa3c9" roughness={.2}/></mesh><mesh position={[0,1,0]}><cylinderGeometry args={[.18,.28,1,10]}/><meshStandardMaterial color="#b9b2a2"/></mesh><mesh position={[0,1.6,0]}><sphereGeometry args={[.32,10,8]}/><meshStandardMaterial color="#8fd3ee" transparent opacity={.8}/></mesh></group>
  {/* benches */}
  {([[-7,9,0],[7,9,0],[-13,-2,Math.PI/2],[13,-2,-Math.PI/2]] as const).map(([x,z,r],i)=><group key={"bn"+i} position={[x,0,z]} rotation={[0,r,0]}><mesh position={[0,.5,0]}><boxGeometry args={[2.4,.14,.7]}/><meshStandardMaterial color="#79563b"/></mesh><mesh position={[0,.95,-.3]}><boxGeometry args={[2.4,.6,.1]}/><meshStandardMaterial color="#79563b"/></mesh>{[-1,1].map(k=><mesh key={k} position={[k*1.0,.25,0]}><boxGeometry args={[.12,.5,.6]}/><meshStandardMaterial color="#2a2d2f"/></mesh>)}</group>)}
  {/* round trees + planters */}
  {([[-15,14],[15,14],[-17,-2],[17,-2],[-6,-15],[6,-15]] as const).map(([x,z],i)=><group key={"tr"+i} position={[x,0,z]}><mesh position={[0,1.2,0]}><cylinderGeometry args={[.2,.3,2.4,8]}/><meshStandardMaterial color="#6b4a30"/></mesh><mesh position={[0,3.1,0]}><sphereGeometry args={[1.6,12,10]}/><meshStandardMaterial color="#2f7d3f"/></mesh></group>)}
  {[-2.2,2.2].map(x=><mesh key={"pl"+x} position={[x,.4,-5.2]}><cylinderGeometry args={[.5,.4,.8,10]}/><meshStandardMaterial color="#8a5a3c"/></mesh>)}
  {[-2.2,2.2].map(x=><mesh key={"pf"+x} position={[x,1.05,-5.2]}><sphereGeometry args={[.55,10,8]}/><meshStandardMaterial color="#3a8a45"/></mesh>)}
  <YardPet/>{xm&&<XmasYard lite={lite}/>}<Walker player={player} position={position} mode={animation}/><RoomCamera mode="Yard" position={position} facing={{current:Math.PI}}/>
 </group>;
}

/** Runs the stair climb / lift ride: the character walks to the stairs (or lift), climbs along the flight, and the floor switches half-way. */
function EstateDriver({position,setPosition,floorLevel,onFloor,size,onTop}:{position:[number,number];setPosition:(p:[number,number])=>void;floorLevel:number;onFloor:(n:number)=>void;size:number;onTop:(n:number)=>void}){
 const S=useRef({ph:"idle",t:0,cur:1,to:1,via:"stairs" as "stairs"|"lift",dir:1,fresh:true,settle:0,since:0,sw:false,lastF:1});
 const fl=useRef(floorLevel);fl.current=floorLevel;const pos=useRef(position);pos.current=position;
 const go=(p:string)=>{S.current.ph=p;S.current.t=0;S.current.fresh=true;S.current.sw=false;};
 const near=(x:number,z:number,r=.45)=>!HOME_PATH.length&&Math.hypot(pos.current[0]-x,pos.current[1]-z)<r;
 const finish=()=>{const s=S.current;LIFT.busy=false;s.ph="idle";s.settle=.4;onTop(0);};
 useFrame((_,dt0)=>{
  const dt=Math.min(dt0,.05),s=S.current,H=FLOOR_H;
  if(s.ph==="idle"){
   if(s.settle>0){s.settle-=dt;LIFT.y=(s.to-1)*H;return;}
   if(!LIFT.busy)LIFT.y=(fl.current-1)*H;
   const c=LIFT.cmd;if(!c)return;LIFT.cmd=null;LIFT.busy=true;
   s.cur=fl.current;s.to=c.to;s.via=c.via;s.dir=c.to>s.cur?1:-1;onTop(Math.max(s.cur,s.to));go(c.via==="stairs"?"toFoot":"toLobby");return;
  }
  s.t+=dt;
  if(s.ph==="toFoot"||s.ph==="toLobby"){
   const[tx,tz]=s.ph==="toLobby"?coreToWorld(size,0,1.7):coreToWorld(size,s.dir>0?ST.footX:ST.exitX,ST.z);
   if(s.fresh){s.fresh=false;walkTo(pos.current,[tx,tz]);return;}
   if(near(tx,tz)||s.t>14){HOME_PATH=[];setPosition([tx,tz]);go(s.ph==="toFoot"?"climb":"call");}
   return;
  }
  if(s.ph==="climb"){
   const u=Math.min(1,s.t/3.6),xl=s.dir>0?ST.footX+(ST.exitX-ST.footX)*u:ST.exitX+(ST.footX-ST.exitX)*u;
   LIFT.y=(s.dir>0?s.cur-1:s.cur-2)*H+stairY(xl);HOME_FACE.yaw=(s.dir>0?Math.PI/2:-Math.PI/2)+coreRot();HOME_FACE.t=performance.now();
   s.since+=dt;if(s.since>.06||u>=1){s.since=0;setPosition(coreToWorld(size,xl,ST.z));}
   if(u>=.5&&!s.sw){s.sw=true;onFloor(s.cur+s.dir);}
   if(u>=1){s.cur+=s.dir;if(s.cur===s.to){finish();}else go("toFoot");}
   return;
  }
  const open=(k:number)=>{LIFT.door=Math.min(1,Math.max(0,LIFT.door+k*dt*1.4));return k>0?LIFT.door>=1:LIFT.door<=0;};
  if(s.ph==="call"){
   const tgt=(s.cur-1)*H;
   if(Math.abs(LIFT.car-tgt)>.02){if(LIFT.door>0){open(-1);return;}LIFT.car+=Math.sign(tgt-LIFT.car)*Math.min(Math.abs(tgt-LIFT.car),2.6*dt);return;}
   LIFT.car=tgt;go("open1");return;
  }
  if(s.ph==="open1"){if(open(1)){setPosition(coreToWorld(size,0,-.05));HOME_FACE.yaw=Math.PI+coreRot();HOME_FACE.t=performance.now();go("enter");}return;}
  if(s.ph==="enter"){HOME_FACE.yaw=Math.PI+coreRot();HOME_FACE.t=performance.now();if(s.t>1.1)go("close1");return;}
  if(s.ph==="close1"){if(open(-1))go("ride");return;}
  if(s.ph==="ride"){
   const tgt=(s.to-1)*H,d=tgt-LIFT.car,sp=Math.min(2.2,.6+Math.abs(d)*1.2);
   LIFT.car+=Math.sign(d)*Math.min(Math.abs(d),sp*dt);LIFT.y=LIFT.car;
   const idx=Math.round(LIFT.car/H)+1;if(idx!==s.lastF&&Math.abs(LIFT.car-(idx-1)*H)<H*.5){s.lastF=idx;onFloor(idx);}
   if(Math.abs(d)<.005){LIFT.car=tgt;LIFT.y=tgt;go("open2");}
   return;
  }
  if(s.ph==="open2"){LIFT.y=LIFT.car;if(open(1)){setPosition(coreToWorld(size,0,1.9));HOME_FACE.yaw=coreRot();HOME_FACE.t=performance.now();go("exit");}return;}
  if(s.ph==="exit"){if(s.t>1.1)go("close2");return;}
  if(s.ph==="close2"){if(open(-1)){s.cur=s.to;finish();}}
 });
 return null;
}
function HomeWorld({wallColor,tileColor,elevOf,onInteract,goneWalls,extras,player,tier,position,setPosition,selected,setSelected,cameraMode,lite,animation,facing,placements,rearrange,onMoveItem,floorLevel,estateFloors,topShown,onFloor,onTop}:{wallColor:string|null;tileColor:string|null;elevOf:(pid:string)=>number;onInteract:(pid:string)=>void;goneWalls:string[];extras:{pid:string;item:Furn}[];placements:Placements;rearrange:Rearrange|undefined;onMoveItem:(x:number,z:number)=>void;player:Player;tier:number;position:[number,number];setPosition:(p:[number,number])=>void;selected:InteriorObjectKey|null;setSelected:(id:InteriorObjectKey|null)=>void;cameraMode:CamMode;lite:boolean;animation:AvatarMode;facing:{current:number};floorLevel:number;estateFloors:number;topShown:number;onFloor:(n:number)=>void;onTop:(n:number)=>void}){
 const pw=usePower(),ap=useAppliances(),powered=hasPower(pw);void ap;
 const lk=lightFactor(useHomeLook())*(powered?1:lagosNight()?.4:.85),xm=useXmas();
 const running=(pid:string,k:ApplianceKind|null)=>{if(!k)return false;if(k==="fridge")return powered;if(k==="power")return !!pw?.devices.find(d=>d.id===pid.slice(3))?.on;return powered&&applianceOn(pid,k);};
 // only the six nearest switched-on lights/screens on this floor cast real light (phones cope badly with more)
 const lit=new Set(extras.filter(e=>(placements[e.pid]?.f??1)===floorLevel&&["light","tv"].includes(applianceKind(e.item)??"")&&running(e.pid,applianceKind(e.item))).map(e=>({pid:e.pid,d:Math.hypot((placements[e.pid]?.x??0)-position[0],(placements[e.pid]?.z??0)-position[1])})).sort((a,b)=>a.d-b.d).slice(0,6).map(x=>x.pid));
 return cameraMode==="Yard"?<HomeYard player={player} position={position} setPosition={setPosition} animation={animation} lite={lite}/>:<>
  <group>
   {estateFloors>=3&&<EstateDriver position={position} setPosition={setPosition} floorLevel={floorLevel} onFloor={onFloor} size={getHomeSize()} onTop={onTop}/>}
   <ambientLight intensity={(lite?1.4:1.8)*lk}/><directionalLight position={[5,12,8]} intensity={(lite?1.2:2.4)*lk} castShadow={!lite}/>
   <InteriorRoom ceiling={cameraMode==="Third"||cameraMode==="Eyes"} tier={tier} layout="home" goneWalls={goneWalls} wallColor={wallColor} tileColor={tileColor} placements={placements} selected={selected} onSelect={setSelected} estateFloors={estateFloors} floorLevel={floorLevel} topShown={topShown} {...(rearrange?{rearrange}:{})} onFloorClick={(x,z)=>{HOME_TAP=performance.now();setSelected(null);if(rearrange){onMoveItem(x,z);return;}walkTo(position,[x,z]);}}/>
   <DragMove enabled={!!rearrange?.picked&&(cameraMode==='Above'||cameraMode==='Inside')} pos={rearrange?.picked?(rearrange.picked==="lift:core"?coreOrigin(getHomeSize()):(()=>{const q=placementOf(placements,rearrange.picked);return[q.x,q.z] as [number,number];})()):null} onDrag={onMoveItem}/>
   <TapMove enabled={cameraMode==='Above'||cameraMode==='Inside'} onTap={(x,z)=>{if(Math.abs(x)>getHomeSize()/2||Math.abs(z)>getHomeSize()/2)return;setSelected(null);if(rearrange){onMoveItem(x,z);return;}walkTo(position,[x,z]);}}/>
   {Array.from({length:estateFloors>=3?Math.max(floorLevel,topShown):1},(_,i)=>i+1).map(fn=><group key={"fl"+fn} position={[0,(fn-1)*FLOOR_H,0]}>{extras.filter(e=>(placements[e.pid]?.f??1)===fn).map(e=>{const pl=placements[e.pid]??{x:0,z:0,rot:0};const on=rearrange?.picked===e.pid;const ak=applianceKind(e.item),rn=running(e.pid,ak);return <group key={e.pid} position={[pl.x,elevOf(e.pid),pl.z]} rotation={[0,pl.rot,0]} onClick={ev=>{ev.stopPropagation();if(fn!==floorLevel)return;if(rearrange)rearrange.onPick(e.pid);else onInteract(e.pid);}}><group scale={FURN_K(e.item)}>{ak==="fan"?<Spin on={rn} sway={!/ceiling/.test(((e.item as any).id||"")+"")}><FurnitureProp item={e.item} paint={wallColor||"#1d2742"}/></Spin>:<FurnitureProp item={e.item} paint={wallColor||"#1d2742"}/>}</group>{rn&&ak==="tv"&&<TvScreen w={e.item.size_w} h={e.item.size_h} d={e.item.size_d} y={Math.max(.15,e.item.size_h*.58)} lite={lite}/>}{rn&&ak&&["light","tv","console","pc","speaker"].includes(ak)&&<LightFx kind={ak as "light"} y={Math.max(.2,e.item.size_h*.7)} real={fn===floorLevel&&!lite&&lit.has(e.pid)}/>}{on&&<mesh position={[0,.06-elevOf(e.pid),0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[Math.max(e.item.size_w,e.item.size_d)*.75,Math.max(e.item.size_w,e.item.size_d)*.75+.12,32]}/><meshBasicMaterial color="#fbbf24"/></mesh>}</group>;})}</group>)}
   {xm&&<XmasInterior w={getHomeSize()-.6} d={getHomeSize()-.6} h={FLOOR_H-.4} night={1} seed={2} trees={2}/>}
   <Walker player={player} position={position} mode={animation} hidden={cameraMode==="Eyes"}/>
   {floorLevel<=1&&<HomeResidents/>}
  </group>
  <RoomCamera mode={cameraMode} position={position} facing={facing} floorLevel={floorLevel}/>
 </>;
}

function YardPet(){
 const[pet,setPet]=useState<{kind:string;name:string}|null>(null);
 const ref=useRef<THREE.Group>(null),st=useRef({x:5,z:8,tx:5,tz:8,w:0,t:0});
 useEffect(()=>{let on=true;void rp<{pet:{kind:string;name:string}|null}>("yard_state").then(v=>{if(on)setPet(v.pet);}).catch(()=>{});return()=>{on=false;};},[]);
 useFrame((_,dt)=>{const g=ref.current,s=st.current;if(!g)return;dt=Math.min(dt,.05);s.t+=dt;const dx=s.tx-s.x,dz=s.tz-s.z,d=Math.hypot(dx,dz);
  if(d>.2){const sp=1.6*dt;s.x+=dx/d*sp;s.z+=dz/d*sp;g.rotation.y=Math.atan2(dx,dz);g.position.y=Math.abs(Math.sin(s.t*12))*.05;}
  else{g.position.y=0;s.w-=dt;if(s.w<=0){s.tx=(Math.random()*2-1)*9;s.tz=3+Math.random()*10;s.w=2+Math.random()*5;}}
  g.position.x=s.x;g.position.z=s.z;});
 if(!pet)return null;
 const dog=pet.kind==="dog",c=dog?"#a9743d":"#d9d2c5",k=dog?1:.78;
 return <group ref={ref} scale={k}>
  <mesh position={[0,.42,0]} castShadow><boxGeometry args={[.34,.3,.78]}/><meshStandardMaterial color={c}/></mesh>
  <mesh position={[0,.62,.46]} castShadow><boxGeometry args={[.28,.26,.3]}/><meshStandardMaterial color={c}/></mesh>
  <mesh position={[0,.58,.64]}><boxGeometry args={[.14,.1,.12]}/><meshStandardMaterial color="#2b2118"/></mesh>
  <mesh position={[.1,.78,.44]}><boxGeometry args={[.07,.14,.07]}/><meshStandardMaterial color={dog?"#6e4723":c}/></mesh>
  <mesh position={[-.1,.78,.44]}><boxGeometry args={[.07,.14,.07]}/><meshStandardMaterial color={dog?"#6e4723":c}/></mesh>
  <mesh position={[0,.55,-.5]} rotation={[.7,0,0]}><boxGeometry args={[.07,.07,.4]}/><meshStandardMaterial color={c}/></mesh>
  {[[.12,.2],[-.12,.2],[.12,-.2],[-.12,-.2]].map(([x,z],i)=><mesh key={i} position={[x!,.14,z!]}><boxGeometry args={[.08,.28,.08]}/><meshStandardMaterial color={c}/></mesh>)}
 </group>;
}
type Resident={key:string;name:string;gender:"male"|"female";kind:"child"|"help";scale:number};
function kidSize(age:number){return Math.max(.3,Math.min(.9,.3+age*.035));}
function ResidentWalker({r,i,bound}:{r:Resident;i:number;bound:number}){
 const ref=useRef<THREE.Group>(null),goal=useRef({x:(i%2?1:-1)*(1.5+i),z:-1.5+i,wait:Math.random()*3}),st=useRef({x:(i%2?1:-1)*(1.5+i),z:-1.5+i});
 const[walking,setWalking]=useState(false),mv=useRef(false);
 useFrame((_,dt)=>{const g=ref.current;if(!g)return;dt=Math.min(dt,.05);const s=st.current,t=goal.current;
  const dx=t.x-s.x,dz=t.z-s.z,d=Math.hypot(dx,dz);let m=false;
  if(d>.15){const sp=(r.kind==="child"?.9:1.1)*dt;s.x+=dx/d*sp;s.z+=dz/d*sp;m=true;g.rotation.y+=((((Math.atan2(dx,dz)-g.rotation.y+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2))-Math.PI)*(1-Math.exp(-8*dt));}
  else{t.wait-=dt;if(t.wait<=0){t.x=(Math.random()*2-1)*bound;t.z=(Math.random()*2-1)*bound;t.wait=3+Math.random()*7;}}
  g.position.set(s.x,0,s.z);if(m!==mv.current){mv.current=m;setWalking(m);}});
 return <group ref={ref}><PlayerAvatar3D url={r.kind==="child"?characterUrl("kid",r.gender)+"&ks="+r.scale.toFixed(2):avatarUrlFor(r.gender)} gender={r.gender} name={r.name} animation={walking?"walk":"idle"} {...(r.kind==="help"?{style:{shirt:"#2f7d5b"}}:{})}/></group>;
}
function HomeResidents(){
 const[list,setList]=useState<Resident[]>([]);
 useEffect(()=>{let on=true;void rp<{children:any[];help:{name:string;gender:string}|null}>("household_view").then(v=>{if(!on)return;
  const out:Resident[]=[];
  for(const c of v.children??[]){if(c.at_school)continue;out.push({key:"c"+c.id,name:c.name,gender:c.gender==="female"?"female":"male",kind:"child",scale:kidSize(Number(c.age)||5)});}
  if(v.help)out.push({key:"help",name:v.help.name,gender:v.help.gender==="male"?"male":"female",kind:"help",scale:1});
  setList(out);}).catch(()=>{});return()=>{on=false;};},[]);
 const b=Math.max(1.5,getHomeSize()/2-1.6);
 return <>{list.map((r,i)=><ResidentWalker key={r.key} r={r} i={i} bound={b}/>)}</>;
}
export function HomeScene({player,housingTier,state,balance,mood,onExit,onOpenPhone,onOpenNeeds,onAction,action,progress,onCancel}:{player:Player;housingTier:number;state:HustleState|null;balance:number;mood:number;onExit:()=>void;onOpenPhone:()=>void;onOpenNeeds:()=>void;onAction:(action:string,label:string,duration:number)=>void;action:Activity|null;progress:number;onCancel:()=>void}){
 const[homeN,setHomeN]=useState(14);setHomeSize(homeN);
 const[estateFloors,setEstateFloors]=useState(1),[floorLevel,setFloorLevel]=useState(1),[climbTo,setClimbTo]=useState(0);
 const goFloor=(to:number,via:"stairs"|"lift")=>{if(LIFT.busy||to===floorLevel||to<1||to>estateFloors)return;LIFT.busy=true;LIFT.cmd={to,via};setClimbTo(to);};
 const[isEstate,setIsEstate]=useState(false),[expansionOpen,setExpansionOpen]=useState(false),[expanding,setExpanding]=useState(false);
 useEffect(()=>{let alive=true;void getMyHome().then(h=>{
  const home=h.home as any;
  const district=String(home?.location_slug??"").toLowerCase();
  const buildingType=String(home?.location_building_type??"").toLowerCase();
  const propertyType=String(home?.property_type??"").toLowerCase();
  const estate=district==="michael-estates"||buildingType==="estate"||propertyType==="estate";
  const apartment=district==="michael-apartments"||buildingType==="apartments"||propertyType==="apartment";
  const size=estate?Math.max(35,Math.min(60,Number(home?.interior_size??35))):apartment?24:14;
  // Estate homes always include all three storeys; old records with a stale 1-floor value
  // must not hide the stair/elevator controls.
  const floors=estate?3:1;
  if(alive){setIsEstate(estate);setHomeN(size);setHomeSize(size);setEstateFloors(floors);setFloorLevel(1);setClimbTo(0);LIFT.busy=false;LIFT.cmd=null;LIFT.car=0;LIFT.y=0;LIFT.door=0;}
 }).catch(()=>undefined);return()=>{alive=false;};},[housingTier]);
 const[position,setPosition]=useState<[number,number]>([0,1.5]);
 const[now,setNow]=useState(new Date());
 const[tasksOpen,setTasksOpen]=useState(false),[activitiesOpen,setActivitiesOpen]=useState(false);
 const[tasksDone,setTasksDone]=useState<string[]>([]),[streak,setStreak]=useState(0);
 const taskList=[["eat","Eat a meal","🍲","eat_amala"],["fresh","Freshen up","🚿","bath"],["rest","Get some rest","🛏️","sleep"]] as const;
 const quickActivities=[["Eat a meal","🍲","eat_amala",8],["Sleep / rest","🛏️","sleep",30],["Watch TV","📺","watch_tv",10],["Play video games","🎮","play_games",12],["Dance","💃","dance",15],["Take a bath","🚿","bath",12]] as const;
 useEffect(()=>{const t=window.setInterval(()=>setNow(new Date()),15000);return()=>window.clearInterval(t);},[]);
 useEffect(()=>{try{const raw=localStorage.getItem("michael-home-dailies-"+player.id);if(raw){const d=JSON.parse(raw);setStreak(Number(d.streak||0));if(d.day===new Date().toDateString())setTasksDone(d.done||[]);}}catch{}},[player.id]);
 const toggleTask=(id:string)=>{setTasksDone(old=>{const next=old.includes(id)?old.filter(x=>x!==id):[...old,id];let nextStreak=streak;const day=new Date().toDateString();let completedDay="";try{const saved=JSON.parse(localStorage.getItem("michael-home-dailies-"+player.id)||"{}");completedDay=saved.completedDay||"";}catch{}if(next.length===taskList.length&&old.length!==taskList.length&&completedDay!==day){nextStreak=streak+1;completedDay=day;}try{localStorage.setItem("michael-home-dailies-"+player.id,JSON.stringify({day,done:next,streak:nextStreak,completedDay}));}catch{}setStreak(nextStreak);return next;});};

 const[selected,setSelected]=useState<InteriorObjectKey|null>(null);
 const[placements,setPlacements]=useState<Placements>({});
 const[arranging,setArranging]=useState(false),[picked,setPicked]=useState<string|null>(null),[panelMin,setPanelMin]=useState(false);
 const catalog=useCatalog(),{owned,reload:reloadOwned,loaded:ownedLoaded}=useOwned();const[shopOpen,setShopOpen]=useState(false);
 const[cart,setCart]=useState<{cid:string;item:Furn}[]>([]);
 const[styleSaved,setStyleSaved]=useState<{wall:string|null;tile:string|null}>({wall:null,tile:null});
 const[styleDraft,setStyleDraft]=useState<{wall:string|null;tile:string|null}>({wall:null,tile:null});
 const[stylePrices,setStylePrices]=useState({paint:10000,tile:20000,tax:0});
 const[paletteOpen,setPaletteOpen]=useState(false),[committing,setCommitting]=useState(false);
 const[interactId,setInteractId]=useState<string|null>(null);
 const[localAct,setLocalAct]=useState<{label:string;until:number;duration:number}|null>(null);
 useEffect(()=>{let alive=true;void homeStyleGet().then(h=>{if(!alive)return;const v={wall:h.wall,tile:h.tile};setStyleSaved(v);setStyleDraft(v);setStylePrices({paint:h.paint_price,tile:h.tile_price,tax:Number(h.sales_tax)||0});}).catch(()=>undefined);return()=>{alive=false;};},[]);
 // stock = the furniture every estate comes with (free, not owned); a placement with f:0 means the player removed it
 const stockExtras=Object.keys(placements).filter(k=>k.startsWith("sd:")&&k!==STOCK_MARK&&(placements[k]?.f??1)>0).map(k=>({pid:k,item:catalog.find(c=>c.id===stockItemId(k))!})).filter(e=>e.item);
 const extras=[...owned.filter(o=>!o.stored).map(o=>({pid:"pf:"+o.id,item:catalog.find(c=>c.id===o.item_id)!})).filter(e=>e.item),...stockExtras,...cart.map(c=>({pid:"cart:"+c.cid,item:c.item}))];
 const styleCost=(styleDraft.wall!==styleSaved.wall?stylePrices.paint:0)+(styleDraft.tile!==styleSaved.tile?stylePrices.tile:0);
 const cartCost=cart.reduce((a,c)=>a+c.item.price,0)+styleCost;
 const cartWithTax=Math.ceil(cartCost*(1+stylePrices.tax/100));
 const storedItems=owned.filter(o=>o.stored).map(o=>({id:o.id,item:catalog.find(c=>c.id===o.item_id)!})).filter(e=>e.item);
 const[furnBusy,setFurnBusy]=useState(false);
 const storePicked=async(sell:boolean)=>{if(picked?.startsWith("sd:")){const cur=placements[picked];if(cur){savePlacements({...placements,[picked]:{...cur,f:0}});toast.success("Removed from your home.");}setPicked(null);return;}if(!picked||!picked.startsWith("pf:")||furnBusy)return;const id=picked.slice(3);setFurnBusy(true);try{if(sell){const r=await furnitureSell(id);toast.success(r.message);window.dispatchEvent(new CustomEvent("lagos-refresh-player"));}else{await furnitureSetStored(id,true);toast.success("Moved to storage.");}setPicked(null);reloadOwned();}catch(e){toast.error((e as Error).message);}finally{setFurnBusy(false);}};
 const placeStored=async(id:string)=>{if(furnBusy)return;setFurnBusy(true);try{await furnitureSetStored(id,false);reloadOwned();setShopOpen(false);setPicked("pf:"+id);toast.success("Placed in your home. Tap the floor to move it.");}catch(e){toast.error((e as Error).message);}finally{setFurnBusy(false);}};
 const wallsKey="michael-home-walls-"+player.id;
 const[goneWalls,setGoneWalls]=useState<string[]>([]);
 useEffect(()=>{try{const raw=localStorage.getItem(wallsKey);if(raw)setGoneWalls(JSON.parse(raw));}catch{}},[wallsKey]);
 const saveGone=(n:string[])=>{setGoneWalls(n);try{localStorage.setItem(wallsKey,JSON.stringify(n));}catch{}};
 const isWallId=(id:string|null)=>!!id&&(id.startsWith("iw:")||id.startsWith("uw:")||extras.find(e=>e.pid===id)?.item.category==="Walls");

 const liftPl=placements["lift:core"];setCorePos(liftPl?[liftPl.x,liftPl.z]:null,liftPl?.rot??0);
 const multiF=isEstate&&estateFloors>=3,onF=(pid:string)=>(placements[pid]?.f??1)===floorLevel,[cox,coz]=coreOrigin(getHomeSize());
 HOME_RECTS=[
  ...(multiF?[{cx:cox,cz:coz,hx:1.1,hz:1.1},(()=>{const[sx,sz]=coreToWorld(getHomeSize(),(ST.x0+ST.x1)/2,ST.z),q=Math.abs(Math.round(coreRot()/(Math.PI/2)))%2===1,a=(ST.x1-ST.x0)/2+.1,b=ST.w/2+.1;return{cx:sx,cz:sz,hx:q?b:a,hz:q?a:b};})()]:[]),
  ...(floorLevel>1?(multiF?upperWallSegs(getHomeSize(),floorLevel).filter(g=>!goneWalls.includes(g.id)&&(!g.hidden||placements["uw:"+g.id])).flatMap(g=>{const pl=placements["uw:"+g.id]??{x:g.x,z:g.z,rot:g.rot};return wallRects(pl.x,pl.z,pl.rot,g.len);}):[]):innerWallList(getHomeSize()).filter(w=>!goneWalls.includes(w.id)).flatMap(w=>{const pl=placements["iw:"+w.id]??{x:w.x,z:w.z,rot:w.rot};return wallRects(pl.x,pl.z,pl.rot,w.len);})),
  ...extras.filter(e=>e.item.category==="Walls"&&onF(e.pid)).flatMap(e=>{const pl=placements[e.pid];if(!pl)return[];const w=e.item.size_w;
   if(e.item.shape!=="walldoor")return wallRects(pl.x,pl.z,pl.rot,w);
   const side=(w-1)/2,c=Math.cos(pl.rot),sn=Math.sin(pl.rot),off=w/2-side/2;
   return[-1,1].flatMap(k=>wallRects(pl.x+k*off*c,pl.z-k*off*sn,pl.rot,side));}),
  ...extras.filter(e=>onF(e.pid)&&!e.pid.startsWith("cart:")&&e.item.category!=="Walls"&&mountOf(e.item)==="floor"&&!/rug|carpet|mat\b|curtain/.test(e.item.id)&&!(TABLE_TOPPERS_R.includes(e.item.category)&&hostTopOf(e.pid)>0)&&Math.min(e.item.size_w,e.item.size_d)>=.3&&(e.item.size_h??1)>=.3).map(e=>{const pl=placements[e.pid];if(!pl)return null;const c=Math.abs(Math.cos(pl.rot)),sn=Math.abs(Math.sin(pl.rot)),w=e.item.size_w*.8,d=e.item.size_d*.8;return{cx:pl.x,cz:pl.z,hx:(w*c+d*sn)/2,hz:(w*sn+d*c)/2};}).filter((r):r is Rect=>!!r)];
 const layoutKey="michael-home-layout-"+player.id;
 useEffect(()=>{try{const raw=localStorage.getItem(layoutKey);if(raw)setPlacements(JSON.parse(raw));}catch{}},[layoutKey]);
 const[layoutReady,setLayoutReady]=useState(false);
 useEffect(()=>{if(!layoutReady)return;const miss=extras.filter(e=>!placements[e.pid]);if(!miss.length)return;const n={...placements};miss.forEach((e,i)=>{const k=Object.keys(placements).filter(x=>x.startsWith("pf:")||x.startsWith("cart:")).length+i;const base={x:-4+(k%6)*1.6,z:3.6-Math.floor(k/6)*1.6,rot:0,f:floorLevel};n[e.pid]=mountOf(e.item)==="wall"?{...snapToWall(base.x,base.z,e.item),f:floorLevel}:base;});setPlacements(n);try{localStorage.setItem(layoutKey,JSON.stringify(n));}catch{}},[extras.length,placements,layoutReady]);
 useEffect(()=>{let on=true;setLayoutReady(false);void(async()=>{
  try{const{data}=await(typedSupabase as any).rpc("home_layout_get");
   if(on&&data&&data.placements&&Object.keys(data.placements).length){setPlacements(data.placements);setGoneWalls(Array.isArray(data.walls)?data.walls:[]);try{localStorage.setItem(layoutKey,JSON.stringify(data.placements));localStorage.setItem(wallsKey,JSON.stringify(data.walls??[]));}catch{}}
  }catch{}
  if(on)setLayoutReady(true);
 })();return()=>{on=false;};},[player.id]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{if(!layoutReady||!Object.keys(placements).length)return;const t=window.setTimeout(()=>{void(typedSupabase as any).rpc("home_layout_save",{_placements:placements,_walls:goneWalls});},1500);return()=>window.clearTimeout(t);},[layoutReady,placements,goneWalls]);
 const savePlacements=(next:Placements)=>{setPlacements(next);try{localStorage.setItem(layoutKey,JSON.stringify(next));}catch{}};
 // First time an estate is opened, furnish every floor from the catalogue (free). Never overwrites anything the player already placed.
 useEffect(()=>{
  if(!layoutReady||!ownedLoaded||!isEstate||estateFloors<3||!catalog.length||placements[STOCK_MARK2])return;
  const hadV1=!!placements[STOCK_MARK],size=getHomeSize(),[cx,cz]=coreOrigin(size),rect=(x:number,z:number,w:number,d:number,rot:number):StockRect=>{const q=Math.abs(Math.sin(rot))>.7;return{cx:x,cz:z,hx:(q?d:w)/2,hz:(q?w:d)/2};};
  const mine:Record<number,StockRect[]>={1:[],2:[],3:[]};
  for(const e of extras){const pl=placements[e.pid];if(!pl||e.item.category==="Walls")continue;(mine[pl.f??1]??=[]).push(rect(pl.x,pl.z,e.item.size_w,e.item.size_d,pl.rot));}
  for(const o of [...INTERIOR_OBJECTS.map(o=>o.id),...HOME_DECOR.map(d=>d.id)]){const q=placementOf(placements,o);mine[1]!.push({cx:q.x,cz:q.z,hx:1.3,hz:1.3});}
  const have=new Set(catalog.map(c=>c.id));
  const spots=estateStock({size,core:{x:cx,z:cz,rot:coreRot()},floors:estateFloors,blocked:f=>mine[f]??[]}).filter(sp=>have.has(sp.id)&&(!hadV1||/ceiling_fan/.test(sp.id)));
  const next:Placements={...placements,[STOCK_MARK]:{x:0,z:0,rot:0,f:0},[STOCK_MARK2]:{x:0,z:0,rot:0,f:0}};
  spots.forEach((sp,i)=>{next[stockPid(hadV1?500+i:i,sp.id)]={x:sp.x,z:sp.z,rot:sp.rot,f:sp.f};});
  savePlacements(next);
 },[layoutReady,ownedLoaded,isEstate,estateFloors,catalog.length,placements]);// eslint-disable-line react-hooks/exhaustive-deps
 // ---- electricity: a minute-by-minute meter tick, and the radio plays while any powered speaker is switched on ----
 const pwS=usePower(),apMap=useAppliances(),loadRef=useRef(0);void apMap;
 loadRef.current=extras.reduce((t,e)=>{const k=applianceKind(e.item);if(!k||k==="power"||(placements[e.pid]?.f??1)<=0)return t;return t+((k==="fridge"||applianceOn(e.pid,k))?WEIGHT[k]:0);},0);
 usePowerTicks(()=>loadRef.current);
 const speakerOn=hasPower(pwS)&&extras.some(e=>applianceKind(e.item)==="speaker"&&(placements[e.pid]?.f??1)>0&&applianceOn(e.pid,"speaker")),radioByUs=useRef(false);
 useEffect(()=>{if(speakerOn&&!radioNow()){playStation(STATIONS[0]!.id);radioByUs.current=true;}else if(!speakerOn&&radioByUs.current){playStation(null);radioByUs.current=false;}},[speakerOn]);
 useEffect(()=>()=>{if(radioByUs.current)playStation(null);},[]);
 const wallLines=()=>{const N=getHomeSize(),h=N/2;const per=[{x:0,z:-h,rot:0,len:N},{x:0,z:h,rot:0,len:N},{x:-h,z:0,rot:Math.PI/2,len:N},{x:h,z:0,rot:Math.PI/2,len:N}];
  const inner=floorLevel>1&&multiF?upperWallSegs(N,floorLevel).filter(g=>!goneWalls.includes(g.id)&&(!g.hidden||placements["uw:"+g.id])).map(g=>{const q=placements["uw:"+g.id];return q?{x:q.x,z:q.z,rot:q.rot,len:g.len}:{x:g.x,z:g.z,rot:g.rot,len:g.len};}):innerWallList(N).filter(w=>!goneWalls.includes(w.id)).map(w=>{const q=placements["iw:"+w.id];return q?{x:q.x,z:q.z,rot:q.rot,len:w.len}:{x:w.x,z:w.z,rot:w.rot,len:w.len};});return[...per,...inner];};
 /** Hang a wall item on the nearest wall face, facing into the room. */
 const snapToWall=(x:number,z:number,item:Furn)=>{let best:{w:{x:number;z:number;rot:number;len:number};d:number}|null=null;
  for(const w of wallLines()){const horiz=Math.abs(Math.sin(w.rot))<.7;const along=horiz?Math.max(Math.abs(x-w.x)-w.len/2,0):Math.max(Math.abs(z-w.z)-w.len/2,0),across=horiz?Math.abs(z-w.z):Math.abs(x-w.x),d=Math.hypot(along,across);if(!best||d<best.d)best={w,d};}
  if(!best)return{x,z,rot:0};const w=best.w,horiz=Math.abs(Math.sin(w.rot))<.7,off=.1+item.size_d/2+.02,half=Math.max(0,w.len/2-item.size_w/2);
  if(horiz){const sg=(z-w.z)>=0?1:-1;return{x:THREE.MathUtils.clamp(x,w.x-half,w.x+half),z:w.z+sg*off,rot:sg>0?0:Math.PI};}
  const sg=(x-w.x)>=0?1:-1;return{x:w.x+sg*off,z:THREE.MathUtils.clamp(z,w.z-half,w.z+half),rot:sg>0?Math.PI/2:-Math.PI/2};};
 const moveItem=(id:string,fn:(p:{x:number;z:number;rot:number})=>{x:number;z:number;rot:number},fine=false)=>{
  if(id==="lift:core"){const[cx0,cz0]=coreOrigin(getHomeSize()),n0=fn({x:cx0,z:cz0,rot:coreRot()}),r=Math.round(n0.rot/(Math.PI/2))*(Math.PI/2),[nx,nz]=clampCore(getHomeSize(),Math.round(n0.x*4)/4,Math.round(n0.z*4)/4,r);savePlacements({...placements,[id]:{x:nx,z:nz,rot:r,f:1}});return;}
  const cur=placementOf(placements,id),n=fn(cur),it=extras.find(e=>e.pid===id)?.item;
  if(it&&mountOf(it)==="wall"){const sn=snapToWall(n.x,n.z,it);savePlacements({...placements,[id]:{...sn,f:floorLevel}});return;}
  const[x,z]=clampHomeItem(n.x,n.z);
  if(isWallId(id)){const len=id.startsWith("iw:")?(innerWallList(getHomeSize()).find(w=>"iw:"+w.id===id)?.len??1):id.startsWith("uw:")?(upperWallSegs(getHomeSize(),Number(id.slice(4,5))).find(w=>"uw:"+w.id===id)?.len??1):(it?.size_w??1);const sn=snapWallEnds(id,x,z,n.rot,len,fine?.12:.6);savePlacements({...placements,[id]:{x:sn.x,z:sn.z,rot:n.rot,f:floorLevel}});return;}
  savePlacements({...placements,[id]:{x,z,rot:n.rot,f:floorLevel}});};
 /** Pull a wall piece so its ends meet the ends of neighbouring walls exactly (no gaps). */
 const snapWallEnds=(id:string,x:number,z:number,rot:number,len:number,R=.6)=>{
  type W={x:number;z:number;rot:number;len:number};
  const horiz=(w:W)=>Math.abs(Math.sin(w.rot))<.7;
  const ends=(w:W):[number,number][]=>horiz(w)?[[w.x-w.len/2,w.z],[w.x+w.len/2,w.z]]:[[w.x,w.z-w.len/2],[w.x,w.z+w.len/2]];
  const others:W[]=[...wallLines(),...extras.filter(e=>e.item.category==="Walls"&&e.pid!==id).map(e=>{const q=placements[e.pid];return q?{x:q.x,z:q.z,rot:q.rot,len:e.item.size_w}:null;}).filter((q):q is W=>!!q)].filter(o=>!(Math.abs(o.x-x)<1e-6&&Math.abs(o.z-z)<1e-6&&Math.abs(o.len-len)<1e-6));
  const me:W={x,z,rot,len},mh=horiz(me),mE=ends(me);
  let dx=0,dz=0;
  // 1) line up with walls running the same way (same row / column) so pieces form one straight wall
  let bl=R*.75;
  for(const o of others){if(horiz(o)!==mh)continue;const d=mh?o.z-z:o.x-x;if(Math.abs(d)<bl&&Math.abs(d)>1e-6){bl=Math.abs(d);if(mh){dz=d;dx=0;}else{dx=d;dz=0;}}}
  const nx=x+dx,nz=z+dz;
  // 2) close gaps: pull each end onto the nearest end of another wall, or onto the face of a wall it runs into
  const me2:W={x:nx,z:nz,rot,len};let best:[number,number]|null=null,bd=R;
  for(const se of ends(me2)){
   for(const o of others){
    for(const oe of ends(o)){const d=Math.hypot(oe[0]-se[0],oe[1]-se[1]);if(d<bd&&d>1e-6){bd=d;best=[oe[0]-se[0],oe[1]-se[1]];}}
   }
  }
  if(!best){
   for(const se of ends(me2)){
    for(const o of others){if(horiz(o)===mh)continue;
     if(mh){ // my end meets a vertical wall at x=o.x spanning o.z±len/2
      if(Math.abs(se[1]-o.z)<=o.len/2+.3){const d=o.x-se[0];if(Math.abs(d)<bd&&Math.abs(d)>1e-6){bd=Math.abs(d);best=[d,0];}}
     }else if(Math.abs(se[0]-o.x)<=o.len/2+.3){const d=o.z-se[1];if(Math.abs(d)<bd&&Math.abs(d)>1e-6){bd=Math.abs(d);best=[0,d];}}
    }
   }
  }
  void mE;
  return best?{x:nx+best[0],z:nz+best[1]}:{x:nx,z:nz};};
 /** Height of an item's base: on the wall, on the ceiling, or on top of a table / counter below it. */
 function hostTopOf(pid:string):number{const e=extras.find(x=>x.pid===pid);const pl=placements[pid];if(!e||!pl)return 0;let top=0;
  for(const h of extras){if(h.pid===pid||!(isHost(h.item)||h.item.category==="Tables"))continue;const hp=placements[h.pid];if(!hp)continue;
   if(!/tv/.test(e.item.id)&&mountOf(e.item)!=="surface"&&(e.item.size_w>h.item.size_w+.05||e.item.size_d>h.item.size_d+.05))continue;
   const dx=pl.x-hp.x,dz=pl.z-hp.z,c=Math.cos(hp.rot),sn=Math.sin(hp.rot),lx=dx*c-dz*sn,lz=dx*sn+dz*c;if(Math.abs(lx)<=h.item.size_w/2&&Math.abs(lz)<=h.item.size_d/2)top=Math.max(top,/tv_stand/.test(h.item.id)?.5:h.item.size_h);}
  return top;}
 const TABLE_TOPPERS=["Electronics","Decor","Lighting","Equipment"];
 /** Height of an item's base: on the wall, on the ceiling, or on top of any table / counter below it. */
 const elevOf=(pid:string)=>{const e=extras.find(x=>x.pid===pid);if(!e)return 0;const m=mountOf(e.item);
  if(m==="floor"){if(!TABLE_TOPPERS.includes(e.item.category)||(e.item.size_h??1)>(/tv/.test(e.item.id)?1.3:1))return 0;return hostTopOf(pid);}
  if(m!=="surface")return baseY(e.item,m);return baseY(e.item,"surface",hostTopOf(pid));};
 const nudge=(dx:number,dz:number)=>{if(!picked)return;const wall=isWallId(picked),st=picked==="lift:core"?.5:wall?.05:.2;moveItem(picked,p=>({...p,x:p.x+Math.sign(dx)*st,z:p.z+Math.sign(dz)*st}),wall);};
 const turn=(a:number)=>{if(picked)moveItem(picked,p=>({...p,rot:p.rot+(isWallId(picked)||picked==="lift:core"?Math.sign(a)*Math.PI/2:a)}));};
 const resetItem=()=>{if(!picked)return;const n={...placements};delete n[picked];savePlacements(n);};
 const resetAll=()=>{savePlacements({});saveGone([]);};
 const addToCart=(item:Furn)=>{const cid=Math.random().toString(36).slice(2,9);setCart(c=>[...c,{cid,item}]);setPicked("cart:"+cid);setShopOpen(false);};
 const removeFromCart=(pid:string)=>{const cid=pid.slice(5);setCart(c=>c.filter(x=>x.cid!==cid));const n={...placements};delete n[pid];savePlacements(n);setPicked(null);};
 const cancelChanges=()=>{const n={...placements};cart.forEach(c=>delete n["cart:"+c.cid]);savePlacements(n);setCart([]);setStyleDraft(styleSaved);setPicked(null);setPaletteOpen(false);setArranging(false);toast.info("Changes discarded. You were not charged.");};
 /** Nothing is paid for until the player presses Done. */
 const finishArranging=async()=>{
  if(committing)return;
  if(!cart.length&&styleDraft.wall===styleSaved.wall&&styleDraft.tile===styleSaved.tile){setArranging(false);setPicked(null);setPaletteOpen(false);return;}
  setCommitting(true);const np={...placements};let left=[...cart],failed=false;
  try{
   for(const c of cart){const r=await furnitureBuy(c.item.id);const pid="cart:"+c.cid;if(np[pid]){np["pf:"+r.id]=np[pid];delete np[pid];}left=left.filter(x=>x.cid!==c.cid);}
   if(styleDraft.wall!==styleSaved.wall||styleDraft.tile!==styleSaved.tile){await homeStyleSet(styleDraft.wall,styleDraft.tile);setStyleSaved(styleDraft);}
   toast.success("Purchases complete. Enjoy your new home!");
  }catch(e){failed=true;toast.error((e as Error).message+" The rest stays in your cart.");}
  setCart(left);savePlacements(np);reloadOwned();window.dispatchEvent(new CustomEvent("lagos-refresh-player"));setCommitting(false);
  if(!failed){setArranging(false);setPicked(null);setPaletteOpen(false);}
 };
 const expansionNode=(<div className="mb-2"><button onClick={()=>setExpansionOpen(v=>!v)} className={"w-full rounded-xl border px-3 py-2 text-left text-[10px] font-black "+(isEstate?"border-amber-300/35 bg-amber-300/10 text-amber-100":"border-white/15 bg-white/[.04] text-white/75")}>🏡 Estate expansion {isEstate?"· "+homeN+"m × "+homeN+"m":"· Locked — Estate property required"} <span className="float-right">{expansionOpen?"Hide ▲":"Open ▼"}</span></button>{expansionOpen&&(isEstate?<div className="mt-2 rounded-xl border border-amber-300/20 bg-black/20 p-2"><p className="mb-2 text-[9px] text-white/65">Choose a larger footprint. Each upgrade adds 5m to both sides. Price: ₦4,000 per additional square metre. Your estate includes Ground, 1st and 2nd floors.</p>{[35,40,45,50,55,60].filter(n=>n>homeN).map(n=>{const cost=(n*n-homeN*homeN)*4000;return <button key={n} disabled={expanding||balance<cost} onClick={()=>void(async()=>{setExpanding(true);try{const{data,error}=await(typedSupabase as any).rpc("expand_estate_interior",{_new_size:n});if(error)throw error;setHomeN(Number(data?.new_size??n));setHomeSize(Number(data?.new_size??n));setExpansionOpen(false);window.dispatchEvent(new CustomEvent("lagos-refresh-player"));toast.success("Estate expanded to "+n+"×"+n+". Paid "+formatNaira(Number(data?.cost??cost))+".");}catch(e){toast.error((e as Error).message);}finally{setExpanding(false);}})()} className="mb-1 flex w-full items-center justify-between rounded-lg bg-white/[.07] px-2 py-2 text-left text-[10px] font-bold disabled:opacity-35"><span>{n}m × {n}m</span><span className="text-amber-200">{formatNaira(cost)}</span></button>;})}<p className="mt-1 text-[8px] text-white/40">Expansion is permanent and paid from your in-game balance.</p></div>:<div className="mt-2 rounded-xl border border-white/10 bg-black/20 p-3"><p className="text-[10px] font-bold text-white">Your current property is not registered as an Estate.</p><p className="mt-1 text-[9px] leading-relaxed text-white/60">Estate expansion unlocks when you own or rent an Estate property. Apartments (24×24m) and residential rooms (14×14m) remain fixed and cannot be expanded.</p></div>)}</div>);
 const paletteNode=(<div className="mt-2 space-y-2 rounded-xl bg-white/[.06] p-2">
    {([["Wall paint","wall",["#1d2742","#f3efe6","#d9c7a3","#9db4a0","#7da1c4","#c98f8f","#6b7a8f","#3f5b4a","#e3b858","#2b2b2e"],stylePrices.paint],["Floor tiles","tile",["#e6d6b8","#d3d6db","#9cc7e6","#ffffff","#bfae95","#8e9aa6","#c9a57a","#7a8f7c","#d9b3b3","#3b3b40"],stylePrices.tile]] as const).map(([label,key,colors,price])=><div key={key}><div className="mb-1 flex items-center justify-between text-[10px] font-bold text-white/80"><span>{label} · {formatNaira(price)}</span><button onClick={()=>setStyleDraft(d=>({...d,[key]:styleSaved[key]}))} className="text-[9px] text-white/50">undo</button></div><div className="flex flex-wrap gap-1.5">{colors.map(c=><button key={c} onClick={()=>setStyleDraft(d=>({...d,[key]:c}))} aria-label={c} className={"h-7 w-7 rounded-full border-2 "+(styleDraft[key]===c?"border-amber-300":"border-white/20")} style={{background:c}}/>)}<button onClick={()=>setStyleDraft(d=>({...d,[key]:null}))} className={"rounded-full border-2 px-2 text-[9px] font-bold "+(styleDraft[key]===null?"border-amber-300":"border-white/20")}>Original</button></div></div>)}
    <p className="text-[9px] text-white/45">Changes preview now and are charged when you press Done.</p></div>);
 const pickedEx=picked?extras.find(e=>e.pid===picked):undefined;
 const pickedInfo={name:picked==="lift:core"?"Elevator (all floors)":(picked?.startsWith("iw:")||picked?.startsWith("uw:"))?"Inner wall":pickedEx?pickedEx.item.name:(picked?MOVABLE_LABELS[picked]?.label??picked:""),icon:picked==="lift:core"?"🛗":(picked?.startsWith("iw:")||picked?.startsWith("uw:"))?"🧱":pickedEx?pickedEx.item.icon:(picked?MOVABLE_LABELS[picked]?.icon??"▫️":""),price:pickedEx&&picked?.startsWith("cart:")?pickedEx.item.price:0,kind:(!picked?null:picked==="lift:core"?"lift":(picked.startsWith("iw:")||picked.startsWith("uw:"))?"wall":picked.startsWith("cart:")?"cart":picked.startsWith("pf:")?"owned":"base") as "cart"|"owned"|"wall"|"lift"|"base"|null,deg:picked?Math.round((((placements[picked]?.rot??0)*180/Math.PI)%360+360)%360):0};
 const startArranging=()=>{setArranging(true);setPicked(null);setCameraMode(m=>m==="Third"||m==="Eyes"?"Above":m);setTasksOpen(false);setActivitiesOpen(false);};
 const[cameraMode,setCameraMode]=useState<CamMode>("Third");const[menuOpen,setMenuOpen]=useState(false),[yardOpen,setYardOpen]=useState(false);
 const stick=useRef<StickValue>({x:0,y:0}).current;
 const facing=useRef(Math.PI);
 const modeRef=useRef<CamMode>("Third");modeRef.current=cameraMode;
 const[lite,setLite]=useState(false);
 const[graphicsRevision,setGraphicsRevision]=useState(0);
 const graphics=getGraphicsProfile();
 void graphicsRevision;
 const[homeName,setHomeName]=useState("Your Home");
 const[homeItems,setHomeItems]=useState(0);
 const[rideWalking,setRideWalking]=useState(false);
 const[rideMessage,setRideMessage]=useState("");
 useEffect(()=>{const sync=()=>{setLite(isLiteGraphics());setGraphicsRevision(v=>v+1);};sync();window.addEventListener("phone-settings-changed",sync);window.addEventListener("storage",sync);return()=>{window.removeEventListener("phone-settings-changed",sync);window.removeEventListener("storage",sync);};},[]);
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
 const mode:AvatarMode=rideWalking?"walk":animationForActivity(action?.id);
 useEffect(()=>{const arriving=(e:Event)=>{const d=(e as CustomEvent).detail as {mode?:string}|undefined;setRideMessage(d?.mode==="walk"?"Walking out to your destination…":d?.mode==="car"?"Heading to your car outside…":"Your driver is on the way. Walking out to meet your ride…");setPosition([0,8.7]);setRideWalking(true);const t=window.setTimeout(()=>setRideWalking(false),2600);return()=>window.clearTimeout(t);};window.addEventListener("lagos-ride-arriving",arriving);return()=>window.removeEventListener("lagos-ride-arriving",arriving);},[]);
 return <div className="home-interior-root fixed inset-0 z-[120] bg-[#101511] text-white">
  <div className="home-interior-header absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-2 py-1.5 pointer-events-none">
   <button onClick={onExit} className="pointer-events-auto rounded-full bg-black/55 px-2.5 py-1.5 text-[10px] font-bold backdrop-blur">← Outside</button>
   <div className="min-w-0 flex-1 text-center"><b className="block truncate text-[11px] text-white drop-shadow">{homeName}</b><span className="block truncate text-[8px] text-white/65">{["","Face-Me-I-Face-You","Studio Apartment","Luxury Flat","Penthouse"][Math.min(4,Math.max(1,housingTier))]} · {homeItems} furnishings</span></div>
   <div className="pointer-events-auto flex gap-0.5">{(["Third","Above","Yard","Inside","Eyes"] as const).map(m=><button key={m} onClick={()=>setCameraMode(m)} className={"rounded-md px-1.5 py-1.5 text-[8px] font-bold "+(cameraMode===m?"bg-emerald-400 text-black":"bg-black/45 text-white")}>{m==="Third"?"3rd":m}</button>)}</div>
  </div>
  <div className="home-needs-compact absolute left-2 top-12 z-30 flex flex-col gap-1 rounded-xl border border-white/10 bg-[#091511]/75 p-1.5 shadow-lg backdrop-blur">
   {[["Hunger","🍲",state?.hunger],["Energy","⚡",state?.energy],["Hygiene","🧼",state?.hygiene],["Fun","🎮",state?.fun],["Health","❤️",state?.health]].map(([label,icon,value])=><button key={String(label)} onClick={onOpenNeeds} className="flex w-[76px] items-center gap-1 text-left"><span className="w-3 text-[9px]">{icon}</span><span className="h-1 flex-1 overflow-hidden rounded-full bg-white/15"><span className="block h-full rounded-full bg-emerald-400" style={{width:Math.max(0,Math.min(100,Number(value??75)))+"%"}}/></span></button>)}
  </div>
  <div className="home-quick-actions absolute right-2 top-12 z-30 flex flex-col gap-1">

   <button onClick={()=>{setTasksOpen(v=>!v);setActivitiesOpen(false);}} className="rounded-lg border border-amber-300/30 bg-[#172018]/85 px-2 py-1.5 text-[9px] font-bold text-amber-200">Tasks {tasksDone.length}/3</button>
   <button onClick={()=>{setActivitiesOpen(v=>!v);setTasksOpen(false);}} className="rounded-lg border border-emerald-300/30 bg-[#10251d]/85 px-2 py-1.5 text-[9px] font-bold text-emerald-200">Activities</button>
   <button type="button" onClick={arranging?()=>void finishArranging():startArranging} className={"rounded-lg border px-2 py-1.5 text-[9px] font-bold "+(arranging?"border-amber-300 bg-amber-300 text-black":"border-white/20 bg-[#10251d]/85 text-white")}>{arranging?"Done":"Rearrange"}</button>
   <button type="button" onClick={onOpenPhone} className="rounded-lg border border-white/20 bg-[#10251d]/85 px-2 py-1.5 text-[9px] font-bold text-white">Phone</button>
   <button type="button" onClick={()=>{setMenuOpen(v=>!v);setYardOpen(false);}} className="rounded-lg border border-white/20 bg-[#10251d]/85 px-2 py-1.5 text-[11px] font-bold leading-none text-white">⋯ Menu</button>
  </div>
  {isEstate&&estateFloors>=3&&cameraMode!=="Yard"&&<div className="pointer-events-none absolute left-1/2 top-9 z-[60] flex -translate-x-1/2 items-center gap-1.5"><div className="pointer-events-auto flex items-center gap-0.5 rounded-full border border-white/15 bg-[#0b1417]/70 px-1.5 py-1 shadow-lg backdrop-blur-md" role="group" aria-label="Elevator"><span className="pl-1 pr-0.5 text-[11px]" aria-hidden>🛗</span>{["G","1","2"].map((label,i)=><button type="button" key={label} aria-label={"Elevator to "+(i===0?"ground":i===1?"1st":"2nd")+" floor"} aria-pressed={floorLevel===i+1} disabled={LIFT.busy&&floorLevel!==i+1} onClick={()=>goFloor(i+1,"lift")} className={"h-6 w-6 rounded-full text-[10px] font-semibold transition active:scale-90 "+(floorLevel===i+1?"bg-cyan-300 text-black":"bg-white/10 text-white/80")}>{label}</button>)}</div><div className="pointer-events-auto flex items-center gap-0.5 rounded-full border border-white/15 bg-[#0b1417]/70 px-1.5 py-1 shadow-lg backdrop-blur-md" role="group" aria-label="Stairs"><span className="pl-1 pr-0.5 text-[11px]" aria-hidden>🪜</span>{["G","1","2"].map((label,i)=><button type="button" key={label} aria-label={"Stairs to "+(i===0?"ground":i===1?"1st":"2nd")+" floor"} aria-pressed={floorLevel===i+1} disabled={LIFT.busy&&floorLevel!==i+1} onClick={()=>goFloor(i+1,"stairs")} className={"h-6 w-6 rounded-full text-[10px] font-semibold transition active:scale-90 "+(floorLevel===i+1?"bg-amber-300 text-black":"bg-white/10 text-white/80")}>{label}</button>)}</div></div>}

  {menuOpen&&<HomeMenu onClose={()=>setMenuOpen(false)} onExit={onExit} onYard={()=>setYardOpen(true)}/>}
  {yardOpen&&<YardPanel onClose={()=>setYardOpen(false)}/>}
  {tasksOpen&&<div className="absolute right-3 top-[9.5rem] z-50 w-[min(330px,calc(100%-24px))] rounded-2xl border border-amber-300/20 bg-[#0b1715]/95 p-3 shadow-2xl backdrop-blur-xl"><div className="mb-2 flex items-center justify-between"><b className="text-xs">Daily home goals</b><button onClick={()=>setTasksOpen(false)}>✕</button></div><p className="mb-2 text-[9px] text-white/50">Complete all three to build your daily streak.</p>{taskList.map(([id,label,icon])=><div key={id} className="mb-1 flex items-center gap-2 rounded-xl bg-white/[.06] p-2"><span>{icon}</span><b className="min-w-0 flex-1 text-[10px]">{label}</b><button onClick={()=>toggleTask(id)} className={"rounded-lg px-2 py-1 text-[9px] font-black "+(tasksDone.includes(id)?"bg-emerald-400 text-black":"bg-white/10")}>{tasksDone.includes(id)?"Done ✓":"Claim"}</button></div>)}<div className="mt-2 text-[10px] font-bold text-amber-200">🔥 {streak} day streak</div></div>}
  {activitiesOpen&&<div className="absolute right-3 top-[9.5rem] z-50 w-[min(330px,calc(100%-24px))] rounded-2xl border border-emerald-300/20 bg-[#0b1715]/95 p-3 shadow-2xl backdrop-blur-xl"><div className="mb-2 flex items-center justify-between"><b className="text-xs">Quick activities</b><button onClick={()=>setActivitiesOpen(false)}>✕</button></div>{quickActivities.map(([label,icon,action,duration])=><button key={action} onClick={()=>{onAction(action,label,duration);setActivitiesOpen(false);}} className="mb-1 flex w-full items-center gap-2 rounded-lg bg-white/[.06] px-2 py-1.5 text-left text-[9px] font-bold">{icon} {label}<span className="ml-auto text-emerald-200">Start →</span></button>)}<button onClick={()=>{onOpenNeeds();setActivitiesOpen(false);}} className="mt-1 w-full rounded-xl bg-white/10 p-2 text-[10px] font-bold">Open all needs & activities</button></div>}
  <div className="absolute inset-0"><Canvas shadows={graphics.shadows&&!lite} dpr={graphics.dpr} gl={{antialias:graphics.antialias&&!lite,powerPreference:"high-performance",stencil:false,preserveDrawingBuffer:false}} camera={{position:[0,getHomeSize()+7,getHomeSize()*.34],fov:44,near:.1}} onPointerMissed={e=>{if(e.type==="click")setSelected(null);}}><HomeWorld floorLevel={floorLevel} estateFloors={estateFloors} topShown={climbTo} onFloor={setFloorLevel} onTop={setClimbTo} wallColor={styleDraft.wall} tileColor={styleDraft.tile} elevOf={elevOf} onInteract={id=>{if(!id.startsWith("cart:"))setInteractId(id);}} goneWalls={goneWalls} extras={extras} player={player} tier={housingTier} position={position} setPosition={setPosition} selected={selected} setSelected={id=>{setSelected(id);if(id){const o=placementOf(placements,id);walkTo(position,[o.x+(o.x>0?-1.4:1.4),o.z+1.2]);}}} cameraMode={cameraMode} lite={lite} animation={mode} facing={facing} placements={placements} rearrange={arranging?{picked,onPick:setPicked}:undefined} onMoveItem={(x,z)=>{if(picked)moveItem(picked,p=>({...p,x,z}));}}/><HomePathMover position={position} setPosition={setPosition}/><HomeStickMover stick={stick} mode={cameraMode} position={position} setPosition={setPosition} facing={facing}/></Canvas></div>
  {!arranging&&<div className="absolute bottom-[calc(.65rem+env(safe-area-inset-bottom))] left-3 z-30"><Joystick value={stick} size={72}/></div>}
  {!arranging&&cameraMode!=="Yard"&&<div className="absolute bottom-[calc(.65rem+env(safe-area-inset-bottom))] right-3 z-30 flex gap-2"><button type="button" aria-label="Run" onPointerDown={()=>{moveInput.run=true;}} onPointerUp={()=>{moveInput.run=false;}} onPointerLeave={()=>{moveInput.run=false;}} onPointerCancel={()=>{moveInput.run=false;}} className="h-12 w-12 select-none rounded-full border border-white/25 bg-black/45 text-[10px] font-black text-white active:bg-amber-300 active:text-black">RUN</button><button type="button" aria-label="Jump" onPointerDown={()=>startJump()} className="h-12 w-12 select-none rounded-full border border-white/25 bg-black/45 text-lg font-black text-white active:bg-amber-300 active:text-black">⤒</button></div>}
  {arranging&&<ArrangeUI open={shopOpen} onOpen={()=>setShopOpen(true)} onClose={()=>setShopOpen(false)} balance={balance} cartTotal={cartWithTax} cartCost={cartCost} cartWithTax={cartWithTax} committing={committing} hasChanges={cart.length>0||styleCost>0} onChoose={addToCart} onDone={()=>void finishArranging()} onCancelAll={cancelChanges} onResetAll={resetAll}
   picked={picked} pickedName={pickedInfo.name} pickedIcon={pickedInfo.icon} pickedPrice={pickedInfo.price} pickedKind={pickedInfo.kind} rotDeg={pickedInfo.deg} onTurn={turn} onNudge={nudge} onPlace={()=>{setPicked(null);}} onCancelPick={()=>{if(picked)removeFromCart(picked);}}
   onStore={()=>void storePicked(false)} onSell={()=>void storePicked(true)} sellPrice={Math.floor((extras.find(e=>e.pid===picked)?.item.price??0)*.6)} onRemoveWall={()=>{if(picked){saveGone([...goneWalls,picked.slice(3)]);setPicked(null);toast.success("Wall removed to storage.");}}} onReset={resetItem} busy={furnBusy}
   hasLift={multiF} onPickLift={()=>setPicked("lift:core")} storedItems={storedItems} onPlaceStored={id=>void placeStored(id)} wallPieces={goneWalls.filter(id=>innerWallList(getHomeSize()).some(w=>w.id===id)||(multiF&&upperWallSegs(getHomeSize(),floorLevel).some(w=>w.id===id)))} onPlaceWall={id=>{saveGone(goneWalls.filter(x=>x!==id));const n={...placements};delete n[(id.startsWith("u")?"uw:":"iw:")+id];savePlacements(n);setPicked((id.startsWith("u")?"uw:":"iw:")+id);}}
   design={paletteNode} estate={expansionNode}/>}
  {(()=>{
   const actsFor=(e:{pid:string;item:Furn}):HomeAction[]=>{
    const k=applianceKind(e.item),base=actionsFor(e.item);
    if(!k||k==="fridge")return base;
    if(k==="power"){const d=pwS?.devices.find(x=>x.id===e.pid.slice(3));if(!d)return[];const out:HomeAction[]=[{key:"devpower",label:d.on?"Switch off":"Switch on",icon:"⚡",kind:"local",duration:0}];if(d.kind==="generator")out.push({key:"fuel5",label:"Buy 5 L fuel",icon:"⛽",kind:"local",duration:0},{key:"fuelfull",label:"Fill the tank",icon:"⛽",kind:"local",duration:0});return out;}
    const on=applianceOn(e.pid,k);return[{key:"power",label:on?"Turn off":"Turn on",icon:on?"🔌":"⚡",kind:"local",duration:0},...base];
   };
   const devLine=(e:{pid:string;item:Furn})=>{const d=applianceKind(e.item)==="power"?pwS?.devices.find(x=>x.id===e.pid.slice(3)):null;return d?<p className="mb-2 text-[10px] text-white/70">{d.kind==="generator"?"Fuel "+d.fuel.toFixed(1)+" / "+d.tank+" L · "+(d.on?"running":"off"):"Battery "+d.charge.toFixed(1)+" / "+d.batt+" units · "+(d.on?"on":"off")}</p>:null;};
   const near=!arranging&&!action?extras.map(e=>{const pl=placements[e.pid];return pl&&onF(e.pid)&&!e.pid.startsWith("cart:")&&actsFor(e).length?{e,d:Math.hypot(pl.x-position[0],pl.z-position[1])}:null;}).filter((x):x is {e:{pid:string;item:Furn};d:number}=>!!x&&x.d<1.9).sort((a,b)=>a.d-b.d)[0]:null;
   const cur=interactId?extras.find(e=>e.pid===interactId):null;
   const run=(a:HomeAction)=>{
    if(cur&&["power","devpower","fuel5","fuelfull"].includes(a.key)){
     const k=applianceKind(cur.item);
     if(a.key==="power"){const on=applianceOn(cur.pid,k);if(!on&&!hasPower(powerNow()))toast.error("There is no power right now.");setAppliance(cur.pid,!on);}
     else{const fid=cur.pid.slice(3);void(a.key==="devpower"?toggleDevice(fid):buyFuel(fid,a.key==="fuel5"?5:40)).then(m=>toast.success(m)).catch((er:unknown)=>toast.error(er instanceof Error?er.message:"Could not do that."));}
     setInteractId(null);return;
    }
    if(["tv","games","work"].includes(a.key)){
     if(!hasPower(powerNow())){toast.error("There is no power. Buy units, or start a generator or inverter.");return;}
     const k=cur?applianceKind(cur.item):null;if(cur&&k&&["tv","console","pc"].includes(k)&&!applianceOn(cur.pid,k)){toast.error("Switch it on first.");return;}
    }
    const pl=cur?placements[cur.pid]:undefined;
    const idn=((cur?.item as any)?.id||"")+" "+((cur?.item as any)?.name||"");const seatItem=/sofa|couch|armchair|chair|stool|toilet|bench/i.test(idn)&&!/bed/i.test(idn),bedItem=/bed/i.test(idn)&&!/bedside/i.test(idn);
    let pose:{x:number;z:number;y:number;yaw:number;pitch:number}|null=null;
    if(pl){const fx=Math.sin(pl.rot),fz=Math.cos(pl.rot);
     if(["sit","tv","games","read","wc"].includes(a.key)&&seatItem)pose={x:pl.x-fx*.05,z:pl.z-fz*.05,y:0,yaw:pl.rot,pitch:0};
     else if(a.key==="sleep"&&bedItem)pose={x:pl.x,z:pl.z,y:.42,yaw:pl.rot,pitch:-Math.PI/2};
     else if(a.key==="sit"&&bedItem)pose={x:pl.x+fx*.5,z:pl.z+fz*.5,y:0,yaw:pl.rot,pitch:0};
     else if(a.key==="bath")pose={x:pl.x,z:pl.z,y:0,yaw:pl.rot,pitch:0};
     else if(["eat","mirror","tv","read"].includes(a.key))pose={x:pl.x+fx*.95,z:pl.z+fz*.95,y:0,yaw:pl.rot+Math.PI,pitch:0};}
    const seated=!!pose&&pose.pitch===0&&pose.y===0&&(seatItem||bedItem)&&["sit","tv","games","read","wc"].includes(a.key);
    const em=a.emote??(seated?"UAL_Sitting_Idle_Loop":undefined);
    if(pose&&pl){HOME_PATH=[];Object.assign(HOME_POSE,pose,{on:true});setPosition([pose.x,pose.z]);const px=pl.x,pz=pl.z,rot=pl.rot;window.setTimeout(()=>{if(HOME_POSE.on){HOME_POSE.on=false;const o:[number,number]=[px+Math.sin(rot)*1.5,pz+Math.cos(rot)*1.5];setPosition(clampHome(o[0],o[1]));}},Math.max(2,a.duration)*1000);}
    else if(pl&&a.kind!=="work")walkTo(position,[pl.x+(pl.x>0?-1:1)*.8,pl.z+.9]);
    if(a.kind==="server"&&a.action){onAction(a.action,a.label,a.duration);if(em)playEmote(em);}
    else if(a.kind==="work"){onOpenNeeds();}
    else{if(em)playEmote(em);setLocalAct({label:a.label,until:Date.now()+a.duration*1000,duration:a.duration});window.setTimeout(()=>{stopEmote();setLocalAct(x=>x&&x.until<=Date.now()+50?null:x);},a.duration*1000);}
    setInteractId(null);
   };
   const pill=pwS?(pwS.source==="grid"?"⚡ Grid · "+Number(pwS.units).toFixed(1)+" units":pwS.source==="generator"?"⛽ Generator running":pwS.source==="inverter"?"🔋 Inverter running":pwS.grid_on?"🕯️ No units · top up in Phone ▸ Power":"🕯️ Power cut"):null;
   return <>
    {pill&&!arranging&&<div className={"pointer-events-none absolute left-1/2 top-2 z-30 -translate-x-1/2 rounded-full border px-2.5 py-0.5 text-[10px] font-bold "+(pwS?.source==="none"?"border-red-400/50 bg-red-950/80 text-red-200":"border-white/15 bg-black/55 text-white/80")}>{pill}</div>}
    {cur&&!arranging&&<div className="absolute inset-x-4 bottom-6 z-40 rounded-2xl border border-emerald-300/30 bg-[#101a14]/95 p-3 shadow-2xl"><div className="mb-2 flex items-center justify-between"><b className="text-xs">{cur.item.icon} {cur.item.name}</b><button onClick={()=>setInteractId(null)} className="text-xs text-white/60">✕</button></div>{devLine(cur)}{actsFor(cur).length?<div className="flex flex-wrap gap-1.5">{actsFor(cur).map(a=><button key={a.key} onClick={()=>run(a)} className="rounded-xl bg-emerald-400 px-3 py-2 text-[11px] font-black text-black">{a.icon} {a.label}</button>)}</div>:<p className="text-[10px] text-white/50">Nothing to do with this one. Use Rearrange to move it.</p>}</div>}
    {!cur&&near&&<button onClick={()=>setInteractId(near.e.pid)} className="absolute bottom-6 left-1/2 z-40 -translate-x-1/2 rounded-2xl border border-emerald-300/40 bg-[#101a14]/95 px-4 py-2.5 text-xs font-black text-emerald-200 shadow-2xl">{near.e.item.icon} {near.e.item.name} · Interact</button>}
    {localAct&&!action&&<div className="absolute inset-x-4 bottom-24 z-40 flex items-center justify-between rounded-2xl border border-white/10 bg-[#101a14]/95 p-3"><b className="text-xs">{localAct.label}…</b><button onClick={()=>{stopEmote();setLocalAct(null);}} className="text-xs font-bold text-red-300">Stop ×</button></div>}
   </>;})()}
  {action&&<div className="home-action-progress absolute left-1/2 bottom-20 z-40 w-[min(260px,70vw)] -translate-x-1/2 rounded-xl border border-white/10 bg-[#101a14]/95 p-4 shadow-2xl"><div className="flex items-center justify-between"><b className="text-sm">{action.kind==="work"?"💼 ":""}{action.label}</b><button onClick={onCancel} className="text-xs font-bold text-red-300">Tap to cancel ×</button></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-emerald-400 transition-[width]" style={{width:(progress*100)+"%"}}/></div><p className="mt-1 text-right text-[9px] text-white/40">{Math.round(progress*100)}% · {Math.max(0,Math.ceil(action.duration*(1-progress)))}s left</p></div>}
 </div>;
}
export { INTERIOR_BOUNDS };
