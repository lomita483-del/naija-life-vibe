// Traffic on the road graph: cars follow lanes, keep a gap, stop at junction lights, give way entering roundabouts,
// and crawl through the jammed roads where the hawkers work. Pure data so it can be tested in node.
import { ACTOR } from "@/lib/worldScale";
import { hash, polyAt, rnd, type Poly } from "./geom";
import { EDGES, NODES, edgeY, type Edge } from "./worldData";

type DE={key:string;e:Edge;dir:1|-1;lane:Poly;len:number;from:string;to:string;stop:number;cars:Car[];jam:boolean};
export type Car={id:number;de:DE;t:number;v:number;speed:number;next:DE|null;kind:"car"|"danfo"|"keke"|"okada"|"suv";color:string;hold:number};
const CAR_LEN=5.2;
const COLOURS=["#e6e0d3","#c64f37","#416b82","#263a3a","#7a7f86","#8b2f45","#2e5e4e","#b8892e"];

type Net={dirs:DE[];out:Map<string,DE[]>;inc:Map<string,DE[]>};
/** Each simulation gets its own copy of the directed edges (they hold the cars), so two simulations never share state. */
function buildNet():Net{
 const all:DE[]=[];
 for(const e of EDGES){
  if(e.kind==="dirt")continue;                                    // lanes and cul-de-sacs stay quiet
  all.push({key:e.id+"+",e,dir:1,lane:e.lane.f,len:e.lane.f.len,from:e.a,to:e.b,stop:0,cars:[],jam:e.jam});
  if(e.lane.r)all.push({key:e.id+"-",e,dir:-1,lane:e.lane.r,len:e.lane.r.len,from:e.b,to:e.a,stop:0,cars:[],jam:e.jam});
 }
 // drop directed edges that lead into a dead end (cars would have to U-turn there) until stable
 let list=all;
 for(;;){
  const out=new Map<string,DE[]>();list.forEach(d=>{(out.get(d.from)||out.set(d.from,[]).get(d.from)!).push(d);});
  const keep=list.filter(d=>(out.get(d.to)||[]).some(n=>n.e!==d.e));
  if(keep.length===list.length)break;list=keep;
 }
 const out=new Map<string,DE[]>(),inc=new Map<string,DE[]>();
 for(const d of list){
  const deg=NODES[d.to]!.edges.length,end=d.dir>0?d.e.trimB:d.e.trimA;
  d.stop=Math.max(2,d.len-Math.max(end,2)-1.2);
  d.stop=deg>=3&&NODES[d.to]!.kind!=="ring"?d.stop:d.len+1;      // stop line only at signalled junctions
  (out.get(d.from)||out.set(d.from,[]).get(d.from)!).push(d);
  (inc.get(d.to)||inc.set(d.to,[]).get(d.to)!).push(d);
 }
 return{dirs:list,out,inc};
}
const SLOT=7;

export type Traffic={cars:Car[];step:(dt:number,time:number)=>void;pose:(c:Car)=>{x:number;y:number;z:number;yaw:number};}
export function makeTraffic(n:number):Traffic{
 const net=buildNet(),DIRS=net.dirs,OUT=net.out;
 const incoming=(node:string)=>net.inc.get(node)||[];
 /** Is this approach green at time t? One approach at a time, a short all-red gap between. */
 const green=(d:DE,time:number)=>{
  const inc=incoming(d.to);if(inc.length<3)return true;
  const idx=inc.indexOf(d),period=inc.length*SLOT,t=(time+hash(d.to)%period)%period;
  return t>=idx*SLOT&&t<(idx+1)*SLOT-1.1;
 };
 const cars:Car[]=[];
 const starts=DIRS.filter(d=>d.len>16).sort((a,b)=>a.key<b.key?-1:1);
 const pickNext=(d:DE,seed:string):DE|null=>{
  const opts=(OUT.get(d.to)||[]).filter(o=>o.e!==d.e);
  if(!opts.length)return null;
  // prefer big roads a little so traffic concentrates on arterials
  const w=opts.map(o=>o.e.kind==="arterial"||o.e.kind==="flyover"?2:1);
  let r=rnd(seed)*w.reduce((a,b)=>a+b,0);for(let i=0;i<opts.length;i++){r-=w[i]!;if(r<=0)return opts[i]??null;}
  return opts[0]??null;
 };
 for(let i=0;i<n&&starts.length;i++){
  const d=starts[(i*7+3)%starts.length]!,slot=d.cars.length;
  if(d.cars.length>=Math.floor(d.len/12))continue;
  const kind=i%8===0?"danfo":i%11===5?"keke":i%9===4?"okada":i%13===6?"suv":"car";
  const car:Car={id:i,de:d,t:Math.min(d.len-3,3+slot*12+rnd("c"+i)*5),v:0,speed:(kind==="okada"?10:kind==="danfo"?7.5:8.5+rnd("sp"+i)*3)*ACTOR,next:null,kind,color:kind==="danfo"||kind==="keke"?"#f2c431":COLOURS[i%COLOURS.length]!,hold:0};
  car.next=pickNext(d,"n"+i);d.cars.push(car);cars.push(car);
 }
 let seedN=0;
 const lastOn=(d:DE)=>d.cars.reduce<Car|null>((m,c)=>!m||c.t<m.t?c:m,null);
 const entryClear=(d:DE,cur:DE)=>{
  const l=lastOn(d);if(l&&l.t<CAR_LEN+2)return false;
  if(NODES[d.from]!.kind==="ring"){   // a car already circulating (or about to arrive) has priority over one joining
   if(cur.e.kind!=="ring")for(const p of incoming(d.from))if(p.e.kind==="ring"&&p.cars.some(c=>c.t>p.len-9))return false;
  } else {
   // a junction is never entered while another car is still crossing it
   for(const p of incoming(d.from))if(p!==cur&&p.cars.some(c=>c.t>p.len-3.5&&c.v>.3))return false;
  }
  return true;
 };
 function step(dt:number,time:number){
  dt=Math.min(dt,.1);
  for(const c of cars){
   const d=c.de;
   // leader on this edge, or on the one we are about to enter
   let gap=Infinity;
   for(const o of d.cars)if(o!==c&&o.t>c.t)gap=Math.min(gap,o.t-c.t);
   if(!isFinite(gap)&&c.next){const l=lastOn(c.next);if(l)gap=d.len-c.t+l.t;}
   gap-=CAR_LEN;
   let vmax=c.speed*(d.jam?.4:1);
   if(isFinite(gap))vmax=Math.min(vmax,Math.sqrt(2*6*Math.max(gap,0)));
   if(d.stop<d.len&&c.t<d.stop+.5&&!green(d,time)){vmax=Math.min(vmax,Math.sqrt(2*6*Math.max(d.stop-c.t,0)));}
   if(c.t>d.len-1.5&&c.next&&!entryClear(c.next,d))vmax=0;
   c.v+=Math.max(-9*dt,Math.min(3.5*ACTOR*dt,vmax-c.v));if(c.v<0)c.v=0;
   c.t+=c.v*dt;
   if(c.t>=d.len){
    if(!c.next||!entryClear(c.next,d)){c.t=d.len-.01;c.v=0;if(!c.next)c.next=pickNext(d,"r"+c.id+":"+(seedN++));continue;}
    const nd=c.next;d.cars.splice(d.cars.indexOf(c),1);
    c.de=nd;c.t=c.t-d.len;nd.cars.push(c);c.next=pickNext(nd,"r"+c.id+":"+(seedN++));
   }
  }
 }
 function pose(c:Car){
  const d=c.de,a=polyAt(d.lane,c.t),u=c.t/d.len,sE=d.dir>0?u*d.e.poly.len:(1-u)*d.e.poly.len;
  return{x:a.x,z:a.z,y:edgeY(d.e,sE)+.04,yaw:Math.atan2(a.tx,a.tz)};
 }
 return{cars,step,pose};
}
export const jamEdges=()=>EDGES.filter(e=>e.jam);
export const trafficEdges=()=>buildNet().dirs.length;
