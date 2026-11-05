import { Html } from "@react-three/drei";
import * as THREE from "three";

export type VenueKind = "home"|"restaurant"|"shop"|"gym"|"salon"|"club"|"office"|"school"|"hospital"|"police"|"garage"|"stadium"|"park";
type Prop = { id:string; label:string; emoji:string; position:[number,number,number]; size:[number,number,number]; color:string };
const layouts:Record<VenueKind,Prop[]> = {
 home:[
  {id:"sofa",label:"Sit on sofa",emoji:"🛋️",position:[0,.5,2.3],size:[3.4,.8,1.1],color:"#526b58"},
  {id:"tv",label:"Watch television",emoji:"📺",position:[-5,1.1,-2.8],size:[2,.12,1.2],color:"#202729"},
  {id:"bed",label:"Sleep in bed",emoji:"🛏️",position:[5,.35,-3],size:[3,.65,3.2],color:"#8c684e"},
  {id:"kitchen",label:"Cook a meal",emoji:"🍳",position:[-5,.8,3.8],size:[2.5,1.5,1],color:"#b9b9ad"},
  {id:"dining",label:"Eat at dining table",emoji:"🍽️",position:[0,.8,-2],size:[2.1,.18,1.4],color:"#765039"},
  {id:"shower",label:"Take a shower",emoji:"🚿",position:[7,.9,3.8],size:[1.4,1.8,1.4],color:"#75b8c2"},
  {id:"toilet",label:"Use restroom",emoji:"🚽",position:[7,.4,1.2],size:[.8,.8,1],color:"#eee9df"},
  {id:"desk",label:"Use computer",emoji:"💻",position:[-2,.8,-5],size:[1.8,.15,1],color:"#704c35"}
 ],
 restaurant:[
  {id:"counter",label:"Order food",emoji:"🍲",position:[-6,1,-4],size:[4,1.7,1],color:"#8a4e2e"},
  {id:"table1",label:"Sit and eat",emoji:"🍽️",position:[-3,.8,2],size:[1.8,.18,1.4],color:"#75482f"},
  {id:"table2",label:"Join a dining table",emoji:"🥘",position:[3,.8,2],size:[1.8,.18,1.4],color:"#75482f"},
  {id:"kitchen",label:"Kitchen / chef station",emoji:"👨🏾‍🍳",position:[6,1,-4],size:[2.5,1.7,1.3],color:"#a7aaa5"},
  {id:"drinks",label:"Buy a drink",emoji:"🥤",position:[-6,.8,0],size:[1.2,1.5,1],color:"#a35a35"}
 ],
 shop:[
  {id:"shelves1",label:"Browse groceries",emoji:"🛒",position:[-4,1,-3],size:[1,2,5],color:"#c48a42"},
  {id:"shelves2",label:"Browse products",emoji:"🛍️",position:[0,1,-3],size:[1,2,5],color:"#719b81"},
  {id:"checkout",label:"Checkout / pay",emoji:"💳",position:[6,.8,4],size:[2.2,1.4,1],color:"#4f6b63"},
  {id:"display",label:"Browse display",emoji:"📦",position:[4,.8,-4],size:[2,1.5,1.5],color:"#bd9b64"}
 ],
 gym:[
  {id:"treadmill",label:"Run on treadmill",emoji:"🏃",position:[-5,.5,-3],size:[1.2,.8,2.4],color:"#343c3d"},
  {id:"weights",label:"Lift weights",emoji:"🏋️",position:[0,.7,-3],size:[2.6,1.4,.8],color:"#59636a"},
  {id:"bench",label:"Bench press",emoji:"💪",position:[4,.7,1],size:[2.6,.5,1],color:"#3e484b"},
  {id:"cycle",label:"Exercise bike",emoji:"🚴",position:[-4,.8,3],size:[1.2,1.5,1.2],color:"#2d4446"}
 ],
 salon:[
  {id:"chair1",label:"Get a haircut",emoji:"💈",position:[-3,.7,-2],size:[1.3,1.4,1.3],color:"#6b4635"},
  {id:"chair2",label:"Hair styling",emoji:"💇",position:[3,.7,-2],size:[1.3,1.4,1.3],color:"#80583d"},
  {id:"mirror",label:"Check your look",emoji:"🪞",position:[0,1.6,-6.8],size:[3,2,.12],color:"#8ab5bb"},
  {id:"wash",label:"Wash hair",emoji:"🧴",position:[5,.6,3],size:[1.5,.8,1.5],color:"#b8c7c4"}
 ],
 club:[
  {id:"dance",label:"Dance floor",emoji:"🪩",position:[0,.12,0],size:[6,.12,5],color:"#57417e"},
  {id:"dj",label:"DJ booth",emoji:"🎧",position:[0,1,-5],size:[3,1.5,1],color:"#27263d"},
  {id:"lounge",label:"Sit in VIP lounge",emoji:"🥂",position:[-5,.5,3],size:[2.8,.8,1.2],color:"#49334c"},
  {id:"bar",label:"Order refreshments",emoji:"🍹",position:[6,1,-3],size:[2.8,1.5,1],color:"#754a36"}
 ],
 office:[
  {id:"desk1",label:"Work at desk",emoji:"💻",position:[-3,.8,-2],size:[2,.15,1.2],color:"#75533b"},
  {id:"desk2",label:"Use workstation",emoji:"🖥️",position:[3,.8,-2],size:[2,.15,1.2],color:"#75533b"},
  {id:"reception",label:"Reception",emoji:"🛎️",position:[0,.8,5],size:[4,1.4,1],color:"#8d765a"},
  {id:"meeting",label:"Attend meeting",emoji:"🤝",position:[0,.8,1],size:[3,.18,1.5],color:"#6b5542"}
 ],
 school:[
  {id:"desk1",label:"Attend class",emoji:"📚",position:[-3,.8,-2],size:[1.8,.18,1.2],color:"#9b7955"},
  {id:"desk2",label:"Study",emoji:"✏️",position:[3,.8,-2],size:[1.8,.18,1.2],color:"#9b7955"},
  {id:"board",label:"Lesson board",emoji:"🧑🏾‍🏫",position:[0,1.8,-6.8],size:[4,2,.12],color:"#315a4d"},
  {id:"books",label:"Browse library",emoji:"📖",position:[-6,1,-3],size:[1,2.2,4],color:"#785339"}
 ],
 hospital:[
  {id:"reception",label:"Check in at reception",emoji:"🏥",position:[0,.8,5],size:[4,1.4,1],color:"#d7ded8"},
  {id:"bed",label:"Medical check-up",emoji:"🛏️",position:[-4,.5,-2],size:[2.5,.7,1.2],color:"#dbe7e5"},
  {id:"chair",label:"Wait for assistance",emoji:"🪑",position:[4,.5,-2],size:[2,.8,1],color:"#7caaa5"}
 ],
 police:[
  {id:"reception",label:"Report an incident",emoji:"👮",position:[0,.8,5],size:[4,1.4,1],color:"#354e69"},
  {id:"desk",label:"Speak to an officer",emoji:"📋",position:[-3,.8,-2],size:[2,.15,1.2],color:"#76533a"},
  {id:"waiting",label:"Wait at reception",emoji:"🪑",position:[3,.5,-2],size:[2,.8,1],color:"#546b7c"}
 ],
 garage:[
  {id:"lift",label:"Repair a vehicle",emoji:"🔧",position:[0,.2,0],size:[4,.25,5],color:"#4e5960"},
  {id:"toolbench",label:"Use mechanic tools",emoji:"🧰",position:[-6,.8,-3],size:[2.5,1.5,1],color:"#76513a"},
  {id:"desk",label:"Vehicle service desk",emoji:"🚘",position:[6,.8,4],size:[2.5,1.3,1],color:"#64776f"}
 ],
 stadium:[
  {id:"pitch",label:"Play football",emoji:"⚽",position:[0,.08,0],size:[12,.1,7],color:"#3e8155"},
  {id:"seats",label:"Watch the match",emoji:"🏟️",position:[-6,1,-4],size:[3,2,5],color:"#42678a"},
  {id:"kiosk",label:"Buy refreshments",emoji:"🥤",position:[6,.8,4],size:[2,1.5,1],color:"#a55c38"}
 ],
 park:[
  {id:"bench",label:"Sit and relax",emoji:"🪑",position:[-3,.4,1],size:[2,.5,.7],color:"#76533b"},
  {id:"kiosk",label:"Buy refreshments",emoji:"🥤",position:[5,.8,-3],size:[2,1.5,1],color:"#a55c38"},
  {id:"picnic",label:"Have a picnic",emoji:"🧺",position:[1,.15,3],size:[2.4,.12,1.8],color:"#d1b37a"}
 ]
};
export function venueKindFromName(name:string,icon?:string|null):VenueKind {
 const s=(name+" "+(icon||"")).toLowerCase();
 if(/restaurant|buka|cafe|food|eatery|suya/.test(s))return "restaurant";
 if(/market|mall|shop|store|supermarket/.test(s))return "shop";
 if(/gym|fitness|sports centre/.test(s))return "gym";
 if(/salon|barber|spa/.test(s))return "salon";
 if(/club|lounge|cinema|quilox/.test(s))return "club";
 if(/office|bank|business|corporate/.test(s))return "office";
 if(/school|university|college|library/.test(s))return "school";
 if(/hospital|clinic|medical/.test(s))return "hospital";
 if(/police|station|fire/.test(s))return "police";
 if(/garage|dealership|workshop/.test(s))return "garage";
 if(/stadium|arena/.test(s))return "stadium";
 if(/park|beach|waterfront/.test(s))return "park";
 return "home";
}
function FurnishedProp({item,onInteract}:{item:Prop;onInteract:(id:string,label:string)=>void}) {
 return <group position={item.position} onClick={e=>{e.stopPropagation();onInteract(item.id,item.label);}}>
  <mesh castShadow receiveShadow><boxGeometry args={item.size}/><meshStandardMaterial color={item.color} roughness={.72}/></mesh>
  <mesh position={[0,item.size[1]/2+.1,0]}><sphereGeometry args={[.12,10,8]}/><meshStandardMaterial color="#f3cf75" emissive="#d49c3d" emissiveIntensity={.35}/></mesh>
  <Html position={[0,item.size[1]/2+.55,0]} center distanceFactor={13}>
   <button onClick={e=>{e.stopPropagation();onInteract(item.id,item.label);}} className="whitespace-nowrap rounded-full border border-white/20 bg-[#111a15]/90 px-2.5 py-1.5 text-[10px] font-bold text-white shadow-lg">{item.emoji} {item.label}</button>
  </Html>
 </group>;
}
export function VenueInteriorRoom({kind,onInteract}:{kind:VenueKind;onInteract:(id:string,label:string)=>void}) {
 const items=layouts[kind]||layouts.home;
 const wall=kind==="club"?"#29243b":kind==="hospital"?"#d7e4df":kind==="school"?"#d6c7a7":"#b8a990";
 const floor=kind==="club"?"#342c45":kind==="hospital"?"#c8d8d2":kind==="gym"?"#555b5a":"#9b8063";
 return <group>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.1,0]} receiveShadow><planeGeometry args={[19,15]}/><meshStandardMaterial color={floor} roughness={.85}/></mesh>
  {/* the two walls nearest the camera are kept low so they never hide the room */}
  {[[0,7.4,19,.2,1],[0,-7.4,19,.2,0],[-9.4,0,.2,15,0],[9.4,0,.2,15,1]].map(([x,z,w,d,low],i)=>{const h=low?.9:3.3;return <mesh key={i} position={[x,h/2,z]}><boxGeometry args={[w,h,d]}/><meshStandardMaterial color={wall} roughness={.9}/></mesh>;})}
  <mesh position={[0,3.32,0]}><boxGeometry args={[18.8,.12,14.8]}/><meshStandardMaterial color="#d8d1c4" transparent opacity={.25} side={THREE.BackSide}/></mesh>
  {[-6,0,6].map((x,i)=><mesh key={i} position={[x,2.8,-7.25]}><boxGeometry args={[2.4,1.1,.05]}/><meshStandardMaterial color={kind==="club"?"#8b5ab5":"#8ab9c4"} emissive={kind==="club"?"#5d2a86":"#315a64"} emissiveIntensity={.22}/></mesh>)}
  <mesh position={[0,3.05,0]}><cylinderGeometry args={[.35,.35,.12,16]}/><meshStandardMaterial color="#f1d99b" emissive="#f1d99b" emissiveIntensity={.5}/></mesh>
  {items.map(item=><FurnishedProp key={item.id} item={item} onInteract={onInteract}/>)}
 </group>;
}
