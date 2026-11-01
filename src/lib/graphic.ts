// Shared "Lite graphics" switch. Reads the same localStorage keys the Settings screen uses.
export function isLiteGraphics():boolean{
 if(typeof window==="undefined")return false;
 try{
  const v=(window.localStorage.getItem("graphicsQuality")||window.localStorage.getItem("graphics_quality")||"").toLowerCase();
  if(v==="lite"||v==="low")return true;
  const saver=(window.localStorage.getItem("dataSaver")||window.localStorage.getItem("data_saver")||"").toLowerCase();
  return saver==="on"||saver==="true";
 }catch{return false;}
}
