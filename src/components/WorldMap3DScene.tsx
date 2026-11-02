import { Html, Instance, Instances, OrbitControls, useGLTF } from "@react-three/drei";
import { useFrame, useLoader } from "@react-three/fiber";
import { Component, Suspense, useLayoutEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Location, Player } from "@/lib/game";
import type { Billboard, NearbyPlayer } from "@/lib/lagosHustle";
import { PlayerAvatar3D, DEFAULT_PLAYER_GLB, avatarUrlFor } from "@/components/game/PlayerAvatar3D";
import {
 CELL_CENTRES, CELL_HALF, LANE, LOOP, ROAD_END, ROAD_HALF, ROAD_LINES, WALK_SPEED, ZONE,
 buildCells, clamp, hash, LANE_LEN, lanePose, layoutLocations, locationPoint, makeLanes, nearestRoad, perimeterAt,
 ridePlan, signalPhase, stepLane, tripSeconds, walkable,
 type Cell, type Lane, type Vec,
} from "@/components/world/cityLayout";

export { locationPoint, tripSeconds };
export type ControlsRef = ComponentRef<typeof OrbitControls>;

const PAVE=.14;      // height of the pavement above the ground
const ROAD_Y=.04;    // top of the asphalt
const groundY=(x:number,z:number)=>{
 const ci=clamp(Math.round((x+35)/14),0,CELL_CENTRES.length-1),cj=clamp(Math.round((z+35)/14),0,CELL_CENTRES.length-1);
 return Math.abs(x-CELL_CENTRES[ci])<CELL_HALF&&Math.abs(z-CELL_CENTRES[cj])<CELL_HALF?PAVE:ROAD_Y;
};
const palette=["#d9c7aa","#d6b79e","#c9d3c4","#bccad1","#e0d3bb","#cbbcad","#e1c5b9","#d3d0c6"];
const pick=<T,>(arr:T[],seed:number)=>arr[seed%arr.length];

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

// ---------------------------------------------------------------------------
// Roads: two-way streets (one lane each way, double yellow centre line, edge lines, zebra crossings,
// stop lines), raised pavements round every block, kerbs, street lamps and traffic lights.
// ---------------------------------------------------------------------------
type Box={p:[number,number,number];s:[number,number,number]};
const MY=ROAD_Y+.006;
const SEGMENTS:[number,number][]=(()=>{
 const e:number[]=[-ROAD_END];ROAD_LINES.forEach(l=>e.push(l-ROAD_HALF,l+ROAD_HALF));e.push(ROAD_END);
 const out:[number,number][]=[];for(let i=0;i<e.length;i+=2)out.push([e[i],e[i+1]]);return out;
})();
const MARKS=(()=>{
 const yellow:Box[]=[],white:Box[]=[];
 for(const line of ROAD_LINES)for(const[a,b]of SEGMENTS){
  const len=b-a;if(len<1.2)continue;const mid=(a+b)/2;
  yellow.push({p:[mid,MY,line-.1],s:[len,.012,.09]},{p:[mid,MY,line+.1],s:[len,.012,.09]});
  yellow.push({p:[line-.1,MY,mid],s:[.09,.012,len]},{p:[line+.1,MY,mid],s:[.09,.012,len]});
  white.push({p:[mid,MY,line-ROAD_HALF+.28],s:[len,.012,.11]},{p:[mid,MY,line+ROAD_HALF-.28],s:[len,.012,.11]});
  white.push({p:[line-ROAD_HALF+.28,MY,mid],s:[.11,.012,len]},{p:[line+ROAD_HALF-.28,MY,mid],s:[.11,.012,len]});
 }
 for(const li of ROAD_LINES)for(const lj of ROAD_LINES)for(const sgn of [-1,1]){
  for(let k=-3;k<=3;k++){
   white.push({p:[li+sgn*3.8,MY,lj+k*.8],s:[1.1,.012,.42]});
   white.push({p:[li+k*.8,MY,lj+sgn*3.8],s:[.42,.012,1.1]});
  }
  white.push({p:[li+sgn*4.95,MY,lj-sgn*LANE],s:[.26,.012,2.4]});   // stop line for traffic arriving along x
  white.push({p:[li+sgn*LANE,MY,lj+sgn*4.95],s:[2.4,.012,.26]});   // stop line for traffic arriving along z
 }
 return{yellow,white};
})();
// Traffic light poles stand on two diagonal corners of every junction.
const SIGNAL=(()=>{
 const poles:Box[]=[],heads:Box[]=[],bulbs:Record<string,Box[]>={xr:[],xa:[],xg:[],zr:[],za:[],zg:[]};
 const rows:[string,number][]=[["r",3.1],["a",2.85],["g",2.6]];
 for(const li of ROAD_LINES)for(const lj of ROAD_LINES)for(const k of [-1,1]){
  const x=li+k*3.05,z=lj+k*3.05;
  poles.push({p:[x,PAVE+1.55,z],s:[.11,3.1,.11]});
  const hx:[number,number]=[x,z-k*.28],hz:[number,number]=[x-k*.28,z];   // head facing the horizontal road / the vertical road
  heads.push({p:[hx[0],PAVE+2.85,hx[1]],s:[.3,.78,.3]},{p:[hz[0],PAVE+2.85,hz[1]],s:[.3,.78,.3]});
  for(const[c,y]of rows){
   bulbs["x"+c].push({p:[hx[0],PAVE+y,hx[1]],s:[.36,.2,.36]});
   bulbs["z"+c].push({p:[hz[0],PAVE+y,hz[1]],s:[.36,.2,.36]});
  }
 }
 return{poles,heads,bulbs};
})();
const LAMPS=(()=>{
 const a:Xf[]=[];
 for(const cx of CELL_CENTRES)for(const cz of CELL_CENTRES)
  for(const[dx,dz]of [[3.85,2.6],[-3.85,-2.6],[2.6,-3.85],[-2.6,3.85]])a.push({position:[cx+dx,PAVE,cz+dz],scale:2.6});
 return a;
})();
/** Many boxes merged into one mesh (one draw call, no per-frame cost). */
function StaticBoxes({boxes,color,roughness=.85}:{boxes:Box[];color:string;roughness?:number}){
 const geometry=useMemo(()=>{
  if(!boxes.length)return null;
  const parts=boxes.map(b=>{const g=new THREE.BoxGeometry(1,1,1);g.scale(b.s[0],b.s[1],b.s[2]);g.translate(b.p[0],b.p[1],b.p[2]);return g;});
  const merged=mergeGeometries(parts);parts.forEach(g=>g.dispose());return merged;
 },[boxes]);
 if(!geometry)return null;
 return <mesh geometry={geometry} frustumCulled={false}><meshStandardMaterial color={color} roughness={roughness}/></mesh>;
}
function LampFallback(){
 return <Instances limit={LAMPS.length}><cylinderGeometry args={[.05,.07,2.8,6]}/><meshStandardMaterial color="#2c3a33"/>{LAMPS.map((l,i)=><Instance key={i} position={[l.position[0],PAVE+1.4,l.position[2]]}/>)}</Instances>;
}
const LIGHT_COLOURS:Record<string,string>={r:"#ff3b30",a:"#ffb300",g:"#2ee66b"};
function TrafficLights(){
 const mats=useRef<Record<string,THREE.MeshStandardMaterial|null>>({});
 const geos=useMemo(()=>{
  const out:Record<string,THREE.BufferGeometry>={};
  for(const key of Object.keys(SIGNAL.bulbs)){
   const parts=SIGNAL.bulbs[key].map(b=>{const g=new THREE.BoxGeometry(1,1,1);g.scale(b.s[0],b.s[1],b.s[2]);g.translate(b.p[0],b.p[1],b.p[2]);return g;});
   out[key]=mergeGeometries(parts);parts.forEach(g=>g.dispose());
  }
  return out;
 },[]);
 useFrame(({clock})=>{
  const s=signalPhase(clock.elapsedTime);
  const set=(key:string,on:boolean)=>{const m=mats.current[key];if(m)m.emissiveIntensity=on?2.2:.05;};
  set("xr",!s.h);set("xa",s.hAmber);set("xg",s.h&&!s.hAmber);
  set("zr",!s.v);set("za",s.vAmber);set("zg",s.v&&!s.vAmber);
 });
 return <group>
  <StaticBoxes boxes={SIGNAL.poles} color="#2a2f2d"/>
  <StaticBoxes boxes={SIGNAL.heads} color="#1c201f"/>
  {Object.keys(geos).map(key=><mesh key={key} geometry={geos[key]} frustumCulled={false}><meshStandardMaterial ref={m=>{mats.current[key]=m;}} color={LIGHT_COLOURS[key[1]]} emissive={LIGHT_COLOURS[key[1]]} emissiveIntensity={.05}/></mesh>)}
 </group>;
}
function Roads({cells,lite}:{cells:Cell[];lite:boolean}){
 return <group>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.03,0]} receiveShadow><planeGeometry args={[240,240]}/><meshStandardMaterial color="#86a07a" roughness={1}/></mesh>
  {ROAD_LINES.map(l=><mesh key={"h"+l} position={[0,0,l]} receiveShadow><boxGeometry args={[ROAD_END*2,ROAD_Y*2,ROAD_HALF*2]}/><meshStandardMaterial color="#3a3f42" roughness={.95}/></mesh>)}
  {ROAD_LINES.map(l=><mesh key={"v"+l} position={[l,0,0]} receiveShadow><boxGeometry args={[ROAD_HALF*2,ROAD_Y*2,ROAD_END*2]}/><meshStandardMaterial color="#3a3f42" roughness={.95}/></mesh>)}
  <Instances limit={cells.length} receiveShadow frustumCulled={false}><boxGeometry args={[CELL_HALF*2,.2,CELL_HALF*2]}/><meshStandardMaterial color="#bdb8ab" roughness={.95}/>{cells.map(c=><Instance key={`${c.ci}-${c.cj}`} position={[c.cx,PAVE-.1,c.cz]}/>)}</Instances>
  <Instances limit={cells.length*4} frustumCulled={false}><boxGeometry args={[1,1,1]}/><meshStandardMaterial color="#d6d1c4" roughness={.9}/>{cells.flatMap(c=>[[0,-1],[0,1],[-1,0],[1,0]].map(([dx,dz],i)=><Instance key={`${c.ci}-${c.cj}-${i}`} position={[c.cx+dx*(CELL_HALF-.09),PAVE+.005,c.cz+dz*(CELL_HALF-.09)]} scale={dx===0?[CELL_HALF*2,.03,.18]:[.18,.03,CELL_HALF*2]}/>))}</Instances>
  <Instances limit={cells.length} frustumCulled={false}><boxGeometry args={[ZONE*2+.4,.03,ZONE*2+.4]}/><meshStandardMaterial color="#79a063" roughness={1}/>{cells.filter(c=>c.type==="house"||c.type==="park").map(c=><Instance key={`${c.ci}-${c.cj}`} position={[c.cx,PAVE+.01,c.cz]}/>)}</Instances>
  <Instances limit={cells.length} frustumCulled={false}><boxGeometry args={[ZONE*2+.4,.03,ZONE*2+.4]}/><meshStandardMaterial color="#a79f92" roughness={1}/>{cells.filter(c=>c.type==="market").map(c=><Instance key={`${c.ci}-${c.cj}`} position={[c.cx,PAVE+.01,c.cz]}/>)}</Instances>
  <StaticBoxes boxes={MARKS.white} color="#eceadf"/>
  <StaticBoxes boxes={MARKS.yellow} color="#e8b923"/>
  {!lite&&<TrafficLights/>}
  {!lite&&<GlbBoundary fallback={<LampFallback/>}><Suspense fallback={null}><InstancedGlb url={STREETS+"Streetlight_Single.glb"} items={LAMPS} castShadow/></Suspense></GlbBoundary>}
 </group>;
}
function Waterfront(){
 return <group>
  <mesh position={[48.4,PAVE/2-.05,0]} receiveShadow><boxGeometry args={[5.6,PAVE+.1,112]}/><meshStandardMaterial color="#b3aea1" roughness={.95}/></mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[62,-.06,0]}><planeGeometry args={[24,140]}/><meshStandardMaterial color="#438c9b" roughness={.25} metalness={.15}/></mesh>
  {Array.from({length:12},(_,i)=><mesh key={i} position={[62,-.04,-60+i*11]}><boxGeometry args={[24,.02,.08]}/><meshStandardMaterial color="#8bc5c7" transparent opacity={.35}/></mesh>)}
 </group>;
}

// ---------------------------------------------------------------------------
// Buildings. Windows are painted on a facade texture, one storey = one row.
// ---------------------------------------------------------------------------
const FLOOR_H=2.2;
const facadeCache=new Map<string,THREE.CanvasTexture>();
function facadeTexture(base:string,cols:number,floors:number,doorCol:number,shop:boolean){
 if(typeof document==="undefined")return null;
 const key=`${base}|${cols}|${floors}|${doorCol}|${shop}`;
 const cached=facadeCache.get(key);if(cached)return cached;
 const cw=48,ch=52,c=document.createElement("canvas");c.width=cols*cw;c.height=floors*ch;
 const g=c.getContext("2d");if(!g)return null;
 g.fillStyle=base;g.fillRect(0,0,c.width,c.height);
 for(let f=0;f<floors;f++){
  const y0=(floors-1-f)*ch;
  for(let i=0;i<cols;i++){
   const x0=i*cw,ground=f===0;
   if(ground&&i===doorCol){
    g.fillStyle="#4d3b2d";g.fillRect(x0+11,y0+10,cw-22,ch-10);
    g.fillStyle="#8a6a4c";g.fillRect(x0+13,y0+12,cw-26,ch-14);
    g.fillStyle="#d8c07a";g.fillRect(x0+cw-19,y0+ch*.55,3,3);
    continue;
   }
   const wx=x0+8,wy=y0+(ground&&shop?13:11),ww=cw-16,wh=ground&&shop?ch-17:ch-24;
   g.fillStyle="#f1eee4";g.fillRect(wx-2,wy-2,ww+4,wh+4);
   const gr=g.createLinearGradient(0,wy,0,wy+wh);gr.addColorStop(0,"#9cc3d3");gr.addColorStop(1,"#4d7385");
   const lit=hash(`${key}${f}${i}`)%7===0;
   g.fillStyle=lit?"#f0d58a":gr;g.fillRect(wx,wy,ww,wh);
   g.fillStyle="rgba(255,255,255,.28)";g.beginPath();g.moveTo(wx,wy);g.lineTo(wx+ww*.55,wy);g.lineTo(wx,wy+wh*.7);g.closePath();g.fill();
   g.fillStyle="#f1eee4";g.fillRect(wx+ww/2-1,wy,2,wh);
   g.fillStyle="rgba(0,0,0,.18)";g.fillRect(wx-2,wy+wh+2,ww+4,3);
  }
  g.fillStyle="rgba(0,0,0,.14)";g.fillRect(0,y0,c.width,3);
 }
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
 facadeCache.set(key,t);return t;
}
const wallMats=new Map<string,THREE.MeshStandardMaterial>();
function wallMaterial(base:string,cols:number,floors:number,doorCol:number,shop:boolean){
 const key=`${base}|${cols}|${floors}|${doorCol}|${shop}`;
 let m=wallMats.get(key);
 if(!m){const map=facadeTexture(base,cols,floors,doorCol,shop);m=new THREE.MeshStandardMaterial({color:map?"#ffffff":base,map:map??undefined,roughness:.85});wallMats.set(key,m);}
 return m;
}
const roofMat=new THREE.MeshStandardMaterial({color:"#8b857a",roughness:.95});
const trimMat=new THREE.MeshStandardMaterial({color:"#a9a396",roughness:.9});
function Block({w,d,floors,tint,facing,shop=true,y=PAVE}:{w:number;d:number;floors:number;tint:number;facing:number;shop?:boolean;y?:number}){
 const base=pick(palette,tint),h=floors*FLOOR_H;
 const colsW=Math.max(2,Math.round(w/1.15)),colsD=Math.max(2,Math.round(d/1.15));
 const materials=useMemo(()=>[
  wallMaterial(base,colsD,floors,-1,shop),wallMaterial(base,colsD,floors,-1,shop),roofMat,roofMat,
  wallMaterial(base,colsW,floors,Math.floor(colsW/2),shop),wallMaterial(base,colsW,floors,-1,shop),
 ],[base,colsW,colsD,floors,shop]);
 const extras=hash(`x${tint}${floors}`)%3;
 return <group position={[0,y,0]} rotation={[0,facing,0]}>
  <mesh position={[0,h/2,0]} material={materials} castShadow receiveShadow><boxGeometry args={[w,h,d]}/></mesh>
  <mesh position={[0,h+.12,0]} material={trimMat} castShadow><boxGeometry args={[w+.16,.24,d+.16]}/></mesh>
  <mesh position={[((Math.floor(colsW/2)+.5)/colsW-.5)*w,1.95,d/2+.4]} material={trimMat}><boxGeometry args={[1.5,.14,.8]}/></mesh>
  {extras===0&&<mesh position={[w*.22,h+.55,-d*.18]} castShadow><boxGeometry args={[1,.6,.8]}/><meshStandardMaterial color="#9aa3a6"/></mesh>}
  {extras===1&&floors>=3&&<mesh position={[-w*.2,h+.9,d*.1]} castShadow><cylinderGeometry args={[.55,.55,1.2,10]}/><meshStandardMaterial color="#6c7a82"/></mesh>}
 </group>;
}
function House({cell}:{cell:Cell}){
 return <group position={[cell.cx,PAVE+.02,cell.cz]} rotation={[0,cell.rot,0]}>
  <mesh position={[0,1.05,0]} castShadow receiveShadow><boxGeometry args={[4.4,2.1,3.4]}/><meshStandardMaterial color={pick(palette,cell.tint)} roughness={.9}/></mesh>
  <mesh position={[0,2.55,0]} rotation={[0,Math.PI/4,0]} castShadow><coneGeometry args={[3.5,1.5,4]}/><meshStandardMaterial color="#9b5b43" roughness={.9}/></mesh>
  <mesh position={[0,.7,1.72]}><boxGeometry args={[.8,1.4,.06]}/><meshStandardMaterial color="#5a4331"/></mesh>
 </group>;
}
function Tree({x,z,s=1}:{x:number;z:number;s?:number}){
 return <group position={[x,PAVE,z]}><mesh position={[0,.8*s,0]}><cylinderGeometry args={[.12*s,.2*s,1.6*s,6]}/><meshStandardMaterial color="#76583e"/></mesh><mesh position={[0,2*s,0]} castShadow><sphereGeometry args={[.95*s,8,6]}/><meshStandardMaterial color="#4c8550" flatShading/></mesh></group>;
}
const TREE_SPOTS:[number,number][]=[[-1.8,-1.7],[1.9,-1.2],[-1.2,1.9],[1.7,1.8],[0,-.1]];
function ParkTrees({cells}:{cells:Cell[]}){
 return <>{cells.flatMap(c=>TREE_SPOTS.slice(0,3+hash(`t${c.ci}${c.cj}`)%3).map(([dx,dz],i)=><Tree key={`${c.ci}-${c.cj}-${i}`} x={c.cx+dx} z={c.cz+dz} s={.85+(i%3)*.15}/>))}</>;
}
function ParkTreesGlb({cells}:{cells:Cell[]}){
 const items=useMemo(()=>cells.flatMap(c=>TREE_SPOTS.slice(0,3+hash(`t${c.ci}${c.cj}`)%3).map(([dx,dz],i):Xf=>({position:[c.cx+dx,PAVE,c.cz+dz],scale:3+(i%3)*.5}))),[cells]);
 return <InstancedGlb url={SUBURBAN+"tree_large.glb"} items={items} castShadow/>;
}
function Houses({cells,lite}:{cells:Cell[];lite:boolean}){
 const fallback=<>{cells.map(c=><House key={`${c.ci}-${c.cj}`} cell={c}/>)}</>;
 const groups=useMemo(()=>{
  const g:Record<string,Xf[]>={};
  cells.forEach(c=>{const key="house_type"+String(c.houseKey).padStart(2,"0");(g[key]=g[key]||[]).push({position:[c.cx,PAVE+.03,c.cz],rotationY:c.rot,scale:3.5});});
  return g;
 },[cells]);
 if(lite)return fallback;
 return <GlbBoundary fallback={fallback}><Suspense fallback={fallback}>{Object.entries(groups).map(([key,items])=><InstancedGlb key={key} url={SUBURBAN+key+".glb"} items={items} center castShadow/>)}</Suspense></GlbBoundary>;
}
const MARKET_LABELS=["FRESH FOOD","PHONE ACCESSORIES","MARKET STALL"];
function MarketCell({cell}:{cell:Cell}){
 return <group position={[cell.cx,PAVE+.02,cell.cz]}>
  {[[-1.35,-1.35],[1.35,-1.35],[-1.35,1.35],[1.35,1.35]].map(([x,z],i)=><group key={i} position={[x,0,z]} rotation={[0,i<2?0:Math.PI,0]} scale={.9}>
   <mesh position={[0,1.7,0]} castShadow><boxGeometry args={[2.3,.1,1.7]}/><meshStandardMaterial color={(i+cell.ci)%2?"#b34d32":"#e0b34d"}/></mesh>
   <mesh position={[0,.7,-.1]} castShadow><boxGeometry args={[2,1.1,1.1]}/><meshStandardMaterial color="#8b6040"/></mesh>
   {[-1,1].map(s=><mesh key={s} position={[s*1,.85,.65]}><boxGeometry args={[.07,1.7,.07]}/><meshStandardMaterial color="#554632"/></mesh>)}
  </group>)}
  <Html position={[0,3,0]} center distanceFactor={17} pointerEvents="none"><div className="rounded bg-[#172a25]/90 px-2 py-1 text-[8px] font-black text-amber-100">{MARKET_LABELS[hash(`m${cell.ci}${cell.cj}`)%3]}</div></Html>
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
function CityBuildings({cells,locations,billboards,lite,selectedId,onSelect}:{cells:Cell[];locations:Location[];billboards:Billboard[];lite:boolean;selectedId?:string|number|null;onSelect:(l:Location)=>void}){
 const byId=useMemo(()=>{const m=new Map<string,Location>();locations.forEach(l=>m.set(String(l.id),l));return m;},[locations]);
 const houses=useMemo(()=>cells.filter(c=>c.type==="house"),[cells]);
 const parks=useMemo(()=>cells.filter(c=>c.type==="park"),[cells]);
 return <group>
  {houses.length>0&&<Houses cells={houses} lite={lite}/>}
  {parks.length>0&&(lite?<ParkTrees cells={parks}/>:<GlbBoundary fallback={<ParkTrees cells={parks}/>}><Suspense fallback={<ParkTrees cells={parks}/>}><ParkTreesGlb cells={parks}/></Suspense></GlbBoundary>)}
  {cells.filter(c=>c.type==="market").map(c=><MarketCell key={`${c.ci}-${c.cj}`} cell={c}/>)}
  {cells.filter(c=>c.type==="tower").map(c=>{
   const w=4.2+(c.tint%4)*.3,d=4.2+(c.floors%3)*.35,h=c.floors*FLOOR_H,board=c.billboard!==undefined?billboards[c.billboard]:undefined;
   return <group key={`${c.ci}-${c.cj}`} position={[c.cx,0,c.cz]}>
    <Block w={Math.min(w,ZONE*2)} d={Math.min(d,ZONE*2)} floors={c.floors} tint={c.tint} facing={c.rot} shop={c.tint%2===0}/>
    {board&&<RoofBoard item={board} x={0} y={PAVE+h+.25} z={0}/>}
   </group>;
  })}
  {cells.filter(c=>c.type==="location"&&c.slot).map(c=>{
   const slot=c.slot!,loc=byId.get(slot.id);if(!loc)return null;
   const floors=2+hash(slot.id+"fl")%5,h=floors*FLOOR_H;
   return <group key={slot.id} position={[c.cx,0,c.cz]} onClick={e=>{e.stopPropagation();onSelect(loc);}}>
    <Block w={4.6} d={4.6} floors={floors} tint={hash(slot.id)} facing={slot.facing}/>
    <Html position={[0,PAVE+h+.9,0]} center distanceFactor={14} pointerEvents="none"><div className={"rounded-md border px-2 py-1 text-center text-[8px] font-bold tracking-wide shadow-xl "+(String(selectedId)===slot.id?"border-amber-300 bg-amber-400 text-[#17231d]":"border-white/60 bg-[#172a25]/90 text-white")}>{loc.name}</div></Html>
   </group>;
  })}
 </group>;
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
  const pickMat=(m:THREE.Material)=>BODY_MATERIALS.has(m.name)?set.body:m.name==="DarkOrange"?set.shade:set[m.name]??set.Grey;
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

// ---------------------------------------------------------------------------
// Traffic: two-way streets. Cars keep to the right, never leave their lane, never overtake,
// keep their distance and stop for red lights.
// ---------------------------------------------------------------------------
const CAR_COLOURS=["#e6e0d3","#c64f37","#416b82","#263a3a","#7a7f86","#8b2f45"];
const kindOf=(id:number)=>id%8===0?"danfo":id%11===5?"keke":id%9===4?"okada":"car";
function Traffic({lite=false}:{lite?:boolean}){
 const lanes=useMemo<Lane[]>(()=>makeLanes(i=>i%3===0?2:1),[]);
 const cars=useMemo(()=>lanes.flatMap((lane,li)=>lane.cars.map(c=>({id:c.id,lane:li,kind:kindOf(c.id),color:kindOf(c.id)==="danfo"?"#f2c431":kindOf(c.id)==="keke"?"#d9a82d":pick(CAR_COLOURS,c.id)}))),[lanes]);
 const refs=useRef<Record<number,THREE.Group|null>>({});
 useFrame(({clock},dt)=>{
  const sig=signalPhase(clock.elapsedTime),step=Math.min(dt,.1);
  lanes.forEach(lane=>{
   stepLane(lane,step,sig);
   lane.cars.forEach(c=>{
    const g=refs.current[c.id];if(!g)return;
    const p=lanePose(lane,c.s);
    g.position.set(p.x,ROAD_Y,p.z);g.rotation.y=p.yaw;
    g.scale.setScalar(clamp(Math.min(c.s,LANE_LEN-c.s)/3,.001,1));
   });
  });
 });
 return <group>{cars.map(c=>{
  const file:CarFile|null=lite?null:c.kind==="danfo"?"Taxi":c.kind==="car"?CAR_MODELS[c.id%CAR_MODELS.length]:null;
  return <group key={c.id} ref={el=>{refs.current[c.id]=el;}}><Vehicle kind={c.kind} file={file} color={c.color} scale={c.kind==="danfo"?.95:.9}/></group>;
 })}</group>;
}

// ---------------------------------------------------------------------------
// Movement helpers
// ---------------------------------------------------------------------------
/** Turn smoothly towards an angle instead of snapping. */
function faceAngle(g:THREE.Object3D,target:number,dt:number,rate=10){
 const diff=((target-g.rotation.y+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;
 g.rotation.y+=diff*(1-Math.exp(-rate*dt));
}
const RIDE_LOOK:Record<string,{file:CarFile;color:string;scale:number}>={
 danfo:{file:"Taxi",color:"#f2c431",scale:.95},
 uber:{file:"NormalCar1",color:"#1f2933",scale:.9},
 indrive:{file:"SportsCar2",color:"#2e9e5b",scale:.9},
 suv:{file:"SUV",color:"#3b4a5a",scale:.95},
};
const roadFacing=(z:number)=>z>=nearestRoad(z)?Math.PI:0;

/** The player. Rides: a car drives up to the door, you walk to it and get in, it drives you to the destination door and you get out. */
function Avatar({start,end,moving,player,animation,rideMode=null}:{start:Vec;end:Vec;moving:boolean;player:Player;animation?:string;rideMode?:string|null}){
 const person=useRef<THREE.Group>(null),car=useRef<THREE.Group>(null),speedRef=useRef(0);
 const planRef=useRef<{plan:ReturnType<typeof ridePlan>;t0:number}|null>(null);
 const[walking,setWalking]=useState(false);
 const look=RIDE_LOOK[rideMode??"danfo"]??RIDE_LOOK.danfo;
 useMemo(()=>{try{Object.values(RIDE_LOOK).forEach(l=>useLoader.preload(OBJLoader,CARS_DIR+l.file+".obj"));}catch{/* optional */}},[]);
 const idlePos=useMemo(()=>walkable(end),[end[0],end[1]]);// eslint-disable-line react-hooks/exhaustive-deps
 useFrame(({clock},dt)=>{
  const p=person.current,c=car.current;if(!p||!c)return;
  if(!moving){
   planRef.current=null;c.visible=false;p.visible=true;speedRef.current=0;
   p.position.set(idlePos[0],groundY(idlePos[0],idlePos[1]),idlePos[1]);
   faceAngle(p,roadFacing(idlePos[1]),dt,6);
   if(walking)setWalking(false);
   return;
  }
  if(!planRef.current)planRef.current={plan:ridePlan(start,end,rideMode??"danfo"),t0:clock.elapsedTime};
  const{plan,t0}=planRef.current,s=plan.at(clock.elapsedTime-t0);
  c.visible=s.car.visible;c.position.set(s.car.x,ROAD_Y,s.car.z);c.rotation.y=s.car.yaw;
  p.visible=s.person.visible;p.position.set(s.person.x,groundY(s.person.x,s.person.z),s.person.z);
  faceAngle(p,s.person.yaw,dt,12);
  speedRef.current=s.person.walking?WALK_SPEED:0;
  if(s.person.walking!==walking)setWalking(s.person.walking);
 });
 return <>
  <group ref={car} visible={false}><Vehicle kind="car" file={look.file} color={look.color} scale={look.scale}/></group>
  <group ref={person} position={[idlePos[0],PAVE,idlePos[1]]}>
   <PlayerAvatar3D url={avatarUrlFor(player.gender)} name={player.display_name||player.username||"You"} animation={walking?"walk":(animation||"idle")} speedRef={speedRef} style={{skin:player.skin_tone,hair:player.hair_style,hairColor:player.hair_color,shirt:player.shirt_color||player.avatar,outfit:player.outfit_style}} scale={.8}/>
  </group>
 </>;
}
function RemotePlayer({player,position,onSelect}:{player:NearbyPlayer;position:Vec;onSelect?:(p:NearbyPlayer)=>void}){
 const ref=useRef<THREE.Group>(null),speedRef=useRef(0);
 const target=useMemo(()=>walkable(position),[position[0],position[1]]);// eslint-disable-line react-hooks/exhaustive-deps
 const[walking,setWalking]=useState(false);
 useFrame((_,dt)=>{
  const g=ref.current;if(!g)return;
  const px=g.position.x,pz=g.position.z;
  g.position.x=THREE.MathUtils.damp(g.position.x,target[0],5,dt);
  g.position.z=THREE.MathUtils.damp(g.position.z,target[1],5,dt);
  g.position.y=groundY(g.position.x,g.position.z);
  const dx=g.position.x-px,dz=g.position.z-pz,v=Math.hypot(dx,dz)/Math.max(dt,.001);
  speedRef.current=v;
  if(v>.25)faceAngle(g,Math.atan2(dx,dz),dt);
  const w=v>.25;if(w!==walking)setWalking(w);
 });
 return <group ref={ref} position={[target[0],PAVE,target[1]]}><PlayerAvatar3D url={DEFAULT_PLAYER_GLB} name={player.display_name||player.username} style={{skin:player.skin_tone,hair:player.hair_style,hairColor:player.hair_color,shirt:player.shirt_color||player.avatar,outfit:player.outfit_style}} onClick={()=>onSelect?.(player)} animation={walking?"walk":"idle"} speedRef={speedRef} scale={.72}/></group>;
}

// ---------------------------------------------------------------------------
// City NPCs: the same character model as the player, in their own clothes, strolling round the
// pavement of a block. They stop for a moment now and then. They never walk through buildings.
// ---------------------------------------------------------------------------
const NPC_HAIR=["black","dark_brown","brown","black","burgundy","dark_brown","black","blonde"];
const NPC_SKIN=["#ffffff","#e2c3a6","#c89d7c","#a97a5a","#8f6446","#f3d9c0"];
const NPC_TOPS=["#c0392b","#2c6fbb","#e8e1d0","#2f8f5b","#f2b632","#6b3fa0","#1f2933","#d6568b","#e07b39","#3f7f8c"];
const NPC_BOTTOMS=["#2b3445","#3a3a37","#5a4535","#1f2a44","#46505c","#6a5a3a"];
const NPC_SHOES=["#1c1b1a","#f2f2f2","#5a3b25","#2c3e66"];
type Npc={id:number;cx:number;cz:number;dir:1|-1;speed:number;moveT:number;pauseT:number;phase:number;p0:number;hair:string;skin:string;top:string;bottom:string;shoes:string;scale:number};
const NPCS:Npc[]=(()=>{
 const out:Npc[]=[];
 for(let i=0;i<14;i++){
  const ci=(i*5+1)%CELL_CENTRES.length,cj=(i*7+2+Math.floor(i/6))%CELL_CENTRES.length;
  out.push({id:i,cx:CELL_CENTRES[ci],cz:CELL_CENTRES[cj],dir:i%2?1:-1,speed:1.1+(i%4)*.18,moveT:9+(i%3)*3,pauseT:2+(i%4),phase:i*3.1,p0:(hash(`p${i}`)%100)/100*8*LOOP,hair:pick(NPC_HAIR,i),skin:pick(NPC_SKIN,i+2),top:pick(NPC_TOPS,i*3+1),bottom:pick(NPC_BOTTOMS,i*5+2),shoes:pick(NPC_SHOES,i*2),scale:.74+(i%3)*.04});
 }
 return out;
})();
function CityPerson({npc,simple=false}:{npc:Npc;simple?:boolean}){
 const ref=useRef<THREE.Group>(null),speedRef=useRef(0);
 const[walking,setWalking]=useState(false);
 const cycle=npc.moveT+npc.pauseT;
 useFrame(({clock},dt)=>{
  const g=ref.current;if(!g)return;
  const t=clock.elapsedTime+npc.phase,n=Math.floor(t/cycle),c=t-n*cycle;
  const w=c<npc.moveT,P=npc.p0+npc.speed*(n*npc.moveT+Math.min(c,npc.moveT));
  const q=perimeterAt(npc.cx,npc.cz,P,npc.dir);
  g.position.set(q.x,PAVE,q.z);
  faceAngle(g,Math.atan2(q.dx,q.dz),dt,8);
  speedRef.current=w?npc.speed:0;
  if(w!==walking)setWalking(w);
 });
 return <group ref={ref}>{simple
  ?<><mesh position={[0,.72,0]}><capsuleGeometry args={[.2,.65,4,7]}/><meshStandardMaterial color={npc.top}/></mesh><mesh position={[0,1.34,0]}><sphereGeometry args={[.19,10,8]}/><meshStandardMaterial color="#754b37"/></mesh></>
  :<PlayerAvatar3D url={DEFAULT_PLAYER_GLB} name="" animation={walking?"walk":"idle"} speedRef={speedRef} style={{hairColor:npc.hair}} skinTint={npc.skin} clothes={{top:npc.top,bottom:npc.bottom,shoes:npc.shoes}} scale={npc.scale}/>}</group>;
}
function CityPeople({lite}:{lite:boolean}){
 return <group>{NPCS.map(n=>lite
  ?<CityPerson key={n.id} npc={n} simple/>
  :<GlbBoundary key={n.id} fallback={null}><Suspense fallback={null}><CityPerson npc={n}/></Suspense></GlbBoundary>)}</group>;
}

// ---------------------------------------------------------------------------
// Pins
// ---------------------------------------------------------------------------
function Pin({location,selected,onSelect}:{location:Location;selected:boolean;onSelect:(location:Location)=>void}) {
 const [x,z]=locationPoint(location);
 const color=selected?"#f4c451":"#20a879";
 return <group position={[x,PAVE,z]} onClick={(event)=>{event.stopPropagation();onSelect(location);}}>
  <mesh position={[0,.18,0]} castShadow>
   <cylinderGeometry args={[.035,.13,.36,8]}/>
   <meshStandardMaterial color={color} emissive={color} emissiveIntensity={selected?.35:.12}/>
  </mesh>
  <mesh position={[0,.43,0]} castShadow>
   <sphereGeometry args={[selected?.24:.18,12,10]}/>
   <meshStandardMaterial color={color} emissive={color} emissiveIntensity={selected?.45:.18}/>
  </mesh>
  {selected&&<mesh position={[0,.02,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.5,.62,28]}/><meshBasicMaterial color="#f4c451"/></mesh>}
 </group>;
}

export function CityScene({locations,player,selected,onSelect,moving,travelTarget,controlsRef,cameraTarget,billboards=[],nearby=[],onPlayerSelect,lite=false,avatarAnimation,rideMode=null}:{locations:Location[];player:Player;selected:Location|null;onSelect:(l:Location)=>void;moving:boolean;travelTarget:[number,number];controlsRef:RefObject<ControlsRef|null>;cameraTarget:[number,number];billboards?:Billboard[];nearby?:NearbyPlayer[];onPlayerSelect?:(p:NearbyPlayer)=>void;lite?:boolean;avatarAnimation?:string;rideMode?:string|null}){
 void controlsRef;void cameraTarget;
 // Every location gets its own block (never on a road); this must run before anything asks for a door position.
 const cells=useMemo(()=>{layoutLocations(locations);return buildCells(billboards.length);},[locations,billboards.length]);
 const current=locations.find(l=>l.id===player.location_id),start:Vec=current?locationPoint(current):[0,0];
 return <>
  <color attach="background" args={["#b9cbb6"]}/><fog attach="fog" args={["#b9cbb6",80,150]}/>
  <ambientLight intensity={1.1}/><hemisphereLight args={["#e7f4ff","#71856c",1.1]}/>
  <directionalLight position={[-34,52,26]} intensity={2.1} castShadow={!lite} shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-62} shadow-camera-right={62} shadow-camera-top={62} shadow-camera-bottom={-62} shadow-camera-near={1} shadow-camera-far={160} shadow-bias={-.0004}/>
  <Roads cells={cells} lite={lite}/>
  <CityBuildings cells={cells} locations={locations} billboards={billboards} lite={lite} selectedId={selected?.id} onSelect={onSelect}/>
  <Waterfront/>
  <Traffic lite={lite}/>
  <CityPeople lite={lite}/>
  {locations.map(l=><Pin key={String(l.id)} location={l} selected={selected?.id===l.id} onSelect={onSelect}/>)}
  <Avatar start={start} end={travelTarget} moving={moving} player={player} animation={avatarAnimation} rideMode={rideMode}/>
  {nearby.filter(p=>p.user_id!==player.id).map((p,i)=>{
   const[x,z]=start,angle=i*2.399,radius=1.3+Math.floor(i/8)*.8;
   const px=Number.isFinite(Number(p.map_x))?(Number(p.map_x)-50)*.78:x+Math.cos(angle)*radius;
   const pz=Number.isFinite(Number(p.map_y))?(Number(p.map_y)-50)*.78:z+Math.sin(angle)*radius;
   return <RemotePlayer key={p.user_id} player={p} position={[px,pz]} onSelect={onPlayerSelect}/>;
  })}
 </>;
}
