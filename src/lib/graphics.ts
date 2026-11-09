// Shared "Lite graphics" switch. Reads the same localStorage keys the Settings screen uses.
export function isLiteGraphics():boolean{
 if(typeof window==="undefined")return false;
 try{
  let mode="auto";try{mode=String(JSON.parse(window.localStorage.getItem("phoneSettings")||"{}").graphics||"auto");}catch{/* ignore */}
  if(mode==="high")return false;
  if(mode==="auto"){const phone=window.matchMedia?.("(pointer: coarse)").matches&&Math.min(window.innerWidth,window.innerHeight)<820;if(phone)return true;}
  const v=(window.localStorage.getItem("graphicsQuality")||window.localStorage.getItem("graphics_quality")||"").toLowerCase();
  if(v==="lite"||v==="low")return true;
  const saver=(window.localStorage.getItem("dataSaver")||window.localStorage.getItem("data_saver")||"").toLowerCase();
  return saver==="on"||saver==="true";
 }catch{return false;}
}
