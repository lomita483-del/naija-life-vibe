// Static scenery as plain arrays (no three.js): terrain, roads, pavements, markings, buildings, set pieces, trees.
// Everything is split into 64-unit chunks so the renderer can cull and shadow-cull each chunk separately.
import { catmull, clamp, lerp, makePoly, nearestOnPoly, offsetPts, polyAt, rightOf, rnd, type Vec } from "./geom";
import {
 EDGES, FILLERS, LANDMARKS, MONUMENTS, PLOTS, RAIL, ROUNDABOUTS, RUNWAY, SIDEWALK_W, WORLD, NODES,
 clearFromRoads, edgeY, isLevelLand, shoreC, terrainHeight, riverDist, RIVER_W, venueBlocks, blockPose,
 type Edge, type Landmark, type RNode,
} from "./worldData";

import { HIDDEN_EDGES } from "@/components/world/roadHide";
export const PAVE=.14, ROAD_Y=.04, FLOOR_H=2.4, CHUNK=64;
export const hex=(h:string):[number,number,number]=>{const n=parseInt(h.slice(1),16);return[((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255];};
export type RGB=[number,number,number];
export const shade=(c:RGB,k:number):RGB=>[clamp(c[0]*k,0,1),clamp(c[1]*k,0,1),clamp(c[2]*k,0,1)];

/** While a clone is being drawn every vertex (and the chunk it lands in) is moved by this offset: the same builder code draws the original and its copy. */
export const GSHIFT={x:0,y:0,z:0};
export function withShift<T>(x:number,z:number,fn:()=>T,y=0):T{const o={...GSHIFT};GSHIFT.x=x;GSHIFT.y=y;GSHIFT.z=z;try{return fn();}finally{GSHIFT.x=o.x;GSHIFT.y=o.y;GSHIFT.z=o.z;}}
export class Geo{
 pos:number[]=[];nor:number[]=[];col:number[]=[];
 get tris(){return this.pos.length/9;}
 tri(a:number[],b:number[],c:number[],col:RGB){
  const ux=b[0]!-a[0]!,uy=b[1]!-a[1]!,uz=b[2]!-a[2]!,vx=c[0]!-a[0]!,vy=c[1]!-a[1]!,vz=c[2]!-a[2]!;
  let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
  const sx=GSHIFT.x,sy=GSHIFT.y,sz=GSHIFT.z;this.pos.push(a[0]!+sx,a[1]!+sy,a[2]!+sz,b[0]!+sx,b[1]!+sy,b[2]!+sz,c[0]!+sx,c[1]!+sy,c[2]!+sz);this.nor.push(nx,ny,nz,nx,ny,nz,nx,ny,nz);this.col.push(...col,...col,...col);
 }
 /** Quad a,b,c,d in anticlockwise order seen from the side the normal points to. */
 quad(a:number[],b:number[],c:number[],d:number[],col:RGB){this.tri(a,b,c,col);this.tri(a,c,d,col);}
}
const chunks=new Map<string,Geo>();
/** While `on`, geometry goes into coarse 256 m chunks ("R,a,b") so very large areas (the mainland) stay a few hundred meshes. */
export const COARSE={on:false};
export const COARSE_SIZE=256;
export function chunkAt(x:number,z:number){
 x+=GSHIFT.x;z+=GSHIFT.z;
 const k=COARSE.on?"R,"+Math.floor(x/COARSE_SIZE)+","+Math.floor(z/COARSE_SIZE):Math.floor(x/CHUNK)+","+Math.floor(z/CHUNK);let g=chunks.get(k);if(!g){g=new Geo();chunks.set(k,g);}return g;
}
export const rot=(yaw:number)=>{const c=Math.cos(yaw),s=Math.sin(yaw);return(lx:number,lz:number):[number,number]=>[lx*c+lz*s,-lx*s+lz*c];};

/** Axis box rotated about Y. y0 = bottom. Top gets `topCol`. */
export function box(cx:number,y0:number,cz:number,w:number,h:number,d:number,yaw:number,col:RGB,topCol?:RGB,g?:Geo){
 g=g??chunkAt(cx,cz);const R=rot(yaw),hw=w/2,hd=d/2,y1=y0+h;
 const P=(lx:number,y:number,lz:number)=>{const[a,b]=R(lx,lz);return[cx+a,y,cz+b];};
 const v:[number[],number[],number[],number[],number[],number[],number[],number[]]=[P(-hw,y0,-hd),P(hw,y0,-hd),P(hw,y0,hd),P(-hw,y0,hd),P(-hw,y1,-hd),P(hw,y1,-hd),P(hw,y1,hd),P(-hw,y1,hd)];
 g.quad(v[3],v[2],v[6],v[7],shade(col,1));            // +z
 g.quad(v[1],v[0],v[4],v[5],shade(col,.86));          // -z
 g.quad(v[2],v[1],v[5],v[6],shade(col,.93));          // +x
 g.quad(v[0],v[3],v[7],v[4],shade(col,.8));           // -x
 g.quad(v[4],v[7],v[6],v[5],topCol??shade(col,1.08)); // top
}
/** Gabled roof (ridge along local x). */
export function gable(cx:number,y0:number,cz:number,w:number,d:number,rise:number,yaw:number,col:RGB,over=.35){
 const g=chunkAt(cx,cz),R=rot(yaw),hw=w/2+over,hd=d/2+over;
 const P=(lx:number,y:number,lz:number)=>{const[a,b]=R(lx,lz);return[cx+a,y,cz+b];};
 g.quad(P(-hw,y0,hd),P(hw,y0,hd),P(hw,y0+rise,0),P(-hw,y0+rise,0),shade(col,1));
 g.quad(P(hw,y0,-hd),P(-hw,y0,-hd),P(-hw,y0+rise,0),P(hw,y0+rise,0),shade(col,.85));
 g.tri(P(hw,y0,hd),P(hw,y0,-hd),P(hw,y0+rise,0),shade(col,.7));
 g.tri(P(-hw,y0,-hd),P(-hw,y0,hd),P(-hw,y0+rise,0),shade(col,.7));
}
export function cyl(cx:number,y0:number,cz:number,r0:number,r1:number,h:number,seg:number,col:RGB,cap=true,topCol?:RGB){
 const g=chunkAt(cx,cz);
 for(let i=0;i<seg;i++){
  const a0=i/seg*Math.PI*2,a1=(i+1)/seg*Math.PI*2,c0=Math.cos(a0),s0=Math.sin(a0),c1=Math.cos(a1),s1=Math.sin(a1);
  const k=.8+.2*Math.cos((a0+a1)/2-.8);
  g.quad([cx+c0*r0,y0,cz+s0*r0],[cx+c0*r1,y0+h,cz+s0*r1],[cx+c1*r1,y0+h,cz+s1*r1],[cx+c1*r0,y0,cz+s1*r0],shade(col,k));
  if(cap&&r1>0)g.tri([cx,y0+h,cz],[cx+c1*r1,y0+h,cz+s1*r1],[cx+c0*r1,y0+h,cz+s0*r1],topCol??shade(col,1.1));
 }
}
export function disc(cx:number,y:number,cz:number,r:number,seg:number,col:RGB){
 const g=chunkAt(cx,cz);
 for(let i=0;i<seg;i++){const a0=i/seg*Math.PI*2,a1=(i+1)/seg*Math.PI*2;g.tri([cx,y,cz],[cx+Math.cos(a1)*r,y,cz+Math.sin(a1)*r],[cx+Math.cos(a0)*r,y,cz+Math.sin(a0)*r],col);}
}
/** Flat strip between two polylines of equal length at height y(i). */
export function strip(L:Vec[],R:Vec[],yL:number|number[],yR:number|number[],col:RGB){
 for(let i=1;i<L.length;i++){
  const y=(a:number|number[],k:number):number=>typeof a==="number"?a:a[k]!;
  const g=chunkAt((L[i]![0]+R[i]![0])/2,(L[i]![1]+R[i]![1])/2);
  g.quad([L[i-1]![0],y(yL,i-1),L[i-1]![1]],[R[i-1]![0],y(yR,i-1),R[i-1]![1]],[R[i]![0],y(yR,i),R[i]![1]],[L[i]![0],y(yL,i),L[i]![1]],col);
 }
}
/** Vertical wall following a polyline. */
export function wall(P:Vec[],y0:number|number[],y1:number|number[],col:RGB,outward:1|-1){
 for(let i=1;i<P.length;i++){
  const y=(a:number|number[],k:number):number=>typeof a==="number"?a:a[k]!;
  const g=chunkAt(P[i]![0],P[i]![1]);
  const a=[P[i-1]![0],y(y0,i-1),P[i-1]![1]],b=[P[i]![0],y(y0,i),P[i]![1]],c=[P[i]![0],y(y1,i),P[i]![1]],d=[P[i-1]![0],y(y1,i-1),P[i-1]![1]];
  if(outward>0)g.quad(a,b,c,d,col);else g.quad(b,a,d,c,col);
 }
}
/** Piece of a polyline between distances s0..s1, resampled. */
function slicePoly(pts:Vec[],cum:number[],s0:number,s1:number):{p:Vec[];s:number[]}{
 const p:Vec[]=[],ss:number[]=[];
 const at=(s:number)=>{let k=1;while(k<cum.length-1&&cum[k]!<s)k++;const u=(s-cum[k-1]!)/((cum[k]!-cum[k-1]!)||1);return[lerp(pts[k-1]![0],pts[k]![0],u),lerp(pts[k-1]![1],pts[k]![1],u)] as Vec;};
 p.push(at(s0));ss.push(s0);
 for(let i=0;i<pts.length;i++)if(cum[i]!>s0+.01&&cum[i]!<s1-.01){p.push(pts[i]!);ss.push(cum[i]!);}
 p.push(at(s1));ss.push(s1);return{p,s:ss};
}

// ---------------------------------------------------------------------------------------------
export const C={
 grass:hex("#6fa04a"),grass2:hex("#639443"),dry:hex("#a9a35e"),sand:hex("#e1cfa0"),rock:hex("#8d8a7d"),sea:hex("#2d7f9c"),bed:hex("#c9b98c"),
 road:hex("#33383c"),dirt:hex("#a98458"),kerb:hex("#c9c4b6"),pave:hex("#aaa597"),yellow:hex("#e6b422"),white:hex("#ecebe2"),
 concrete:hex("#a9a89f"),dark:hex("#43474a"),rail:hex("#76706a"),
};
const PALETTE=["#e3d5b5","#d9b99d","#cfd8c6","#bfced6","#e8dcc0","#cdbfae","#e7c9bc","#d6d3c8","#f0e6cc","#b9d0b0"].map(hex);
const ROOFS=["#9b4a35","#8a5a3a","#6e7478","#a7552f","#7c6a58"].map(hex);
const pick=<T,>(a:T[],n:number)=>a[Math.abs(n)%a.length]!;

/** Unity Roundabout tower: a masonry landmark shaft with a clock band, a public deck and a gold crown. */
function tower(x:number,z:number){
 cyl(x,PAVE,z,4.6,4.0,1.0,16,C.concrete);
 cyl(x,PAVE+1,z,3.4,2.7,1.6,16,hex("#b3a98f"));
 cyl(x,PAVE+2.6,z,2.4,1.9,20,12,hex("#cfc7b2"));
 for(let i=0;i<6;i++){const a=i/6*Math.PI*2;box(x+Math.cos(a)*2.05,PAVE+2.6,z+Math.sin(a)*2.05,.5,20,.55,a,hex("#bdb49c"));}
 cyl(x,PAVE+22.6,z,2.35,2.35,1.5,12,hex("#f0ead8"));              // clock band
 for(let i=0;i<4;i++){const a=i*Math.PI/2;box(x+Math.cos(a)*2.36,PAVE+23.05,z+Math.sin(a)*2.36,.1,1,1,a,hex("#2b2f33"));}
 cyl(x,PAVE+24.1,z,3.1,2.6,.7,12,hex("#8f959a"));                 // balcony
 cyl(x,PAVE+24.8,z,1.9,1.5,5,12,hex("#cfc7b2"));
 cyl(x,PAVE+29.8,z,3.6,2.7,1.8,14,hex("#d9d4c7"));                // observation deck
 cyl(x,PAVE+30.4,z,3.62,3.62,.9,14,hex("#4d7a93"),false);         // glass band
 cyl(x,PAVE+31.6,z,3.0,0,3.6,10,hex("#8a5a3a"),false);            // crown roof
 cyl(x,PAVE+35.2,z,.14,.14,2.4,6,hex("#c9a23a"),false);           // gold spire
}
// ---- terrain --------------------------------------------------------------------------------
function terrain(){
 const step=4,N=Math.round(WORLD.half*2/step),H:number[][]=[];
 for(let i=0;i<=N;i++){H.push([]);for(let j=0;j<=N;j++)H[i]!.push(terrainHeight(-WORLD.half+i*step,-WORLD.half+j*step));}
 const colAt=(x:number,z:number,h:number):RGB=>{
  if(h<-.5)return C.bed;
  const sc=shoreC(x,z);
  if(h<.05&&sc>-.2&&sc<.05)return C.sand;
  if(riverDist(x,z)<RIVER_W/2+3&&h<.05)return C.sand;
  if(h>9)return C.rock;if(h>5)return shade(C.dry,.9);
  const n=rnd(`g${Math.floor(x/10)}${Math.floor(z/10)}`),m=rnd(`m${Math.floor(x/46)}${Math.floor(z/46)}`);
  const base=n<.5?C.grass:C.grass2;
  return m<.2?shade(base,1.12):m>.8?shade(base,.88):base;
 };
 for(let i=0;i<N;i++)for(let j=0;j<N;j++){
  const x0=-WORLD.half+i*step,z0=-WORLD.half+j*step;
  const hs:[number,number,number,number]=[H[i]![j]!,H[i+1]![j]!,H[i+1]![j+1]!,H[i]![j+1]!];
  if(hs.every(h=>h<-3.2))continue;                           // deep sea: the water plane is enough
  const col=colAt(x0+step/2,z0+step/2,(hs[0]+hs[1]+hs[2]+hs[3])/4);
  const g=chunkAt(x0+step/2,z0+step/2);
  const a=[x0,hs[0],z0],b=[x0+step,hs[1],z0],c=[x0+step,hs[2],z0+step],d=[x0,hs[3],z0+step];
  g.quad(d,c,b,a,col);
 }
}

// ---- roads ----------------------------------------------------------------------------------
function roads(){
 for(const e of EDGES){
  if(HIDDEN_EDGES.has(e.id))continue;
  const half=e.width/2,top=e.kind==="flyover"||e.kind==="bridge";
  const y=e.pts.map((_,i)=>edgeY(e,e.poly.cum[i]!)+ROAD_Y);
  const L=offsetPts(e.pts,-half),R=offsetPts(e.pts,half);
  const col=e.kind==="dirt"?C.dirt:C.road;
  strip(L,R,y,y,col);
  if(top){
   const lo=y.map(v=>v-(e.kind==="flyover"?1.1:.35));
   wall(L,lo,y,C.concrete,-1);wall(R,lo,y,C.concrete,1);
   strip(L,R,lo,lo,C.dark);
   // parapets
   for(const [P,sgn] of [[L,-1],[R,1]] as const){
    const hi=y.map(v=>v+.75),P2=offsetPts(e.pts,sgn*(half-.35));
    wall(P,y,hi,shade(C.concrete,1.05),sgn as 1|-1);wall(P2,y,hi,shade(C.concrete,.9),-sgn as 1|-1);
    strip(P,P2,hi,hi,shade(C.concrete,1.12));
   }
   // pillars
   if(e.kind==="flyover")for(let s=10;s<e.poly.len-8;s+=15){
    const a=polyAt(e.poly,s),yy=edgeY(e,s);if(yy<1.2)continue;
    cyl(a.x,0,a.z,.7,.7,yy-.6,8,C.concrete,false);
    box(a.x,yy-1.5,a.z,e.width*.8,.5,1.4,Math.atan2(a.tz,-a.tx)+Math.PI/2*0,shade(C.concrete,.95));
   }
  } else if(e.sidewalk){
   // pavements start after the junction trim
   const s0=Math.max(0,e.trimA-1),s1=Math.min(e.poly.len,e.poly.len-e.trimB+1);
   if(s1-s0>3){
    const sl=slicePoly(e.pts,e.poly.cum,s0,s1);
    const yy=PAVE;
    for(const sgn of [-1,1]){
     const inner=offsetPts(sl.p,sgn*half),outer=offsetPts(sl.p,sgn*(half+SIDEWALK_W));
     strip(sgn<0?outer:inner,sgn<0?inner:outer,yy,yy,C.pave);
     const lo=ROAD_Y;wall(inner,lo,yy,C.kerb,-sgn as 1|-1);
    }
   }
  }
  // markings
  if(e.kind!=="dirt"&&e.kind!=="ring"){
   const s0=Math.max(0,e.trimA),s1=Math.min(e.poly.len,e.poly.len-e.trimB);
   if(s1-s0>2){
    const sl=slicePoly(e.pts,e.poly.cum,s0,s1),yy=y.reduce((a,b)=>Math.max(a,b),0)*0+ROAD_Y+.012;
    const ya=sl.s.map(s=>edgeY(e,s)+ROAD_Y+.012);void yy;
    if(e.marks==="double")for(const o of [-.14,.14]){const A=offsetPts(sl.p,o-.05),B=offsetPts(sl.p,o+.05);strip(A,B,ya,ya,C.yellow);}
    else if(e.marks==="dash"){
     for(let s=s0+1;s<s1-2;s+=4.5){const d=slicePoly(e.pts,e.poly.cum,s,Math.min(s+2.2,s1));if(d.p.length<2)continue;const A=offsetPts(d.p,-.07),B=offsetPts(d.p,.07),yv=d.s.map(v=>edgeY(e,v)+ROAD_Y+.012);strip(A,B,yv,yv,C.white);}
    }
    for(const o of [-(half-.45),half-.45]){const A=offsetPts(sl.p,o-.06),B=offsetPts(sl.p,o+.06);strip(A,B,ya,ya,C.white);}
   }
  }
 }
 // junction pads fill the wedges between roads that meet at an angle
 for(const n of Object.values(NODES) as RNode[]){
  if(n.edges.length<2||n.kind==="ring")continue;
  let r=0,hy=0;for(const id of n.edges){const e=EDGES.find(q=>q.id===id)!;r=Math.max(r,e.width/2);if(e.kind==="flyover"||e.kind==="bridge")hy=1;}
  if(hy)continue;
  disc(n.x,ROAD_Y+.004,n.z,n.edges.length>=3?r+1.2:r,14,C.road);
 }
 // roundabout islands
 for(const r of ROUNDABOUTS){
  const inner=r.R-3.9;
  disc(r.x,ROAD_Y+.003,r.z,r.R+3.7,36,C.road);
  disc(r.x,PAVE+.02,r.z,inner+.8,28,C.kerb);disc(r.x,PAVE+.05,r.z,inner,28,hex("#6f9a52"));
 }
 for(const m of MONUMENTS){
  const big=m.r>10;
  cyl(m.x,PAVE,m.z,3.2,2.8,.8,12,C.concrete);
  if(big){tower(m.x,m.z);
   for(let i=0;i<6;i++){const a=i/6*Math.PI*2;cyl(m.x+Math.cos(a)*5.5,PAVE,m.z+Math.sin(a)*5.5,.9,.9,1.6,6,hex("#c7664a"));}}
  else{cyl(m.x,PAVE+.8,m.z,1.3,1.1,.5,12,hex("#5aa0b8"));cyl(m.x,PAVE+1.2,m.z,.2,.2,1.6,6,hex("#e5e2d8"));}
 }
}

// ---- buildings ------------------------------------------------------------------------------
const WINDOW=hex("#5f879b"),WINDOW_LIT=hex("#e7cf88"),DOORC=hex("#5a4331");
export function windows(cx:number,cz:number,y0:number,w:number,d:number,floors:number,yaw:number,seed:string,doorSide:boolean,shop:boolean){
 const R=rot(yaw),g=chunkAt(cx,cz);
 const face=(len:number,fwd:number,sideAx:"x"|"z",nx:number,nz:number,door:boolean)=>{
  const cols=Math.max(2,Math.round(len/1.9)),cw=len/cols;
  for(let f=0;f<floors;f++)for(let i=0;i<cols;i++){
   const isDoor=door&&f===0&&i===Math.floor(cols/2);
   const u=-len/2+(i+.5)*cw,ww=isDoor?cw*.5:cw*.5,hh=isDoor?1.75:(f===0&&shop?1.35:1.05);
   const yb=y0+f*FLOOR_H+(isDoor?.02:f===0&&shop?.5:.95);
   const lit=rnd(seed+f+i+sideAx+fwd)<.12;
   const col=isDoor?DOORC:lit?WINDOW_LIT:WINDOW;
   const off=.03;
    const p=(uu:number,y:number):[number,number,number]=>{
    const lx=sideAx==="x"?uu:fwd*(w/2+off),lz=sideAx==="x"?fwd*(d/2+off):uu;
    const[a,b]=R(lx,lz);return[cx+a,y,cz+b];
   };
   const q0=p(u-ww/2,yb),q1=p(u+ww/2,yb),q2=p(u+ww/2,yb+hh),q3=p(u-ww/2,yb+hh);
   // outward normal of this face as seen from outside: pick winding so the normal points away from the box
   const mx=(q0[0]+q2[0])/2-cx,mz=(q0[2]+q2[2])/2-cz;
   void nx;void nz;
   const ex=q1[0]-q0[0],ez=q1[2]-q0[2];
   // normal = (q1-q0) x (q3-q0) = (ex,0,ez) x (0,hh,0) = (-ez*hh, 0, ex*hh)
   const nxx=-ez,nzz=ex,dir=nxx*mx+nzz*mz;
   if(dir>0)g.quad(q0,q1,q2,q3,col);else g.quad(q1,q0,q3,q2,col);
  }
 };
 face(w,1,"x",0,1,doorSide);face(w,-1,"x",0,-1,false);face(d,1,"z",1,0,false);face(d,-1,"z",-1,0,false);
}
type B={x:number;z:number;w:number;d:number;yaw:number;type:string;floors:number;tint:number};
function building(b:B,doors:boolean){
 const base=pick(PALETTE,b.tint);
 if(b.type==="hut"){
  const r=b.w/2,wall=pick([hex("#c9a77e"),hex("#b98d63"),hex("#d3b088"),hex("#bfa06f")],b.tint);
  cyl(b.x,0,b.z,r,r,1.7,10,wall,false);
  const g=chunkAt(b.x,b.z);
  for(let i=0;i<10;i++){const a0=i/10*Math.PI*2,a1=(i+1)/10*Math.PI*2;g.tri([b.x+Math.cos(a0)*(r+.4),1.7,b.z+Math.sin(a0)*(r+.4)],[b.x+Math.cos(a1)*(r+.4),1.7,b.z+Math.sin(a1)*(r+.4)],[b.x,3.3,b.z],hex(i%2?"#a68a4f":"#b79b5c"));}
  // doorway, a threshold and the everyday clutter of a lived-in homestead
  const P=(lx:number,lz:number):[number,number]=>{const[a2,b2]=[Math.cos(b.yaw),Math.sin(b.yaw)],c2=-Math.sin(b.yaw),d2=Math.cos(b.yaw);return[b.x+lx*a2+lz*c2,b.z+lx*b2+lz*d2];};
  const[dx,dz]=P(0,r+.05);box(dx,.02,dz,.7,1.45,.09,b.yaw,DOORC);
  if(b.tint%3===0){const[px,pz]=P(r+.5,0);cyl(px,0,pz,.22,.18,.42,7,hex("#8a4a35"));}
  if(b.tint%4===1){const[wx,wz]=P(-r-.5,.3);box(wx,0,wz,.7,.4,1,b.yaw,hex("#6a5438"));}
  return;
 }
 if(b.type==="market"){
  const col=pick([hex("#c0472f"),hex("#e0b13d"),hex("#3f7fa6"),hex("#4a9a5a")],b.tint);
  box(b.x,0,b.z,b.w*.9,1.1,b.d*.6,b.yaw,hex("#8b6040"));
  const R=rot(b.yaw);
  for(const[sx,sz]of ([[-1,-1],[1,-1],[-1,1],[1,1]] as const)){const[a,c]=R(sx*b.w*.42,sz*b.d*.42);box(b.x+a,0,b.z+c,.12,2.2,.12,0,hex("#554632"));}
  box(b.x,2.2,b.z,b.w,.12,b.d,b.yaw,col);
  return;
 }
 const h=b.floors*FLOOR_H;
 if(b.type==="house"){
  box(b.x,0,b.z,b.w,h,b.d,b.yaw,base);
  gable(b.x,h,b.z,b.w,b.d,1.5+b.tint%3*.2,b.yaw,pick(ROOFS,b.tint>>3));
  if(doors)windows(b.x,b.z,0,b.w,b.d,b.floors,b.yaw,"w"+b.tint,true,false);
  return;
 }
 box(b.x,0,b.z,b.w,h,b.d,b.yaw,base,hex("#8f8b80"));
 box(b.x,h,b.z,b.w+.3,.35,b.d+.3,b.yaw,hex("#a9a396"));
 if(b.type==="high"||b.floors>=4){const R=rot(b.yaw),[a,c]=R(b.w*.2,-b.d*.15);cyl(b.x+a,h+.35,b.z+c,.7,.7,1.3,8,hex("#7a8a92"));}
 windows(b.x,b.z,0,b.w,b.d,b.floors,b.yaw,"w"+b.tint,true,b.type==="shop"||b.type==="mid");
 if(b.type==="shop"){const R=rot(b.yaw),[a,c]=R(0,b.d/2+.7);box(b.x+a,2.15,b.z+c,b.w*.8,.12,1.4,b.yaw,pick([hex("#c0472f"),hex("#e0b13d"),hex("#3f7fa6")],b.tint));}
}
function buildings(){
 for(const p of PLOTS)building({x:p.x,z:p.z,w:p.w,d:p.d,yaw:p.yaw,type:p.type,floors:p.floors,tint:p.tint},true);
 for(const f of FILLERS)building({x:f.x,z:f.z,w:f.w,d:f.d,yaw:f.yaw,type:f.type,floors:f.floors,tint:f.tint},true);
 // compound walls round villages' houses are skipped; ground patches under villages and the market
 for(const l of LANDMARKS){
  if(l.kind==="village")disc(l.x,.03,l.z,l.r*.85,24,hex("#b99d6c"));
  if(l.kind==="market")disc(l.x,.03,l.z,l.r*.9,24,hex("#a9a08e"));
 }
}

// ---- set pieces -----------------------------------------------------------------------------
function stadium(l:Landmark){
 const{x,z}=l,yaw=l.yaw;
 disc(x,.05,z,l.r,40,hex("#b8b3a5"));
 const rx=27,rz=19,ring=(k:number,a:number):[number,number]=>[x+Math.cos(a)*rx*k,z+Math.sin(a)*rz*k];
 const N=40,g=chunkAt(x,z);
 // running track, pitch
 for(let i=0;i<N;i++){const a0=i/N*Math.PI*2,a1=(i+1)/N*Math.PI*2;
  const P=(k:number,a:number,y:number)=>{const q=ring(k,a);return[q[0],y,q[1]];};
  g.quad(P(.74,a1,.18),P(.74,a0,.18),P(.96,a0,.18),P(.96,a1,.18),hex("#b4553a"));
  g.quad(P(.74,a1,.1),P(.74,a0,.1),P(0,a0,.1),P(0,a1,.1),hex("#5c9a45"));
  // seating bowl: three stepped tiers rising outward, then the rim wall
  const tiers:[number,number,number][]=[[1.0,1.22,2.4],[1.22,1.45,5.2],[1.45,1.68,8.0]];
  let prev=1.0,py=.2;
  tiers.forEach(([k0,k1,yy],t)=>{
   const col=hex((i+t)%6<3?"#c43b34":"#2c5ea8");
   g.quad(P(prev,a1,py),P(prev,a0,py),P(k0,a0,yy-1.4),P(k0,a1,yy-1.4),shade(col,.8));
   g.quad(P(k0,a1,yy-1.4),P(k0,a0,yy-1.4),P(k1,a0,yy),P(k1,a1,yy),col);
   prev=k1;py=yy;
  });
  // outer wall + roof rim
  g.quad(P(1.7,a0,0),P(1.7,a1,0),P(1.7,a1,9.4),P(1.7,a0,9.4),hex(i%2?"#e8e4da":"#d6d1c4"));
  g.quad(P(1.68,a1,8.0),P(1.68,a0,8.0),P(1.7,a0,9.4),P(1.7,a1,9.4),hex("#efece4"));
  g.quad(P(1.7,a1,9.4),P(1.7,a0,9.4),P(1.56,a0,10.2),P(1.56,a1,10.2),hex("#4a5a66"));
 }
 // canopy roof hanging off the rim so the stands sit in shade
 for(let i=0;i<N;i++){const a0=i/N*Math.PI*2,a1=(i+1)/N*Math.PI*2;
  const P=(k:number,a:number,y:number)=>{const q=ring(k,a);return[q[0],y,q[1]];};
  g.quad(P(1.7,a1,9.6),P(1.7,a0,9.6),P(1.34,a0,7.3),P(1.34,a1,7.3),hex(i%2?"#cdd4d8":"#c2cace"));
  g.quad(P(1.34,a1,7.3),P(1.34,a0,7.3),P(1.3,a0,7.12),P(1.3,a1,7.12),hex("#eef2f4"));
 }
 // support masts outside the facade
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2+.18,q=ring(1.78,a);cyl(q[0],0,q[1],.4,.3,14,8,hex("#8f959a"),false);cyl(q[0],14,q[1],.5,0,.7,8,hex("#8f959a"),false);}
 // pitch markings
 const R=rot(yaw);void R;
 const line=(x0:number,z0:number,x1:number,z1:number)=>{const dx=x1-x0,dz=z1-z0,L=Math.hypot(dx,dz),nx=-dz/L*.1,nz=dx/L*.1;g.quad([x0-nx,.12,z0-nz],[x1-nx,.12,z1-nz],[x1+nx,.12,z1+nz],[x0+nx,.12,z0+nz],C.white);};
 const px=rx*.7,pz=rz*.7;
 line(x-px,z-pz*.75,x+px,z-pz*.75);line(x+px,z-pz*.75,x+px,z+pz*.75);line(x+px,z+pz*.75,x-px,z+pz*.75);line(x-px,z+pz*.75,x-px,z-pz*.75);line(x,z-pz*.75,x,z+pz*.75);
 for(let i=0;i<16;i++){const a0=i/16*Math.PI*2,a1=(i+1)/16*Math.PI*2;line(x+Math.cos(a0)*4,z+Math.sin(a0)*4,x+Math.cos(a1)*4,z+Math.sin(a1)*4);}
 // floodlights
 for(const a of [.6,Math.PI-.6,Math.PI+.6,-.6]){const q=ring(1.82,a);cyl(q[0],0,q[1],.5,.35,26,8,hex("#8f959a"),false);box(q[0],26,q[1],5,2.4,1,a,hex("#f3f1e4"),hex("#fff6c9"));}
 // goals with crossbars, nets and dugouts on the halfway line
 for(const sx of [-1,1]){
  const gx=x+sx*px,hy=pz*.62;
  for(const sz of [-1,1])cyl(gx,0,z+sz*hy,.08,.08,2.5,6,C.white,false);
  box(gx,2.42,z,.16,.16,hy*2,0,C.white);
  box(gx+sx*1.1,1.05,z,1.1,1.8,hy*2,0,hex("#e8e4da"));
  const sb=x+sx*rx*1.52;
  for(const so of [-1,1])cyl(sb+so*2.6,0,z,.25,.25,10.5,6,hex("#8f959a"),false);
  box(sb,10.5,z,6,3.4,.5,Math.PI/2,hex("#1d2124"),hex("#39d29a"));
 }
 for(const sz of [-1,1]){const dz=z+sz*(pz*.75+2.4);
  for(const dx of [-7,7]){box(x+dx,0,dz,3,1.9,2.6,0,hex("#2b2f33"));box(x+dx,1.9,dz,3.4,.22,3,0,hex("#d6d1c4"));}}
 const vip=ring(1.55,Math.PI/2);box(vip[0],7.6,vip[1],16,2.6,.6,0,hex("#4d7a93"));box(vip[0],7.2,vip[1]+.5,16.4,.5,1.4,0,hex("#2b2f33"));
 // grand entrance: gate towers, an arch, turnstiles and ticket booths
 const gx=l.gate[0]!,gz=l.gate[1]!,gyaw=Math.atan2(x-gx,z-gz),perp=gyaw+Math.PI/2;
 for(const s of [-1,1]){const q:[number,number]=[gx+Math.cos(perp)*s*4.6,gz+Math.sin(perp)*s*4.6];cyl(q[0],0,q[1],1.3,1.2,8.5,8,hex("#d6d1c4"));cyl(q[0],8.5,q[1],1.5,1.1,1,8,hex("#c9a23a"));}
 box(gx,5.4,gz,9.2,1.5,1.7,gyaw,hex("#c9a23a"));
 box(gx,4.1,gz,7.6,.6,1.3,gyaw,hex("#2b2f33"));
 for(let i=0;i<3;i++){const q:[number,number]=[gx+Math.cos(perp)*(i-1)*1.9,gz+Math.sin(perp)*(i-1)*1.9];cyl(q[0],0,q[1],.34,.34,1.5,8,hex("#9aa2a6"));}
 for(const s of [-1,1]){const q:[number,number]=[gx+Math.cos(perp)*s*7.8,gz+Math.sin(perp)*s*7.8];
  box(q[0],0,q[1],3.2,2.7,3.2,gyaw,hex("#e8e4da"));box(q[0],2.7,q[1],3.6,.35,3.6,gyaw,hex("#c0472f"));
  box(q[0]-Math.cos(gyaw)*1.7,1.2,q[1]-Math.sin(gyaw)*1.7,1.4,1,.2,gyaw,hex("#2b2f33"));}
 // flag poles
 // car park lines
 for(let i=0;i<10;i++){const a=-.9+i*.15,q:[number,number]=[x+Math.cos(a)*(l.r-7),z+Math.sin(a)*(l.r-7)];box(q[0],.06,q[1],.1,.02,3,a,C.white);}
}
function airport(l:Landmark){
 const rw=RUNWAY,len=rw.x1-rw.x0,cx=(rw.x0+rw.x1)/2;
 box(cx,.02,rw.z0,len,.06,rw.w,0,hex("#3a3d40"),hex("#3a3d40"));
 for(let s=rw.x0+6;s<rw.x1-6;s+=10)box(s,.09,rw.z0,5,.02,.5,0,C.white);
 for(const e of [rw.x0+3,rw.x1-3])for(let k=-3;k<=3;k++)box(e,.09,rw.z0+k*1.9,2.5,.02,.8,0,C.white);
 // apron + taxiway to the terminal
 box(l.x,.02,l.z+8,60,.06,26,0,hex("#4a4e52"));box(l.x,.02,rw.z0+16,10,.06,34,0,hex("#3f4346"));
 // terminal, tower, hangar
 box(l.x,0,l.z+22,46,9,13,0,hex("#d9d9d4"));box(l.x,9,l.z+22,48,.8,15,0,hex("#4a5a66"));
 box(l.x,2.2,l.z+15.4,44,4.5,.3,0,hex("#4d7a93"));
 cyl(l.x+30,0,l.z+24,2.2,1.8,17,10,hex("#c7c3b8"));box(l.x+30,17,l.z+24,6,3.2,6,0,hex("#4d7a93"),hex("#999"));
 box(l.x-36,0,l.z+14,20,8,16,0,hex("#9aa2a6"));
 // aircraft
 const plane=(px:number,pz:number,ang:number,col:RGB)=>{
  const R=rot(ang),at=(lx:number,lz:number):[number,number]=>{const[a,b]=R(lx,lz);return[px+a,pz+b];};
  const f=at(0,0);box(f[0],1.6,f[1],2.6,2.6,22,ang,col);
  const w=at(0,1);box(w[0],1.6,w[1],24,.35,4.2,ang,shade(col,.92));
  const t=at(0,-10);box(t[0],1.8,t[1],8,.3,2.4,ang,shade(col,.92));box(t[0],2,t[1],.4,4.2,3,ang,hex("#2c5ea8"));
 };
 plane(l.x-8,l.z+6,0,hex("#f1f1ee"));plane(l.x+14,l.z+4,.15,hex("#ece9de"));plane(rw.x0+30,rw.z0+3,Math.PI/2,hex("#f1f1ee"));
}
function refinery(l:Landmark){
 const{x,z}=l;
 disc(x,.04,z,l.r-4,30,hex("#a9a89f"));
 for(let i=0;i<9;i++){const a=i/9*Math.PI*2+.2,rr=i<5?24:10,q:[number,number]=[x+Math.cos(a)*rr*.9-6,z+Math.sin(a)*rr*.75];
  const h=7+(i%3)*2,r=5+(i%2)*1.2;cyl(q[0],0,q[1],r,r,h,14,hex(i%2?"#d9dcdb":"#c7ccd0"),true,hex("#8f969a"));
  cyl(q[0],0,q[1],r+.3,r+.3,.5,14,hex("#b3452f"),false);}
 for(let i=0;i<4;i++){const q:[number,number]=[x+10+i*5.5,z-14+(i%2)*3];cyl(q[0],0,q[1],1.6,1.4,22+i*3,10,hex("#b8bcc0"));for(let k=1;k<5;k++)cyl(q[0],k*4.5,q[1],1.85,1.85,.45,10,hex("#6c7378"),false);}
 // flare stack, chimneys, pipe racks
 cyl(x-20,0,z-22,.7,.45,40,8,hex("#a8a8a2"),false);
 cyl(x+22,0,z+20,1.4,1,30,10,hex("#9a5a45"));cyl(x+26,0,z+17,1.1,.8,26,10,hex("#9a5a45"));
 for(let i=0;i<5;i++)box(x-18+i*9,3.4,z+2,.5,.5,30,0,hex("#c9852a"));
 box(x-8,0,z+22,16,5,9,0,hex("#d6d1c4"));
 for(const s of [-1,1])box(x,1.2,z+s*(l.r-5),l.r*1.8,2.4,.3,0,hex("#7a8085"));
}
function railway(){
 const p=RAIL,pts=p.pts,L=offsetPts(pts,-.75),R=offsetPts(pts,.75);
 strip(offsetPts(pts,-2.4),offsetPts(pts,2.4),.05,.05,hex("#7d746a"));      // ballast
 for(const o of [-.72,.72]){strip(offsetPts(pts,o-.07),offsetPts(pts,o+.07),.2,.2,hex("#b9b7b0"));}
 void L;void R;
 for(let s=3;s<p.len-3;s+=2.2){const a=polyAt(p,s);box(a.x,.06,a.z,3.6,.1,.5,Math.atan2(a.tx,a.tz),hex("#5d4630"));}
}
function station(l:Landmark){
 const{x,z}=l;
 const a=polyAt(RAIL,nearestOnPoly(RAIL,x,z).s),yaw=Math.atan2(a.tx,a.tz);
 const nx=-a.tz,nz=a.tx;
 // platform on the north side of the line
 box(a.x+nx*-6.5,0,a.z+nz*-6.5,46,.9,4.6,yaw,hex("#bfbab0"));
 const sx=a.x-nx*14,sz=a.z-nz*14;
 box(sx,0,sz,22,7,9,yaw,hex("#d9c9a8"));box(sx,7,sz,24,.7,11,yaw,hex("#8a4a35"));
 box(a.x-nx*6.5,3.8,a.z-nz*6.5,40,.25,5,yaw,hex("#4a5a66"));
 for(let k=-2;k<=2;k++){box(a.x-nx*6.5+a.tx*k*8,.9,a.z-nz*6.5+a.tz*k*8,.3,2.9,.3,yaw,hex("#58606a"));}
 disc(x,.04,z+0,l.r*.5,20,hex("#b3aea1"));
}
function bus(l:Landmark){
 const{x,z}=l;box(x,.03,z,40,.05,34,0,hex("#4c5155"));
 for(let i=-4;i<=4;i++)box(x+i*4,.09,z-6,.12,.02,8,0,C.white);
 box(x,2.7,z+12,26,.3,6,0,hex("#c9a23a"));for(const s of[-1,1]){box(x+s*12,0,z+12,.3,2.7,.3,0,hex("#555"));}
 box(x-10,0,z-14,9,3.4,5,0,hex("#d6d1c4"));
 for(let i=0;i<8;i++){const px=x-14+i*4;const col=hex("#f0c320");box(px,.5,z-6,1.9,1.5,4.6,0,col);box(px,1.3,z-6,1.95,.5,2.8,0,hex("#2b3438"));box(px,1.1,z-6,1.96,.14,4.5,0,hex("#111"));}
}
function gas(l:Landmark){
 const{x,z}=l;box(x,.03,z,22,.05,20,0,hex("#59595b"));
 box(x,4.6,z-1,14,.5,9,0,hex("#e03b2f"));box(x,4.2,z-1,14.2,.2,9.2,0,C.white);
 for(const sx of[-1,1])for(const sz of[-1,1])box(x+sx*5.5,0,z-1+sz*3,.4,4.6,.4,0,hex("#d0d0d0"));
 for(const s of[-1,1])for(const k of[-1,1])box(x+s*3.5,.03,z-1+k*1.8,.7,1.4,.5,0,hex("#e7e2d4"));
 box(x,0,z+8,10,3.6,5,0,hex("#e7e2d4"));box(x,3.6,z+8,10.4,.3,5.4,0,hex("#e03b2f"));
 cyl(x+9,0,z-8,.18,.18,7,6,hex("#555"),false);box(x+9,5.4,z-8,2.4,2,.3,0,hex("#e03b2f"));
}
function beach(l:Landmark){
 const{x,z}=l;
 box(x,-.05,z+16,4,.35,26,0,hex("#8d6e4a"));       // jetty out to sea
 for(let i=0;i<5;i++){box(x-10+i*5,0,z-4,1.2,.12,1.2,0,C.white);cyl(x-10+i*5,0,z-4,.05,.05,2.2,5,hex("#7a5c3a"),false);cyl(x-10+i*5,2.1,z-4,1.6,0,.6,8,hex(i%2?"#e03b2f":"#2c5ea8"),false);}
 for(let i=0;i<3;i++)box(x+10+i*4,0,z-2,3,2.2,2.6,.3,hex("#d9b36a"));
}
function fishing(l:Landmark){
 const{x,z}=l;
 for(let i=0;i<4;i++){const bx=x+12+i*6,bz=z+26+(i%2)*4;if(terrainHeight(bx,bz)<-.6){box(bx,-.2,bz,2.2,.8,7,.2*i,hex(i%2?"#3a79a8":"#c46a2c"));box(bx,.6,bz,.2,3.4,.2,.2*i,hex("#6a5438"));}}
}
/** Village set pieces: a well, farms, granaries, a cooking fire, washing line, livestock and gate stalls. */
function village(l:Landmark){
 const{x,z}=l,gx=l.gate[0],gz=l.gate[1],gyaw=Math.atan2(x-gx,z-gz),perp=gyaw+Math.PI/2,pl=Math.hypot(x-gx,z-gz)||1,nx=-(z-gz)/pl,nz=(x-gx)/pl;
 // a trodden path from the gate to the heart of the village
 for(let i=1;i<=12;i++){const u=i/12;disc(gx+(x-gx)*u,.045,gz+(z-gz)*u,2.4,9,hex("#a98d63"));}
 const well:Record<string,[number,number]>={v_west:[x+l.r*.32,z-l.r*.2],v_north:[x-l.r*.3,z+l.r*.22],v_fish:[x,z]};
 const[wx,wz]=well[l.id]??[x,z];
 cyl(wx,.02,wz,1.35,1.35,.8,10,hex("#8d8779"),false);disc(wx,.8,wz,1.05,10,hex("#39434a"));
 for(const s of [-1,1])cyl(wx+s*.95,.8,wz,.08,.08,2.2,5,hex("#6a5438"),false);
 cyl(wx,1.7,wz,.12,.12,1.2,5,hex("#6a5438"),false);cyl(wx,2.9,wz,1.8,0,.9,8,hex("#a68a4f"),false);
 // farm plots of tilled soil with young crops on the outskirts
 for(let i=0;i<Math.round(l.r/11);i++){
  const a=rnd(l.id+"fa"+i)*Math.PI*2,rr=l.r*(.6+rnd(l.id+"fr"+i)*.3);
  const fx=x+Math.cos(a)*rr,fz=z+Math.sin(a)*rr;
  if(!isLevelLand(fx,fz,0)||FILLERS.some(f=>Math.hypot(f.x-fx,f.z-fz)<6))continue;
  const w=7+rnd(l.id+"fw"+i)*5,d=5+rnd(l.id+"fd"+i)*4,yaw=rnd(l.id+"fy"+i)*Math.PI,fh=chunkAt(fx,fz);
  const P=(lx:number,lz:number):[number,number]=>{const c=Math.cos(yaw),s=Math.sin(yaw);return[fx+lx*c+lz*s,fz-lx*s+lz*c];};
  const c1=P(-w/2,-d/2),c2=P(w/2,-d/2),c3=P(w/2,d/2),c4=P(-w/2,d/2);
  fh.quad([c1[0],.05,c1[1]],[c2[0],.05,c2[1]],[c3[0],.05,c3[1]],[c4[0],.05,c4[1]],hex("#6b4f33"));
  for(let row=-d/2+1;row<d/2-.6;row+=1.1)for(let k=0;k<Math.round(w/1.3);k++){
   const p=P(-w/2+.9+k*1.3,row),sway=rnd(l.id+"sw"+row.toFixed(0)+k)*.15-.07;
   fh.quad([p[0]-.22,.05,p[1]],[p[0]+.22,.05,p[1]],[p[0]+.22+sway,.42,p[1]+.3],[p[0]-.22+sway,.42,p[1]+.3],hex(k%2?"#5f9a45":"#4f8a3f"));
  }
 }
 // granaries on stilts
 for(let i=0;i<3;i++){
  const a=rnd(l.id+"ga"+i)*Math.PI*2,rr=l.r*(.45+rnd(l.id+"gr"+i)*.2);
  const ax=x+Math.cos(a)*rr,az=z+Math.sin(a)*rr;
  if(!isLevelLand(ax,az,0)||FILLERS.some(f=>Math.hypot(f.x-ax,f.z-az)<4.2))continue;
  for(const[dx,dz] of ([[-.7,-.7],[.7,-.7],[-.7,.7],[.7,.7]] as const))cyl(ax+dx,0,az+dz,.09,.09,1.3,5,hex("#6a5438"),false);
  cyl(ax,1.3,az,1.0,.92,1.0,9,hex("#b59055"));cyl(ax,2.3,az,1.25,0,.85,9,hex("#a68a4f"),false);
 }
 // washing line with clothes drying
 const ly=z+l.r*.38;
 if(isLevelLand(x,ly,0)&&!FILLERS.some(f=>Math.hypot(f.x-x,f.z-ly)<4)){
  for(const s of [-1,1])cyl(x+s*2.3,0,ly,.07,.07,1.9,5,hex("#6a5438"),false);
  for(let k=0;k<3;k++){const cx2=x-1.3+k*1.3,h=chunkAt(cx2,ly);
   h.quad([cx2-.45,1.8,ly],[cx2+.45,1.8,ly],[cx2+.38,1.05,ly],[cx2-.38,1.05,ly],hex(k%2?"#ecebe2":"#9fc7d4"));}
 }
 // cooking fire circle with pots
 const fx2=x-l.r*.36,fz2=z-l.r*.28;
 if(isLevelLand(fx2,fz2,0)&&!FILLERS.some(f=>Math.hypot(f.x-fx2,f.z-fz2)<4)){
  for(let i=0;i<7;i++){const a=i/7*Math.PI*2;cyl(fx2+Math.cos(a)*.95,0,fz2+Math.sin(a)*.95,.22,.22,.35,6,hex("#7d7a72"));}
  box(fx2,.06,fz2,.8,.3,.55,.4,hex("#3a2c20"));cyl(fx2+.55,.36,fz2+.25,.26,.2,.32,7,hex("#8a4a35"));
 }
 // goats grazing and chickens pecking
 for(let i=0;i<Math.round(l.r/9);i++){
  const a=rnd(l.id+"an"+i)*Math.PI*2,rr=l.r*(.25+rnd(l.id+"ar"+i)*.55);
  const ax=x+Math.cos(a)*rr,az=z+Math.sin(a)*rr,yaw=rnd(l.id+"ay"+i)*Math.PI;
  if(!isLevelLand(ax,az,0)||FILLERS.some(f=>Math.hypot(f.x-ax,f.z-az)<3.5))continue;
  const col=hex(i%2?"#d8d2c2":"#8a6a4a"),P=(lx:number,lz:number):[number,number]=>{const c=Math.cos(yaw),s=Math.sin(yaw);return[ax+lx*c+lz*s,az-lx*s+lz*c];};
  if(i%3===2){cyl(ax,.1,az,.16,.12,.26,6,col);const[hx,hz]=P(.22,0);cyl(hx,.24,hz,.07,.07,.16,5,col);}
  else{const[bx,bz]=P(0,0);box(bx,.2,bz,.7,.42,.34,yaw,col);const[hx,hz]=P(.46,0);box(hx,.42,hz,.26,.24,.2,yaw,col);}
 }
 // market stalls flanking the gate path and a signpost
 for(const s of [-1,1]){
  const sx=gx+(x-gx)*.28+nx*s*4.2,sz=gz+(z-gz)*.28+nz*s*4.2;
  if(!isLevelLand(sx,sz,0))continue;
  for(const[ox,oz] of ([[-1.1,-.8],[1.1,-.8],[-1.1,.8],[1.1,.8]] as const))cyl(sx+ox,0,sz+oz,.08,.08,2.1,5,hex("#554632"),false);
  box(sx,2.1,sz,3.4,.14,2.6,gyaw,hex(s>0?"#e0b13d":"#c0472f"));box(sx,.9,sz,3,.08,2,gyaw,hex("#8b6040"));
 }
 cyl(gx+Math.cos(perp)*3.4,0,gz+Math.sin(perp)*3.4,.1,.1,2.6,5,hex("#6a5438"),false);
 box(gx+Math.cos(perp)*3.4,2.2,gz+Math.sin(perp)*3.4,2.2,.9,.14,gyaw,hex("#d9c9a8"));
}
function churchMosque(){
 const v=LANDMARKS.find(q=>q.id==="v_west"),n=LANDMARKS.find(q=>q.id==="v_north");
 if(v){box(v.x,0,v.z,8,5,12,.3,hex("#f0ece0"));gable(v.x,5,v.z,8,12,3,.3,hex("#8a4a35"),.2);box(v.x+4,0,v.z-3,2.2,10,2.2,.3,hex("#f0ece0"));box(v.x+4,10,v.z-3,.3,2,.3,.3,hex("#c9a23a"));}
 if(n){box(n.x,0,n.z,9,5,9,0,hex("#e9e2cf"));cyl(n.x,5,n.z,3.4,3.4,.4,14,hex("#e9e2cf"),false);for(let k=0;k<6;k++)cyl(n.x,5.4+k*.35,n.z,3.4-k*.5,3.4-(k+1)*.5,.35,14,hex("#2f8f5b"),k===5);box(n.x+6,0,n.z+5,1.6,13,1.6,0,hex("#e9e2cf"));cyl(n.x+6,13,n.z+5,1.2,.1,2.2,8,hex("#2f8f5b"),false);}
}

// ---- trees ----------------------------------------------------------------------------------
/** Oasis City thins its trees and keeps the roundabout clear (flowers go there instead). */
export const TREE_RULES:{rb:[number,number]|null;rbR:number;keep:number;skip:((x:number,z:number)=>boolean)|null}={rb:null,rbR:0,keep:1,skip:null};
function skipTree(x:number,z:number,seed:string){
 if(TREE_RULES.skip&&TREE_RULES.skip(x,z))return true;
 if(TREE_RULES.rb&&Math.hypot(x-TREE_RULES.rb[0],(z-TREE_RULES.rb[1])/1.129)<TREE_RULES.rbR)return true;
 return TREE_RULES.keep<1&&rnd(seed+"~k")>TREE_RULES.keep;
}
export function palm(x:number,z:number,s:number,seed:string){
 if(skipTree(x,z,seed))return;
 const lean=(rnd(seed+"l")-.5)*1.5,lz=(rnd(seed+"m")-.5)*1.1,h=5.8*s;
 // curved trunk in three tapering sections that follow the lean, with a darker ring at each joint
 const bark=hex("#7b5f42");let px=x,pz=z;
 for(let k=0;k<3;k++){
  const u0=k/3,u1=(k+1)/3,x0=x+lean*u0*u0*1.2,x1=x+lean*u1*u1*1.2,z0=z+lz*u0*u0*1.2,z1=z+lz*u1*u1*1.2,r0=(.24-k*.035)*s,r1=(.24-(k+1)*.035)*s,g=chunkAt(x,z);
  for(let i=0;i<5;i++){const a0=i/5*Math.PI*2,a1=(i+1)/5*Math.PI*2,c=i%2?bark:shade(bark,.9);
   g.quad([x0+Math.cos(a0)*r0,u0*h,z0+Math.sin(a0)*r0],[x1+Math.cos(a0)*r1,u1*h,z1+Math.sin(a0)*r1],[x1+Math.cos(a1)*r1,u1*h,z1+Math.sin(a1)*r1],[x0+Math.cos(a1)*r0,u0*h,z0+Math.sin(a1)*r0],c);}
  px=x1;pz=z1;
 }
 const tx=px,tz=pz,g=chunkAt(x,z),n=8;
 // drooping fronds with a lighter midrib
 for(let i=0;i<n;i++){const a=i/n*Math.PI*2+rnd(seed+"a"+i)*.3,len=(3.0+rnd(seed+"f"+i)*.8)*s,ex=tx+Math.cos(a)*len,ez=tz+Math.sin(a)*len,ey=h-1.5*s-rnd(seed+"y"+i)*.5*s;
  const m:[number,number,number]=[tx+Math.cos(a)*len*.5,h+.55*s,tz+Math.sin(a)*len*.5],px2=-Math.sin(a)*.62*s,pz2=Math.cos(a)*.62*s,col=hex(i%3===0?"#4a9a4c":i%3===1?"#3f8a45":"#357a3c");
  g.tri([tx,h,tz],[m[0]+px2,m[1],m[2]+pz2],[ex,ey,ez],col);g.tri([tx,h,tz],[ex,ey,ez],[m[0]-px2,m[1],m[2]-pz2],shade(col,.85));
  g.tri([tx,h,tz],[ex,ey,ez],[m[0]+px2,m[1],m[2]+pz2],shade(col,.9));g.tri([tx,h,tz],[m[0]-px2,m[1],m[2]-pz2],[ex,ey,ez],shade(col,.8));
 }
 // coconut cluster under the crown
 if(rnd(seed+"c")<.7){const cc=hex("#6b4a22");for(let i=0;i<3;i++){const a=i*2.1,cx=tx+Math.cos(a)*.22*s,cz=tz+Math.sin(a)*.22*s;g.tri([cx-.14*s,h-.25*s,cz],[cx+.14*s,h-.25*s,cz],[cx,h-.55*s,cz+.05*s],cc);g.tri([cx,h-.25*s,cz-.14*s],[cx,h-.25*s,cz+.14*s],[cx+.05*s,h-.55*s,cz],shade(cc,.85));}}
}
const LEAF=["#3f7e44","#4c8a4a","#36723e","#5a9a4e","#2f6a3a","#66a04f","#3a7a4a"];
/** One irregular leafy lobe: a faceted dome whose rim radius varies, lit lighter on top and darker underneath. */
function lobe(g:Geo,cx:number,cy:number,cz:number,r:number,up:number,down:number,col:RGB,seed:string,sides=6){
 const ring:number[][]=[];
 for(let i=0;i<sides;i++){const a=i/sides*Math.PI*2+rnd(seed+"a")*1.3,rr=r*(.82+rnd(seed+"r"+i)*.36);ring.push([cx+Math.cos(a)*rr,cy+(rnd(seed+"h"+i)-.5)*r*.25,cz+Math.sin(a)*rr]);}
 const top=[cx+(rnd(seed+"tx")-.5)*r*.3,cy+up,cz+(rnd(seed+"tz")-.5)*r*.3],bot=[cx,cy-down,cz];
 for(let i=0;i<sides;i++){const a=ring[i]!,b=ring[(i+1)%sides]!,k=.88+.14*Math.cos(i/sides*Math.PI*2-.8);
  g.tri(a,b,top,shade(col,k*1.04));g.tri(b,a,bot,shade(col,.66+.06*Math.cos(i)));}
}
export function tree(x:number,z:number,s:number,seed:string){
 if(skipTree(x,z,seed))return;
 const g=chunkAt(x,z),v=rnd(seed+"v"),col=hex(LEAF[Math.floor(rnd(seed+"c")*LEAF.length)]!),bark=hex(rnd(seed+"b")<.5?"#6f5339":"#5f4630");
 if(v<.55){            // broadleaf: trunk, a fork and three overlapping lobes
  cyl(x,0,z,.15*s,.27*s,2.2*s,6,bark,false);
  const fx=(rnd(seed+"fx")-.5)*.9*s,fz=(rnd(seed+"fz")-.5)*.9*s;
  lobe(g,x,3.1*s,z,1.85*s,1.25*s,1.0*s,col,seed+"L0");
  lobe(g,x+fx,2.45*s,z+fz,1.45*s,1.0*s,.8*s,shade(col,.92),seed+"L1");
  lobe(g,x-fx*.8,3.7*s,z-fz*.8,1.2*s,.95*s,.7*s,shade(col,1.08),seed+"L2");
 }else if(v<.75){      // mango / umbrella: wide flat crown on a bare, forked trunk
  cyl(x,0,z,.2*s,.32*s,2.5*s,6,bark,false);
  lobe(g,x,3.3*s,z,2.7*s,.9*s,.7*s,col,seed+"U0",7);
  lobe(g,x+1.1*s,3.0*s,z-.6*s,1.5*s,.8*s,.6*s,shade(col,.93),seed+"U1");
 }else if(v<.92){      // tall oval (neem / ornamental)
  cyl(x,0,z,.13*s,.22*s,2.6*s,6,bark,false);
  lobe(g,x,3.4*s,z,1.15*s,1.5*s,1.0*s,col,seed+"T0");
  lobe(g,x,4.9*s,z,.95*s,1.4*s,.9*s,shade(col,1.07),seed+"T1");
 }else{                // conifer-like
  cyl(x,0,z,.14*s,.22*s,1.6*s,5,bark,false);
  for(let k=0;k<3;k++){const r=(1.6-k*.45)*s,y=1.5*s+k*1.35*s,c2=shade(col,.82+k*.07);
   for(let i=0;i<7;i++){const a0=i/7*Math.PI*2,a1=(i+1)/7*Math.PI*2;
    g.tri([x+Math.cos(a0)*r,y,z+Math.sin(a0)*r],[x+Math.cos(a1)*r,y,z+Math.sin(a1)*r],[x,y+r*1.5,z],shade(c2,.85+.15*Math.cos(a0)));
    g.tri([x+Math.cos(a1)*r,y,z+Math.sin(a1)*r],[x+Math.cos(a0)*r,y,z+Math.sin(a0)*r],[x,y-.5*s,z],shade(c2,.68));}}
 }
}
function trees(){
 let made=0;
 for(let i=0;i<6000&&made<1100;i++){
  const x=(rnd(`tx${i}`)-.5)*WORLD.half*1.9,z=(rnd(`tz${i}`)-.5)*WORLD.half*1.9;
  const h=terrainHeight(x,z);if(h<-.1||shoreC(x,z)>-.03)continue;
  if(riverDist(x,z)<RIVER_W/2+1.5)continue;
  if(!clearFromRoads(x,z,6.5))continue;
  if(PLOTS.some(p=>Math.hypot(p.x-x,p.z-z)<Math.hypot(p.w,p.d)/2+2))continue;
  if(FILLERS.some(p=>Math.hypot(p.x-x,p.z-z)<Math.hypot(p.w,p.d)/2+2))continue;
  if(LANDMARKS.some(l=>l.kind!=="village"&&l.kind!=="beach"&&Math.hypot(l.x-x,l.z-z)<l.r+3))continue;
  if(nearestOnPoly(RAIL,x,z).d<7)continue;
  if(Math.abs(z-RUNWAY.z0)<RUNWAY.w/2+14&&x>RUNWAY.x0-8&&x<RUNWAY.x1+8)continue;
  const near=shoreC(x,z)>-.22,s=.85+rnd(`ts${i}`)*.5;
  // clusters: thin out the middle of the flat city, dense on hills and the coast
  const city=Math.hypot(x-30,z)<70;if(city&&rnd(`tc${i}`)<.55)continue;
  // clumps: trees gather in groves instead of an even scatter
  if(!city&&rnd(`tg${Math.floor(x/38)}${Math.floor(z/38)}`)<.45&&rnd(`tq${i}`)<.7)continue;
  if(near||rnd(`tp${i}`)<.25)palm(x,z+h*0,s,`p${i}`);else tree(x,z,s,`t${i}`);
  made++;
 }
 // street trees along the pavements
 for(const e of EDGES){
  if(!e.sidewalk)continue;
  for(let s=e.trimA+6;s<e.poly.len-e.trimB-6;s+=13){
   const side=rnd(`st${e.id}${s}`)<.5?1:-1,a=polyAt(e.poly,s),n=rightOf(a.tx,a.tz),off=e.width/2+SIDEWALK_W+1.3;
   const x=a.x+n[0]*side*off,z=a.z+n[1]*side*off;
   if(PLOTS.some(p=>Math.hypot(p.x-x,p.z-z)<Math.hypot(p.w,p.d)/2+.8))continue;
   if(!clearFromRoads(x,z,e.width/2+SIDEWALK_W+.9,e.id))continue;
   if(!isLevelLand(x,z,0))continue;
   if(rnd(`sy${e.id}${s}`)<.5)palm(x,z,.8,`sp${e.id}${s}`);else tree(x,z,.7,`sq${e.id}${s}`);
  }
 }
}

// ---- junction details: stop lines and zebra crossings --------------------------------------------
function crossings(){
 for(const n of Object.values(NODES) as RNode[]){
  if(n.kind==="ring"||n.edges.length<3)continue;
  for(const id of n.edges){
   const e=EDGES.find(q=>q.id===id)!;if(e.kind==="flyover"||e.kind==="bridge"||e.kind==="dirt"||HIDDEN_EDGES.has(e.id))continue;
   const atA=e.a===n.id,s=atA?e.trimA-1.4:e.poly.len-e.trimB+1.4,a=polyAt(e.poly,clamp(s,1,e.poly.len-1));
   const ang=Math.atan2(a.tx,a.tz);
   for(let k=-3;k<=3;k++){const R=rot(ang),[ox,oz]=R(k*e.width/7.4*.9,0);box(a.x+ox,ROAD_Y+.004,a.z+oz,.5,.015,1.7,ang,C.white);}
   const back=atA?-2.3:2.3,b=polyAt(e.poly,clamp(s+back,1,e.poly.len-1));
   box(b.x,ROAD_Y+.004,b.z,e.width/2-.3,.015,.3,ang,C.white);
  }
 }
}
// ---- fields and compound walls ----------------------------------------------------------------
function fields(){
 let n=0;
 for(let i=0;i<500&&n<22;i++){
  const x=(rnd(`fx${i}`)-.5)*WORLD.half*1.8,z=(rnd(`fz${i}`)-.5)*WORLD.half*1.8;
  if(Math.hypot(x-30,z)<75)continue;
  const w=26+rnd(`fw${i}`)*16,d=18+rnd(`fd${i}`)*12,yaw=rnd(`fy${i}`)*Math.PI;
  const R=rot(yaw);let ok=true;
  for(const[u,v]of ([[0,0],[-1,-1],[1,-1],[1,1],[-1,1]] as const)){const[a,b]=R(u*w/2,v*d/2);if(!isLevelLand(x+a,z+b,3)||!clearFromRoads(x+a,z+b,6)){ok=false;break;}}
  if(!ok)continue;
  if(LANDMARKS.some(l=>Math.hypot(l.x-x,l.z-z)<l.r+Math.max(w,d)/2))continue;
  if(PLOTS.some(p=>Math.hypot(p.x-x,p.z-z)<Math.max(w,d)/2+4)||FILLERS.some(p=>Math.hypot(p.x-x,p.z-z)<Math.max(w,d)/2+4))continue;
  if(nearestOnPoly(RAIL,x,z).d<Math.max(w,d)/2+8)continue;
  if(Math.abs(z-RUNWAY.z0)<RUNWAY.w/2+30&&x>RUNWAY.x0-20&&x<RUNWAY.x1+20)continue;
  n++;
  const dirt=hex("#8d6c43"),crop=pick([hex("#9ab24e"),hex("#b9a640"),hex("#5f9a45"),hex("#c9b25a")],i);
  box(x,.02,z,w,.05,d,yaw,dirt);
  const rows=Math.floor(w/3.2);
  for(let r=0;r<rows;r++){const[a,b]=R(-w/2+1.6+r*3.2,0);box(x+a,.06,z+b,1.5,.28,d-2,yaw,crop);}
 }
}
function compounds(){
 const wall=hex("#d8d0c0");
 for(const p of PLOTS){
  if(p.type!=="house"&&p.type!=="hut")continue;
  const R=rot(p.yaw),w=p.w+5,d=p.d+5,sides:[number,number,number,number][]=[[0,-d/2,w,.3],[-w/2,0,.3,d],[w/2,0,.3,d]];
  for(const[u,v,ww,dd]of sides){const[a,b]=R(u,v);box(p.x+a,0,p.z+b,ww,1.2,dd,p.yaw,wall);}
 }
}


// ---- standalone compounds: university, police, hospital, gym, club, bank, EFCC, restaurant, park -------------------
const VENUE_COL:Record<string,{wall:string;trim:string;roof:string;pad:string}>={
 police:{wall:"#d3dae3",trim:"#1f4e8c",roof:"#3a4452",pad:"#5a5f63"},
 hospital:{wall:"#eef2f3",trim:"#d93b3b",roof:"#b9c4c7",pad:"#9aa3a5"},
 campus:{wall:"#d9c7a3",trim:"#7b3f2e",roof:"#7a4a38",pad:"#a8b88a"},
 gym:{wall:"#4b5258",trim:"#f08a24",roof:"#2c3136",pad:"#62666a"},
 club:{wall:"#2a2438",trim:"#e040c8",roof:"#17131f",pad:"#3a3646"},
 bank:{wall:"#7da3b8",trim:"#d8dde0",roof:"#5d7f93",pad:"#b7b4aa"},
 efcc:{wall:"#e5dcc6",trim:"#2f6b3f",roof:"#8f8670",pad:"#b9b3a2"},
 restaurant:{wall:"#e8c9a0",trim:"#b8452f",roof:"#8a4a35",pad:"#b9ab94"},
 park:{wall:"#d9d2bf",trim:"#8b6040",roof:"#8a4a35",pad:"#7fb06a"},
};
export function flag(x:number,z:number,h=9){cyl(x,0,z,.09,.07,h,5,hex("#c9ccce"),false);const g=chunkAt(x,z);
 for(const[i,c]of [[0,"#1f8a4c"],[1,"#f4f4f0"],[2,"#1f8a4c"]] as [number,string][]){g.quad([x,h-.2-i*.5,z],[x+.6,h-.2-i*.5,z],[x+.6,h-.7-i*.5,z],[x,h-.7-i*.5,z],hex(c));g.quad([x,h-.7-i*.5,z],[x+.6,h-.7-i*.5,z],[x+.6,h-.2-i*.5,z],[x,h-.2-i*.5,z],hex(c));}}
/** When set, parked cars are recorded here (and rendered as imported 3D car models) instead of baked as boxes. */
export const PARK_CAPTURE:{list:{x:number;z:number;yaw:number;body:string}[]|null}={list:null};
export function parkedCar(x:number,z:number,yaw:number,body:string,stripe?:string){
 if(PARK_CAPTURE.list){PARK_CAPTURE.list.push({x:x+GSHIFT.x,z:z+GSHIFT.z,yaw,body});return;}
 box(x,.1,z,1.9,.75,4.2,yaw,hex(body));box(x,.85,z,1.7,.6,2.2,yaw,hex("#2b3438"));
 if(stripe){const R=rot(yaw);box(x,.55,z,1.95,.18,4.25,yaw,hex(stripe));void R;}
}
function compound(l:Landmark){
 const col=VENUE_COL[l.kind];if(!col)return;
 const R=rot(l.yaw),P=(u:number,v:number):[number,number]=>{const[a,b]=R(u,v);return[l.x+a,l.z+b];};
 const wall=hex(col.wall),trim=hex(col.trim),roof=hex(col.roof);
 // ground, a kerb and the gate forecourt
 disc(l.x,.035,l.z,l.r*.98,28,hex(col.pad));
 if(l.kind!=="park")disc(l.x,.045,l.z,l.r*.62,24,shade(hex(col.pad),.92));
 {const[gx,gz]=P(0,l.r*.7);box(gx,.05,gz,3.4,.04,l.r*.62,l.yaw,shade(hex(col.pad),1.12));}
 for(const s of [-1,1]){const[px,pz]=P(s*2.6,l.r*.93);box(px,0,pz,.7,2.6,.7,l.yaw,hex("#d8d4c8"));box(px,2.6,pz,.9,.25,.9,l.yaw,trim);}
 for(const b of venueBlocks(l)){
  const q=blockPose(l,b),h=b.floors*FLOOR_H+(b.role==="shed"||b.role==="annex"?.6:0);
  const base=b.role==="library"?hex("#a8553c"):b.role==="hostel"?hex("#e6d9a8"):b.role==="lecture"?hex("#d8cdb4"):b.role==="shed"?hex("#9aa2a8"):wall;
  if(b.role==="shed"){ // open vehicle shed on posts
   box(q.x,2.6,q.z,b.w,.25,b.d,q.yaw,roof);
   for(const[du,dv]of ([[-1,-1],[1,-1],[-1,1],[1,1]] as const)){const[a,c]=R(du*(b.w/2-.3),dv*(b.d/2-.3));box(q.x+a,0,q.z+c,.3,2.6,.3,0,hex("#7b8288"));}
   continue;
  }
  if(b.role==="tower"){ // campus clock tower
   box(q.x,0,q.z,b.w,h,b.d,q.yaw,hex("#d6c19a"),hex("#a9946c"));
   for(let i=0;i<4;i++){const a=i*Math.PI/2+q.yaw,tx=q.x+Math.sin(a)*(b.w/2+.02),tz=q.z+Math.cos(a)*(b.d/2+.02);cyl(tx,h-3.2,tz,.9,.9,.12,12,hex("#f4f1e6"),true);}
   cyl(q.x,h,q.z,b.w*.72,.1,3.2,4,hex("#6e3b2c"),false);return;
  }
  box(q.x,0,q.z,b.w,h,b.d,q.yaw,base,hex("#8f8b80"));
  box(q.x,h,q.z,b.w+.5,.4,b.d+.5,q.yaw,l.kind==="bank"?hex("#aeb7bb"):roof);
  box(q.x,h-.9,q.z,b.w+.06,.5,b.d+.06,q.yaw,trim);                          // coloured parapet band
  windows(q.x,q.z,0,b.w,b.d,b.floors,q.yaw,l.id+b.role,true,false);
 }
 const m=venueBlocks(l)[0];const mq=m?blockPose(l,m):{x:l.x,z:l.z,yaw:l.yaw};
 const front=(v:number,u=0):[number,number]=>P(u,v);
 if(l.kind==="police"){
  const[fx,fz]=P(0,-3+4.6);box(fx,3.4,fz,9,1.1,.3,l.yaw,trim);                       // POLICE band over the entrance
  for(const[du,dv,y]of ([[-3,0,0],[3,0,0]] as const)){const[a,c]=P(du,6+dv);parkedCar(a,c,l.yaw+Math.PI/2*0,y?"#fff":"#f2f4f6","#1f4e8c");}
  {const[a,c]=P(-9,6);parkedCar(a,c,l.yaw,"#f2f4f6","#1f4e8c");const[a2,c2]=P(9.5,2);parkedCar(a2,c2,l.yaw,"#f2f4f6","#1f4e8c");}
  {const[a,c]=P(-7,10);flag(a,c,10);}{const[a,c]=P(-9.5,-6);cyl(a,0,c,.18,.1,13,6,hex("#9aa2a8"),false);}   // radio mast
  const[bx,bz]=P(4.5,l.r*.8);box(bx,0,bz,2.4,1.1,.4,l.yaw,hex("#1f4e8c"));
 }
 if(l.kind==="hospital"){
  const[cx,cz]=front(-4+4.6);box(cx,6.2,cz,1.2,4,.2,l.yaw,hex("#d93b3b"));box(cx,7.6,cz,4,1.2,.2,l.yaw,hex("#d93b3b"));  // red cross
  box(cx,0,cz,7,3.2,.1,l.yaw,hex("#cfe3e0"));box(cx,3.2,cz+0,8,.3,3,l.yaw,hex("#d93b3b"));                    // ambulance bay canopy
  {const[a,c]=P(-11,1);const wq=blockPose(l,venueBlocks(l)[1]!);disc(wq.x,3*FLOOR_H+.5,wq.z,2.8,16,hex("#444a4d"));box(wq.x-.9,3*FLOOR_H+.52,wq.z,.3,.04,2.6,0,C.white);box(wq.x+.9,3*FLOOR_H+.52,wq.z,.3,.04,2.6,0,C.white);box(wq.x,3*FLOOR_H+.52,wq.z,1.8,.04,.3,0,C.white);void a;void c;}
  for(const s of[-1,1]){const[a,c]=P(s*6,l.r*.55);parkedCar(a,c,l.yaw,"#f4f4f0","#d93b3b");}
  for(let i=0;i<4;i++){const[a,c]=P(-12+i*8,l.r*.78);tree(a,c,.85,l.id+"t"+i);}
 }
 if(l.kind==="campus"){
  disc(l.x,.05,l.z,l.r*.34,20,hex("#7fae63"));                                      // central quad lawn
  for(const[du,dv,w,d]of ([[0,0,2.4,l.r*1.5],[0,0,l.r*1.5,2.4]] as const)){const[a,c]=P(du,dv);box(a,.06,c,w,.04,d,l.yaw,hex("#e0d8c2"));}
  {const[a,c]=P(0,0);cyl(a,.06,c,1.8,1.6,.5,12,hex("#cfc8b4"));cyl(a,.5,c,.2,.2,1.6,8,hex("#cfc8b4"),false);disc(a,.5,c,1.6,12,hex("#6fb3c7"));}   // fountain
  {const[a,c]=P(13,9);const[a2,c2]=P(13,9+4.9);for(let k=-2;k<=2;k++){const[x1,z1]=P(13+k*1.7,9+4.2);cyl(x1,0,z1,.28,.28,FLOOR_H*2,8,hex("#efe9da"),false);}void a;void c;void a2;void c2;}
  for(let i=0;i<9;i++){const a=i/9*Math.PI*2+.2,[tx,tz]=P(Math.cos(a)*l.r*.78,Math.sin(a)*l.r*.78);if(Math.hypot(Math.cos(a)*l.r*.78,Math.sin(a)*l.r*.78-l.r*.7)<5)continue;tree(tx,tz,.9,l.id+"c"+i);}
  {const[a,c]=P(-8,-17.5);box(a,.06,c,11,.05,5.5,l.yaw,hex("#c9855a"));box(a,.07,c,10.6,.02,.15,l.yaw,C.white);}   // running track end / courts
  {const[a,c]=P(4,-20);flag(a,c,12);}
 }
 if(l.kind==="gym"){
  const[a,c]=front(-3+4.2);box(a,3.9,c,10,1.3,.3,l.yaw,trim);
  const[bx,bz]=P(7,5);box(bx,.06,bz,8,.04,9,l.yaw,hex("#c76a28"));box(bx,.07,bz,7.6,.02,.12,l.yaw,C.white);      // outdoor court
  for(const s of [-1,1]){const[hx,hz]=P(7,5+s*4.2);cyl(hx,0,hz,.1,.1,3.1,6,hex("#555"),false);box(hx,2.6,hz,.12,.9,1.4,l.yaw,C.white);}
  for(let i=0;i<3;i++){const[a2,c2]=P(-6+i*1.6,8.5);box(a2,0,c2,.5,1.0,.5,l.yaw,hex("#8b8f92"));}
 }
 if(l.kind==="club"){
  for(const s of[-1,1]){const[a,c]=P(s*5.5,-3+4.7);box(a,.8,c,.4,5,.2,l.yaw,hex("#33e6ff"));}
  {const[a,c]=front(-3+4.7);box(a,5.6,c,9,.5,.2,l.yaw,hex("#e040c8"));box(a,6.3,c,6,.3,.2,l.yaw,hex("#33e6ff"));}
  for(const s of[-1,1]){const[a,c]=P(s*2.2,l.r*.6);cyl(a,0,c,.1,.1,1,6,hex("#c9a23a"),false);}
  {const[a,c]=P(-1.4,l.r*.58);box(a,.9,c,2.8,.06,.06,l.yaw,hex("#7a1030"));}
  for(let i=0;i<3;i++){const[a,c]=P(-8+i*3.2,l.r*.82);parkedCar(a,c,l.yaw,["#14171a","#c9ccce","#7a1030"][i]!);}
 }
 if(l.kind==="bank"){
  const[a,c]=P(0,-2);box(a,0,c,15,2*FLOOR_H,13,l.yaw,hex("#e1e3dc"),hex("#9aa0a2"));
  windows(a,c,0,15,13,2,l.yaw,l.id+"pod",true,true);
  for(const s of[-1,1]){const[fx,fz]=P(s*7,l.r*.74);flag(fx,fz,8.5);}
 }
 if(l.kind==="efcc"){
  for(let k=-3;k<=3;k++){const[a,c]=P(k*1.6,-2+4.5);cyl(a,0,c,.34,.34,FLOOR_H*2.6,10,hex("#f1ead8"),false);}
  {const[a,c]=P(0,-2+4.8);box(a,FLOOR_H*2.6,c,11,.5,1.3,l.yaw,hex("#d8cfb6"));}
  for(let k=0;k<3;k++){const[a,c]=P(0,-2+5.6+k*.5);box(a,0,c,8-k,.2*(3-k),.5,l.yaw,hex("#cfc8b4"));}
  for(const s of[-1,1]){const[fx,fz]=P(s*6,l.r*.78);flag(fx,fz,9);}
 }
 if(l.kind==="restaurant"){
  const[a,c]=front(-2+3.9);box(a,2.7,c,10,.14,2.6,l.yaw,trim);
  for(const s of[-1,1])for(const dv of [-1,1]){const[px,pz]=P(s*4.6,-2+4.9+dv*.9);cyl(px,0,pz,.07,.07,2.7,5,hex("#554632"),false);}
   for(let i=0;i<4;i++){const u=-4.5+i*3,[tx,tz]=P(u,l.r*.55);cyl(tx,0,tz,.08,.08,1.8,5,hex("#554632"),false);cyl(tx,1.7,tz,1.5,.1,.45,8,hex(["#c0472f","#e0b13d","#3f7fa6","#4a9a5a"][i]!),false);cyl(tx,.72,tz,.55,.55,.07,10,hex("#8b6040"));}
  {const[a2,c2]=P(7.5,-2);const wq=P(0,-2);void a2;void c2;void wq;cyl(P(4.2,-4.6)[0],0,P(4.2,-4.6)[1],.4,.4,5.5,8,hex("#9a9a94"));}   // chimney
 }
 if(l.kind==="park"){
  const[px,pz]=P(-4,2);disc(px,.06,pz,5.2,22,hex("#4f9fc2"));disc(px,.07,pz,4.6,22,hex("#5eb0d1"));          // pond
  for(const[du,dv,w,d]of ([[0,0,2.2,l.r*1.6],[0,-4,l.r*1.5,2]] as const)){const[a,c]=P(du,dv);box(a,.07,c,w,.04,d,l.yaw,hex("#e6dcc2"));}
  {const[a,c]=P(6,-4);box(a,0,c,5,.3,5,l.yaw,hex("#cfc8b4"));box(a,2.8,c,5.8,.25,5.8,l.yaw,hex("#8a4a35"));for(const[du,dv]of ([[-1,-1],[1,-1],[-1,1],[1,1]] as const)){const[x1,z1]=P(6+du*2.2,-4+dv*2.2);cyl(x1,.3,z1,.14,.14,2.5,6,hex("#d8d1bf"),false);}}
  {const[a,c]=P(6,6);for(let k=0;k<3;k++)box(a+k*1.6,0,c,1.2,.9+k*.4,1.2,0,hex(["#e0b13d","#c0472f","#3f7fa6"][k]!));cyl(a,0,c+2.2,.08,.08,2.4,5,hex("#888"),false);}   // playground
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2+.3,rr=l.r*(.55+rnd(l.id+i)*.35),[tx,tz]=P(Math.cos(a)*rr,Math.sin(a)*rr);if(i%4===0)palm(tx,tz,.9,l.id+"p"+i);else tree(tx,tz,.95,l.id+"t"+i);}
  for(let i=0;i<4;i++){const[a,c]=P(-2+i*2.2,l.r*.32);box(a,.05,c,1.4,.5,.45,l.yaw,hex("#8b6040"));}
 }
 void mq;
}

// ---- lamps ---------------------------------------------------------------------------------
function lamps(){
 for(const e of EDGES){
  if(!e.sidewalk)continue;
  for(let s=e.trimA+8;s<e.poly.len-e.trimB-6;s+=e.kind==="arterial"?22:30){
   const a=polyAt(e.poly,s),n=rightOf(a.tx,a.tz),side=Math.floor(s/22)%2?1:-1,off=e.width/2+SIDEWALK_W-.5;
   const x=a.x+n[0]*side*off,z=a.z+n[1]*side*off;
   cyl(x,PAVE,z,.07,.06,5,5,hex("#38403d"),false);box(x-n[0]*side*.5,PAVE+5,z-n[1]*side*.5,1.1,.12,.35,Math.atan2(n[0],n[1]),hex("#d9d6c3"));
  }
 }
}

export type Chunk={key:string;cx:number;cz:number;pos:Float32Array;nor:Float32Array;col:Float32Array;tris:number};
/** Start collecting geometry into a fresh set of chunks (used by every city builder). */
export function beginChunks(){chunks.clear();}
/** Copy the collected chunks out; safe to call beginChunks() again afterwards. */
export function collectChunks():Chunk[]{
 return [...chunks.entries()].map(([key,g])=>{
  const parts=key.split(","),coarse=parts[0]==="R",[a,b]=(coarse?parts.slice(1):parts).map(Number),sz=coarse?COARSE_SIZE:CHUNK;
  return{key,cx:(a!+.5)*sz,cz:(b!+.5)*sz,pos:new Float32Array(g.pos),nor:new Float32Array(g.nor),col:new Float32Array(g.col),tris:g.tris};
 });
}
let built:Chunk[]|null=null;
export function buildWorldGeo():Chunk[]{
 if(built)return built;
 beginChunks();
 terrain();roads();crossings();buildings();compounds();railway();fields();
 for(const l of LANDMARKS){
  if(l.kind==="stadium")stadium(l);else if(l.kind==="airport")airport(l);else if(l.kind==="refinery")refinery(l);
  else if(l.kind==="station")station(l);else if(l.kind==="bus")bus(l);else if(l.kind==="gas")gas(l);
  else if(l.kind==="beach")beach(l);else if(l.kind==="village"){village(l);if(l.id==="v_fish")fishing(l);}
  else compound(l);
 }
 churchMosque();trees();lamps();
 built=collectChunks();
 return built;
}
export {catmull,makePoly};
