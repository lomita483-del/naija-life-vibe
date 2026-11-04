import type { Location } from "@/lib/game";
import type { ThreeEvent } from "@react-three/fiber";
import type { ReactNode } from "react";

function Prop({position,size,color,rotation=0}:{position:[number,number,number];size:[number,number,number];color:string;rotation?:number}){
 return <mesh position={position} rotation={[0,rotation,0]} castShadow receiveShadow><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={.72}/></mesh>;
}
function Seat({x,z,color="#315a55"}:{x:number;z:number;color?:string}){
 return <group position={[x,0,z]}><Prop position={[0,.55,0]} size={[1.2,.22,1]} color={color}/><Prop position={[0,.95,-.38]} size={[1.2,.8,.2]} color={color}/><Prop position={[-.45,.25,0]} size={[.12,.5,.12]} color="#343b3b"/><Prop position={[.45,.25,0]} size={[.12,.5,.12]} color="#343b3b"/></group>;
}
function Counter({x,z,w=3,color="#87603d"}:{x:number;z:number;w?:number;color?:string}){
 return <group><Prop position={[x,.65,z]} size={[w,1.3,1.1]} color={color}/><Prop position={[x,.04,z]} size={[w+.2,.08,1.3]} color="#c5a87d"/></group>;
}
function Shelf({x,z,color="#a06d45"}:{x:number;z:number;color?:string}){
 return <group><Prop position={[x,1.4,z]} size={[2.1,2.8,.45]} color={color}/>{[.55,1.3,2.05].map(y=><Prop key={y} position={[x,y,z+.27]} size={[2.15,.08,.58]} color="#d7c7a8"/>)}</group>;
}
function Screen({x,z,color="#153e54"}:{x:number;z:number;color?:string}){
 return <group><Prop position={[x,2.6,z]} size={[5,2.2,.22]} color="#202b31"/><Prop position={[x,2.6,z+.13]} size={[4.7,1.9,.06]} color={color}/></group>;
}

export function MichaelCityInteriorRoom({location,onFloorClick}:{location:Location;onFloorClick:(x:number,z:number)=>void}){
 const text=(String(location.name??"")+" "+String(location.icon??"")).toLowerCase();
 const airport=/airport/.test(text),stadium=/stadium/.test(text),club=/club|nightlife/.test(text),bar=/bar|lounge/.test(text);
 const hospital=/hospital|pharmacy/.test(text),police=/police|efcc/.test(text),education=/university|school|library/.test(text);
 const court=/court|government|city hall|license|office|employment|job board/.test(text);
 const retail=/market|food|shop|boutique|grocery|convenience|black market/.test(text);
 const transport=/transit|train|busstop/.test(text),port=/seaport/.test(text),casino=/casino/.test(text),cinema=/movie|cinema/.test(text);
 const fuel=/gas station/.test(text),dealer=/dealership/.test(text);
 const home=/residential|estate|house|home/.test(text);
 const category=airport?"Airport terminal":hospital?"Healthcare":police?"Security offices":education?"University":court?"Civic / legal office":retail?"Market / retail":transport?"Transport terminal":port?"Seaport":casino?"Casino":cinema?"Cinema":club?"Nightlife":bar?"Lounge / bar":fuel?"Fuel station":dealer?"Vehicle showroom":home?"Residential":"Public venue";
 const floor=(e:ThreeEvent<PointerEvent>)=>onFloorClick(e.point.x,e.point.z);
 let props:ReactNode=null;
 if(airport||transport){
  props=<><Counter x={-7} z={-5} w={5} color="#456f8a"/><Counter x={0} z={-5} w={5} color="#456f8a"/><Counter x={7} z={-5} w={5} color="#456f8a"/><Screen x={0} z={-8} color="#184e65"/>{[-7,-3,1,5,9].map(x=><Seat key={x} x={x} z={4}/>)}</>;
 }else if(hospital){
  <></>;
  props=<><Counter x={0} z={-6} w={6} color="#e8eeee"/><Shelf x={-9} z={-2} color="#dbe7e6"/><Shelf x={9} z={-2} color="#dbe7e6"/>{[-5,2].map(x=><group key={x}><Prop position={[x,1.1,4]} size={[3.4,.35,1.7]} color="#e8ecea"/><Prop position={[x,1.55,3.2]} size={[3.4,.55,.25]} color="#f8f8f4"/></group>)}</>;
 }else if(police){
  props=<><Counter x={-5} z={-5} w={4} color="#334e66"/><Counter x={5} z={-5} w={4} color="#334e66"/><Shelf x={-9} z={1} color="#526778"/><Prop position={[7,1.2,4]} size={[4,2.4,1.2]} color="#5b6c73"/><Prop position={[7,1.3,4.7]} size={[3.8,2.2,.1]} color="#9babb2"/></>;
 }else if(education){
  props=<><Screen x={0} z={-7} color="#244e68"/>{[-7,-2.5,2.5,7].map(x=><group key={x}><Counter x={x} z={-1} w={2.3} color="#9b704d"/><Counter x={x} z={3} w={2.3} color="#9b704d"/></group>)}<Shelf x={-10} z={-3}/></>;
 }else if(court){
  props=<><Counter x={0} z={-6} w={7} color="#6c533d"/>{[-6,-2,2,6].map(x=><Seat key={x} x={x} z={1} color="#6a533f"/>)}<Prop position={[0,1.2,4]} size={[3.5,2.4,1.2]} color="#7a5a3e"/><Screen x={0} z={-8} color="#463d34"/></>;
 }else if(retail){
  props=<><Shelf x={-9} z={-3}/><Shelf x={-4} z={-3}/><Shelf x={4} z={-3}/><Shelf x={9} z={-3}/><Counter x={0} z={5} w={5} color="#8c5837"/>{[-7,0,7].map(x=><Seat key={x} x={x} z={1} color="#9d714c"/>)}</>;
 }else if(port){
  props=<>{[-8,-3,2,7].map((x,i)=><Prop key={x} position={[x,1.1,-2]} size={[3.6,2.2,2.2]} color={i%2?"#b65d45":"#416f8e"}/>)}<Prop position={[0,3,-6]} size={[.45,6,.45]} color="#5e686b"/><Prop position={[3,5,-6]} size={[5,.35,.35]} color="#e2a64e"/><Counter x={0} z={5} w={5}/></>;
 }else if(casino){
  props=<>{[-6,0,6].map(x=><group key={x}><Prop position={[x,1.1,0]} size={[3,2.2,2.2]} color="#593d71"/><Prop position={[x,2.35,0]} size={[2.5,.2,1.8]} color="#d3b25f"/></group>)}<Counter x={0} z={-6} w={7} color="#583f69"/><Seat x={-8} z={5}/><Seat x={8} z={5}/></>;
 }else if(cinema){
  props=<><Screen x={0} z={-8} color="#111c2b"/>{[-6,-2,2,6].map(x=><Seat key={x} x={x} z={-2}/>) }{[-6,-2,2,6].map(x=><Seat key={"b"+x} x={x} z={3}/>)}</>;
 }else if(club){
  props=<><Prop position={[0,.8,-6]} size={[6,1.6,2.2]} color="#25233d"/><Screen x={0} z={-7} color="#7b36a7"/><Prop position={[0,.15,0]} size={[10,.25,8]} color="#6a3a86"/>{[-7,7].map(x=><Seat key={x} x={x} z={4} color="#4b3563"/>)}</>;
 }else if(bar){
  props=<><Counter x={0} z={-5} w={8} color="#76492e"/>{[-7,-3,3,7].map(x=><Seat key={x} x={x} z={1}/>) }<Shelf x={-9} z={-7}/></>;
 }else if(fuel){
  props=<><Counter x={0} z={-6} w={5} color="#c63d35"/>{[-5,0,5].map(x=><group key={x}><Prop position={[x,.9,1]} size={[1.1,1.8,1.1]} color="#d8dce0"/><Prop position={[x,1.85,1]} size={[1.3,.2,1.2]} color="#d74435"/></group>)}</>;
 }else if(dealer){
  props=<><Prop position={[-5,.7,0]} size={[5,1.4,2.4]} color="#4d7e9c"/><Prop position={[5,.7,0]} size={[5,1.4,2.4]} color="#a94e45"/><Screen x={0} z={-7}/><Counter x={0} z={5} w={5}/></>;
 }else if(home){
  props=<><Prop position={[0,.5,4]} size={[5,1,2.4]} color="#8a6549"/><Prop position={[-7,1.2,-3]} size={[3,2.4,3]} color="#a57a55"/><Prop position={[7,1.2,-3]} size={[3,2.4,3]} color="#c5ad8b"/><Counter x={0} z={-6} w={4} color="#6c4934"/></>;
 }else{
  props=<><Counter x={0} z={-5} w={6}/><Seat x={-6} z={2}/><Seat x={6} z={2}/><Screen x={0} z={-8}/></>;
 }
 return <>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,0,0]} receiveShadow onClick={floor}><planeGeometry args={[25,18]}/><meshStandardMaterial color="#b9b9a9" roughness={.9}/></mesh>
  <Prop position={[0,3,-9]} size={[25,6,.5]} color="#d5d9d3"/><Prop position={[-12.5,3,0]} size={[.5,6,18]} color="#c6d0cb"/><Prop position={[12.5,3,0]} size={[.5,6,18]} color="#c6d0cb"/>
  <Prop position={[0,5.8,0]} size={[25,.25,18]} color="#eef0e8"/>
  <mesh position={[0,5.6,0]}><boxGeometry args={[1,.1,1]}/><meshStandardMaterial color="#f6e7b0" emissive="#f3d27a" emissiveIntensity={1.1}/></mesh>
  {props}
  <group position={[0,0,0]}><mesh position={[0,.02,8.65]}><boxGeometry args={[2.4,.05,.35]}/><meshStandardMaterial color="#d6b76e"/></mesh></group>
 </>;
}
