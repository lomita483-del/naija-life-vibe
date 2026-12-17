// The open world as pure data: terrain, road graph, landmarks, building plots, where every location's door is,
// how a ride drives between two doors, and the lane-following traffic. No three.js in here so it can be tested.
import { arcPoints, catmull, clamp, connect, dist, hash, lerp, makePoly, nearestOnPoly, offsetPts, polyAt, rightOf, rnd, smooth, type Poly, type Vec } from "./geom";
import { michaelWorldPoint, getMichaelLandmark } from "./michaelCityLayout";
import { editorSurfaceAt } from "@/lib/editGeo";
export { clamp, hash, type Vec };

// ===================================================================================================
// Terrain: an island with a coast, a river, hills and a bay. Everything inland is dead flat so roads and
// buildings sit on it; only the hills, the river bed and the beaches change height.
// ===================================================================================================
export const WORLD={rx:230,rz:190,half:250};
export const WATER_Y=-.35;
type Hill={x:number;z:number;s:number;a:number};
export const HILLS:Hill[]=[
 {x:-195,z:-135,s:30,a:30},{x:-220,z:62,s:24,a:14},{x:-150,z:150,s:26,a:20},
 {x:200,z:-62,s:16,a:9},{x:-70,z:-120,s:11,a:13},{x:92,z:150,s:14,a:6},
];
const RIVER_CTRL:Vec[]=[[-98,-175],[-88,-110],[-108,-55],[-92,0],[-134,56],[-124,108],[-112,175]];
export const RIVER=makePoly(catmull(RIVER_CTRL,10));
export const RIVER_W=14;
export const riverDist=(x:number,z:number)=>nearestOnPoly(RIVER,x,z).d;
export function shoreC(x:number,z:number){
 const th=Math.atan2(z,x);
 const k=1+.05*Math.sin(3*th+1)+.035*Math.sin(5*th+2)+.02*Math.sin(9*th);
 return Math.hypot(x/WORLD.rx,z/WORLD.rz)/k-1;
}
export function terrainRaw(x:number,z:number){
 let h=0;
 for(const k of HILLS)h+=k.a*Math.exp(-((x-k.x)**2+(z-k.z)**2)/(2*k.s*k.s));
 const d=riverDist(x,z);
 h=lerp(-1.9,h,smooth(RIVER_W/2-1,RIVER_W/2+6,d));
 const bay=Math.exp(-((x-212)**2+(z-72)**2)/(2*34*34));
 h=lerp(h,-3.4,smooth(.1,.55,bay));
 const c=shoreC(x,z);
 h=lerp(h,-3.4,smooth(-.075,.035,c));
 return h;
}
/** True where a building / road can stand: dry, flat, away from the river and the beach. */
export function isBuildable(x:number,z:number,margin=0){
 if(riverDist(x,z)<RIVER_W/2+7+margin)return false;
 if(shoreC(x,z)>-.14)return false;
 const h=terrainRaw(x,z);
 return Math.abs(h)<.12;
}

// ===================================================================================================
// Road graph
// ===================================================================================================
export type RoadKind="arterial"|"street"|"dirt"|"ring"|"bridge"|"flyover";
export type RNode={id:string;x:number;z:number;kind:"junction"|"end"|"ring"|"mid";edges:string[]};
export type Edge={
 id:string;a:string;b:string;kind:RoadKind;width:number;pts:Vec[];poly:Poly;oneWay:boolean;y:number[];
 /** lane centre lines: f = travelling a→b, r = travelling b→a (null on one-way roads) */
 lane:{f:Poly;r:Poly|null};trimA:number;trimB:number;sidewalk:boolean;marks:"double"|"dash"|"none";jam:boolean;name:string;
};
const WIDTH:Record<RoadKind,number>={arterial:7.4,street:5.8,dirt:4.8,ring:7,bridge:7.4,flyover:7.8};
export const SIDEWALK_W=2.2;
export const NODES:Record<string,RNode>={};
export const EDGES:Edge[]=[];
export const EDGE_BY_ID:Record<string,Edge>={};
export const ROUNDABOUTS:{id:string;x:number;z:number;R:number;nodes:string[]}[]=[];
function node(id:string,x:number,z:number,kind:RNode["kind"]="junction"){NODES[id]={id,x,z,kind,edges:[]};return id;}
function laneOffset(kind:RoadKind,width:number){return kind==="ring"?0:width/4;}
function road(id:string,kind:RoadKind,a:string,b:string,mid:Vec[],o:{name?:string;oneWay?:boolean;jam?:boolean;pts?:Vec[];per?:number}={}){
 const A=NODES[a]!,B=NODES[b]!;
 const ctrl:Vec[]=[[A.x,A.z],...mid,[B.x,B.z]];
 const pts=o.pts??catmull(ctrl,o.per??6);
 const width=WIDTH[kind],poly=makePoly(pts);
 const y=pts.map(()=>0);
 if(kind==="flyover"){const H=6.4,R=Math.min(26,poly.len/2-1);pts.forEach((_,i)=>{const s=poly.cum[i]!;y[i]=H*smooth(0,R,s)*smooth(0,R,poly.len-s);});}
 if(kind==="bridge")pts.forEach((_,i)=>{y[i]=.22*smooth(0,5,poly.cum[i]!)*smooth(0,5,poly.len-poly.cum[i]!);});
 const off=laneOffset(kind,width);
 const f=makePoly(offsetPts(pts,off));
 const r=o.oneWay||kind==="ring"?null:makePoly(offsetPts([...pts].reverse(),off));
 const e:Edge={id,a,b,kind,width,pts,poly,oneWay:!!o.oneWay||kind==="ring",y,lane:{f,r},trimA:0,trimB:0,sidewalk:kind==="arterial"||kind==="street",marks:kind==="dirt"?"none":kind==="street"?"dash":kind==="ring"?"none":"double",jam:!!o.jam,name:o.name??id};
 EDGES.push(e);EDGE_BY_ID[id]=e;NODES[a]!.edges.push(id);NODES[b]!.edges.push(id);
 return e;
}
/** Roundabout: a one-way ring (anticlockwise seen from above, cars keep right) with a node at every spoke. */
function roundabout(id:string,cx:number,cz:number,R:number,angles:number[]){
 const sorted=[...angles].sort((p,q)=>q-p);                    // decreasing angle = direction of circulation
 const ids=sorted.map((a,i)=>node(`${id}_${i}`,cx+Math.cos(a)*R,cz+Math.sin(a)*R,"ring"));
 sorted.forEach((a,i)=>{
  const j=(i+1)%sorted.length;let a2=sorted[j]!;if(a2>=a)a2-=Math.PI*2;
  road(`${id}_r${i}`,"ring",ids[i]!,ids[j]!,[],{pts:arcPoints(cx,cz,R,a,a2,Math.max(4,Math.round((a-a2)*R/3.2))),oneWay:true,name:id+" ring"});
 });
 ROUNDABOUTS.push({id,x:cx,z:cz,R,nodes:ids});
 return{ids,at:(angle:number)=>ids[sorted.findIndex(s=>Math.abs(s-angle)<1e-6)]??ids[0]!};
}
/** Spoke leaving a roundabout node radially before it bends away. */
const radial=(cx:number,cz:number,R:number,ang:number,out=10):Vec=>[cx+Math.cos(ang)*(R+out),cz+Math.sin(ang)*(R+out)];

// ---- helpers that build roads and split them wherever they cross ---------------------------------
let tee=0;
function splitEdge(id:string,at:string){
 const e=EDGE_BY_ID[id]!,n=NODES[at]!;
 const hit=nearestOnPoly(e.poly,n.x,n.z);
 const ptsA:Vec[]=[],ptsB:Vec[]=[];
 e.pts.forEach((p,i)=>{if(e.poly.cum[i]!<hit.s-.01)ptsA.push(p);else if(e.poly.cum[i]!>hit.s+.01)ptsB.push(p);});
 ptsA.push([n.x,n.z]);ptsB.unshift([n.x,n.z]);
 EDGES.splice(EDGES.indexOf(e),1);delete EDGE_BY_ID[id];
 NODES[e.a]!.edges=NODES[e.a]!.edges.filter(x=>x!==id);NODES[e.b]!.edges=NODES[e.b]!.edges.filter(x=>x!==id);
 const o={name:e.name,jam:e.jam};
 road(id+"a",e.kind,e.a,at,[],{...o,pts:ptsA});road(id+"b",e.kind,at,e.b,[],{...o,pts:ptsB});
}
/** Node at (or next to) a point: reuse a close node, else split the nearest ordinary road there. */
function snap(p:Vec,tol=18):string{
 for(const n of Object.values(NODES))if(n.kind!=="ring"&&Math.hypot(n.x-p[0],n.z-p[1])<9)return n.id;
 let best:{e:Edge;h:ReturnType<typeof nearestOnPoly>}|null=null;
 for(const e of EDGES){
  if(e.kind==="ring"||e.kind==="flyover"||e.kind==="bridge")continue;
  const h=nearestOnPoly(e.poly,p[0],p[1]);
  if(h.d<tol&&(!best||h.d<best.h.d))best={e,h};
 }
 if(!best)throw new Error("street end is not near any road: "+p);
 const{e,h}=best;
 if(h.s<9)return e.a;if(h.s>e.poly.len-9)return e.b;
 const id="T"+(++tee);node(id,h.x,h.z);splitEdge(e.id,id);return id;
}
function segHit(a:Vec,b:Vec,c:Vec,d:Vec):Vec|null{
 const r=(b[0]-a[0])*(d[1]-c[1])-(b[1]-a[1])*(d[0]-c[0]);if(Math.abs(r)<1e-9)return null;
 const t=((c[0]-a[0])*(d[1]-c[1])-(c[1]-a[1])*(d[0]-c[0]))/r,u=((c[0]-a[0])*(b[1]-a[1])-(c[1]-a[1])*(b[0]-a[0]))/r;
 return t>0&&t<1&&u>0&&u<1?[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]:null;
}
/** A street along a curve: its ends snap onto roads (or stay loose with `free`), and it is cut into separate
 *  edges with a real junction wherever it crosses another road. */
function street(id:string,kind:RoadKind,ctrl:Vec[],o:{free?:"a"|"b"|"ab";name?:string}={}){
 const first=ctrl[0]!,last=ctrl[ctrl.length-1]!;
 const na=o.free==="a"||o.free==="ab"?node(id+"_a",first[0],first[1],"end"):snap(first);
 const nb=o.free==="b"||o.free==="ab"?node(id+"_b",last[0],last[1],"end"):snap(last);
 const pts=catmull([[NODES[na]!.x,NODES[na]!.z],...ctrl.slice(1,-1),[NODES[nb]!.x,NODES[nb]!.z]],6);
 const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]!+dist(pts[i]!,pts[i-1]!));
 // crossings with existing roads (flyovers pass overhead, bridges are over water)
 const cuts:{s:number;p:Vec;edge:string}[]=[];
 for(const e of EDGES){
  if(e.kind==="flyover"||e.kind==="bridge"||e.kind==="ring")continue;
  for(let i=1;i<pts.length;i++)for(let j=1;j<e.pts.length;j++){
   const h=segHit(pts[i-1]!,pts[i]!,e.pts[j-1]!,e.pts[j]!);
   if(h&&!cuts.some(c=>Math.hypot(c.p[0]-h[0],c.p[1]-h[1])<6))cuts.push({s:cum[i-1]!+dist(pts[i-1]!,h),p:h,edge:e.id});
  }
 }
 cuts.sort((p,q)=>p.s-q.s);
 const ids=[na];const at:number[]=[0];
 for(const c of cuts){
  if(c.s<10||c.s>cum[cum.length-1]!-10)continue;
  let nid=Object.values(NODES).find(n=>n.kind!=="ring"&&Math.hypot(n.x-c.p[0],n.z-c.p[1])<6)?.id;
  if(!nid){nid="T"+(++tee);node(nid,c.p[0],c.p[1]);splitEdge(c.edge,nid);}
  if(ids[ids.length-1]===nid)continue;
  ids.push(nid);at.push(c.s);
 }
 ids.push(nb);at.push(cum[cum.length-1]!);
 for(let k=0;k<ids.length-1;k++){
  const ka=ids[k]!,kb=ids[k+1]!;
  const sl:Vec[]=[[NODES[ka]!.x,NODES[ka]!.z]];
  for(let i=0;i<pts.length;i++)if(cum[i]!>at[k]!+.5&&cum[i]!<at[k+1]!-.5)sl.push(pts[i]!);
  sl.push([NODES[kb]!.x,NODES[kb]!.z]);
  road(ids.length>2?`${id}_${k}`:id,kind,ka,kb,[],{pts:sl,name:o.name??id});
 }
}

// ---- the network -------------------------------------------------------------------------------
// A few long arterials cross at one roundabout; a ring road round the centre; short suburban streets leave the ring.
export const RB={x:30,z:0,R:14};
const rb=roundabout("unity",RB.x,RB.z,RB.R,[0,-Math.PI/2,Math.PI,Math.PI/2]);
const rbE=rb.at(0),rbN=rb.at(-Math.PI/2),rbW=rb.at(Math.PI),rbS=rb.at(Math.PI/2);

// East: Stadium Road with a flyover
node("F1",74,-9);node("F2",108,-46);node("SG",126,-72,"end");
road("E1","arterial",rbE,"F1",[radial(RB.x,RB.z,RB.R,0,10),[60,-5]],{name:"Stadium Road",jam:true});
road("E2","flyover","F1","F2",[[90,-26]],{name:"Eko Flyover"});
road("E3","arterial","F2","SG",[[118,-60]],{name:"Stadium Road"});
// North Boulevard to the airport
node("NJ",34,-64);node("AJ",36,-104);
road("N1","arterial",rbN,"NJ",[radial(RB.x,RB.z,RB.R,-Math.PI/2,10),[36,-34]],{name:"North Boulevard"});
road("N2","arterial","NJ","AJ",[[30,-86]],{name:"Airport Road"});
// South Avenue to the station and the beach
node("SJ1",40,40);node("SJ2",32,56);node("SJ3",30,74);node("STJ",32,100);node("BCH",44,166,"end");
road("S1","arterial",rbS,"SJ1",[radial(RB.x,RB.z,RB.R,Math.PI/2,10),[36,26]],{name:"South Avenue",jam:true});
road("S2","arterial","SJ1","SJ2",[[38,48]],{name:"South Avenue"});
road("S3","arterial","SJ2","SJ3",[[29,66]],{name:"South Avenue"});
road("S4","arterial","SJ3","STJ",[[28,88]],{name:"South Avenue"});
road("S5","arterial","STJ","BCH",[[34,130],[40,150]],{name:"Beach Road"});
// West road across the river to the villages
node("WJ",-34,0);node("WB1",-70,1);node("WB2",-118,-2);node("VJ",-140,-6);
road("W1","arterial",rbW,"WJ",[radial(RB.x,RB.z,RB.R,Math.PI,10),[-6,6]],{name:"Western Avenue"});
road("W2","arterial","WJ","WB1",[[-52,-4]],{name:"Western Avenue"});
road("WB","bridge","WB1","WB2",[[-94,0]],{name:"Carter Bridge"});
road("W3","arterial","WB2","VJ",[[-128,-5]],{name:"Western Avenue"});
// Villages (dirt roads)
node("V2",-182,-14,"end");node("V3",-136,-64,"end");node("V4",-168,26,"end");
road("V1","dirt","VJ","V2",[[-158,-26],[-176,-24]],{name:"Village Loop"});
road("V1b","dirt","VJ","V4",[[-150,14],[-160,24]],{name:"Village Loop"});
road("V5","dirt","VJ","V3",[[-139,-32],[-134,-50]],{name:"Village Road"});
// Fishing village / beach roads
node("FV1",104,150,"end");node("FV2",-8,152,"end");
road("F_E","dirt","BCH","FV1",[[70,164],[92,158]],{name:"Beach Road"});
road("F_W","dirt","BCH","FV2",[[20,166],[4,160]],{name:"Beach Road"});
// Airport apron road
node("AP1",78,-104,"end");
road("A1","street","AJ","AP1",[[56,-100]],{name:"Terminal Loop"});

// Ring Road: one smooth loop round the centre, crossing each arterial at a junction
street("R1","arterial",[[-34,0],[-38,-24],[-26,-44],[0,-50],[34,-48],[56,-44],[66,-28],[64,-6]],{name:"Ring Road"});
street("R2","arterial",[[64,-6],[66,18],[58,38],[38,48],[4,48],[-24,44],[-37,24],[-34,0]],{name:"Ring Road"});
// Refinery Road, Station Road and the bus, market and beach spurs
node("RG",156,92,"end");node("RJ",110,80);node("STN",64,104,"end");node("MKT",-86,84,"end");node("BSJ",-8,62,"end");
street("C1","arterial",[[60,42],[84,62],[110,80]],{name:"Refinery Road"});
road("C2","arterial","RJ","RG",[[134,90]],{name:"Refinery Road"});
street("ST1","street",[[32,100],[46,98],[64,104]],{free:"b",name:"Station Road"});
street("M2","street",[[-30,45],[-50,58],[-70,74],[-86,84]],{free:"b",name:"Market Road"});
street("B1","street",[[-8,48],[-8,62]],{free:"b",name:"Bus Link"});
// Suburban streets: a few long, gently curved roads that end in cul-de-sacs
street("O1","street",[[-12,-50],[-16,-72],[-28,-94]],{free:"b",name:"Maryland Street"});
street("O2","street",[[33,-80],[54,-86],[76,-82]],{free:"b",name:"Ikeja Road"});
street("O3","street",[[64,18],[88,24],[110,20],[130,8]],{free:"b",name:"Lekki Road"});
street("O4","street",[[-37,22],[-58,16],[-80,20]],{free:"b",name:"Obalende Street"});
street("O5","street",[[-36,-22],[-58,-26],[-78,-40],[-86,-62]],{free:"b",name:"Ebute Street"});
street("O6","street",[[28,82],[6,88],[-20,92],[-44,100]],{free:"b",name:"Mushin Road"});
street("O7","street",[[31,70],[52,76],[70,70]],{free:"b",name:"Surulere Close"});
street("O8","street",[[100,66],[116,48],[134,36]],{free:"b",name:"Apapa Road"});
street("O9","street",[[104,150],[112,138],[124,132]],{free:"b",name:"Fisher Lane"});

// ---- generated side streets: curved cul-de-sacs grow off the main roads wherever there is flat dry land ------
export function clearFromRoads(x:number,z:number,min:number,skip?:string){
 for(const e of EDGES){if(e.id===skip)continue;if(nearestOnPoly(e.poly,x,z).d<min+e.width/2)return false;}
 return true;
}
export function clearOfSetPieces(x:number,z:number,pad:number){
 if(LANDMARKS.some(l=>l.kind!=="village"&&Math.hypot(x-l.x,z-l.z)<l.r+pad))return false;
 if(nearestOnPoly(RAIL,x,z).d<12+pad)return false;
 if(nearestOnPoly(makePoly([[RUNWAY.x0,RUNWAY.z0],[RUNWAY.x1,RUNWAY.z1]]),x,z).d<RUNWAY.w/2+16+pad)return false;
 return true;
}
export const EDGE_LIST=EDGES;
export const nodeDegree=(id:string)=>NODES[id]!.edges.length;
export const halfW=(e:Edge)=>e.width/2;
export const sidewalkLine=(e:Edge)=>e.width/2+SIDEWALK_W/2;
/** Elevation of a road at distance s. */
export function edgeY(e:Edge,s:number){
 if(e.kind==="arterial"||e.kind==="street"||e.kind==="dirt"||e.kind==="ring")return 0;
 const c=clamp(s,0,e.poly.len);let k=1;while(k<e.poly.cum.length-1&&e.poly.cum[k]!<c)k++;
 const u=(c-e.poly.cum[k-1]!)/((e.poly.cum[k]!-e.poly.cum[k-1]!)||1);
 return lerp(e.y[k-1]!,e.y[k]!,u);
}

// ===================================================================================================
// Landmarks: set pieces placed next to the roads
// ===================================================================================================
export type LandmarkKind="stadium"|"airport"|"refinery"|"station"|"bus"|"gas"|"market"|"beach"|"village"|"monument"|"police"|"campus"|"hospital"|"park"|"club"|"gym"|"bank"|"efcc"|"restaurant";
export type Landmark={id:string;kind:LandmarkKind;name:string;x:number;z:number;r:number;yaw:number;gate:Vec};
export const LANDMARKS:Landmark[]=[
 {id:"stadium",kind:"stadium",name:"Oasis City National Stadium",x:146,z:-104,r:42,yaw:Math.atan2(-20,-22),gate:[126,-72]},
 {id:"airport",kind:"airport",name:"Oasis International Airport",x:34,z:-122,r:40,yaw:0,gate:[36,-104]},
 {id:"refinery",kind:"refinery",name:"Oasis Refinery",x:176,z:96,r:46,yaw:0,gate:[156,92]},
 {id:"station",kind:"station",name:"Central Train Station",x:80,z:118,r:30,yaw:0,gate:[64,104]},
 {id:"bus",kind:"bus",name:"Motor Park",x:-10,z:78,r:24,yaw:0,gate:[-8,60]},
 {id:"market",kind:"market",name:"Balogun Market",x:-90,z:68,r:28,yaw:0,gate:[-86,84]},
 {id:"gas1",kind:"gas",name:"Total Filling Station",x:52,z:22,r:12,yaw:0,gate:[40,24]},
 {id:"gas2",kind:"gas",name:"Oando Filling Station",x:-52,z:14,r:12,yaw:0,gate:[-46,0]},
 {id:"gas3",kind:"gas",name:"NNPC Filling Station",x:110,z:70,r:12,yaw:0,gate:[100,80]},
 {id:"beach",kind:"beach",name:"Oasis Beach",x:44,z:176,r:16,yaw:0,gate:[44,166]},
 {id:"v_west",kind:"village",name:"Ajegunle Village",x:-168,z:2,r:34,yaw:0,gate:[-140,-6]},
 {id:"v_north",kind:"village",name:"Itire Village",x:-136,z:-86,r:22,yaw:0,gate:[-136,-64]},
 {id:"v_fish",kind:"village",name:"Ilaje Fishing Village",x:96,z:164,r:26,yaw:0,gate:[104,150]},
 // standalone compounds, each facing the nearest road with its gate on the pavement side
 ...([
  ["campus","campus","Oasis University",-51,-63,26,-34,-47],
  ["park","park","Oasis Central Park",90,-65,12,100,-58],
  ["hospital","hospital","Oasis General Hospital",117,-20,16,123,-7],
  ["police","police","Oasis Police Station",151,18,15,139,12],
  ["club","club","The Clubhouse",3,-71,12,-8,-69],
  ["gym","gym","Oasis Gym & Fitness Centre",94,39,12,87,47],
  ["bank","bank","Oasis Bank Tower",53,-68,11,43,-66],
  ["efcc","efcc","EFCC Office",49,61,11,49,71],
  ["restaurant","restaurant","Mama Cass Restaurant",-51,41,9,-46,48],
 ] as [string,LandmarkKind,string,number,number,number,number,number][]).map(([id,kind,name,x,z,r,gx,gz])=>({id,kind,name,x,z,r,yaw:Math.atan2(gx-x,gz-z),gate:[gx,gz] as Vec})),
];
/** Buildings of a compound, in the compound's own frame: u across (right), v along the facing direction (towards the gate). */
export type VenueBlock={u:number;v:number;w:number;d:number;floors:number;role:string};
const VENUE_BLOCKS:Partial<Record<LandmarkKind,VenueBlock[]>>={
 police:[{u:0,v:-3,w:16,d:9,floors:3,role:"main"},{u:-9.5,v:-2,w:5,d:7,floors:1,role:"annex"},{u:9.5,v:1,w:6,d:8,floors:1,role:"shed"}],
 hospital:[{u:0,v:-4,w:20,d:9,floors:5,role:"main"},{u:-11,v:1,w:6,d:11,floors:3,role:"wing"}],
 campus:[{u:-13,v:-6,w:13,d:10,floors:4,role:"library"},{u:12,v:-8,w:15,d:10,floors:3,role:"lecture"},{u:-13,v:10,w:9,d:8,floors:3,role:"hostel"},{u:13,v:9,w:9,d:8,floors:2,role:"admin"},{u:0,v:-15,w:3,d:3,floors:6,role:"tower"}],
 gym:[{u:0,v:-3,w:14,d:8,floors:2,role:"main"}],
 club:[{u:0,v:-3,w:14,d:9,floors:2,role:"main"}],
 bank:[{u:0,v:-2,w:10,d:9,floors:7,role:"main"}],
 efcc:[{u:0,v:-2,w:12,d:8,floors:4,role:"main"}],
 restaurant:[{u:0,v:-2,w:10,d:7,floors:1,role:"main"}],
 park:[{u:6,v:-4,w:5,d:5,floors:1,role:"pavilion"}],
};
export const venueBlocks=(l:Landmark):VenueBlock[]=>VENUE_BLOCKS[l.kind]??[];
/** World position/yaw of one block of a compound. */
export function blockPose(l:Landmark,b:VenueBlock){
 const c=Math.cos(l.yaw),sn=Math.sin(l.yaw);
 return{x:l.x+b.u*c+b.v*sn,z:l.z-b.u*sn+b.v*c,yaw:l.yaw};
}
export const landmark=(id:string)=>LANDMARKS.find(l=>l.id===id)!;
/** Centre of the roundabout monuments */
export const MONUMENTS=ROUNDABOUTS.map(r=>({x:r.x,z:r.z,r:r.R-5}));

// ===================================================================================================
// Rail line (a straight-ish line south of the roads) and the runway
// ===================================================================================================
export const RAIL=makePoly(catmull([[-150,128],[-60,120],[20,116],[80,114],[140,120],[200,128]],8));
export const RUNWAY={x0:-40,z0:-140,x1:96,z1:-140,w:18};

/** Ground height as drawn: the natural island, levelled under roads and set pieces so nothing floats or sinks. */
let flatBoxN=-1,flatBox:{e:Edge;a:number;b:number;c:number;d:number}[]=[];
function flatBoxes(){
 if(flatBoxN!==EDGES.length){flatBoxN=EDGES.length;flatBox=EDGES.map(e=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of e.pts){a=Math.min(a,p[0]);b=Math.min(b,p[1]);c=Math.max(c,p[0]);d=Math.max(d,p[1]);}return{e,a,b,c,d};});}
 return flatBox;
}
/** Dry, level ground once the roads and set pieces have been flattened (used for villages on hills). */
export function isLevelLand(x:number,z:number,margin=0){
 if(riverDist(x,z)<RIVER_W/2+5+margin)return false;
 if(shoreC(x,z)>-.1)return false;
 return Math.abs(terrainHeight(x,z))<.12;
}
export function flatFactor(x:number,z:number){
 let m=99;
 for(const l of LANDMARKS){if(l.kind==="beach")continue;m=Math.min(m,Math.hypot(x-l.x,z-l.z)-(l.r+4));}
 for(const f of flatBoxes()){
  if(f.e.kind==="bridge")continue;
  const pad=f.e.width/2+SIDEWALK_W+4;
  if(x<f.a-pad-14||x>f.c+pad+14||z<f.b-pad-14||z>f.d+pad+14)continue;
  m=Math.min(m,nearestOnPoly(f.e.poly,x,z).d-pad);
 }
 const rw=RUNWAY,h=nearestOnPoly(makePoly([[rw.x0,rw.z0],[rw.x1,rw.z1]]),x,z);m=Math.min(m,h.d-(rw.w/2+10));
 m=Math.min(m,nearestOnPoly(RAIL,x,z).d-10);
 return smooth(0,16,m);
}
export function terrainHeight(x:number,z:number){return terrainRaw(x,z)*flatFactor(x,z);}
function applyTrims(){
 for(const e of EDGES){
  const ja=NODES[e.a]!.edges.length>=3||NODES[e.a]!.kind==="ring",jb=NODES[e.b]!.edges.length>=3||NODES[e.b]!.kind==="ring";
  e.trimA=ja?e.width/2+5:0;e.trimB=jb?e.width/2+5:0;
 }
}
applyTrims();
// ---- derived: trims at junctions, node kinds ---------------------------------------------------
applyTrims();
for(const n of Object.values(NODES))if(n.kind==="junction"&&n.edges.length===1)n.kind="end";

// ===================================================================================================
// Building plots along the roads
// ===================================================================================================
export type PlotType="high"|"mid"|"shop"|"house"|"hut"|"market";
export type Plot={id:string;edge:string;s:number;side:1|-1;x:number;z:number;w:number;d:number;yaw:number;type:PlotType;floors:number;tint:number;door:Vec;zone:string;location?:string};
function blocked(x:number,z:number,rad:number){
 if(nearestOnPoly(RAIL,x,z).d<10+rad)return true;
 const rw=RUNWAY;const h=nearestOnPoly(makePoly([[rw.x0,rw.z0],[rw.x1,rw.z1]]),x,z);if(h.d<rw.w/2+12+rad)return true;
 return false;
}
function zoneOf(x:number,z:number){
 const v=LANDMARKS.filter(l=>l.kind==="village").find(l=>Math.hypot(x-l.x,z-l.z)<l.r+22);
 if(v)return "village";
 if(Math.hypot(x+90,z-72)<44)return "market";
 if(Math.hypot(x-RB.x,z-RB.z)<62)return "downtown";
 return "residential";
}
function nearRoad(x:number,z:number,skip:string,clear:number){
 for(const e of EDGES){if(e.id===skip)continue;const h=nearestOnPoly(e.poly,x,z);if(h.d<e.width/2+SIDEWALK_W+clear)return true;}
 return false;
}
export const PLOTS:Plot[]=[];
export const PLOT_STATS:Record<string,number>={};
const rej=(k:string)=>{PLOT_STATS[k]=(PLOT_STATS[k]||0)+1;};
(function makePlots(){
 let highCount=0;
 const taken:{x:number;z:number;r:number}[]=[];
 for(const e of EDGES){
  if(e.kind!=="arterial"&&e.kind!=="street"&&e.kind!=="dirt")continue;
  const pitch=e.kind==="dirt"?8.4:e.kind==="street"?8.8:9.2;
  for(let s=e.trimA+4;s<e.poly.len-e.trimB-4;s+=pitch)for(const side of [1,-1] as const){
   const key=`${e.id}:${Math.round(s)}:${side}`,rr=rnd(key);
   const at=polyAt(e.poly,s),n=rightOf(at.tx,at.tz);
   const zone0=zoneOf(at.x,at.z);
   const dtown=Math.hypot(at.x-RB.x,at.z-RB.z);
   let type:PlotType,w:number,d:number,floors:number;
   if(zone0==="village"){type=rr<.15?"house":"hut";w=type==="hut"?4.4:6;d=type==="hut"?4.4:5.2;floors=1;}
   else if(zone0==="market"){type="market";w=7;d=6;floors=2;}
   else if(zone0==="downtown"){
    if(dtown<40&&highCount<7&&rr<.22){type="high";w=8;d=8;floors=10+Math.floor(rr*40)%5;highCount++;}
    else if(rr<.7){type="mid";w=9;d=8;floors=3+Math.floor(rr*30)%4;}
    else{type="shop";w=8;d=6.5;floors=2;}
   } else {type=rr<.2?"shop":"house";w=type==="shop"?8:8.5;d=type==="shop"?6.5:7.5;floors=type==="shop"?2:1+Math.floor(rr*10)%2;}
   const keep=zone0==="downtown"?.97:zone0==="market"?.97:zone0==="village"?.9:.85;
   if(rnd(key+"k")>keep){rej("random");continue;}
   const off=e.width/2+SIDEWALK_W+1.4+d/2;
   const cx=at.x+n[0]*side*off,cz=at.z+n[1]*side*off;
   if(!isLevelLand(cx,cz,1)||!isLevelLand(cx+n[0]*side*d*.6,cz+n[1]*side*d*.6,0)){rej("terrain");continue;}
   const rad=Math.hypot(w,d)/2*.92;
   if(LANDMARKS.some(l=>l.kind!=="village"&&Math.hypot(cx-l.x,cz-l.z)<l.r+rad)){rej("landmark");continue;}
   if(ROUNDABOUTS.some(r=>Math.hypot(cx-r.x,cz-r.z)<r.R+8+rad)){rej("roundabout");continue;}
   if(blocked(cx,cz,rad)){rej("rail/runway");continue;}
   if(nearRoad(cx,cz,e.id,rad*.35)){rej("nearRoad");continue;}
   if(taken.some(t=>Math.hypot(cx-t.x,cz-t.z)<t.r+rad+1.2)){rej("overlap");continue;}
   taken.push({x:cx,z:cz,r:rad});
   const yaw=Math.atan2(-n[0]*side,-n[1]*side);
   const door:Vec=[at.x+n[0]*side*sidewalkLine(e),at.z+n[1]*side*sidewalkLine(e)];
   PLOTS.push({id:key,edge:e.id,s,side,x:cx,z:cz,w,d,yaw,type,floors,tint:hash(key),door,zone:zone0});
  }
 }
})();

// ---- scenery that only fills the land: a second row of houses behind the plots and the village huts ---------
export type Filler={id:string;x:number;z:number;w:number;d:number;yaw:number;type:PlotType;floors:number;tint:number;zone:string};
export const FILLERS:Filler[]=(function(){
 const out:Filler[]=[];
 const taken=PLOTS.map(p=>({x:p.x,z:p.z,r:Math.hypot(p.w,p.d)/2*.95}));
 const tryAdd=(id:string,x:number,z:number,w:number,d:number,yaw:number,type:PlotType,floors:number,zone:string)=>{
  const rad=Math.hypot(w,d)/2*.95;
  if(!isLevelLand(x,z,2)||!clearFromRoads(x,z,rad+4.2)||!clearOfSetPieces(x,z,rad*.5))return false;
  if(ROUNDABOUTS.some(r=>Math.hypot(x-r.x,z-r.z)<r.R+10+rad))return false;
  if(taken.some(t=>Math.hypot(x-t.x,z-t.z)<t.r+rad+1.4))return false;
  taken.push({x,z,r:rad});out.push({id,x,z,w,d,yaw,type,floors,tint:hash(id),zone});return true;
 };
 // second row
 for(const p of PLOTS){
  if(p.type==="market"||rnd(p.id+"f")<.1)continue;
  const fx=Math.sin(p.yaw),fz=Math.cos(p.yaw),back=p.d/2+6.2;
  const x=p.x-fx*back,z=p.z-fz*back,hut=p.zone==="village";
  tryAdd("f"+p.id,x,z,hut?4.4:8,hut?4.4:7,p.yaw,hut?"hut":p.zone==="downtown"&&rnd(p.id+"t")<.5?"mid":"house",hut?1:p.zone==="downtown"?2+Math.floor(rnd(p.id+"h")*3):1+Math.floor(rnd(p.id+"h")*2),p.zone);
 }
 // village huts scattered round their centre, round the church / mosque
 for(const v of LANDMARKS.filter(l=>l.kind==="village")){
  for(let i=0;i<450;i++){
   const a=rnd(`${v.id}a${i}`)*Math.PI*2,rr=Math.sqrt(rnd(`${v.id}r${i}`))*(v.r+2);
   const x=v.x+Math.cos(a)*rr,z=v.z+Math.sin(a)*rr;
   if(Math.hypot(x-v.x,z-v.z)<7)continue;      // the middle stays open for the well / church
   tryAdd(`${v.id}h${i}`,x,z,4.4,4.4,rnd(`${v.id}y${i}`)*Math.PI*2,rnd(`${v.id}t${i}`)<.12?"house":"hut",1,"village");
  }
 }
 // loose suburbs on the flat land between the roads
 for(let i=0;i<2200;i++){
  const x=(rnd(`sx${i}`)-.5)*WORLD.rx*1.7,z=(rnd(`sz${i}`)-.5)*WORLD.rz*1.7;
  const near=Math.hypot(x-RB.x,z-RB.z);if(near>185||near<40)continue;
  if(!isBuildable(x,z,6))continue;
  if(rnd(`sk${i}`)<.6)continue;          // fewer anonymous houses: the city is made of places you can use
  // face the nearest road
  let best:{d:number;x:number;z:number}|null=null;
  for(const e of EDGES){if(e.kind==="ring"||e.kind==="flyover"||e.kind==="bridge")continue;const h=nearestOnPoly(e.poly,x,z);if(!best||h.d<best.d)best={d:h.d,x:h.x,z:h.z};}
  if(!best||best.d>38)continue;
  tryAdd(`su${i}`,x,z,8,7,Math.atan2(best.x-x,best.z-z),"house",1+Math.floor(rnd(`sf${i}`)*2),"residential");
 }
 return out;
})();

// ---- final clean-up: nothing may stand on any road or pavement (even one belonging to a different street) ----
(function prune(){
 const hits=(b:{x:number;z:number;w:number;d:number;yaw:number})=>{
  const c=Math.cos(b.yaw),s=Math.sin(b.yaw),hw=b.w/2,hd=b.d/2;
  const pts:[number,number][]=([[0,0],[-1,-1],[1,-1],[1,1],[-1,1],[0,-1],[0,1],[-1,0],[1,0]] as const).map(([u,v])=>[b.x+u*hw*c+v*hd*s,b.z-u*hw*s+v*hd*c]);
  for(const e of EDGES){
   const lim=e.kind==="flyover"||e.kind==="bridge"?e.width/2+.5:e.kind==="dirt"?e.width/2+.9:e.width/2+SIDEWALK_W+.3;
   for(const p of pts)if(nearestOnPoly(e.poly,p[0],p[1]).d<lim)return true;
  }
  return false;
 };
 for(let i=PLOTS.length-1;i>=0;i--)if(hits(PLOTS[i]!))PLOTS.splice(i,1);
 for(let i=FILLERS.length-1;i>=0;i--)if(hits(FILLERS[i]!))FILLERS.splice(i,1);
})();

// ===================================================================================================
// Locations -> doors
// ===================================================================================================
export type Anchor={edge:string;s:number;side:1|-1;door:Vec;yaw:number;plot?:Plot;landmark?:Landmark};
const anchors=new Map<string,Anchor>();
let signature="";
const wx=(mx:unknown)=>(Number(mx??50)-50)*4.1;
const wz=(my:unknown)=>(Number(my??50)-50)*3.5;
function anchorAtPoint(x:number,z:number,onlyKinds?:RoadKind[]):Anchor{
 let best:{e:Edge;h:ReturnType<typeof nearestOnPoly>}|null=null;
 for(const e of EDGES){
  if(onlyKinds&&!onlyKinds.includes(e.kind))continue;
  if(e.kind==="ring"||e.kind==="flyover"||e.kind==="bridge")continue;
  const h=nearestOnPoly(e.poly,x,z);if(!best||h.d<best.h.d)best={e,h};
 }
 const{e,h}=best!;
 const s=clamp(h.s,e.trimA+4,e.poly.len-e.trimB-4),at=polyAt(e.poly,s),n=rightOf(at.tx,at.tz);
 const side=h.side;
 return{edge:e.id,s,side,door:[at.x+n[0]*side*sidewalkLine(e),at.z+n[1]*side*sidewalkLine(e)],yaw:Math.atan2(-n[0]*side,-n[1]*side)};
}
const KEYWORDS:[RegExp,string][]=[
 [/police/i,"police"],[/universit|campus|college|polytechnic/i,"campus"],[/hospital|clinic|medical/i,"hospital"],
 [/gym|fitness|workout/i,"gym"],[/^(?!.*beach).*(club|lounge|nightlife|nightclub|quilox|cubana)/i,"club"],
 [/efcc|civic|council|ministry|court|justice/i,"efcc"],[/bank|financial|finance|exchange|corporate/i,"bank"],
 [/restaurant|buka|cafe|eatery|suya/i,"restaurant"],[/\bpark\b|garden|promenade|riverside|recreation/i,"park"],
 [/stadium|arena|sports|football|pitch/i,"stadium"],[/airport|aviation|terminal|flight/i,"airport"],[/refiner|petroleum|oil/i,"refinery"],
 [/train|rail|station/i,"station"],[/bus ?(stop|station|park)|motor ?park|garage|transport/i,"bus"],[/filling|fuel|petrol|gas ?station/i,"gas1"],
 [/market|balogun|mama ?put|shopping/i,"market"],[/beach|lagoon|conservation|jetty|port|waterfront/i,"beach"],
];
type LocLike={id:unknown;name?:unknown;map_x?:unknown;map_y?:unknown};
export function layoutLocations(locations:LocLike[]){
 const sig=locations.map(l=>`${String(l.id)}:${String(l.name)}:${String(l.map_x)}:${String(l.map_y)}`).join("|");
 if(sig===signature)return;
 signature=sig;anchors.clear();PLOTS.forEach(p=>{delete p.location;});
 const free=PLOTS.filter(p=>p.type!=="hut"&&p.zone!=="village");
 const sorted=[...locations].sort((a,b)=>String(a.id)<String(b.id)?-1:1);
 for(const l of sorted){
  if(String((l as any).city_id??"michael_city")==="michael_city"){
   const lm=getMichaelLandmark(String((l as any).slug));
   const [mx,mz]=lm?lm.door:michaelWorldPoint(Number(l.map_x??50),Number(l.map_y??50));
   anchors.set(String(l.id),{edge:"michael-city",s:0,side:1,door:[mx,mz],yaw:lm?lm.yaw+Math.PI:0});
   continue;
  }
  const name=String(l.name??"");const kw=KEYWORDS.find(([re])=>re.test(name));
  if(kw){
   const lm=landmark(kw[1]);const a=anchorAtPoint(lm.gate[0],lm.gate[1]);
   anchors.set(String(l.id),{...a,door:a.door,landmark:lm});continue;
  }
  const tx=wx(l.map_x),tz=wz(l.map_y);
  let best:Plot|null=null,bd=Infinity;
  for(const p of free){if(p.location)continue;const d=Math.hypot(p.x-tx,p.z-tz)+(p.type==="house"?12:0);if(d<bd){bd=d;best=p;}}
  if(best){best.location=String(l.id);if(best.type==="house"||best.type==="shop"){best.type="mid";best.floors=Math.max(best.floors,3);best.w=Math.max(best.w,8.5);best.d=Math.max(best.d,7);}
   anchors.set(String(l.id),{edge:best.edge,s:best.s,side:best.side,door:best.door,yaw:best.yaw,plot:best});}
  else anchors.set(String(l.id),{...anchorAtPoint(tx,tz),});
 }
}
export function anchorFor(l:LocLike):Anchor{
 const known=anchors.get(String(l.id));if(known)return known;
 return anchorAtPoint(wx(l.map_x),wz(l.map_y));
}
export const locationPoint=(l:LocLike):Vec=>anchorFor(l).door;
export const locationYaw=(l:LocLike)=>anchorFor(l).yaw;

/** Nearest pavement point to anywhere in the world: people never stand on a building or in the water. */
export function walkable(p:Vec):Vec{
 let best:Vec=[p[0],p[1]],bd=Infinity;
 for(const e of EDGES){
  if(e.kind==="ring"||e.kind==="flyover"||e.kind==="bridge")continue;
  const h=nearestOnPoly(e.poly,p[0],p[1]);
  if(h.d>bd+e.width)continue;
  const at=polyAt(e.poly,h.s),n=rightOf(at.tx,at.tz),off=e.kind==="dirt"?e.width/2+.6:sidewalkLine(e);
  const q:Vec=[at.x+n[0]*h.side*off,at.z+n[1]*h.side*off],d=dist(q,p);
  if(d<bd){bd=d;best=q;}
 }
 return best;
}

// ===================================================================================================
// Routing: which roads a ride takes from one door to another (one-way aware, no U-turns).
// ===================================================================================================
export type DirEdge={e:Edge;dir:1|-1};
const key=(e:Edge,dir:number)=>e.id+(dir>0?"+":"-");
const endNode=(d:DirEdge)=>d.dir>0?d.e.b:d.e.a;
const startNode=(d:DirEdge)=>d.dir>0?d.e.a:d.e.b;
const outgoing=(nodeId:string):DirEdge[]=>{
 const out:DirEdge[]=[];
 for(const id of NODES[nodeId]!.edges){
  const e=EDGE_BY_ID[id]!;
  if(e.a===nodeId)out.push({e,dir:1});
  if(e.b===nodeId&&!e.oneWay)out.push({e,dir:-1});
 }
 return out;
};
export function directedPoly(d:DirEdge):Poly{return d.dir>0?d.e.lane.f:d.e.lane.r!;}
/** The distance along the directed lane that matches distance s along the edge centre line. */
export const laneS=(d:DirEdge,s:number)=>d.dir>0?s:d.e.poly.len-s;
/** Shortest list of directed edges from the end of `from` to the start of `to` (excluding both). */
export function routeEdges(from:DirEdge,to:DirEdge):DirEdge[]|null{
 const start=endNode(from),goal=startNode(to);
 const best=new Map<string,number>(),prev=new Map<string,string|null>(),states=new Map<string,DirEdge>();
 const queue:{k:string;d:number}[]=[];
 const push=(d:DirEdge,cost:number,from_:string|null)=>{const k=key(d.e,d.dir);if(cost<(best.get(k)??Infinity)){best.set(k,cost);prev.set(k,from_);states.set(k,d);queue.push({k,d:cost});}};
 const first=outgoing(start).filter(o=>!(o.e===from.e&&o.dir===-from.dir)||NODES[start]!.edges.length===1);
 if(start===goal&&!first.length)return[];
 if(start===goal)return[];
 for(const o of first)push(o,o.e.poly.len,null);
 let found:string|null=null;
 while(queue.length){
  queue.sort((p,q)=>q.d-p.d);const cur=queue.pop()!;
  if(cur.d>(best.get(cur.k)??Infinity))continue;
  const d=states.get(cur.k)!;
  if(endNode(d)===goal){
   // arriving at the goal node: the next edge is `to`; accept
   if(!found||cur.d<(best.get(found)??Infinity))found=cur.k;
   break;
  }
  for(const o of outgoing(endNode(d))){
    if(o.e===d.e&&o.dir===-d.dir&&NODES[endNode(d)]!.edges.length>1)continue;
   push(o,cur.d+o.e.poly.len,cur.k);
  }
 }
 if(!found)return null;
 const out:DirEdge[]=[];
 for(let k:string|null=found;k;k=prev.get(k)??null)out.push(states.get(k)!);
 return out.reverse();
}
/** Lane point + heading for a directed edge at distance t along its lane. */
export function laneAt(d:DirEdge,t:number){const p=directedPoly(d),a=polyAt(p,t);return{x:a.x,z:a.z,tx:a.tx,tz:a.tz};}
export function sliceLane(d:DirEdge,t0:number,t1:number,step=2):Vec[]{
 const p=directedPoly(d),out:Vec[]=[];
 const n=Math.max(1,Math.ceil(Math.abs(t1-t0)/step));
 for(let i=0;i<=n;i++){const a=polyAt(p,t0+(t1-t0)*i/n);out.push([a.x,a.z]);}
 return out;
}
function dirOfDoor(a:Anchor):1|-1{return a.side===1?1:-1;}   // door on the right of the travel direction

export type RidePath={pts:Vec[];cum:number[];len:number;kerbA:number;kerbB:number;ys:number[];edges:DirEdge[]};
const pathCache=new Map<string,RidePath|null>();
/** Centre-line of a ride: spawn behind the first door, stop at it, drive to the second door and stop. */
export function buildRidePath(a:Anchor,b:Anchor):RidePath|null{
 const k=`${a.edge}:${Math.round(a.s)}:${a.side}>${b.edge}:${Math.round(b.s)}:${b.side}`;
 if(pathCache.has(k))return pathCache.get(k)!;
 const eA=EDGE_BY_ID[a.edge],eB=EDGE_BY_ID[b.edge];
 // A stale or cross-world anchor must fail closed instead of crashing the render loop.
 if(!eA||!eB){pathCache.set(k,null);return null;}
 const dA:DirEdge={e:eA,dir:dirOfDoor(a)},dB:DirEdge={e:eB,dir:dirOfDoor(b)};
 if(eA.oneWay&&dA.dir<0||eB.oneWay&&dB.dir<0){pathCache.set(k,null);return null;}
 const pts:Vec[]=[],ys:number[]=[];
 const add=(list:Vec[],d:DirEdge,t0:number,t1:number)=>{
   list.forEach((p,i)=>{const t=t0+(t1-t0)*(list.length>1?i/(list.length-1):0);pts.push(p);ys.push(edgeY(d.e,d.dir>0?t:d.e.poly.len-t));}); };
 const tA=laneS(dA,a.s),tB=laneS(dB,b.s);
 const spawn=Math.max(0,tA-34);
 let chain:DirEdge[]=[];
 const sameEdgeAhead=dA.e===dB.e&&dA.dir===dB.dir&&tB>tA+6;
 if(!sameEdgeAhead){const r=routeEdges(dA,dB);if(!r){pathCache.set(k,null);return null;}chain=r;}
 const appr=sliceLane(dA,spawn,tA);add(appr,dA,spawn,tA);
 const kerbIdx=pts.length-1;
 const endA=sameEdgeAhead?tB:directedPoly(dA).len;
 const rest=sliceLane(dA,tA,endA).slice(1);add(rest,dA,tA,endA);
 if(!sameEdgeAhead){
  for(const d of chain){const L=directedPoly(d).len;add(sliceLane(d,0,L),d,0,L);}
  add(sliceLane(dB,0,tB),dB,0,tB);
 }
 const kerbDist=cumLen(pts.slice(0,kerbIdx+1));
 // smooth the joints between roads
 const smoothPts:Vec[]=[],smoothY:number[]=[];
 for(let i=0;i<pts.length;i++){
  if(i>0&&dist(pts[i]!,pts[i-1]!)>2.6){
    const p0=pts[i-1]!,p1=pts[i]!,pp=pts[Math.max(0,i-2)]!,pn=pts[Math.min(pts.length-1,i+1)]!;
   const t0:Vec=[p0[0]-pp[0],p0[1]-pp[1]],t1:Vec=[pn[0]-p1[0],pn[1]-p1[1]];
   const l0=Math.hypot(...t0)||1,l1=Math.hypot(...t1)||1;
   const mid=connect(p0,[t0[0]/l0,t0[1]/l0],p1,[t1[0]/l1,t1[1]/l1],8);
   mid.forEach(m=>{smoothPts.push(m);smoothY.push(ys[i-1]!);});
  }
  smoothPts.push(pts[i]!);smoothY.push(ys[i]!);
 }
 const cum=[0];for(let i=1;i<smoothPts.length;i++)cum.push(cum[i-1]!+dist(smoothPts[i]!,smoothPts[i-1]!));
 const out:RidePath={pts:smoothPts,cum,len:cum[cum.length-1]!,kerbA:kerbDist,kerbB:cum[cum.length-1]!,ys:smoothY,edges:chain};
 pathCache.set(k,out);return out;
}
function cumLen(p:Vec[]){let l=0;for(let i=1;i<p.length;i++)l+=dist(p[i]!,p[i-1]!);return l;}
export function pathAt(p:RidePath,s:number){
 const c=clamp(s,0,p.len);let k=1;while(k<p.cum.length-1&&p.cum[k]!<c)k++;
 const a=p.pts[k-1]!,b=p.pts[k]!,seg=p.cum[k]!-p.cum[k-1]!||1,u=(c-p.cum[k-1]!)/seg;
 return{x:lerp(a[0],b[0],u),z:lerp(a[1],b[1],u),y:lerp(p.ys[k-1]!,p.ys[k]!,u),yaw:Math.atan2(b[0]-a[0],b[1]-a[1])};
}

export const WALK_SPEED=2.4;
export const RIDE_SPEED:Record<string,number>={danfo:9,bike:11,uber:13,indrive:12,suv:13,pilot:30,driver:13,car:13};
export type RidePlan={total:number;at:(t:number)=>{car:{x:number;y:number;z:number;yaw:number;visible:boolean};person:{x:number;z:number;yaw:number;visible:boolean;walking:boolean};phase:"approach"|"board"|"ride"|"exit"|"done"}};
const smoothU=(u:number)=>{const c=clamp(u,0,1);return c*c*(3-2*c);};
export function makeRidePlan(a:Anchor,b:Anchor,mode:string):RidePlan{
 const path=buildRidePath(a,b);
 const doorA=a.door,doorB=b.door;
 if(!path){
  // No drivable route: the person just walks.
  const L=dist(doorA,doorB),T=Math.max(1,L/WALK_SPEED);
  return{total:T,at:t=>{const u=clamp(t/T,0,1);const x=lerp(doorA[0],doorB[0],u),z=lerp(doorA[1],doorB[1],u);return{phase:u>=1?"done":"ride",car:{x,y:0,z,yaw:0,visible:false},person:{x,z,yaw:Math.atan2(doorB[0]-doorA[0],doorB[1]-doorA[1]),visible:true,walking:u<1}};}};
 }
 const rv=RIDE_SPEED[mode]??10;
 const D0=Math.max(8,path.kerbA),D1=Math.max(0,path.len-D0);
 const T0=Math.max(.9,2*D0/rv);
 const v=Math.max(rv,1.5*D1/16),T1=D1>.01?1.5*D1/v:0;
 const kerbA=pathAt(path,D0),kerbB=pathAt(path,path.len);
 const walkA=dist(doorA,[kerbA.x,kerbA.z]),walkB=dist(doorB,[kerbB.x,kerbB.z]);
 const Tb=walkA/WALK_SPEED+.5,Te=walkB/WALK_SPEED+.7;
 const total=T0+Tb+T1+Te;
 const lerp2=(p:Vec,q:Vec,u:number):Vec=>[lerp(p[0],q[0],u),lerp(p[1],q[1],u)];
 return{total,at:(t)=>{
  if(t<T0){const u=clamp(t/T0,0,1),s=pathAt(path,D0*(1-(1-u)*(1-u)));return{phase:"approach",car:{...s,visible:true},person:{x:doorA[0],z:doorA[1],yaw:a.yaw,visible:true,walking:false}};}
  const stopA=pathAt(path,D0);
  if(t<T0+Tb){const u=clamp((t-T0)/Tb,0,1),p=lerp2(doorA,[kerbA.x,kerbA.z],smoothU(u));return{phase:"board",car:{...stopA,visible:true},person:{x:p[0],z:p[1],yaw:Math.atan2(kerbA.x-doorA[0],kerbA.z-doorA[1]),visible:u<.95,walking:u<.9}};}
  if(t<T0+Tb+T1){const u=clamp((t-T0-Tb)/T1,0,1),s=pathAt(path,D0+D1*smoothU(u));return{phase:"ride",car:{...s,visible:true},person:{x:s.x,z:s.z,yaw:s.yaw,visible:false,walking:false}};}
  if(t<total){const u=clamp((t-T0-Tb-T1)/Te,0,1),p=lerp2([kerbB.x,kerbB.z],doorB,smoothU(Math.min(1,u*1.15)));return{phase:"exit",car:{...kerbB,visible:true},person:{x:p[0],z:p[1],yaw:Math.atan2(doorB[0]-kerbB.x,doorB[1]-kerbB.z),visible:u>.05,walking:u<.85}};}
  return{phase:"done",car:{...kerbB,visible:true},person:{x:doorB[0],z:doorB[1],yaw:b.yaw,visible:true,walking:false}};
 }};
}
const planCache=new Map<string,RidePlan>();
export function ridePlan(a:Anchor,b:Anchor,mode:string){
 const k=`${a.edge}${a.s.toFixed(0)}${a.side}|${b.edge}${b.s.toFixed(0)}${b.side}|${mode}`;
 let p=planCache.get(k);if(!p){if(planCache.size>40)planCache.clear();p=makeRidePlan(a,b,mode);planCache.set(k,p);}return p;
}
export function anchorOfPoint(p:Vec):Anchor{
 for(const a of anchors.values())if(Math.abs(a.door[0]-p[0])<.05&&Math.abs(a.door[1]-p[1])<.05)return a;
 return anchorAtPoint(p[0],p[1]);
}
export const tripSeconds=(from:Vec,to:Vec,mode:string)=>ridePlan(anchorOfPoint(from),anchorOfPoint(to),mode).total;

const SOLIDS=[...PLOTS.map(p=>({x:p.x,z:p.z,w:p.w,d:p.d,yaw:p.yaw})),...FILLERS.map(p=>({x:p.x,z:p.z,w:p.w,d:p.d,yaw:p.yaw})),
 ...LANDMARKS.flatMap(l=>venueBlocks(l).map(b=>{const q=blockPose(l,b);return{x:q.x,z:q.z,w:b.w+.6,d:b.d+.6,yaw:q.yaw};}))];
function insideSolid(x:number,z:number,pad:number){
 for(const b of SOLIDS){
  const dx=x-b.x,dz=z-b.z;if(dx*dx+dz*dz>(Math.hypot(b.w,b.d)/2+pad+1)**2)continue;
  const c=Math.cos(b.yaw),s=Math.sin(b.yaw),lx=dx*c-dz*s,lz=dx*s+dz*c;
  if(Math.abs(lx)<b.w/2+pad&&Math.abs(lz)<b.d/2+pad)return true;
 }
 return false;
}
/** True where a person (pad ≈ .5) or a car (pad ≈ 1.6) may be: on dry ground, not in water, not inside a building or a set piece's walls. */
export function canStand(x:number,z:number,pad=.5):boolean{
 const es=editorSurfaceAt(x,z,0),edOk=es!==null;
 if(edOk&&es!>1.2)return true;
 if(Math.abs(x)>WORLD.rx-8||Math.abs(z)>WORLD.rz-8)return false;
 if(!edOk&&terrainHeight(x,z)<-.25)return false;
 // the bridge is dry but terrain under it is river: allow standing on a bridge or road
 if(insideSolid(x,z,pad))return false;
 for(const l of LANDMARKS){
  const d=Math.hypot(x-l.x,z-l.z);
  if(l.kind==="stadium"&&d>26&&d<36&&Math.abs(Math.atan2(z-l.z,x-l.x)-Math.atan2(l.gate[1]-l.z,l.gate[0]-l.x))>.45)return false;   // the bowl wall, except at the gate
  if(l.kind==="refinery"&&d<l.r-6&&d>l.r-9)return false;
 }
 return true;
}
/** Height of the surface a person stands on at (x,z): pavement, asphalt, or grass. */
/** Height of the walkable surface at x,z. `cur` is the height you are already at: it decides between the deck of a flyover
 * and the road underneath it (the ring road runs straight under the Eko Flyover). */
const ROAD_Y=.04,PAVE_Y=.14;
export function surfaceY(x:number,z:number,cur=0):number{
 {const ey=editorSurfaceAt(x,z,0,cur);if(ey!==null)return ey;}
 let ground=0,deck:number|null=null,bridge=false;
 for(const e of EDGES){
  const h=nearestOnPoly(e.poly,x,z);
  if(e.kind==="flyover"||e.kind==="bridge"){
   if(h.d<e.width/2){const y=edgeY(e,h.s)+ROAD_Y;if(e.kind==="bridge"){deck=y;bridge=true;}else if(deck===null||Math.abs(y-cur)<Math.abs(deck-cur))deck=y;}
   continue;
  }
  if(h.d<e.width/2)ground=Math.max(ground,ROAD_Y);
  else if(h.d<e.width/2+SIDEWALK_W&&e.sidewalk)ground=Math.max(ground,PAVE_Y);
 }
 if(deck!==null&&(bridge||Math.abs(deck-cur)<1.7))return deck;
 return ground;
}
/** Nearest location door within `r` of a point (for "Enter" prompts). */
export function nearestDoor(x:number,z:number,doors:{id:string;p:Vec}[],r=7){
 let best:{id:string;d:number}|null=null;
 for(const d of doors){const q=Math.hypot(d.p[0]-x,d.p[1]-z);if(q<r&&(!best||q<best.d))best={id:d.id,d:q};}
 return best;
}
