// Pure city layout + routing logic (no three.js): where roads, lanes, sidewalks and buildings are,
// where each location's door is, and how a ride drives from one door to another.
import type { Location } from "@/lib/game";

export type Vec=[number,number];
export const ROAD_LINES=[-42,-28,-14,0,14,28,42];
export const ROAD_HALF=2.9;          // half width of the asphalt (two lanes of 2.9)
export const LANE=1.45;              // lane centre, measured from the road centre line
export const WALK=3.6;               // sidewalk walking line, measured from the road centre line
export const ROAD_END=45.5;          // roads run from -ROAD_END to ROAD_END
export const CELL_CENTRES=[-35,-21,-7,7,21,35];
export const CELL_HALF=4.1;          // paved block is +-4.1 around the cell centre (road edge to road edge)
export const ZONE=2.6;               // buildings never leave +-2.6 around the cell centre
export const LOOP=3.4;               // sidewalk loop half-side around a cell (walkers, doors)
export const WALK_SPEED=2.4;         // world units / second on foot
export const RIDE_SPEED:Record<string,number>={danfo:8,uber:12,indrive:11,suv:12};
export const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
export const toWorld=(n:unknown)=>((Number(n??50)-50)*.78);
export const hash=(s:string)=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return Math.abs(h>>>0);};
const nearestIndex=(v:number,arr:number[])=>{let b=0;for(let i=1;i<arr.length;i++)if(Math.abs(arr[i]-v)<Math.abs(arr[b]-v))b=i;return b;};
export const nearestRoad=(v:number)=>ROAD_LINES[nearestIndex(v,ROAD_LINES)];

// ----- Locations -> cells ---------------------------------------------------
export type Slot={id:string;ci:number;cj:number;cx:number;cz:number;row:number;sgn:1|-1;door:Vec;facing:number};
function makeSlot(id:string,ci:number,cj:number):Slot{
 const cx=CELL_CENTRES[ci],cz=CELL_CENTRES[cj];
 const row=hash(id+"row")%2?cz+7:cz-7;
 const sgn:1|-1=row<cz?1:-1;
 return{id,ci,cj,cx,cz,row,sgn,door:[cx,row+sgn*WALK],facing:sgn===1?Math.PI:0};
}
type LocLike={id:unknown;map_x?:unknown;map_y?:unknown};
const slots=new Map<string,Slot>();
let signature="";
const cellsByDistance=(wx:number,wz:number)=>{
 const cells:{ci:number;cj:number;d:number}[]=[];
 for(let ci=0;ci<CELL_CENTRES.length;ci++)for(let cj=0;cj<CELL_CENTRES.length;cj++)cells.push({ci,cj,d:Math.hypot(CELL_CENTRES[ci]-wx,CELL_CENTRES[cj]-wz)});
 return cells.sort((a,b)=>a.d-b.d);
};
/** Give every location its own city block (nearest free one) so no two buildings overlap and none sits on a road. */
export function layoutLocations(locations:LocLike[]){
 const sig=locations.map(l=>`${String(l.id)}:${String(l.map_x)}:${String(l.map_y)}`).join("|");
 if(sig===signature)return;
 signature=sig;slots.clear();
 const taken=new Set<string>();
 [...locations].sort((a,b)=>String(a.id)<String(b.id)?-1:1).forEach(l=>{
  const cells=cellsByDistance(toWorld(l.map_x),toWorld(l.map_y));
  const pick=cells.find(c=>!taken.has(c.ci+","+c.cj))??cells[0];
  taken.add(pick.ci+","+pick.cj);
  slots.set(String(l.id),makeSlot(String(l.id),pick.ci,pick.cj));
 });
}
export function slotFor(l:Pick<Location,"id"|"map_x"|"map_y">|LocLike):Slot{
 const id=String(l.id),known=slots.get(id);
 if(known)return known;
 const c=cellsByDistance(toWorld(l.map_x),toWorld(l.map_y))[0];
 return makeSlot(id,c.ci,c.cj);
}
/** Where the player stands for a location: on the pavement in front of its door. */
export const locationPoint=(l:LocLike):Vec=>slotFor(l).door;
export const allSlots=()=>[...slots.values()];

// ----- Blocks ------------------------------------------------------------------
export type CellType="location"|"house"|"tower"|"market"|"park";
export type Cell={ci:number;cj:number;cx:number;cz:number;type:CellType;slot?:Slot;w:number;d:number;floors:number;tint:number;rot:number;houseKey:number;billboard?:number};
export function buildCells(billboardCount:number):Cell[]{
 const bySlot=new Map<string,Slot>();slots.forEach(s=>bySlot.set(s.ci+","+s.cj,s));
 const cells:Cell[]=[];
 for(let ci=0;ci<CELL_CENTRES.length;ci++)for(let cj=0;cj<CELL_CENTRES.length;cj++){
  const key=`cell-${ci}-${cj}`,h=hash(key),slot=bySlot.get(ci+","+cj),r=h%100;
  const type:CellType=slot?"location":r<12?"park":r<24?"market":r<62?"house":"tower";
  cells.push({ci,cj,cx:CELL_CENTRES[ci],cz:CELL_CENTRES[cj],type,slot,w:3.6+hash(key+"w")%4*.35,d:3.6+hash(key+"d")%4*.35,floors:3+hash(key+"f")%6,tint:hash(key+"c"),rot:(hash(key+"r")%4)*Math.PI/2,houseKey:1+hash(key+"t")%21});
 }
 // Billboards stand on the roofs of tall towers.
 const candidates=cells.filter(c=>c.type==="house"||c.type==="tower").sort((a,b)=>hash(`bb${a.ci}${a.cj}`)-hash(`bb${b.ci}${b.cj}`));
 candidates.slice(0,billboardCount).forEach((c,i)=>{c.type="tower";c.floors=Math.max(c.floors,5);c.billboard=i;});
 return cells;
}

// ----- Walking ----------------------------------------------------------------------
/** Pavement perimeter of a block: P in [0, 8*LOOP) walks clockwise. Returns position and heading (x,z). */
export function perimeterAt(cx:number,cz:number,P:number,dir:1|-1=1){
 const L=8*LOOP,side=2*LOOP;
 let p=((dir>0?P:L-P)%L+L)%L;
 let x:number,z:number,dx:number,dz:number;
 if(p<side){x=-LOOP+p;z=-LOOP;dx=1;dz=0;}
 else if(p<2*side){x=LOOP;z=-LOOP+(p-side);dx=0;dz=1;}
 else if(p<3*side){x=LOOP-(p-2*side);z=LOOP;dx=-1;dz=0;}
 else{x=-LOOP;z=LOOP-(p-3*side);dx=0;dz=-1;}
 return{x:cx+x,z:cz+z,dx:dx*dir,dz:dz*dir};
}
/** Nearest point where a person may stand (pavement or road): never inside a building zone. */
export function walkable(p:Vec):Vec{
 let[x,z]=p;
 x=clamp(x,-ROAD_END,ROAD_END);z=clamp(z,-ROAD_END,ROAD_END);
 const ci=nearestIndex(x,CELL_CENTRES),cj=nearestIndex(z,CELL_CENTRES);
 const cx=CELL_CENTRES[ci],cz=CELL_CENTRES[cj];
 if(Math.abs(x-cx)<LOOP-.2&&Math.abs(z-cz)<LOOP-.2){
  // Inside a block: push to the closest pavement edge of that block.
  const dx=x-cx,dz=z-cz;
  if(Math.abs(dx)>Math.abs(dz))x=cx+Math.sign(dx||1)*LOOP;else z=cz+Math.sign(dz||1)*LOOP;
 }
 return[x,z];
}

// ----- Traffic lights ---------------------------------------------------------------
/** 15 s cycle: vertical roads green, all red, horizontal roads green, all red. */
export function signalAt(t:number){
 const c=((t%15)+15)%15;
 return{v:c<6,h:c>=7.5&&c<13.5,index:c<6?0:c<7.5?1:c<13.5?2:3};
}

// ----- Rides ------------------------------------------------------------------------
type Dir=0|1|2|3; // 0:+x 1:+z 2:-x 3:-z
const DX=[1,0,-1,0],DZ=[0,1,0,-1];
function doorInfo(p:Vec){const row=nearestRoad(p[1]);const sgn:1|-1=p[1]>=row?1:-1;return{cx:p[0],row,sgn};}
/** Centre-line route a car follows: spawn -> kerb in front of the start door -> ... -> kerb in front of the end door. */
export function routeBetween(a:Vec,b:Vec):Vec[]{
 const A=doorInfo(a),B=doorInfo(b);
 const hA:Dir=A.sgn===1?0:2;                       // drive on the side of the road nearest the door
 const jA=ROAD_LINES.indexOf(A.row),jB=ROAD_LINES.indexOf(B.row);
 const spawnX=hA===0?Math.max(-44,A.cx-28):Math.min(44,A.cx+28);
 const pts:Vec[]=[[spawnX,A.row],[A.cx,A.row]];
 // first intersection ahead of the kerb
 let i1=-1;
 if(hA===0){i1=ROAD_LINES.findIndex(l=>l>A.cx+.5);}else{for(let i=ROAD_LINES.length-1;i>=0;i--)if(ROAD_LINES[i]<A.cx-.5){i1=i;break;}}
 if(i1<0)i1=hA===0?ROAD_LINES.length-1:0;
 const N=ROAD_LINES.length,id=(i:number,j:number,h:number)=>((i*N+j)*4+h);
 const dist=new Map<number,number>(),parent=new Map<number,number>(),queue:number[]=[];
 const startH:Dir[]=[hA,((hA+1)%4) as Dir,((hA+3)%4) as Dir];
 startH.forEach(h=>{const s=id(i1,jA,h);dist.set(s,0);queue.push(s);});
 for(let q=0;q<queue.length;q++){
  const s=queue[q],h=s%4,j=Math.floor(s/4)%N,i=Math.floor(s/4/N);
  const ni=i+DX[h],nj=j+DZ[h];
  if(ni<0||nj<0||ni>=N||nj>=N)continue;
  for(const h2 of [h,(h+1)%4,(h+3)%4]){
   const t=id(ni,nj,h2);
   if(dist.has(t))continue;
   dist.set(t,dist.get(s)!+1);parent.set(t,s);queue.push(t);
  }
 }
 const iL=(()=>{let r=0;for(let i=0;i<N;i++)if(ROAD_LINES[i]<B.cx-.5)r=i;return r;})();
 const iR=(()=>{for(let i=0;i<N;i++)if(ROAD_LINES[i]>B.cx+.5)return i;return N-1;})();
 const g1=id(iL,jB,0),g2=id(iR,jB,2);
 const d1=(dist.get(g1)??1e9)+(B.sgn===1?0:.5),d2=(dist.get(g2)??1e9)+(B.sgn===1?.5:0);
 let goal=d1<=d2?g1:g2;
 if(!dist.has(goal))goal=dist.has(g1)?g1:g2;
 const chain:number[]=[];
 for(let s:number|undefined=goal;s!==undefined;s=parent.get(s))chain.push(s);
 chain.reverse().forEach(s=>{const j=Math.floor(s/4)%N,i=Math.floor(s/4/N);pts.push([ROAD_LINES[i],ROAD_LINES[j]]);});
 pts.push([B.cx,B.row]);
 // drop zero-length steps
 return pts.filter((p,k)=>k===0||Math.hypot(p[0]-pts[k-1][0],p[1]-pts[k-1][1])>.01);
}
const norm=(x:number,z:number):Vec=>{const l=Math.hypot(x,z)||1;return[x/l,z/l];};
/** Shift a centre-line route into the right-hand lane (cars drive on the right) and round its corners. */
export function laneRoute(pts:Vec[]):Vec[]{
 const n=pts.length;
 const nrm:Vec[]=[];
 for(let i=0;i<n-1;i++){const[dx,dz]=norm(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]);nrm.push([-dz,dx]);}
 const off:Vec[]=pts.map((p,i)=>{
  const a=i>0?nrm[i-1]:null,b=i<n-1?nrm[i]:null;
  if(a&&b){const same=Math.abs(a[0]-b[0])<1e-6&&Math.abs(a[1]-b[1])<1e-6;return same?[p[0]+b[0]*LANE,p[1]+b[1]*LANE]:[p[0]+(a[0]+b[0])*LANE,p[1]+(a[1]+b[1])*LANE];}
  const m=(a??b)!;return[p[0]+m[0]*LANE,p[1]+m[1]*LANE];
 });
 const out:Vec[]=[off[0]];
 const R=1.3;
 for(let i=1;i<n-1;i++){
  const d1=norm(off[i][0]-off[i-1][0],off[i][1]-off[i-1][1]),d2=norm(off[i+1][0]-off[i][0],off[i+1][1]-off[i][1]);
  if(d1[0]*d2[0]+d1[1]*d2[1]>.99){out.push(off[i]);continue;}
  const l1=Math.hypot(off[i][0]-off[i-1][0],off[i][1]-off[i-1][1]),l2=Math.hypot(off[i+1][0]-off[i][0],off[i+1][1]-off[i][1]);
  const r=Math.min(R,l1/2,l2/2);
  const A:Vec=[off[i][0]-d1[0]*r,off[i][1]-d1[1]*r],B:Vec=[off[i][0]+d2[0]*r,off[i][1]+d2[1]*r];
  out.push(A);
  for(const t of [.2,.4,.6,.8]){const u=1-t;out.push([u*u*A[0]+2*u*t*off[i][0]+t*t*B[0],u*u*A[1]+2*u*t*off[i][1]+t*t*B[1]]);}
  out.push(B);
 }
 out.push(off[n-1]);
 return out;
}
export type RidePlan={total:number;at:(t:number)=>{car:{x:number;z:number;yaw:number;visible:boolean};person:{x:number;z:number;yaw:number;visible:boolean;walking:boolean};phase:"approach"|"board"|"ride"|"exit"|"done"}};
const smooth=(u:number)=>{const c=clamp(u,0,1);return c*c*(3-2*c);};
export function makeRidePlan(a:Vec,b:Vec,mode:string):RidePlan{
 const centre=routeBetween(a,b),lane=laneRoute(centre);
 const cum=[0];for(let i=1;i<lane.length;i++)cum.push(cum[i-1]+Math.hypot(lane[i][0]-lane[i-1][0],lane[i][1]-lane[i-1][1]));
 const total=cum[cum.length-1];
 const D0=Math.hypot(lane[1][0]-lane[0][0],lane[1][1]-lane[0][1]);
 const D1=Math.max(0,total-D0);
 const v=Math.max(RIDE_SPEED[mode]??10,1.5*D1/14);
 const rv=RIDE_SPEED[mode]??10,T0=Math.max(.8,2*D0/rv);
 const T1=D1>.01?1.5*D1/v:0;
 const kerbA:Vec=lane[1],kerbB:Vec=lane[lane.length-1];
 const walkA=Math.hypot(a[0]-kerbA[0],a[1]-kerbA[1]),walkB=Math.hypot(b[0]-kerbB[0],b[1]-kerbB[1]);
 const Tb=walkA/WALK_SPEED+.5,Te=walkB/WALK_SPEED+.7;
 const sample=(d:number)=>{
  const c=clamp(d,0,total);let k=1;while(k<cum.length-1&&cum[k]<c)k++;
  const seg=cum[k]-cum[k-1]||1,u=(c-cum[k-1])/seg;
  const dx=lane[k][0]-lane[k-1][0],dz=lane[k][1]-lane[k-1][1];
  return{x:lane[k-1][0]+dx*u,z:lane[k-1][1]+dz*u,yaw:Math.atan2(dx,dz)};
 };
 const first=sample(0),last=sample(total);
 const sum=T0+Tb+T1+Te;
 const lerp=(p:Vec,q:Vec,u:number):Vec=>[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u];
 return{total:sum,at:(t)=>{
  if(t<T0){
   const u=clamp(t/T0,0,1),s=sample(D0*(1-(1-u)*(1-u)));
   return{phase:"approach",car:{...s,visible:true},person:{x:a[0],z:a[1],yaw:a[1]>=nearestRoad(a[1])?Math.PI:0,visible:true,walking:false}};
  }
  const stopA=sample(D0);
  if(t<T0+Tb){
   const u=clamp((t-T0)/Tb,0,1),p=lerp(a,kerbA,smooth(u));
   return{phase:"board",car:{...stopA,visible:true},person:{x:p[0],z:p[1],yaw:Math.atan2(kerbA[0]-a[0],kerbA[1]-a[1]),visible:u<.95,walking:u<.9}};
  }
  if(t<T0+Tb+T1){
   const u=clamp((t-T0-Tb)/T1,0,1),s=sample(D0+D1*smooth(u));
   return{phase:"ride",car:{...s,visible:true},person:{x:s.x,z:s.z,yaw:s.yaw,visible:false,walking:false}};
  }
  if(t<sum){
   const u=clamp((t-T0-Tb-T1)/Te,0,1),p=lerp(kerbB,b,smooth(Math.min(1,u*1.15)));
   return{phase:"exit",car:{...last,visible:true},person:{x:p[0],z:p[1],yaw:Math.atan2(b[0]-kerbB[0],b[1]-kerbB[1]),visible:u>.05,walking:u<.85}};
  }
  return{phase:"done",car:{...last,visible:true},person:{x:b[0],z:b[1],yaw:Math.atan2(b[0]-kerbB[0],b[1]-kerbB[1]),visible:true,walking:false}};
 }};
}
const planCache=new Map<string,RidePlan>();
export function ridePlan(a:Vec,b:Vec,mode:string){
 const key=`${a.join(",")}|${b.join(",")}|${mode}`;
 let p=planCache.get(key);
 if(!p){if(planCache.size>40)planCache.clear();p=makeRidePlan(a,b,mode);planCache.set(key,p);}
 return p;
}
/** Seconds a whole ride takes: car arrives, you get in, you ride, you get out. */
export const tripSeconds=(a:Vec,b:Vec,mode:string)=>ridePlan(a,b,mode).total;

// ----- Traffic ------------------------------------------------------------------------
// Every road has two lanes: one per direction, cars keep to the right. Cars in the same lane never overtake,
// keep a gap to the car in front, and stop at the stop line when their light is red.
export type LaneCar={id:number;s:number};
export type Lane={axis:"x"|"z";line:number;dir:1|-1;speed:number;cars:LaneCar[]};
export const LANE_LEN=2*ROAD_END;
export const CAR_GAP=6;               // minimum distance between car centres in one lane
export const STOP_BEFORE=7.3;         // car centre stops this far before the junction centre (front bumper behind the stop line)
export function makeLanes(carsPerLane:(laneIndex:number)=>number):Lane[]{
 const lanes:Lane[]=[];let id=0,k=0;
 for(const axis of ["x","z"] as const)for(const line of ROAD_LINES)for(const dir of [1,-1] as const){
  const n=carsPerLane(k),cars:LaneCar[]=[];
  const gap=LANE_LEN/Math.max(1,n),off=(hash(`lane${k}`)%1000)/1000*gap;
  for(let i=0;i<n;i++)cars.push({id:id++,s:(off+i*gap)%LANE_LEN});
  lanes.push({axis,line,dir,speed:5+(hash(`lanev${k}`)%5)*.7,cars});
  k++;
 }
 return lanes;
}
/** Position and heading of a car that has driven `s` along a lane. */
export function lanePose(l:Lane,s:number){
 if(l.axis==="x")return l.dir>0?{x:-ROAD_END+s,z:l.line+LANE,yaw:Math.PI/2}:{x:ROAD_END-s,z:l.line-LANE,yaw:-Math.PI/2};
 return l.dir>0?{x:l.line-LANE,z:-ROAD_END+s,yaw:0}:{x:l.line+LANE,z:ROAD_END-s,yaw:Math.PI};
}
export function stepLane(l:Lane,dt:number,sig:{v:boolean;h:boolean}){
 const green=l.axis==="x"?sig.h:sig.v;
 const stops=ROAD_LINES.map(L=>(l.dir>0?L+ROAD_END:ROAD_END-L)-STOP_BEFORE).sort((a,b)=>a-b);
 l.cars.sort((a,b)=>b.s-a.s);
 for(let i=0;i<l.cars.length;i++){
  const c=l.cars[i];
  let ns=c.s+l.speed*dt;
  if(!green)for(const st of stops)if(c.s<=st+.02&&ns>st){ns=st;break;}
  if(i>0)ns=Math.min(ns,l.cars[i-1].s-CAR_GAP);
  ns=Math.max(ns,c.s);
  if(ns>=LANE_LEN){
   let rear=Infinity;for(const o of l.cars)if(o!==c)rear=Math.min(rear,o.s);
   ns=rear>=CAR_GAP?ns-LANE_LEN:LANE_LEN;
  }
  c.s=ns;
 }
}
/** Traffic light cycle shared by cars and the lamps: vertical roads (travel along z) first, then horizontal. */
export function signalPhase(t:number){
 const c=((t%15)+15)%15;
 return{v:c<6,h:c>=7.5&&c<13.5,vAmber:c>=5.2&&c<6,hAmber:c>=12.7&&c<13.5};
}
