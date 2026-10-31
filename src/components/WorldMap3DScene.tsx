import { Html, Instance, Instances, OrbitControls, RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { ComponentRef, RefObject } from "react";
import type { Location, Player } from "@/lib/game";
import type { Billboard } from "@/lib/lagosHustle";
import { CityTraffic } from "@/components/CityTraffic";

export type ControlsRef = ComponentRef<typeof OrbitControls>;
const ROAD_STEP = 10.8;
const WORLD = 76;
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const toWorld = (v: number) => (Number(v ?? 50) - 50) * 0.72;
export const locationPoint = (l: Location): [number, number] => [toWorld(l.map_x), toWorld(l.map_y)];
const hash = (s: string) => { let h = 2166136261; for (let i=0;i<s.length;i++) h=Math.imul(h^s.charCodeAt(i),16777619); return Math.abs(h>>>0); };
const heightFor = (id: string) => 1.8 + (hash(id)%7)*.28;
const widthFor = (id: string) => 2.0 + (hash(id+"w")%4)*.28;
const depthFor = (id: string) => 1.9 + (hash(id+"d")%4)*.28;

function RoadGrid() {
  const lines = useMemo(() => Array.from({length:7},(_,i)=>(i-3)*ROAD_STEP), []);
  return <group>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.08,0]}><planeGeometry args={[WORLD,WORLD]}/><meshStandardMaterial color="#b9cfbb" roughness={1}/></mesh>
    <Instances limit={7}><boxGeometry args={[WORLD,.08,3.25]}/><meshStandardMaterial color="#707a7b" roughness={.95}/>{lines.map(z=><Instance key={z} position={[0,0,z]}/>)}</Instances>
    <Instances limit={7}><boxGeometry args={[3.25,.08,WORLD]}/><meshStandardMaterial color="#707a7b" roughness={.95}/>{lines.map(x=><Instance key={x} position={[x,.01,0]}/>)}</Instances>
    <Instances limit={140}><boxGeometry args={[.85,.035,.16]}/><meshStandardMaterial color="#f2f2ea"/>{lines.flatMap(x=>[-24,-18,-12,-6,0,6,12,18,24].map(z=><Instance key={`a-${x}-${z}`} position={[x,.06,z]}/>))}</Instances>
    <Instances limit={140}><boxGeometry args={[.16,.035,.85]}/><meshStandardMaterial color="#f2f2ea"/>{lines.flatMap(z=>[-24,-18,-12,-6,0,6,12,18,24].map(x=><Instance key={`b-${z}-${x}`} position={[x,.07,z]}/>))}</Instances>
    {lines.map(x=>lines.map(z=><group key={`c-${x}-${z}`} position={[x,.08,z]}>{[-1.1,-.66,-.22,.22,.66,1.1].map(o=><mesh key={o} position={[o,0,0]}><boxGeometry args={[.2,.035,2.35]}/><meshStandardMaterial color="#f7f7ef"/></mesh>)}</group>))}
  </group>;
}

function CityBlocks({locations}:{locations:Location[]}) {
  const generic=useMemo(()=>{const a=[] as Array<{id:string;x:number;z:number;h:number;w:number;d:number}>;for(let r=-3;r<3;r++)for(let c=-3;c<3;c++){const x=c*ROAD_STEP+ROAD_STEP/2,z=r*ROAD_STEP+ROAD_STEP/2,id=`b-${r}-${c}`;a.push({id,x,z,h:1.8+(hash(id)%8)*.3,w:3.0+(hash(id+"w")%4)*.3,d:2.8+(hash(id+"d")%4)*.3});}return a;},[]);
  const placed=useMemo(()=>locations.map(l=>{const [x,z]=locationPoint(l);return {l,x,z,h:heightFor(String(l.id)),w:widthFor(String(l.id)),d:depthFor(String(l.id))};}),[locations]);
  const windows=useMemo(()=>[...generic.map(b=>({...b,l:null})),...placed].flatMap(b=>{const a=[];const floors=Math.max(2,Math.floor(b.h/1.2));for(let f=0;f<floors;f++){const y=.7+f;for(const side of [-1,1])for(const xside of [-1,1])a.push({x:b.x+xside*b.w*.23,y,z:b.z+side*b.d/2+.025,rot:side>0?Math.PI:0});}return a;}),[generic,placed]);
  return <group>
    <Instances limit={generic.length+placed.length}><boxGeometry args={[1,1,1]}/><meshStandardMaterial color="#eeeae0" roughness={.86}/>{generic.map(b=><Instance key={b.id} position={[b.x,b.h/2,b.z]} scale={[b.w,b.h,b.d]}/>)}</Instances>
    {placed.map(b=>{const palette=["#d9a17b","#e6d3ae","#a9c6b1","#c7b2d8","#d7b7a0","#91b8c3","#e8c7ca"];const paint=palette[hash(String(b.l.id))%palette.length];return <group key={String(b.l.id)} position={[b.x,0,b.z]}><RoundedBox args={[b.w,b.h,b.d]} radius={.12} smoothness={2} bevelSegments={1} position={[0,b.h/2,0]}><meshStandardMaterial color={paint} roughness={.84}/></RoundedBox><mesh position={[0,b.h+.08,0]}><boxGeometry args={[b.w*.7,.12,b.d*.7]}/><meshStandardMaterial color={palette[(hash(String(b.l.id))+2)%palette.length]} roughness={.9}/></mesh></group>})}
    <Instances limit={windows.length}><boxGeometry args={[.38,.42,.05]}/><meshStandardMaterial color="#a7c9c5" roughness={.55}/>{windows.map((w,i)=><Instance key={i} position={[w.x,w.y,w.z]} rotation={[0,w.rot,0]}/>)}</Instances>
    {generic.slice(0,18).map((b,i)=><mesh key={b.id} position={[b.x,b.h+.2,b.z]} rotation={[0,(i%4)*Math.PI/4,0]}><boxGeometry args={[Math.min(b.w,1.4),.18,Math.min(b.d,1.4)]}/><meshStandardMaterial color="#d0cbc0"/></mesh>)}
  </group>;
}

function Palms(){const p=[[-30,-29],[-18,29],[29,-20],[25,25],[-27,19],[15,15]] as const;return <group>{p.map(([x,z],i)=><group key={i} position={[x,0,z]}><mesh position={[0,1.6,0]}><cylinderGeometry args={[.13,.2,3.2,7]}/><meshStandardMaterial color="#9a7a55"/></mesh><mesh position={[0,3.2,0]}><sphereGeometry args={[1.05,8,4]}/><meshStandardMaterial color="#4f8c58" flatShading/></mesh></group>)}</group>;}
function Lagoon(){return <mesh rotation={[-Math.PI/2,0,-.16]} position={[18,.015,0]}><planeGeometry args={[12,72]}/><meshStandardMaterial color="#78b8bd" roughness={.4}/></mesh>;}

function Avatar({start,end,moving}:{start:[number,number];end:[number,number];moving:boolean}){
  const group=useRef<THREE.Group>(null); const progress=useRef(1); const index=useRef(0);
  const snap=(v:number)=>clamp(Math.round(v/ROAD_STEP)*ROAD_STEP,-32.4,32.4);
  const path=useMemo(()=>{const[sx,sz]=start,[ex,ez]=end,rx=snap(sx),rz=snap(ez);return [new THREE.Vector3(sx,.1,sz),new THREE.Vector3(rx,.1,sz),new THREE.Vector3(rx,.1,rz),new THREE.Vector3(ex,.1,rz),new THREE.Vector3(ex,.1,ez)];},[start,end]);
  useEffect(()=>{if(moving){progress.current=0;index.current=0;}},[moving,end]);
  useFrame((_,delta)=>{if(!group.current)return;if(!moving){group.current.position.set(end[0],.1,end[1]);return;}const a=path[index.current],b=path[Math.min(index.current+1,path.length-1)];if(!a||!b)return;const d=Math.max(.1,a.distanceTo(b));progress.current=Math.min(1,progress.current+delta/Math.max(.18,d*.11));const t=progress.current<.5?2*progress.current*progress.current:1-Math.pow(-2*progress.current+2,2)/2;group.current.position.lerpVectors(a,b,t);group.current.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);if(progress.current>=1&&index.current<path.length-2){index.current++;progress.current=0;}});
  return <group ref={group} position={[start[0],.1,start[1]]}><mesh position={[0,.7,0]}><capsuleGeometry args={[.22,.55,4,8]}/><meshStandardMaterial color="#16846b"/></mesh><mesh position={[0,1.35,0]}><sphereGeometry args={[.25,12,8]}/><meshStandardMaterial color="#7d513c"/></mesh><Html center position={[0,1.9,0]} distanceFactor={8} pointerEvents="none"><div className="rounded-full bg-white px-2 py-1 text-[9px] font-black text-[#145b4d] shadow-lg">YOU</div></Html></group>;
}

function Billboards({items}:{items:Billboard[]}){return <group>{items.slice(0,10).map((b,i)=>{const loc=b.location_id;const x=loc?((hash(loc)%60)-30):(-25+i*6);const z=loc?(((hash(loc+"z")%50)-25)):(-8+(i%3)*8);return <group key={b.id} position={[x,3.8,z]} rotation={[0,-Math.PI/2,0]}><mesh><boxGeometry args={[3.8,1.8,.12]}/><meshStandardMaterial color={b.tone==="purple"?"#6d3bd1":b.tone==="gold"?"#c98d24":"#126f5b"} emissive={b.tone==="purple"?"#32106d":"#062d22"} emissiveIntensity={.25}/></mesh><Html center distanceFactor={8} pointerEvents="none"><div className="w-40 rounded-lg border border-white/20 bg-[#07100b]/90 px-2 py-1 text-center text-[7px] font-bold text-white shadow-xl"><b className="block text-[8px] text-amber-200">{b.title}</b><span>{b.message}</span></div></Html></group>})}</group>}

function Pin({location,selected,onSelect}:{location:Location;selected:boolean;onSelect:(l:Location)=>void}){
  const[x,z]=locationPoint(location),h=heightFor(String(location.id));
  return <group position={[x,h+.45,z]}><mesh onClick={e=>{e.stopPropagation();onSelect(location);}}><sphereGeometry args={[.32,12,8]}/><meshStandardMaterial color={selected?"#159b72":"#137c68"}/></mesh><Html center distanceFactor={8} zIndexRange={[100,0]} pointerEvents="auto"><button type="button" onClick={e=>{e.stopPropagation();onSelect(location)}} className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-[10px] font-black shadow-[0_4px_16px_rgba(0,0,0,.16)] ${selected?"border-emerald-500 bg-emerald-600 text-white":"border-white bg-white/95 text-[#1d3d36]"}`}><span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-100 text-emerald-700">●</span>{location.name}</button></Html></group>;
}

export function CityScene({locations,player,selected,onSelect,moving,travelTarget,controlsRef,cameraTarget,billboards=[]}:{locations:Location[];player:Player;selected:Location|null;onSelect:(l:Location)=>void;moving:boolean;travelTarget:[number,number];controlsRef:RefObject<ControlsRef|null>;cameraTarget:[number,number];billboards?:Billboard[]}){
  const current=locations.find(l=>l.id===player.location_id); const start=current?locationPoint(current):[0,0] as [number,number];
  return <><color attach="background" args={["#dfeadf"]}/><fog attach="fog" args={["#dfeadf",28,82]}/><ambientLight intensity={1.7}/><hemisphereLight args={["#fff","#b5cbb5",1.2]}/><directionalLight position={[-18,28,14]} intensity={2.2}/>
    <RoadGrid/><CityTraffic/><CityBlocks locations={locations}/><Lagoon/><Palms/><Billboards items={billboards}/>{locations.map(l=><Pin key={String(l.id)} location={l} selected={selected?.id===l.id} onSelect={onSelect}/>)}
    <Avatar start={start} end={travelTarget} moving={moving}/>
    <OrbitControls ref={controlsRef} enableRotate={false} enablePan enableZoom enableDamping dampingFactor={.08} minDistance={16} maxDistance={58} minPolarAngle={THREE.MathUtils.degToRad(35)} maxPolarAngle={THREE.MathUtils.degToRad(35)} panSpeed={1.05} zoomSpeed={.85} screenSpacePanning target={[cameraTarget[0],0,cameraTarget[1]]}/>
  </>;
}
