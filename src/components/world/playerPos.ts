// Where the player is right now (written by the 3D scene every frame, read by the minimap and the phone).
export const playerPos={x:30,y:0,z:30,yaw:0,inCar:false,camYaw:0,stand:null as null|((x:number,z:number,pad:number)=>boolean),city:"michael_city",fp:false,rideWith:null as null|string,teleport:null as null|[number,number],eagle:0,boost:{fly:false,levitate:false,speed:1}};
export type MoveInput={fwd:number;turn:number;run:boolean};
/** Joystick / keyboard input, written by the UI and read by the 3D scene. */
export const moveInput:MoveInput={fwd:0,turn:0,run:false};

/** Camera orbit around the player: drag the screen to look around; yaw/pitch are offsets from the default follow position. */
export const camOrbit={yaw:0,pitch:0,zoom:1,dragging:false,moved:false};
export function resetOrbit(){camOrbit.yaw=0;camOrbit.pitch=0;camOrbit.zoom=1;}

/**
 * Drag with one finger/mouse to orbit the camera around the character, pinch or wheel to zoom.
 * `moved` stays true after a drag so click handlers can ignore the click that follows it.
 */
/** Set while an admin drags an editor pin so the camera does not orbit at the same time. */
export const orbitLock={on:false};
export function attachOrbitDrag(el:HTMLElement,o:{yaw:number;pitch:number;zoom:number;dragging:boolean;moved:boolean},opts:{minPitch?:number;maxPitch?:number;minZoom?:number;maxZoom?:number}={}){
 const pts=new Map<number,{x:number;y:number}>();
 const prevTA=el.style.touchAction;el.style.touchAction="none";   // stops the browser taking over the drag as a page scroll (which cancelled turning on phones)
 let startX=0,startY=0,pinch=0;
 const minP=opts.minPitch??-.25,maxP=opts.maxPitch??.9,minZ=opts.minZoom??.55,maxZ=opts.maxZoom??1.9;
 const down=(e:PointerEvent)=>{try{el.setPointerCapture(e.pointerId);}catch{/* not capturable */}pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pts.size===1){startX=e.clientX;startY=e.clientY;o.moved=false;}if(pts.size===2){const [a,b]=[...pts.values()];pinch=Math.hypot(a!.x-b!.x,a!.y-b!.y);}};
 const move=(e:PointerEvent)=>{
  if(orbitLock.on)return;
  const p=pts.get(e.pointerId);if(!p)return;
  const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(pts.size===2){const [a,b]=[...pts.values()];const d=Math.hypot(a!.x-b!.x,a!.y-b!.y);if(pinch>0)o.zoom=Math.max(minZ,Math.min(maxZ,o.zoom*(pinch/d)));pinch=d;o.moved=true;return;}
  if(!o.moved&&Math.hypot(e.clientX-startX,e.clientY-startY)<8)return;
  o.moved=true;o.dragging=true;
  o.yaw-=dx*.009;o.pitch=Math.max(minP,Math.min(maxP,o.pitch+dy*.005));
 };
 const up=(e:PointerEvent)=>{pts.delete(e.pointerId);if(pts.size===0)o.dragging=false;pinch=0;};
 const wheel=(e:WheelEvent)=>{e.preventDefault();o.zoom=Math.max(minZ,Math.min(maxZ,o.zoom*(1+Math.sign(e.deltaY)*.08)));};
 el.addEventListener("pointerdown",down);el.addEventListener("pointermove",move);el.addEventListener("pointerup",up);el.addEventListener("pointercancel",up);el.addEventListener("lostpointercapture",up);const reset=()=>{pts.clear();o.dragging=false;pinch=0;};window.addEventListener("blur",reset);el.addEventListener("wheel",wheel,{passive:false});
 return()=>{el.style.touchAction=prevTA;el.removeEventListener("pointerdown",down);el.removeEventListener("pointermove",move);el.removeEventListener("pointerup",up);el.removeEventListener("pointercancel",up);el.removeEventListener("lostpointercapture",up);window.removeEventListener("blur",reset);el.removeEventListener("wheel",wheel);};
}

/** Third-person camera distance multiplier chosen in Settings (phone app). */
export const camPref={dist:.8,first:false};
