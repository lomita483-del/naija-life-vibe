import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Html, useAnimations, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export const DEFAULT_PLAYER_GLB="/models/characters/player.glb";
export const FEMALE_PLAYER_GLB="/models/characters/player_female.glb";
export const ANIMATIONS_GLB="/models/characters/animations.glb";
export const avatarUrlFor=(gender?:string|null)=>String(gender??"").toLowerCase()==="female"?FEMALE_PLAYER_GLB:DEFAULT_PLAYER_GLB;

export type AvatarStyle = { skin?: string; hair?: string; hairColor?: string; shirt?: string; outfit?: string };
const skinColors:Record<string,string>={deep:"#452719",dark:"#603a27",brown:"#805239",light_brown:"#b77b55",fair:"#e4b99a"};
const colorNames:Record<string,string>={black:"#171513",brown:"#68432d",dark_brown:"#3b261d",blonde:"#c69a45",red:"#8c332c",burgundy:"#572332",white:"#eee9df",blue:"#2863a4",green:"#27734a",yellow:"#d4ad36",purple:"#74469b",pink:"#d878a5"};
const aliases:Record<string,string[]>={idle:["idle","breathing","standing"],walk:["walk","walking","run"],eat:["eat","eating","chew"],sleep:["sleep","sleeping","lie"],bathe:["bathe","bath","shower"],sit:["sit","sitting"],work:["work","typing","working"]};

// Optional shared animation clips (public/models/characters/animations.glb).
// If the file is missing the avatar simply falls back to a procedural bob.
let sharedClipsPromise:Promise<THREE.AnimationClip[]>|null=null;
function loadSharedClips():Promise<THREE.AnimationClip[]>{
 if(!sharedClipsPromise){
  sharedClipsPromise=fetch(ANIMATIONS_GLB,{method:"HEAD"})
   .then(r=>{if(!r.ok)throw new Error("animations.glb not found");return new GLTFLoader().loadAsync(ANIMATIONS_GLB);})
   .then(g=>g.animations)
   .catch(()=>[] as THREE.AnimationClip[]);
 }
 return sharedClipsPromise;
}
function useSharedClips(){
 const[clips,setClips]=useState<THREE.AnimationClip[]>([]);
 useEffect(()=>{let alive=true;void loadSharedClips().then(c=>{if(alive)setClips(c);});return()=>{alive=false;};},[]);
 return clips;
}

function FallbackAvatar({name,selected,onClick,scale=1,style={}}:{name:string;selected?:boolean;onClick?:()=>void;scale?:number;style?:AvatarStyle}) {
 const ref=useRef<THREE.Group>(null);
 const skin=skinColors[style.skin??"brown"]??style.skin??"#805239";
 const shirt=colorNames[style.shirt??"blue"]??"#2863a4";
 return <group ref={ref} scale={scale} onClick={e=>{e.stopPropagation();onClick?.();}}>
  <mesh position={[0,.78,0]} castShadow><capsuleGeometry args={[.28,.78,5,9]}/><meshStandardMaterial color={shirt}/></mesh>
  <mesh position={[0,1.48,0]} castShadow><sphereGeometry args={[.22,12,10]}/><meshStandardMaterial color={skin}/></mesh>
  <mesh position={[0,1.62,0]}><sphereGeometry args={[.225,12,8,0,Math.PI*2,0,Math.PI*.48]}/><meshStandardMaterial color={colorNames[style.hairColor??"black"]??"#171513"}/></mesh>
  {name&&<Html position={[0,2,0]} center distanceFactor={12} style={{pointerEvents:"none"}}><span className="whitespace-nowrap rounded-full border border-white/25 bg-[#101a15]/90 px-2 py-1 text-[10px] font-bold text-white shadow-lg">{name}</span></Html>}
  {selected&&<mesh position={[0,.03,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.55,.62,32]}/><meshBasicMaterial color="#f4cf70"/></mesh>}
 </group>;
}

function Rig({url,style={},animation="idle",name,selected,onClick,scale=1}:{url:string;style?:AvatarStyle;animation?:string;name:string;selected?:boolean;onClick?:()=>void;scale?:number}){
 const root=useRef<THREE.Group>(null);
 const body=useRef<THREE.Group>(null);
 const procedural=useRef<string>("none");
 const gltf=useGLTF(url);
 const scene=useMemo(()=>clone(gltf.scene),[gltf.scene]);
 const sharedClips=useSharedClips();
 const clips=useMemo(()=>[...gltf.animations,...sharedClips],[gltf.animations,sharedClips]);
 const {actions,names}=useAnimations(clips,root);
 const targets=useMemo(()=>({hair:new THREE.Color(colorNames[style.hairColor??"black"]??"#171513")}),[style.hairColor]);

 // Only hair / eyebrows / beard are tinted. Skin, eyes and the outfit keep their textures.
 useEffect(()=>{scene.traverse(o=>{const mesh=o as THREE.Mesh;if(!mesh.isMesh||!mesh.material)return;const mats=(Array.isArray(mesh.material)?mesh.material:[mesh.material]).map(m=>{const c=m.clone() as THREE.MeshStandardMaterial;const n=(mesh.name+" "+c.name).toLowerCase();if(/hair|beard|eyebrow|brow/.test(n)&&c.color)c.color.copy(targets.hair);return c;});mesh.material=Array.isArray(mesh.material)?mats:mats[0];});return()=>{scene.traverse(o=>{const m=o as THREE.Mesh;if(m.isMesh&&m.material)(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>x.dispose());});};},[scene,targets]);

 useEffect(()=>{
  const find=(list:string[])=>names.find(n=>list.some(a=>n.toLowerCase().includes(a)));
  const exact=find(aliases[animation]??aliases.idle);
  const key=exact??find(aliases.idle)??names[0];
  // No clip for this state (for example "sleep"): keep the idle clip and add a gentle procedural pose.
  procedural.current=exact?"none":animation;
  Object.entries(actions).forEach(([n,a])=>{if(n===key)a?.reset().fadeIn(.2).play();else a?.fadeOut(.18);});
  return()=>{Object.values(actions).forEach(a=>a?.fadeOut(.1));};
 },[actions,names,animation]);

 useFrame(({clock},dt)=>{
  const g=body.current;if(!g)return;
  const t=clock.elapsedTime,mode=procedural.current;
  let y=0,rx=0,rz=0;
  if(mode==="idle"){y=Math.sin(t*1.6)*.015;}
  else if(mode==="walk"){y=Math.abs(Math.sin(t*8))*.06;rz=Math.sin(t*8)*.04;}
  else if(mode==="eat"||mode==="work"||mode==="bathe"){rx=.12+Math.sin(t*4)*.05;}
  else if(mode==="sit"){y=-.35;}
  else if(mode==="sleep"){y=.22;rx=-Math.PI/2;}
  g.position.y=THREE.MathUtils.damp(g.position.y,y,8,dt);
  g.rotation.x=THREE.MathUtils.damp(g.rotation.x,rx,6,dt);
  g.rotation.z=THREE.MathUtils.damp(g.rotation.z,rz,10,dt);
 });

 return <group ref={root} scale={scale} onClick={e=>{e.stopPropagation();onClick?.();}}><group ref={body}><primitive object={scene}/></group>{name&&<Html position={[0,2.05,0]} center distanceFactor={12} style={{pointerEvents:"none"}}><span className="whitespace-nowrap rounded-full border border-white/25 bg-[#101a15]/90 px-2 py-1 text-[10px] font-bold text-white shadow-lg">{name}</span></Html>}{selected&&<mesh position={[0,.03,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.55,.62,32]}/><meshBasicMaterial color="#f4cf70"/></mesh>}</group>;
}
class AvatarLoadBoundary extends Component<{children:ReactNode;fallback:ReactNode},{failed:boolean}> {
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 componentDidCatch(error:Error){console.warn("Player GLB unavailable; using fallback avatar until player.glb is uploaded.",error);}
 render(){return this.state.failed?this.props.fallback:this.props.children;}
}
export function PlayerAvatar3D(props:Parameters<typeof Rig>[0]){
 const fallback=<FallbackAvatar name={props.name} selected={props.selected} onClick={props.onClick} scale={props.scale} style={props.style}/>;
 return <AvatarLoadBoundary fallback={fallback}><Suspense fallback={fallback}><Rig {...props}/></Suspense></AvatarLoadBoundary>;
}
