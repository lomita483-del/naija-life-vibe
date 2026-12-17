import { describe, expect, it } from "vitest";
import { nearestOnPoly } from "./geom";
import { EDGES, FILLERS, PLOTS, anchorFor, buildRidePath, layoutLocations, terrainHeight } from "./worldData";
import { makeTraffic } from "./traffic";
import { buildWorldGeo } from "./geo";

const NAMES=["National Stadium","Airport","Refinery","Train Station","Motor Park","Filling Station","Balogun Market","Beach","Hospital","School","Church","Bank","Office","Hotel"];
const locs=NAMES.map((name,i)=>({id:"x"+String(i).padStart(2,"0"),name,map_x:5+i*6,map_y:12+(i*17)%80,city_id:"oasis"}));

describe("open world",()=>{
 it("has no building on a road or pavement and none off dry level ground",()=>{
  for(const b of [...PLOTS,...FILLERS]){
   for(const e of EDGES)expect(nearestOnPoly(e.poly,b.x,b.z).d).toBeGreaterThan(e.width/2+.5);
  }
  expect([...PLOTS,...FILLERS].filter(b=>terrainHeight(b.x,b.z)<-.05).length).toBe(0);
 });
 it("can ride between every pair of locations",()=>{
  layoutLocations(locs);
  const a=locs.map(l=>anchorFor(l));
  for(const p of a)for(const q of a)if(p!==q)expect(buildRidePath(p,q)).not.toBeNull();
 });
 it("fails closed for city anchors outside the legacy road graph",()=>{
  const city=[
   {id:"mc-a",name:"Airport",map_x:48,map_y:12,city_id:"michael_city"},
   {id:"mc-b",name:"Seaport",map_x:72,map_y:84,city_id:"michael_city"},
  ];
  layoutLocations(city);
  expect(buildRidePath(anchorFor(city[0]!),anchorFor(city[1]!))).toBeNull();
 });
 it("keeps traffic moving without NaN",()=>{
  const t=makeTraffic(30);let time=0;
  for(let i=0;i<3000;i++){t.step(.1,time);time+=.1;}
  for(const c of t.cars){const p=t.pose(c);expect(Number.isFinite(p.x+p.y+p.z+p.yaw)).toBe(true);}
 });
 it("builds finite geometry in chunks",()=>{
  const chunks=buildWorldGeo();
  expect(chunks.length).toBeGreaterThan(10);
  for(const c of chunks)for(const v of c.pos)expect(Number.isFinite(v)).toBe(true);
 },30000);
});
