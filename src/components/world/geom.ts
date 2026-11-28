// Small 2D geometry toolkit (pure maths, no three.js): splines, polylines, offsets, nearest points.
export type Vec=[number,number];
export const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
export const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
export const smooth=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export const hash=(s:string)=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return Math.abs(h>>>0);};
/** Deterministic pseudo random 0..1 from a string seed. */
export const rnd=(s:string)=>(hash(s)%100000)/100000;
export const dist=(a:Vec,b:Vec)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
/** Normal pointing to the right of a direction of travel (x right, z towards the viewer). */
export const rightOf=(tx:number,tz:number):Vec=>[-tz,tx];

/** Uniform Catmull-Rom through the control points, `per` samples between each pair. */
export function catmull(ctrl:Vec[],per=8):Vec[]{
 // centripetal Catmull-Rom: unlike the uniform one it never loops or overshoots when control points are unevenly spaced
 if(ctrl.length<3)return ctrl.map(p=>[p[0],p[1]] as Vec);
 const p=[ctrl[0]!,...ctrl,ctrl[ctrl.length-1]!];
 const out:Vec[]=[];
 const kn=(a:Vec,b:Vec)=>Math.max(1e-3,Math.pow(Math.hypot(b[0]-a[0],b[1]-a[1]),.5));
 for(let i=1;i<p.length-2;i++){
  const P0=p[i-1]!,P1=p[i]!,P2=p[i+1]!,P3=p[i+2]!;
  const t0=0,t1=t0+kn(P0,P1),t2=t1+kn(P1,P2),t3=t2+kn(P2,P3);
  for(let k=0;k<per;k++){
   const t=t1+(t2-t1)*k/per;
   const m=(A:Vec,B:Vec,ta:number,tb:number):Vec=>{const u=(t-ta)/(tb-ta);return [A[0]+(B[0]-A[0])*u,A[1]+(B[1]-A[1])*u];};
   const A1=m(P0,P1,t0,t1),A2=m(P1,P2,t1,t2),A3=m(P2,P3,t2,t3);
   const B1=m(A1,A2,t0,t2),B2=m(A2,A3,t1,t3);
   out.push(m(B1,B2,t1,t2));
  }
 }
 out.push([ctrl[ctrl.length-1]![0],ctrl[ctrl.length-1]![1]]);
 return out;
}
export function arcPoints(cx:number,cz:number,r:number,a0:number,a1:number,n:number):Vec[]{
 const out:Vec[]=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;out.push([cx+Math.cos(a)*r,cz+Math.sin(a)*r]);}return out;
}

export type Poly={pts:Vec[];cum:number[];len:number};
export function makePoly(pts:Vec[]):Poly{
 const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]!+dist(pts[i]!,pts[i-1]!));
 return{pts,cum,len:cum[cum.length-1]!};
}
/** Position and unit tangent at distance s along the polyline. */
export function polyAt(p:Poly,s:number){
 const c=clamp(s,0,p.len);let k=1;
 while(k<p.cum.length-1&&p.cum[k]!<c)k++;
 const a=p.pts[k-1]!,b=p.pts[k]!,seg=p.cum[k]!-p.cum[k-1]!||1,u=(c-p.cum[k-1]!)/seg;
 const tx=(b[0]-a[0])/seg,tz=(b[1]-a[1])/seg;
 return{x:a[0]+(b[0]-a[0])*u,z:a[1]+(b[1]-a[1])*u,tx,tz};
}
/** Polyline shifted sideways by d (positive = right of the direction of travel). */
export function offsetPts(pts:Vec[],d:number):Vec[]{
 const n=pts.length,out:Vec[]=[];
 if(n<2)return pts.map(p=>[p[0],p[1]] as Vec);
 const seg:Vec[]=[];
 for(let i=0;i<n-1;i++){const dx=pts[i+1]![0]-pts[i]![0],dz=pts[i+1]![1]-pts[i]![1],l=Math.hypot(dx,dz)||1;seg.push([dx/l,dz/l]);}
 for(let i=0;i<n;i++){
  const a=seg[Math.max(0,i-1)]!,b=seg[Math.min(n-2,i)]!;
  let tx=a[0]+b[0],tz=a[1]+b[1];const l=Math.hypot(tx,tz);
  if(l<1e-6){tx=b[0];tz=b[1];}else{tx/=l;tz/=l;}
  const nx=-tz,nz=tx;
  const cos=Math.max(.55,nx*(-b[1])+nz*b[0]);          // miter length compensation, limited
  out.push([pts[i]![0]+nx*d/cos,pts[i]![1]+nz*d/cos]);
 }
 return out;
}
/** Closest point of a polyline to (x,z): distance along it, distance away, and which side (+1 right, -1 left). */
export function nearestOnPoly(p:Poly,x:number,z:number){
 let best={s:0,d:Infinity,x:p.pts[0]![0],z:p.pts[0]![1],side:1 as 1|-1};
 for(let i=1;i<p.pts.length;i++){
  const a=p.pts[i-1]!,b=p.pts[i]!,dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz||1e-9;
  const u=clamp(((x-a[0])*dx+(z-a[1])*dz)/l2,0,1);
  const px=a[0]+dx*u,pz=a[1]+dz*u,d=Math.hypot(x-px,z-pz);
  if(d<best.d){
   const cross=dx*(z-pz)-dz*(x-px);           // >0 : point lies to the right of the direction of travel
   best={s:p.cum[i-1]!+Math.sqrt(l2)*u,d,x:px,z:pz,side:cross>=0?1:-1};
  }
 }
 return best;
}
/** Smooth connection between two lane points with headings (cubic Hermite). */
export function connect(a:Vec,ta:Vec,b:Vec,tb:Vec,n=8):Vec[]{
 const L=dist(a,b),k=Math.max(.5,L*.55),out:Vec[]=[];
 for(let i=1;i<n;i++){
  const t=i/n,t2=t*t,t3=t2*t;
  const h00=2*t3-3*t2+1,h10=t3-2*t2+t,h01=-2*t3+3*t2,h11=t3-t2;
  out.push([h00*a[0]+h10*ta[0]*k+h01*b[0]+h11*tb[0]*k,h00*a[1]+h10*ta[1]*k+h01*b[1]+h11*tb[1]*k]);
 }
 return out;
}
