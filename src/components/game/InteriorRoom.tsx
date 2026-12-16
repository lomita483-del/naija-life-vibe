import { ClubDressing } from "@/components/game/RoomDressing";
import { Suspense, useEffect, useMemo, useRef, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import { FLOOR_H, ST, LIFT, coreOrigin, coreRot, upperWalls, upperWallSegs } from "@/components/game/estateCore";
import { GlbModel } from "@/components/world/GlbModel";
import { Html } from "@react-three/drei";
import * as THREE from "three";

// One shared furnished-interior implementation used by BOTH the player's Home scene
// and the enterable public interiors on the map.
export type InteriorObjectKey="fridge"|"stove"|"bed"|"shower"|"toilet"|"tv"|"laptop";
export type InteriorObject={id:InteriorObjectKey;label:string;action:string;duration:number;position:[number,number,number];color:string;icon:string};
type RoomObject=InteriorObject&{rot:number};
export const INTERIOR_BOUNDS={x:12.5,z:9.5};
export const INTERIOR_OBJECTS:InteriorObject[]=[
 {id:"fridge",label:"Fridge · Grab a meal",action:"eat_amala",duration:8,position:[-9,0,-5],color:"#b8c8c4",icon:"🧊"},
 {id:"stove",label:"Stove · Prepare food",action:"eat_amala",duration:8,position:[-6,0,-5],color:"#555b58",icon:"🍳"},
 {id:"bed",label:"Bed · Get some sleep",action:"sleep",duration:30,position:[7,0,-5],color:"#70533f",icon:"🛏️"},
 {id:"shower",label:"Shower · Freshen up",action:"bath",duration:12,position:[5,0,5],color:"#7eb7bd",icon:"🚿"},
 {id:"toilet",label:"Toilet · Restroom",action:"restroom",duration:5,position:[9,0,5],color:"#e6e6dc",icon:"🚽"},
 {id:"tv",label:"TV · Watch something",action:"watch_tv",duration:10,position:[-9,0,5],color:"#202927",icon:"📺"},
 {id:"laptop",label:"Laptop · Work a shift",action:"tech_shift",duration:30,position:[-4,0,5],color:"#9b9c99",icon:"💻"}
];
const PUBLIC_INTERIOR_POSITIONS:Record<InteriorObjectKey,[number,number,number]>={fridge:[-5,0,2],stove:[-3,0,2],bed:[5,0,-3],shower:[5,0,3],toilet:[7,0,3],tv:[-5,0,-3],laptop:[0,0,-3]};
export type Placement={x:number;z:number;rot:number;/** estate storey (1 = ground); absent = 1 */f?:number};
export type Placements=Record<string,Placement>;
export type DecorKey="sofa"|"coffee"|"rug"|"plant"|"shelf"|"dining"|"lamp"|"wardrobe";
export const HOME_DECOR:{id:DecorKey;label:string;icon:string;position:[number,number,number]}[]=[
 {id:"sofa",label:"Sofa",icon:"🛋️",position:[-6,0,2.4]},
 {id:"coffee",label:"Coffee table",icon:"☕",position:[-6,0,.6]},
 {id:"rug",label:"Rug",icon:"🟫",position:[-6,0,1.4]},
 {id:"plant",label:"Plant",icon:"🪴",position:[11,0,-1]},
 {id:"shelf",label:"Bookshelf",icon:"📚",position:[-12,0,-1.5]},
 {id:"dining",label:"Dining table",icon:"🍽️",position:[0,0,-2.5]},
 {id:"lamp",label:"Floor lamp",icon:"💡",position:[-2,0,8]},
 {id:"wardrobe",label:"Wardrobe",icon:"🚪",position:[10,0,-8.3]}
];
/** Everything in the home the player can pick up and move. */
export const MOVABLE_LABELS:Record<string,{label:string;icon:string}>={...Object.fromEntries(INTERIOR_OBJECTS.map(o=>[o.id,{label:o.label.split(" · ")[0]!,icon:o.icon}])),...Object.fromEntries(HOME_DECOR.map(d=>[d.id,{label:d.label,icon:d.icon}]))};
export const defaultPlacement=(id:string):Placement=>{const o=INTERIOR_OBJECTS.find(x=>x.id===id)??HOME_DECOR.find(x=>x.id===id);return {x:o?.position[0]??0,z:o?.position[2]??0,rot:0};};
export type WallSeg={id:string;x:number;z:number;rot:number;len:number};
const WALL_T=.12;
const segsOf=(axis:"x"|"z",fixed:number,from:number,to:number,gaps:[number,number][],key:string,s:number):WallSeg[]=>{
 const f=fixed*s,a0=from*s-WALL_T/2,b0=to*s+WALL_T/2,out:WallSeg[]=[];let cur=a0;
 const g=gaps.map(([x,y])=>{const centre=(x+y)/2*s;return [centre-.5,centre+.5] as [number,number];}).sort((p,q)=>p[0]-q[0]);
 const seg=(u:number,v:number,i:number)=>{if(v-u<.05)return;const n=Math.max(1,Math.ceil(v-u-1e-6)),l=(v-u)/n;for(let c=0;c<n;c++){const m=u+l*(c+.5);out.push(axis==="z"?{id:key+i+"_"+c,x:f,z:m,rot:Math.PI/2,len:l}:{id:key+i+"_"+c,x:m,z:f,rot:0,len:l});}};
 g.forEach(([u,v],i)=>{seg(cur,u,i);cur=v;});seg(cur,b0,99);
 return out;
};
/** Inner (editable) walls of the player's home. The surrounding walls are not part of this list. */
export const innerWalls=(N:number):WallSeg[]=>{const s=N/14;return[
 ...segsOf("z",-2.5,-7,-1.5,[[-5,-3.8]],"a",s),...segsOf("z",2.5,-7,-1.5,[[-5,-3.8]],"b",s),
 ...segsOf("x",-1.5,-7,7,[[-5.5,-4.3],[-1,1],[4.3,5.5]],"mid",s),
 ...segsOf("z",2.5,-1.5,7,[[-.2,1],[4,5.2]],"side",s),...segsOf("x",2.5,2.5,7,[],"bk",s)];};
export const wallDefault=(id:string):Placement=>{const w=innerWalls(HOME_N).find(x=>"iw:"+x.id===id);return w?{x:w.x,z:w.z,rot:w.rot}:{x:0,z:0,rot:0};};
export const uwallDefault=(id:string):Placement=>{const n=Number(id.slice(4,5));const w=upperWallSegs(HOME_N,n).find(x=>"uw:"+x.id===id);return w?{x:w.x,z:w.z,rot:w.rot}:{x:0,z:0,rot:0};};
export const placementOf=(pl:Placements|undefined,id:string):Placement=>pl?.[id]??(id.startsWith("iw:")?wallDefault(id):id.startsWith("uw:")?uwallDefault(id):defaultPlacement(id));
export const clampItem=(x:number,z:number):[number,number]=>[THREE.MathUtils.clamp(x,-11.6,11.6),THREE.MathUtils.clamp(z,-8.6,8.6)];
export const clampInterior=(x:number,z:number,bounds:{x:number;z:number}=INTERIOR_BOUNDS):[number,number]=>[THREE.MathUtils.clamp(x,-bounds.x,bounds.x),THREE.MathUtils.clamp(z,-bounds.z,bounds.z)];
/** Walkable area on the stadium pitch: wider than the home interiors. */
export const STADIUM_BOUNDS={x:28,z:20};
/** Walkable zones of the stadium: the bowl (pitch + track), the player tunnel and the entrance hall. */
const STADIUM_ZONES:[number,number,number,number][]=[[-28,28,-20,20],[-11.6,-6.4,19,53],[-27,27,52,75.4]];
export const clampStadium=(x:number,z:number):[number,number]=>{let best:[number,number]=[x,z],bd=1e9;for(const[a,b,c,d]of STADIUM_ZONES){const px=Math.max(a,Math.min(b,x)),pz=Math.max(c,Math.min(d,z)),dd=(px-x)**2+(pz-z)**2;if(dd===0)return[x,z];if(dd<bd){bd=dd;best=[px,pz];}}return best;};

/** The stadium bowl you walk onto when entering a stadium location: pitch, goals, stands, floodlights. */
export function StadiumRoom({onFloorClick}:{onFloorClick?:(x:number,z:number)=>void}){
 const line="#f2f2ea";
 return <group>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.08,0]} receiveShadow onClick={e=>{e.stopPropagation();onFloorClick?.(e.point.x,e.point.z);}}><planeGeometry args={[30,20]}/><meshStandardMaterial color="#3f8a45"/></mesh>
  {/* pitch markings */}
  <mesh position={[0,.01,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[2.9,3.05,40]}/><meshStandardMaterial color={line}/></mesh>
  <mesh position={[0,.01,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[.14,19.6]}/><meshStandardMaterial color={line}/></mesh>
  {[-9,9].map(x=><mesh key={x} position={[x,.01,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[.14,8]}/><meshStandardMaterial color={line}/></mesh>)}
  {[-14.5,14.5].map(x=><mesh key={"side"+x} position={[x,.01,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[.14,19.6]}/><meshStandardMaterial color={line}/></mesh>)}
  {[-9.6,9.6].map(z=><mesh key={"end"+z} position={[0,.01,z]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[29,.14]}/><meshStandardMaterial color={line}/></mesh>)}
  {/* goals with nets */}
  {[-1,1].map(sx=><group key={"g"+sx} position={[sx*14.5,0,0]}>
   {[-3.4,3.4].map(z=><mesh key={z} position={[sx*.4,1.2,z]}><cylinderGeometry args={[.06,.06,2.4,8]}/><meshStandardMaterial color={line}/></mesh>)}
   <mesh position={[sx*.4,2.4,0]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.06,.06,6.8,8]}/><meshStandardMaterial color={line}/></mesh>
   <mesh position={[sx*1.1,1.1,0]}><planeGeometry args={[6.8,2.2]}/><meshStandardMaterial color="#e8e4da" transparent opacity={.35} side={THREE.DoubleSide}/></mesh>
  </group>)}
  {/* four grandstands with coloured seat tiers, roofs and a players tunnel */}
  {[0,1,2,3].map(i=><group key={"s"+i} rotation={[0,i*Math.PI/2,0]}>
   {[0,1,2].map(t=><mesh key={t} position={[0,.5+t*.95,(i%2?16.6:10.8)+t*1.6]} castShadow receiveShadow><boxGeometry args={[i%2?21:31,.95,1.6]}/><meshStandardMaterial color={["#c43b34","#2c5ea8","#e0b13d","#2f8f5b"][(i+t)%4]!}/></mesh>)}
   <mesh position={[0,5.8,(i%2?18.9:13.1)]} rotation={[-.14,0,0]}><boxGeometry args={[i%2?21.6:31.6,.18,6.4]}/><meshStandardMaterial color="#cfd6da"/></mesh>
   {i===0&&<mesh position={[0,1.3,10]}><boxGeometry args={[4,2.6,1.2]}/><meshStandardMaterial color="#23282b"/></mesh>}
  </group>)}
  {/* corner floodlights and the scoreboard */}
  {([[-17,-13],[17,-13],[-17,13],[17,13]] as const).map(([x,z],i)=><group key={"f"+i} position={[x,0,z]}>
   <mesh position={[0,5.5,0]}><cylinderGeometry args={[.16,.22,11,6]}/><meshStandardMaterial color="#8f959a"/></mesh>
   <mesh position={[0,11.2,0]} rotation={[0,Math.atan2(-x,-z),0]}><boxGeometry args={[3.4,1.6,.3]}/><meshStandardMaterial color="#fff6c9" emissive="#fff6c9" emissiveIntensity={.6}/></mesh>
  </group>)}
  <mesh position={[0,7,-12.8]}><boxGeometry args={[6,3,.4]}/><meshStandardMaterial color="#1d2124"/></mesh>
  <mesh position={[0,7,-12.55]}><planeGeometry args={[5.2,2.3]}/><meshStandardMaterial color="#39d29a" emissive="#2aa87c" emissiveIntensity={.5}/></mesh>
 </group>;
}


/** Fitness centre floor: cardio machines, free weights, benches, mirrors and lockers. */
export function GymRoom({onFloorClick}:{onFloorClick?:(x:number,z:number)=>void}){
 return <group>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.08,0]} receiveShadow onClick={e=>{e.stopPropagation();onFloorClick?.(e.point.x,e.point.z);}}><planeGeometry args={[19,15]}/><meshStandardMaterial color="#343b3a"/></mesh>
  {[-5,-2.5,0,2.5,5].map(x=><mesh key={x} position={[x,.005,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[.06,14]}/><meshStandardMaterial color="#59615d"/></mesh>)}
  {/* wall mirrors */}
  {[-5,0,5].map(x=><group key={"mirror"+x} position={[x,2.3,-7.15]}><mesh><boxGeometry args={[3.8,3.5,.12]}/><meshStandardMaterial color="#111b1c"/></mesh><mesh position={[0,0,.075]}><planeGeometry args={[3.55,3.25]}/><meshStandardMaterial color="#8ab9bd" metalness={.75} roughness={.18}/></mesh></group>)}
  {/* treadmills */}
  {[-5.6,-2.8,0].map((x,i)=><group key={"tread"+i} position={[x,0,-3.8]}>
   <mesh position={[0,.25,0]} rotation={[-.18,0,0]}><boxGeometry args={[1.35,.16,2.6]}/><meshStandardMaterial color="#151a1a" metalness={.45}/></mesh>
   {[-.55,.55].map(dx=><mesh key={dx} position={[dx,.9,-.9]}><cylinderGeometry args={[.055,.055,1.55,8]}/><meshStandardMaterial color="#aeb6b3" metalness={.7}/></mesh>)}
   <mesh position={[0,1.55,-1.5]}><boxGeometry args={[.75,.45,.18]}/><meshStandardMaterial color="#202a2a"/></mesh>
   <mesh position={[0,1.56,-1.39]}><planeGeometry args={[.48,.23]}/><meshStandardMaterial color="#40d5a0" emissive="#1c8c68" emissiveIntensity={.5}/></mesh>
  </group>)}
  {/* weight benches and barbell rack */}
  {[-4,0,4].map(x=><group key={"bench"+x} position={[x,0,3.1]}>
   <mesh position={[0,.55,0]}><boxGeometry args={[2.1,.22,.8]}/><meshStandardMaterial color="#b5b9b4"/></mesh>
   <mesh position={[-.7,.28,0]}><boxGeometry args={[.12,.55,.55]}/><meshStandardMaterial color="#202627"/></mesh>
   <mesh position={[.7,.28,0]}><boxGeometry args={[.12,.55,.55]}/><meshStandardMaterial color="#202627"/></mesh>
   <mesh position={[0,1.35,-.65]}><cylinderGeometry args={[.06,.06,2.9,10]}/><meshStandardMaterial color="#c4c9c6" metalness={.8}/></mesh>
   {[-1.15,1.15].map(dx=><mesh key={dx} position={[dx,1.35,-.65]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.3,.3,.2,12]}/><meshStandardMaterial color="#252b2c"/></mesh>)}
  </group>)}
  {/* lockers and water station */}
  <group position={[7.5,0,-3]}>{[0,1,2,3].map(i=><group key={i} position={[0,1.1,i*1.05]}><mesh><boxGeometry args={[1.1,2.1,.85]}/><meshStandardMaterial color="#58716a" metalness={.25}/></mesh><mesh position={[.35,0,.44]}><boxGeometry args={[.06,.1,.04]}/><meshStandardMaterial color="#e2c36b" metalness={.6}/></mesh></group>)}</group>
  <group position={[7,0,4]}><mesh position={[0,.7,0]}><boxGeometry args={[.8,1.4,.8]}/><meshStandardMaterial color="#9cc4c8"/></mesh><mesh position={[0,1.48,0]}><boxGeometry args={[.9,.16,.9]}/><meshStandardMaterial color="#dce7e3"/></mesh></group>
  <mesh position={[0,.02,6.9]}><boxGeometry args={[18,.05,.08]}/><meshStandardMaterial color="#d8bd73"/></mesh>
 </group>;
}

/** Nightclub floor with a lit dance floor, DJ booth, speakers, lounge seating and soft-drink bar. */
export function ClubRoom({onFloorClick,overview=false}:{onFloorClick?:(x:number,z:number)=>void;overview?:boolean}){
 const tiles=Array.from({length:16},(_,i)=>i);
 return <group>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.08,0]} receiveShadow onClick={e=>{e.stopPropagation();onFloorClick?.(e.point.x,e.point.z);}}><planeGeometry args={[19,15]}/><meshStandardMaterial color="#171b24"/></mesh>
  {tiles.map(i=><mesh key={i} position={[-3.75+(i%4)*2.5,.015,-2.1+Math.floor(i/4)*1.4]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[2.35,1.3]}/><meshStandardMaterial color={["#213c43","#3a2850","#23483d","#44304a"][i%4]!} emissive={["#173b44","#2d1640","#16432d","#32193d"][i%4]!} emissiveIntensity={.8}/></mesh>)}
  {/* raised DJ stage and decks */}
  <mesh position={[0,.28,-6]}><boxGeometry args={[7, .55, 1.8]}/><meshStandardMaterial color="#272d35"/></mesh>
  <mesh position={[0,.78,-6]}><boxGeometry args={[4.2,.45,1.1]}/><meshStandardMaterial color="#0b1014" metalness={.5}/></mesh>
  {[-1.2,1.2].map(x=><mesh key={x} position={[x,1.05,-6]}><cylinderGeometry args={[.32,.32,.12,20]}/><meshStandardMaterial color="#3ee0b2" emissive="#20a77e" emissiveIntensity={1.3}/></mesh>)}
  {/* speakers and coloured light columns */}
  {[-7.8,7.8].map(x=><group key={x} position={[x,0,-5.4]}><mesh position={[0,1.5,0]}><boxGeometry args={[1.1,3,.8]}/><meshStandardMaterial color="#090d11"/></mesh>{[.8,2].map(y=><mesh key={y} position={[0,y,.43]}><circleGeometry args={[.28,18]}/><meshStandardMaterial color="#3fd7b0" emissive="#1ca57d" emissiveIntensity={1}/></mesh>)}</group>)}
  {!overview&&[-5,0,5].map(x=><mesh key={x} position={[x,3.2,-6]}><cylinderGeometry args={[.08,.08,5.8,8]}/><meshStandardMaterial color={x===0?"#b78aff":"#54d9c0"} emissive={x===0?"#9a62f0":"#32a995"} emissiveIntensity={.75} transparent opacity={.65}/></mesh>)}
  {/* lounge sofas */}
  {[-5.8,5.8].map(x=><group key={"sofa"+x} position={[x,0,3.8]}><mesh position={[0,.45,0]}><boxGeometry args={[3,.8,1.4]}/><meshStandardMaterial color="#55405d"/></mesh><mesh position={[0,1,.48]}><boxGeometry args={[3,.9,.35]}/><meshStandardMaterial color="#72517a"/></mesh><mesh position={[-1.15,.85,0]}><boxGeometry args={[.35,1.1,1.4]}/><meshStandardMaterial color="#72517a"/></mesh><mesh position={[1.15,.85,0]}><boxGeometry args={[.35,1.1,1.4]}/><meshStandardMaterial color="#72517a"/></mesh></group>)}
  {/* refreshments counter */}
  <mesh position={[0,.62,6.5]}><boxGeometry args={[7,1.2,1.1]}/><meshStandardMaterial color="#7b5b42"/></mesh>
  <mesh position={[0,1.26,6.5]}><boxGeometry args={[7.2,.12,1.2]}/><meshStandardMaterial color="#d7bd78" metalness={.4}/></mesh>
  {[-2.2,-.8,.8,2.2].map(x=><mesh key={x} position={[x,1.65,6.45]}><cylinderGeometry args={[.12,.12,.55,10]}/><meshStandardMaterial color="#a7d9d0" transparent opacity={.75}/></mesh>)}
  <ClubDressing overview={overview}/>
  <mesh position={[0,.02,-.1]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[4.6,4.75,48]}/><meshBasicMaterial color="#d6b56d"/></mesh>
 </group>;
}

/** A completely bare home: floor, four walls with a front door and ceiling lights. Players furnish it themselves. */
let HOME_N=14;
export const setHomeSize=(n:number)=>{HOME_N=n;};
export const getHomeSize=()=>HOME_N;
export const clampHome=(x:number,z:number):[number,number]=>{const h=HOME_N/2-.8;return [THREE.MathUtils.clamp(x,-h,h),THREE.MathUtils.clamp(z,-h,h)];};
export const clampHomeItem=(x:number,z:number):[number,number]=>{const h=HOME_N/2-.5;return [THREE.MathUtils.clamp(x,-h,h),THREE.MathUtils.clamp(z,-h,h)];};
let tileTex:THREE.CanvasTexture|null=null;
function tileTexture(){
 if(tileTex)return tileTex;
 const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d")!;
 g.fillStyle="#cfcfcf";g.fillRect(0,0,128,128);g.fillStyle="#fafafa";g.fillRect(3,3,122,122);
 g.fillStyle="rgba(0,0,0,.05)";g.fillRect(3,64,122,61);
 tileTex=new THREE.CanvasTexture(c);tileTex.wrapS=tileTex.wrapT=THREE.RepeatWrapping;tileTex.colorSpace=THREE.SRGBColorSpace;tileTex.anisotropy=4;
 return tileTex;
}

/** Compound around the home (seen from Above / Inside): paved path, lawn, hedges, fence, trees, flower beds, lamps, benches. */
function HomeSurround({N}:{N:number}){
 const R=N/2+9,rc=()=>null;
 const trees=useMemo(()=>{const o:[number,number,number][]=[];const n=Math.round(N*.9);for(let i=0;i<n;i++){const a=i/n*Math.PI*2,r=R+3+((i*37)%5)*.5;o.push([Math.cos(a)*r,Math.sin(a)*r,1.2+((i*13)%7)*.12]);}return o;},[N,R]);
 const posts=useMemo(()=>{const o:[number,number][]=[];for(let t=-R;t<=R+.01;t+=3){o.push([t,-R],[t,R],[-R,t],[R,t]);}return o;},[R]);
 const flowers=["#e7487a","#f2c230","#f08a2a","#b765e0"];
 return <group>
  {/* paved yard + path to the front door (west side) */}
  <mesh rotation={[-Math.PI/2,0,0]} position={[-N/2-4.5,-.02,5.7]} raycast={rc}><planeGeometry args={[9,2.4]}/><meshStandardMaterial color="#b9b2a2" roughness={1}/></mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[-R-1.5,-.02,5.7]} raycast={rc}><planeGeometry args={[6,4]}/><meshStandardMaterial color="#8c8a84" roughness={1}/></mesh>
  {Array.from({length:7},(_,i)=><mesh key={"st"+i} rotation={[-Math.PI/2,0,0]} position={[-N/2-1-i*1.2,-.015,5.7]} raycast={rc}><planeGeometry args={[.9,1.6]}/><meshStandardMaterial color={i%2?"#d5cbb7":"#a8a69b"} roughness={1}/></mesh>)}
  {/* fence */}
  {[[0,-R,2*R,.12],[0,R,2*R,.12],[R,0,.12,2*R]].map(([x,z,w,d],i)=><mesh key={"fn"+i} position={[x!,.55,z!]} raycast={rc}><boxGeometry args={[w!,.9,d!]}/><meshStandardMaterial color="#d7cbb5" roughness={.9}/></mesh>)}
  {[[-R,-R-0,.12,R-2.2],[-R,R,.12,R-2.2]].map(([x,z,w,d],i)=><mesh key={"fw"+i} position={[x!,.55,(i?1:-1)*(R+2.2)/2]} raycast={rc}><boxGeometry args={[w!,.9,d!]}/><meshStandardMaterial color="#d7cbb5" roughness={.9}/></mesh>)}
  {posts.map(([x,z],i)=>(x===-R&&Math.abs(z-5.7)<2.5)?null:<mesh key={"po"+i} position={[x,.75,z]} raycast={rc}><boxGeometry args={[.28,1.5,.28]}/><meshStandardMaterial color="#c2b59c"/></mesh>)}
  <mesh position={[-R,1.1,3.2]} raycast={rc}><boxGeometry args={[.4,2.2,.4]}/><meshStandardMaterial color="#c2b59c"/></mesh><mesh position={[-R,1.1,8.2]} raycast={rc}><boxGeometry args={[.4,2.2,.4]}/><meshStandardMaterial color="#c2b59c"/></mesh>
  {/* hedges hugging the house */}
  {[[0,-N/2-1.6,N+2,.9],[0,N/2+1.6,N+2,.9],[N/2+1.6,0,.9,N+2]].map(([x,z,w,d],i)=><mesh key={"hg"+i} position={[x!,.5,z!]} raycast={rc}><boxGeometry args={[w!,1,d!]}/><meshStandardMaterial color="#2b6a38" roughness={1}/></mesh>)}
  {[[-N/2-1.6,-N/2-.5,.9,Math.max(2,5.7-N/2+N/2-3.6)]].map(([x,z,w,d],i)=><mesh key={"hgw"+i} position={[x!,.5,-N/4-2.3]} raycast={rc}><boxGeometry args={[w!,1,N/2-1]}/><meshStandardMaterial color="#2b6a38" roughness={1}/></mesh>)}
  {/* flower beds */}
  {([[-N/2-2.5,-N/2-2.5],[N/2+2.5,-N/2-2.5],[N/2+2.5,N/2+2.5],[-N/2-2.5,N/2+2.5]] as const).map(([x,z],i)=><group key={"fb"+i} position={[x,0,z]}><mesh position={[0,.14,0]} raycast={rc}><boxGeometry args={[3.4,.28,1.6]}/><meshStandardMaterial color="#6b4b34"/></mesh>{Array.from({length:7},(_,k)=><mesh key={k} position={[-1.4+k*.47,.4,k%2?.3:-.3]} raycast={rc}><sphereGeometry args={[.18,8,6]}/><meshStandardMaterial color={flowers[(k+i)%4] ?? "#e7487a"}/></mesh>)}</group>)}
  {/* lamp posts along the path */}
  {[-N/2-3,-N/2-7].flatMap(x=>[4.2,7.2].map(z=>({x,z}))).map((l,i)=><group key={"lp"+i} position={[l.x,0,l.z]}><mesh position={[0,1.4,0]} raycast={rc}><cylinderGeometry args={[.06,.09,2.8,8]}/><meshStandardMaterial color="#25292b" metalness={.6}/></mesh><mesh position={[0,2.9,0]} raycast={rc}><sphereGeometry args={[.22,10,8]}/><meshStandardMaterial color="#ffe9a8" emissive="#ffd36b" emissiveIntensity={.9}/></mesh></group>)}
  {/* benches + fountain */}
  {([[N/2+4,-4,-Math.PI/2],[N/2+4,4,-Math.PI/2],[-3,N/2+4,Math.PI]] as const).map(([x,z,r],i)=><group key={"bn"+i} position={[x,0,z]} rotation={[0,r,0]}><mesh position={[0,.45,0]} raycast={rc}><boxGeometry args={[2.2,.12,.6]}/><meshStandardMaterial color="#79563b"/></mesh><mesh position={[0,.85,-.27]} raycast={rc}><boxGeometry args={[2.2,.5,.08]}/><meshStandardMaterial color="#79563b"/></mesh></group>)}
  <group position={[N/2+6,0,0]}><mesh position={[0,.22,0]} raycast={rc}><cylinderGeometry args={[1.7,1.9,.44,22]}/><meshStandardMaterial color="#b9b2a2"/></mesh><mesh position={[0,.45,0]} raycast={rc}><cylinderGeometry args={[1.45,1.45,.05,22]}/><meshStandardMaterial color="#4aa3c9" roughness={.2}/></mesh><mesh position={[0,.95,0]} raycast={rc}><cylinderGeometry args={[.16,.25,.9,10]}/><meshStandardMaterial color="#b9b2a2"/></mesh><mesh position={[0,1.5,0]} raycast={rc}><sphereGeometry args={[.28,10,8]}/><meshStandardMaterial color="#8fd3ee" transparent opacity={.8}/></mesh></group>
  {/* trees */}
  {trees.map(([x,z,k],i)=><group key={"t"+i} position={[x,0,z]} scale={k}><mesh position={[0,1.1,0]} raycast={rc}><cylinderGeometry args={[.18,.28,2.2,7]}/><meshStandardMaterial color="#6b4a30"/></mesh><mesh position={[0,2.9,0]} raycast={rc}><sphereGeometry args={[1.5,10,8]}/><meshStandardMaterial color={i%3?"#2f7d3f":"#3a8d49"}/></mesh></group>)}
 </group>;
}
function EmptyHomeShell({size=14,placements,rearrange,gone,wallColor,tileColor,ceiling=false}:{ceiling?:boolean;size?:number;placements?:Placements;rearrange?:Rearrange;gone?:string[];wallColor?:string|null;tileColor?:string|null}){
 const N=size,s=N/14,navy=wallColor||"#d9d8d1",H=FLOOR_H,T=.12;
 const mk=(x:number,y:number,z:number,w:number,h:number,d:number,key:string,color=navy)=><mesh key={key} position={[x,y,z]} receiveShadow castShadow><boxGeometry args={[w,h,d]}/><meshStandardMaterial color={color} roughness={.9}/></mesh>;
 // wall run along z (fixed x) or along x (fixed z); `gaps` are door openings. Run ends overlap the walls they meet so corners are closed.
 const run=(axis:"x"|"z",fixed:number,from:number,to:number,gaps:[number,number][],k:string)=>{
  const f=fixed,a0=from-T/2,b0=to+T/2,out:ReactElement[]=[];let cur=a0;
  const g=[...gaps].map(([x,y])=>{const centre=(x+y)/2;return [centre-.5,centre+.5] as [number,number];}).sort((p,q)=>p[0]-q[0]);
  const seg=(u:number,v:number,i:number)=>{if(v-u<.05)return;const n=Math.max(1,Math.ceil(v-u-1e-6)),l=(v-u)/n;for(let j=0;j<n;j++){const m=u+l*(j+.5);out.push(axis==="z"?mk(f,H/2,m,T,H,l,k+i+"_"+j):mk(m,H/2,f,l,H,T,k+i+"_"+j));}};
  g.forEach(([u,v],i)=>{seg(cur,u,i);cur=v;});seg(cur,b0,99);
  return out;
 };
 const floor=(x1:number,x2:number,z1:number,z2:number,color:string,k:string)=>{
  const w=(x2-x1)*s,d=(z2-z1)*s,tex=tileTexture().clone();tex.needsUpdate=true;tex.repeat.set(w,d);
  return <mesh key={k} rotation={[-Math.PI/2,0,0]} position={[(x1+x2)/2*s,.03,(z1+z2)/2*s]} raycast={()=>null}><planeGeometry args={[w,d]}/><meshStandardMaterial map={tex} color={color} roughness={.45} polygonOffset polygonOffsetFactor={-2}/></mesh>;
 };
 const beige=tileColor||"#e6d6b8",grey=tileColor||"#d3d6db",blue=tileColor||"#9cc7e6";
 return <group>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.06,0]} raycast={()=>null}><circleGeometry args={[N*1.7,48]}/><meshStandardMaterial color="#5f8f45" roughness={1}/></mesh>
  <HomeSurround N={N}/>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.03,0]} raycast={()=>null}><planeGeometry args={[N+3,N+3]}/><meshStandardMaterial color="#8c8a84" roughness={1}/></mesh>
  {(()=>{const tex=tileTexture().clone();tex.needsUpdate=true;tex.repeat.set(N,N);return <mesh rotation={[-Math.PI/2,0,0]} position={[0,.025,0]} raycast={()=>null}><planeGeometry args={[N,N]}/><meshStandardMaterial map={tex} color={grey} roughness={.48} polygonOffset polygonOffsetFactor={-2}/></mesh>;})()}
  {floor(-7,7,-7,7,grey,"fBase")}{floor(-7,-2.5,-7,-1.5,beige,"fA")}{floor(2.5,7,-7,-1.5,beige,"fB")}{floor(-2.5,2.5,-7,-1.5,grey,"fHall")}
  {floor(-7,2.5,-1.5,7,grey,"fLiving")}{floor(2.5,7,-1.5,2.5,blue,"fBath")}{floor(2.5,7,2.5,7,beige,"fKit")}
  {run("x",-N/2,-N/2,N/2,[],"back")}{run("z",-N/2,-N/2,N/2,[[5.2,6.2]],"left")}{run("z",N/2,-N/2,N/2,[],"right")}
  {run("x",N/2,-N/2,N/2,[],"front")}{mk(-N/2,1.1,5.7,.06,2.2,1,"entry-door","#70472f")}{mk(-N/2,(2.4+H)/2,5.7,.12,H-2.4,1,"entry-lintel")}
  {innerWalls(N).filter(w=>!gone?.includes(w.id)).map(w=>{const id="iw:"+w.id,pl=placements?.[id]??{x:w.x,z:w.z,rot:w.rot},on=rearrange?.picked===id;
   return <mesh key={id} position={[pl.x,H/2,pl.z]} rotation={[0,pl.rot,0]} castShadow receiveShadow {...(rearrange?{onClick:(e:any)=>{e.stopPropagation();rearrange.onPick(id);}}:{})}><boxGeometry args={[w.len,H,T]}/><meshStandardMaterial color={on?"#f5b041":navy} emissive={on?"#7a4a00":"#000000"} roughness={.9}/></mesh>;})}
  {([[-2.5*s,-4.4*s,Math.PI/2],[2.5*s,-4.4*s,Math.PI/2],[-4.9*s,-1.5*s,0],[0,-1.5*s,0],[4.9*s,-1.5*s,0],[2.5*s,.4*s,Math.PI/2],[2.5*s,4.6*s,Math.PI/2]] as const).map(([x,z,rot],i)=><mesh key={"door-head-"+i} position={[x,(2.2+H)/2,z]} rotation={[0,rot,0]} castShadow><boxGeometry args={[1,H-2.2,T]}/><meshStandardMaterial color={navy} roughness={.9}/></mesh>)}
  {/* Every internal doorway uses a one-metre leaf in a one-metre wall opening. */}
  {([
   [-2.5*s,1.1,-4.4*s,Math.PI/2], [2.5*s,1.1,-4.4*s,Math.PI/2],
   [-4.9*s,1.1,-1.5*s,0], [0,1.1,-1.5*s,0], [4.9*s,1.1,-1.5*s,0],
   [2.5*s,1.1,.4*s,Math.PI/2], [2.5*s,1.1,4.6*s,Math.PI/2]
  ] as const).map(([x,y,z,rot],i)=><mesh key={"inner-door-"+i} position={[x,y,z]} rotation={[0,rot,0]}><boxGeometry args={[1,2.2,.055]}/><meshStandardMaterial color="#70472f" roughness={.8}/></mesh>)}
  {ceiling&&<mesh position={[0,H,0]} rotation={[Math.PI/2,0,0]} raycast={()=>null}><planeGeometry args={[N+.5,N+.5]}/><meshStandardMaterial color="#f2eee4" roughness={.9}/></mesh>}
 {[-.5,.5].flatMap(fx=>[-.5,.5].map(fz=><pointLight key={fx+":"+fz} position={[fx*N*.6,H-.5,fz*N*.6]} intensity={.45} distance={N*.8} color="#ffe9c4"/>))}
 </group>;
}
function BungalowShell({tier,onFloorClick}:{tier:number;onFloorClick?:(x:number,z:number)=>void}){
 const wall=tier>=3?"#d8d0c0":"#c9b99f";
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,key:string,color=wall)=><mesh key={key} position={[x,y,z]} castShadow receiveShadow><boxGeometry args={[w,h,d]}/><meshStandardMaterial color={color} roughness={.86}/></mesh>;
 return <group>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.08,0]} receiveShadow onClick={e=>{e.stopPropagation();onFloorClick?.(e.point.x,e.point.z);}}><planeGeometry args={[26,20]}/><meshStandardMaterial color="#e8e1d4"/></mesh>
  {box(0,1.55,-10,26,.22,.25,"back")}{box(-13,1.55,0,.25,3.1,20,"left")}{box(13,1.55,0,.25,3.1,20,"right")}
  {box(-9,1.55,10,8,.22,.25,"frontL")}{box(9,1.55,10,8,.22,.25,"frontR")}
  {box(-6.5,1.45,0,13,.2,.18,"dividerL")}{box(6.5,1.45,0,13,.2,.18,"dividerR")}
  {box(0,1.45,-6,.18,2.9,8,"dividerBack")}{box(0,1.45,6,.18,2.9,8,"dividerFront")}{box(7.2,1.25,6.2,.16,2.5,6.8,"wcDivider")}
  {box(0,1.1,9.86,2.2,2.2,.12,"frontDoor","#74472d")}
  {box(-7,.55,-8.7,10,.95,1.2,"kitchenCounter","#7a5237")}{box(-7,1.05,-8.7,10,.12,1.3,"kitchenTop","#ded6c6")}
  {[-10,-7,-4].map(x=>box(x,2.15,-9.72,2.4,1.25,.35,"cab"+x,"#18594e"))}
  {box(7,.02,6,11,.08,7,"bathTile","#a9c5c2")}{box(11,.7,8.7,1.3,1.4,.8,"vanity","#e8ece8")}{box(11,1.9,8.25,1.4,1,.1,"mirror","#7fa9aa")}
  {box(-11,.55,6.5,2.4,1.1,.35,"tvConsole","#79543a")}{box(-11,1.65,6.42,2.1,1.25,.12,"tv","#111b20")}
  {[-8,0,8].flatMap(x=>[-7,2,8].map(z=><group key={x+":"+z} position={[x,2.92,z]}><mesh><cylinderGeometry args={[.32,.32,.08,16]}/><meshStandardMaterial color="#f4d99d" emissive="#f4d99d" emissiveIntensity={.8}/></mesh><pointLight position={[0,-.15,0]} intensity={.35} distance={6} color="#ffe4b5"/></group>))}
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.1,16]} receiveShadow><planeGeometry args={[36,12]}/><meshStandardMaterial color="#66864d" roughness={1}/></mesh>
  {/* Front compound: tiled veranda, stepping-stone path, private parking bay and gated fence. */}
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.075,13]}><planeGeometry args={[5,6]}/><meshStandardMaterial color="#b7a991"/></mesh>
  {[-2,-.7,.7,2].map((x,i)=><mesh key={"step"+i} rotation={[-Math.PI/2,0,0]} position={[x,-.035,15.4+i*.8]}><boxGeometry args={[.72,.72,.08]}/><meshStandardMaterial color="#d5c8ad"/></mesh>)}
  <mesh rotation={[-Math.PI/2,0,0]} position={[9,-.045,16]}><planeGeometry args={[8,11]}/><meshStandardMaterial color="#6f716b"/></mesh>
  {[12,15,18].map(z=><mesh key={"parkline"+z} position={[9,.012,z]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[7,.06]}/><meshStandardMaterial color="#e8dfc7"/></mesh>)}
  {[-17,17].map(x=>box(x,1,16,.18,2,12,"fence"+x,"#5b5144"))}
  {box(-11.5,1,22,11,.18,.18,"frontFenceL","#5b5144")}{box(11.5,1,22,11,.18,.18,"frontFenceR","#5b5144")}
  {[-5.5,5.5].map(x=><group key={"gatepost"+x} position={[x,0,22]}><mesh position={[0,1.1,0]} castShadow><boxGeometry args={[.35,2.2,.35]}/><meshStandardMaterial color="#8a704e"/></mesh><mesh position={[0,2.25,0]}><boxGeometry args={[.55,.16,.55]}/><meshStandardMaterial color="#d8bd73" metalness={.4}/></mesh></group>)}
  <group position={[0,1.05,22]}><mesh position={[-2.3,0,0]} rotation={[0,0,.05]}><boxGeometry args={[4.6,.12,.12]}/><meshStandardMaterial color="#333a36" metalness={.5}/></mesh><mesh position={[2.3,0,0]} rotation={[0,0,-.05]}><boxGeometry args={[4.6,.12,.12]}/><meshStandardMaterial color="#333a36" metalness={.5}/></mesh>{Array.from({length:12},(_,i)=><mesh key={i} position={[-4.35+i*.79,0,.02]}><boxGeometry args={[.07,1.7,.08]}/><meshStandardMaterial color="#333a36" metalness={.5}/></mesh>)}</group>
  {/* Compound landscaping: trimmed hedges, flower beds, palms and warm garden lights. */}
  {[-14,-10,0,4,14].map((x,i)=><group key={"garden"+i} position={[x,0,19.5]}><mesh position={[0,.35,0]}><boxGeometry args={[2.5,.7,1.1]}/><meshStandardMaterial color="#315d38"/></mesh>{[-.7,0,.7].map((dx,j)=><mesh key={j} position={[dx,.78,0]}><sphereGeometry args={[.24,8,6]}/><meshStandardMaterial color={["#d76b78","#f1cf70","#e6e0d2"][(i+j)%3]!}/></mesh>)}</group>)}
  {[-14,-7,7,14].map(x=><group key={"tree"+x} position={[x,0,17]}><mesh position={[0,.8,0]}><cylinderGeometry args={[.35,.5,1.6,8]}/><meshStandardMaterial color="#8b6545"/></mesh><mesh position={[0,2.15,0]}><sphereGeometry args={[1.45,10,8]}/><meshStandardMaterial color="#397347"/></mesh><mesh position={[0,3.1,0]}><sphereGeometry args={[.85,9,7]}/><meshStandardMaterial color="#4b8b4c"/></mesh></group>)}
  {[-16,16].map(x=><group key={"yardlight"+x} position={[x,0,14]}><mesh position={[0,1.3,0]}><cylinderGeometry args={[.06,.09,2.6,8]}/><meshStandardMaterial color="#333a36"/></mesh><mesh position={[0,2.65,0]}><sphereGeometry args={[.18,10,8]}/><meshStandardMaterial color="#ffe1a1" emissive="#ffe1a1" emissiveIntensity={1.1}/></mesh><pointLight position={[0,2.5,0]} intensity={.55} distance={7} color="#ffdca0"/></group>)}
  <mesh position={[0,.18,11.5]}><boxGeometry args={[3,.36,1.1]}/><meshStandardMaterial color="#d7c8aa"/></mesh>
  {[[-7,4,"LIVING ROOM"],[-7,-5,"KITCHEN"],[7,-5,"BEDROOM"],[4,4,"BATHROOM"],[10,4,"TOILET"]].map(([x,z,label])=><Html key={String(label)} position={[Number(x),2.8,Number(z)]} center distanceFactor={18} pointerEvents="none"><span style={{padding:"4px 9px",borderRadius:8,background:"#143e36",border:"1px solid #d5b66b",color:"#fff7e8",fontSize:10,fontWeight:900,letterSpacing:1,whiteSpace:"nowrap"}}>{String(label)}</span></Html>)}
 </group>;
}
function Shell({tier,onFloorClick,layout}:{tier:number;onFloorClick?:(x:number,z:number)=>void;layout?:"home"|"public"}){
 if(layout==="home")return <BungalowShell tier={tier} {...(onFloorClick?{onFloorClick}:{})}/>;
 const palette=tier>=3?["#d7d1c5","#76523a","#e9e2d5"]:tier===2?["#c8b99f","#795b40","#ded1bd"]:["#b9a78d","#66452f","#c9b99f"];
 return <group>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.08,0]} receiveShadow onClick={e=>{e.stopPropagation();onFloorClick?.(e.point.x,e.point.z);}}><planeGeometry args={[19,15]}/><meshStandardMaterial color={palette[0]!}/></mesh>
  {([[0,7.4,19,.18],[0,-7.4,19,.18],[-9.4,0,.18,15],[9.4,0,.18,15]] as const).map(([x,z,w,d],i)=><mesh key={i} position={[x,1.6,z]}><boxGeometry args={[w,3.2,d]}/><meshStandardMaterial color={palette[1]!}/></mesh>)}
  <mesh position={[0,3.15,0]}><boxGeometry args={[18.8,.12,14.8]}/><meshStandardMaterial color={palette[2]!} transparent opacity={.35} side={THREE.BackSide}/></mesh>
  {/* rug, sofa and coffee table so the room reads as a lived-in home */}
  <mesh position={[0,.0,.8]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[5,3.2]}/><meshStandardMaterial color={tier>=3?"#8a5a44":"#6b4a3a"}/></mesh>
  <mesh position={[0,.45,2.2]}><boxGeometry args={[3.4,.9,1.1]}/><meshStandardMaterial color="#526c58"/></mesh>
  <mesh position={[0,1.0,2.55]}><boxGeometry args={[3.4,.5,.3]}/><meshStandardMaterial color="#3c5243"/></mesh>
  <mesh position={[0,.3,.6]}><boxGeometry args={[1.6,.45,.9]}/><meshStandardMaterial color="#79533b"/></mesh>
  {[-4,4].map(x=><mesh key={x} position={[x,1.9,-7.28]}><boxGeometry args={[2.2,1.1,.05]}/><meshStandardMaterial color="#8ab9c4" emissive="#315a64" emissiveIntensity={.2} roughness={.3}/></mesh>)}
  <mesh position={[0,3.02,0]}><boxGeometry args={[.9,.06,.9]}/><meshStandardMaterial color="#f1d99b" emissive="#f1d99b" emissiveIntensity={.5}/></mesh>
  {tier>=3&&<><mesh position={[0,.04,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[3.2,32]}/><meshStandardMaterial color="#bca078"/></mesh><mesh position={[-7,2.2,-7.2]}><boxGeometry args={[2,.15,2]}/><meshStandardMaterial color="#f0d79b" emissive="#f0d79b" emissiveIntensity={.25}/></mesh></>}
  {tier>=4&&<mesh position={[7.5,1.2,-6]}><boxGeometry args={[1.6,2.4,1.2]}/><meshStandardMaterial color="#2d2a28" metalness={.4} roughness={.4}/></mesh>}
 </group>;
}

function Furniture({item,onSelect,active,interactive}:{item:InteriorObject;onSelect?:(id:InteriorObjectKey)=>void;active:boolean;interactive:boolean}){
 return <group position={item.position} onClick={e=>{if(!interactive)return;e.stopPropagation();onSelect?.(item.id);}}>
  {item.id==="bed"&&<group><mesh position={[0,.28,0]} castShadow><boxGeometry args={[3.2,.5,4]}/><meshStandardMaterial color="#704b31"/></mesh><mesh position={[0,.62,.12]}><boxGeometry args={[3.05,.22,3.8]}/><meshStandardMaterial color="#eee9df"/></mesh><mesh position={[-.85,.79,-1.25]}><boxGeometry args={[1.05,.2,.8]}/><meshStandardMaterial color="#fffaf0"/></mesh><mesh position={[.85,.79,-1.25]}><boxGeometry args={[1.05,.2,.8]}/><meshStandardMaterial color="#fffaf0"/></mesh><mesh position={[0,.8,-1.85]}><boxGeometry args={[3.2,1.2,.2]}/><meshStandardMaterial color="#573c2b"/></mesh></group>}
  {item.id==="fridge"&&<group><mesh position={[0,1,0]} castShadow><boxGeometry args={[1.15,2,.9]}/><meshStandardMaterial color="#dfe7e5" metalness={.25} roughness={.35}/></mesh><mesh position={[.42,1,.47]}><boxGeometry args={[.045,.55,.04]}/><meshStandardMaterial color="#78817d" metalness={.7}/></mesh><mesh position={[0,1.8,.47]}><boxGeometry args={[1.08,.035,.025]}/><meshStandardMaterial color="#8b9692"/></mesh></group>}
  {item.id==="stove"&&<group><mesh position={[0,.58,0]}><boxGeometry args={[1.5,1.05,1.1]}/><meshStandardMaterial color="#5b625f" metalness={.4}/></mesh><mesh position={[0,1.13,0]}><boxGeometry args={[1.52,.08,1.12]}/><meshStandardMaterial color="#d5d9d6" metalness={.5}/></mesh>{[-.42,.42].flatMap(x=>[-.28,.28].map(z=><mesh key={x+":"+z} position={[x,1.19,z]}><cylinderGeometry args={[.18,.18,.035,16]}/><meshStandardMaterial color="#171b1b"/></mesh>))}</group>}
  {item.id==="shower"&&<group><mesh position={[0,.08,0]}><boxGeometry args={[1.8,.16,1.8]}/><meshStandardMaterial color="#d7e4e1"/></mesh><mesh position={[-.82,1.25,0]}><boxGeometry args={[.06,2.4,1.8]}/><meshStandardMaterial color="#9bc7ca" transparent opacity={.35}/></mesh><mesh position={[0,2.25,-.72]}><cylinderGeometry args={[.055,.055,.9,8]}/><meshStandardMaterial color="#aab6b5" metalness={.65}/></mesh><mesh position={[0,1.85,-.72]}><sphereGeometry args={[.16,10,8]}/><meshStandardMaterial color="#aab6b5" metalness={.65}/></mesh></group>}
  {item.id==="tv"&&<group><mesh position={[0,.4,0]}><boxGeometry args={[2.1,.8,.65]}/><meshStandardMaterial color="#79543a"/></mesh><mesh position={[0,1.45,-.1]}><boxGeometry args={[2.2,1.45,.12]}/><meshStandardMaterial color="#11191d" metalness={.35}/></mesh><mesh position={[0,1.45,-.025]}><planeGeometry args={[1.95,1.2]}/><meshStandardMaterial color="#234d56" emissive="#193c43" emissiveIntensity={.45}/></mesh></group>}
  {item.id==="laptop"&&<group><mesh position={[0,.48,0]}><boxGeometry args={[1.8,.12,1.1]}/><meshStandardMaterial color="#79543a"/></mesh><mesh position={[0,1.05,-.32]} rotation={[-.12,0,0]}><boxGeometry args={[.9,1,.07]}/><meshStandardMaterial color="#262d31" metalness={.5}/></mesh><mesh position={[0,.75,.08]} rotation={[-.2,0,0]}><boxGeometry args={[.9,.06,.65]}/><meshStandardMaterial color="#b9c2c3" metalness={.55}/></mesh></group>}
  {active&&<mesh position={[0,.04,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[1,1.18,32]}/><meshBasicMaterial color="#f5cb6b"/></mesh>}
  {interactive&&<Html position={[0,2.3,0]} center distanceFactor={13}><button onClick={e=>{e.stopPropagation();onSelect?.(item.id);}} className="whitespace-nowrap rounded-full border border-white/20 bg-[#111a15]/90 px-2 py-1 text-[9px] font-bold text-white shadow-lg">{item.icon} {item.id.toUpperCase()}</button></Html>}
 </group>;
}

function Decor({id}:{id:DecorKey}){
 const m=(p:[number,number,number],a:[number,number,number],c:string,extra?:object,key?:string)=><mesh {...(key ? {key} : {})} position={p} castShadow><boxGeometry args={a}/><meshStandardMaterial color={c} {...extra}/></mesh>;
 if(id==="rug")return <mesh position={[0,.03,0]} receiveShadow><boxGeometry args={[4.8,.06,3.2]}/><meshStandardMaterial color="#92714e"/></mesh>;
 if(id==="sofa")return <group>{m([0,.4,0],[3.8,.8,1.2],"#23624e")}{m([0,.95,-.5],[3.8,.9,.25],"#1c4f3f")}{m([-1.85,.7,0],[.3,.9,1.2],"#1c4f3f")}{m([1.85,.7,0],[.3,.9,1.2],"#1c4f3f")}{m([-.9,.88,.05],[1.5,.2,.9],"#2f7a62")}{m([.9,.88,.05],[1.5,.2,.9],"#2f7a62")}</group>;
 if(id==="coffee")return <group>{m([0,.42,0],[1.6,.1,.9],"#79533b")}{[[-.65,-.35],[.65,-.35],[-.65,.35],[.65,.35]].map(([x,z],i)=>m([x!,.2,z!],[.08,.4,.08],"#5c3d29",undefined,"l"+i))}</group>;
 if(id==="plant")return <group>{<mesh position={[0,.35,0]}><cylinderGeometry args={[.4,.3,.7,12]}/><meshStandardMaterial color="#a8603e"/></mesh>}{[0,1,2,3,4].map(i=><mesh key={i} position={[Math.sin(i*1.26)*.3,1.1+i*.1,Math.cos(i*1.26)*.3]} rotation={[Math.cos(i*1.26)*.4,0,-Math.sin(i*1.26)*.4]}><sphereGeometry args={[.42,8,6]}/><meshStandardMaterial color={i%2?"#2f7a40":"#3f9150"}/></mesh>)}</group>;
 if(id==="shelf")return <group>{m([0,1.2,0],[.5,2.4,2.4],"#6b4a33")}{[.4,1,1.6,2.1].map((y,i)=><group key={i}>{m([.05,y,0],[.45,.06,2.3],"#8a6444")}{[-.7,0,.7].map((z,j)=>m([.08,y+.22,z],[.3,.36,.35],["#b5483a","#3c6d9c","#d7a53c"][(i+j)%3]!,undefined,"b"+j))}</group>)}</group>;
 if(id==="dining")return <group>{m([0,.78,0],[2.4,.1,1.3],"#8a6444")}{[[-1,-.5],[1,-.5],[-1,.5],[1,.5]].map(([x,z],i)=>m([x!,.38,z!],[.1,.76,.1],"#5c3d29",undefined,"d"+i))}{[[-.7,-1],[.7,-1],[-.7,1],[.7,1]].map(([x,z],i)=>m([x!,.28,z!],[.5,.56,.5],"#d6c6a6",undefined,"c"+i))}</group>;
 if(id==="lamp")return <group><mesh position={[0,.04,0]}><cylinderGeometry args={[.3,.3,.08,12]}/><meshStandardMaterial color="#333a36"/></mesh><mesh position={[0,.95,0]}><cylinderGeometry args={[.04,.04,1.8,8]}/><meshStandardMaterial color="#333a36"/></mesh><mesh position={[0,1.95,0]}><cylinderGeometry args={[.2,.4,.45,12]}/><meshStandardMaterial color="#f4d99d" emissive="#f4d99d" emissiveIntensity={.8}/></mesh><pointLight position={[0,1.9,0]} intensity={.5} distance={6} color="#ffe4b5"/></group>;
 return <group>{m([0,.95,0],[3.8,1.9,1],"#704b31")}{m([-.95,.95,.52],[.04,1.7,.02],"#4a3120")}{m([.95,.95,.52],[.04,1.7,.02],"#4a3120")}{m([0,.95,.52],[.04,1.7,.02],"#4a3120")}</group>;
}
export type Rearrange={picked:string|null;onPick:(id:string|null)=>void};

/** Three-storey estate core: a 2m × 2m lift (animated car + doors on every landing) and the shaft opening cut through the upper slabs. The player can move the whole lift (all storeys at once) while rearranging; one straight 16-step stair flight per storey rises beside it and turns with it. */
function EstateAccessCore({size,floors,onPick,active}:{size:number;floors:number;onPick?:()=>void;active?:boolean}){ // `floors` = storeys currently shown (only the floor you are on, plus any you are riding to)
 const[ox,oz]=coreOrigin(size);
 const metal="#858d8a",stone="#b9aa91",H=FLOOR_H;
 const car=useRef<THREE.Group>(null),doors=useRef<(THREE.Mesh|null)[]>([]);
 useFrame(()=>{
  if(car.current)car.current.position.y=LIFT.car;
  for(let n=1;n<=floors;n++){const m=doors.current[(n-1)*2],m2=doors.current[(n-1)*2+1];if(!m||!m2)continue;const open=Math.abs(LIFT.car-(n-1)*H)<.06?LIFT.door:0;m.position.x=-.5-open*.72;m2.position.x=.5+open*.72;}
 });
 return <group position={[ox,0,oz]} rotation={[0,coreRot(),0]}>
  {/* shaft walls: back, left, right (full height) */}
  <mesh position={[0,floors*H/2,-1.03]}><boxGeometry args={[2.16,floors*H,.08]}/><meshStandardMaterial color="#64716d" metalness={.5} roughness={.35}/></mesh>
  {[-1.03,1.03].map(x=><mesh key={"sh"+x} position={[x,floors*H/2,0]}><boxGeometry args={[.08,floors*H,2]}/><meshStandardMaterial color={metal} metalness={.5}/></mesh>)}
  {/* landing frames + sliding doors per floor */}
  {Array.from({length:floors},(_,i)=><group key={"lan"+i} position={[0,i*H,0]}>
   {[-1.0,1.0].map(x=><mesh key={x} position={[x,1.1,1.03]}><boxGeometry args={[.14,2.2,.1]}/><meshStandardMaterial color="#c9a45d" metalness={.5}/></mesh>)}
   <mesh position={[0,2.25,1.03]}><boxGeometry args={[2.14,.1,.1]}/><meshStandardMaterial color="#c9a45d" metalness={.5}/></mesh>
   <mesh position={[0,(2.6+H)/2,1.03]}><boxGeometry args={[2.16,H-2.6,.08]}/><meshStandardMaterial color="#64716d" metalness={.5}/></mesh>
   <mesh ref={m=>{doors.current[i*2]=m;}} position={[-.5,1.05,1.0]}><boxGeometry args={[.9,2.1,.05]}/><meshStandardMaterial color="#a7b5b1" metalness={.6} roughness={.28}/></mesh>
   <mesh ref={m=>{doors.current[i*2+1]=m;}} position={[.5,1.05,1.0]}><boxGeometry args={[.9,2.1,.05]}/><meshStandardMaterial color="#a7b5b1" metalness={.6} roughness={.28}/></mesh>
   <mesh position={[1.35,1.2,1.05]}><boxGeometry args={[.14,.34,.05]}/><meshStandardMaterial color="#c9a45d" emissive="#c9a45d" emissiveIntensity={.3}/></mesh>
  </group>)}
  {/* the car: floor, ceiling light, handrail */}
  <group ref={car}>
   <mesh position={[0,.05,0]}><boxGeometry args={[1.96,.1,1.96]}/><meshStandardMaterial color="#3b4543" metalness={.4}/></mesh>
   <mesh position={[0,2.3,0]}><boxGeometry args={[1.96,.08,1.96]}/><meshStandardMaterial color="#e8e2cf" emissive="#fff3c8" emissiveIntensity={.5}/></mesh>
   <mesh position={[0,.95,-.93]}><boxGeometry args={[1.5,.05,.05]}/><meshStandardMaterial color="#c9a45d" metalness={.6}/></mesh>
  </group>
  {/* stair flights: one per storey, same footprint, each rising FLOOR_H (turns with the lift) */}
  {Array.from({length:floors-1},(_,f)=><group key={"fl"+f} position={[0,f*H,0]}>
   {Array.from({length:ST.steps},(_,i)=>{const run=(ST.x1-ST.x0)/ST.steps,rise=H/ST.steps;return <mesh key={i} position={[ST.x0+run*(i+.5),rise*(i+1)-.09,ST.z]}><boxGeometry args={[run,.18,ST.w]}/><meshStandardMaterial color={i%2?stone:"#d1c2a8"}/></mesh>;})}
   <mesh position={[(ST.x0+ST.x1)/2,H/2-.3,ST.z]} rotation={[0,0,Math.atan2(H,ST.x1-ST.x0)]}><boxGeometry args={[Math.hypot(H,ST.x1-ST.x0),.14,ST.w]}/><meshStandardMaterial color="#8d806c"/></mesh>
   {[-1,1].map(sd=><mesh key={sd} position={[(ST.x0+ST.x1)/2,H/2+.55,ST.z+sd*(ST.w/2+.04)]} rotation={[0,0,Math.atan2(H,ST.x1-ST.x0)]}><boxGeometry args={[Math.hypot(H,ST.x1-ST.x0),.06,.06]}/><meshStandardMaterial color={metal} metalness={.55}/></mesh>)}
  </group>)}
  {onPick&&<mesh position={[0,H*.5,0]} onClick={e=>{e.stopPropagation();onPick();}}><boxGeometry args={[2.8,H,2.8]}/><meshBasicMaterial transparent opacity={0} depthWrite={false}/></mesh>}
  {active&&<mesh position={[0,.08,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[1.9,2.15,40]}/><meshBasicMaterial color="#f5cb6b"/></mesh>}
 </group>;
}
/** Slab for floor n>=2 with the lift shaft and stairwell cut out. */
function EstateSlab({size,n,onFloorClick}:{size:number;n:number;onFloorClick?:(x:number,z:number)=>void}){
 const coreKey=coreOrigin(size).join(",")+"|"+coreRot();
 const geo=useMemo(()=>{
  const h=size/2,[ox,oz]=coreOrigin(size),sh=new THREE.Shape();
  sh.moveTo(-h,h);sh.lineTo(h,h);sh.lineTo(h,-h);sh.lineTo(-h,-h);sh.closePath();            // y = -z after rotation
  const hole=(x0:number,x1:number,z0:number,z1:number)=>{const p=new THREE.Path();p.moveTo(ox+x0,-(oz+z0));p.lineTo(ox+x0,-(oz+z1));p.lineTo(ox+x1,-(oz+z1));p.lineTo(ox+x1,-(oz+z0));p.closePath();sh.holes.push(p);};
  hole(-1.05,1.05,-1.05,1.05);
  {const r=coreRot(),c=Math.cos(r),sn=Math.sin(r),p=new THREE.Path();
   [[ST.x0-.05,ST.z-ST.w/2-.05],[ST.x0-.05,ST.z+ST.w/2+.05],[ST.x1+.05,ST.z+ST.w/2+.05],[ST.x1+.05,ST.z-ST.w/2-.05]].forEach(([lx,lz],i)=>{const wx=ox+lx!*c+lz!*sn,wz=oz-lx!*sn+lz!*c;if(i)p.lineTo(wx,-wz);else p.moveTo(wx,-wz);});
   p.closePath();sh.holes.push(p);}
  const g=new THREE.ExtrudeGeometry(sh,{depth:.2,bevelEnabled:false});g.rotateX(-Math.PI/2);return g;
 },[size,coreKey]);
 useEffect(()=>()=>geo.dispose(),[geo]);
 return <mesh geometry={geo} position={[0,(n-1)*FLOOR_H-.2,0]} receiveShadow onClick={e=>{e.stopPropagation();onFloorClick?.(e.point.x,e.point.z);}}><meshStandardMaterial color="#b49a78" roughness={.9}/></mesh>;
}
/** Plain perimeter walls for an upper storey (thin 0.12 m, like the ground floor). */
type UW={x:number;z:number;w:number;d:number};
function UpperWalls({size,n,color,placements,gone,rearrange,active}:{size:number;n:number;color:string;placements?:Placements;gone?:string[];rearrange?:Rearrange;active:boolean}){
 const h=size/2,T=.12,y=(n-1)*FLOOR_H+FLOOR_H/2;
 const segs=useMemo(()=>upperWallSegs(size,n),[size,n]);
 const heads=useMemo(()=>{const uw=upperWalls(size,n),out:number[][]=[];
  const grp=(isX:boolean)=>{const m=new Map<number,UW[]>();uw.filter(w=>isX?w.d<=T+.01&&w.w>T+.01:w.w<=T+.01&&w.d>T+.01).forEach(w=>{const k=isX?w.z:w.x;(m.get(k)??m.set(k,[]).get(k)!).push(w);});
   m.forEach((a,k)=>{a.sort((p,q)=>isX?p.x-q.x:p.z-q.z);for(let i=0;i+1<a.length;i++){const e0=isX?a[i]!.x+a[i]!.w/2:a[i]!.z+a[i]!.d/2,e1=isX?a[i+1]!.x-a[i+1]!.w/2:a[i+1]!.z-a[i+1]!.d/2,g=e1-e0;if(g>.3&&g<2.4)out.push(isX?[(e0+e1)/2,k,g,T]:[k,(e0+e1)/2,T,g]);}});};
  grp(true);grp(false);return out;},[size,n]);
 const hy=(n-1)*FLOOR_H+(2.4+FLOOR_H)/2;
 const outer=[[0,-h,size+T,T],[0,h,size+T,T],[-h,0,T,size],[h,0,T,size]] as number[][];
 return <group>
  {outer.map(([x,z,w,d],i)=><mesh key={"o"+i} position={[x!,y,z!]} castShadow receiveShadow><boxGeometry args={[w!,FLOOR_H,d!]}/><meshStandardMaterial color={color} roughness={.9}/></mesh>)}
  {segs.filter(g=>!gone?.includes(g.id)&&(!g.hidden||placements?.["uw:"+g.id])).map(g=>{const id="uw:"+g.id,pl=placements?.[id]??{x:g.x,z:g.z,rot:g.rot},on=rearrange?.picked===id;
   return <mesh key={id} position={[pl.x,y,pl.z]} rotation={[0,pl.rot,0]} castShadow receiveShadow {...(rearrange&&active?{onClick:(e:any)=>{e.stopPropagation();rearrange.onPick(id);}}:{})}><boxGeometry args={[g.len,FLOOR_H,T]}/><meshStandardMaterial color={on?"#f5b041":color} emissive={on?"#7a4a00":"#000000"} roughness={.9}/></mesh>;})}
  {heads.map(([x,z,w,d],i)=><mesh key={"h"+i} position={[x!,hy,z!]} castShadow receiveShadow><boxGeometry args={[w!,FLOOR_H-2.4,d!]}/><meshStandardMaterial color={color} roughness={.9}/></mesh>)}
 </group>;
}
export function InteriorRoom({ceiling=false,tier,selected,onSelect,onFloorClick,interactive=true,layout="public",placements,rearrange,goneWalls,wallColor,tileColor,estateFloors=1,floorLevel=1,topShown=1}:{ceiling?:boolean;goneWalls?:string[];wallColor?:string|null;tileColor?:string|null;tier:number;selected?:InteriorObjectKey|null;onSelect?:(id:InteriorObjectKey)=>void;onFloorClick?:(x:number,z:number)=>void;interactive?:boolean;layout?:"home"|"public";placements?:Placements;rearrange?:Rearrange;estateFloors?:number;floorLevel?:number;topShown?:number}){
 const home=layout==="home";
 const objects:RoomObject[]=home?[]:INTERIOR_OBJECTS.map(o=>({...o,position:PUBLIC_INTERIOR_POSITIONS[o.id],rot:0}));
 const ring=(id:string)=>rearrange?.picked===id;
 const multi=home&&estateFloors>=3,topFloor=Math.max(floorLevel,topShown),slabTop=multi?Math.min(estateFloors,ceiling?topFloor+1:topFloor):1,wc=wallColor||"#d9d8d1";
  return <group>{home?<><mesh rotation={[-Math.PI/2,0,0]} position={[0,.01,0]} receiveShadow onClick={e=>{e.stopPropagation();if(floorLevel===1)onFloorClick?.(e.point.x,e.point.z);}}><planeGeometry args={[HOME_N,HOME_N]}/><meshStandardMaterial color="#b49a78" roughness={.9}/></mesh><EmptyHomeShell ceiling={ceiling&&!multi} size={HOME_N} {...(placements?{placements}:{})} {...(rearrange?{rearrange}:{})} {...(goneWalls?{gone:goneWalls}:{})} wallColor={wallColor??null} tileColor={tileColor??null}/>{multi&&<><EstateAccessCore size={HOME_N} floors={topFloor} {...(rearrange?{onPick:()=>rearrange.onPick("lift:core"),active:rearrange.picked==="lift:core"}:{})}/>{Array.from({length:slabTop-1},(_,i)=>i+2).map(n=><EstateSlab key={"slab"+n} size={HOME_N} n={n} onFloorClick={(x,z)=>{if(n===floorLevel)onFloorClick?.(x,z);}}/>)}{Array.from({length:topFloor-1},(_,i)=>i+2).map(n=><UpperWalls key={"uw"+n} size={HOME_N} n={n} color={wc} active={n===floorLevel} {...(placements?{placements}:{})} {...(goneWalls?{gone:goneWalls}:{})} {...(rearrange?{rearrange}:{})}/>)}{ceiling&&topFloor>=estateFloors&&<mesh position={[0,estateFloors*FLOOR_H+.05,0]} raycast={()=>null}><boxGeometry args={[HOME_N,.1,HOME_N]}/><meshStandardMaterial color="#cfc9bd"/></mesh>}</>}</>:<Shell tier={tier} layout={layout} {...(onFloorClick?{onFloorClick}:{})}/>}
  {objects.map(o=><group key={o.id} rotation={[0,o.rot,0]} position={[o.position[0],0,o.position[2]]}><Furniture item={{...o,position:[0,0,0]}} {...(onSelect?{onSelect}:{})} active={rearrange?ring(o.id):selected===o.id} interactive={interactive&&!rearrange}/>{rearrange&&<mesh position={[0,1,0]} onClick={e=>{e.stopPropagation();rearrange.onPick(o.id);}}><boxGeometry args={[2.6,2.2,2.6]}/><meshBasicMaterial transparent opacity={0} depthWrite={false}/></mesh>}</group>)}
  {false&&HOME_DECOR.map(d=>{const p=placementOf(placements,d.id);return <group key={d.id} position={[p.x,0,p.z]} rotation={[0,p.rot,0]}><Decor id={d.id}/>{ring(d.id)&&<mesh position={[0,.06,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[1.4,1.6,32]}/><meshBasicMaterial color="#f5cb6b"/></mesh>}{rearrange&&<mesh position={[0,d.id==="rug"?.1:1,0]} onClick={e=>{e.stopPropagation();rearrange.onPick(d.id);}}><boxGeometry args={d.id==="rug"?[4.8,.2,3.2]:[3.2,2.2,2.4]}/><meshBasicMaterial transparent opacity={0} depthWrite={false}/></mesh>}</group>;})}
 </group>;
}
