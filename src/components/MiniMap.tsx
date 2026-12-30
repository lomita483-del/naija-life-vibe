import { cityOfLocation } from "@/lib/city";
import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { Bike, Bus, CarFront, MapPin, Navigation, Search, X } from "lucide-react";
import type { Location } from "@/lib/game";
import { EDGES, LANDMARKS, WORLD, terrainHeight, WATER_Y } from "@/components/world/worldData";
import { playerPos } from "@/components/world/playerPos";
import { getNav } from "@/lib/nav";
import { locationPoint, tripSeconds } from "@/components/WorldMap3DScene";
import { michaelEstateHomes, michaelStarterHomes, MICHAEL_ROADS, MICHAEL_LANDMARKS, VILLAGE_LANDMARKS, WESTBROOK_LANDMARKS, EF_LANDMARKS, michaelWorldPoint, michaelTerrain, editorBridgePaths } from "@/components/world/michaelCityLayout";
import { islandHeight } from "@/components/world/islands";
import { buildMichaelCityGeo, michaelGeoReady } from "@/components/world/michaelCityGeo";
import { createTopDown } from "@/components/world/michaelTopDown";
import { REG } from "@/components/world/region";
import { ensureMainlandMap, mainlandMap, drawRegionOverlay } from "@/components/world/regionMap";
/** The map is painted from the real baked 3D geometry (roofs, roads, trees, beaches), a few chunks at a time so the game never stalls. Until it is ready the plain terrain map is shown. */
let topDown:HTMLCanvasElement|null=null,topDownBusy=false;
/** The Westbrook village copy and the Eastfield city copy are painted the same way, each on its own (half-resolution) image. */
const CLONE_BOXES=[{x0:-3330,z0:-1330,x1:-1830,z1:130},{x0:3540,z0:-820,x1:5780,z1:1200}];
let cloneImgs:{c:HTMLCanvasElement;x0:number;z0:number;x1:number;z1:number}[]=[];
const topDownWaiters=new Set<()=>void>();
function ensureTopDown(onReady:()=>void){
 if(topDown){return;}
 topDownWaiters.add(onReady);
 if(topDownBusy||typeof document==="undefined")return;
 topDownBusy=true;
 window.setTimeout(function wait(){
  if(!michaelGeoReady()){window.setTimeout(wait,400);return;}
  try{
   const chunks=buildMichaelCityGeo().filter(c=>!c.key.startsWith("R")),T=createTopDown(MX0,MZ0,MX1,MZ1,1),CT=CLONE_BOXES.map(b=>createTopDown(b.x0,b.z0,b.x1,b.z1,.5));let i=0;
   const step=()=>{
    const t0=performance.now();
    while(i<chunks.length&&performance.now()-t0<12){const ch=chunks[i++]!;T.addChunk(ch);for(const q of CT)q.addChunk(ch);}
    if(i<chunks.length){window.setTimeout(step,0);return;}
    const img=T.finish(),c=document.createElement("canvas");c.width=img.w;c.height=img.h;
    const g=c.getContext("2d");if(g){const id=g.createImageData(img.w,img.h);id.data.set(img.data);g.putImageData(id,0,0);topDown=c;}
    cloneImgs=CT.map((q,n)=>{const im=q.finish(),cc=document.createElement("canvas");cc.width=im.w;cc.height=im.h;const gg=cc.getContext("2d");if(gg){const id=gg.createImageData(im.w,im.h);id.data.set(im.data);gg.putImageData(id,0,0);}return {c:cc,...CLONE_BOXES[n]!};});
    topDownBusy=false;topDownWaiters.forEach(f=>f());topDownWaiters.clear();
   };
   step();
  }catch{topDownBusy=false;}
 },60);
}
let michaelTerrainCanvas:HTMLCanvasElement|null=null;
/** Whole Oasis City map incl. the two islands: x -240..620, z -270..480. */
const MX0=-820,MX1=1800,MZ0=-1520,MZ1=820;
function michaelTerrainImage(){
 if(michaelTerrainCanvas)return michaelTerrainCanvas;
 if(typeof document==="undefined")return null;
 const k=1,c=document.createElement("canvas");c.width=(MX1-MX0)*k;c.height=(MZ1-MZ0)*k;const g=c.getContext("2d");if(!g)return null;
 g.fillStyle="#9fcbe3";g.fillRect(0,0,c.width,c.height);
 const col=["","#83b96f","#ead6a1","#9d9b92"];
 // city: sample the terrain classes (the grid itself is smaller than the map now)
 for(let z=MZ0;z<MZ1;z+=2)for(let x=MX0;x<MX1;x+=2){
  const t=michaelTerrain(x+1,z+1);if(!t)continue;
  let f=col[t]??"";
  if((x>240||z>262)&&z>-290){const h=islandHeight(x+1,z+1)??0;f=t===2?"#ead6a1":h>46?"#f1f4f6":h>30?"#a39b90":h>16?"#7d8a63":h>5?"#5e9a52":"#83b96f";}
  g.fillStyle=f;g.fillRect((x-MX0)*k,(z-MZ0)*k,2*k+.5,2*k+.5);
 }
 michaelTerrainCanvas=c;return c;
}

export type RideMode="danfo"|"uber"|"indrive"|"suv"|"bike";
const MODES:{id:RideMode;label:string;icon:typeof Bus;note:string}[]=[
  {id:"danfo",label:"Danfo",icon:Bus,note:"₦300 · cheapest"},
  {id:"bike",label:"Bike",icon:Bike,note:"₦1,000 · okada"},
  {id:"uber",label:"Uber",icon:CarFront,note:"₦2,500"},
  {id:"indrive",label:"InDrive",icon:CarFront,note:"₦2,500 · quick"},
  {id:"suv",label:"SUV",icon:CarFront,note:"₦10,000 · premium"},
];
const ROAD_COL:Record<string,[string,number]>={arterial:["#f8f3e6",3.4],flyover:["#ffd98a",3.6],street:["#ffffff",2.2],dirt:["#d9c9a3",1.4]};

/** Terrain painted once at 4 world units per pixel and reused by every draw. */
let terrainCache:HTMLCanvasElement|null=null;
function terrainImage(){
  if(terrainCache||typeof document==="undefined")return terrainCache;
  const n=125,c=document.createElement("canvas");c.width=n;c.height=n;
  const g=c.getContext("2d");if(!g)return null;
  const img=g.createImageData(n,n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=-WORLD.half+(i+.5)*(WORLD.half*2/n),z=-WORLD.half+(j+.5)*(WORLD.half*2/n);
    const h=terrainHeight(x,z),k=(j*n+i)*4;
    let r:number,gg:number,b:number;
    if(h<WATER_Y){const d=Math.min(1,(WATER_Y-h)/4);r=150-d*40;gg=200-d*40;b=225-d*20;}
    else if(h<.5){r=232;gg=222;b=186;}                                  // beach sand
    else{const t=Math.min(1,h/14);r=170-t*45;gg=205-t*50;b=150-t*40;}   // grass to hill
    img.data[k]=r;img.data[k+1]=gg;img.data[k+2]=b;img.data[k+3]=255;
  }
  g.putImageData(img,0,0);terrainCache=c;return c;
}

type View={cx:number;cz:number;scale:number};
function draw(c:HTMLCanvasElement,v:View,pins:{l:Location;p:[number,number]}[],currentId:string|null,selectedId:string|null,showPlayer:boolean,heading:boolean,cityId:string){
  const g=c.getContext("2d");if(!g)return;
  const w=c.width,h=c.height,dpr=c.width/(c.clientWidth||c.width);
  g.save();g.clearRect(0,0,w,h);g.fillStyle="#9fcbe3";g.fillRect(0,0,w,h);
  const rot=heading?playerPos.yaw+Math.PI:0;                     // the small map turns so "up" is where you face
  g.translate(w/2,h/2);if(heading)g.rotate(rot);
  const S=v.scale*dpr,X=(x:number)=>(x-v.cx)*S,Z=(z:number)=>(z-v.cz)*S;
  g.lineCap="round";g.lineJoin="round";
  const michael=cityId==="michael_city";
  if(michael){
    const real=topDown;
    const ml=mainlandMap();if(ml){g.imageSmoothingEnabled=true;g.drawImage(ml,X(REG.x0),Z(REG.z0),(REG.x1-REG.x0)*S,(REG.z1-REG.z0)*S);}
    const t=real??michaelTerrainImage();
    if(t){g.imageSmoothingEnabled=true;g.drawImage(t,X(MX0),Z(MZ0),(MX1-MX0)*S,(MZ1-MZ0)*S);}
    if(real)for(const q of cloneImgs){g.imageSmoothingEnabled=true;g.drawImage(q.c,X(q.x0),Z(q.z0),(q.x1-q.x0)*S,(q.z1-q.z0)*S);}
    if(!real)for(const road of MICHAEL_ROADS){
      const pts=road.points.map(([mx,my])=>michaelWorldPoint(mx,my));
      for(const pass of [0,1]){
        g.strokeStyle=pass===0?"rgba(49,55,56,.72)":road.kind==="highway"?"#4d5357":road.kind==="bridge"?"#b8a47d":"#777d7e";
        const wd=road.kind==="highway"?10.5:road.kind==="bridge"?8.4:road.kind==="arterial"?8.4:6.4;
        g.lineWidth=Math.max(1,(wd+(pass===0?1.6:0))*S);
        g.beginPath();pts.forEach(([x,z],i)=>i?g.lineTo(X(x),Z(z)):g.moveTo(X(x),Z(z)));g.stroke();
      }
    }
    if(cityId==="michael_city")for(const pts of editorBridgePaths())for(const pass of [0,1]){g.strokeStyle=pass===0?"rgba(49,55,56,.72)":"#b8a47d";g.lineWidth=Math.max(1,(pass===0?10:8.4)*S);g.lineJoin="round";g.beginPath();pts.forEach(([x,z],i)=>i?g.lineTo(X(x),Z(z)):g.moveTo(X(x),Z(z)));g.stroke();}
    if(!real){for(const h of michaelEstateHomes()){g.fillStyle="rgba(190,140,110,.55)";g.fillRect(X(h.x0),Z(h.z0),(h.x1-h.x0)*S,(h.z1-h.z0)*S);g.fillStyle="#b5694f";g.fillRect(X(h.x-4),Z(h.z-4),8*S,8*S);}
    for(const h of michaelStarterHomes()){g.fillStyle="#4f9d86";g.fillRect(X(h.x-h.w/2),Z(h.z-h.w/2),h.w*S,h.w*S);}}
    g.font=`${Math.round(9*dpr)}px system-ui,sans-serif`;g.textAlign="center";
    for(const lm of [...MICHAEL_LANDMARKS,...VILLAGE_LANDMARKS,...WESTBROOK_LANDMARKS,...EF_LANDMARKS]){
      if(!real){g.fillStyle="rgba(40,60,55,.24)";g.beginPath();g.arc(X(lm.cx),Z(lm.cz),Math.max(5*dpr,Math.min(lm.slotW,lm.slotD)*.45*S),0,Math.PI*2);g.fill();}
      if(v.scale>.75){g.lineWidth=3*dpr;g.strokeStyle="rgba(255,255,255,.85)";g.fillStyle="#12302a";const lab=(x:number,y:number)=>{g.strokeText(lm.name,x,y);g.fillText(lm.name,x,y);};if(heading){g.save();g.translate(X(lm.cx),Z(lm.cz));g.rotate(-rot);lab(0,3*dpr);g.restore();}else lab(X(lm.cx),Z(lm.cz)+3*dpr);}
    }
  }else{
    const t=terrainImage();if(t){g.imageSmoothingEnabled=true;g.drawImage(t,X(-WORLD.half),Z(-WORLD.half),WORLD.half*2*S,WORLD.half*2*S);}
    for(const pass of [0,1])for(const e of EDGES){const[col,wd]=ROAD_COL[e.kind]??ROAD_COL["street"]!;g.strokeStyle=pass===0?"rgba(70,80,80,.55)":col;g.lineWidth=Math.max(1,(wd+(pass===0?1.6:0))*Math.min(1.6,Math.max(.55,v.scale/1.3))*dpr*.9);g.beginPath();e.pts.forEach((p,i)=>i?g.lineTo(X(p[0]),Z(p[1])):g.moveTo(X(p[0]),Z(p[1])));g.stroke();}
    g.font=`${Math.round(10*dpr)}px system-ui,sans-serif`;g.textAlign="center";
    for(const lm of LANDMARKS){g.fillStyle="rgba(40,60,55,.28)";g.beginPath();g.arc(X(lm.x),Z(lm.z),lm.r*S*.55,0,7);g.fill();if(v.scale>.9){g.fillStyle="#1d3935";if(heading){g.save();g.translate(X(lm.x),Z(lm.z));g.rotate(-rot);g.fillText(lm.name.replace("Oasis ",""),0,3*dpr);g.restore();}else g.fillText(lm.name.replace("Oasis ",""),X(lm.x),Z(lm.z)+3*dpr);}}
  }
  if(michael)drawRegionOverlay(g,X,Z,S,dpr,rot,heading,v.scale);
  for(const{l,p}of pins){
    const id=String(l.id),sel=id===selectedId,cur=id===currentId;
    g.fillStyle=sel?"#e2574c":cur?"#2b7de9":"#1d3935";g.strokeStyle="#fff";g.lineWidth=2*dpr;
    g.beginPath();g.arc(X(p[0]),Z(p[1]),(sel?6.5:4)*dpr,0,7);g.fill();g.stroke();
  }
  const nv=getNav();
  if(nv&&(nv.city===cityId||(cityId!=="michael_city"&&nv.city!=="michael_city"))&&nv.route.length>1){
    for(const pass of [0,1]){g.strokeStyle=pass===0?"rgba(40,30,0,.85)":"#ffd21f";g.lineWidth=(pass===0?5.2:3.2)*dpr;g.beginPath();nv.route.forEach(([x,z],i)=>i?g.lineTo(X(x),Z(z)):g.moveTo(X(x),Z(z)));g.stroke();}
    const dx=X(nv.x),dz=Z(nv.z),r=8*dpr;
    g.fillStyle="#ffd21f";g.strokeStyle="#1b1500";g.lineWidth=2*dpr;g.beginPath();g.moveTo(dx,dz-r);g.lineTo(dx+r,dz);g.lineTo(dx,dz+r);g.lineTo(dx-r,dz);g.closePath();g.fill();g.stroke();
  }
  g.restore();
  if(showPlayer){
    const px=heading?w/2:w/2+(playerPos.x-v.cx)*S,pz=heading?h/2:h/2+(playerPos.z-v.cz)*S;
    g.save();g.translate(px,pz);g.rotate(heading?0:playerPos.yaw+Math.PI);
    g.fillStyle="#2b7de9";g.strokeStyle="#fff";g.lineWidth=2.4*dpr;
    g.beginPath();g.moveTo(0,-9*dpr);g.lineTo(6.5*dpr,7*dpr);g.lineTo(0,3.5*dpr);g.lineTo(-6.5*dpr,7*dpr);g.closePath();g.fill();g.stroke();
    g.restore();
  }
}

function fmtEta(s:number){const m=Math.max(1,Math.round(s/60*10)/10);return s<60?`${Math.round(s)}s`:`${m<10?m.toFixed(1).replace(".0",""):Math.round(m)} min`;}

import { teleportTo, useGameAdmin } from "@/lib/adminTools";
export function MiniMap({locations,currentId,selectedId,busy,rideMode,onRideMode,onSelect,onBook,embedded}:{
  locations:Location[];currentId:string|null;selectedId:string|null;busy:boolean;rideMode:RideMode;
  onRideMode:(m:RideMode)=>void;onSelect:(l:Location)=>void;onBook:(l:Location,m:RideMode)=>void;embedded?:boolean;
}){
 const isAdm=useGameAdmin();const[tapSpot,setTapSpot]=useState<[number,number]|null>(null);
  const[open,setOpen]=useState(false);
  const[query,setQuery]=useState("");
  const small=useRef<HTMLCanvasElement>(null),big=useRef<HTMLCanvasElement>(null);
  const pins=useMemo(()=>locations.map(l=>({l,p:locationPoint(l) as [number,number]})),[locations]);
  const live=useRef({pins,currentId,selectedId});
  live.current={pins,currentId,selectedId};
  const cityId=cityOfLocation(locations.find(l=>String(l.id)===String(currentId)));
  const[,bump]=useState(0);
  useEffect(()=>{if(cityId==='michael_city'){ensureTopDown(()=>bump(n=>n+1));ensureMainlandMap(()=>bump(n=>n+1));}},[cityId]);
  const[view,setView]=useState<View>({cx:0,cz:0,scale:1.6});
  const viewRef=useRef(view);viewRef.current=view;

  // little map: follows the player, a few frames a second is plenty
  useEffect(()=>{
    if(open)return;
    const c=small.current;if(!c)return;
    c.width=Math.round(c.clientWidth*Math.min(2,window.devicePixelRatio||1));c.height=c.width;
    const tick=()=>{const L=live.current;draw(c,{cx:playerPos.x,cz:playerPos.z,scale:1.5},L.pins,L.currentId,L.selectedId,true,true,cityId);};
    tick();const id=window.setInterval(tick,110);return()=>window.clearInterval(id);
  },[open,cityId]);

  // big map: whole island, pan with a drag, tap a pin to pick it
  useEffect(()=>{
    if(!open)return;
    const c=big.current;if(!c)return;
    const fit=()=>{const dpr=Math.min(2,window.devicePixelRatio||1);c.width=Math.round(c.clientWidth*dpr);c.height=Math.round(c.clientHeight*dpr);};
    fit();
    const sc=cityId==="michael_city"?Math.min(c.clientWidth/(MX1-MX0+24),c.clientHeight/(MZ1-MZ0+24)):Math.min(c.clientWidth/(WORLD.rx*2+30),c.clientHeight/(WORLD.rz*2+30));
    setView({cx:cityId==="michael_city"?(MX0+MX1)/2:0,cz:cityId==="michael_city"?(MZ0+MZ1)/2:0,scale:Math.max(.3,sc)});
    window.addEventListener("resize",fit);return()=>window.removeEventListener("resize",fit);
  },[open,cityId]);
  useEffect(()=>{
    if(!open)return;
    const c=big.current;if(!c)return;
    const L=live.current;draw(c,view,L.pins,L.currentId,L.selectedId,true,false,cityId);
  },[open,view,pins,currentId,selectedId,cityId]);
  useEffect(()=>{
    if(!open)return;
    const id=window.setInterval(()=>{const c=big.current;if(c){const L=live.current;draw(c,viewRef.current,L.pins,L.currentId,L.selectedId,true,false,cityId);}},400);
    return()=>window.clearInterval(id);
  },[open,cityId]);

  const drag=useRef<{x:number;z:number;cx:number;cz:number;moved:boolean}|null>(null);
  const toWorld=(e:RPointerEvent)=>{const c=big.current!,r=c.getBoundingClientRect(),v=viewRef.current;return[(e.clientX-r.left-r.width/2)/v.scale+v.cx,(e.clientY-r.top-r.height/2)/v.scale+v.cz] as const;};
  const zoomBy=(f:number)=>setView(v=>({...v,scale:Math.min(4,Math.max(.03,v.scale*f))}));
  const fitTo=(whole:boolean)=>{const c=big.current;if(!c)return;if(whole)setView({cx:(REG.x0+REG.x1)/2,cz:(REG.z0+REG.z1)/2,scale:Math.max(.03,Math.min(c.clientWidth/(REG.x1-REG.x0+200),c.clientHeight/(REG.z1-REG.z0+200)))});else setView({cx:(MX0+MX1)/2,cz:(MZ0+MZ1)/2,scale:Math.max(.3,Math.min(c.clientWidth/(MX1-MX0+24),c.clientHeight/(MZ1-MZ0+24)))});};

  const selected=locations.find(l=>String(l.id)===selectedId)??null;
  const shown=useMemo(()=>{const q=query.trim().toLowerCase();return locations.filter(l=>!q||String(l.name).toLowerCase().includes(q)).slice(0,40);},[locations,query]);
  const from:[number,number]=useMemo(()=>{const cur=locations.find(l=>String(l.id)===currentId);return cur?locationPoint(cur) as [number,number]:[30,30];},[locations,currentId]);
  const etas=useMemo(()=>{
    if(!selected)return null;
    const to=locationPoint(selected) as [number,number];
    try{return Object.fromEntries(MODES.map(m=>[m.id,tripSeconds(from,to,m.id)])) as Record<RideMode,number>;}catch{return null;}
  },[selected,from]);

  return <>
    <button type="button" aria-label="Open map" onClick={()=>setOpen(true)}
      className={"game-minimap absolute right-3 z-40 overflow-hidden rounded-full border-2 border-white/90 ring-2 ring-black/20 bg-[#9fcbe3] shadow-xl "+"top-[calc(.45rem+env(safe-area-inset-top))]"} style={{width:"var(--mm,156px)",height:"var(--mm,156px)"}}>
      <canvas ref={small} className="block h-full w-full"/>
      <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/55 px-2 py-0.5 text-[8px] font-black text-white">MAP · tap</span>
    </button>

    {open&&<div className="fixed inset-0 z-[140] flex flex-col bg-[#10231e] text-white">
      <div className="flex items-center gap-2 px-4 pb-1.5 pt-[calc(.4rem+env(safe-area-inset-top))]">
        <MapPin size={16} className="text-emerald-400"/><h2 className="flex-1 text-sm font-black">{cityId==="michael_city"?"OASIS CITY map":"OASIS CITY map"} · pick a destination</h2>
        <button type="button" aria-label="Close map" onClick={()=>setOpen(false)} className="rounded-full bg-white/10 p-2"><X size={18}/></button>
      </div>
      <div className="flex min-h-0 flex-1 flex-row">
      <div className="relative min-h-0 min-w-0 flex-1 touch-none">
        <canvas ref={big} className="block h-full w-full"
          onPointerDown={e=>{(e.target as HTMLElement).setPointerCapture(e.pointerId);drag.current={x:e.clientX,z:e.clientY,cx:viewRef.current.cx,cz:viewRef.current.cz,moved:false};}}
          onPointerMove={e=>{const d=drag.current;if(!d)return;const dx=e.clientX-d.x,dz=e.clientY-d.z;if(Math.abs(dx)+Math.abs(dz)>5)d.moved=true;if(d.moved)setView(v=>({...v,cx:d.cx-dx/v.scale,cz:d.cz-dz/v.scale}));}}
          onPointerUp={e=>{const d=drag.current;drag.current=null;if(!d||d.moved)return;const[x,z]=toWorld(e);let best:Location|null=null,bd=(16/viewRef.current.scale)**2;for(const{l,p}of live.current.pins){const dd=(p[0]-x)**2+(p[1]-z)**2;if(dd<bd){bd=dd;best=l;}}if(best){onSelect(best);setTapSpot(null);}else if(isAdm)setTapSpot([x,z]);}}/>
        <div className="absolute bottom-4 right-3 flex flex-col overflow-hidden rounded-full bg-white/95 text-[#1d3935] shadow-xl">
          <button type="button" aria-label="Zoom in" onClick={()=>zoomBy(1.3)} className="h-9 w-9 text-lg font-black">+</button>
          <button type="button" aria-label="Zoom out" onClick={()=>zoomBy(1/1.3)} className="h-9 w-9 border-t border-black/10 text-lg font-black">−</button>
        </div>
        {cityId==="michael_city"&&<div className="absolute bottom-4 left-3 flex gap-1.5">
          <button type="button" onClick={()=>fitTo(false)} className="rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-black text-[#1d3935] shadow-xl">City</button>
          <button type="button" onClick={()=>fitTo(true)} className="rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-black text-[#1d3935] shadow-xl">Whole map</button>
        </div>}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1 rounded-xl bg-black/50 px-3 py-2 text-[10px] font-bold">
          <span><i className="mr-1.5 inline-block h-2 w-2 rounded-full bg-[#2b7de9]"/>You / current spot</span>
          <span><i className="mr-1.5 inline-block h-2 w-2 rounded-full bg-[#e2574c]"/>Destination</span>
        </div>
      </div>

      <aside className="h-full w-[min(360px,36vw)] shrink-0 touch-pan-y overflow-y-auto overscroll-contain border-l border-black/10 bg-white px-3 pb-[calc(.75rem+env(safe-area-inset-bottom))] pt-3 text-[#162b29]">
        {selected?<>
          <div className="mb-2 flex items-start gap-2">
            <div className="min-w-0 flex-1"><h3 className="truncate text-base font-black">{selected.name}</h3><p className="line-clamp-1 text-xs text-[#1d3935]/60">{selected.description||"Tap Book to ride there."}</p></div>
          </div>
          {String(selected.id)===currentId?<p className="rounded-xl bg-emerald-50 px-3 py-3 text-center text-xs font-black text-emerald-800">You are already here.</p>:<>
            <div className="mb-2 grid grid-cols-4 gap-1.5">
              {MODES.map(m=>{const Icon=m.icon,on=rideMode===m.id;return <button key={m.id} type="button" onClick={()=>onRideMode(m.id)} className={"rounded-xl border px-1.5 py-2 text-center "+(on?"border-emerald-700 bg-emerald-800 text-white":"border-[#1d3935]/15 bg-[#edf3f1] text-[#1d3935]")}>
                <Icon size={16} className="mx-auto"/><div className="mt-0.5 text-[11px] font-black">{m.label}</div><div className="text-[9px] opacity-70">{etas?fmtEta(etas[m.id]):"—"}</div></button>;})}
            </div>
            <button type="button" disabled={busy} onClick={()=>{onBook(selected,rideMode);setOpen(false);}} className="mb-1 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1d3935] px-4 py-3 text-sm font-black text-white shadow-lg disabled:opacity-50">
              <Navigation size={16}/>{busy?"Ride in progress…":`Book ${MODES.find(m=>m.id===rideMode)?.label} to ${selected.name}`}
            </button>
            <p className="text-center text-[10px] text-[#1d3935]/50">Fare is charged when the ride is confirmed.</p>
          </>}
          {isAdm&&<button type="button" onClick={()=>{const p=locationPoint(selected);teleportTo(p[0],p[1]);setOpen(false);}} className="mt-1 w-full rounded-xl bg-amber-400 px-4 py-3 text-sm font-black text-black">🛡️ Admin: teleport to {selected.name}</button>}
          <div className="my-3 border-t border-black/10"/>
        </>:<p className="mb-2 text-xs font-bold text-[#1d3935]/60">Tap a dot on the map, or pick a place below.</p>}
        {isAdm&&tapSpot&&<button type="button" onClick={()=>{teleportTo(tapSpot[0],tapSpot[1]);setOpen(false);setTapSpot(null);}} className="mb-2 w-full rounded-xl bg-amber-400 px-4 py-3 text-sm font-black text-black">🛡️ Admin: teleport to the spot you tapped</button>}
        <label className="mb-2 flex items-center gap-2 rounded-xl bg-[#edf3f1] px-3 py-2"><Search size={15} className="text-[#1d3935]/50"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search places" className="w-full bg-transparent text-sm outline-none"/></label>
        <div className="grid grid-cols-1 gap-1.5">
          {shown.map(l=><button key={String(l.id)} type="button" onClick={()=>{onSelect(l);const p=locationPoint(l);setView(v=>({...v,cx:p[0],cz:p[1]}));}} className={"truncate rounded-lg border px-2.5 py-2 text-left text-xs font-bold "+(String(l.id)===selectedId?"border-[#e2574c] bg-[#fdecea]":"border-[#1d3935]/10 bg-white")}>{String(l.id)===currentId?"📍 ":""}{l.name}</button>)}
        </div>
      </aside>
      </div>
    </div>}
  </>;
}

/** The same painted map as the full-screen one, for the phone: drag to pan, +/- to zoom, tap a pin to choose it. */
export function PhoneRealMap({locations,currentId,selectedId,onSelect,cityId,className}:{locations:Location[];currentId:string|null;selectedId:string|null;onSelect:(l:Location)=>void;cityId:string;className?:string}){
  const ref=useRef<HTMLCanvasElement>(null);
  const pins=useMemo(()=>locations.map(l=>({l,p:locationPoint(l) as [number,number]})),[locations]);
  const[,bump]=useState(0);
  useEffect(()=>{if(cityId==="michael_city"){ensureTopDown(()=>bump(n=>n+1));ensureMainlandMap(()=>bump(n=>n+1));}},[cityId]);
  const[view,setView]=useState<View>({cx:0,cz:0,scale:.5});
  const vr=useRef(view);vr.current=view;
  useEffect(()=>{
    const c=ref.current;if(!c)return;
    const fit=()=>{const dpr=Math.min(2,window.devicePixelRatio||1);c.width=Math.round(c.clientWidth*dpr);c.height=Math.round(c.clientHeight*dpr);};
    fit();
    const sc=cityId==="michael_city"?Math.min(c.clientWidth/(MX1-MX0+24),c.clientHeight/(MZ1-MZ0+24)):Math.min(c.clientWidth/(WORLD.rx*2+30),c.clientHeight/(WORLD.rz*2+30));
    setView({cx:cityId==="michael_city"?(MX0+MX1)/2:0,cz:cityId==="michael_city"?(MZ0+MZ1)/2:0,scale:Math.max(.2,sc)});
  },[cityId]);
  useEffect(()=>{const c=ref.current;if(c)draw(c,view,pins,currentId,selectedId,true,false,cityId);},[view,pins,currentId,selectedId,cityId]);
  useEffect(()=>{const id=window.setInterval(()=>{const c=ref.current;if(c)draw(c,vr.current,pins,currentId,selectedId,true,false,cityId);},500);return()=>window.clearInterval(id);},[pins,currentId,selectedId,cityId]);
  const drag=useRef<{x:number;z:number;cx:number;cz:number;moved:boolean}|null>(null);
  const zoom=(f:number)=>setView(v=>({...v,scale:Math.min(4,Math.max(.03,v.scale*f))}));
  return <div className={"relative touch-none overflow-hidden rounded-xl bg-[#9fcbe3] "+(className??"h-64")}>
    <canvas ref={ref} className="block h-full w-full"
      onPointerDown={e=>{(e.target as HTMLElement).setPointerCapture(e.pointerId);drag.current={x:e.clientX,z:e.clientY,cx:vr.current.cx,cz:vr.current.cz,moved:false};}}
      onPointerMove={e=>{const d=drag.current;if(!d)return;const dx=e.clientX-d.x,dz=e.clientY-d.z;if(Math.abs(dx)+Math.abs(dz)>5)d.moved=true;if(d.moved)setView(v=>({...v,cx:d.cx-dx/v.scale,cz:d.cz-dz/v.scale}));}}
      onPointerUp={e=>{const d=drag.current;drag.current=null;if(!d||d.moved)return;const c=ref.current!,r=c.getBoundingClientRect(),v=vr.current,x=(e.clientX-r.left-r.width/2)/v.scale+v.cx,z=(e.clientY-r.top-r.height/2)/v.scale+v.cz;let best:Location|null=null,bd=(18/v.scale)**2;for(const{l,p}of pins){const dd=(p[0]-x)**2+(p[1]-z)**2;if(dd<bd){bd=dd;best=l;}}if(best)onSelect(best);}}/>
    <div className="absolute bottom-2 right-2 flex flex-col overflow-hidden rounded-full bg-white/95 text-[#1d3935] shadow">
      <button type="button" aria-label="Zoom in" onClick={()=>zoom(1.3)} className="h-8 w-8 text-lg font-black">+</button>
      <button type="button" aria-label="Zoom out" onClick={()=>zoom(1/1.3)} className="h-8 w-8 border-t border-black/10 text-lg font-black">−</button>
    </div>
  </div>;
}
