import { shiftOf } from "@/components/world/islands";
import { MC_K } from "@/components/world/michaelCityMap";
import { cityOfLocation } from "@/lib/city";
import { CityEditorLayer } from "@/components/world/CityEditorLayer";
import { myAvatarUrl, npcAvatarUrl } from "@/lib/characters";
import { Html, OrbitControls, Line } from "@react-three/drei";
import { useNav, fmtDist } from "@/lib/nav";
import { shotReq } from "@/lib/shot";
import { applyWeather, weatherAt, type Weather } from "@/lib/weather";
import { RainFx, StormFlash, DustFx } from "@/components/world/WeatherFx";
import { VIL_BRIDGE } from "@/components/world/village";
import { VillageCrowd } from "@/components/world/VillageCrowd";
import { VillageSigns } from "@/components/world/VillageSigns";
import { useEmote, stopEmote } from "@/lib/emote";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { Component, Suspense, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { nearestOnPoly } from "@/components/world/geom";
import type { Location, Player } from "@/lib/game";
import type { Billboard, NearbyPlayer } from "@/lib/lagosHustle";
import { ACTOR, ActorScaleCtx } from "@/lib/worldScale";
import { PlayerAvatar3D, lookExtras, DEFAULT_PLAYER_GLB, avatarUrlFor } from "@/components/game/PlayerAvatar3D";
import {
 EDGES, LANDMARKS, MONUMENTS, PLOTS, RAIL, WALK_SPEED, WATER_Y, WORLD, anchorFor, hash, layoutLocations, locationPoint, ridePlan,
 sidewalkLine, tripSeconds, walkable, anchorOfPoint, canStand, surfaceY, type Edge, type Vec,
} from "@/components/world/worldData";
import { skyNow, type Sky } from "@/lib/dayNight";
import { gradeColors } from "@/components/world/grade";
import { SkyDome, Sea as WaterSea } from "@/components/world/SkyDome";
import { sampleRemote } from "@/lib/liveWorld";
import { combat, combatAnim, combatLocked, tickCombat, useCombat, jumpOffset, rollSpeed, tickStamina, crashCar, repairCar } from "@/lib/combat";
import { serverNow } from "@/lib/serverClock";
import { makeTraffic, type Car } from "@/components/world/traffic";
import { polyAt, rnd } from "@/components/world/geom";
import { playerPos, moveInput, camOrbit, camPref, resetOrbit, attachOrbitDrag } from "@/components/world/playerPos";
import { loadSettings } from "@/lib/phoneApps";
import { buildMichaelCityGeo, michaelLotCars } from "@/components/world/michaelCityGeo";
import { useActiveCar } from "@/lib/garage";
import { GlbModel } from "@/components/world/GlbModel";
import { MichaelBillboards, VolcanoFx, IslandWeather, IslandTents, MichaelTowerLights, MichaelMarketCrowd, MichaelGlbBuildings, VillageHouses } from "@/components/world/MichaelExtras";
import { MichaelNameSigns } from "@/components/world/MichaelNameSigns";
import { RoundaboutExtras } from "@/components/world/RoundaboutExtras";
import { AmbulanceResponse } from "@/components/world/AmbulanceResponse";
import { GovernmentExtras } from "@/components/world/GovernmentExtras";
import { EstateNameSign } from "@/components/world/EstateNameSign";
import { UniversityExtras } from "@/components/world/UniversityExtras";
import { CourtExtras } from "@/components/world/CourtExtras";
import { PoliceExtras } from "@/components/world/PoliceExtras";
import { CasinoExtras } from "@/components/world/CasinoExtras";
import { OasisTowerSign } from "@/components/world/OasisTowerSign";
import { AirportExtras } from "@/components/world/AirportExtras";
import { PollingExtras } from "@/components/world/PollingExtras";
import { CivicComplexExtras } from "@/components/world/CivicComplexExtras";
import { MarketExtras } from "@/components/world/MarketExtras";
import { EfAddons } from "@/components/world/EfAddons";
import { WB_SHIFTS } from "@/components/world/villageClone";
import { DistantHills } from "@/components/world/DistantHills";
import { useSmooth } from "@/lib/perfTier";
import { CityRelief } from "@/components/world/CityRelief";
import { StadiumExtras } from "@/components/world/StadiumExtras";
import { OasisExtras } from "@/components/world/OasisExtras";
import { GovProjectsExtras } from "@/components/world/GovProjectsExtras";
import { XmasTower, XmasFences, XmasStreetSnow, Inst, Bulbs, type It, type P } from "@/components/world/ChristmasExtras";
import { Snow, ChristmasDecor as MichaelChristmas } from "@/components/world/ChristmasLayer";
import { snowSky } from "@/lib/dayNight";
import { signalFor, michaelDeckAt, michaelCanStand, michaelTerrain, michaelSurfaceY, michaelGroundY, michaelRidePlan, michaelWorldPoint, getMichaelLandmark, MICHAEL_ROADS, MC_ROADS, michaelJunctions, michaelRoadClearance, michaelJunctionCorners, michaelEstateHomes, michaelStarterHomes } from "@/components/world/michaelCityLayout";

export { locationPoint, tripSeconds };
export type ControlsRef = ComponentRef<typeof OrbitControls>;

const PAVE=.14;      // height of the pavement above the ground
const pick=<T,>(arr:[T,...T[]],seed:number)=>arr[seed%arr.length]!;


class GlbBoundary extends Component<{fallback:ReactNode;children:ReactNode},{failed:boolean}>{
 override state={failed:false};
 static getDerivedStateFromError(){return{failed:true};}
 override componentDidCatch(error:Error){console.warn("3D model failed to load; using generated geometry instead.",error);}
 override render(){return this.state.failed?this.props.fallback:this.props.children;}
}

// ---------------------------------------------------------------------------
// Real car models (Quaternius "Realistic Car Pack", CC0). The OBJ files live in /public/models/.
// They are loaded without their .mtl: materials are re-created by name below so each car can be
// painted in its own body colour. Car front is +Z, which matches the driving code.
// ---------------------------------------------------------------------------
const CARS_DIR="/models/";
type CarFile="NormalCar1"|"NormalCar2"|"SUV"|"SportsCar"|"SportsCar2"|"Taxi";
const CAR_MODELS:CarFile[]=["NormalCar1","NormalCar2","SUV","SportsCar","SportsCar2"];
const BODY_MATERIALS=new Set(["Yellow","Blue","LightBlue","Orange","White"]);
const carMaterialCache=new Map<string,Record<string,THREE.Material>>();
import { editorCanStand } from "@/lib/editGeo";
const ZERO_Y=()=>0;
function carMaterials(color:string){
 let set=carMaterialCache.get(color);
 if(!set){
  const body=new THREE.MeshPhysicalMaterial({color,roughness:.28,metalness:.55,clearcoat:1,clearcoatRoughness:.12});
  set={
   body,
   shade:new THREE.MeshPhysicalMaterial({color:new THREE.Color(color).multiplyScalar(.6),roughness:.4,metalness:.45,clearcoat:.6}),
   Black:new THREE.MeshStandardMaterial({color:"#0c0d0f",roughness:.9}),
   Grey:new THREE.MeshStandardMaterial({color:"#8a9096",roughness:.3,metalness:.85}),
   "Material.007":new THREE.MeshStandardMaterial({color:"#c9ccd0",roughness:.6}),
   Windows:new THREE.MeshPhysicalMaterial({color:"#16232b",roughness:.05,metalness:.7,clearcoat:1,clearcoatRoughness:.05}),
   Headlights:new THREE.MeshStandardMaterial({color:"#fff7dc",emissive:"#ffe3a0",emissiveIntensity:.9}),
   TailLights:new THREE.MeshStandardMaterial({color:"#d0261d",emissive:"#a8140d",emissiveIntensity:.8}),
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
  const pickMat=(m:THREE.Material)=>(BODY_MATERIALS.has(m.name)?set["body"]:m.name==="DarkOrange"?set["shade"]:set[m.name]??set["Grey"])??m;
  mesh.material=Array.isArray(mesh.material)?mesh.material.map(pickMat):pickMat(mesh.material);
  mesh.castShadow=true;
 });
 // A missing file makes the dev server return an HTML page, which parses to an empty model.
 if(!meshes)throw new Error("Car model is empty or missing: "+file);
}
function CarModel({file,color,scale}:{file:CarFile;color:string;scale:number}){
 const source=useLoader(OBJLoader,CARS_DIR+file+".obj");
 const model=useMemo(()=>{const copy=source.clone(true);paintCar(copy,color,file);return copy;},[source,color,file]);
 return <primitive object={model} scale={scale}/>;
}
function CarBox({kind,color}:{kind:string;color:string}){
 return <group position={[0,.55,0]} scale={1.5}><mesh castShadow><boxGeometry args={[kind==="danfo"?.95:kind==="okada"?.48:.78,.72,kind==="danfo"?2.5:kind==="okada"?1.15:1.55]}/><meshStandardMaterial color={color} roughness={.55}/></mesh><mesh position={[0,.22,0]}><boxGeometry args={[kind==="danfo"?.97:.8,.24,kind==="danfo"?1.65:.9]}/><meshStandardMaterial color="#8db8c1" metalness={.25} roughness={.25}/></mesh></group>;
}
function Vehicle({kind,file,color,scale}:{kind:string;file:CarFile|null;color:string;scale:number}){
 const fallback=<CarBox kind={kind} color={color}/>;
 return file?<GlbBoundary fallback={fallback}><Suspense fallback={fallback}><CarModel file={file} color={color} scale={scale}/></Suspense></GlbBoundary>:fallback;
}

/** Turn smoothly towards an angle instead of snapping. */
function faceAngle(g:THREE.Object3D,target:number,dt:number,rate=10){
 const diff=((target-g.rotation.y+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;
 g.rotation.y+=diff*(1-Math.exp(-rate*dt));
}
const RIDE_LOOK:Record<string,{file:CarFile|null;color:string;scale:number}>={
 bike:{file:null,color:"#e0702a",scale:1},
 danfo:{file:"Taxi",color:"#f7c21b",scale:.95},
 uber:{file:"Taxi",color:"#e9b923",scale:.95},
 indrive:{file:"SportsCar2",color:"#1fae63",scale:.9},
 suv:{file:"SUV",color:"#243247",scale:.95},
};

function Helicopter(){
 const rotor=useRef<THREE.Group>(null),tail=useRef<THREE.Group>(null);
 useFrame((_,dt)=>{if(rotor.current)rotor.current.rotation.y+=dt*28;if(tail.current)tail.current.rotation.x+=dt*30;});
 return <group position={[0,5,0]}>
  <mesh position={[0,.9,0]} castShadow><boxGeometry args={[1.5,1.4,3]}/><meshStandardMaterial color="#d93a2f"/></mesh>
  <mesh position={[0,1,1.3]}><boxGeometry args={[1.3,.9,.8]}/><meshStandardMaterial color="#9fd3f0" metalness={.4} roughness={.2}/></mesh>
  <mesh position={[0,1.1,-2.6]}><boxGeometry args={[.3,.3,3]}/><meshStandardMaterial color="#d93a2f"/></mesh>
  <mesh position={[0,1.5,-3.9]}><boxGeometry args={[.1,1,.5]}/><meshStandardMaterial color="#d93a2f"/></mesh>
  <mesh position={[0,1.75,0]}><cylinderGeometry args={[.1,.1,.4,8]}/><meshStandardMaterial color="#333"/></mesh>
  <group ref={rotor} position={[0,2,0]}><mesh><boxGeometry args={[6.5,.05,.28]}/><meshStandardMaterial color="#222"/></mesh><mesh rotation={[0,Math.PI/2,0]}><boxGeometry args={[6.5,.05,.28]}/><meshStandardMaterial color="#222"/></mesh></group>
  <group ref={tail} position={[.2,1.5,-3.9]}><mesh><boxGeometry args={[.05,1,.15]}/><meshStandardMaterial color="#222"/></mesh></group>
  <mesh position={[.7,-.1,0]}><boxGeometry args={[.1,.1,2.6]}/><meshStandardMaterial color="#222"/></mesh>
  <mesh position={[-.7,-.1,0]}><boxGeometry args={[.1,.1,2.6]}/><meshStandardMaterial color="#222"/></mesh>
 </group>;
}
function RoofBoard({item,x,z,y}:{item:Billboard;x:number;z:number;y:number}){
 const tone=item.tone||"#d5a642";
 const face=(rot:number)=><group rotation={[0,rot,0]}>
  <mesh position={[0,1.5,.12]}><planeGeometry args={[4.6,2]}/><meshStandardMaterial color={tone} emissive={tone} emissiveIntensity={.14}/></mesh>
  <Html position={[0,1.5,.2]} center distanceFactor={13} transform pointerEvents="none">
   <div style={{width:210,textAlign:"center",padding:"9px 12px",background:"#17221e",border:"1px solid rgba(255,255,255,.25)",borderRadius:8,color:"#fff",boxShadow:"0 8px 24px #0008"}}>
    <div style={{fontSize:11,fontWeight:900,letterSpacing:1,color:tone}}>{item.title}</div>
    <div style={{fontSize:9,fontWeight:600,marginTop:4}}>{item.message}</div>
   </div>
  </Html>
 </group>;
 return <group position={[x,y,z]}>
  <mesh position={[0,1.5,0]} castShadow><boxGeometry args={[4.9,2.3,.18]}/><meshStandardMaterial color="#25302d" roughness={.7}/></mesh>
  {face(0)}{face(Math.PI)}
  {[-1.6,1.6].map(s=><mesh key={s} position={[s,.4,0]}><boxGeometry args={[.14,.9,.14]}/><meshStandardMaterial color="#48504a"/></mesh>)}
 </group>;
}

// ---------------------------------------------------------------------------
// The static world: terrain, roads, buildings, landmarks, trees. Built once as chunked, merged meshes
// (see world/geo.ts); each chunk is culled and shadow-culled on its own.
// ---------------------------------------------------------------------------
const worldMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:0,side:THREE.DoubleSide});
/** Surface detail for the flat-coloured city: a world-space grain (coarse + fine) plus faint horizontal courses on walls, so concrete, plaster
 *  and tarmac are no longer one flat colour. No texture files. Fades out with distance, off in Lite mode, and removes itself if the shader fails. */
const detailU={value:1};
let detailOk=true;
worldMat.onBeforeCompile=sh=>{
 if(!detailOk)return;
 sh.uniforms.uDetail=detailU;
 sh.vertexShader=sh.vertexShader
  .replace("#include <common>","#include <common>\nvarying vec3 vWP;\nvarying vec3 vWN;")
  .replace("#include <begin_vertex>","#include <begin_vertex>\nvWP=(modelMatrix*vec4(transformed,1.0)).xyz;\nvWN=normalize(mat3(modelMatrix)*normal);");
 sh.fragmentShader=sh.fragmentShader
  .replace("#include <common>",`#include <common>
varying vec3 vWP;
varying vec3 vWN;
uniform float uDetail;
float dh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float dn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(dh(i),dh(i+vec2(1.0,0.0)),f.x),mix(dh(i+vec2(0.0,1.0)),dh(i+vec2(1.0,1.0)),f.x),f.y);}`)
  .replace("#include <color_fragment>",`#include <color_fragment>
if(uDetail>0.5){
 float fade=1.0-smoothstep(70.0,240.0,length(vViewPosition));
 if(fade>0.01){
  vec3 an=abs(vWN);an/=(an.x+an.y+an.z+1e-4);
  float g1=dn(vWP.xz*0.9)*an.y+dn(vWP.zy*0.9)*an.x+dn(vWP.xy*0.9)*an.z;
  float g2=dn(vWP.xz*7.0)*an.y+dn(vWP.zy*7.0)*an.x+dn(vWP.xy*7.0)*an.z;
  float course=smoothstep(0.93,1.0,fract(vWP.y*1.6))*(1.0-an.y);
  float k=1.0+fade*((g1-0.5)*0.22+(g2-0.5)*0.16-course*0.07);
  diffuseColor.rgb*=k;
 }
}`);
};

function ChristmasTree({position}:{position:[number,number,number]}){
 return <group position={position} scale={1.15}>
  <mesh position={[0,.42,0]}><cylinderGeometry args={[.12,.18,.8,7]}/><meshStandardMaterial color="#68452d"/></mesh>
  {[0,1,2].map(n=><mesh key={n} position={[0,.9+n*.52,0]}><coneGeometry args={[1.05-n*.2,1.25,9]}/><meshStandardMaterial color="#087448" roughness={.8}/></mesh>)}
   {Array.from({length:15},(_,i)=>{const y=.65+(i%5)*.42,a=i*2.4,r=.78-(i%5)*.12;return <mesh key={i} position={[Math.cos(a)*r,y,Math.sin(a)*r]}><sphereGeometry args={[.09,8,8]}/><meshStandardMaterial color={["#e7bd45","#c52d35","#f4f1df","#4b78bd"][i%4] ?? "#f4f1df"} emissive="#6b481c" emissiveIntensity={.25}/></mesh>;})}
  <pointLight position={[0,2.1,0]} color="#f5d78a" intensity={.7} distance={5}/>
 </group>;
}
function ChristmasDecor({locations,cityId}:{locations:Location[];cityId:string}){
 const picks=useMemo(()=>locations.filter(l=>/roundabout|market|stadium|airport|government|city hall|university|beach|transit|seaport|social|club|park/i.test(String(l.name))).slice(0,14),[locations]);
 return <group>{picks.map(l=>{const[x,z]=locationPoint(l);const y=cityId==="michael_city"?michaelSurfaceY(x,z):surfaceY(x,z);return <ChristmasTree key={String(l.id)} position={[x,y,z]}/>;})}</group>;
}

function StaticWorld({lite,cityId}:{lite:boolean;cityId:string}){
 const meshes=useMemo(()=> buildMichaelCityGeo().map(c=>{
  const g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.BufferAttribute(c.pos,3));
  g.setAttribute("normal",new THREE.BufferAttribute(c.nor,3));
  g.setAttribute("color",new THREE.BufferAttribute(gradeColors(c.pos,c.nor,c.col),3));
  g.computeBoundingSphere();
  return{key:c.key,g};
 }),[cityId]);
 useEffect(()=>()=>meshes.forEach(m=>m.g.dispose()),[meshes]);
 const gl=useThree(st=>st.gl);
 useEffect(()=>{detailU.value=lite?0:1;},[lite]);
 useEffect(()=>{
  const prev=gl.debug.onShaderError;
  gl.debug.onShaderError=(...a)=>{if(detailOk){detailOk=false;worldMat.needsUpdate=true;console.warn("City surface detail disabled (shader error).");}else prev?.(...a);};
  return()=>{gl.debug.onShaderError=prev;};
 },[gl]);
 const refs=useRef<(THREE.Mesh|null)[]>([]),tick=useRef(0);
 // distance culling: chunks that are fully inside the fog (beyond its far plane) are not drawn at all
 useFrame(({camera,scene})=>{
  if(++tick.current%6)return;
  const far=(scene.fog as THREE.Fog|null)?.far??600,lim=Math.max(far,160)*1.02;
  for(let i=0;i<meshes.length;i++){const m=refs.current[i],bs=meshes[i]!.g.boundingSphere;if(!m||!bs)continue;m.visible=camera.position.distanceTo(bs.center)-bs.radius<lim;}
 });
 return <group>{meshes.map((m,i)=><mesh key={m.key} ref={el=>{refs.current[i]=el;}} geometry={m.g} material={worldMat} castShadow={!lite} receiveShadow={!lite}/>)}</group>;
}
/** Sun light that follows the camera focus so the shadow map stays sharp wherever you are. */
function Sun({focus,lite,sky}:{focus:RefObject<THREE.Vector3>;lite:boolean;sky:Sky}){
 const light=useRef<THREE.DirectionalLight>(null);
 useFrame(()=>{
  const l=light.current;if(!l)return;const f=focus.current;
  l.position.set(f.x+sky.sunDir[0],f.y+sky.sunDir[1],f.z+sky.sunDir[2]);l.target.position.set(f.x,f.y,f.z);l.target.updateMatrixWorld();
 });
 return <directionalLight ref={light} intensity={sky.sun} color={sky.sunColor} castShadow={!lite} shadow-mapSize-width={lite?512:768} shadow-mapSize-height={lite?512:768} shadow-camera-left={-70} shadow-camera-right={70} shadow-camera-top={70} shadow-camera-bottom={-70} shadow-camera-near={1} shadow-camera-far={190} shadow-bias={-.0005}/>;
}

// ---------------------------------------------------------------------------
// Train on the rail line, refinery flare, hawkers
// ---------------------------------------------------------------------------
function Train(){
 const ref=useRef<THREE.Group>(null);
 const parts=useMemo(()=>Array.from({length:5},(_,i)=>({i,len:i===0?9:8.2})),[]);
 useFrame(({clock})=>{
  const g=ref.current;if(!g)return;
  const L=RAIL.len,sp=11,cycle=2*(L-80),t=(clock.elapsedTime*sp)%cycle,s=t<cycle/2?40+t:40+cycle-t,dir=t<cycle/2?1:-1;
  g.children.forEach((c,i)=>{
   const a=polyAt(RAIL,s-dir*i*9.4);
   c.position.set(a.x,.3,a.z);c.rotation.y=Math.atan2(a.tx,a.tz)+(dir<0?Math.PI:0);
  });
 });
 return <group ref={ref}>{parts.map(p=><group key={p.i}>
  <mesh position={[0,1.5,0]} castShadow><boxGeometry args={[2.8,3,p.len]}/><meshStandardMaterial color={p.i===0?"#2f6b46":"#d9d6c8"} roughness={.6}/></mesh>
  <mesh position={[0,2.1,0]}><boxGeometry args={[2.85,.8,p.len-.8]}/><meshStandardMaterial color="#27333a" roughness={.2}/></mesh>
  <mesh position={[0,3.1,0]}><boxGeometry args={[2.6,.2,p.len]}/><meshStandardMaterial color="#6a6f72"/></mesh>
 </group>)}</group>;
}
function Flare(){
 const l=LANDMARKS.find(q=>q.id==="refinery")!;
 const ref=useRef<THREE.Mesh>(null);
 useFrame(({clock})=>{const m=ref.current;if(m){const s=1+Math.sin(clock.elapsedTime*13)*.18+Math.sin(clock.elapsedTime*7.3)*.12;m.scale.set(s,s*1.3,s);}});
 return <group position={[l.x-20,40,l.z-22]}>
  <mesh ref={ref} position={[0,1.4,0]}><coneGeometry args={[.9,3,7]}/><meshBasicMaterial color="#ff9a2b"/></mesh>
  <pointLight color="#ff9a3c" intensity={12} distance={26}/>
 </group>;
}

// ---------------------------------------------------------------------------
// Traffic on the graph + hawkers selling between the cars on the jammed roads
// ---------------------------------------------------------------------------

/** Every client simulates traffic from the same wall clock in fixed steps, restarting every CYCLE seconds, so everybody sees the same cars in the same places. */
const TRAFFIC_CYCLE=300,TRAFFIC_STEP=1/15;
/** Driving NPC cars are switched off (they cost frames and the owner asked for them gone); parked cars stay. */
const NPC_TRAFFIC=false;
function useSharedTraffic(reset:()=>void,step:(dt:number,T:number)=>void){
 const st=useRef({cyc:-1,t:0});
 return (maxSteps:number)=>{
  const now=serverNow()/1000,cyc=Math.floor(now/TRAFFIC_CYCLE),ct=now-cyc*TRAFFIC_CYCLE,S=st.current;
  if(S.cyc!==cyc){S.cyc=cyc;S.t=0;reset();}
  let n=0;
  while(S.t+TRAFFIC_STEP<=ct&&n<maxSteps){S.t+=TRAFFIC_STEP;step(TRAFFIC_STEP,cyc*TRAFFIC_CYCLE+S.t);n++;}
  if(n>=maxSteps)S.t=Math.max(S.t,ct-TRAFFIC_STEP*2);              // fell too far behind (tab was hidden): jump ahead instead of racing
  return ct-S.t;                                                    // how far past the last step we are, for smooth extrapolation
 };
}
function Traffic({lite=false}:{lite?:boolean}){
 const simRef=useRef(makeTraffic(lite?16:34)),[sim,setSim]=useState(simRef.current);
 const refs=useRef<Record<number,THREE.Group|null>>({});
 const advance=useSharedTraffic(()=>{simRef.current=makeTraffic(lite?16:34);setSim(simRef.current);},(dt,T)=>simRef.current.step(dt,T));
 useFrame(()=>{
  advance(1200);
  for(const c of simRef.current.cars){const g=refs.current[c.id];if(!g)continue;const p=simRef.current.pose(c);g.position.set(p.x,p.y,p.z);g.rotation.y=p.yaw;}
 });
 const fileOf=(c:Car):CarFile|null=>lite?null:c.kind==="danfo"?"Taxi":c.kind==="suv"?"SUV":c.kind==="car"?CAR_MODELS[c.id%CAR_MODELS.length]??null:null;
 return <group>{sim.cars.map(c=><group key={c.id} scale={ACTOR} ref={el=>{refs.current[c.id]=el;}}>{c.kind==="danfo"?<GlbBoundary fallback={<Vehicle kind={c.kind} file={fileOf(c)} color={c.color} scale={.95}/>}><Suspense fallback={null}><GlbModel url="/models/vehicles/bus.glb" fit={{z:8}} shadows={false}/></Suspense></GlbBoundary>:<Vehicle kind={c.kind} file={fileOf(c)} color={c.color} scale={.9}/>}</group>)}</group>;
}
const NPC_HAIR=["black","dark_brown","brown","black","burgundy","dark_brown","black","blonde"] as [string,...string[]];
const NPC_SKIN=["#8f6446","#c89d7c","#a97a5a","#754b37","#6b4430","#a97a5a"] as [string,...string[]];
const NPC_TOPS=["#c0392b","#2c6fbb","#e8e1d0","#2f8f5b","#f2b632","#6b3fa0","#1f2933","#d6568b","#e07b39","#3f7f8c"] as [string,...string[]];
const NPC_BOTTOMS=["#2b3445","#3a3a37","#5a4535","#1f2a44","#46505c","#6a5a3a"] as [string,...string[]];
const NPC_SHOES=["#1c1b1a","#f2f2f2","#5a3b25","#2c3e66"] as [string,...string[]];
type Walker={id:number;edge:Edge;side:1|-1;s0:number;span:number;speed:number;phase:number;pause:number;hair:string;skin:string;top:string;bottom:string;shoes:string;scale:number;hawker:boolean;gender:"male"|"female"};
const WALKERS:Walker[]=(()=>{
 const out:Walker[]=[];
 const side=EDGES.filter(e=>e.sidewalk&&e.poly.len>30&&e.kind!=="flyover");
 const jam=EDGES.filter(e=>e.jam&&e.poly.len>30);
 for(let i=0;i<16;i++){
  const e=side[(i*5+2)%side.length];if(!e)continue;
  out.push({id:i,edge:e,side:i%2?1:-1,s0:e.trimA+4+(hash("w"+i)%100)/100*Math.max(1,e.poly.len-e.trimA-e.trimB-30),span:24,speed:1.1+(i%4)*.18,phase:i*3.1,pause:3+i%4,hair:pick(NPC_HAIR,i),skin:pick(NPC_SKIN,i+2),top:pick(NPC_TOPS,i*3+1),bottom:pick(NPC_BOTTOMS,i*5+2),shoes:pick(NPC_SHOES,i*2),scale:.74+(i%3)*.04,hawker:false,gender:i%2===0?"female":"male"});
 }
 for(let i=0;i<6&&jam.length;i++){
  const e=jam[i%jam.length];if(!e)continue;
  out.push({id:100+i,edge:e,side:i%2?1:-1,s0:e.trimA+6+i*6,span:14,speed:.9,phase:i*2.3,pause:2,hair:"black",skin:pick(NPC_SKIN,i+1),top:pick(["#f2b632","#2f8f5b","#c0392b","#2c6fbb"],i),bottom:"#2b3445",shoes:"#1c1b1a",scale:.76,hawker:true,gender:i%2===0?"female":"male"});
 }
 return out;
})();
type EdgeWalker={id?:number;edge:Edge;side:1|-1;s0:number;span:number;speed:number;phase:number;pause:number;hawker?:boolean};
/** Shared edge-following walk: drifts along a road's pavement (kerb for hawkers, verge on dirt lanes), pausing at each end. */
function useEdgeWalker(w:EdgeWalker){
 const ref=useRef<THREE.Group>(null),speedRef=useRef(0);
 const[walking,setWalking]=useState(false);
 useFrame(({clock},dt)=>{
  const g=ref.current;if(!g)return;
  const e=w.edge,usable=Math.max(4,e.poly.len-e.trimA-e.trimB-10),span=Math.min(w.span,usable);
  const move=span/(w.speed*ACTOR),cycle=move+w.pause;
  const t=clock.elapsedTime+w.phase,n=Math.floor(t/cycle),c=t-n*cycle,moving=c<move;
  const u=moving?c/move:1,fwd=n%2===0,s=w.s0+(fwd?u:1-u)*span;
  const sc=Math.min(Math.max(s,e.trimA+3),e.poly.len-e.trimB-3),a=polyAt(e.poly,sc);
  const nx=-a.tz,nz=a.tx;
  const off=w.hawker?e.width/2-.2:e.kind==="dirt"?e.width/2+.9:sidewalkLine(e),y=w.hawker?.04:PAVE;
  g.position.set(a.x+nx*w.side*off,y,a.z+nz*w.side*off);
  faceAngle(g,Math.atan2(a.tx*(fwd?1:-1),a.tz*(fwd?1:-1)),dt,8);
  const sp=moving?w.speed:0;speedRef.current=sp;if(moving!==walking)setWalking(moving);
 });
 return{ref,speedRef,walking};
}
function WalkerFigure({w,simple=false}:{w:Walker;simple?:boolean}){
 const{ref,speedRef,walking}=useEdgeWalker(w);
 return <group ref={ref}>{w.hawker&&<group position={[0,1.5,.1]}><mesh castShadow><boxGeometry args={[.9,.12,.6]}/><meshStandardMaterial color="#e8e1d0"/></mesh>{[-.3,0,.3].map(x=><mesh key={x} position={[x,.2,0]}><boxGeometry args={[.22,.3,.3]}/><meshStandardMaterial color={x?"#c0392b":"#2f8f5b"}/></mesh>)}</group>}
  {simple
  ?<><mesh position={[0,.72,0]}><capsuleGeometry args={[.2,.65,4,7]}/><meshStandardMaterial color={w.top}/></mesh><mesh position={[0,1.34,0]}><sphereGeometry args={[.19,10,8]}/><meshStandardMaterial color="#754b37"/></mesh>{w.gender==="female"&&<><mesh position={[0,1.28,-.08]}><sphereGeometry args={[.2,8,6]}/><meshStandardMaterial color={w.hair}/></mesh><mesh position={[-.17,1.25,0]}><capsuleGeometry args={[.05,.3,4,6]}/><meshStandardMaterial color={w.hair}/></mesh><mesh position={[.17,1.25,0]}><capsuleGeometry args={[.05,.3,4,6]}/><meshStandardMaterial color={w.hair}/></mesh></>}</>
   :<PlayerAvatar3D url={npcAvatarUrl(String(w.top)+String(w.skin),w.gender)} gender={w.gender} name="" animation={walking?"walk":"idle"} speedRef={speedRef} style={{hairColor:w.hair}} skinTint={w.skin} clothes={{top:w.top,bottom:w.bottom,shoes:w.shoes}} scale={w.scale}/>}
 </group>;
}
function People({lite}:{lite:boolean}){
 return <group>{(lite?WALKERS.slice(0,14):WALKERS).map(w=><GlbBoundary key={w.id} fallback={<WalkerFigure w={w} simple/>}><Suspense fallback={null}><WalkerFigure w={w}/></Suspense></GlbBoundary>)}</group>;
}

// ---------------------------------------------------------------------------
// Villagers: procedurally dressed figures going about the village lanes —
// wrappers, head ties, baskets and bundles, elders with walking sticks.
// ---------------------------------------------------------------------------
type Villager=EdgeWalker&{id:number;skin:string;wrap:string;top:string;load:"basket"|"bundle"|"none";elder:boolean;gender:"male"|"female";hair:string};
const V_SKIN=["#754b37","#8f6446","#6b4430","#a97a5a","#8a5a3f"] as [string,...string[]];
const V_WRAP=["#c0392b","#2f8f5b","#f2b632","#6b3fa0","#e07b39","#3f7f8c","#d6568b","#2c6fbb"] as [string,...string[]];
const V_TOP=["#e8e1d0","#f2d8a8","#2f8f5b","#c0392b","#f7f3e6","#d9b36a"] as [string,...string[]];
const VILLAGERS:Villager[]=(()=>{
 const out:Villager[]=[];
 const lanes=EDGES.filter(e=>e.kind==="dirt"&&e.poly.len>18&&LANDMARKS.some(l=>l.kind==="village"&&nearestOnPoly(e.poly,l.x,l.z).d<l.r+34));
 for(let i=0;i<18&&lanes.length;i++){
  const e=lanes[i%lanes.length];if(!e)continue;const span=Math.min(30,Math.max(6,e.poly.len-e.trimA-e.trimB-12));
  out.push({id:500+i,edge:e,side:i%2?1:-1,s0:e.trimA+3+rnd("vg"+i)%1*span,span,speed:.65+(i%4)*.14,phase:i*2.7,pause:4+(i%5)*3,skin:pick(V_SKIN,i),wrap:pick(V_WRAP,i*3+1),top:pick(V_TOP,i*2),load:i%3===0?"basket":i%3===1?"bundle":"none",elder:i%4===0,gender:i%2===0?"female":"male",hair:pick(["#171513","#38251d","#5a3325"],i)});
 }
 return out;
})();
function VillagerFigure({v}:{v:Villager}){
 const{ref}=useEdgeWalker(v);
 const h=v.elder?.92:1;
 return <group ref={ref}>
  <mesh castShadow position={[0,.72*h,0]}><coneGeometry args={[.4,1,8,1,true]}/><meshStandardMaterial color={v.wrap} side={THREE.DoubleSide} roughness={.9}/></mesh>
  <mesh position={[0,1.26*h,0]}><capsuleGeometry args={[.16,.48,4,8]}/><meshStandardMaterial color={v.top}/></mesh>
  <mesh position={[0,1.64*h,0]}><sphereGeometry args={[.155,10,8]}/><meshStandardMaterial color={v.skin}/></mesh>
  {v.gender==="female"&&<><mesh position={[0,1.53*h,-.08]}><sphereGeometry args={[.18,9,7]}/><meshStandardMaterial color={v.hair}/></mesh><mesh position={[-.14,1.53*h,0]}><capsuleGeometry args={[.055,.3,4,7]}/><meshStandardMaterial color={v.hair}/></mesh><mesh position={[.14,1.53*h,0]}><capsuleGeometry args={[.055,.3,4,7]}/><meshStandardMaterial color={v.hair}/></mesh></>}
  <mesh position={[0,1.76*h,0]}><cylinderGeometry args={[.185,.19,.13,8]}/><meshStandardMaterial color="#1c1b1a"/></mesh>
  <mesh position={[.04,1.86*h,0]}><sphereGeometry args={[.07,6,5]}/><meshStandardMaterial color={v.wrap}/></mesh>
  {v.elder&&<mesh position={[0,1.6*h,.42]}><boxGeometry args={[.05,.9,.05]}/><meshStandardMaterial color="#6a5438"/></mesh>}
  {v.load==="basket"&&<mesh position={[0,2*h,0]}><cylinderGeometry args={[.24,.17,.26,8]}/><meshStandardMaterial color="#8a5a30"/></mesh>}
  {v.load==="bundle"&&<mesh position={[0,1.96*h,0]}><boxGeometry args={[.42,.22,.3]}/><meshStandardMaterial color="#d9c9a8"/></mesh>}
 </group>;
}
function Villagers(){
 return <group>{VILLAGERS.map(v=><VillagerFigure key={"v"+v.id} v={v}/>)}</group>;
}

// ---------------------------------------------------------------------------
// Location labels and pins
// ---------------------------------------------------------------------------
/** Pulsing ground ring + bobbing arrow marking an enterable door. */
function EnterGlyph({selected}:{selected:boolean}){
 const arrow=useRef<THREE.Group>(null),ring=useRef<THREE.Mesh>(null);
 useFrame(({clock})=>{const t=clock.elapsedTime;if(arrow.current)arrow.current.position.y=2.5+Math.sin(t*3)*.25;if(ring.current){const k=1+((t*.9)%1)*.5;ring.current.scale.set(k,k,1);(ring.current.material as THREE.MeshBasicMaterial).opacity=.85-((t*.9)%1)*.7;}});
 const c=selected?"#ffffff":"#f4c451";
 return <>
  <mesh ref={ring} position={[0,.06,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.9,1.15,32]}/><meshBasicMaterial color={c} transparent opacity={.8} depthWrite={false}/></mesh>
  <mesh position={[0,.05,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.85,24]}/><meshBasicMaterial color="#f4c451" transparent opacity={.28} depthWrite={false}/></mesh>
  <group ref={arrow} position={[0,2.5,0]}><mesh rotation={[Math.PI,0,0]}><coneGeometry args={[.45,.8,4]}/><meshStandardMaterial color={c} emissive="#f4c451" emissiveIntensity={.9}/></mesh><mesh position={[0,.7,0]}><boxGeometry args={[.22,.6,.22]}/><meshStandardMaterial color={c} emissive="#f4c451" emissiveIntensity={.9}/></mesh>
   <Html position={[0,1.45,0]} center distanceFactor={16} pointerEvents="none" zIndexRange={[9,0]}><div className="rounded bg-[#f4c451] px-1.5 py-[1px] text-[7px] font-black tracking-widest text-[#17231d] shadow whitespace-nowrap">ENTER</div></Html></group>
 </>;
}
function Pin({location,selected,onSelect}:{location:Location;selected:boolean;onSelect:(location:Location)=>void}) {
 const a=anchorFor(location),[x,z]=a.door;
 const color=selected?"#f4c451":"#20a879";
 const{camera}=useThree();const[lab,setLab]=useState(true);const[near,setNear]=useState(false);const lt=useRef(0);
 // DOM labels are expensive: only show them for pins near the camera
 useFrame(({clock})=>{if(clock.elapsedTime-lt.current<.6)return;lt.current=clock.elapsedTime;const dx=camera.position.x-x,dz=camera.position.z-z,on=selected||dx*dx+dz*dz<170*170,nr=selected||dx*dx+dz*dz<55*55;if(on!==lab)setLab(on);if(nr!==near)setNear(nr);});
 const michael=String(location.city_id??"")==="michael_city"?getMichaelLandmark(String(location.slug??"")):undefined;
 const h=michael?Math.max(6,michael.height*2.5):a.landmark?(a.landmark.kind==="stadium"?16:a.landmark.kind==="airport"?20:a.landmark.kind==="refinery"?24:10):(a.plot?a.plot.floors*2.4+1.6:6);
 return <group position={[x,PAVE,z]} onClick={(event)=>{event.stopPropagation();onSelect(location);}}>
  <mesh position={[0,.18,0]} castShadow><cylinderGeometry args={[.035,.13,.36,8]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={selected?.35:.12}/></mesh>
  <mesh position={[0,.43,0]} castShadow><sphereGeometry args={[selected?.24:.18,12,10]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={selected?.45:.18}/></mesh>
  {near&&<EnterGlyph selected={selected}/>}
  {selected&&<mesh position={[0,.02,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.5,.62,28]}/><meshBasicMaterial color="#f4c451"/></mesh>}
  {lab&&<Html position={[0,h,0]} center distanceFactor={22} pointerEvents="none" zIndexRange={[10,0]}><div className={"rounded-md border px-2 py-1 text-center text-[8px] font-bold tracking-wide shadow-xl whitespace-nowrap "+(selected?"border-amber-300 bg-amber-400 text-[#17231d]":"border-white/60 bg-[#172a25]/90 text-white")}>{location.name}</div></Html>}
 </group>;
}
/** Landmarks without a game location still get a name in the world. */
function LandmarkSigns(){
 const tower=MONUMENTS[0];
 return <>{LANDMARKS.filter(l=>l.kind!=="monument"&&l.kind!=="beach"&&l.kind!=="gas").map(l=>
  <Html key={l.id} position={[l.x,l.kind==="village"?7:l.kind==="stadium"?22:l.kind==="refinery"?30:14,l.z]} center distanceFactor={34} pointerEvents="none" zIndexRange={[5,0]}><div className="rounded bg-black/55 px-2 py-0.5 text-[8px] font-semibold text-white/90 whitespace-nowrap">{l.name}</div></Html>)}
  {tower&&<Html position={[tower.x,40,tower.z]} center distanceFactor={34} pointerEvents="none" zIndexRange={[5,0]}><div className="rounded bg-black/55 px-2 py-0.5 text-[8px] font-semibold text-amber-200 whitespace-nowrap">Unity Tower</div></Html>}</>;
}
// ---------------------------------------------------------------------------------------------
// Oasis City traffic: cars drive on the right along the real road network, turn onto connecting
// roads at junctions, keep a safe distance and stop at red lights. 4-way signals run a 28 s cycle.
// ---------------------------------------------------------------------------------------------
type TRoute={pts:[number,number][];len:number[];total:number;a:number;b:number;w:number;id?:string};
function useMichaelRoadNet(){
 return useMemo(()=>{
  const routes:TRoute[]=[];
  MC_ROADS.forEach(r=>{
   if(r.kind==="pier")return;
   const len=[0];for(let i=1;i<r.pts.length;i++)len.push(len[i-1]!+Math.hypot(r.pts[i]![0]-r.pts[i-1]![0],r.pts[i]![1]-r.pts[i-1]![1]));
   if(len[len.length-1]!<18)return;
   routes.push({pts:r.pts,len,total:len[len.length-1]!,a:r.a,b:r.b,w:r.w,id:r.id});
  });
  const byNode=new Map<number,number[]>();
  routes.forEach((r,i)=>{for(const n of [r.a,r.b]){(byNode.get(n)??byNode.set(n,[]).get(n)!).push(i);}});
  const junctions=michaelJunctions();
  const jOf=new Map<number,number>();junctions.forEach((j,i)=>jOf.set(j.node,i));
  const dirsAt=(node:number,x:number,z:number)=>(byNode.get(node)??[]).map(ri=>{const r=routes[ri]!,atA=r.a===node,p=atA?r.pts[Math.min(2,r.pts.length-1)]!:r.pts[Math.max(0,r.pts.length-3)]!;return Math.atan2(p[1]-z,p[0]-x);});
  return{routes,byNode,junctions,jOf,dirsAt};
 },[]);
}
/** A simple seated rider/driver figure for vehicles that came without one. */
function Rider({x,y,z,shirt,helmet}:{x:number;y:number;z:number;shirt:string;helmet?:boolean}){
 return <group position={[x,y,z]}>
  <mesh position={[0,.32,0]} castShadow><boxGeometry args={[.46,.62,.28]}/><meshStandardMaterial color={shirt} roughness={.8}/></mesh>
  <mesh position={[0,.78,.02]} castShadow><sphereGeometry args={[.17,10,8]}/><meshStandardMaterial color={helmet?"#d8d8d8":"#7a4a2c"} roughness={.7}/></mesh>
  {helmet&&<mesh position={[0,.74,.12]}><boxGeometry args={[.26,.1,.1]}/><meshStandardMaterial color="#111" roughness={.3}/></mesh>}
  <mesh position={[-.18,.0,.22]} rotation={[-1.2,0,0]} castShadow><boxGeometry args={[.14,.5,.14]}/><meshStandardMaterial color="#2a3550"/></mesh>
  <mesh position={[.18,.0,.22]} rotation={[-1.2,0,0]} castShadow><boxGeometry args={[.14,.5,.14]}/><meshStandardMaterial color="#2a3550"/></mesh>
  <mesh position={[-.3,.35,.25]} rotation={[-1.1,0,0]}><boxGeometry args={[.11,.5,.11]}/><meshStandardMaterial color={shirt}/></mesh>
  <mesh position={[.3,.35,.25]} rotation={[-1.1,0,0]}><boxGeometry args={[.11,.5,.11]}/><meshStandardMaterial color={shirt}/></mesh>
 </group>;
}
function sampleRoute(r:TRoute,d:number,dir:1|-1){
 const s=dir===1?d:r.total-d;let k=1;while(k<r.len.length-1&&r.len[k]!<s)k++;
 const a=r.pts[k-1]!,b=r.pts[k]!,span=(r.len[k]!-r.len[k-1]!)||1,t=Math.max(0,Math.min(1,(s-r.len[k-1]!)/span));
 let hx=(b[0]-a[0])*dir,hz=(b[1]-a[1])*dir;const hl=Math.hypot(hx,hz)||1;hx/=hl;hz/=hl;
 const off=Math.min(2.1,r.w*.26);
 return{x:a[0]+(b[0]-a[0])*t-hz*off,z:a[1]+(b[1]-a[1])*t+hx*off,hx,hz};
}
type TVeh={kind:"obj"|"glb";file?:CarFile;url?:string;len:number;flip?:boolean;speed:number};
const GLB_VEHICLES:Record<string,TVeh>={
 police:{kind:"glb",url:"/models/vehicles/police.glb",len:4.6,speed:1.25},
 jeep:{kind:"glb",url:"/models/vehicles/jeep.glb",len:4.5,speed:1},
 convertible:{kind:"glb",url:"/models/vehicles/convertible.glb",len:4.7,speed:1.1},
 bus:{kind:"glb",url:"/models/vehicles/bus.glb",len:11,speed:.8},
 moto:{kind:"glb",url:"/models/vehicles/motorcycle.glb",len:2.1,flip:true,speed:1.2},
};
/** Which vehicle car number i is: a mix of the original Oasis cars and the imported cars, buses and bikes. */
const VEH_MIX=["taxi","car","moto","suv","bus","car","taxi","moto","jeep","car","bus","convertible","moto","car","taxi","bus","suv","moto","police","car","jeep","moto","taxi","bus","convertible","car"];
function vehOf(i:number,lite:boolean):TVeh&{name:string}{
 const name=VEH_MIX[i%VEH_MIX.length]!;
 if(lite&&name==="bus")return{name:"car",kind:"obj",file:CAR_MODELS[i%CAR_MODELS.length]??null as any,len:4.4,speed:1};
 const g=GLB_VEHICLES[name];if(g)return{name,...g};
 const file:CarFile|undefined=name==="taxi"?"Taxi":name==="suv"?"SUV":CAR_MODELS[i%CAR_MODELS.length];
 return{name,kind:"obj",...(file?{file}:{}),len:4.4,speed:1};
}
/** Scan gates: cars stop in front of the gate, are scanned for 6 s under the gantry light, then drive on. */
export const SCAN_GATES=[{id:0,name:"Border",x:VIL_BRIDGE.x,z:VIL_BRIDGE.checkpointZ},{id:1,name:"University",x:-296+shiftOf([-410,205])[0],z:205*MC_K},{id:2,name:"Government House",x:-134.7*MC_K,z:326+shiftOf([-134.7,405])[1]}];
export const SCAN_SECONDS=6;
/** gate id -> a car is being scanned right now (written by the traffic simulation, read by the gantry lights) */
export const gateBusy:boolean[]=[false,false,false];
function MichaelTraffic({lite}:{lite:boolean}){
 const net=useMichaelRoadNet();
 const N0=lite?20:48,EXTRA=lite?6:15,N=N0+EXTRA;                       // the last EXTRA cars live on the bridge and village roads
 const villageRoutes=useMemo(()=>net.routes.map((r,i)=>(r.id??"").startsWith("vil-")?i:-1).filter(i=>i>=0),[net]);
 const makeCars=()=>Array.from({length:N},(_,i)=>{
  const route=i>=N0&&villageRoutes.length?villageRoutes[(i-N0)*5%villageRoutes.length]!:(i*37)%net.routes.length,r=net.routes[route]!;
  const vh=vehOf(i,lite);return{route,dir:(i%2?1:-1) as 1|-1,d:(i*53.3)%r.total,v:0,n:0,len:vh.len,vmax:(6.5+(i%5)*1.1)*vh.speed,color:pick(["#c8281e","#f1f3f4","#1d4f8f","#e6b422","#1f8a5b","#16191c","#8a5a3c","#7b1f3a","#5f6b75","#e8651a","#2b7f9e","#b9bfc4"],i*5+(i>>2)),scan:0,pass:-1};
 });
 const cars=useRef(makeCars()).current;
 const refs=useRef<Array<THREE.Group|null>>([]);
 const[near,setNear]=useState<Set<number>>(()=>new Set());
 const nearRef=useRef(near),acc=useRef(0);
 const stepAll=(dt:number,T:number)=>{
  gateBusy[0]=gateBusy[1]=gateBusy[2]=false;
  cars.forEach((c,i)=>{
   const r=net.routes[c.route]!;
   let target=c.vmax;
   const gap=r.total-c.d,endNode=c.dir===1?r.b:r.a,j=net.jOf.get(endNode);
   if(j!==undefined&&gap<14&&gap>.5){
    const sm=sampleRoute(r,Math.max(0,r.total-3),c.dir);
    const ns=Math.abs(sm.hz)>Math.abs(sm.hx),L=signalFor(ns,T+j*5.3);
    if(L==="r"||(L==="y"&&gap>6))target=Math.min(target,Math.max(0,(gap-3.2)*1.3));
   }
   // scan gates: stop in front of the gate, wait for the scan, then pass
   const gp=sampleRoute(r,Math.min(c.d,r.total),c.dir);
   for(const G of SCAN_GATES){
    const dx=G.x-gp.x,dz=G.z-gp.z,dist=Math.hypot(dx,dz);
    if(dist>32){if(c.pass===G.id)c.pass=-1;continue;}
    if(c.pass===G.id||dist>24||dist<.5)continue;
    if((dx*gp.hx+dz*gp.hz)/dist<.5)continue;                       // not driving towards this gate
    target=Math.min(target,Math.max(0,(dist-5.5)*1.2));
    if(dist<7.5&&c.v<.5){gateBusy[G.id]=true;c.scan+=dt;if(c.scan>=SCAN_SECONDS){c.pass=G.id;c.scan=0;}}
   }
   // keep a safe distance from the car in front (same road, same direction)
   for(let k=0;k<cars.length;k++){if(k===i)continue;const o=cars[k]!;if(o.route!==c.route||o.dir!==c.dir||o.d<=c.d)continue;const g=o.d-c.d;const need=c.len/2+o.len/2+2.4;if(g<need+6)target=Math.min(target,Math.max(0,(g-need)*1.4));}
   c.v+=Math.max(-10*dt,Math.min(3.2*dt,target-c.v));
   c.d+=c.v*dt;
   if(c.d>=r.total){
    // arrive at the junction: pick a connecting road (or turn around at a dead end)
    const options=(net.byNode.get(endNode)??[]).filter(x=>x!==c.route);
    const nr=options.length?options[Math.floor(rnd(i+":"+(c.n++))*options.length)%options.length]!:c.route;
    const n=net.routes[nr]!;
    c.dir=options.length?(n.a===endNode?1:-1):(c.dir===1?-1:1);
    c.route=nr;c.d=0;c.scan=0;
   }
  });
 };
 const advance=useSharedTraffic(()=>{const fresh=makeCars();fresh.forEach((f,i)=>Object.assign(cars[i]!,f));},stepAll);
 useFrame((_,dt)=>{
  const ahead=advance(600),px=playerPos.x,pz=playerPos.z;
  cars.forEach((c,i)=>{
   const g=refs.current[i];if(!g)return;
   const rr=net.routes[c.route]!,sp=sampleRoute(rr,Math.min(c.d+c.v*ahead,rr.total),c.dir);
   g.position.set(sp.x,michaelSurfaceY(sp.x,sp.z)+.12,sp.z);g.rotation.y=Math.atan2(sp.hx,sp.hz);
  });
  // only cars within ~230 m are mounted (each is a full model): the rest still drive, unseen
  acc.current+=dt;
  if(acc.current>.6){acc.current=0;const ns=new Set<number>();cars.forEach((c,i)=>{const g=refs.current[i];if(g&&Math.hypot(g.position.x-px,g.position.z-pz)<230)ns.add(i);});
   const o=nearRef.current;let same=ns.size===o.size;if(same)for(const k of ns)if(!o.has(k)){same=false;break;}
   if(!same){nearRef.current=ns;setNear(ns);}}
 });
 return <>{cars.map((car,i)=>{
  const v=vehOf(i,lite);
  return <group key={i} scale={ACTOR} ref={el=>{refs.current[i]=el;}}>{!near.has(i)?null:v.kind==="glb"?
   <GlbBoundary fallback={<CarBox kind="car" color={car.color}/>}><Suspense fallback={<CarBox kind="car" color={car.color}/>}><><GlbModel url={v.url!} fit={{z:v.len}} flip={!!v.flip} shadows={false}/>{v.name==="moto"&&<Rider x={0} y={.5} z={-.15} shirt={pick(["#d94b3d","#274f70","#d4ad48","#4d805b"],i)} helmet/>}{v.name==="jeep"&&<Rider x={.38} y={.55} z={.25} shirt={pick(["#e1e4e4","#274f70","#8a5a3c"],i)}/>}</></Suspense></GlbBoundary>
   :<Vehicle kind={v.name==="taxi"?"danfo":v.name==="suv"?"suv":"car"} file={lite?null:v.file??null} color={v.name==="taxi"?"#f2c431":car.color} scale={v.name==="taxi"?.95:.9}/>}</group>;})}</>;
}
/** Scanner gantries over the border, University and Government House gates. Red while a car is being scanned, green otherwise. */
function ScanGantries({lite}:{lite:boolean}){
 const defs=useMemo(()=>[{...SCAN_GATES[0]!,span:20,along:"z" as const},{...SCAN_GATES[1]!,span:11,along:"x" as const},{...SCAN_GATES[2]!,span:11,along:"z" as const}],[]);
 const bars=useRef<Array<THREE.MeshBasicMaterial|null>>([]),beams=useRef<Array<THREE.Mesh|null>>([]),lamps=useRef<Array<THREE.MeshBasicMaterial|null>>([]);
 const[near,setNear]=useState(true),acc=useRef(0);
 useFrame(({clock},dt)=>{
  acc.current+=dt;if(acc.current>1){acc.current=0;const n=defs.some(g=>Math.hypot(g.x-playerPos.x,g.z-playerPos.z)<260);if(n!==near)setNear(n);}
  const t=clock.elapsedTime;
  defs.forEach((g,i)=>{
   const busy=!!gateBusy[g.id],m=bars.current[i],b=beams.current[i],l=lamps.current[i];
   const blink=busy?(Math.floor(t*3)%2?1:.35):1;
   if(m)m.color.set(busy?"#ff2d2d":"#2bff7a").multiplyScalar(blink);
   if(l)l.color.set(busy?"#ff2d2d":"#2bff7a").multiplyScalar(blink);
   if(b){b.visible=busy;const w=g.span/2-1;if(g.along==="z")b.position.x=Math.sin(t*4)*w;else b.position.z=Math.sin(t*4)*w;}
  });
 });
 if(!near)return null;
 return <>{defs.map((g,i)=>{
  const z=g.along==="z",h=6.2;
  return <group key={g.id} position={[g.x,0,g.z]} rotation={[0,z?0:Math.PI/2,0]}>
   {[-1,1].map(s=><mesh key={s} position={[s*g.span/2,h/2,0]}><boxGeometry args={[.5,h,.5]}/><meshStandardMaterial color="#3b4048"/></mesh>)}
   <mesh position={[0,h,0]}><boxGeometry args={[g.span+.8,.7,.8]}/><meshStandardMaterial color="#2b3037"/></mesh>
   <mesh position={[0,h-.42,0]}><boxGeometry args={[g.span-.6,.14,.3]}/><meshBasicMaterial ref={el=>{bars.current[i]=el;}} color="#2bff7a"/></mesh>
   {[-1,1].map(s=><mesh key={"l"+s} position={[s*(g.span/2-1.2),h+.65,0]}><sphereGeometry args={[.32,10,8]}/><meshBasicMaterial ref={el=>{if(s===1)lamps.current[i]=el;}} color="#2bff7a"/></mesh>)}
   <mesh ref={el=>{beams.current[i]=el;}} position={[0,h/2-.3,0]} visible={false}><boxGeometry args={[.18,h-.9,.9]}/><meshBasicMaterial color="#ff6a5a" transparent opacity={.55}/></mesh>
   <Html position={[0,h+1.5,0]} center distanceFactor={22} style={{pointerEvents:"none"}}><div style={{font:"800 13px system-ui",color:"#fff",background:"rgba(10,18,15,.8)",padding:"2px 9px",borderRadius:8,whiteSpace:"nowrap"}}>{g.name==="Border"?"OASIS CITY VILLAGE BORDER":g.name.toUpperCase()+" GATE"} · SCAN</div></Html>
  </group>;})}</>;
}
/** Cars parked on the driveways of the Estates and the Residential Area, using the same imported vehicles as the traffic. */
const LOT_CAR_IDX=[1,3,5,8,9,11,13,16,17,19,20,22],PARK_IDX=[1,2,3,4,5,8,12,13,16,17],PARK_COLORS=["#d9d9d4","#2f4f7a","#c0392b","#555a5f","#d4ad48","#2e6a4f","#e8e2d2","#7a2e3a"];
function MichaelParkedCars({lite,focus}:{lite:boolean;focus:RefObject<THREE.Vector3>}){
 const spots=useMemo(()=>{
  const out:{x:number;z:number;yaw:number;k:number}[]=[];
  michaelEstateHomes().forEach((h,i)=>{if(i%5===2)return;out.push({x:h.x+h.face*6.5,z:h.z+5.35,yaw:h.face===1?Math.PI/2:-Math.PI/2,k:i});});
  michaelStarterHomes().forEach((h,i)=>{if(i%3===1)return;const north=h.yaw===0;out.push({x:h.x+4.6,z:h.z+(north?1:-1)*5.6,yaw:north?0:Math.PI,k:i+7});});
  // cars in every building's car park: the imported car models instead of boxes
  michaelLotCars().forEach((c,i)=>{out.push({x:c.x,z:c.z,yaw:c.yaw,k:i+13,body:c.body} as any);});
  return out;
 },[]);
 // only cars near the player are mounted (each one is a full imported model): keeps the open world smooth
 const[near,setNear]=useState<Set<number>>(()=>new Set());
 const lastT=useRef(-9);
 useFrame(({clock})=>{
  const t=clock.elapsedTime;if(t-lastT.current<.7)return;lastT.current=t;
  const f=focus.current,R=lite?70:110,R2=R*R,ns=new Set<number>();
  spots.forEach((s,n)=>{const dx=s.x-f.x,dz=s.z-f.z;if(dx*dx+dz*dz<R2)ns.add(n);});
  setNear(old=>{if(old.size===ns.size){let same=true;for(const n of ns)if(!old.has(n)){same=false;break;}if(same)return old;}return ns;});
 });
 return <>{spots.map((s,n)=>{
  if(!near.has(n))return null;
  const v=vehOf((s as any).body?LOT_CAR_IDX[s.k%LOT_CAR_IDX.length]!:PARK_IDX[s.k%PARK_IDX.length]!,lite),col=(s as any).body??PARK_COLORS[(s.k*3+1)%PARK_COLORS.length]!;
  return <group key={n} scale={ACTOR} position={[s.x,michaelSurfaceY(s.x,s.z)+.1,s.z]} rotation={[0,s.yaw+((s as any).body?0:n%2?Math.PI:0),0]}>{v.kind==="glb"?
   <GlbBoundary fallback={<CarBox kind="car" color={col}/>}><Suspense fallback={<CarBox kind="car" color={col}/>}><GlbModel url={v.url!} fit={{z:v.len}} flip={!!v.flip} shadows={false}/></Suspense></GlbBoundary>
   :<Vehicle kind={v.name==="taxi"?"danfo":v.name==="suv"?"suv":"car"} file={lite?null:v.file??null} color={col} scale={.9}/>}</group>;})}</>;
}
/** Red / amber / green signal heads at every junction, in step with the cars' stop logic. */
function MichaelSignals({lite}:{lite:boolean}){
 const net=useMichaelRoadNet();
 const heads=useMemo(()=>{
  const out:{x:number;z:number;ns:boolean;j:number;yaw:number}[]=[];
  const rb=michaelWorldPoint(808/15.36,431/10.24);
  net.junctions.forEach((j,i)=>{
   const dirs=net.dirsAt(j.node,j.x,j.z);
   if(dirs.length<3||Math.hypot(j.x-rb[0],(j.z-rb[1])/1.129)<40)return; // no signals on or beside the roundabout
   const cs=michaelJunctionCorners(j.x,j.z,dirs);
   // one signal pole on two opposite corners only
   cs.forEach((c,k)=>{if(k%2===0)out.push({x:c.x,z:c.z,ns:c.ns,j:i,yaw:Math.atan2(c.x-j.x,c.z-j.z)});});
  });
  return out;
 },[net]);
 const poles=useRef<THREE.InstancedMesh>(null),housing=useRef<THREE.InstancedMesh>(null),red=useRef<THREE.InstancedMesh>(null),amb=useRef<THREE.InstancedMesh>(null),grn=useRef<THREE.InstancedMesh>(null);
 const last=useRef(-1);
 useEffect(()=>{
  const d=new THREE.Object3D();
  heads.forEach((h,i)=>{
   const y=michaelSurfaceY(h.x,h.z),sn=Math.sin(h.yaw),cs=Math.cos(h.yaw);
   d.rotation.set(0,0,0);d.position.set(h.x,y+2.6,h.z);d.updateMatrix();poles.current?.setMatrixAt(i,d.matrix);
   d.rotation.set(0,h.yaw,0);d.position.set(h.x+sn*.0,y+5.3,h.z+cs*.0);d.updateMatrix();housing.current?.setMatrixAt(i,d.matrix);
   [[red,.52],[amb,0],[grn,-.52]].forEach(([r,dy])=>{const m=(r as any).current as THREE.InstancedMesh|null;if(!m)return;d.position.set(h.x+sn*.24,y+5.3+(dy as number),h.z+cs*.24);d.updateMatrix();m.setMatrixAt(i,d.matrix);});
  });
  [poles,housing,red,amb,grn].forEach(r=>{if(r.current)r.current.instanceMatrix.needsUpdate=true;});
  last.current=-1;
 },[heads]);
 const lit=useMemo(()=>({r:new THREE.Color("#ff2a1f"),y:new THREE.Color("#ffb81c"),g:new THREE.Color("#22e46b"),dr:new THREE.Color("#3a0d0b"),dy:new THREE.Color("#3a2a08"),dg:new THREE.Color("#07301a")}),[]);
 useFrame(({clock})=>{
  const T=clock.elapsedTime,tick=Math.floor(T*2);if(tick===last.current)return;last.current=tick;
  heads.forEach((h,i)=>{
   const st=signalFor(h.ns,T+h.j*5.3);
   red.current?.setColorAt(i,st==="r"?lit.r:lit.dr);amb.current?.setColorAt(i,st==="y"?lit.y:lit.dy);grn.current?.setColorAt(i,st==="g"?lit.g:lit.dg);
  });
  [red,amb,grn].forEach(r=>{if(r.current?.instanceColor)r.current.instanceColor.needsUpdate=true;});
 });
 if(lite&&heads.length>120)return null;
 const n=heads.length;
 return <>
  <instancedMesh frustumCulled={false} ref={poles} args={[undefined,undefined,n]}><cylinderGeometry args={[.08,.11,5.2,8]}/><meshStandardMaterial color="#4a4f55" metalness={.4} roughness={.5}/></instancedMesh>
  <instancedMesh frustumCulled={false} ref={housing} args={[undefined,undefined,n]}><boxGeometry args={[.5,1.65,.4]}/><meshStandardMaterial color="#17191c" roughness={.6}/></instancedMesh>
  <instancedMesh frustumCulled={false} ref={red} args={[undefined,undefined,n]}><sphereGeometry args={[.17,10,8]}/><meshBasicMaterial color="#ffffff"/></instancedMesh>
  <instancedMesh frustumCulled={false} ref={amb} args={[undefined,undefined,n]}><sphereGeometry args={[.17,10,8]}/><meshBasicMaterial color="#ffffff"/></instancedMesh>
  <instancedMesh frustumCulled={false} ref={grn} args={[undefined,undefined,n]}><sphereGeometry args={[.17,10,8]}/><meshBasicMaterial color="#ffffff"/></instancedMesh>
 </>;
}
/** Street lamps along the roads. After dark (Lagos time) the heads glow, each throws a pool of light on the road and the nearest few cast real light. */
function MichaelStreetLights({night,lite}:{night:number;lite:boolean}){
 const spots=useMemo(()=>{
  const out:{x:number;z:number;y:number}[]=[];
  MC_ROADS.forEach(r=>{
   if(r.kind==="pier"||r.kind==="street"&&r.w<5||r.id.startsWith("vil-road"))return;
   let acc=10;const gap=lite?60:34;let side=1;
   for(let i=1;i<r.pts.length;i++){
    const a=r.pts[i-1]!,b=r.pts[i]!,seg=Math.hypot(b[0]-a[0],b[1]-a[1]);if(seg<1e-3)continue;
    const hx=(b[0]-a[0])/seg,hz=(b[1]-a[1])/seg,off=r.w/2+(r.kind==="bridge"?-.5:1.5);
    while(acc<seg){const t=acc/seg;side=-side;const x=a[0]+(b[0]-a[0])*t-hz*off*side,z=a[1]+(b[1]-a[1])*t+hx*off*side;
     if(r.kind==="bridge"||michaelRoadClearance(x,z)>.5)out.push({x,z,y:r.kind==="bridge"?.5:.04});acc+=gap;}
    acc-=seg;
   }
  });
  return out;
 },[lite]);
 const posts=useRef<THREE.InstancedMesh>(null),heads=useRef<THREE.InstancedMesh>(null),pools=useRef<THREE.InstancedMesh>(null);
 const poolMat=useRef<THREE.MeshBasicMaterial>(null),headMat=useRef<THREE.MeshStandardMaterial>(null);
 const real=useRef<Array<THREE.PointLight|null>>([]),nextPick=useRef(0);
 const NREAL=lite?3:6;
 useEffect(()=>{
  const d=new THREE.Object3D();
  spots.forEach((s,i)=>{
   d.rotation.set(0,0,0);d.scale.set(1,1,1);
   d.position.set(s.x,s.y+2.6,s.z);d.updateMatrix();posts.current?.setMatrixAt(i,d.matrix);
   d.position.set(s.x,s.y+5.35,s.z);d.updateMatrix();heads.current?.setMatrixAt(i,d.matrix);
   d.rotation.set(-Math.PI/2,0,0);d.position.set(s.x,s.y+.09,s.z);d.updateMatrix();pools.current?.setMatrixAt(i,d.matrix);
  });
  [posts,heads,pools].forEach(r=>{if(r.current)r.current.instanceMatrix.needsUpdate=true;});
 },[spots]);
 useFrame(({clock})=>{
  if(headMat.current)headMat.current.emissiveIntensity=night*3.6;
  if(poolMat.current)poolMat.current.opacity=night*.42;
  if(pools.current)pools.current.visible=night>.03;
  if(night<.15){real.current.forEach(l=>{if(l)l.intensity=0;});return;}
  if(clock.elapsedTime<nextPick.current)return;nextPick.current=clock.elapsedTime+.4;
  const px=playerPos.x,pz=playerPos.z,best:{i:number;d:number}[]=[];
  spots.forEach((s,i)=>{const d=(s.x-px)**2+(s.z-pz)**2;if(best.length<NREAL||d<best[best.length-1]!.d){best.push({i,d});best.sort((a,b)=>a.d-b.d);if(best.length>NREAL)best.pop();}});
  real.current.forEach((l,k)=>{const b=best[k];if(!l||!b)return;const s=spots[b.i]!;l.position.set(s.x,s.y+5.2,s.z);l.intensity=night*22;});
 });
 return <>
  <instancedMesh frustumCulled={false} ref={posts} args={[undefined,undefined,spots.length]}><cylinderGeometry args={[.07,.1,5.2,6]}/><meshStandardMaterial color="#454b52"/></instancedMesh>
  <instancedMesh frustumCulled={false} ref={heads} args={[undefined,undefined,spots.length]}><sphereGeometry args={[.36,8,6]}/><meshStandardMaterial ref={headMat} color="#f4ead2" emissive="#ffcf8a" emissiveIntensity={0} toneMapped={false}/></instancedMesh>
  <instancedMesh frustumCulled={false} ref={pools} args={[undefined,undefined,spots.length]}><circleGeometry args={[7.5,18]}/><meshBasicMaterial ref={poolMat} color="#ffcf80" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false}/></instancedMesh>
  {Array.from({length:NREAL},(_,k)=><pointLight key={k} ref={el=>{real.current[k]=el;}} color="#ffd9a0" intensity={0} distance={26} decay={1.6}/>)}
 </>;
}
/** Trees and palms planted along the roadsides (grass only, never inside buildings), instanced. */
const RBC=michaelWorldPoint(808/15.36,431/10.24);
function MichaelRoadsideTrees({lite,xmas=false,night=0}:{lite:boolean;xmas?:boolean;night?:number}){
 const spots=useMemo(()=>{
  const out:{x:number;z:number;s:number;palm:boolean}[]=[];let n=0;
  MC_ROADS.forEach(r=>{
   if(r.kind==="pier")return;
   let acc=6;const gap=lite?170:110;
   for(let i=1;i<r.pts.length;i++){
    const a=r.pts[i-1]!,b=r.pts[i]!,seg=Math.hypot(b[0]-a[0],b[1]-a[1]);if(seg<1e-3)continue;
    const hx=(b[0]-a[0])/seg,hz=(b[1]-a[1])/seg,off=r.w/2+3.2;
    while(acc<seg){
     const t=acc/seg,j=(Math.sin(n*12.9898)*43758.5453)%1,x=a[0]+(b[0]-a[0])*t+hz*off,z=a[1]+(b[1]-a[1])*t-hx*off;n++;
     if(Math.hypot(x-RBC[0],(z-RBC[1])/1.129)>64&&michaelTerrain(x,z)===1&&!(x>-500&&x<-296&&z>-90&&z<95)&&!(x>-132&&x<-54&&z>162&&z<210)&&michaelRoadClearance(x,z)>2.6&&michaelCanStand(x,z,1.6))out.push({x,z,s:.8+Math.abs(j)*.6,palm:n%3===0});
     acc+=gap*(.85+Math.abs(j)*.3);
    }
    acc-=seg;
   }
  });
  return out;
 },[lite]);
 const trunks=useRef<THREE.InstancedMesh>(null),crowns=useRef<THREE.InstancedMesh>(null),crowns2=useRef<THREE.InstancedMesh>(null);
 useEffect(()=>{
  const d=new THREE.Object3D();
  spots.forEach((s,i)=>{
   d.rotation.set(0,i,0);d.scale.setScalar(s.s);d.position.set(s.x,1.5*s.s,s.z);d.updateMatrix();trunks.current?.setMatrixAt(i,d.matrix);
   d.position.set(s.x,(s.palm?4.2:3.2)*s.s,s.z);d.scale.set(s.s*(s.palm?1.1:1.05),s.s*(s.palm?.6:.85),s.s*(s.palm?1.1:1.05));d.updateMatrix();crowns.current?.setMatrixAt(i,d.matrix);
   d.position.set(s.x+Math.sin(i*2.1)*.35*s.s,(s.palm?4.5:4.3)*s.s,s.z+Math.cos(i*1.7)*.35*s.s);d.scale.set(s.s*(s.palm?.7:.78),s.s*(s.palm?.4:.72),s.s*(s.palm?.7:.78));d.updateMatrix();crowns2.current?.setMatrixAt(i,d.matrix);
   const greens=s.palm?["#4f8f3a","#5a9a42","#3f7d36"]:["#2f6f3a","#3d8044","#4a8a3c","#35753f","#5a8f3a"],c=new THREE.Color(greens[(i*7)%greens.length]!);c.offsetHSL(((i*13)%10-5)/400,0,((i*17)%10-5)/120);
   crowns.current?.setColorAt(i,c);crowns2.current?.setColorAt(i,c.clone().offsetHSL(0,0,.05));
  });
  if(crowns.current?.instanceColor)crowns.current.instanceColor.needsUpdate=true;if(crowns2.current?.instanceColor)crowns2.current.instanceColor.needsUpdate=true;
  if(crowns2.current)crowns2.current.instanceMatrix.needsUpdate=true;
  if(trunks.current)trunks.current.instanceMatrix.needsUpdate=true;if(crowns.current)crowns.current.instanceMatrix.needsUpdate=true;
 },[spots]);
 const xm=useMemo(()=>{
  const caps:It[]=[],bulbs:P[]=[],bows:It[]=[];
  if(!xmas)return{caps,bulbs,bows};
  spots.forEach((t,i)=>{
   const cy=(t.palm?4.2:3.2)*t.s;
   caps.push(t.palm?{x:t.x,y:cy+.35*t.s,z:t.z,sx:t.s*1.05,sy:t.s*.42,sz:t.s*1.05}:{x:t.x,y:cy+.5*t.s,z:t.z,sx:t.s*1.0,sy:t.s*.6,sz:t.s*1.0});
   caps.push({x:t.x+Math.sin(i*2.1)*.35*t.s,y:(t.palm?4.5:4.3)*t.s+.4*t.s,z:t.z+Math.cos(i*1.7)*.35*t.s,sx:t.s*.7,sy:t.s*.32,sz:t.s*.7});
   if(i%3===0&&!t.palm){const k=lite?8:14;for(let j=0;j<k;j++){const a=j*2.4+i,hy=(2.2+j/k*2.2)*t.s,r=(1.45-(j/k)*.7)*t.s;bulbs.push({x:t.x+Math.cos(a)*r,y:hy,z:t.z+Math.sin(a)*r,c:j+i});}bows.push({x:t.x,y:5.1*t.s,z:t.z,sx:.22*t.s,sy:.22*t.s,sz:.22*t.s});}
   if(i%3===0&&t.palm){for(let j=0;j<8;j++){const a=j*.785;bulbs.push({x:t.x+Math.cos(a)*.3*t.s,y:(1+j*.35)*t.s,z:t.z+Math.sin(a)*.3*t.s,c:j+i});}}
  });
  return{caps,bulbs,bows};
 },[spots,xmas,lite]);
 return <>
  {xmas&&<><Inst items={xm.caps} geo="sphere"/><Bulbs pts={xm.bulbs} size={.1} night={night}/><Inst items={xm.bows} geo="sphere" color="#d62839" rough={.5}/></>}
  <instancedMesh frustumCulled={false} ref={trunks} args={[undefined,undefined,spots.length]}><cylinderGeometry args={[.14,.24,3,6]}/><meshStandardMaterial color="#5e4630" roughness={1}/></instancedMesh>
  <instancedMesh frustumCulled={false} ref={crowns} args={[undefined,undefined,spots.length]}><icosahedronGeometry args={[1.5,1]}/><meshStandardMaterial color="#ffffff" roughness={.95}/></instancedMesh>
  <instancedMesh frustumCulled={false} ref={crowns2} args={[undefined,undefined,spots.length]}><icosahedronGeometry args={[1.5,1]}/><meshStandardMaterial color="#ffffff" roughness={.95}/></instancedMesh>
 </>;
}
function MichaelAmbientNPCs({lite}:{lite:boolean}){
 const people=[
  {name:"Market Trader",slug:"michael-market-square",gender:"female",shirt:"#c55a45"},
  {name:"Food Vendor",slug:"michael-food-stalls",gender:"male",shirt:"#d6a13f"},
  {name:"Campus Student",slug:"michael-university",gender:"female",shirt:"#4775a0"},
  {name:"Airport Staff",slug:"michael-airport",gender:"male",shirt:"#315a76"},
  {name:"Beach Visitor",slug:"michael-beach",gender:"female",shirt:"#e28d66"},
  {name:"Park Visitor",slug:"michael-social-grounds",gender:"male",shirt:"#4d9367"},
  {name:"Club Guest",slug:"michael-club-party",gender:"female",shirt:"#8c4db0"},
  {name:"Port Worker",slug:"michael-seaport",gender:"male",shirt:"#d28b37"},
  {name:"Commuter",slug:"michael-transit-hub",gender:"female",shirt:"#467e82"},
  {name:"Shopper",slug:"michael-retail-shops",gender:"male",shirt:"#8e6849"},
 ];
 return <>{people.slice(0,lite?5:10).map((p,i)=>{const lm=getMichaelLandmark(p.slug);if(!lm)return null;const [x,z]=[lm.door[0]+(i%2?1.6:-1.6),lm.door[1]+1.2];return <group key={p.name} position={[x,.14,z]}><PlayerAvatar3D url={npcAvatarUrl(p.name,p.gender,/officer|police|guard/i.test(p.name+p.slug)?"cop":"citizen")} gender={p.gender as "male"|"female"} name="" animation="idle" style={{shirt:p.shirt}} scale={.72}/></group>;})}</>;
}
function RoofBoards({billboards}:{billboards:Billboard[]}){
 const spots=useMemo(()=>PLOTS.filter(p=>p.type==="high"||(p.type==="mid"&&p.floors>=5)).slice(0,billboards.length),[billboards.length]);
 return <>{spots.map((p,i)=><RoofBoard key={p.id} item={billboards[i]!} x={p.x} z={p.z} y={p.floors*2.4+.4}/>)}</>;
}

// ---------------------------------------------------------------------------
// The player. A ride drives up to the door, the player walks to it and gets in, it drives to the destination door.
// ---------------------------------------------------------------------------
function Avatar({start,end,moving,player,animation,rideMode=null,viewMode="sky",driving=false,cityId="michael_city"}:{start:Vec;end:Vec;moving:boolean;player:Player;animation?:string;rideMode?:string|null;viewMode?:"ground"|"sky";driving?:boolean;cityId?:string}){
 const myCar=useActiveCar();
 const person=useRef<THREE.Group>(null),car=useRef<THREE.Group>(null),ownCar=useRef<THREE.Group>(null),speedRef=useRef(0);
 const parkedCar=useRef<THREE.Group>(null),parked=useRef<{x:number;y:number;z:number;yaw:number}|null>(null);
 const planRef=useRef<{plan:any;t0:number}|null>(null);
 const[walking,setWalking]=useState(false);const[flying,setFlying]=useState(false);const[swimming,setSwimming]=useState(false);const swimRef=useRef(false); const emote=useEmote();useCombat();const cAnim=combatAnim();useEffect(()=>{if(walking)stopEmote();},[walking]);
 const look=RIDE_LOOK[rideMode??"danfo"]??RIDE_LOOK["danfo"]!;
 useMemo(()=>{try{Object.values(RIDE_LOOK).forEach(l=>{if(l.file)useLoader.preload(OBJLoader,CARS_DIR+l.file+".obj");});}catch{/* optional */}},[]);
 // the idle spot only follows the destination once the trip is over, so the player is never teleported ahead of the car
 const[settled,setSettled]=useState<Vec>(end);
 useEffect(()=>{if(!moving)setSettled(end);},[end[0],end[1],moving]);// eslint-disable-line react-hooks/exhaustive-deps
 const[tp,setTp]=useState<Vec|null>(null);
 useEffect(()=>{setTp(null);},[end[0],end[1]]);// eslint-disable-line react-hooks/exhaustive-deps
 const idlePos=useMemo<Vec>(()=>tp?tp:cityId==="michael_city"?settled:walkable(settled),[settled[0],settled[1],cityId,tp]);// eslint-disable-line react-hooks/exhaustive-deps
 const startYaw=cityId==="michael_city"?0:anchorOfPoint(settled).yaw;
 const pos=useRef({x:idlePos[0],y:0,z:idlePos[1],yaw:startYaw,v:0});
 const lastIdle=useRef<Vec>([idlePos[0],idlePos[1]]);
 useEffect(()=>{pos.current.x=idlePos[0];pos.current.z=idlePos[1];pos.current.y=0;pos.current.v=0;pos.current.yaw=cityId==="michael_city"?0:anchorOfPoint(settled).yaw;lastIdle.current=[idlePos[0],idlePos[1]];},[idlePos,cityId]);// eslint-disable-line react-hooks/exhaustive-deps
 const prevDriving=useRef(false),liftRef=useRef(0);
 const stand=(x:number,z:number,pad:number)=>cityId==="michael_city"?michaelCanStand(x,z,pad):canStand(x,z,pad);
 playerPos.stand=stand;
 useFrame(({clock},dt)=>{
  const p=person.current,c=car.current,oc=ownCar.current,pc=parkedCar.current;if(!p||!c||!oc||!pc)return;
  dt=Math.min(dt,.05);
  const me=pos.current;
  playerPos.city=cityId;
  if(playerPos.teleport){const t=playerPos.teleport;playerPos.teleport=null;setTp([t[0],t[1]]);me.x=t[0];me.z=t[1];}
  if(moving){
   if(!planRef.current){
    // the ride starts where the player is standing, not at the last building door
    if(cityId==="michael_city"){
     const plan=michaelRidePlan([lastIdle.current[0],lastIdle.current[1]],[end[0],end[1]],rideMode??"danfo",clock.elapsedTime);
     planRef.current={plan,t0:clock.elapsedTime};
    }else{
     const from=anchorOfPoint(lastIdle.current);
     planRef.current={plan:ridePlan(from,anchorOfPoint(end),rideMode??"danfo"),t0:clock.elapsedTime};
    }
   }
   const{plan,t0}=planRef.current,s=plan.at(clock.elapsedTime-t0);
   const personalCar=rideMode==="car";
   c.visible=!personalCar&&s.car.visible;oc.visible=personalCar&&s.car.visible;
   const activeCar=personalCar?oc:c;activeCar.position.set(s.car.x,s.car.y+.04,s.car.z);activeCar.rotation.y=s.car.yaw;
   p.visible=s.person.visible;p.position.set(s.person.x,PAVE,s.person.z);
   faceAngle(p,s.person.yaw,dt,12);
   speedRef.current=s.person.walking?WALK_SPEED:0;
   if(s.person.walking!==walking)setWalking(s.person.walking);
   const inCar=s.car.visible&&!s.person.visible;
   playerPos.inCar=inCar;playerPos.x=inCar?s.car.x:s.person.x;playerPos.z=inCar?s.car.z:s.person.z;playerPos.yaw=inCar?s.car.yaw:s.person.yaw;playerPos.y=inCar?s.car.y:0;
   // keep the walking state in step with the ride, so the frame after arrival never shows (or reports) the pre-ride spot
   me.x=playerPos.x;me.z=playerPos.z;me.y=0;me.v=0;me.yaw=playerPos.yaw;lastIdle.current=[me.x,me.z];
   return;
  }
  planRef.current=null;c.visible=false;
  // riding in another player's car: sit beside the driver and follow the car until you get out (or the driver leaves it)
  if(playerPos.rideWith){
   const s=sampleRemote(playerPos.rideWith);
   if(!s||!s.drv){playerPos.rideWith=null;}
   else{
    const sx=s.x+Math.cos(s.yaw)*.55,sz=s.z-Math.sin(s.yaw)*.55;
    me.x=sx;me.z=sz;me.yaw=s.yaw;me.v=0;
    p.visible=true;oc.visible=false;pc.visible=false;p.position.set(sx,(cityId==="michael_city"?michaelSurfaceY(sx,sz):PAVE)-.18,sz);p.rotation.y=s.yaw;speedRef.current=0;
    if(walking)setWalking(false);
    playerPos.x=sx;playerPos.z=sz;playerPos.yaw=s.yaw;playerPos.y=0;playerPos.inCar=false;lastIdle.current=[sx,sz];
    return;
   }
  }
  // get in / out of your own car
  if(driving!==prevDriving.current){
   if(driving){me.v=0;repairCar();const pk=parked.current;if(pk&&Math.hypot(pk.x-me.x,pk.z-me.z)<80){me.x=pk.x;me.z=pk.z;me.y=pk.y;me.yaw=pk.yaw;}parked.current=null;}
   else{
    parked.current={x:me.x,y:me.y,z:me.z,yaw:me.yaw};
    const rx=-Math.cos(me.yaw)*2.4,rz=Math.sin(me.yaw)*2.4;
    if(stand(me.x+rx,me.z+rz,.5)){me.x+=rx;me.z+=rz;}
    lastIdle.current=[me.x,me.z];
   }
   prevDriving.current=driving;
  }
  if(driving){
   p.visible=false;oc.visible=true;pc.visible=false;speedRef.current=0;
   const throttle=moveInput.fwd,max=(moveInput.run?26:17)*ACTOR*(combat.carHp>0?1:.25);
   me.v+=throttle*(throttle*me.v<0?16:7)*ACTOR*dt;
   me.v*=Math.pow(throttle===0?.35:.8,dt);
   me.v=Math.max(-6*ACTOR,Math.min(max,me.v));
   me.yaw-=moveInput.turn*dt*1.7*Math.max(-1,Math.min(1,me.v/(5*ACTOR)));
   const nx=me.x+Math.sin(me.yaw)*me.v*dt,nz=me.z+Math.cos(me.yaw)*me.v*dt;
   if(stand(nx,nz,1.7*ACTOR)){me.x=nx;me.z=nz;}else{if(Math.abs(me.v)>7*ACTOR)crashCar(Math.abs(me.v)/ACTOR);me.v*=-.25;}
   me.y+=((cityId==="michael_city"?michaelSurfaceY(me.x,me.z):Math.max(.04,surfaceY(me.x,me.z,me.y)))-me.y)*Math.min(1,dt*14);oc.position.set(me.x,me.y,me.z);oc.rotation.order="YXZ";oc.rotation.y=me.yaw;
   {const k=Math.min(1,dt*6);oc.rotation.z+=((-moveInput.turn*Math.min(1,Math.abs(me.v)/(16*ACTOR))*.07)-oc.rotation.z)*k;oc.rotation.x+=((-throttle*Math.min(1,Math.abs(me.v)/(10*ACTOR))*.025)-oc.rotation.x)*k;}   // body roll into turns, nose dip / squat on throttle
   (playerPos as any).speed=me.v/ACTOR;
   if(walking)setWalking(false);
   playerPos.inCar=true;playerPos.x=me.x;playerPos.y=me.y;playerPos.z=me.z;playerPos.yaw=me.yaw;
   lastIdle.current=[me.x,me.z];
   return;
  }
  oc.visible=false;p.visible=!playerPos.fp;
  {const pk=parked.current;pc.visible=!!pk;if(pk){pc.position.set(pk.x,pk.y,pk.z);pc.rotation.y=pk.yaw;}}
  if(viewMode==="ground"){
   // camera-relative analogue stick: the character turns toward where the stick points, then walks forward
   const jx=moveInput.turn,jy=moveInput.fwd,mag=Math.min(1,Math.hypot(jx,jy));
   const locked=combatLocked(),bst=playerPos.boost,sprint=moveInput.run&&!combat.tired,sp=mag>.12&&!locked?(sprint?5.4:2.3)*ACTOR*Math.min(1,.5+mag*.6)*bst.speed*(bst.fly?1.8:1):0;
   if(mag>.12&&!locked){const target=playerPos.camYaw-Math.atan2(jx,jy);const d=((target-me.yaw+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;me.yaw+=d*(1-Math.exp(-(Math.abs(d)>2.2?22:16)*dt));}
   // smooth acceleration / braking instead of an instant start and stop
   const me2=me as any;const spS=me2.sp??0,ns=spS+(sp-spS)*(1-Math.exp(-(sp>spS?10:14)*dt));me2.sp=ns<.04?0:ns;
   if(me2.sp>0){
    const align=Math.max(.25,Math.cos(Math.min(1.4,Math.abs(((playerPos.camYaw-Math.atan2(jx,jy)-me.yaw+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI))));const step=me2.sp*align*(swimRef.current?.55:1)*dt,dx=Math.sin(me.yaw)*step,dz=Math.cos(me.yaw)*step;
    // the sea is swimmable: any open water inside the world bounds (Oasis City only)
    const can=(x:number,z:number)=>stand(x,z,.5)||(cityId==="michael_city"&&x>-600&&x<640&&z>-290&&z<500&&michaelTerrain(x,z)===0);
    if(bst.fly){me.x+=dx;me.z+=dz;}
    else if(can(me.x+dx,me.z+dz)){me.x+=dx;me.z+=dz;}
    else if(can(me.x+dx,me.z))me.x+=dx;
    else if(can(me.x,me.z+dz))me.z+=dz;
   }
   speedRef.current=me2.sp/ACTOR;
   tickCombat(me,String(player.id),dt);
   tickStamina(sprint&&me2.sp>2.4*ACTOR,dt);
   {const rs=rollSpeed();if(rs>0){const dx=Math.sin(me.yaw)*rs*dt,dz=Math.cos(me.yaw)*rs*dt;if(stand(me.x+dx,me.z+dz,.5)){me.x+=dx;me.z+=dz;}else if(stand(me.x+dx,me.z,.5))me.x+=dx;else if(stand(me.x,me.z+dz,.5))me.z+=dz;}}
   (playerPos as any).speed=me2.sp/ACTOR;
   const w=me2.sp>.25*ACTOR;if(w!==walking)setWalking(w);
   const sw=cityId==="michael_city"&&!bst.fly&&michaelTerrain(me.x,me.z)===0&&!michaelDeckAt(me.x,me.z)&&!editorCanStand(me.x,me.z);
   swimRef.current=sw;if(sw!==swimming)setSwimming(sw);
   const baseY=sw?WATER_Y-.8+Math.sin(clock.elapsedTime*2.2)*.06:(cityId==="michael_city"?michaelSurfaceY(me.x,me.z):surfaceY(me.x,me.z,me.y));
   me.y+=(baseY-me.y)*Math.min(1,dt*(sw?6:14));
   liftRef.current+=((bst.fly?9:bst.levitate?1.8:0)-liftRef.current)*Math.min(1,dt*3);
   p.position.set(me.x,me.y+liftRef.current+jumpOffset()*ACTOR,me.z);
   faceAngle(p,me.yaw,dt,14);
   const fl=bst.fly&&liftRef.current>2;if(fl!==flying)setFlying(fl);
   p.rotation.order="YXZ";p.rotation.x+=((fl?(sp>0?1.15:.2):sw?(sp>0?1.25:.5):0)-p.rotation.x)*Math.min(1,dt*5);
  }else{
   // Overview remains a playable camera: the left joystick moves the character on the ground.
   const ox=moveInput.turn,oz=moveInput.fwd,mag=Math.min(1,Math.hypot(ox,oz));
   const speed=(moveInput.run?5.4:2.3)*ACTOR*mag*(playerPos.boost?.speed??1);
   if(mag>.08){
    const dx=ox/Math.max(.001,mag)*speed*dt,dz=-oz/Math.max(.001,mag)*speed*dt;
    const nx=me.x+dx,nz=me.z+dz;
    if(stand(nx,nz,.5)){me.x=nx;me.z=nz;}
    me.yaw=Math.atan2(dx,-dz);
   }
   speedRef.current=speed/ACTOR;
   const w=mag>.08;if(w!==walking)setWalking(w);
   me.y=cityId==="michael_city"?michaelSurfaceY(me.x,me.z):surfaceY(me.x,me.z,me.y);
   p.position.set(me.x,me.y+PAVE,me.z);
   faceAngle(p,me.yaw,dt,14);
   lastIdle.current=[me.x,me.z];
  }
  lastIdle.current=[me.x,me.z];
  playerPos.inCar=false;playerPos.x=me.x;playerPos.y=viewMode==="ground"?me.y+liftRef.current:0;playerPos.z=me.z;playerPos.yaw=me.yaw;
 });
 return <>
  <group ref={car} scale={ACTOR} visible={false}>{rideMode==="pilot"?<Helicopter/>:rideMode==="bike"?<Vehicle kind="okada" file={null} color={look.color} scale={1}/>:rideMode==="danfo"?<GlbBoundary fallback={<Vehicle kind="car" file={look.file} color={look.color} scale={look.scale}/>}><Suspense fallback={null}><GlbModel url="/models/vehicles/bus.glb" fit={{z:9}} shadows={false}/></Suspense></GlbBoundary>:<Vehicle kind="car" file={look.file} color={look.color} scale={look.scale}/>}</group>
  <group ref={ownCar} scale={ACTOR} visible={false}>{myCar?.kind==="glb"?<GlbBoundary fallback={<Vehicle kind="car" file="SportsCar" color="#c0392b" scale={.95}/>}><Suspense fallback={null}><GlbModel url={myCar.file} fit={{z:4.2}} shadows={false}/></Suspense></GlbBoundary>:<Vehicle kind={myCar?.file==="Taxi"?"danfo":"car"} file={(myCar?.file as CarFile)||"SportsCar"} color={myCar?.file==="Taxi"?"#f2c431":"#c0392b"} scale={.95}/>}</group>
  <group ref={parkedCar} scale={ACTOR} visible={false}>{myCar?.kind==="glb"?<GlbBoundary fallback={<Vehicle kind="car" file="SportsCar" color="#c0392b" scale={.95}/>}><Suspense fallback={null}><GlbModel url={myCar.file} fit={{z:4.2}} shadows={false}/></Suspense></GlbBoundary>:<Vehicle kind={myCar?.file==="Taxi"?"danfo":"car"} file={(myCar?.file as CarFile)||"SportsCar"} color={myCar?.file==="Taxi"?"#f2c431":"#c0392b"} scale={.95}/>}</group>
  <group ref={person} position={[idlePos[0],PAVE,idlePos[1]]}>
   <PlayerAvatar3D url={myAvatarUrl(player.gender)} gender={player.gender} name={player.display_name||player.username||"You"} health={Number(player.health??100)} energy={Number(player.energy??100)} animation={cAnim??(flying?"jump":walking?"walk":(emote??(animation||"idle")))} speedRef={speedRef} style={{...(player.skin_tone===undefined?{}:{skin:player.skin_tone}),...(player.hair_style===undefined?{}:{hair:player.hair_style}),...(player.hair_color===undefined?{}:{hairColor:player.hair_color}),shirt:player.shirt_color||player.avatar,...(player.outfit_style===undefined?{}:{outfit:player.outfit_style}),...lookExtras(player).faceBuild}} clothes={lookExtras(player).clothes} worn={player.worn} scale={.8}/>
  </group>
 </>;
}
/** Third-person camera behind the player (on foot) or behind the car (riding / driving); the eye button switches to the map view. */
function CameraRig({mode,controlsRef}:{mode:"ground"|"sky";controlsRef:RefObject<ControlsRef|null>}){
 const{camera,gl}=useThree();
 const st=useRef({yaw:0,prev:"sky" as "ground"|"sky",snap:true});
 const last=useRef<{x:number;z:number}|null>(null);
 // drag to look around the character, pinch / wheel to zoom (ground view only; the map view has OrbitControls)
 useEffect(()=>{const sync=()=>{try{const ls=loadSettings();camPref.dist=ls.cameraDistance;camPref.first=ls.view==="first";}catch{/* default */}};sync();window.addEventListener("phone-settings-changed",sync);return()=>window.removeEventListener("phone-settings-changed",sync);},[]);
 useEffect(()=>{if(mode!=="ground")return;resetOrbit();return attachOrbitDrag(gl.domElement,camOrbit);},[mode,gl]);
 useFrame((_,dt)=>{
  dt=Math.min(dt,.05);
  const c=controlsRef.current,cam=camera as THREE.PerspectiveCamera,r=st.current;
  if(mode==="ground"){
   if(c)c.enabled=false;
   const car=playerPos.inCar,z=ACTOR*camOrbit.zoom*(car?camPref.dist:Math.max(1,camPref.dist));let back=(car?7.4:2.9)*z*Math.cos(camOrbit.pitch*.6),h=(car?3:1.5)*z+Math.sin(camOrbit.pitch)*(car?7:3.2)*z;const lookH=(car?1.1:1.5)*ACTOR;   // GTA-style: close over-the-shoulder, level horizon, character about 60% of the screen height
   const eagle=!car&&playerPos.boost.fly&&playerPos.eagle>0;if(eagle){/* free look: drag up/down tilts between top-down and horizon, drag sideways spins, pinch/wheel zooms */const el=Math.max(.08,Math.min(1.45,1.0-camOrbit.pitch*1.25)),dist=playerPos.eagle*1.1*camOrbit.zoom;h=dist*Math.sin(el);back=dist*Math.cos(el);}
   if(r.prev!=="ground"||r.snap){r.yaw=playerPos.yaw;r.snap=false;}
   const fp=camPref.first&&!car&&!eagle;playerPos.fp=fp;
   if(fp){const ay2=r.yaw+camOrbit.yaw;playerPos.camYaw=ay2;const y0=playerPos.y??0,pit=Math.max(-1.1,Math.min(1.1,-camOrbit.pitch*.8));camera.position.set(playerPos.x+Math.sin(ay2)*.12*ACTOR,y0+1.62*ACTOR,playerPos.z+Math.cos(ay2)*.12*ACTOR);camera.lookAt(playerPos.x+Math.sin(ay2)*Math.cos(pit)*5,y0+1.62*ACTOR+Math.sin(pit)*5,playerPos.z+Math.cos(ay2)*Math.cos(pit)*5);if(Math.abs(cam.fov-72)>.1){cam.fov+=(72-cam.fov)*.2;cam.updateProjectionMatrix();}if(c)c.target.set(playerPos.x,0,playerPos.z);r.prev="ground";return;}
   if(car){const diff=((playerPos.yaw-r.yaw+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;r.yaw+=diff*(1-Math.exp(-4*dt));
    // when you let go and drive forward the camera swings back behind the car
    if(!camOrbit.dragging&&Math.abs(moveInput.fwd)>.1)camOrbit.yaw*=Math.exp(-1.8*dt);}
   // on foot the camera stays where you put it (drag to look around), so the stick never fights the camera
   const ay=r.yaw+camOrbit.yaw;playerPos.camYaw=ay;
   const y=playerPos.y??0;const sh=car?0:.62*Math.min(1.4,z);   // shoulder offset: character sits a little right of centre
   let tx=playerPos.x-Math.sin(ay)*back+Math.cos(ay)*sh,tz=playerPos.z-Math.cos(ay)*back-Math.sin(ay)*sh,hh=h;
   // never let walls or buildings sit between the camera and the character: pull the camera in
   if(!car&&!eagle&&playerPos.stand){let tt=1;while(tt>.28&&!playerPos.stand(playerPos.x+(tx-playerPos.x)*tt,playerPos.z+(tz-playerPos.z)*tt,.2))tt-=.08;if(tt<1){tx=playerPos.x+(tx-playerPos.x)*tt;tz=playerPos.z+(tz-playerPos.z)*tt;hh=h+(1-tt)*2.2;}}
   const k=r.prev!=="ground"?1:1-Math.exp(-14*dt);
   camera.position.x+=(tx-camera.position.x)*k;camera.position.y+=(y+hh-camera.position.y)*k;camera.position.z+=(tz-camera.position.z)*k;
   const ahead=Math.cos(camOrbit.yaw)*(car?5:2.2)*ACTOR;
   if(eagle)camera.lookAt(playerPos.x,y+1,playerPos.z);else camera.lookAt(playerPos.x+Math.sin(r.yaw)*ahead*.6+Math.cos(ay)*sh,y+lookH,playerPos.z+Math.cos(r.yaw)*ahead*.6-Math.sin(ay)*sh);
   {const sk=performance.now()-combat.shake;if(sk<380){const a=(1-sk/380)*.22;camera.position.x+=(Math.random()-.5)*a;camera.position.y+=(Math.random()-.5)*a;camera.position.z+=(Math.random()-.5)*a;}}
   const fov=car?58+Math.min(16,Math.abs(Number((playerPos as any).speed??0))*.55):52;if(Math.abs(cam.fov-fov)>.1){cam.fov+=(fov-cam.fov)*.15;cam.updateProjectionMatrix();}
   if(c)c.target.set(playerPos.x,0,playerPos.z);
  }else{
   if(r.prev==="ground"){
    cam.fov=45;cam.updateProjectionMatrix();
    camera.position.set(playerPos.x+52,52,playerPos.z+52);
    if(c){c.target.set(playerPos.x,0,playerPos.z);c.enabled=true;c.update();}
   }
   if(c)c.enabled=true;
   // map view: keep following the player / the ride as it moves, whatever the zoom or angle
   if(c&&r.prev!=="ground"){if(last.current){const dx=playerPos.x-last.current.x,dz=playerPos.z-last.current.z;if(Math.abs(dx)+Math.abs(dz)>.001&&Math.abs(dx)+Math.abs(dz)<40){camera.position.x+=dx;camera.position.z+=dz;c.target.x+=dx;c.target.z+=dz;c.update();}}}
   last.current={x:playerPos.x,z:playerPos.z};
  }
  r.prev=mode;
 });
 return null;
}
/** Photo camera: renders one frame when the HUD button asks and saves it as a PNG. */
function ShotTaker(){
 const{gl,scene,camera}=useThree();
 useFrame(()=>{
  if(!shotReq.on)return;shotReq.on=false;
  try{gl.render(scene,camera);gl.domElement.toBlob(b=>{if(!b)return;const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="city-"+new Date().toISOString().replace(/[:.]/g,"-")+".png";a.click();window.setTimeout(()=>URL.revokeObjectURL(a.href),4000);},"image/png");}catch{/* photo is optional */}
 });
 return null;
}
/** The marked place: a yellow route line on the road, a light beam and a diamond with the distance left (like a GPS waypoint). */
function NavLayer({cityId}:{cityId:string}){
 const nav=useNav();
 const gy=(x:number,z:number)=>cityId==="michael_city"?michaelSurfaceY(x,z):PAVE;
 const pts=useMemo(()=>{
  if(!nav||nav.route.length<2)return null;
  const out:THREE.Vector3[]=[];let prev:[number,number]|null=null;
  for(const q of nav.route){if(prev&&Math.hypot(q[0]-prev[0],q[1]-prev[1])<2)continue;out.push(new THREE.Vector3(q[0],gy(q[0],q[1])+.45,q[1]));prev=q;}
  return out.length>1?out:null;
 },[nav?.route,cityId]);// eslint-disable-line react-hooks/exhaustive-deps
 if(!nav)return null;
 const y=gy(nav.x,nav.z);
 return <group>
  {pts&&<Line points={pts} color="#ffd21f" lineWidth={5} transparent opacity={.92} depthWrite={false} renderOrder={20}/>}
  <mesh position={[nav.x,y+22,nav.z]}><cylinderGeometry args={[.5,.5,44,8,1,true]}/><meshBasicMaterial color="#ffd21f" transparent opacity={.28} depthWrite={false} side={THREE.DoubleSide}/></mesh>
  <Html position={[nav.x,y+4.5,nav.z]} center zIndexRange={[20,0]} style={{pointerEvents:"none"}}>
   <div style={{display:"flex",flexDirection:"column",alignItems:"center",filter:"drop-shadow(0 1px 3px rgba(0,0,0,.8))"}}>
    <svg width="38" height="38" viewBox="0 0 38 38"><path d="M19 2 L36 19 L19 36 L2 19 Z" fill="#ffd21f" stroke="#1b1500" strokeWidth="2"/><circle cx="19" cy="19" r="5" fill="#1b1500"/></svg>
    <b style={{font:"800 13px system-ui,sans-serif",color:"#fff",textShadow:"0 0 4px #000,0 0 2px #000",letterSpacing:".02em"}}>{fmtDist(nav.dist)}</b>
    <span style={{font:"700 10px system-ui,sans-serif",color:"#ffe98a",textShadow:"0 0 3px #000",maxWidth:140,textAlign:"center",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{nav.name}</span>
   </div>
  </Html>
 </group>;
}
function RemotePlayerNameplate({player}:{player:NearbyPlayer}) {
 const hp=Math.max(0,Math.min(100,Number(player.health??100)));
 const hpColor=hp>50?"#36d68a":hp>25?"#f3bd4e":"#ef5350";
 return <Html position={[0,1.4,0]} center distanceFactor={3.0} zIndexRange={[25,0]} style={{pointerEvents:"none"}}>
  <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:2,whiteSpace:"nowrap",fontFamily:"inherit",filter:"drop-shadow(0 1px 2px rgba(0,0,0,.9))"}}>
   <div style={{display:"flex",alignItems:"center",gap:4,maxWidth:130}}>
    <span style={{width:15,height:15,flex:"0 0 15px",display:"grid",placeItems:"center",borderRadius:"50%",background:"rgba(8,20,16,.78)",border:"1px solid rgba(255,214,120,.9)",color:"#ffe08a",fontSize:8,fontWeight:600,lineHeight:1}}>{Math.max(1,Math.floor(Number(player.level??1)))}</span>
    <span style={{maxWidth:96,overflow:"hidden",textOverflow:"ellipsis",color:"#fff",fontSize:9,fontWeight:500,lineHeight:"11px",letterSpacing:".01em"}}>{player.display_name||player.username||"Player"}</span>
   </div>
   <div style={{height:3,width:52,overflow:"hidden",borderRadius:3,background:"rgba(0,0,0,.5)"}}>
    <div style={{height:"100%",width:hp+"%",background:hpColor,borderRadius:4,transition:"width .18s linear"}}/>
   </div>
  </div>
 </Html>;
}
function RemotePlayer({player,position,onSelect,cityId="michael_city"}:{player:NearbyPlayer;position:Vec;onSelect?:(p:NearbyPlayer)=>void;cityId?:string}){
 const ref=useRef<THREE.Group>(null),speedRef=useRef(0),last=useRef<[number,number]|null>(null);
 const longPressTimer=useRef<number|undefined>(undefined),longPressed=useRef(false);
 const[walking,setWalking]=useState(false),[drv,setDrv]=useState(false),[emote,setEmote]=useState("");
 // Position, heading, walking, emote and vehicle all come from the live broadcast stream (src/lib/liveWorld.ts), interpolated a little in the past.
 useFrame((_,dt)=>{
  const g=ref.current;if(!g)return;
  const s=sampleRemote(player.user_id);
  if(!s){g.visible=false;return;}
  g.visible=true;
  const px=g.position.x,pz=g.position.z;
  if(!last.current){g.position.x=s.x;g.position.z=s.z;}
  else{g.position.x=THREE.MathUtils.damp(g.position.x,s.x,16,dt);g.position.z=THREE.MathUtils.damp(g.position.z,s.z,16,dt);}
  last.current=[s.x,s.z];
  g.position.y=(cityId==="michael_city"?michaelSurfaceY(g.position.x,g.position.z):PAVE)-(s.rd?.18:0);
  const dx=g.position.x-px,dz=g.position.z-pz,v=Math.hypot(dx,dz)/Math.max(dt,.001);
  speedRef.current=Math.max(v,s.sp);
  const delta=((s.yaw-g.rotation.y+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;g.rotation.y+=delta*(1-Math.exp(-12*dt));
  const w=v>.25||s.sp>.25;if(w!==walking)setWalking(w);
  if(s.drv!==drv)setDrv(s.drv);
  if(s.an!==emote)setEmote(s.an);
 });
 const clearHold=()=>{if(longPressTimer.current!==undefined)window.clearTimeout(longPressTimer.current);longPressTimer.current=undefined;};
 return <group ref={ref} position={[position[0],PAVE,position[1]]} visible={false}
  onPointerDown={e=>{e.stopPropagation();clearHold();longPressed.current=false;longPressTimer.current=window.setTimeout(()=>{longPressed.current=true;window.dispatchEvent(new CustomEvent("oasis-player-long-press",{detail:{player}}));},650);}}
  onPointerUp={clearHold} onPointerCancel={clearHold} onPointerLeave={clearHold}>
  <RemotePlayerNameplate player={player}/>{drv&&<group scale={ACTOR}><CarBox kind="car" color="#c64f37"/></group>}<group visible={!drv}><PlayerAvatar3D url={myAvatarUrl((player as any).gender)} gender={(player as any).gender==="female"?"female":"male"} name="" health={Number(player.health??100)} energy={Number(player.energy??100)} style={{...(player.skin_tone===undefined?{}:{skin:player.skin_tone}),...(player.hair_style===undefined?{}:{hair:player.hair_style}),...(player.hair_color===undefined?{}:{hairColor:player.hair_color}),shirt:player.shirt_color||player.avatar,...(player.outfit_style===undefined?{}:{outfit:player.outfit_style})}} onClick={()=>{if(!longPressed.current)onSelect?.(player);longPressed.current=false;}} animation={(walking?"walk":(emote||"idle")) as any} speedRef={speedRef} scale={.72}/></group></group>;
}

export function CityScene({locations,player,selected,onSelect,moving,travelTarget,controlsRef,cameraTarget,billboards=[],nearby=[],onPlayerSelect,lite=false,avatarAnimation,rideMode=null,viewMode="sky",driving=false}:{locations:Location[];player:Player;selected:Location|null;onSelect:(l:Location)=>void;moving:boolean;travelTarget:[number,number];controlsRef:RefObject<ControlsRef|null>;cameraTarget:[number,number];billboards?:Billboard[];nearby?:NearbyPlayer[];onPlayerSelect?:(p:NearbyPlayer)=>void;lite?:boolean;avatarAnimation?:string;rideMode?:string|null;viewMode?:"ground"|"sky";driving?:boolean}){
 // Every location gets a door in the world; this must run before anything asks for a door position.
 useMemo(()=>{layoutLocations(locations);},[locations]);
 const current=locations.find(l=>l.id===player.location_id),cityId=cityOfLocation(current),cityLocations=locations.filter(l=>String(l.city_id??"michael_city")===cityId),start:Vec=current?locationPoint(current):[30,30];
 useEffect(()=>{
  const teleport=(event:Event)=>{
   const d=(event as CustomEvent).detail??{},requestId=String(d.requestId??""),userId=String(d.userId??"");
   const pose=userId?sampleRemote(userId):null;
   if(!pose?.live){window.dispatchEvent(new CustomEvent("oasis-admin-teleport-result",{detail:{requestId,ok:false,message:"That player is not currently visible in this city. Ask them to join your city first."}}));return;}
   const offset=Number(d.offset)===2?2:0;
   const x=pose.x+Math.sin(pose.yaw)*offset,z=pose.z+Math.cos(pose.yaw)*offset;
   if(!(cityId==="michael_city"?michaelCanStand(x,z,.5):canStand(x,z,.5))){window.dispatchEvent(new CustomEvent("oasis-admin-teleport-result",{detail:{requestId,ok:false,message:"There is no safe standing space beside that player."}}));return;}
   playerPos.teleport=[x,z];
   window.dispatchEvent(new CustomEvent("oasis-admin-teleport-result",{detail:{requestId,ok:true,message:offset?"Teleported 2 metres from the player.":"Teleported to the player's current position."}}));
  };
  window.addEventListener("oasis-admin-teleport-to-player",teleport);
  return()=>window.removeEventListener("oasis-admin-teleport-to-player",teleport);
 },[cityId]);
 const focus=useRef(new THREE.Vector3(cameraTarget[0],0,cameraTarget[1]));
 const smooth=useSmooth();
 // real Nigeria time (WAT): refresh the sky every 20 seconds
 const[sky0,setSky]=useState<Sky>(()=>skyNow());
 const[xmas,setXmas]=useState(false);
 useEffect(()=>{const f=()=>{setXmas(false);};window.addEventListener("phone-settings-changed",f);return()=>window.removeEventListener("phone-settings-changed",f);},[]);
 const[wx,setWx]=useState<Weather>(()=>weatherAt());
 useEffect(()=>{const t=window.setInterval(()=>setWx(o=>{const n=weatherAt();return JSON.stringify(n)===JSON.stringify(o)?o:n;}),4000);return()=>window.clearInterval(t);},[]);
 // Christmas on: snow (its strength follows the shared weather). Christmas off: the shared weather itself (cloud, drizzle, rain, thunderstorm, harmattan haze).
 const snowD=Math.min(1,.35+wx.cloud*.35+wx.rain*.4);
 const wxo=useMemo(()=>xmas?{sky:snowSky(sky0),fogNear:Math.max(40,70-wx.rain*25),fogFar:Math.max(250,380-wx.rain*80)}:applyWeather(sky0,wx),[xmas,sky0,wx]);
 const sky=wxo.sky;
 useEffect(()=>{const t=window.setInterval(()=>setSky(o=>{const n=skyNow();return JSON.stringify(n)===JSON.stringify(o)?o:n;}),20000);return()=>window.clearInterval(t);},[]);
 // The Canvas-level adaptive graphics profile owns shadow-map enablement; do not override it here.
 useFrame(()=>{const c=controlsRef.current;if(c)focus.current.copy(c.target);});
 return <ActorScaleCtx.Provider value={ACTOR}>
  <color attach="background" args={[sky.horizon]}/><fog attach="fog" args={[sky.horizon,wxo.fogNear,wxo.fogFar]}/><SkyDome sky={sky} lite={lite}/>
  <ambientLight intensity={sky.ambient}/><hemisphereLight args={[sky.hemiSky,sky.hemiGround,sky.hemi]}/>
  <Sun focus={focus} lite={lite} sky={sky}/>
  <StaticWorld lite={lite} cityId={cityId}/>
  {!smooth&&wx.haze>.1&&<DustFx amount={wx.haze} lite={lite}/>}{xmas&&!smooth&&<Snow lite={lite} density={snowD}/>}{!xmas&&wx.rain>.05&&<RainFx amount={wx.rain} storm={wx.storm} lite={lite}/>}{!xmas&&wx.storm>.3&&<StormFlash storm={wx.storm}/>}{xmas&&!smooth&&cityId==="michael_city"&&<MichaelChristmas lite={lite} night={sky.night}/>}{xmas&&!smooth&&cityId!=="michael_city"&&<ChristmasDecor locations={cityLocations} cityId={cityId}/>}
  <WaterSea y={WATER_Y} size={8800} cx={325} cz={-325} night={sky.night} lite={lite}/>
  {cityId==="michael_city"?<><VillageSigns/>{!smooth&&<VillageCrowd lite={lite}/>}<VillageHouses lite={lite}/><ScanGantries lite={lite}/>{NPC_TRAFFIC&&<MichaelTraffic lite={lite}/>}{!smooth&&<MichaelParkedCars lite={lite} focus={focus}/>}{!smooth&&<MichaelSignals lite={lite}/>}<MichaelStreetLights night={sky.night} lite={lite}/><MichaelRoadsideTrees lite={lite} xmas={xmas} night={sky.night}/>{xmas&&!smooth&&<><XmasTower night={sky.night} lite={lite}/><XmasFences night={sky.night} lite={lite}/><XmasStreetSnow night={sky.night} lite={lite}/></>}<MichaelNameSigns/><AmbulanceResponse focus={focus} lite={lite} cityId={cityId}/><GovernmentExtras night={sky.night} lite={lite}/><EstateNameSign night={sky.night}/><UniversityExtras night={sky.night} lite={lite}/><CourtExtras night={sky.night} lite={lite}/><PoliceExtras night={sky.night} lite={lite}/><CasinoExtras night={sky.night} lite={lite}/><OasisTowerSign night={sky.night} lite={lite}/><RoundaboutExtras night={sky.night} lite={lite}/><AirportExtras night={sky.night} lite={lite}/><PollingExtras night={sky.night} lite={lite}/><CivicComplexExtras night={sky.night} lite={lite}/><MarketExtras night={sky.night} lite={lite}/><MarketExtras village night={sky.night} lite={lite}/><MarketExtras village shift={WB_SHIFTS.market} night={sky.night} lite={lite}/><EfAddons night={sky.night} lite={lite}/>{!smooth&&<DistantHills/>}<CityRelief/><StadiumExtras night={sky.night} lite={lite}/><OasisExtras night={sky.night} lite={lite}/><GovProjectsExtras night={sky.night} lite={lite}/><MichaelBillboards night={sky.night} lite={lite}/><MichaelTowerLights night={sky.night}/><VolcanoFx night={sky.night} lite={lite}/><IslandWeather horizon={sky.horizon} lite={lite}/><IslandTents lite={lite}/><MichaelMarketCrowd lite={lite}/><GlbBoundary fallback={null}><Suspense fallback={null}><MichaelGlbBuildings/></Suspense></GlbBoundary><MichaelAmbientNPCs lite={lite}/></>:<><>{!lite&&<Train/>}{!lite&&<Flare/>}<LandmarkSigns/><RoofBoards billboards={billboards}/>{NPC_TRAFFIC&&<Traffic lite={lite}/>}<People lite={lite}/><Villagers/></></>}
  <CityEditorLayer cityId={cityId} surfaceY={cityId==="michael_city"?michaelGroundY:ZERO_Y} renderCar={col=>{const v=vehOf(1,lite);return v.kind==="glb"?<GlbBoundary fallback={<CarBox kind="car" color={col}/>}><Suspense fallback={<CarBox kind="car" color={col}/>}><GlbModel url={v.url!} fit={{z:v.len}} flip={!!v.flip} shadows={false}/></Suspense></GlbBoundary>:<Vehicle kind="car" file={lite?null:v.file??null} color={col} scale={.9}/>;}}/>
  {cityLocations.map(l=><Pin key={String(l.id)} location={l} selected={selected?.id===l.id} onSelect={onSelect}/>)}
  <Avatar start={start} end={travelTarget} moving={moving} player={player} {...(avatarAnimation===undefined?{}:{animation:avatarAnimation})} rideMode={rideMode} viewMode={viewMode} driving={driving} cityId={cityId}/>
  <CameraRig mode={viewMode} controlsRef={controlsRef}/>
  <NavLayer cityId={cityId}/><ShotTaker/>
  {nearby.filter(p=>p.user_id!==(player as any).user_id&&p.user_id!==player.id&&(p as any).id!==player.id).map((p,i)=>{
   const[x,z]=start,angle=i*2.399,radius=1.3+Math.floor(i/8)*.8;
   const hasWorld=Number.isFinite(Number(p.world_x))&&Number.isFinite(Number(p.world_z));
   const [px,pz]=hasWorld?[Number(p.world_x),Number(p.world_z)]:Number.isFinite(Number(p.map_x))&&cityId==="michael_city"?michaelWorldPoint(Number(p.map_x),Number(p.map_y)):[Number.isFinite(Number(p.map_x))?(Number(p.map_x)-50)*4.1:x+Math.cos(angle)*radius,Number.isFinite(Number(p.map_y))?(Number(p.map_y)-50)*3.5:z+Math.sin(angle)*radius];
   return <RemotePlayer key={p.user_id} player={p} position={[px,pz]} {...(onPlayerSelect!==undefined?{onSelect:onPlayerSelect}:{})} cityId={cityId}/>
  })}
 </ActorScaleCtx.Provider>;
}
