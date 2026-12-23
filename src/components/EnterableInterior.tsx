import { AirportPanel, AirportLift } from "@/components/game/AirportUi";
import { BusPanel } from "@/components/game/BusUi";
import { PollingPanel } from "@/components/game/PollingUi";
import { MarketPanel } from "@/components/game/MarketUi";
import { AIRPORT_LANDING } from "@/components/game/airportInterior";
import { workLock } from "@/lib/workLock";
import { BoutiqueShop, WardrobePanel } from "@/components/game/Wardrobe";
import { myAvatarUrl, npcAvatarUrl, npcHair } from "@/lib/characters";
import { VenueServices } from "@/components/game/VenueServices";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEmote, stopEmote, playEmote } from "@/lib/emote";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { supabase } from "@/integrations/supabase/client";
import { getCityNpcs, type Player, type Location } from "@/lib/game";
import * as THREE from "three";
import { ArrowLeft, Smartphone, Eye, MessageCircle, Send, Dumbbell, Trophy, Music2, Play, Check, Clock3 } from "lucide-react";
import { toast } from "sonner";
import { PlayerAvatar3D, lookExtras, avatarUrlFor } from "@/components/game/PlayerAvatar3D";
import { GOV, GOV_SLUG, LIFT, LIFT_X, LIFT_Z, LIFT_CALL_Z, liftRide, govTrack, govFloorY, govRoomAt, govCamBlocked, govBlocked, setGovAccess, type GovAction } from "@/components/game/GovernmentHouse";
import { GovernmentPanel } from "@/components/game/GovernmentPanel";
import { rp } from "@/lib/civic";
import { StadiumBowl, SEAT, seatSpot, type SeatKind } from "@/components/game/StadiumBowl";
import { StadiumPanel } from "@/components/game/StadiumPanel";
import { ReceptionRoom, ClubExtras, NightClubUI, ncBlocked, ncInPool, NC_SPAWN, type NcLevel } from "@/components/game/NightClub";
import { LoungeRoom, ConstructionRoom, NcPhotoShooter } from "@/components/game/NightClubLounge";
import { NC_SLUG } from "@/lib/nightclub";
import { VenueTicketGate } from "@/components/game/VenueTicketGate";
import { XmasInterior, useXmas } from "@/components/world/ChristmasExtras";
import { MichaelCityInteriorRoom, michaelInteriorBlocked, michaelInteriorSpots, michaelInteriorStaff, michaelInteriorStart, michaelInteriorBounds } from "@/components/game/MichaelCityInteriorRoom";
import { InteriorRoom, GymRoom, ClubRoom, StadiumRoom, clampInterior, clampStadium } from "@/components/game/InteriorRoom";
import { isLiteGraphics } from "@/lib/graphics";
import { Joystick, type StickValue } from "@/components/game/Joystick";
import { moveInput } from "@/components/world/playerPos";
import { combat, jumpOffset, startJump, tickStamina } from "@/lib/combat";
import { AdminArrangePanel, BuildingFurniture3D } from "@/components/game/AdminArrange";
import { useBuildingItems } from "@/lib/furniture";
import { DealershipPanel } from "@/components/game/DealershipPanel";
import { ClubFX } from "@/components/game/ClubFX";
import { ClubPanel, ClubBanner } from "@/components/game/ClubPanel";
import { useClubFeed, useClubAudio, useSuspenseAudio } from "@/lib/club";
import { AuctionPanel } from "@/components/game/AuctionPanel";
import { UniversityPanel } from "@/components/game/UniversityPanel";
import { CourtPanel } from "@/components/game/CourtPanel";
import { PoliceLift, PolicePanel } from "@/components/game/PoliceHqUi";
import { CasinoLift, CasinoPanel } from "@/components/game/CasinoUi";
import { CASINO_SLUG, CASINO_VIP_MIN, CASINO_LANDING } from "@/components/game/casinoInterior";
import { CityHallPanel } from "@/components/game/CityHallPanel";
import { CITY_HALL_SLUG, cityHallBand } from "@/components/game/cityHallInterior";
import { POLICE_HQ_SLUG, POLICE_LANDING, type PoliceAction } from "@/components/game/policeHqInterior";
import { pdAccess, pdLift } from "@/lib/policeHq";
import { courtAccess, setCourtZones } from "@/lib/court";
import type { CourtTab } from "@/components/game/courtInteriors";
import { HospitalPanel } from "@/components/game/HospitalPanel";
import { hospAccess } from "@/lib/hospital";
import type { HospAction } from "@/components/game/hospitalInteriors";
import type { UniTab } from "@/lib/university";
import { joystickSize, loadSettings } from "@/lib/phoneApps";
import { camOrbit, resetOrbit, attachOrbitDrag } from "@/components/world/playerPos";
import { formatNaira } from "@/lib/lagosHustle";
import { getVenueGroupSessions, startVenueGroupSession, joinVenueGroupSession, completeVenueGroupSession, type VenueGroupSession } from "@/lib/lagosHustle";
import { getVenueGroupKind, animationForVenueGroup, type VenueGroupKind } from "@/lib/venueActivities";
import { findInteriorPath, snapInteriorCell } from "@/lib/interiorPathfinding";

const CLUB_DANCERS:Guest[]=[["Tunde","male","#c0392b",-3.4,-1.8],["Ngozi","female","#8e44ad",-2.2,-0.9],["Emeka","male","#2980b9",-1,-2],["Funmi","female","#e67e22",.2,-1.1],["Chidi","male","#16a085",1.4,-1.9],["Amaka","female","#d35400",2.6,-.8],["Bayo","male","#f1c40f",3.5,-1.9],["Zainab","female","#e84393",-3,.6],["Ifeanyi","male","#27ae60",-.6,.9],["Sade","female","#6c5ce7",1.8,.5]].map(([n,g,c,x,z],i)=>({key:"dancer:"+i,name:String(n),x:Number(x),z:Number(z),color:String(c),gender:String(g),shirt:String(c),animation:"dance"}));
const NCL={on:false,v:0};
const NC_LOUNGE_STAFF:Guest[]=[["Bartender Kunle","male","#111",-6.4,-7.1],["Bartender Zara","female","#111",-4.2,-7.1],["Attendant Ify","female","#6d28d9",-1,-1.5],["Attendant Dayo","male","#6d28d9",3,-.5],["Security Musa","male","#111",3.8,-1.2],["Security Bala","male","#111",7.9,-6.6],["Guest Tola","female","#c084fc",-4.6,3.9],["Guest Uche","male","#d9b45a",-4,3.9],["Guest Nkem","female","#f472b6",-1.7,-.5],["Guest Femi","male","#60a5fa",6,3]].map(([n,g,c,x,z],i)=>({key:"nc-lounge:"+i,name:String(n),x:Number(x),z:Number(z),color:String(c),gender:String(g),shirt:String(c),animation:i>=6?"UAL_Idle_Talking_Loop":"idle"}));
const NC_LOBBY_STAFF:Guest[]=[["Adaeze (Lounge)","female","#c9a227",-7.2,-5.6],["Kelechi (Lounge)","male","#c9a227",-5.6,-5.6],["Ibukun (Club)","female","#7c3aed",1.4,-5.6],["Chidi (Club)","male","#7c3aed",3,-5.6],["Security","male","#222",4.6,-2.6]].map(([n,g,c,x,z],i)=>({key:"nc-lobby:"+i,name:String(n),x:Number(x),z:Number(z),color:String(c),gender:String(g),shirt:String(c),animation:"idle"}));
const NC_CLUB_STAFF:Guest[]=[["Barman Tobi","male","#111",-1.8,7.1],["Barmaid Linda","female","#111",1.8,7.1],["DJ Oasis","male","#7c3aed",0,-6.6]].map(([n,g,c,x,z],i)=>({key:"nc-club:"+i,name:String(n),x:Number(x),z:Number(z),color:String(c),gender:String(g),shirt:String(c),animation:i===2?"dance":"idle"}));
type Guest = { l?: number; key: string; name: string; x: number; z: number; color: string; gender?: string; hairColor?: string; shirt?: string; animation?: string; skin?: string; hair?: string; face?: string; build?: string; worn?: any };

let activeBlocked:((x:number,z:number)=>boolean)|null=null;
let activeBounds:[number,number,number]|null=null;
type InteriorCollider={minX:number;maxX:number;minZ:number;maxZ:number};
let activeMeshColliders:InteriorCollider[]=[];
function InteriorCollisionRegistry({locationId}:{locationId:string}){
 const {scene}=useThree();
 useEffect(()=>{
  let alive=true;
  const scan=()=>{
   if(!alive)return;
   scene.updateMatrixWorld(true);
   const colliders:InteriorCollider[]=[];
   scene.traverse(object=>{
    const mesh=object as THREE.Mesh;
    if(!mesh.isMesh||mesh.userData["noWalkBlock"]||mesh.userData["walkable"]===true)return;
    if((mesh.geometry as THREE.BufferGeometry).type!=="BoxGeometry")return;
    const bounds=new THREE.Box3().setFromObject(mesh);
    if(!Number.isFinite(bounds.min.x)||!Number.isFinite(bounds.max.x))return;
    const width=bounds.max.x-bounds.min.x,depth=bounds.max.z-bounds.min.z,height=bounds.max.y-bounds.min.y;
    if(width<.16||depth<.16||height<.22||bounds.min.y>2.5||bounds.max.y<.18)return;
    // Ignore ceilings and broad horizontal slabs; retain furniture, columns and wall segments.
    if(height>2.4&&Math.min(width,depth)>.8)return;
    if(width>26||depth>26)return;
    colliders.push({minX:bounds.min.x,maxX:bounds.max.x,minZ:bounds.min.z,maxZ:bounds.max.z});
   });
   activeMeshColliders=colliders;
  };
  const first=window.setTimeout(scan,350),late=window.setTimeout(scan,1400);
  return()=>{alive=false;window.clearTimeout(first);window.clearTimeout(late);activeMeshColliders=[];};
 },[scene,locationId]);
 return null;
}
const clampForVenue=(kind:VenueGroupKind|null,x:number,z:number,from?:[number,number]):[number,number] =>{
 const c:[number,number]=kind==="football"?clampStadium(x,z):GOV.on?[Math.max(-21.8,Math.min(21.8,x)),Math.max(-21.8,Math.min(16.8,z))]:activeBounds?[Math.max(-activeBounds[0],Math.min(activeBounds[0],x)),Math.max(activeBounds[1],Math.min(activeBounds[2],z))]:clampInterior(x,z);
 if(!activeBlocked||!from||!activeBlocked(c[0],c[1]))return c;
 const sx:[number,number]=[c[0],from[1]],sz:[number,number]=[from[0],c[1]];
 if(!activeBlocked(sx[0],sx[1]))return sx;
 if(!activeBlocked(sz[0],sz[1]))return sz;
 return from;
};

/** Direction the player is actually walking (set by StickMover every frame it moves), so the avatar always faces where it goes. */
const IFACE={yaw:0,t:0};
/** Live position of the player's own character, written every frame by StickMover so the avatar and camera follow with no 14 Hz state lag. */
const OWN={x:0,z:0,on:false};
function Mover({x,z,children,own,speedRef,lvl}:{x:number;z:number;children:ReactNode;own?:boolean;speedRef?:{current:number};lvl?:number}){
 const ref=useRef<THREE.Group>(null);const prev=useRef<[number,number]|null>(null);
 useFrame((_,dt)=>{const g=ref.current;if(!g)return;dt=Math.min(dt,.05);const live=!!own&&OWN.on,tx=live?OWN.x:x,tz=live?OWN.z:z,rate=live?30:7;const dx=tx-g.position.x,dz=tz-g.position.z;g.position.x=THREE.MathUtils.damp(g.position.x,tx,rate,dt);g.position.z=THREE.MathUtils.damp(g.position.z,tz,rate,dt);
  if(GOV.on){if(own&&LIFT.busy){g.position.y=LIFT.y;}else{const floorLevel=own?GOV.level:(lvl??0);const ty=govFloorY(g.position.x,g.position.z,floorLevel);g.position.y=ty;}if(own)GOV.y=g.position.y;if(own)g.position.y+=jumpOffset();}else if(own){g.position.y=THREE.MathUtils.damp(g.position.y,SEAT.on?SEAT.y:0,8,dt)+(SEAT.on?0:jumpOffset());}
  if(own){if(speedRef){const pv=prev.current;speedRef.current=pv&&dt>0?Math.min(6,Math.hypot(g.position.x-pv[0],g.position.z-pv[1])/dt):0;prev.current=[g.position.x,g.position.z];}if(performance.now()-IFACE.t<300){const dd=((IFACE.yaw-g.rotation.y+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;g.rotation.y+=dd*(1-Math.exp(-14*dt));}return;}
  if(Math.hypot(dx,dz)>.12)g.rotation.y=Math.atan2(dx,dz);});
  const inner=useRef<THREE.Group>(null);
 useFrame((_,dt)=>{const g=ref.current,ig=inner.current;if(!g||!ig)return;dt=Math.min(dt,.05);const sw=NCL.on&&NCL.v===3&&ncInPool(g.position.x,g.position.z);ig.position.y=THREE.MathUtils.damp(ig.position.y,sw?-.8:0,8,dt);const px=ig.userData["px"]??g.position.x,pz=ig.userData["pz"]??g.position.z,mv=Math.hypot(g.position.x-px,g.position.z-pz)>.004;ig.userData["px"]=g.position.x;ig.userData["pz"]=g.position.z;ig.userData["mv"]=ig.userData["mv"]?(mv?60:ig.userData["mv"]-1):(mv?60:0);ig.rotation.x=THREE.MathUtils.damp(ig.rotation.x,sw?(ig.userData["mv"]>0?1.15:.25):0,6,dt);});
 return <group ref={ref} position={[x,0,z]}><group ref={inner}>{children}</group></group>;
}

/** Third-person follow camera: sits behind the character, drag to orbit, pinch / wheel to zoom, kept inside the room. */
function FollowCam({position,kind,bnd}:{position:[number,number];kind:VenueGroupKind|null;bnd:[number,number,number]}){
 const{camera,gl}=useThree();
 const tgt=useRef({x:position[0],z:position[1]});const smooth=useRef({t:1});
 useEffect(()=>{resetOrbit();return attachOrbitDrag(gl.domElement,camOrbit,{minPitch:-.1,maxPitch:.75,minZoom:.5,maxZoom:1.8});},[gl]);
 useFrame((_,dt)=>{
  dt=Math.min(dt,.05);
  const k=1-Math.exp(-(OWN.on?18:9)*dt);
  tgt.current.x+=((OWN.on?OWN.x:position[0])-tgt.current.x)*k;tgt.current.z+=((OWN.on?OWN.z:position[1])-tgt.current.z)*k;
  const heading=Math.PI+camOrbit.yaw,z=camOrbit.zoom,back=(kind==="football"?7:4.4)*z*Math.cos(camOrbit.pitch*.7),h=(kind==="football"?3.6:2.3)*z+Math.sin(camOrbit.pitch)*4.5*z;
  let cx=tgt.current.x-Math.sin(heading)*back,cz=tgt.current.z-Math.cos(heading)*back;
  if(kind!=="football"){cx=Math.max(-bnd[0],Math.min(bnd[0],cx));cz=Math.max(bnd[1],Math.min(bnd[2],cz));}
  const cb=GOV.on?govCamBlocked:activeBlocked;
  const rayFree=(hd:number)=>{if(!cb)return 1;let tt=1;const ex=tgt.current.x-Math.sin(hd)*back,ez=tgt.current.z-Math.cos(hd)*back;while(tt>.3&&cb(tgt.current.x+(ex-tgt.current.x)*tt,tgt.current.z+(ez-tgt.current.z)*tt))tt-=.08;return tt;};
  const shrink=cb?rayFree(heading):1;
  // Do not rotate the orbit repeatedly when a wall is behind the player: that caused visible camera oscillation. The camera is smoothly shortened instead.
  // pull in instantly when a wall is behind, ease back out smoothly so orbiting never snaps or stalls
  const sm=smooth.current;if(shrink<sm.t)sm.t=shrink;else sm.t+=(shrink-sm.t)*(1-Math.exp(-6*dt));
  cx=tgt.current.x+(cx-tgt.current.x)*sm.t;cz=tgt.current.z+(cz-tgt.current.z)*sm.t;
  camera.position.set(cx,GOV.on?Math.min(h,3.9)+GOV.y:kind==="football"?h+SEAT.y:Math.min(h,5.4),cz);
  camera.lookAt(tgt.current.x+Math.sin(heading)*1.6,1.35+(GOV.on?GOV.y:SEAT.y),tgt.current.z+Math.cos(heading)*1.6);
  const cam=camera as THREE.PerspectiveCamera;if(Math.abs(cam.fov-58)>.1){cam.fov=58;cam.updateProjectionMatrix();}
 });
 return null;
}
/** Moves the character from the stick or the keyboard, relative to wherever the camera is looking. */
/** Overview camera that follows the character (same idea as the Above view in the player's room). */
function FollowOverview({position,kind}:{position:[number,number];kind:VenueGroupKind|null}){
 const{camera}=useThree();
 const ctl=useRef<any>(null);
 const tgt=useRef<[number,number]>([position[0],position[1]]);
 useFrame((_,dt)=>{
  const c=ctl.current;if(!c)return;
  const k=1-Math.exp(-10*Math.min(dt,.05));
  const liveX=OWN.on?OWN.x:position[0],liveZ=OWN.on?OWN.z:position[1];
  const nx=tgt.current[0]+(liveX-tgt.current[0])*k,nz=tgt.current[1]+(liveZ-tgt.current[1])*k;
  const dx=nx-tgt.current[0],dz=nz-tgt.current[1];tgt.current=[nx,nz];
  camera.position.x+=dx;camera.position.z+=dz;const gy=GOV.on?GOV.y:SEAT.y;camera.position.y+=gy-c.target.y;c.target.set(nx,gy,nz);c.update();
 });
 return <OrbitControls ref={ctl} enablePan={false} minPolarAngle={.45} maxPolarAngle={.95} minDistance={kind==="football"?22:11} maxDistance={kind==="football"?42:22} target={[position[0],0,position[1]]}/>;
}
function StickMover({stick,position,onPosition,kind,onWalking,view,target,route,locked=false}:{target:{current:[number,number]|null};route:{current:[number,number][];destination:[number,number]|null};view:"third"|"overview";stick:StickValue;position:[number,number];onPosition:(p:[number,number])=>void;kind:VenueGroupKind|null;onWalking:(w:boolean)=>void;locked?:boolean}){
 const{camera}=useThree();
 const keys=useRef(new Set<string>()),cur=useRef<[number,number]>(position),since=useRef(0),walking=useRef(false);
 useEffect(()=>{
  const typing=(e:KeyboardEvent)=>{const t=e.target as HTMLElement|null;return !!t&&(["INPUT","TEXTAREA"].includes(t.tagName)||t.isContentEditable);};
  const dn=(e:KeyboardEvent)=>{if(typing(e))return;const k=e.key.toLowerCase();if(k===" "){startJump();e.preventDefault();return;}if(k==="shift"){moveInput.run=true;return;}if(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"].includes(k)){keys.current.add(k);e.preventDefault();}};
  const up=(e:KeyboardEvent)=>{const k=e.key.toLowerCase();if(k==="shift")moveInput.run=false;keys.current.delete(k);};
  window.addEventListener("keydown",dn);window.addEventListener("keyup",up);
  return()=>{window.removeEventListener("keydown",dn);window.removeEventListener("keyup",up);};
 },[]);
 useFrame((_,dt)=>{
  dt=Math.min(dt,.05);
  if(locked){keys.current.clear();target.current=null;route.current=[];route.destination=null;cur.current=position;if(walking.current){walking.current=false;onWalking(false);}OWN.on=false;stick.x=0;stick.y=0;return;}
  const K=keys.current;
  const kx=(K.has("d")||K.has("arrowright")?1:0)-(K.has("a")||K.has("arrowleft")?1:0),ky=(K.has("w")||K.has("arrowup")?1:0)-(K.has("s")||K.has("arrowdown")?1:0);
  if(GOV.on&&LIFT.busy){OWN.on=false;target.current=null;cur.current=position;if(walking.current){walking.current=false;onWalking(false);}return;}
  let jx=stick.x,jy=stick.y;if(Math.hypot(jx,jy)<.06){jx=kx;jy=ky;}
  const mag=Math.min(1,Math.hypot(jx,jy));
  const moving=mag>.08;
  if(moving){target.current=null;route.current=[];route.destination=null;}
  if(moving&&SEAT.on){SEAT.on=false;SEAT.y=0;}
  // tapped a spot: walk there at normal speed instead of jumping
  let auto=false,tdx=0,tdz=0,tdist=0;
  if(!moving&&target.current){
   tdx=target.current[0]-cur.current[0];tdz=target.current[1]-cur.current[1];tdist=Math.hypot(tdx,tdz);
   if(tdist<.14){route.current.shift();target.current=route.current[0]??null;if(!target.current)route.destination=null;}
   else auto=true;
  }
  const active=moving||auto;
  if(active!==walking.current){walking.current=active;onWalking(active);}
  if(!active){if(OWN.on){OWN.on=false;onPosition(cur.current);since.current=0;return;}cur.current=position;since.current=0;return;}
  if(auto){
   const step=Math.min(tdist,1.45*(kind==="football"?1.5:1)*dt);
   const nx=clampForVenue(kind,cur.current[0]+tdx/tdist*step,cur.current[1]+tdz/tdist*step,cur.current);
   if(Math.hypot(nx[0]-cur.current[0],nx[1]-cur.current[1])<step*.2){
     const destination=route.destination;
     if(destination){
      const bounds=activeBounds?{xMax:activeBounds[0],zMin:activeBounds[1],zMax:activeBounds[2]}:{xMax:9,zMin:-7,zMax:7};
      const nextPath=findInteriorPath(cur.current,destination,(x,z)=>!!activeBlocked?.(x,z),bounds);
      route.current=nextPath??[];target.current=route.current[0]??null;
      if(!nextPath)route.destination=null;
     }else target.current=null;
    }
   if(Math.hypot(nx[0]-cur.current[0],nx[1]-cur.current[1])>1e-5){IFACE.yaw=Math.atan2(nx[0]-cur.current[0],nx[1]-cur.current[1]);IFACE.t=performance.now();}
   cur.current=nx;OWN.x=nx[0];OWN.z=nx[1];OWN.on=true;if(GOV.on)govTrack(nx[0],nx[1]);since.current+=dt;
   if(since.current>.05||!target.current){since.current=0;onPosition(nx);}
   return;
  }
  // camera heading projected on the floor
  const dirx=new THREE.Vector3();camera.getWorldDirection(dirx);
  let fwdX=dirx.x,fwdZ=dirx.z;const fl=Math.hypot(fwdX,fwdZ)||1;fwdX/=fl;fwdZ/=fl;
  if(view!=="third"&&fl<.2){fwdX=0;fwdZ=-1;}
  if(view==="third"){const h=Math.PI+camOrbit.yaw;fwdX=Math.sin(h);fwdZ=Math.cos(h);}
  const rightX=-fwdZ,rightZ=fwdX;
  const run=moveInput.run&&!combat.tired;tickStamina(run,dt);
  const speed=(run?3.3:1.45)*mag*(kind==="football"?1.5:1);
  const dx=(fwdX*jy+rightX*jx)/Math.max(.001,mag)*speed*dt,dz=(fwdZ*jy+rightZ*jx)/Math.max(.001,mag)*speed*dt;
  const next=clampForVenue(kind,cur.current[0]+dx,cur.current[1]+dz,cur.current);
  if(Math.hypot(next[0]-cur.current[0],next[1]-cur.current[1])>1e-5){IFACE.yaw=Math.atan2(next[0]-cur.current[0],next[1]-cur.current[1]);IFACE.t=performance.now();}
  cur.current=next;OWN.x=next[0];OWN.z=next[1];OWN.on=true;if(GOV.on)govTrack(next[0],next[1]);
  since.current+=dt;
  if(since.current>.07){since.current=0;onPosition(next);}
 });
 return null;
}

/** Fades wall-like boxes that sit between the camera and the player (or around the camera) so walls never block the view inside interiors/homes. */
function WallFader({position}:{position:[number,number]}){
 const{scene,camera}=useThree();
 const walls=useRef<THREE.Mesh[]>([]);const since=useRef(9);const scan=useRef(9);
 const rc=useMemo(()=>new THREE.Raycaster(),[]);const box=useMemo(()=>new THREE.Box3(),[]);
 const tgt=useMemo(()=>new THREE.Vector3(),[]);const dir=useMemo(()=>new THREE.Vector3(),[]);const sc=useMemo(()=>new THREE.Vector3(),[]);
 useFrame((_,dt)=>{
  scan.current+=dt;since.current+=dt;
  if(scan.current>1.2){scan.current=0;const found:THREE.Mesh[]=[];
   scene.traverse(o=>{const m=o as THREE.Mesh;if(!m.isMesh||m.userData["noFade"])return;const g=m.geometry as THREE.BoxGeometry;if(g?.type!=="BoxGeometry"||Array.isArray(m.material))return;
    const q=g.parameters;m.getWorldScale(sc);const w=q.width*Math.abs(sc.x),h=q.height*Math.abs(sc.y),d=q.depth*Math.abs(sc.z);
    if(h<2.2||Math.min(w,d)>.9||Math.max(w,d)<2)return;
    if(!m.userData["wf"]){m.material=(m.material as THREE.Material).clone();m.userData["wf"]={a:1};}
    found.push(m);});
   walls.current=found;}
  if(since.current<.05)return;const step=since.current;since.current=0;
  tgt.set(position[0],1.1,position[1]);dir.copy(tgt).sub(camera.position);const dist=dir.length();
  const hits=new Set<THREE.Object3D>();
  if(dist>.3){dir.normalize();rc.set(camera.position,dir);rc.far=Math.max(0,dist-.35);rc.intersectObjects(walls.current,false).forEach(h=>hits.add(h.object));}
  const k=1-Math.exp(-14*step);
  for(const m of walls.current){
   box.setFromObject(m).expandByScalar(.7);
   const want=hits.has(m)||box.containsPoint(camera.position)?.12:1;
   const st=m.userData["wf"] as{a:number};const mat=m.material as THREE.MeshStandardMaterial;
   const n=Math.abs(want-st.a)<.01?want:st.a+(want-st.a)*k;
   if(n===st.a)continue;st.a=n;
   const solid=n>=.999;if(mat.transparent===solid){mat.transparent=!solid;mat.depthWrite=solid;mat.needsUpdate=true;}
   mat.opacity=n;
  }
 });
 return null;
}

function InteriorXmas({kind,location}:{kind:VenueGroupKind|null;location:Location}){
 const b:[number,number,number]=String(location.city_id??"")==="michael_city"?michaelInteriorBounds(location):kind==="club"?[9,-7,7]:[12.2,-8.6,8.9];
 const w=b[0]*2,d=b[2]-b[1];
 return <XmasInterior cx={0} cz={(b[1]+b[2])/2} w={w} d={d} h={3.2} night={1} seed={location.slug?.length??1} trees={w*d>150?3:2}/>;
}
const casinoBand=(z:number):[number,number]=>z>=19?[19,58]:z>=-21?[-21,19]:[-61,-21];
function InteriorScene({player,guests,npcs,position,onPosition,kind,animation,location,view,stick,onFloorTap,fx,target,route,jailed=false,ncLevel}:{target:{current:[number,number]|null};route:{current:[number,number][];destination:[number,number]|null};fx?:ReactNode;player:Player;guests:Guest[];npcs:Guest[];position:[number,number];onPosition:(p:[number,number])=>void;kind:VenueGroupKind|null;animation:string;location:Location;view:"third"|"overview";stick:StickValue;onFloorTap:()=>boolean;jailed?:boolean;ncLevel?:number}) {
 const xm=useXmas();const[walking,setWalking]=useState(false); const mySpeed=useRef(0); const emote=useEmote();useEffect(()=>{if(walking)stopEmote();},[walking]);
 const floorClick=(x:number,z:number)=>{
  if(onFloorTap())return;
  if(SEAT.on){SEAT.on=false;SEAT.y=0;}
  if(kind==="football"){const c=clampForVenue(kind,x,z,position);target.current=[c[0],c[1]];return;}
  const snapped=snapInteriorCell(x,z);
  const bounds=activeBounds?{xMax:activeBounds[0],zMin:activeBounds[1],zMax:activeBounds[2]}:{xMax:9,zMin:-7,zMax:7};
  const destination=snapped;
  const path=findInteriorPath(position,destination,(px,pz)=>!!activeBlocked?.(px,pz),bounds);
  if(path===null){route.current=[];route.destination=null;target.current=null;toast.error("That tile is blocked or there is no open route to it.");return;}
  route.current=path;route.destination=destination;target.current=path[0]??null;
 };
 return <>
  <InteriorCollisionRegistry locationId={location.id}/><ambientLight intensity={1.7}/><directionalLight position={[4,9,5]} intensity={2.4} castShadow/>
  {kind==="football"?<StadiumBowl onFloorClick={floorClick}/>:kind==="gym"?<GymRoom onFloorClick={floorClick}/>:kind==="club"?(ncLevel===0?<ReceptionRoom onFloorClick={floorClick}/>:ncLevel===1?<LoungeRoom overview={view==="overview"} onFloorClick={floorClick}/>:ncLevel===2?<ConstructionRoom onFloorClick={floorClick}/>:<><ClubRoom overview={view==="overview"} onFloorClick={floorClick}/>{ncLevel===3&&<ClubExtras overview={view==="overview"}/>}</>):String(location.city_id??"")==="michael_city"?<MichaelCityInteriorRoom level={GOV.on?GOV.level:0} overview={view==="overview"} location={location} onFloorClick={floorClick} band={location.slug===CASINO_SLUG?casinoBand(position[1]):location.slug===CITY_HALL_SLUG?cityHallBand(position[1]):null}/>:<InteriorRoom tier={2} interactive={false} onFloorClick={floorClick}/>}
  <Mover own speedRef={mySpeed} x={position[0]} z={position[1]}><PlayerAvatar3D speedRef={mySpeed} url={myAvatarUrl(player.gender)} gender={player.gender} name={player.display_name||player.username||"You"} animation={walking?"walk":(emote??(workLock.on?"work":animation))} style={{skin:player.skin_tone,hair:player.hair_style,hairColor:player.hair_color,shirt:player.shirt_color||player.avatar,outfit:player.outfit_style,...lookExtras(player).faceBuild}} clothes={lookExtras(player).clothes} worn={player.worn} scale={.85}/></Mover>
  {[...guests,...npcs].filter(g=>!GOV.on||(g.l??0)===GOV.level).map(g=><Mover key={g.key} x={g.x} z={g.z} lvl={g.l??0}><PlayerAvatar3D url={npcAvatarUrl(String(g.key)+g.name,g.gender,/officer|police|cop\b|inspector|sergeant|constable|guard|warden/i.test(String(g.name))?"cop":"citizen")} {...(g.gender==="male"||g.gender==="female"||g.gender==="woman"?{gender:g.gender}:{})} worn={g.worn} name={guests.includes(g)?g.name:""} animation={g.animation||"idle"} style={{...(String(g.key).startsWith("npc:")||!g.hair?npcHair(String(g.key)+g.name,g.gender):{hair:g.hair}),...(g.hairColor!==undefined?{hairColor:g.hairColor}:{}),...(g.shirt!==undefined?{shirt:g.shirt}:{}),...(g.skin?{skin:g.skin}:{}),...(g.face?{face:g.face}:{}),...(g.build?{build:g.build}:{})}} scale={.85}/></Mover>)}
  {fx}
  {xm&&kind!=="football"&&kind!=="gym"&&(!GOV.on||GOV.level===0)&&<InteriorXmas kind={kind} location={location}/>}
  <StickMover target={target} route={route} view={view} stick={stick} position={position} onPosition={onPosition} kind={kind} onWalking={setWalking} locked={jailed}/>
  {kind!=="football"&&<WallFader position={position}/>}
  {view==="third"?<FollowCam position={position} kind={kind} bnd={String(location.city_id??"")==="michael_city"?michaelInteriorBounds(location):[12.2,-8.6,8.9]}/>:<FollowOverview position={position} kind={kind}/>}
 </>;
}

export function EnterableInterior({player,location,onExit}:{player:Player;location:Location;onExit:()=>void}) {
 const jailed=location.slug==="michael-police-station"&&Boolean(player.jail_until&&new Date(player.jail_until).getTime()>Date.now());
 // Match the holding-cell interaction point in the Police HQ interior layout.
 const cellPos:[number,number]=[9.4,-2.2];
 const startPos:[number,number]=jailed?cellPos:getVenueGroupKind(location)==="football"?[0,70]:String(location.city_id??"")==="michael_city"?michaelInteriorStart(location):[0,3];
 const [position,setPosition]=useState<[number,number]>(startPos);
 useEffect(()=>{if(jailed){setPosition(cellPos);OWN.x=cellPos[0];OWN.z=cellPos[1];OWN.on=false;}},[jailed,location.id]);
 const [chatOpen,setChatOpen]=useState(false);
 const [uniTab,setUniTab]=useState<UniTab|null>(null);
 const [courtTab,setCourtTab]=useState<CourtTab|null>(null);
 const [airTab,setAirTab]=useState<string|null>(null);const [busOpen,setBusOpen]=useState(false);const [pollTab,setPollTab]=useState<string|null>(null);const [hallTab,setHallTab]=useState<string|null>(null);const [mkTab,setMkTab]=useState<string|null>(null);const [airLiftFrom,setAirLiftFrom]=useState<number|null>(null);
 const [casinoGame,setCasinoGame]=useState<string|null>(null);const [casinoLiftFrom,setCasinoLiftFrom]=useState<number|null>(null);
 const isVip=Number(player.balance??0)>=CASINO_VIP_MIN;
 useEffect(()=>{if(location.slug!==CASINO_SLUG)return;setCourtZones(isVip?["vip"]:[]);return()=>setCourtZones(null);},[location.slug,isVip]);
 const [pdAct,setPdAct]=useState<PoliceAction|null>(null);const [pdLiftFrom,setPdLiftFrom]=useState<number|null>(null);
 const [hospAct,setHospAct]=useState<HospAction|null>(null);const [wardrobeOpen,setWardrobeOpen]=useState(false);
 useEffect(()=>{if(location.slug!=="michael-hospital")return;let alive=true;const go=()=>void hospAccess().then(a=>{if(alive)setCourtZones([...(a.staff?["staff"]:[]),...(a.ward?["ward"]:[])]);}).catch(()=>{if(alive)setCourtZones([]);});go();const t=window.setInterval(go,15000);return()=>{alive=false;window.clearInterval(t);setCourtZones(null);};},[location.slug]);
 useEffect(()=>{if(location.slug!==CITY_HALL_SLUG)return;let alive=true;const go=()=>void rp<{zones:string[]}>("hall_my_zones").then(a=>{if(alive)setCourtZones(a.zones??[]);}).catch(()=>{if(alive)setCourtZones([]);});go();const t=window.setInterval(go,15000);return()=>{alive=false;window.clearInterval(t);setCourtZones(null);};},[location.slug]);
 useEffect(()=>{if(location.slug!==POLICE_HQ_SLUG)return;let alive=true;const go=()=>void pdAccess().then(a=>{if(alive)setCourtZones(a.zones??[]);}).catch(()=>{if(alive)setCourtZones([]);});go();const t=window.setInterval(go,20000);return()=>{alive=false;window.clearInterval(t);setCourtZones(null);};},[location.slug]);
 useEffect(()=>{if(location.slug!=="michael-high-court")return;let alive=true;const go=()=>void courtAccess().then(a=>{if(alive)setCourtZones(a.zones??[]);}).catch(()=>{if(alive)setCourtZones([]);});go();const t=window.setInterval(go,30000);return()=>{alive=false;window.clearInterval(t);setCourtZones(null);};},[location.slug]);
 const [auctionOpen,setAuctionOpen]=useState<null|"reception"|"buy"|"rent_estate"|"rent_res"|"dues">(null);
 const [view,setView]=useState<"third"|"overview">(()=>loadSettings().interiorView);
 const stick=useRef<StickValue>({x:0,y:0}).current;
 const onFloorTap=()=>{const m=camOrbit.moved;camOrbit.moved=false;return m;};
 const positionRef=useRef<[number,number]>(startPos);
 const walkTarget=useRef<[number,number]|null>(null);
  const walkRoute=useRef<{current:[number,number][];destination:[number,number]|null}>({current:[],destination:null});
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
 const isClub=groupKind==="club";
 const isNc=location.slug===NC_SLUG;
 const[ncLevel,setNcLevel]=useState<NcLevel>(0);
 const inLobby=isNc&&ncLevel!==3;
 const isBoutique=location.slug==="michael-boutique";
 const[shopOpen,setShopOpen]=useState(false);
 const publicBuilding=!location.slug.startsWith("unit-");
 const bi=useBuildingItems(location.slug,publicBuilding);
 const[biSel,setBiSel]=useState<string|null>(null);
 const[biArr,setBiArr]=useState(false);
 const clubFeed=useClubFeed(location.slug,isClub);
 const[suspense,setSuspense]=useState(false);
 useEffect(()=>{if(!isClub)return;const t=window.setInterval(()=>{const now=Date.now()+clubFeed.offset.current;const on=(clubFeed.feed?.events??[]).some(e=>e.kind==="bottle"&&e.tier>=5&&new Date(e.show_at).getTime()<=now&&new Date(e.ends_at).getTime()>now);setSuspense(v=>v===on?v:on);},500);return()=>window.clearInterval(t);},[isClub,clubFeed.feed,clubFeed.offset]);
 const clubAudio=useClubAudio(isClub&&!(isNc&&(ncLevel===0||ncLevel===2)),suspense,isNc&&ncLevel===1?.4:1);
 useSuspenseAudio(suspense,clubAudio.muted);
 const inShowdown=isClub&&clubFeed.feed?.showdown?.status==="active"&&(clubFeed.feed.showdown.challenger_id===player.id||clubFeed.feed.showdown.opponent_id===player.id);
  const mySession=groupSessions.find(s=>s.joined)??null;
 const avatarAnimation=mySession?animationForVenueGroup(mySession.kind):(groupKind==="club"&&(dancing||inShowdown)?"dance":"idle");
 const identity=()=>({l:GOV.on?GOV.level:NCL.v,name:player.display_name||player.username||"Player",x:positionRef.current[0],z:positionRef.current[1],color:"#e0a34b",gender:player.gender,hairColor:player.hair_color,shirt:player.shirt_color||player.avatar,animation:avatarAnimation,skin:player.skin_tone,hair:player.hair_style,face:player.face_style,build:player.build_style,worn:player.worn});
 const refreshGroupSessions=async()=>{
  if(!groupKind)return;
  const rows=await getVenueGroupSessions(location.id,groupKind);
  setGroupSessions(rows);
 };
 useEffect(()=>{let alive=true;void getCityNpcs(location.id).then(rows=>{if(!alive)return;const spots:[number,number][]=String(location.city_id??"")==="michael_city"?[[-4,6],[4,6],[-9,6],[9,6]]:[[-4,1],[4,1],[-4,-3],[4,-3]];setNpcs(rows.slice(0,location.slug===GOV_SLUG?0:4).map((n,i)=>({key:"npc:"+n.id,name:n.name,x:spots[i]![0],z:spots[i]![1],color:"#a77acb",gender:n.gender||"female",hairColor:i%2?"brown":"black",shirt:i%2?"pink":"purple",animation:"idle"})));}).catch(()=>setNpcs([]));return()=>{alive=false;};},[location.id]);
 // Live roster: presence says who is inside (and their look); a fast broadcast stream carries positions so people move in real time.
 const roster=useRef<Map<string,Guest>>(new Map());
 const moved=useRef<Map<string,number>>(new Map());
 const liveAt=useRef<Map<string,number>>(new Map());
 const publishGuests=()=>{const now=Date.now();setGuests([...roster.current.values()].filter(g=>!NCL.on||(g.l??0)===NCL.v).map(g=>g.animation==="idle"&&now-(moved.current.get(g.key)||0)<450?{...g,animation:"walk"}:g));};
 useEffect(()=>{NCL.on=isNc;NCL.v=ncLevel;publishGuests();return()=>{NCL.on=false;NCL.v=0;};},[isNc,ncLevel]); // eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{const t=window.setInterval(()=>{const now=Date.now();if([...moved.current.values()].some(v=>now-v>=450&&now-v<1200))publishGuests();},350);return()=>window.clearInterval(t);},[]);
 useEffect(()=>{
  roster.current=new Map();moved.current=new Map();liveAt.current=new Map();setGuests([]);
  const channel=supabase.channel("interior:"+location.id,{config:{presence:{key:player.id},broadcast:{self:false}}});
  presenceRef.current=channel;
  const sync=()=>{const state=channel.presenceState() as Record<string,any[]>;const next=new Map<string,Guest>();Object.entries(state).forEach(([key,rows])=>{if(key===player.id)return;const p=rows[rows.length-1]||{};const old=roster.current.get(key);const live=!!old&&Date.now()-(liveAt.current.get(key)||0)<3000;const level=live?(old?.l??Number(p.l||0)):Number(p.l||0);next.set(key,{key,l:level,name:String(p.name||"Visitor"),x:live&&old?old.x:Number(p.x||0),z:live&&old?old.z:Number(p.z||0),color:String(p.color||"#8a70cf"),gender:p.gender,hairColor:p.hairColor,shirt:p.shirt,skin:p.skin,hair:p.hair,face:p.face,build:p.build,worn:p.worn,animation:String(live&&old?old.animation||"idle":p.animation||"idle")});});roster.current=next;publishGuests();};
  channel.on("presence",{event:"sync"},sync).on("broadcast",{event:"pos"},({payload})=>{
   const id=String(payload?.id||"");if(!id||id===player.id)return;
   const old=roster.current.get(id);const x=Number(payload.x||0),z=Number(payload.z||0);
   if(old&&Math.hypot(old.x-x,old.z-z)>.03)moved.current.set(id,Date.now());
   liveAt.current.set(id,Date.now());
   roster.current.set(id,{...(old??{key:id,name:String(payload.n||"Visitor"),color:"#8a70cf"}),x,z,l:Number(payload.l||0),animation:String(payload.a||"idle")});
   publishGuests();
  }).subscribe(async status=>{if(status==="SUBSCRIBED"){await channel.track(identity());void channel.send({type:"broadcast",event:"pos",payload:{id:player.id,n:identity().name,x:positionRef.current[0],z:positionRef.current[1],l:GOV.on?GOV.level:NCL.v,a:identity().animation}});}});
  return()=>{presenceRef.current=null;void supabase.removeChannel(channel)};
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[location.id,player.id,player.display_name,player.username]);
 useEffect(()=>{const c=supabase.channel("interior-chat:"+location.id);chatChannelRef.current=c;c.on("broadcast",{event:"message"},({payload})=>setChat(old=>[...old,{name:String(payload.name||"Player"),text:String(payload.text||"")}].slice(-30)));c.subscribe();return()=>{chatChannelRef.current=null;void supabase.removeChannel(c)}},[location.id]);
 // Positions go out as broadcast (~9/s, cheap); the heavier presence record is refreshed only on animation / name changes and every few seconds.
 const lastTrack=useRef(0),lastPos=useRef(0);
 const emoteNow=useEmote();const sendAnim=emoteNow??avatarAnimation;const sendAnimRef=useRef(sendAnim);sendAnimRef.current=sendAnim;
 // heartbeat so people who walk in later (or missed a packet) still get the position and pose of anyone standing still
 useEffect(()=>{const t=window.setInterval(()=>{if(presenceRef.current?.state==="joined")void presenceRef.current.send({type:"broadcast",event:"pos",payload:{id:player.id,n:identity().name,x:positionRef.current[0],z:positionRef.current[1],l:GOV.on?GOV.level:NCL.v,a:sendAnimRef.current}});},2000);return()=>window.clearInterval(t);// eslint-disable-next-line react-hooks/exhaustive-deps
 },[player.id]);
 useEffect(()=>{const wait=Math.max(0,110-(Date.now()-lastPos.current));const t=window.setTimeout(()=>{lastPos.current=Date.now();if(presenceRef.current?.state==="joined")void presenceRef.current.send({type:"broadcast",event:"pos",payload:{id:player.id,n:identity().name,x:positionRef.current[0],z:positionRef.current[1],l:GOV.on?GOV.level:NCL.v,a:sendAnim}});},wait);return()=>window.clearTimeout(t);// eslint-disable-next-line react-hooks/exhaustive-deps
 },[position,sendAnim]);
 useEffect(()=>{lastTrack.current=Date.now();void presenceRef.current?.track(identity());// eslint-disable-next-line react-hooks/exhaustive-deps
 },[avatarAnimation,player.display_name,player.username,player.hair_style,player.skin_tone,JSON.stringify(player.worn??{})]);
 useEffect(()=>{const t=window.setInterval(()=>{lastTrack.current=Date.now();void presenceRef.current?.track(identity());},4000);return()=>window.clearInterval(t);// eslint-disable-next-line react-hooks/exhaustive-deps
 },[]);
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
 const isGov=location.slug===GOV_SLUG;
 GOV.on=isGov;
 if(isGov)GOV.others=guests.map(g=>({x:g.x,z:g.z,l:g.l??0}));
 const[govPanel,setGovPanel]=useState<{action:GovAction;dept?:string}|null>(null);
 const[banner,setBanner]=useState<string|null>(null);
 useEffect(()=>{if(!isGov)return;GOV.level=0;GOV.y=0;let alive=true;const load=()=>void rp<any>("gov_my_access").then(a=>{if(alive&&a)setGovAccess({offices:a.offices??[],role:a.role??null,is_admin:!!a.is_admin});}).catch(()=>undefined);load();const t=window.setInterval(load,20000);return()=>{alive=false;window.clearInterval(t);GOV.on=false;GOV.level=0;GOV.y=0;};},[isGov]);
 const roomHere=isGov?govRoomAt(position[0],position[1],GOV.level):null;
 useEffect(()=>{if(!roomHere)return;setBanner(roomHere);const t=window.setTimeout(()=>setBanner(null),2600);return()=>window.clearTimeout(t);},[roomHere]);
 const layoutBlocked=isGov?govBlocked:isMichael?(x:number,z:number)=>michaelInteriorBlocked(location,x,z):()=>false;
  activeBlocked=isNc?(x:number,z:number)=>ncBlocked(ncLevel,x,z):isMichael||isGov?layoutBlocked:(x:number,z:number)=>activeMeshColliders.some(r=>x>=r.minX-.36&&x<=r.maxX+.36&&z>=r.minZ-.36&&z<=r.maxZ+.36);
 activeBounds=isMichael?(isNc&&ncLevel===0?[9.1,-7.1,14.6]:michaelInteriorBounds(location)):null;
 const staff:Guest[]=groupKind==="club"?(isNc?(ncLevel===0?NC_LOBBY_STAFF:ncLevel===1?NC_LOUNGE_STAFF:ncLevel===2?[]:[...CLUB_DANCERS,...NC_CLUB_STAFF]):CLUB_DANCERS):isMichael?michaelInteriorStaff(location).map((p,i)=>({key:"staff:"+i,name:p.name,x:p.x,z:p.z,color:"#7a8aa0",gender:p.gender,shirt:p.shirt,l:p.lv??0,animation:"idle"})):[];
 const spotsHere=isMichael?michaelInteriorSpots(location):[];
 const nearSpot=spotsHere.find(sp=>Math.hypot(sp.x-position[0],sp.z-position[1])<2.6&&(!isGov||(sp.lv??0)===GOV.level))??null;
 const handleSpotAction=(sp:{label:string;line:string;uni?:UniTab;gov?:GovAction;dept?:string;court?:string;hosp?:string;home?:string;tp?:[number,number];pd?:string;casino?:string;cl?:number;vipOnly?:boolean;air?:string;al?:number;poll?:string;hall?:string;sit?:number;mk?:string;bus?:string;auction?:"reception"|"buy"|"rent_estate"|"rent_res"|"dues"})=>{if(sp.gov==="exit"){onExit();return;}if(sp.bus){setChat(old=>[...old,{name:sp.label,text:sp.line}].slice(-30));setBusOpen(true);return;}if(sp.al!==undefined){setChat(old=>[...old,{name:sp.label,text:sp.line}].slice(-30));setAirLiftFrom(sp.al);return;}if(sp.mk){setChat(old=>[...old,{name:sp.label,text:sp.line}].slice(-30));setMkTab(sp.mk);return;}if(sp.sit!==undefined){setChat(old=>[...old,{name:sp.label,text:sp.line}].slice(-30));sitHere(sp.x,sp.z,sp.sit);return;}
 if(sp.hall){setChat(old=>[...old,{name:sp.label,text:sp.line}].slice(-30));setHallTab(sp.hall);return;}
 if(sp.poll){setChat(old=>[...old,{name:sp.label,text:sp.line}].slice(-30));setPollTab(sp.poll);return;}if(sp.air){setChat(old=>[...old,{name:sp.label,text:sp.line}].slice(-30));setAirTab(sp.air);return;}if(sp.cl!==undefined){setChat(old=>[...old,{name:sp.label,text:sp.line}].slice(-30));setCasinoLiftFrom(sp.cl);return;}if(sp.casino){setChat(old=>[...old,{name:sp.label,text:sp.line}].slice(-30));setCasinoGame(sp.casino);return;}if(sp.vipOnly&&!isVip){toast.error("VIP members only: keep a balance of ₦5,000,000 or more.");return;}if(sp.gov==="lift"){if(!liftRide(()=>{setPosition(([x,z])=>[x,z]);toast.success(GOV.level?"Upper floor":"Ground floor");},()=>setPosition([LIFT_X,LIFT_CALL_Z]))){toast.message("The lift is moving");return;}setPosition([LIFT_X,LIFT_Z+.1]);return;}if(sp.gov){if(sp.gov==="audience")void chatChannelRef.current?.send({type:"broadcast",event:"message",payload:{name:player.display_name||player.username||"Player",text:"requests an audience with the Governor"}});setChat(old=>[...old,{name:sp.label,text:sp.line}].slice(-30));setGovPanel({action:sp.gov,...(sp.dept?{dept:sp.dept}:{})});return;}if(sp.tp){setChat(old=>[...old,{name:sp.label,text:sp.line}].slice(-30));setPosition(sp.tp);return;}if(sp.home){setChat(old=>[...old,{name:sp.label,text:sp.line}].slice(-30));if(sp.home==="wardrobe")setWardrobeOpen(true);else window.dispatchEvent(new CustomEvent("oasis:home",{detail:{action:sp.home,label:sp.label}}));return;}if(sp.pd){setChat(old=>[...old,{name:sp.label,text:sp.line}].slice(-30));if(sp.pd==="lift"){const z=position[1];setPdLiftFrom(z>25?0:z>-1?1:z>-31?2:3);return;}if(sp.pd==="stairs"){void pdLift(1).then(()=>{setPosition(POLICE_LANDING[1]!);toast.success("Administration floor");}).catch(e=>toast.error((e as Error).message));return;}setPdAct(sp.pd as PoliceAction);return;}if(sp.hosp){setChat(old=>[...old,{name:sp.label,text:sp.line}].slice(-30));setHospAct(sp.hosp as HospAction);return;}if(sp.auction){setAuctionOpen(sp.auction);return;}if(sp.uni){setUniTab(sp.uni);return;}if(sp.court){setChat(old=>[...old,{name:sp.label,text:sp.line}].slice(-30));setCourtTab(sp.court as CourtTab);return;}setChat(old=>[...old,{name:sp.label,text:sp.line}].slice(-30));void chatChannelRef.current?.send({type:"broadcast",event:"message",payload:{name:player.display_name||player.username||"Player",text:"is at the "+sp.label.toLowerCase()}});};
 const posMap=useRef<Record<string,[number,number]>>({});
 {const m:Record<string,[number,number]>={};guests.forEach(g=>{m[g.key]=[g.x,g.z];});m[player.id]=position;posMap.current=m;}
 const near=guests.filter(g=>Math.hypot(g.x-position[0],g.z-position[1])<2.6);
 const sitAt=(k:SeatKind)=>{const sp=seatSpot(k);OWN.on=false;walkTarget.current=null;walkRoute.current.current=[];walkRoute.current.destination=null;SEAT.on=true;SEAT.y=sp.y;IFACE.yaw=sp.yaw;IFACE.t=performance.now();camOrbit.yaw=sp.yaw-Math.PI;camOrbit.zoom=.5;setPosition([sp.x,sp.z]);playEmote("UAL_Sitting_Idle_Loop");};
// seats inside plan interiors: stand on the free tile in front of the sofa/chair, face the sofa's front, play the sitting loop; walking away stands up (same SEAT flag the stadium uses)
 const [seated,setSeated]=useState(false);
 const sitHere=(x:number,z:number,yaw:number)=>{OWN.on=false;walkTarget.current=null;walkRoute.current.current=[];walkRoute.current.destination=null;SEAT.on=true;SEAT.y=0;IFACE.yaw=yaw;IFACE.t=performance.now();camOrbit.yaw=yaw-Math.PI;setPosition([x,z]);playEmote("UAL_Sitting_Idle_Loop");setSeated(true);};
 const standHere=()=>{SEAT.on=false;SEAT.y=0;stopEmote();setSeated(false);};
 useEffect(()=>{if(!seated)return;const t=window.setInterval(()=>{if(!SEAT.on){stopEmote();setSeated(false);}},300);return()=>window.clearInterval(t);},[seated]);
 const standUp=()=>{SEAT.on=false;SEAT.y=0;stopEmote();setPosition([0,17]);};
 const moveBy=(dx:number,dz:number)=>setPosition(([x,z])=>clampForVenue(groupKind,x+dx,z+dz,[x,z]));
 const startGroup=async()=>{if(!groupKind||groupBusy||mySession)return;setGroupBusy(true);try{await startVenueGroupSession(location.id,groupKind);toast.success("Group activity opened. Players inside this venue can join.");await refreshGroupSessions();}catch(error){toast.error(error instanceof Error?error.message:"Could not start the group activity.");}finally{setGroupBusy(false);}};
 const joinGroup=async(id:string)=>{if(groupBusy)return;setGroupBusy(true);try{await joinVenueGroupSession(id);toast.success("You joined the group activity.");await refreshGroupSessions();}catch(error){toast.error(error instanceof Error?error.message:"Could not join this group activity.");}finally{setGroupBusy(false);}};
 const finishGroup=async(id:string)=>{if(groupBusy)return;setGroupBusy(true);try{const result=await completeVenueGroupSession(id);if(result.expired)toast.error("This group session expired before it was completed.");else if(result.already_completed)toast.info("This group session was already completed.");else toast.success("Group activity completed. Eligible players still inside received their rewards.");await refreshGroupSessions();}catch(error){toast.error(error instanceof Error?error.message:"Could not complete this group activity.");}finally{setGroupBusy(false);}};
 const groupTitle=groupKind==="gym"?"Group workout":groupKind==="football"?"Stadium football":"Club social";
 const GroupIcon=groupKind==="gym"?Dumbbell:groupKind==="football"?Trophy:Music2;
 // portalled to <body>: the map lives in its own stacking context, which let the game HUD paint over interiors
 return createPortal(<div className="landscape-game-shell interior-game-root fixed inset-0 z-[130] bg-[#101411] text-white">
  <div className="interior-topbar absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 bg-[#111713]/90 px-2 py-1.5 backdrop-blur-xl"><button onClick={onExit} className="flex items-center gap-1 rounded-full bg-white/10 px-2 py-1.5 text-[10px] font-bold"><ArrowLeft size={16}/> Exit</button><div className="min-w-0 flex-1 text-center"><b className="block truncate text-[11px]">{roomName}</b><span className="text-[8px] text-emerald-300">{guests.length+1} player{guests.length===0?"":"s"} inside · Open interior</span></div><div className="flex items-center gap-1"><button onClick={()=>setView(v=>v==="third"?"overview":"third")} aria-label="Switch camera view" className="flex items-center gap-1 rounded-full bg-white/10 px-2 py-1.5 text-[9px] font-black"><Eye size={14}/>{view==="third"?"Third person":"Overview"}</button><button onClick={()=>window.dispatchEvent(new CustomEvent("lagos-open-phone"))} aria-label="Open phone" className="rounded-full bg-emerald-400/15 p-1.5 text-emerald-300"><Smartphone size={16}/></button></div></div>
  <div className="absolute inset-0 pt-14"><Canvas shadows={!lite} onCreated={({gl})=>{gl.localClippingEnabled=true;}} camera={{position:groupKind==="football"?[22,25,24]:String(location.city_id??"")==="michael_city"?[14,17,18]:[11,13,13],fov:42}} dpr={lite?[1,1]:[1,1.25]}><InteriorScene target={walkTarget} route={walkRoute.current} player={player} guests={guests} npcs={[...npcs,...staff]} position={position} onPosition={setPosition} kind={groupKind} animation={avatarAnimation} location={location} view={view} stick={stick} onFloorTap={onFloorTap} jailed={jailed} {...(isNc ? { ncLevel } : {})} fx={<>{isNc&&<NcPhotoShooter/>}{isClub&&!inLobby&&<ClubFX events={clubFeed.feed?.events??[]} offset={clubFeed.offset.current} positions={posMap}/>}{publicBuilding&&<BuildingFurniture3D items={bi.items} selected={biSel} onSelect={setBiSel} arranging={biArr}/>}</>}/></Canvas></div>
  {publicBuilding&&<AdminArrangePanel slug={location.slug} position={position} items={bi.items} setItems={bi.setItems as never} reload={bi.reload} selected={biSel} setSelected={setBiSel} arranging={biArr} setArranging={setBiArr}/>}
  {isMichael&&<div className="absolute left-3 top-[4.4rem] z-30"><VenueServices slug={location.slug} label="⭐ Things to do" className="rounded-full bg-amber-400 px-4 py-2 text-xs font-black text-black shadow-xl"/></div>}
  {["michael-movie-theater","michael-nightlife-venue","michael-uni-auditorium"].includes(location.slug)&&<VenueTicketGate slug={location.slug} title={location.name} onExit={onExit}/>}
  {isNc&&<NightClubUI level={ncLevel} goLevel={l=>{setNcLevel(l);setPosition(NC_SPAWN[l]);}} position={position} moveTo={setPosition} audio={{muted:clubAudio.muted,setMuted:clubAudio.setMuted,volume:clubAudio.volume,setVolume:clubAudio.setVolume}}/>}
  {location.slug==="michael-stadium"&&<StadiumPanel onExit={onExit} sitAt={sitAt} standUp={standUp}/>}
  {location.slug==="michael-car-dealership"&&<DealershipPanel/>}
  {isBoutique&&<button onClick={()=>setShopOpen(true)} className="absolute bottom-24 left-3 z-20 rounded-full bg-gradient-to-r from-pink-500 to-violet-600 px-4 py-2.5 text-xs font-black text-white shadow-lg">👗 Browse clothes</button>}
  {shopOpen&&<BoutiqueShop player={player} balance={Number(player.balance??0)} onClose={()=>setShopOpen(false)} onChanged={()=>window.dispatchEvent(new CustomEvent("lagos-refresh-player"))}/>}
  {isClub&&!inLobby&&<><ClubBanner feed={clubFeed.feed} offset={clubFeed.offset.current} audio={clubAudio}/><ClubPanel slug={location.slug} meId={player.id} position={position} guests={guests} feed={clubFeed.feed} refresh={clubFeed.refresh} audio={clubAudio}/></>}
  {groupKind&&!inLobby&&<div className="interior-group-panel absolute left-3 top-[3.25rem] z-30 w-[min(72vw,270px)] rounded-xl border border-emerald-300/20 bg-[#101713]/90 p-2 shadow-2xl backdrop-blur-xl">
   <div className="flex items-center justify-between gap-2"><div className="min-w-0"><div className="flex items-center gap-1.5 text-[11px] font-black text-emerald-200"><GroupIcon size={14}/>{groupTitle}</div><p className="mt-0.5 text-[9px] text-white/60">Players in this venue can join the same live session</p></div><button disabled={groupBusy||!!mySession} onClick={()=>void startGroup()} className="shrink-0 rounded-xl bg-emerald-400 px-3 py-2 text-[10px] font-black text-black disabled:opacity-45">{groupBusy?"Please wait":mySession?"Joined":"＋ Start group"}</button></div>
   {mySession&&<div className="mt-2 flex items-center gap-1.5 rounded-lg bg-emerald-400/10 px-2 py-1.5 text-[9px] text-emerald-100"><Check size={12}/><span>You're participating in this session. {Math.max(0,Math.ceil((new Date(mySession.ready_at).getTime()-clock)/1000))>0?"Stay in the venue until it is ready.":"Your group is ready to finish."}</span></div>}
   <div className="mt-2 max-h-28 space-y-1 overflow-y-auto">{groupSessions.length===0?<p className="rounded-lg bg-white/5 px-2 py-2 text-[9px] text-white/55">No open group session yet. Start one to invite players here.</p>:groupSessions.map(session=>{const seconds=Math.max(0,Math.ceil((new Date(session.ready_at).getTime()-clock)/1000));const ready=seconds===0;return <div key={session.session_id} className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-2 py-1.5"><div className="min-w-0"><b className="block truncate text-[10px] text-white/90">{session.host_name||"Player"} · {session.participant_count} player{session.participant_count===1?"":"s"}</b><span className="flex items-center gap-1 text-[9px] text-white/55"><Clock3 size={10}/>{ready?"Ready to finish":"Starts in "+seconds+"s"}</span></div>{session.joined?(ready?<button disabled={groupBusy} onClick={()=>void finishGroup(session.session_id)} className="flex shrink-0 items-center gap-1 rounded-lg bg-amber-300 px-2.5 py-1.5 text-[9px] font-black text-black disabled:opacity-50"><Check size={11}/> Finish</button>:<span className="shrink-0 rounded-lg bg-emerald-400/15 px-2 py-1.5 text-[9px] font-bold text-emerald-200">Joined</span>):ready?<span className="shrink-0 rounded-lg bg-white/5 px-2 py-1.5 text-[9px] text-white/45">Closed</span>:<button disabled={groupBusy||!!mySession} onClick={()=>void joinGroup(session.session_id)} className="shrink-0 rounded-lg bg-white/10 px-2.5 py-1.5 text-[9px] font-bold text-white disabled:opacity-40"><Play size={10} className="mr-1 inline"/>Join</button>}</div>})}</div>
   {groupKind==="club"&&<button onClick={()=>window.dispatchEvent(new CustomEvent("club-open-vip"))} className="mt-2 w-full rounded-xl bg-gradient-to-r from-fuchsia-500 to-amber-400 px-3 py-2.5 text-[11px] font-black text-black">🍾 VIP · Spray money · Bottles · Drinks · Showdown</button>}
   {groupKind==="club"&&<button onClick={()=>setDancing(v=>!v)} className={"mt-2 w-full rounded-xl px-3 py-2 text-[10px] font-black "+(dancing?"bg-fuchsia-300 text-[#211327]":"bg-fuchsia-500/15 text-fuchsia-100")}>{dancing?"Stop dancing":"♪ Dance on the floor"}</button>}
  </div>}
  {banner&&<div className="pointer-events-none absolute left-1/2 top-[7.4rem] z-30 -translate-x-1/2 rounded-full border border-amber-300/60 bg-[#0b3d25]/90 px-4 py-1.5 text-xs font-black text-amber-100 shadow-xl">{banner}</div>}
  {govPanel&&<GovernmentPanel action={govPanel.action} {...(govPanel.dept?{dept:govPanel.dept}:{})} onClose={()=>setGovPanel(null)}/>}
  {auctionOpen&&<AuctionPanel office={auctionOpen} onSwitch={setAuctionOpen} onClose={()=>setAuctionOpen(null)} onChanged={()=>window.dispatchEvent(new CustomEvent("lagos-refresh-player"))}/>}
  {uniTab&&<UniversityPanel tab={uniTab} onClose={()=>setUniTab(null)} onChanged={()=>window.dispatchEvent(new CustomEvent("lagos-refresh-player"))}/>}
  {wardrobeOpen&&<div className="absolute inset-0 z-50 flex flex-col bg-[#10161a]/95 p-3"><button onClick={()=>setWardrobeOpen(false)} className="mb-2 self-end rounded-full bg-amber-300 px-3 py-1 text-xs font-bold text-[#1d2a24]">Close</button><div className="min-h-0 flex-1 overflow-y-auto"><WardrobePanel player={player} mode="wardrobe" onChanged={()=>window.dispatchEvent(new CustomEvent("lagos-refresh-player"))}/></div></div>}
  {hospAct&&<HospitalPanel action={hospAct} onClose={()=>setHospAct(null)} onChanged={()=>window.dispatchEvent(new CustomEvent("lagos-refresh-player"))}/>}
  {pollTab&&<PollingPanel tab={pollTab} onClose={()=>setPollTab(null)}/>}
  {seated&&<button onClick={standHere} className="absolute bottom-24 left-1/2 z-[80] -translate-x-1/2 rounded-full bg-black/70 px-5 py-2 text-sm font-black text-white">Stand up</button>}
  {hallTab&&<CityHallPanel tab={hallTab} onClose={()=>setHallTab(null)}/>}
  {mkTab&&<MarketPanel tab={mkTab} onClose={()=>setMkTab(null)}/>}
  {busOpen&&<BusPanel onClose={()=>setBusOpen(false)}/>}
  {airTab&&<AirportPanel tab={airTab} onClose={()=>setAirTab(null)}/>}
  {airLiftFrom!==null&&<AirportLift from={airLiftFrom} onClose={()=>setAirLiftFrom(null)} onArrive={n=>setPosition(AIRPORT_LANDING[n]!)}/>}
  {casinoGame&&<CasinoPanel game={casinoGame} vip={isVip} onClose={()=>setCasinoGame(null)}/>}
  {casinoLiftFrom!==null&&<CasinoLift from={casinoLiftFrom} vip={isVip} onClose={()=>setCasinoLiftFrom(null)} onArrive={n=>setPosition(CASINO_LANDING[n]!)}/>}
  {pdAct&&<PolicePanel action={pdAct} onClose={()=>setPdAct(null)}/>}
  {pdLiftFrom!==null&&<PoliceLift from={pdLiftFrom} onClose={()=>setPdLiftFrom(null)} onArrive={n=>setPosition(POLICE_LANDING[n]!)}/>}
  {courtTab&&<CourtPanel tab={courtTab} onClose={()=>setCourtTab(null)} onChanged={()=>window.dispatchEvent(new CustomEvent("lagos-refresh-player"))}/>}
  {nearSpot&&<button onClick={()=>handleSpotAction(nearSpot)} className="interior-interaction-button absolute bottom-3 left-1/2 z-30 -translate-x-1/2 rounded-full bg-amber-300 px-3 py-1.5 text-[10px] font-bold text-[#1d2a24] shadow-xl">{nearSpot.label}</button>}
  {!chatOpen&&<button onClick={()=>setChatOpen(true)} aria-label="Open chat" className="absolute bottom-3 left-3 z-20 grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-[#111713]/90 text-emerald-300 shadow-xl backdrop-blur-xl"><MessageCircle size={20}/></button>}
  {chatOpen&&<div className="absolute bottom-4 left-3 z-20 w-[min(300px,70vw)] rounded-2xl border border-white/10 bg-[#111713]/90 p-3 backdrop-blur-xl"><button onClick={()=>setChatOpen(false)} aria-label="Close chat" className="absolute right-2 top-2 text-xs text-white/60">✕</button><div className="mb-2 flex items-center gap-2 text-xs font-black"><MessageCircle size={14} className="text-emerald-300"/> Nearby conversation</div><div className="max-h-28 space-y-1 overflow-y-auto text-[11px]">{chat.slice(-5).map((m,i)=><p key={i}><b className="text-amber-200">{m.name}:</b> {m.text}</p>)}</div><form onSubmit={e=>{e.preventDefault();void send()}} className="mt-2 flex gap-2"><input value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Say something..." className="min-w-0 flex-1 rounded-xl bg-white/10 px-3 py-2 text-xs outline-none"/><button className="rounded-xl bg-emerald-500 px-3 text-black"><Send size={14}/></button></form>{near.length>0&&<div className="mt-2 flex flex-wrap gap-1">{near.map(g=><button key={g.key} onClick={()=>void greet(g)} className="rounded-full bg-emerald-400/15 px-2 py-1 text-[10px] text-emerald-200">Wave at {g.name}</button>)}</div>}</div>}
  <div className="absolute bottom-[calc(.65rem+env(safe-area-inset-bottom))] left-3 z-20 flex flex-col items-center gap-1"><Joystick value={stick} size={72}/><span className="rounded-full bg-black/40 px-2 py-0.5 text-[9px] text-white/70">Move · drag screen to look</span></div><div className="absolute bottom-[calc(.65rem+env(safe-area-inset-bottom))] right-3 z-20 flex gap-2"><button type="button" aria-label="Run" onPointerDown={()=>{moveInput.run=true;}} onPointerUp={()=>{moveInput.run=false;}} onPointerLeave={()=>{moveInput.run=false;}} onPointerCancel={()=>{moveInput.run=false;}} className="h-12 w-12 select-none rounded-full border border-white/25 bg-black/45 text-[10px] font-black text-white active:bg-amber-300 active:text-black">RUN</button><button type="button" aria-label="Jump" onPointerDown={()=>startJump()} className="h-12 w-12 select-none rounded-full border border-white/25 bg-black/45 text-lg font-black text-white active:bg-amber-300 active:text-black">⤒</button></div>
 </div>,document.body);
}
