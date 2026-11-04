import { Html } from "@react-three/drei";
import * as THREE from "three";

// One shared furnished-interior implementation used by BOTH the player's Home scene
// and the enterable public interiors on the map.
export type InteriorObjectKey="fridge"|"stove"|"bed"|"shower"|"toilet"|"tv"|"laptop";
export type InteriorObject={id:InteriorObjectKey;label:string;action:string;duration:number;position:[number,number,number];color:string;icon:string};
export const INTERIOR_BOUNDS={x:8,z:6};
export const INTERIOR_OBJECTS:InteriorObject[]=[
 {id:"fridge",label:"Fridge · Grab a meal",action:"eat_amala",duration:8,position:[-5,0,2],color:"#b8c8c4",icon:"🧊"},
 {id:"stove",label:"Stove · Prepare food",action:"eat_amala",duration:8,position:[-3,0,2],color:"#555b58",icon:"🍳"},
 {id:"bed",label:"Bed · Get some sleep",action:"sleep",duration:30,position:[5,0,-3],color:"#70533f",icon:"🛏️"},
 {id:"shower",label:"Shower · Freshen up",action:"bath",duration:12,position:[5,0,3],color:"#7eb7bd",icon:"🚿"},
 {id:"toilet",label:"Toilet · Restroom",action:"restroom",duration:5,position:[7,0,3],color:"#e6e6dc",icon:"🚽"},
 {id:"tv",label:"TV · Watch something",action:"watch_tv",duration:10,position:[-5,0,-3],color:"#202927",icon:"📺"},
 {id:"laptop",label:"Laptop · Work a shift",action:"tech_shift",duration:30,position:[0,0,-3],color:"#9b9c99",icon:"💻"}
];
export const clampInterior=(x:number,z:number,bounds:{x:number;z:number}=INTERIOR_BOUNDS):[number,number]=>[THREE.MathUtils.clamp(x,-bounds.x,bounds.x),THREE.MathUtils.clamp(z,-bounds.z,bounds.z)];
/** Walkable area on the stadium pitch: wider than the home interiors. */
export const STADIUM_BOUNDS={x:12.5,z:8.5};
export const clampStadium=(x:number,z:number):[number,number]=>clampInterior(x,z,STADIUM_BOUNDS);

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
   {[0,1,2].map(t=><mesh key={t} position={[0,.5+t*.95,(i%2?16.6:10.8)+t*1.6]} castShadow receiveShadow><boxGeometry args={[i%2?21:31,.95,1.6]}/><meshStandardMaterial color={["#c43b34","#2c5ea8","#e0b13d","#2f8f5b"][(i+t)%4]}/></mesh>)}
   <mesh position={[0,5.8,(i%2?18.9:13.1)]} rotation={[-.14,0,0]}><boxGeometry args={[i%2?21.6:31.6,.18,6.4]}/><meshStandardMaterial color="#cfd6da"/></mesh>
   {i===0&&<mesh position={[0,1.3,10]}><boxGeometry args={[4,2.6,1.2]}/><meshStandardMaterial color="#23282b"/></mesh>}
  </group>)}
  {/* corner floodlights and the scoreboard */}
  {[[-17,-13],[17,-13],[-17,13],[17,13]].map(([x,z],i)=><group key={"f"+i} position={[x,0,z]}>
   <mesh position={[0,5.5,0]}><cylinderGeometry args={[.16,.22,11,6]}/><meshStandardMaterial color="#8f959a"/></mesh>
   <mesh position={[0,11.2,0]} rotation={[0,Math.atan2(-x,-z),0]}><boxGeometry args={[3.4,1.6,.3]}/><meshStandardMaterial color="#fff6c9" emissive="#fff6c9" emissiveIntensity={.6}/></mesh>
  </group>)}
  <mesh position={[0,7,-12.8]}><boxGeometry args={[6,3,.4]}/><meshStandardMaterial color="#1d2124"/></mesh>
  <mesh position={[0,7,-12.55]}><planeGeometry args={[5.2,2.3]}/><meshStandardMaterial color="#39d29a" emissive="#2aa87c" emissiveIntensity={.5}/></mesh>
 </group>;
}

function Shell({tier,onFloorClick}:{tier:number;onFloorClick?:(x:number,z:number)=>void}){
 const palette=tier>=3?["#d7d1c5","#76523a","#e9e2d5"]:tier===2?["#c8b99f","#795b40","#ded1bd"]:["#b9a78d","#66452f","#c9b99f"];
 return <group>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.08,0]} receiveShadow onClick={e=>{e.stopPropagation();onFloorClick?.(e.point.x,e.point.z);}}><planeGeometry args={[19,15]}/><meshStandardMaterial color={palette[0]}/></mesh>
  {[[0,7.4,19,.18],[0,-7.4,19,.18],[-9.4,0,.18,15],[9.4,0,.18,15]].map(([x,z,w,d],i)=><mesh key={i} position={[x,1.6,z]}><boxGeometry args={[w,3.2,d]}/><meshStandardMaterial color={palette[1]}/></mesh>)}
  <mesh position={[0,3.15,0]}><boxGeometry args={[18.8,.12,14.8]}/><meshStandardMaterial color={palette[2]} transparent opacity={.35} side={THREE.BackSide}/></mesh>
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
  <mesh position={[0,.75,0]} castShadow><boxGeometry args={item.id==="bed"?[3,.6,3.2]:item.id==="tv"?[1.8,1.2,.18]:[1.2,1.5,1]}/><meshStandardMaterial color={item.color} roughness={.75}/></mesh>
  {item.id==="bed"&&<mesh position={[0,1.12,.1]}><boxGeometry args={[2.8,.25,2.8]}/><meshStandardMaterial color="#e8e2d8"/></mesh>}
  {item.id==="laptop"&&<mesh position={[0,1.6,0]}><boxGeometry args={[.8,.05,.6]}/><meshStandardMaterial color="#252a2b" metalness={.6}/></mesh>}
  {item.id==="stove"&&[-.3,.3].map(x=><mesh key={x} position={[x,1.52,0]}><cylinderGeometry args={[.18,.18,.04,16]}/><meshStandardMaterial color="#1b1d1c"/></mesh>)}
  {active&&<mesh position={[0,.04,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[1,1.18,32]}/><meshBasicMaterial color="#f5cb6b"/></mesh>}
  {interactive&&<Html position={[0,2,0]} center distanceFactor={13}><button onClick={e=>{e.stopPropagation();onSelect?.(item.id);}} className="whitespace-nowrap rounded-full border border-white/20 bg-[#111a15]/90 px-2 py-1 text-[9px] font-bold text-white shadow-lg">{item.icon} {item.id.toUpperCase()}</button></Html>}
 </group>;
}

export function InteriorRoom({tier,selected,onSelect,onFloorClick,interactive=true}:{tier:number;selected?:InteriorObjectKey|null;onSelect?:(id:InteriorObjectKey)=>void;onFloorClick?:(x:number,z:number)=>void;interactive?:boolean}){
 return <group><Shell tier={tier} onFloorClick={onFloorClick}/>{INTERIOR_OBJECTS.map(o=><Furniture key={o.id} item={o} onSelect={onSelect} active={selected===o.id} interactive={interactive}/>)}</group>;
}
