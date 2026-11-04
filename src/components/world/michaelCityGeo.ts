import {
  MICHAEL_CITY, MICHAEL_LANDMARKS, MICHAEL_ROADS, michaelWorldPoint,
  type MichaelLandmark,
} from "./michaelCityLayout";

type RGB=[number,number,number];
export type MichaelChunk={key:string;cx:number;cz:number;pos:Float32Array;nor:Float32Array;col:Float32Array;tris:number};
const rgb=(hex:string):RGB=>{const n=parseInt(hex.replace("#",""),16);return[((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255];};
const mul=(c:RGB,k:number):RGB=>[Math.min(1,c[0]*k),Math.min(1,c[1]*k),Math.min(1,c[2]*k)];

class MeshData {
  pos:number[]=[]; nor:number[]=[]; col:number[]=[];
  tri(a:number[],b:number[],c:number[],color:RGB){
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const len=Math.hypot(nx,ny,nz)||1;nx/=len;ny/=len;nz/=len;
    this.pos.push(...a,...b,...c);this.nor.push(nx,ny,nz,nx,ny,nz,nx,ny,nz);this.col.push(...color,...color,...color);
  }
  quad(a:number[],b:number[],c:number[],d:number[],color:RGB){this.tri(a,b,c,color);this.tri(a,c,d,color);}
  box(x:number,z:number,w:number,h:number,d:number,color:string,roof?:string){
    const c=rgb(color),r=rgb(roof??color),y=.16,y1=y+h,hw=w/2,hd=d/2;
    const a=[x-hw,y,z-hd],b=[x+hw,y,z-hd],cc=[x+hw,y,z+hd],dd=[x-hw,y,z+hd];
    const A=[x-hw,y1,z-hd],B=[x+hw,y1,z-hd],C=[x+hw,y1,z+hd],D=[x-hw,y1,z+hd];
    this.quad(dd,cc,C,D,mul(c,1));this.quad(b,a,A,B,mul(c,.82));this.quad(cc,b,B,C,mul(c,.92));this.quad(a,dd,D,A,mul(c,.74));this.quad(A,D,C,B,r);
  }
  disc(x:number,z:number,rx:number,rz:number,y:number,color:string,segments=64){
    const col=rgb(color);
    for(let i=0;i<segments;i++){const a=i/segments*Math.PI*2,b=(i+1)/segments*Math.PI*2;this.tri([x,y,z],[x+Math.cos(b)*rx,y,z+Math.sin(b)*rz],[x+Math.cos(a)*rx,y,z+Math.sin(a)*rz],col);}
  }
  hill(x:number,z:number,rx:number,rz:number,height:number,color:string,segments=32,rings=7){
    const col=rgb(color),base=.02;
    for(let ring=0;ring<rings;ring++){
      const r0=1-ring/rings,r1=1-(ring+1)/rings,y0=base+height*Math.pow(1-r0,1.45),y1=base+height*Math.pow(1-r1,1.45);
      for(let i=0;i<segments;i++){
        const a=i/segments*Math.PI*2,b=(i+1)/segments*Math.PI*2;
        const p=[x+Math.cos(a)*rx*r0,z+Math.sin(a)*rz*r0],q=[x+Math.cos(b)*rx*r0,z+Math.sin(b)*rz*r0],r=[x+Math.cos(b)*rx*r1,z+Math.sin(b)*rz*r1],t=[x+Math.cos(a)*rx*r1,z+Math.sin(a)*rz*r1];
        this.quad([p[0],y0,p[1]],[q[0],y0,q[1]],[r[0],y1,r[1]],[t[0],y1,t[1]],mul(col,1-ring*.035));
      }
    }
  }
  ring(x:number,z:number,rx:number,rz:number,width:number,y:number,color:string,segments=72){
    const col=rgb(color);
    for(let i=0;i<segments;i++){const a=i/segments*Math.PI*2,b=(i+1)/segments*Math.PI*2;const p=[x+Math.cos(a)*rx,z+Math.sin(a)*rz],q=[x+Math.cos(b)*rx,z+Math.sin(b)*rz],p2=[x+Math.cos(a)*(rx-width),z+Math.sin(a)*(rz-width)],q2=[x+Math.cos(b)*(rx-width),z+Math.sin(b)*(rz-width)];this.quad([p[0],y,p[1]],[q[0],y,q[1]],[q2[0],y,q2[1]],[p2[0],y,p2[1]],col);}
  }
  strip(points:[number,number][],width:number,y:number,color:string){
    const col=rgb(color);
    for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1,nx=-dz/len*width/2,nz=dx/len*width/2;this.quad([a[0]+nx,y,a[1]+nz],[b[0]+nx,y,b[1]+nz],[b[0]-nx,y,b[1]-nz],[a[0]-nx,y,a[1]-nz],col);}
  }
  line(points:[number,number][],width:number,y:number,color:string){this.strip(points,width,y,color);}
  parallel(points:[number,number][],offset:number):[number,number][]{
    return points.map((p,i)=>{const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1;return[p[0]-dz/len*offset,p[1]+dx/len*offset];});
  }
  landmark(l:MichaelLandmark){
    const [x,z]=michaelWorldPoint(l.x,l.y),w=l.footprint[0]*3.25,d=l.footprint[1]*3.25,h=l.height*2.1;
    const colors:Record<string,[string,string]> = {
      "Airport District":["#cbd4d9","#eef3f5"],"Stadium District":["#687d91","#344b60"],
      "University District":["#d8c49b","#9d6b3e"],"Civic District":["#d9d3c2","#b49b68"],
      "Legal District":["#d8d4c7","#887d6b"],"Island District":["#d6b77c","#438e55"],
      "Nightlife District":["#34334f","#8c4ac4"],"Residential District":["#d6c3a6","#9e6547"],
      "Commercial District":["#c8d5d4","#397e7c"],"Healthcare District":["#e8eceb","#3b9d83"],
      "Security District":["#b7c4c7","#344d64"],"Market District":["#d8a66e","#b55d38"],
      "Entertainment District":["#45435c","#bd6cce"],"Transport District":["#c5d3d9","#3977a8"],
      "Port District":["#9babb0","#53646a"],"Beachfront District":["#b9cda4","#4e9362"],
    };
    const [wall,roof]=colors[l.district]??["#c9c5b6","#8a8375"];
    if(l.slug==="michael-city-roundabout")return;
    if(l.kind==="residential"){
      for(let row=0;row<2;row++)for(let col=0;col<3;col++){const hx=x+(col-1)*w*.28,hz=z+(row-.5)*d*.42;this.box(hx,hz,w*.22,2.1,d*.24,"#d5c2a5",col%2?"#a35e43":"#7b4d3a");this.box(hx,hz+d*.13,w*.12,.5,.3,"#83b8c5","#c9e2e5");}
      this.disc(x,z,w*.55,d*.48,.03,"#4c9856",32);return;
    }
    if(l.slug==="michael-social-grounds"){
      this.disc(x,z,w*.56,d*.56,.05,"#4f9858",48);this.ring(x,z,w*.43,d*.43,.35,.08,"#d8c69b",48);
      for(let i=0;i<6;i++){const a=i/6*Math.PI*2;this.box(x+Math.cos(a)*w*.3,z+Math.sin(a)*d*.3,1.8,.6,.45,"#8b6848","#b38d62");}
      return;
    }
    if(l.slug==="michael-busstop"){this.box(x,z,w*.9,1.1,d*.7,"#8ba4ad","#dce7e8");this.box(x,z-d*.2,w*.85,.25,d*.8,"#3978a8","#e3e8e6");this.box(x,z+d*.22,w*.7,.65,.35,"#806c54","#c9b38a");return;}
    if(l.slug==="michael-island"){
      this.disc(x,z,w*.56,d*.52,.02,"#d7c18b",48);this.disc(x,z,w*.48,d*.44,.08,"#4e9a57",48);
      for(let i=0;i<9;i++){const a=i/9*Math.PI*2;this.box(x+Math.cos(a)*w*.24,z+Math.sin(a)*d*.22,1.6,1.1,1.6,"#c9ad80","#7b5037");}
      return;
    }
    if(l.slug==="michael-stadium"){
      this.ring(x,z,w*.54,d*.54,4.5,.25,"#52677a");this.ring(x,z,w*.47,d*.47,4,.8,"#c4cbd0");this.ring(x,z,w*.38,d*.38,3.5,1.35,"#8a9ba6");
      this.disc(x,z,w*.31,d*.31,1.8,"#3d9a55",48);this.disc(x,z,w*.23,d*.23,1.84,"#2e8747",48);
      this.line([[x-w*.19,z],[x+w*.19,z]],.16,1.9,"#f2f4ec");
      this.box(x,z-d*.62,w*.35,2.4,2,"#7d8a91","#d7dfe3");
      return;
    }
    if(l.slug==="michael-airport"){
      this.box(x,z,w*.94,.55,d*.92,"#9ba8af","#737f87");
      this.box(x-w*.16,z,w*.48,4,d*.48,"#c7d4db","#e6edf1");
      this.box(x+w*.2,z,w*.22,2.6,d*.62,"#a7bac4","#e1e8eb");
      this.box(x+w*.34,z-d*.12,2.2,12,2.2,"#8498a5","#dce4e9");
      this.line([[x-w*.45,z+d*.2],[x+w*.45,z+d*.2]],.18,1,"#f6f2dd");
      return;
    }
    if(l.slug==="michael-seaport"){
      this.box(x,z,w*.9,1.4,d*.82,"#a5b1b4","#69777d");
      for(let i=0;i<4;i++)for(let j=0;j<3;j++)this.box(x-w*.28+i*w*.18,z-d*.22+j*d*.2,w*.14,1.5+(i%2)*.5,d*.13,i%2?"#c45b43":"#426f91","#d3b17a");
      for(let i=0;i<2;i++){this.box(x-w*.2+i*w*.45,z-d*.52,.8,9,.8,"#59676c","#e4a84d");this.line([[x-w*.2+i*w*.45,z-d*.52],[x-w*.2+i*w*.45+4,z-d*.52+4]],.5,8,"#e4a84d");}
      return;
    }
    if(l.slug==="michael-train-station"||l.slug==="michael-transit-hub"){
      this.box(x,z,w*.95,1,d*.75,"#607f98","#d5e0e4");
      this.box(x,z-d*.08,w*.7,3.6,d*.32,"#d6e1e4","#3978a8");
      this.line([[x-w*.48,z+d*.48],[x+w*.48,z+d*.48]],.65,.1,"#252d33");
      return;
    }
    if(l.slug==="michael-beach"){
      this.disc(x,z,w*.85,d*.5,.02,"#dfc58d",48);
      for(let i=0;i<8;i++){const px=x-w*.4+i*w*.11;this.box(px,z-d*.25,1.1,.6,1.1,"#e0e0d3","#397e56");}
      return;
    }
    this.box(x,z,w,h,d,wall,roof);
    // Unique secondary massing, roof shapes and entrance canopies by function.
    if(l.slug.includes("hospital")){this.box(x+w*.2,z,w*.26,h*.72,d*.7,"#eef3f2","#d1dce1");this.box(x,z-d*.53,w*.3,1.4,1.1,"#ce4545","#f4f4f0");}
    else if(l.slug.includes("court")){for(let i=-2;i<=2;i++)this.box(x+i*w*.13,z-d*.52,.45,h*.82,.55,"#e8e2d5","#f0ece3");}
    else if(l.slug.includes("university")){this.box(x,z-d*.6,w*.32,1.1,d*.16,"#a36d3e","#e6d7ba");this.box(x-w*.34,z,w*.18,h*.7,d*.65,"#d8c49b","#9c693f");this.box(x+w*.34,z,w*.18,h*.7,d*.65,"#d8c49b","#9c693f");}
    else if(l.slug.includes("club")||l.slug.includes("nightlife")||l.slug.includes("casino")){this.box(x,z-d*.55,w*.48,1.1,.8,"#e3a7ff","#d7a9ff");}
    else if(l.slug.includes("market")||l.slug.includes("food-stalls")){for(let i=-2;i<=2;i++)this.box(x+i*w*.15,z+d*.12,w*.12,1.8,d*.34,"#d6a05e",i%2?"#b44e35":"#397b79");}
    else if(l.slug.includes("police")||l.slug.includes("efcc")){this.box(x,z-d*.55,w*.45,1.3,.8,"#3b536b","#c5d4de");}
    else if(l.slug.includes("city-hall")||l.slug.includes("government")){this.box(x,z-d*.55,w*.5,1.4,.8,"#b49b68","#e5dfd0");}
    else if(l.slug.includes("gas-station")){this.box(x,z,w*.95,.5,d*.8,"#d5d8d4","#c9d4d2");this.box(x,z-d*.2,w*.72,.3,d*.22,"#d43f36","#e5e8e6");}
    else if(l.slug.includes("car-dealership")){this.box(x,z,w*.72,.45,d*.72,"#a4c6cc","#dce9ec");}
    // Individually modelled glazing, entrance doors and steps make the facade readable at street level.
    const cols=Math.max(2,Math.min(5,Math.floor(w/5)));
    for(let row=0;row<2;row++)for(let col=0;col<cols;col++){
      const wx=x-w*.34+col*(w*.68/Math.max(1,cols-1));
      this.box(wx,z+d/2+.13,w*.075,.78,.18,row===0?"#8ebbc9":"#a6cbd4","#d9e8e9");
    }
    this.box(x,z+d/2+.28,w*.19,1.55,.34,"#58463a","#b18b5c");
    this.box(x,z+d*.54,w*.36,.22,.9,"#a7aaa5","#deded5");
  }
}
let cache:MichaelChunk[]|null=null;
export function buildMichaelCityGeo():MichaelChunk[]{
  if(cache)return cache;
  const g=new MeshData();
  // Main island: shallow sand shelf, green elevated land and a separate offshore island.
  const [cx,cz]=michaelWorldPoint(50,51);
  g.disc(cx,cz,173,166,-.12,"#d5bf8c",112);
  g.disc(cx,cz,165,158,.02,"#6f9b63",112);
  const [ix,iz]=michaelWorldPoint(7,28);
  g.disc(ix,iz,25,27,-.1,"#d6c18e",64);g.disc(ix,iz,21,23,.04,"#5d9a58",64);
  // Southern sand beach / continuous coastal promenade.
  const beach=michaelWorldPoint(56,97);g.disc(beach[0],beach[1],92,10,.07,"#e4cc98",64);
  // Road graph from the approved map. Widths are world metres; bridge is slightly elevated.
  for(const r of MICHAEL_ROADS){
    const pts=r.points.map(p=>michaelWorldPoint(p[0],p[1]));
    const width=r.kind==="highway"?9.5:r.kind==="arterial"?7.2:r.kind==="bridge"?7.5:r.kind==="promenade"?4.5:5.2;
    if(r.kind!=="promenade")g.strip(pts,width+2.5,.09,"#9b9c91");
    g.strip(pts,width,.13,r.kind==="promenade"?"#b9a987":"#3b4147");
    if(r.kind!=="promenade"){
      g.line(g.parallel(pts,width/2+.95),.18,.16,"#d4d0c3");
      g.line(g.parallel(pts,-width/2-.95),.18,.16,"#d4d0c3");
    }
    // Lane markings follow each segment. Local streets receive broken centre lines.
    if(r.kind==="highway"||r.kind==="arterial"||r.kind==="bridge"){
      g.line(pts,.12,.17,"#e9e4d4");
      if(r.kind!=="bridge")for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.floor(len/7));for(let j=0;j<n;j+=2){const t0=j/n,t1=Math.min(1,(j+.8)/n);g.line([[a[0]+(b[0]-a[0])*t0,a[1]+(b[1]-a[1])*t0],[a[0]+(b[0]-a[0])*t1,a[1]+(b[1]-a[1])*t1]],.1,.18,"#f2dca2");}}
    }else if(r.kind==="street"){g.line(pts,.07,.17,"#c8c5b9");}
    if(r.kind==="bridge"){
      const p=pts[Math.floor(pts.length/2)];
      g.box(p[0],p[1],2.2,2.4,2.2,"#9aa6aa","#d4dadd");
      g.line(g.parallel(pts,width/2+.75),2.0,2.5,"#c1c9cb");
      g.line(g.parallel(pts,-width/2-.75),2.0,2.5,"#c1c9cb");
    }
    if(r.kind==="arterial"||r.kind==="highway"){
      for(let j=0;j<pts.length;j+=2){const p=pts[j];g.box(p[0],p[1],.28,4.4,.28,"#515a5d","#e8d99b");g.box(p[0],p[1]-.15,1.35,.2,.35,"#e8d99b","#f5e8b8");}
    }
  }
  // Roundabout ring, landscaped centre and central monument.
  const rb=michaelWorldPoint(MICHAEL_CITY.roundabout.x,MICHAEL_CITY.roundabout.y);
  g.ring(rb[0],rb[1],22,22,6,.2,"#41484c",96);g.disc(rb[0],rb[1],14.5,14.5,.23,"#4d965b",72);
  g.ring(rb[0],rb[1],11.5,11.5,.35,.27,"#d8c69b",72);
  g.box(rb[0],rb[1],2.4,7,2.4,"#c5c8c4","#e8dfc5");
  // Zebra crossings and signal posts on the four roundabout approaches.
  for(let i=0;i<6;i++){
    const o=(i-2.5)*1.15;
    g.strip([[rb[0]-3,rb[1]-20+o],[rb[0]+3,rb[1]-20+o]],.42,.2,"#eee9d9");
    g.strip([[rb[0]-3,rb[1]+20+o],[rb[0]+3,rb[1]+20+o]],.42,.2,"#eee9d9");
    g.strip([[rb[0]-20+o,rb[1]-3],[rb[0]-20+o,rb[1]+3]],.42,.2,"#eee9d9");
    g.strip([[rb[0]+20+o,rb[1]-3],[rb[0]+20+o,rb[1]+3]],.42,.2,"#eee9d9");
  }
  for(const [sx,sz] of [[rb[0]-25,rb[1]],[rb[0]+25,rb[1]],[rb[0],rb[1]-25],[rb[0],rb[1]+25]] as [number,number][]){
    g.box(sx,sz,.28,4.2,.28,"#48575b","#e2d49c");
    g.box(sx,sz-.1,.72,1.2,.55,"#29363a","#d14d43");
  }
  // Runway and taxiway/apron; terminal building is modelled separately.
  const ap=michaelWorldPoint(48,8);
  g.strip([[ap[0]-42,ap[1]-9],[ap[0]+42,ap[1]-9]],10,.15,"#343a3f");
  g.line([[ap[0]-39,ap[1]-9],[ap[0]+39,ap[1]-9]],.18,.2,"#eee9d7");
  for(let x=-30;x<=30;x+=8)g.line([[ap[0]+x,ap[1]-13],[ap[0]+x,ap[1]-5]],.1,.21,"#eee9d7");
  // Parked passenger aircraft, wings and tail at the airport apron.
  g.box(ap[0]+18,ap[1]-9,17,.85,1.35,"#e8eceb","#f7f8f4");
  g.box(ap[0]+18,ap[1]-9,2,.3,15,"#d5e1e6","#47769b");
  g.box(ap[0]+25,ap[1]-9,3,.4,4,"#d5e1e6","#47769b");
  g.box(ap[0]+10,ap[1]-9,3,.35,3.4,"#d5e1e6","#47769b");
  // Railway track from train station toward the airport and civic district.
  const rail=[michaelWorldPoint(25,85),michaelWorldPoint(35,85),michaelWorldPoint(49,84),michaelWorldPoint(61,83),michaelWorldPoint(73,82),michaelWorldPoint(85,83)];
  g.line(rail,2.2,.22,"#55595b");g.line(rail,2.2,.22,"#55595b");
  // Cargo vessel beside the seaport quay.
  const ship=michaelWorldPoint(11,91);
  g.box(ship[0],ship[1],19,1.25,5.2,"#314b5c","#526e7f");
  g.box(ship[0]-3,ship[1],5,2.1,3.6,"#d9e0df","#f1f0e8");
  for(let i=0;i<3;i++)g.box(ship[0]+4+i*3,ship[1],2.8,1.6,3.4,i%2?"#c75d45":"#426e8e");
  // A stationary intercity train alongside the rail terminal.
  const train=michaelWorldPoint(35,88);
  g.box(train[0],train[1],12,1.5,2.6,"#3d789a","#dce5e7");
  g.box(train[0]+4,train[1],3,.7,2.5,"#4f8fac","#dce5e7");
  // Beach umbrellas and palm-fringed leisure frontage.
  for(let i=0;i<9;i++){
    const ux=beach[0]-34+i*8,uz=beach[1]+(i%2?3:-2);
    g.box(ux,uz,.12,2.1,.12,"#9c784f","#9c784f");
    g.box(ux,uz-0.15,2.5,.22,2.5,i%2?"#e8f0e8":"#d7a75c","#f2e7c7");
  }
  // Landmark-specific footprints.
  for(const l of MICHAEL_LANDMARKS)g.landmark(l);
  // Gentle terrain rises in open green spaces; roads and building pads remain level.
  for(const [mx,my,rx,rz,h] of [[5,69,5,7,2.1],[22,37,5,4,1.4],[32,38,4,3,1.1],[94,42,4,6,1.8],[72,95,5,2,1.2]] as [number,number,number,number,number][]){
    const [hx,hz]=michaelWorldPoint(mx,my);g.hill(hx,hz,rx*1.4,rz*1.4,h,"#729b60");
  }
  // Street trees and park clusters, deterministic and sparse for mobile.
  for(let i=0;i<170;i++){
    const x=(i*37%97)+1,y=(i*61%91)+4,[tx,tz]=michaelWorldPoint(x,y);
    if(MICHAEL_LANDMARKS.some(l=>Math.abs(l.x-x)<l.footprint[0]*.8&&Math.abs(l.y-y)<l.footprint[1]*.8))continue;
    g.box(tx,tz,.38,2.3,.38,"#76533b","#5a9b4e");
    g.disc(tx,tz,1.6,1.6,2.2,"#4d8e4d",8);
  }
  cache=[{key:"michael-city",cx:0,cz:0,pos:new Float32Array(g.pos),nor:new Float32Array(g.nor),col:new Float32Array(g.col),tris:g.pos.length/9}];
  return cache;
}
