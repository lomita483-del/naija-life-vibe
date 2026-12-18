// Shared graphics policy for the city and home scenes.
// Auto mode considers the actual device capability instead of treating every phone as low-end.
export type GraphicsTier = "low" | "balanced" | "high";
export type GraphicsProfile = { tier: GraphicsTier; dpr: [number, number]; antialias: boolean; shadows: boolean };

function readSettings(){
 if(typeof window==="undefined")return {mode:"auto",manual:"",saver:false};
 try{
  let mode="auto";
  try{mode=String(JSON.parse(window.localStorage.getItem("phoneSettings")||"{}").graphics||"auto").toLowerCase();}catch{/* use auto */}
  const manual=(window.localStorage.getItem("graphicsQuality")||window.localStorage.getItem("graphics_quality")||"").toLowerCase();
  const saver=["on","true"].includes((window.localStorage.getItem("dataSaver")||window.localStorage.getItem("data_saver")||"").toLowerCase());
  return {mode,manual,saver};
 }catch{return {mode:"auto",manual:"",saver:false};}
}

export function getGraphicsProfile(): GraphicsProfile {
 const {mode,manual,saver}=readSettings();
 if(mode==="high"||manual==="high")return {tier:"high",dpr:[1.1,1.35],antialias:true,shadows:true};
 if(mode==="low"||mode==="lite"||manual==="low"||manual==="lite"||saver)return {tier:"low",dpr:[.85,1],antialias:false,shadows:false};
 if(typeof window==="undefined")return {tier:"balanced",dpr:[1,1.2],antialias:true,shadows:false};
 const phone=!!window.matchMedia?.("(pointer: coarse)").matches&&Math.min(window.innerWidth,window.innerHeight)<900;
 const cores=Number(navigator.hardwareConcurrency||0);
 const memory=Number((navigator as Navigator&{deviceMemory?:number}).deviceMemory||0);
 // Modern 8-core phones with 6GB+ RAM should not be forced into low-quality rendering.
 const capable=cores>=8&&(memory===0||memory>=6);
 if(phone&&!capable)return {tier:"low",dpr:[.85,1],antialias:false,shadows:false};
 return {tier:"balanced",dpr:[1,1.2],antialias:true,shadows:!phone||capable};
}

export function isLiteGraphics():boolean{return getGraphicsProfile().tier==="low";}
