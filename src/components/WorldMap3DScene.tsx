import { Html, Instance, Instances, RoundedBox, useGLTF } from "@react-three/drei";
import { useFrame, useLoader } from "@react-three/fiber";
import { Component, Suspense, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode, useState } from "react";
import * as THREE from "three";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import type { ComponentRef, RefObject } from "react";
import { OrbitControls } from "@react-three/drei";
import type { Location, Player } from "@/lib/game";
import type { Billboard, NearbyPlayer } from "@/lib/lagosHustle";
import { PlayerAvatar3D, DEFAULT_PLAYER_GLB, WALK_BASE_SPEED, avatarUrlFor } from "@/components/game/PlayerAvatar3D";

export type ControlsRef = ComponentRef<typeof OrbitControls>;
const WORLD = 112;
const ROAD_LINES = [-42,-28,-14,0,14,28,42];
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const toWorld=(n:number)=>((Number(n??50)-50)*.78);
export const locationPoint=(l:Location):[number,number]=>[toWorld(l.map_x),toWorld(l.map_y)];
const hash=(s:string)=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return Math.abs(h>>>0);};
const palette=["#d8c5a8","#d5b49a","#c6d2c2","#b9c9d0","#dfd1b9","#c8b8a9","#e0c2b6"];
const heightFor=(id:string)=>2.8+(hash(id)%8)*.58;
const widthFor=(id:string)=>3.8+(hash(id+"w")%5)*.48;
const depthFor=(id:string)=>3.4+(hash(id+"d")%5)*.45;

// ---------------------------------------------------------------------------
// GLB helpers: render many copies of a model with instancing (one draw call per part).
// ---------------------------------------------------------------------------
const STREETS="/models/world/streets/";
const SUBURBAN="/models/world/suburban/";
type Xf={position:[number,number,number];rotationY?:number;scale?:number|[number,number,number]};
type Part={geometry:THREE.BufferGeometry;material:THREE.Material|THREE.Material[];matrix:THREE.Matrix4};

class GlbBoundary extends Component<{fallback:ReactNode;children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return{failed:true};}
 componentDidCatch(error:Error){console.warn("3D model failed to load; using generated geometry instead.",error);}
 render(){return this.state.failed?this.props.fallback:this.props.children;}
}
function useGlbParts(url:string,center:boolean):Part[]{
 const gltf=useGLTF(url) as unknown as {scene:THREE.Group};
 return useMemo(()=>{
  const scene=gltf.scene;scene.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(scene);
  const offset=center?new THREE.Matrix4().makeTranslation(-(box.min.x+box.max.x)/2,-box.min.y,-(box.min.z+box.max.z)/2):new THREE.Matrix4();
  const parts:Part[]=[];
  scene.traverse(o=>{const m=o as THREE.Mesh;if(m.isMesh&&!(m as unknown as THREE.SkinnedMesh).isSkinnedMesh)parts.push({geometry:m.geometry,material:m.material,matrix:offset.clone().multiply(m.matrixWorld)});});
  return parts;
 },[gltf,center]);
}
function PartInstances({part,items,castShadow}:{part:Part;items:Xf[];castShadow:boolean}){
 const ref=useRef<THREE.InstancedMesh>(null);
 useLayoutEffect(()=>{
  const mesh=ref.current;if(!mesh)return;
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),s=new THREE.Vector3(),p=new THREE.Vector3();
  items.forEach((it,i)=>{
   e.set(0,it.rotationY??0,0);q.setFromEuler(e);
   const sc=it.scale??1;if(Array.isArray(sc))s.set(sc[0],sc[1],sc[2]);else s.setScalar(sc);
   p.set(it.position[0],it.position[1],it.position[2]);
   m.compose(p,q,s);m.multiply(part.matrix);mesh.setMatrixAt(i,m);
  });
  mesh.instanceMatrix.needsUpdate=true;
 },[items,part]);
 return <instancedMesh ref={ref} args={[part.geometry,part.material as THREE.Material,items.length]} castShadow={castShadow} receiveShadow frustumCulled={false} dispose={null}/>;
}
function InstancedGlb({url,items,center=false,castShadow=false}:{url:string;items:Xf[];center?:boolean;castShadow?:boolean}){
 const parts=useGlbParts(url,center);
 if(!items.length)return null;
 return <>{parts.map((part,i)=><PartInstances key={i} part={part} items={items} castShadow={castShadow}/>)}</>;
}

function DayNightCycle(){
 const sun=useRef<THREE.DirectionalLight | null>(null);
 const ambient=useRef<THREE.AmbientLight | null>(null);
 const hemi=useRef<THREE.HemisphereLight | null>(null);
 useFrame(({scene,clock})=>{
  const daylight=(Math.sin(clock.elapsedTime/95-Math.PI/2)+1)/2;
  const sky=new THREE.Color().lerpColors(new THREE.Color("#111b2d"),new THREE.Color("#b9cbb6"),daylight);
  scene.background=sky;
  if(scene.fog instanceof THREE.Fog)scene.fog.color.copy(sky);
  if(sun.current){sun.current.intensity=.18+daylight*2.05;sun.current.position.set(-28+Math.cos(clock.elapsedTime/95)*35,8+daylight*42,22);sun.current.color.set(daylight>.35?"#fff1d8":"#9bb7e8");}
  if(ambient.current)ambient.current.intensity=.28+daylight*.9;
  if(hemi.current)hemi.current.intensity=.35+daylight*.8;
 });
 return <><ambientLight ref={ambient} intensity={1}/><hemisphereLight ref={hemi} args={["#e7f4ff","#71856c",1]}/><directionalLight ref={sun} position={[-28,48,22]} intensity={2} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024}/></>;
}

// ----- Roads -----------------------------------------------------------------
// Original generated roads (also the Lite graphics / fallback version).
function RoadNetwork(){
 const roads=useMemo(()=>ROAD_LINES,[]);
 const marks=useMemo(()=>roads.flatMap((line,i)=>Array.from({length:12},(_,j)=>({x:-51+j*9.2,z:line,vertical:false,id:`h-${i}-${j}`})).concat(Array.from({length:12},(_,j)=>({x:line,z:-51+j*9.2,vertical:true,id:`v-${i}-${j}`})))),[roads]);
 return <group>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.16,0]}><planeGeometry args={[WORLD,WORLD]}/><meshStandardMaterial color="#91a98d" roughness={1}/></mesh>
  <Instances limit={roads.length}><boxGeometry args={[WORLD,.13,5.8]}/><meshStandardMaterial color="#343d40" roughness={.95}/>{roads.map(z=><Instance key={z} position={[0,-.07,z]}/>)}</Instances>
  <Instances limit={roads.length}><boxGeometry args={[5.8,.13,WORLD]}/><meshStandardMaterial color="#343d40" roughness={.95}/>{roads.map(x=><Instance key={x} position={[x,-.06,0]}/>)}</Instances>
  <Instances limit={roads.length*2}><boxGeometry args={[WORLD,.1,.42]}/><meshStandardMaterial color="#b8b4a8"/>{roads.map(z=><Instance key={`sz${z}`} position={[0,-.005,z+3.35]}/>)}{roads.map(z=><Instance key={`szb${z}`} position={[0,-.005,z-3.35]}/>)}</Instances>
  <Instances limit={marks.length}><boxGeometry args={[.95,.025,.13]}/><meshStandardMaterial color="#e7dfc7"/>{marks.map(m=><Instance key={m.id} position={[m.x,.012,m.z]} rotation={[0,m.vertical?Math.PI/2:0,0]}/>)}</Instances>
  {roads.map(x=>roads.map(z=><group key={`cross-${x}-${z}`} position={[x,.025,z]}>{Array.from({length:6},(_,i)=><mesh key={i} position={[-1.45+i*.58,0,0]}><boxGeometry args={[.25,.025,3.2]}/><meshStandardMaterial color="#e9e4d5"/></mesh>)}</group>))}
 </group>;
}
// Quaternius street tiles are 2x2; scaled 3.5x they become 7x7 cells, exactly half a city block.
const TILE=7, TILE_SCALE=3.5;
function RoadNetworkGlb(){
 const{straight,cross,lamps}=useMemo(()=>{
  const straight:Xf[]=[],cross:Xf[]=[],lamps:Xf[]=[];
  const isRoad=(v:number)=>ROAD_LINES.includes(v);
  for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++){
   const x=i*TILE,z=j*TILE,hz=isRoad(z),vx=isRoad(x);
   const base:Xf={position:[x,-.14,z],scale:[TILE_SCALE,1,TILE_SCALE]};
   if(hz&&vx){cross.push(base);lamps.push({position:[x+3.9,-.1,z+3.9],scale:3});}
   else if(hz)straight.push(base);
   else if(vx)straight.push({...base,rotationY:Math.PI/2});
  }
  return{straight,cross,lamps};
 },[]);
 return <group>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.16,0]}><planeGeometry args={[WORLD,WORLD]}/><meshStandardMaterial color="#91a98d" roughness={1}/></mesh>
  <InstancedGlb url={STREETS+"Street_Straight.glb"} items={straight}/>
  <InstancedGlb url={STREETS+"Street_4Way.glb"} items={cross}/>
  <InstancedGlb url={STREETS+"Streetlight_Single.glb"} items={lamps} castShadow/>
 </group>;
}
function Roads({lite}:{lite:boolean}){
 if(lite)return <RoadNetwork/>;
 return <GlbBoundary fallback={<RoadNetwork/>}><Suspense fallback={<RoadNetwork/>}><RoadNetworkGlb/></Suspense></GlbBoundary>;
}

// ----- Buildings -------------------------------------------------------------
type Block={id:string;x:number;z:number;h:number;w:number;d:number;res:boolean};
function useBlocks():Block[]{
 return useMemo(()=>{const a:Block[]=[];for(let r=-3;r<3;r++)for(let c=-3;c<3;c++){const x=c*14+7,z=r*14+7,id=`block-${r}-${c}`;a.push({id,x,z,h:3+(hash(id)%9)*.55,w:4+(hash(id+"w")%4)*.5,d:4+(hash(id+"d")%4)*.5,res:hash(id)%3!==0});}return a;},[]);
}
function BlockBoxes({blocks}:{blocks:Block[]}){
 return <Instances limit={Math.max(1,blocks.length)}><boxGeometry args={[1,1,1]}/><meshStandardMaterial color="#d8d0c2" roughness={.9}/>{blocks.map(b=><Instance key={b.id} position={[b.x,b.h/2,b.z]} scale={[b.w,b.h,b.d]}/>)}</Instances>;
}
const pad=(n:number)=>String(n).padStart(2,"0");
function ResidentialGlb({blocks}:{blocks:Block[]}){
 const{groups,trees,fences}=useMemo(()=>{
  const groups:Record<string,Xf[]>={},trees:Xf[]=[],fences:Xf[]=[];
  blocks.forEach(b=>{
   const key="house_type"+pad(1+hash(b.id+"t")%21);
   (groups[key]=groups[key]||[]).push({position:[b.x,0,b.z],rotationY:(hash(b.id+"r")%4)*Math.PI/2,scale:4});
   if(hash(b.id+"f")%2===0)fences.push({position:[b.x,0,b.z],scale:[5.5,3,5.5]});
   trees.push({position:[b.x+3,0,b.z-3],scale:3+(hash(b.id+"a")%3)*.5});
   trees.push({position:[b.x-3,0,b.z+3],scale:3.2});
  });
  return{groups,trees,fences};
 },[blocks]);
 return <group>
  {Object.entries(groups).map(([key,items])=><InstancedGlb key={key} url={SUBURBAN+key+".glb"} items={items} center castShadow/>)}
  <InstancedGlb url={SUBURBAN+"fence_large.glb"} items={fences} center/>
  <InstancedGlb url={SUBURBAN+"tree_large.glb"} items={trees} castShadow/>
 </group>;
}
function CityBuildings({locations,lite}:{locations:Location[];lite:boolean}){
 const blocks=useBlocks();
 const placed=useMemo(()=>locations.map(l=>{const[x,z]=locationPoint(l);return{l,x,z,h:heightFor(String(l.id)),w:widthFor(String(l.id)),d:depthFor(String(l.id))};}),[locations]);
 const downtown=useMemo(()=>blocks.filter(b=>!b.res),[blocks]);
 const homes=useMemo(()=>blocks.filter(b=>b.res),[blocks]);
 return <group>
  {lite
   ?<BlockBoxes blocks={blocks}/>
   :<><BlockBoxes blocks={downtown}/><GlbBoundary fallback={<BlockBoxes blocks={homes}/>}><Suspense fallback={<BlockBoxes blocks={homes}/>}><ResidentialGlb blocks={homes}/></Suspense></GlbBoundary></>}
  {placed.map(b=>{const id=String(b.l.id),paint=palette[hash(id)%palette.length],floors=Math.max(2,Math.floor(b.h/1.2));return <group key={id} position={[b.x,0,b.z]}>
   <RoundedBox args={[b.w,b.h,b.d]} radius={.16} smoothness={3} position={[0,b.h/2,0]}><meshStandardMaterial color={paint} roughness={.86}/></RoundedBox>
   <mesh position={[0,b.h+.12,0]}><boxGeometry args={[b.w*.78,.2,b.d*.78]}/><meshStandardMaterial color="#b7b1a5"/></mesh>
   {Array.from({length:Math.min(floors,7)},(_,f)=><group key={f} position={[0,.85+f*1.05,0]}>{[-1,1].map(side=><mesh key={side} position={[0,0,side*(b.d/2+.015)]}><boxGeometry args={[b.w*.58,.48,.035]}/><meshStandardMaterial color="#8cb5b8" metalness={.18} roughness={.35} emissive="#26464a" emissiveIntensity={.12}/></mesh>)}</group>)}
   <mesh position={[0,.65,b.d/2+.04]}><boxGeometry args={[1.1,1.25,.09]}/><meshStandardMaterial color="#554a3c"/></mesh>
   <Html position={[0,b.h+.55,0]} center distanceFactor={14} pointerEvents="none"><div className="rounded-md border border-white/60 bg-[#172a25]/90 px-2 py-1 text-center text-[8px] font-bold tracking-wide text-white shadow-xl">{b.l.name}</div></Html>
  </group>})}
 </group>;
}
function Trees(){const trees=useMemo(()=>Array.from({length:84},(_,i)=>({x:((i*37)%104)-52,z:((i*61)%104)-52,s:.65+(i%4)*.12})),[]);return <group>{trees.map((t,i)=><group key={i} position={[t.x,0,t.z]}><mesh position={[0,.8*t.s,0]}><cylinderGeometry args={[.12*t.s,.2*t.s,1.6*t.s,6]}/><meshStandardMaterial color="#76583e"/></mesh><mesh position={[0,1.9*t.s,0]}><sphereGeometry args={[.85*t.s,7,5]}/><meshStandardMaterial color={i%3===0?"#39734b":"#4c8550"} flatShading/></mesh></group>)}</group>}

function StreetLife(){
 const stalls=useMemo(()=>Array.from({length:16},(_,i)=>({x:-38+(i%8)*10.5,z:i<8?-10:10,phase:i*.6})),[]);
 return <group>{stalls.map((p,i)=><group key={i} position={[p.x,0,p.z]}>
  <mesh position={[0,1.45,0]}><boxGeometry args={[2.5,.12,1.8]}/><meshStandardMaterial color={i%2?"#b34d32":"#e0b34d"}/></mesh>
  <mesh position={[0,.8,0]}><boxGeometry args={[2.15,1.2,1.5]}/><meshStandardMaterial color="#8b6040"/></mesh>
  {[-.9,.9].map(x=><mesh key={x} position={[x,.65,.62]}><boxGeometry args={[.08,1.3,.08]}/><meshStandardMaterial color="#554632"/></mesh>)}
  <Html position={[0,2,0]} center distanceFactor={17} pointerEvents="none"><div className="rounded bg-[#172a25]/90 px-2 py-1 text-[8px] font-black text-amber-100">{i%3===0?"FRESH FOOD":i%3===1?"PHONE ACCESSORIES":"MARKET STALL"}</div></Html>
 </group>)}</group>;
}

function Waterfront(){return <group position={[48,0,0]}><mesh rotation={[-Math.PI/2,0,0]} position={[0,-.08,0]}><planeGeometry args={[18,112]}/><meshStandardMaterial color="#438c9b" roughness={.3} metalness={.12}/></mesh>{Array.from({length:10},(_,i)=><mesh key={i} position={[0,.04,-48+i*10]}><boxGeometry args={[18,.04,.08]}/><meshStandardMaterial color="#8bc5c7" transparent opacity={.35}/></mesh>)}</group>}
// ---------------------------------------------------------------------------
// Real car models (Quaternius "Realistic Car Pack", CC0). Files live in /public/models/cars/.
// The OBJ files are loaded without their .mtl: materials are re-created by name below so each
// car can be painted in its own body colour. Car front is +Z, which matches the driving code.
// ---------------------------------------------------------------------------
const CARS_DIR="/models/";
type CarFile="NormalCar1"|"NormalCar2"|"SUV"|"SportsCar"|"SportsCar2"|"Taxi";
const CAR_MODELS:CarFile[]=["NormalCar1","NormalCar2","SUV","SportsCar","SportsCar2"];
const BODY_MATERIALS=new Set(["Yellow","Blue","LightBlue","Orange","White"]);
const carMaterialCache=new Map<string,Record<string,THREE.Material>>();
function carMaterials(color:string){
 let set=carMaterialCache.get(color);
 if(!set){
  const body=new THREE.MeshStandardMaterial({color,roughness:.42,metalness:.3});
  set={
   body,
   shade:new THREE.MeshStandardMaterial({color:new THREE.Color(color).multiplyScalar(.62),roughness:.5,metalness:.3}),
   Black:new THREE.MeshStandardMaterial({color:"#121416",roughness:.8}),
   Grey:new THREE.MeshStandardMaterial({color:"#6b7176",roughness:.55,metalness:.35}),
   "Material.007":new THREE.MeshStandardMaterial({color:"#c9ccd0",roughness:.6}),
   Windows:new THREE.MeshStandardMaterial({color:"#1d2c35",roughness:.12,metalness:.5}),
   Headlights:new THREE.MeshStandardMaterial({color:"#fff1c2",emissive:"#ffd98a",emissiveIntensity:.55}),
   TailLights:new THREE.MeshStandardMaterial({color:"#b3201a",emissive:"#8a1410",emissiveIntensity:.5}),
  };
  carMaterialCache.set(color,set);
 }
 return set;
}
function paintCar(model:THREE.Object3D,color:string,file:string){
 const set=carMaterials(color);
 let meshes=0;
 model.traverse(o=>{
  const mesh=o as THREE.Mesh;
  if(!mesh.isMesh)return;
  meshes++;
  const pick=(m:THREE.Material)=>BODY_MATERIALS.has(m.name)?set.body:m.name==="DarkOrange"?set.shade:set[m.name]??set.Grey;
  mesh.material=Array.isArray(mesh.material)?mesh.material.map(pick):pick(mesh.material);
  mesh.castShadow=true;
 });
 // A missing file makes the dev server return an HTML page, which parses to an empty model.
 if(!meshes)throw new Error("Car model is empty or missing: "+file);
}
function CarModel({file,color,scale,lift=-.16}:{file:CarFile;color:string;scale:number;lift?:number}){
 const source=useLoader(OBJLoader,CARS_DIR+file+".obj");
 const model=useMemo(()=>{const copy=source.clone(true);paintCar(copy,color,file);return copy;},[source,color,file]);
 // The model's wheels sit at y=0; Traffic positions each car group .18 above the road.
 return <group position={[0,lift,0]}><primitive object={model} scale={scale}/></group>;
}
function CarBox({kind,color}:{kind:string;color:string}){
 return <><mesh castShadow><boxGeometry args={[kind==="danfo"?2.5:kind==="okada"?1.15:1.55,.72,kind==="danfo"?.95:kind==="okada"?.48:.78]}/><meshStandardMaterial color={color} roughness={.55}/></mesh><mesh position={[0,.22,.405]}><boxGeometry args={[kind==="danfo"?1.65:.9,.24,.025]}/><meshStandardMaterial color="#8db8c1" metalness={.25} roughness={.25}/></mesh><mesh position={[0,-.3,0]}><boxGeometry args={[1.7,.12,.9]}/><meshStandardMaterial color="#202426"/></mesh></>;
}
function Traffic({lite=false}:{lite?:boolean}){
 const cars=useMemo(()=>Array.from({length:28},(_,i)=>({id:i,axis:i%2?"x":"z",lane:i%2?ROAD_LINES[(i*3)%ROAD_LINES.length]:ROAD_LINES[(i*5)%ROAD_LINES.length],offset:i%4<2?1.15:-1.15,start:-52+(i*17)%104,speed:3.2+(i%5)*.65,kind:i%8===0?"danfo":i%5===0?"keke":i%7===0?"okada":"car",color:i%8===0?"#f2c431":i%5===0?"#d9a82d":["#e6e0d3","#c64f37","#416b82","#263a3a"][i%4]})),[]);
 const refs=useRef<(THREE.Group | null)[]>([]);
 useFrame((_,dt)=>cars.forEach((c,i)=>{const g=refs.current[i];if(!g)return;const p=((c.start+performance.now()/1000*c.speed+52)%104)-52;if(c.axis==="x"){g.position.set(p,.18,c.lane+c.offset);g.rotation.y=Math.PI/2;}else{g.position.set(c.lane+c.offset,.18,p);g.rotation.y=0;}}));
 return <group>{cars.map((c,i)=>{
  // danfo -> Taxi model, ordinary cars -> rotating set of models; keke/okada keep the simple box shape.
  const file:CarFile|null=lite?null:c.kind==="danfo"?"Taxi":c.kind==="car"?CAR_MODELS[c.id%CAR_MODELS.length]:null;
  const fallback=<CarBox kind={c.kind} color={c.color}/>;
  return <group key={c.id} ref={el=>{refs.current[i]=el;}}>{file?<GlbBoundary fallback={fallback}><Suspense fallback={fallback}><CarModel file={file} color={c.color} scale={c.kind==="danfo"?.62:.5}/></Suspense></GlbBoundary>:fallback}</group>;
 })}</group>;
}
function Pedestrians(){const people=useMemo(()=>Array.from({length:22},(_,i)=>({x:((i*19)%78)-39,z:((i*31)%78)-39,phase:i*.7,color:["#b36b4b","#263e54","#d2b18c","#536d50"][i%4]})),[]);const refs=useRef<(THREE.Group|null)[]>([]);useFrame(({clock})=>refs.current.forEach((g,i)=>{if(!g)return;const p=people[i];g.position.x=p.x+Math.sin(clock.elapsedTime*.22+p.phase)*.8;g.position.z=p.z+Math.cos(clock.elapsedTime*.2+p.phase)*.8;g.rotation.y=clock.elapsedTime*.2+p.phase;}));return <group>{people.map((p,i)=><group key={i} ref={el=>{refs.current[i]=el;}} position={[p.x,0,p.z]}><mesh position={[0,.72,0]}><capsuleGeometry args={[.2,.65,4,7]}/><meshStandardMaterial color={p.color}/></mesh><mesh position={[0,1.34,0]}><sphereGeometry args={[.19,10,8]}/><meshStandardMaterial color="#754b37"/></mesh></group>)}</group>}
// ---------------------------------------------------------------------------
// Movement: constant-speed walking (animation speed follows the real speed) and vehicle rides.
// ---------------------------------------------------------------------------
const WALK_SPEED=2.4;                                              // world units / second on foot
const RIDE_SPEED:Record<string,number>={danfo:6,uber:9,indrive:8,suv:9};
const RIDE_LOOK:Record<string,{file:CarFile;color:string;scale:number}>={
 danfo:{file:"Taxi",color:"#f2c431",scale:.62},
 uber:{file:"NormalCar1",color:"#1f2933",scale:.5},
 indrive:{file:"SportsCar2",color:"#2e9e5b",scale:.5},
 suv:{file:"SUV",color:"#3b4a5a",scale:.5},
};
const snapRoad=(v:number)=>clamp(Math.round(v/14)*14,-42,42);
function tripPath(start:[number,number],end:[number,number]){
 const[sx,sz]=start,[ex,ez]=end,rx=snapRoad(sx),rz=snapRoad(ez);
 return[new THREE.Vector3(sx,.1,sz),new THREE.Vector3(rx,.1,sz),new THREE.Vector3(rx,.1,rz),new THREE.Vector3(ex,.1,rz),new THREE.Vector3(ex,.1,ez)];
}
/** How long a ride along the city roads takes, used by the map so the player arrives when the vehicle does. */
export function tripSeconds(start:[number,number],end:[number,number],mode:string){
 const path=tripPath(start,end);
 let len=0;for(let i=1;i<path.length;i++)len+=path[i].distanceTo(path[i-1]);
 return len/(RIDE_SPEED[mode]??8);
}
/** Turn smoothly towards an angle instead of snapping. */
function faceAngle(g:THREE.Object3D,target:number,dt:number,rate=10){
 const diff=((target-g.rotation.y+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;
 g.rotation.y+=diff*(1-Math.exp(-rate*dt));
}
function Avatar({start,end,moving,player,animation,rideMode=null}:{start:[number,number];end:[number,number];moving:boolean;player:Player;animation?:string;rideMode?:string|null}){
 const group=useRef<THREE.Group | null>(null),dist=useRef(0),speedRef=useRef(0);
 const[walking,setWalking]=useState(false);
 const path=useMemo(()=>tripPath(start,end),[start[0],start[1],end[0],end[1]]);// eslint-disable-line react-hooks/exhaustive-deps
 const lengths=useMemo(()=>path.slice(1).map((p,i)=>p.distanceTo(path[i])),[path]);
 const total=useMemo(()=>lengths.reduce((a,b)=>a+b,0),[lengths]);
 const look=rideMode?RIDE_LOOK[rideMode]:undefined;
 const riding=moving&&!!look;
 useEffect(()=>{if(moving)dist.current=0;},[moving,end[0],end[1]]);// eslint-disable-line react-hooks/exhaustive-deps
 useFrame((_,dt)=>{
  const g=group.current;if(!g)return;
  if(!moving){g.position.set(end[0],.1,end[1]);speedRef.current=0;if(walking)setWalking(false);return;}
  const v=riding?(RIDE_SPEED[rideMode as string]??8):WALK_SPEED;
  dist.current=Math.min(total,dist.current+v*dt);
  let d=dist.current,i=0;
  while(i<lengths.length-1&&d>lengths[i]){d-=lengths[i];i++;}
  const a=path[i],b=path[Math.min(i+1,path.length-1)];
  g.position.lerpVectors(a,b,Math.min(1,d/Math.max(.001,lengths[i]??.001)));
  const dx=b.x-a.x,dz=b.z-a.z;
  if(Math.hypot(dx,dz)>.001)faceAngle(g,Math.atan2(dx,dz),dt);
  const arrived=dist.current>=total;
  speedRef.current=arrived?0:v;
  const w=!arrived&&!riding;
  if(w!==walking)setWalking(w);
 });
 const ride=look?<CarBox kind="car" color={look.color}/>:null;
 return <group ref={group} position={[start[0],.1,start[1]]}>
  {riding&&look
   ?<GlbBoundary fallback={ride}><Suspense fallback={ride}><CarModel file={look.file} color={look.color} scale={look.scale} lift={-.08}/></Suspense></GlbBoundary>
   :<PlayerAvatar3D url={avatarUrlFor(player.gender)} name={player.display_name||player.username||"You"} animation={walking?"walk":(animation||"idle")} speedRef={speedRef} style={{skin:player.skin_tone,hair:player.hair_style,hairColor:player.hair_color,shirt:player.shirt_color||player.avatar,outfit:player.outfit_style}} scale={.8}/>}
 </group>;
}
function RemotePlayer({player,position,onSelect}:{player:NearbyPlayer;position:[number,number];onSelect?:(p:NearbyPlayer)=>void}){
 const ref=useRef<THREE.Group>(null),speedRef=useRef(0);
 const[walking,setWalking]=useState(false);
 useFrame((_,dt)=>{
  const g=ref.current;if(!g)return;
  const px=g.position.x,pz=g.position.z;
  g.position.x=THREE.MathUtils.damp(g.position.x,position[0],5,dt);
  g.position.z=THREE.MathUtils.damp(g.position.z,position[1],5,dt);
  const dx=g.position.x-px,dz=g.position.z-pz,v=Math.hypot(dx,dz)/Math.max(dt,.001);
  speedRef.current=v;
  if(v>.25)faceAngle(g,Math.atan2(dx,dz),dt);
  const w=v>.25;if(w!==walking)setWalking(w);
 });
 return <group ref={ref} position={[position[0]-2,0,position[1]-2]}><PlayerAvatar3D url={DEFAULT_PLAYER_GLB} name={player.display_name||player.username} style={{skin:player.skin_tone,hair:player.hair_style,hairColor:player.hair_color,shirt:player.shirt_color||player.avatar,outfit:player.outfit_style}} onClick={()=>onSelect?.(player)} animation={walking?"walk":"idle"} speedRef={speedRef} scale={.72}/></group>;
}

// ---------------------------------------------------------------------------
// City NPCs: the same character model as the player, walking along the pavements.
// ---------------------------------------------------------------------------
type Npc={id:number;axis:"x"|"z";lane:number;side:number;from:number;len:number;speed:number;dwell:number;phase:number;hair:string;skin:string;scale:number};
const NPC_HAIR=["black","dark_brown","brown","black","burgundy","dark_brown","black","blonde"];
const NPC_SKIN=["#ffffff","#e2c3a6","#c89d7c","#a97a5a","#8f6446","#f3d9c0"];
const NPC_ROUTES:[("x"|"z"),number,number,number,number][]=[
 // axis, road line, side of the road, start, length
 ["z",0,-3.7,-30,24],["z",28,3.7,-20,30],["z",-28,3.7,10,28],["z",42,-3.7,-10,26],["z",-42,-3.7,-35,26],
 ["x",0,3.7,-36,32],["x",28,-3.7,-10,30],["x",-28,3.7,6,34],["x",42,3.7,-24,28],["x",-42,-3.7,0,30],
];
const NPCS:Npc[]=NPC_ROUTES.map(([axis,lane,side,from,len],i)=>({id:i,axis,lane,side,from,len,speed:1.1+(i%4)*.2,dwell:2+(i%3)*1.5,phase:i*3.7,hair:NPC_HAIR[i%NPC_HAIR.length],skin:NPC_SKIN[i%NPC_SKIN.length],scale:.72+(i%3)*.04}));
function CityPerson({npc}:{npc:Npc}){
 const ref=useRef<THREE.Group>(null),speedRef=useRef(0);
 const[walking,setWalking]=useState(false);
 const walkT=npc.len/npc.speed,cycle=2*(walkT+npc.dwell);
 useFrame(({clock},dt)=>{
  const g=ref.current;if(!g)return;
  const t=(clock.elapsedTime+npc.phase)%cycle;
  let u=0,dir=1,w=true;
  if(t<walkT){u=t/walkT;dir=1;}
  else if(t<walkT+npc.dwell){u=1;dir=1;w=false;}
  else if(t<2*walkT+npc.dwell){u=1-(t-walkT-npc.dwell)/walkT;dir=-1;}
  else{u=0;dir=-1;w=false;}
  const along=npc.from+u*npc.len;
  if(npc.axis==="z")g.position.set(npc.lane+npc.side,0,along);else g.position.set(along,0,npc.lane+npc.side);
  faceAngle(g,npc.axis==="z"?(dir>0?0:Math.PI):(dir>0?Math.PI/2:-Math.PI/2),dt,8);
  speedRef.current=w?npc.speed:0;
  if(w!==walking)setWalking(w);
 });
 return <group ref={ref}><PlayerAvatar3D url={DEFAULT_PLAYER_GLB} name="" animation={walking?"walk":"idle"} speedRef={speedRef} style={{hairColor:npc.hair}} skinTint={npc.skin} scale={npc.scale}/></group>;
}
function CityPeople(){
 return <group>{NPCS.map(n=><GlbBoundary key={n.id} fallback={null}><Suspense fallback={null}><CityPerson npc={n}/></Suspense></GlbBoundary>)}</group>;
}

function Pin({location,selected,onSelect}:{location:Location;selected:boolean;onSelect:(location:Location)=>void}) {
 const [x,z]=locationPoint(location);
 const color=selected?"#f4c451":"#20a879";
 return <group position={[x,0,z]} onClick={(event)=>{event.stopPropagation();onSelect(location);}}>
  <mesh position={[0,.18,0]} castShadow>
   <cylinderGeometry args={[.035,.13,.36,8]}/>
   <meshStandardMaterial color={color} emissive={color} emissiveIntensity={selected?.35:.12}/>
  </mesh>
  <mesh position={[0,.43,0]} castShadow>
   <sphereGeometry args={[selected?.24:.18,12,10]}/>
   <meshStandardMaterial color={color} emissive={color} emissiveIntensity={selected?.45:.18}/>
  </mesh>
  <Html position={[0,.82,0]} center distanceFactor={15} pointerEvents="none">
   <div className={`whitespace-nowrap rounded-md border px-2 py-1 text-[9px] font-extrabold shadow-lg ${selected?"border-amber-300 bg-amber-400 text-[#17231d]":"border-white/40 bg-[#172a25]/90 text-white"}`}>
    {location.name}
   </div>
  </Html>
 </group>;
}

function Board({items}:{items:Billboard[]}) {
 const placements=useMemo(()=>items.map((item,index)=>({
  item,
  x:-39+(index%7)*12.5,
  z:index%2===0?-18:18,
  tone:item.tone||"#d5a642",
 })),[items]);
 if(!placements.length)return null;
 return <group>{placements.map(({item,x,z,tone})=><group key={item.id} position={[x,0,z]}>
  <mesh position={[0,2.5,0]} castShadow><boxGeometry args={[4.8,2.25,.18]}/><meshStandardMaterial color="#25302d" roughness={.7}/></mesh>
  <mesh position={[0,2.5,.105]}><planeGeometry args={[4.5,1.95]}/><meshStandardMaterial color={tone} emissive={tone} emissiveIntensity={.12}/></mesh>
  <Html position={[0,2.5,.2]} center distanceFactor={13} transform>
   <div style={{width:210,textAlign:"center",padding:"9px 12px",background:"#17221e",border:"1px solid rgba(255,255,255,.25)",borderRadius:8,color:"#fff",boxShadow:"0 8px 24px #0008"}}>
    <div style={{fontSize:11,fontWeight:900,letterSpacing:1,color:tone}}>{item.title}</div>
    <div style={{fontSize:9,fontWeight:600,marginTop:4}}>{item.message}</div>
   </div>
  </Html>
  <mesh position={[0,1.05,0]}><cylinderGeometry args={[.09,.13,2.1,6]}/><meshStandardMaterial color="#48504a"/></mesh>
 </group>)}</group>;
}

export function CityScene({locations,player,selected,onSelect,moving,travelTarget,controlsRef,cameraTarget,billboards=[],nearby=[],onPlayerSelect,lite=false,avatarAnimation,rideMode=null}:{locations:Location[];player:Player;selected:Location|null;onSelect:(l:Location)=>void;moving:boolean;travelTarget:[number,number];controlsRef:RefObject<ControlsRef|null>;cameraTarget:[number,number];billboards?:Billboard[];nearby?:NearbyPlayer[];onPlayerSelect?:(p:NearbyPlayer)=>void;lite?:boolean;avatarAnimation?:string;rideMode?:string|null}){
 const current=locations.find(l=>l.id===player.location_id),start=current?locationPoint(current):[0,0] as [number,number];
 return <><color attach="background" args={["#b9cbb6"]}/><fog attach="fog" args={["#b9cbb6",75,145]}/><ambientLight intensity={1.15}/><hemisphereLight args={["#e7f4ff","#71856c",1.15]}/><directionalLight position={[-28,48,22]} intensity={2.1} castShadow={!lite} shadow-mapSize-width={1024} shadow-mapSize-height={1024}/><Roads lite={lite}/><CityBuildings locations={locations} lite={lite}/><Waterfront/>{lite&&<Trees/>}<StreetLife/><Traffic lite={lite}/>{lite?<Pedestrians/>:<CityPeople/>}<Board items={billboards}/>{locations.map(l=><Pin key={String(l.id)} location={l} selected={selected?.id===l.id} onSelect={onSelect}/>)}<Avatar start={start} end={travelTarget} moving={moving} player={player} animation={avatarAnimation} rideMode={rideMode}/>{nearby.filter(p=>p.user_id!==player.id).map((p,i)=>{const[x,z]=start;const angle=i*2.399;const radius=1.3+Math.floor(i/8)*.8;const px=Number.isFinite(Number(p.map_x))?(Number(p.map_x)-50)*.78:x+Math.cos(angle)*radius;const pz=Number.isFinite(Number(p.map_y))?(Number(p.map_y)-50)*.78:z+Math.sin(angle)*radius;return <RemotePlayer key={p.user_id} player={p} position={[px,pz]} onSelect={onPlayerSelect}/>;})}</>;
}
