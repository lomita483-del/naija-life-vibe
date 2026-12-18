import { ActorScaleCtx } from "@/lib/worldScale";
import { Component, Suspense, useContext, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { Html, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { garmentMaterial, getGarmentGeometry, resolveGarments } from "@/lib/garments";
import type { Worn } from "@/lib/clothing";
import { FPS, armsDownPose, getRetargetRig, loadUal, skeletonBones, type UalSource } from "@/lib/retarget";
import { levelFor } from "@/lib/hudLevel";

export const DEFAULT_PLAYER_GLB="/models/characters/player.glb";
export const FEMALE_PLAYER_GLB="/models/characters/player_female.glb";
export const ANIMATIONS_GLB="/models/characters/animations.glb";
export const avatarUrlFor=(gender?:string|null)=>["female","woman"].includes(String(gender??"").toLowerCase())?FEMALE_PLAYER_GLB:DEFAULT_PLAYER_GLB;

/** World units the "walk" clip covers per second at timeScale 1. Walk speed is synced to this so feet do not slide. */
export const WALK_BASE_SPEED=1.4;
export const ANIMATIONS_UAL_GLB="/models/characters/animations_ual.glb";
export const ANIMATIONS_UAL2_GLB="/models/characters/animations_ual2.glb";
export const HAIR_GLB="/models/characters/hair_pack.glb";
/** Hair meshes (Quaternius hair kit) per hairstyle name. Several game styles share a mesh. */
const HAIR_PARTS:Record<string,{m:string[];f:string[]}>={
 short:{m:["parted"],f:["buzzed_f"]},low_cut:{m:["buzzed"],f:["buzzed_f"]},fade:{m:["buzzed"],f:["buzzed_f"]},buzzed:{m:["buzzed"],f:["buzzed_f"]},parted:{m:["parted"],f:["parted"]},
 afro:{m:["buns"],f:["buns"]},bun:{m:["buns"],f:["buns"]},buns:{m:["buns"],f:["buns"]},
 long:{m:["long"],f:["long"]},braids:{m:["long"],f:["long"]},locs:{m:["long"],f:["long"]},ponytail:{m:["long"],f:["long"]},
 beard:{m:["buzzed","beard"],f:["buzzed_f"]},bald:{m:[],f:[]}};
const skinTextures=new Map<string,Promise<THREE.Texture|null>>();
function loadSkinTexture(female:boolean):Promise<THREE.Texture|null>{
 const url=`/models/characters/skin/${female?"female":"male"}_light.jpg`;
 if(!skinTextures.has(url))skinTextures.set(url,new THREE.TextureLoader().loadAsync(url).then(t=>{t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}).catch(()=>null));
 return skinTextures.get(url)!;
}
/** Universal Animation Library clips (prefixed UAL_ on load) used for each game animation state. */
const UAL_PREF:Record<string,string>={eat:"Consume",phone:"Idle_TalkingPhone_Loop",foldArms:"Idle_FoldArms_Loop",chop:"TreeChopping_Loop",harvest:"Farm_Harvest",plant:"Farm_PlantSeed",water:"Farm_Watering",carry:"Walk_Carry_Loop",yes:"Yes",idle:"Idle_Loop",walk:"Walk_Loop",run:"Jog_Fwd_Loop",sprint:"Sprint_Loop",sit:"Sitting_Idle_Loop",talk:"Idle_Talking_Loop",dance:"Dance_Loop",drive:"Driving_Loop",interact:"Interact",pickup:"PickUp_Table",punch:"Punch_Cross",jab:"Punch_Jab",hit:"Hit_Chest",die:"Death01",crouch:"Crouch_Idle_Loop",sneak:"Crouch_Fwd_Loop",jump:"Jump_Loop",push:"Push_Loop",fix:"Fixing_Kneeling",roll:"Roll",sitTalk:"Sitting_Talking_Loop",formal:"Walk_Formal_Loop",work:"Interact"};

export type AvatarStyle = { skin?: string; hair?: string; hairColor?: string; shirt?: string; outfit?: string; face?: string; build?: string };
const skinColors:Record<string,string>={deep:"#452719",dark:"#603a27",brown:"#805239",light_brown:"#b77b55",fair:"#e4b99a"};
const colorNames:Record<string,string>={black:"#171513",brown:"#68432d",dark_brown:"#3b261d",blonde:"#c69a45",red:"#8c332c",burgundy:"#572332",grey:"#8d8d90",auburn:"#7a3a22",platinum:"#d9d3bf",white:"#eee9df",blue:"#2863a4",green:"#27734a",yellow:"#d4ad36",purple:"#74469b",pink:"#d878a5"};
const aliases:Record<string,string[]>={idle:["idle","breathing","standing"],walk:["walk","walking","run"],eat:["eat","eating","chew"],sleep:["sleep","sleeping","lie"],bathe:["bathe","bath","shower"],sit:["sit","sitting"],work:["work","typing","working"],dance:["dance","dancing","party"],exercise:["exercise","workout","pushup","lifting","gym"],football:["football","soccer","dribble","kick","running","run"]};

// Shared animation clips (public/models/characters/animations.glb).
// If the file cannot be loaded the avatar falls back to a simple procedural bob.
let sharedClipsPromise:Promise<THREE.AnimationClip[]>|null=null;
function loadSharedClips():Promise<THREE.AnimationClip[]>{
 if(!sharedClipsPromise){
  const own=new GLTFLoader().loadAsync(ANIMATIONS_GLB).then(g=>g.animations).catch(error=>{console.warn("Shared avatar animations could not be loaded.",error);return [] as THREE.AnimationClip[];});
  const ual=new GLTFLoader().loadAsync(ANIMATIONS_UAL_GLB).then(g=>g.animations.map(c=>{c.name="UAL_"+c.name;return c;})).catch(error=>{console.warn("UAL animations could not be loaded.",error);return [] as THREE.AnimationClip[];});
  const ual2=new GLTFLoader().loadAsync(ANIMATIONS_UAL2_GLB).then(g=>g.animations.map(c=>{c.name="UAL_"+c.name;return c;})).catch(()=>[] as THREE.AnimationClip[]);
  sharedClipsPromise=Promise.all([own,ual,ual2]).then(([a,b,c])=>[...a,...b,...c]);
 }
 return sharedClipsPromise;
}
function useSharedClips(){
 const[clips,setClips]=useState<THREE.AnimationClip[]>([]);
 useEffect(()=>{let alive=true;void loadSharedClips().then(c=>{if(alive)setClips(c);});return()=>{alive=false;};},[]);
 return clips;
}

/**
 * Name tag over a player's head: a small circle with their level, their name next to it, and a thin health bar
 * underneath. No panel behind it, light type, and it sits just above the head instead of floating high over it.
 * It is drawn for the local player and for every other player (their level and health arrive over the live world).
 */
const NAME_Y=2.0;          // height of the tag above the feet, in character units (the head top is about 1.8)
const NAME_FACTOR=3.0;     // smaller = a smaller tag on screen
function PlayerNameplate({name,health}:{name:string;health?:number;energy?:number}) {
 const hp=THREE.MathUtils.clamp(Number(health??100),0,100);
 const hc=hp>50?"#35d07f":hp>25?"#f4b942":"#ef5350";
 const lv=levelFor(name);
 const shadow="0 1px 2px rgba(0,0,0,.95),0 0 5px rgba(0,0,0,.7)";
 // no depth-occlusion raycast (it was costing a raycast per tag per frame)
 return <Html position={[0,NAME_Y,0]} center distanceFactor={NAME_FACTOR} zIndexRange={[5,0]} style={{pointerEvents:"none"}}>
  <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:2,whiteSpace:"nowrap",fontFamily:"inherit",color:"#fff",textShadow:shadow}}>
   <div style={{display:"flex",alignItems:"center",gap:4}}>
    {lv!==null&&<span style={{boxSizing:"border-box",minWidth:15,height:15,padding:"0 3px",borderRadius:999,background:"rgba(8,20,16,.78)",border:"1px solid rgba(255,214,120,.9)",color:"#ffe08a",fontSize:8,fontWeight:600,lineHeight:"13px",textAlign:"center",textShadow:"none"}}>{lv}</span>}
    <span style={{fontSize:9,fontWeight:500,lineHeight:"11px",letterSpacing:.2,overflow:"hidden",textOverflow:"ellipsis",maxWidth:96}}>{name}</span>
   </div>
   <div style={{width:52,height:3,borderRadius:3,overflow:"hidden",background:"rgba(0,0,0,.5)",boxShadow:"0 0 0 .5px rgba(255,255,255,.28)"}}><div style={{height:"100%",width:hp+"%",background:hc,borderRadius:3}}/></div>
  </div>
 </Html>;
}
/** Global character size: slightly smaller so people read as people next to buildings, cars and doors. */
const AVATAR_SIZE=.94;
function FallbackAvatar({name,selected,onClick,scale:scale0=1,style={},gender,health,energy}:{name:string;selected?:boolean;onClick?:()=>void;scale?:number;style?:AvatarStyle;gender?:string;health?:number;energy?:number}) {
 const ref=useRef<THREE.Group>(null),ak=useContext(ActorScaleCtx);
 const skin=skinColors[style.skin??"brown"]??style.skin??"#805239";
 const shirt=colorNames[style.shirt??"blue"]??"#2863a4";
 const hairStyle=style.hair??"short";
 return <group ref={ref} scale={scale0*ak*AVATAR_SIZE} onClick={e=>{e.stopPropagation();onClick?.();}}>
  <mesh position={[0,.78,0]} castShadow><capsuleGeometry args={[.28,.78,5,9]}/><meshStandardMaterial color={shirt}/></mesh>
  <mesh position={[0,1.48,0]} castShadow><sphereGeometry args={[.22,12,10]}/><meshStandardMaterial color={skin}/></mesh>
  <mesh position={[0,1.62,0]} scale={hairStyle==="afro"?[1.38,1.2,1.3]:hairStyle==="fade"?[1,.72,1]:[1,1,1]}><sphereGeometry args={[.225,12,8,0,Math.PI*2,0,Math.PI*.48]}/><meshStandardMaterial color={colorNames[style.hairColor??"black"]??"#171513"}/></mesh>
  {(gender==="female"||["long","braids","locs"].includes(hairStyle))&&<><mesh position={[0,1.34,-.12]}><capsuleGeometry args={[.12,hairStyle==="long"?.78:.48,4,8]}/><meshStandardMaterial color={colorNames[style.hairColor??"black"]??"#171513"}/></mesh><mesh position={[-.2,1.42,0]}><capsuleGeometry args={[.065,.36,4,8]}/><meshStandardMaterial color={colorNames[style.hairColor??"black"]??"#171513"}/></mesh><mesh position={[.2,1.42,0]}><capsuleGeometry args={[.065,.36,4,8]}/><meshStandardMaterial color={colorNames[style.hairColor??"black"]??"#171513"}/></mesh></>}{hairStyle==="bun"&&<mesh position={[0,1.83,-.08]}><sphereGeometry args={[.13,10,8]}/><meshStandardMaterial color={colorNames[style.hairColor??"black"]??"#171513"}/></mesh>}{["braids","locs"].includes(hairStyle)&&[-.13,0,.13].map(x=><mesh key={x} position={[x,1.35,.02]}><cylinderGeometry args={[.035,.035,.62,6]}/><meshStandardMaterial color={colorNames[style.hairColor??"black"]??"#171513"}/></mesh>)}
  {name&&<PlayerNameplate name={name} {...(health!==undefined?{health}:{})} {...(energy!==undefined?{energy}:{})}/>}
  {selected&&<mesh position={[0,.03,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.55,.62,32]}/><meshBasicMaterial color="#f4cf70"/></mesh>}
 </group>;
}

export type RigProps={
 url:string;
 gender?:"male"|"female"|"woman";
 style?:AvatarStyle;
 /** idle | walk | eat | sleep | bathe | sit | work */
 animation?:string;
 name:string;
 health?:number;
 energy?:number;
 selected?:boolean;
 onClick?:()=>void;
 scale?:number;
 /** Fixed playback speed for the current clip. */
 timeScale?:number;
 /** Live movement speed (world units / second). While walking, playback speed follows it so feet do not slide. */
 speedRef?:MutableRefObject<number>;
 /** Colour multiplied over the body texture (skin tone variation for NPCs). */
 skinTint?:string;
 /** Clothing colours (hex). Defaults come from style.shirt. */
 clothes?:{top?:string;bottom?:string;shoes?:string};
 /** Garments the player wears (clothing item ids per slot); missing slots get default garments in the clothes colours. */
 worn?:Worn|null;
};

// ---------------------------------------------------------------------------
// Clothes. The base character is an unclothed body, so a shirt / trousers / shoes layer is painted onto
// the body mesh itself. Every vertex gets a mask from its skin weights (spine + upper arm = shirt,
// pelvis + legs = trousers, feet = shoes), so the clothes always fit the body and follow every animation.
// The colours are shader uniforms, so each character can wear its own outfit while sharing one geometry.
// ---------------------------------------------------------------------------
const smoothstep=(a:number,b:number,x:number)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
function ensureClothMask(mesh:THREE.SkinnedMesh):boolean{
 const geo=mesh.geometry;
 if(geo.getAttribute("clothMask"))return true;
 const idx=geo.getAttribute("skinIndex"),wt=geo.getAttribute("skinWeight"),pos=geo.getAttribute("position");
 const skel=mesh.skeleton;
 if(!idx||!wt||!pos||!skel||!skel.bones.length)return false;
 const bones=skel.bones,names=bones.map(b=>b.name.toLowerCase());
 const bind=bones.map((_,i)=>new THREE.Vector3().setFromMatrixPosition(skel.boneInverses[i]?.clone().invert()??new THREE.Matrix4()));
 const at=(n:string)=>{const i=names.indexOf(n);return i<0?null:bind[i];};
 const kind=names.map(n=>/^(spine_0\d|clavicle_[lr])$/.test(n)?1:/^upperarm_[lr]$/.test(n)?2:/^(pelvis|thigh_[lr]|calf_[lr])$/.test(n)?3:/^(foot_[lr]|ball_[lr]|ball_leaf_[lr])$/.test(n)?4:0);
 // Sleeve: shirt covers the upper arm only down to ~60% of its length.
 const arm=(side:string)=>{const s=at("upperarm_"+side),e=at("lowerarm_"+side);if(!s||!e)return null;const d=e.clone().sub(s);return{s,d,len2:Math.max(1e-6,d.lengthSq())};};
 const arms:Record<string,ReturnType<typeof arm>>={l:arm("l"),r:arm("r")};
 const out=new Float32Array(pos.count*3),v=new THREE.Vector3();
 for(let i=0;i<pos.count;i++){
  v.fromBufferAttribute(pos,i).applyMatrix4(mesh.bindMatrix);
  let top=0,bottom=0,shoes=0;
  for(let k=0;k<4;k++){
   const w=wt.getComponent(i,k);if(w<=0)continue;
   const b=idx.getComponent(i,k),c=kind[b];
   if(c===1)top+=w;
   else if(c===2){const a=arms[names[b]?.endsWith("_l")?"l":"r"];const t=a?v.clone().sub(a.s).dot(a.d)/a.len2:0;top+=w*(1-smoothstep(.5,.7,t));}
   else if(c===3)bottom+=w;
   else if(c===4)shoes+=w;
  }
  top=smoothstep(.25,.75,top);bottom=smoothstep(.25,.75,bottom);shoes=smoothstep(.25,.75,shoes);
  const sum=top+bottom+shoes,n=sum>1?1/sum:1;
  out[i*3]=top*n;out[i*3+1]=bottom*n;out[i*3+2]=shoes*n;
 }
 geo.setAttribute("clothMask",new THREE.BufferAttribute(out,3));
 return true;
}
function applyClothes(mat:THREE.MeshStandardMaterial,colors:{top:string;bottom:string;shoes:string}){
 const uniforms={uTop:{value:new THREE.Color(colors.top)},uBottom:{value:new THREE.Color(colors.bottom)},uShoes:{value:new THREE.Color(colors.shoes)}};
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=shader.vertexShader
   .replace("#include <common>",`#include <common>\nattribute vec3 clothMask;\nvarying vec3 vCloth;`)
   .replace("#include <begin_vertex>",`#include <begin_vertex>\nvCloth = clothMask;`);
  shader.fragmentShader=shader.fragmentShader
   .replace("#include <common>",`#include <common>\nvarying vec3 vCloth;\nuniform vec3 uTop;\nuniform vec3 uBottom;\nuniform vec3 uShoes;`)
   .replace("#include <map_fragment>",`#include <map_fragment>\nfloat clothSum = vCloth.x + vCloth.y + vCloth.z;\ndiffuseColor.rgb = diffuseColor.rgb * (1.0 - clothSum) + uTop * vCloth.x + uBottom * vCloth.y + uShoes * vCloth.z;`);
 };
 mat.customProgramCacheKey=()=>"character-clothes-v1";
 mat.needsUpdate=true;
}
const BOTTOMS=["#2b3445","#3a3a37","#5a4535","#1f2a44","#46505c"];
const FACES:Record<string,[number,number,number]>={oval:[1,1,1],round:[1.1,.97,1.1],narrow:[.9,1.07,.94],broad:[1.16,1,1.05]};
const BUILDS:Record<string,number>={slim:.9,average:1,strong:1.12};
const asHex=(v:string|undefined,fallback:string)=>v?(v.startsWith("#")?v:colorNames[v]??fallback):fallback;

function Rig({url,gender,style={},animation="idle",name,health,energy,selected,onClick,scale=1,timeScale=1,speedRef,skinTint,clothes,worn}:RigProps){
 const body=useRef<THREE.Group>(null),ak=useContext(ActorScaleCtx);
 const procedural=useRef<string>("none");
 const current=useRef<THREE.AnimationAction|null>(null);
 const gltf=useGLTF(url);
 const imported=url.includes("/imported/"),kid=url.includes("kid=1"),kidScale=Number(/[?&]ks=([0-9.]+)/.exec(url)?.[1])||.68,only=/[?&]only=([A-Za-z0-9_]+)/.exec(url)?.[1];
 const scene=useMemo(()=>{const c=clone(gltf.scene);if(only)c.children.forEach(ch=>{if(/Rig$/.test(ch.name)&&ch.name!==only)ch.visible=false;});return c;},[gltf.scene,only]);
 // imported characters come in arbitrary units: normalise them to a 1.75 m person standing on the ground
 const fit=useMemo(()=>{if(!imported)return{s:1,y:0};scene.updateMatrixWorld(true);const b=new THREE.Box3();scene.traverse(o=>{if(o.visible&&(o as THREE.Mesh).isMesh)b.expandByObject(o);});let h=b.max.y-b.min.y,minY=b.min.y;
  // Cross-check against the skeleton: a mesh whose box disagrees with its bones would otherwise render far too big or small.
  const bones=skeletonBones(scene);
  if(bones.length>5){let lo=Infinity,hi=-Infinity;const v=new THREE.Vector3();bones.forEach(bn=>{bn.getWorldPosition(v);lo=Math.min(lo,v.y);hi=Math.max(hi,v.y);});const hb=(hi-lo)*1.1;
   if(Number.isFinite(hb)&&hb>.001&&(!Number.isFinite(h)||h<=.001||Math.abs(hb-h)/h>.3)){h=hb;minY=lo-.02*hb;}}
  if(!Number.isFinite(h)||h<=0.001)return{s:1,y:0};const k=Math.min(8,Math.max(.01,1.75/h));return{s:k,y:-minY*k};},[scene,imported]);
 const sharedClips=useSharedClips();
 const clips=useMemo(()=>imported?gltf.animations:[...gltf.animations,...sharedClips],[gltf.animations,sharedClips,imported]);
 // Own mixer rooted at this avatar's cloned skeleton: tracks bind by bone name inside `scene`.
 const mixer=useMemo(()=>new THREE.AnimationMixer(scene),[scene]);
 const actions=useMemo(()=>{const map:Record<string,THREE.AnimationAction>={};clips.forEach(c=>{map[c.name]=mixer.clipAction(c);});return map;},[mixer,clips]);
 const names=useMemo(()=>clips.map(c=>c.name),[clips]);
 // Imported rigs have no clips of their own: the shared UAL clips are retargeted onto their skeleton.
 const[ual,setUal]=useState<UalSource|null>(null);
 useEffect(()=>{if(!imported)return;let alive=true;void loadUal().then(u=>{if(alive)setUal(u);});return()=>{alive=false;};},[imported]);
 const rigBones=useMemo(()=>imported?skeletonBones(scene):[],[scene,imported]);
 const armPose=useRef<{b:THREE.Object3D;q:THREE.Quaternion}[]|null>(null);
 const ret=useMemo(()=>{if(!(imported&&ual&&rigBones.length))return null;if(armPose.current){armPose.current.forEach(e=>e.b.quaternion.copy(e.q));armPose.current=null;}return getRetargetRig(url+"|"+(only??""),rigBones,ual);},[imported,ual,rigBones,url,only]);
 const retName=(a:string)=>a.startsWith("UAL_")?a.slice(4):UAL_PREF[a];
 const imp=useRef<{name:string;t:number;from:Float32Array|null;last:Float32Array|null;blend:number}>({name:"",t:0,from:null,last:null,blend:1});
 const tq0=useMemo(()=>new THREE.Quaternion(),[]),tq1=useMemo(()=>new THREE.Quaternion(),[]),tq2=useMemo(()=>new THREE.Quaternion(),[]);
 const headBone=useMemo(()=>{let b:THREE.Object3D|null=null;scene.traverse(o=>{if(!b&&(o as THREE.Bone).isBone&&/^(mixamorig:?)?head$/i.test(o.name))b=o;});return b as THREE.Object3D|null;},[scene]);
 const hairGltf=useGLTF(HAIR_GLB);
 const female=gender==="female"||gender==="woman"||url.includes("player_female");
 const hairKey=imported?"":(HAIR_PARTS[style.hair??"short"]??HAIR_PARTS["short"]!)[female?"f":"m"].join("+");
 const light=!imported&&(style.skin==="light_brown"||style.skin==="fair");
 const[skinMap,setSkinMap]=useState<THREE.Texture|null>(null);
 useEffect(()=>{if(!light){setSkinMap(null);return;}let alive=true;void loadSkinTexture(female).then(t=>{if(alive)setSkinMap(t);});return()=>{alive=false;};},[light,female]);
 // Real hair meshes ride on the Head bone (declared before the material pass so they are tinted with the rest).
 useEffect(()=>{
  if(imported||!headBone||!hairKey)return;
  const added:THREE.Object3D[]=[];
  hairKey.split("+").forEach(n=>{const src=hairGltf.scene.getObjectByName("hair_"+n) as THREE.Mesh|undefined;if(!src)return;const m=new THREE.Mesh(src.geometry,src.material);m.name="hair_"+n;m.frustumCulled=false;headBone.add(m);added.push(m);});
  return()=>{added.forEach(o=>o.removeFromParent());};
 },[imported,headBone,hairKey,hairGltf]);
 // Never show the bare T-pose on a rig that has no animation yet (or whose retarget failed): arms down.
 useEffect(()=>{if(!imported||ret||!rigBones.length)return;armPose.current=armsDownPose(rigBones);},[imported,ret,rigBones]);
 const targets=useMemo(()=>({hair:new THREE.Color(colorNames[style.hairColor??"black"]??"#171513"),hairStyle:style.hair??"short"}),[style.hairColor,style.hair]);

 useEffect(()=>()=>{mixer.stopAllAction();mixer.uncacheRoot(scene);},[mixer,scene]);

 const topColor=asHex(clothes?.top??style.shirt,"#2863a4");
 const bottomColor=clothes?.bottom??BOTTOMS[[...(style.outfit??"")].reduce((n,ch)=>n+ch.charCodeAt(0),0)%BOTTOMS.length]??"#2b3445";
 const shoeColor=clothes?.shoes??"#1c1b1a";

 // Real clothing meshes cut from the body and bound to its skeleton (see lib/garments.ts).
 const bodyMesh=useMemo(()=>{let found:THREE.SkinnedMesh|null=null;scene.traverse(o=>{const m=o as THREE.SkinnedMesh;if(!found&&m.isSkinnedMesh&&/superhero|body/.test((m.name+" "+(Array.isArray(m.material)?"":m.material.name)).toLowerCase()))found=m;});return found as THREE.SkinnedMesh|null;},[scene]);
 const wornKey=JSON.stringify(worn??{});
 const garmentSpecs=useMemo(()=>imported?[]:resolveGarments(worn,{shirt:topColor,pants:bottomColor,shoes:shoeColor,female,seed:(name??"")+url}),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [imported,wornKey,topColor,bottomColor,shoeColor,female,name,url]);
 const[garmentsOk,setGarmentsOk]=useState(false);
 useEffect(()=>{
  if(imported||!bodyMesh||!garmentSpecs.length){setGarmentsOk(false);return;}
  const added:THREE.SkinnedMesh[]=[];let all=true;
  garmentSpecs.forEach(spec=>{
   const geo=getGarmentGeometry(bodyMesh,spec.kind);if(!geo){all=false;return;}
   const sm=new THREE.SkinnedMesh(geo,garmentMaterial(spec));sm.name="garment_"+spec.kind;sm.frustumCulled=false;sm.castShadow=bodyMesh.castShadow;
   sm.bind(bodyMesh.skeleton,bodyMesh.bindMatrix);(bodyMesh.parent??scene).add(sm);added.push(sm);
  });
  setGarmentsOk(all&&added.length>0);
  return()=>{added.forEach(m=>{m.removeFromParent();(m.material as THREE.Material).dispose();});};
 },[imported,bodyMesh,garmentSpecs,scene]);

 // Hair / eyebrows / beard are tinted. The body texture can be multiplied by a skin tint. Eyes keep their textures.
 useEffect(()=>{
  if(imported){ // keep own textures; FBX-converted PBR (metal 0.4, no env map) renders black, so make it matte
   scene.traverse(o=>{const m=o as THREE.Mesh;if(!m.isMesh||!m.material)return;(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>{const q=x as THREE.MeshStandardMaterial;if(q.isMeshStandardMaterial){q.metalness=0;q.roughness=.9;q.envMapIntensity=0;q.needsUpdate=true;}});});
   return;
  }
  scene.traverse(o=>{
   const mesh=o as THREE.Mesh;if(!mesh.isMesh||!mesh.material||mesh.name.startsWith("garment_"))return;
   const mats=(Array.isArray(mesh.material)?mesh.material:[mesh.material]).map(m=>{
    const c=m.clone() as THREE.MeshStandardMaterial;
    const n=(mesh.name+" "+c.name).toLowerCase();
    if(/hair|beard|eyebrow|brow/.test(n)&&c.color)c.color.copy(targets.hair);
    if(!/hair/.test(n)&&/superhero|body|skin/.test(n)&&c.color){
     if(skinMap){c.map=skinMap;c.color.setRGB(style.skin==="fair"?1.3:1,style.skin==="fair"?1.2:1,style.skin==="fair"?1.15:1);}
     else if(skinTint)c.color.set(skinTint);
    }
    if((mesh as THREE.SkinnedMesh).isSkinnedMesh&&/superhero|body/.test(n)&&ensureClothMask(mesh as THREE.SkinnedMesh)&&!garmentsOk)applyClothes(c,{top:topColor,bottom:bottomColor,shoes:shoeColor});
    return c;
   });
   mesh.material=Array.isArray(mesh.material)?mats:(mats[0]??mesh.material);
  });
  return()=>{scene.traverse(o=>{const m=o as THREE.Mesh;if(m.isMesh&&m.material)(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>x.dispose());});};
 },[scene,targets,skinTint,topColor,bottomColor,shoeColor,imported,hairKey,skinMap,garmentsOk]);

 const curKey=useRef<string|null>(null);
 const play=(key:string|undefined)=>{
  const a=key?actions[key]:undefined;if(!a||curKey.current===key)return;
  const prev=current.current;a.setLoop(THREE.LoopRepeat,Infinity);a.reset().setEffectiveWeight(1).fadeIn(.22).play();
  if(prev&&prev!==a)prev.fadeOut(.22);current.current=a;curKey.current=key??null;
 };
 const keyFor=(anim:string)=>{
  if(anim.startsWith("UAL_")&&names.includes(anim))return{exact:anim,key:anim};
  const find=(list:string[])=>names.find(n=>!n.startsWith("UAL_")&&list.some(a=>n.toLowerCase().includes(a)));
  const ual=UAL_PREF[anim]&&names.includes("UAL_"+UAL_PREF[anim])?"UAL_"+UAL_PREF[anim]:undefined;
  const exact=ual??find(aliases[anim]??[]);
  return{exact,key:exact??(names.includes("UAL_Idle_Loop")?"UAL_Idle_Loop":find(aliases["idle"]??[]))??names[0]};
 };
 useEffect(()=>{
  const{exact,key}=keyFor(animation);
  // No clip for this state (for example "sleep"): keep the idle clip and add a gentle procedural pose.
  const rn=retName(animation);
  procedural.current=exact||(ret&&rn&&ret.clip(rn))?"none":animation;
  curKey.current=null;current.current=null;
  play(key);
  return()=>{current.current?.fadeOut(.2);curKey.current=null;};
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[actions,names,animation,ret]);

 useFrame(({clock},dt)=>{
  mixer.update(dt);
  if(ret){
   const v=speedRef?.current??0;let nm=retName(animation)??"Idle_Loop";const follow=animation==="walk"&&!!speedRef;
   if(follow)nm=v>5.2?"Sprint_Loop":v>3.1?"Jog_Fwd_Loop":"Walk_Loop";
   const clip=ret.clip(nm)??ret.clip("Idle_Loop");
   if(clip){
    const st=imp.current,nb=ret.idx.length;
    if(st.name!==nm){st.from=st.last?st.last.slice():null;st.blend=0;st.name=nm;st.t=0;}
    const base=nm==="Sprint_Loop"?6.2:nm==="Jog_Fwd_Loop"?3.6:WALK_BASE_SPEED;
    st.t=(st.t+dt*(follow?THREE.MathUtils.clamp(v/base,.5,2.2):timeScale))%clip.dur;
    const fp=st.t*FPS,i0=Math.floor(fp)%clip.frames,i1=(i0+1)%clip.frames,a=fp-Math.floor(fp);
    if(!st.last||st.last.length!==nb*4)st.last=new Float32Array(nb*4);
    for(let k=0;k<nb;k++){
     const o0=(i0*nb+k)*4,o1=(i1*nb+k)*4;
     tq0.set(clip.q[o0]!,clip.q[o0+1]!,clip.q[o0+2]!,clip.q[o0+3]!);tq1.set(clip.q[o1]!,clip.q[o1+1]!,clip.q[o1+2]!,clip.q[o1+3]!);tq0.slerp(tq1,a);
     if(st.from&&st.blend<1){tq2.set(st.from[k*4]!,st.from[k*4+1]!,st.from[k*4+2]!,st.from[k*4+3]!);tq2.slerp(tq0,st.blend);tq0.copy(tq2);}
     st.last[k*4]=tq0.x;st.last[k*4+1]=tq0.y;st.last[k*4+2]=tq0.z;st.last[k*4+3]=tq0.w;
     const b=rigBones[ret.idx[k]!];if(b)b.quaternion.copy(tq0);
    }
    if(ret.hipsSlot>=0){const hb=rigBones[ret.idx[ret.hipsSlot]!];if(hb){const h0=i0*3,h1=i1*3;hb.position.set(clip.hp[h0]!+(clip.hp[h1]!-clip.hp[h0]!)*a,clip.hp[h0+1]!+(clip.hp[h1+1]!-clip.hp[h0+1]!)*a,clip.hp[h0+2]!+(clip.hp[h1+2]!-clip.hp[h0+2]!)*a);}}
    st.blend=Math.min(1,st.blend+dt/.22);
   }
  }
  if(headBone){const f=FACES[style.face??"oval"]??[1,1,1] as [number,number,number];headBone.scale.set(f[0],f[1],f[2]);}
  let action=current.current;
  if(action){
   const follow=animation==="walk"&&speedRef&&procedural.current==="none";
   if(follow&&names.includes("UAL_Jog_Fwd_Loop")){
    const v=speedRef!.current,want=v>5.2?"UAL_Sprint_Loop":v>3.1?"UAL_Jog_Fwd_Loop":"UAL_Walk_Loop";
    if(names.includes(want)&&curKey.current!==want){play(want);action=current.current;}
   }
   const base=curKey.current==="UAL_Sprint_Loop"?6.2:curKey.current==="UAL_Jog_Fwd_Loop"?3.6:WALK_BASE_SPEED;
   action?.setEffectiveTimeScale(follow?THREE.MathUtils.clamp(speedRef!.current/base,.5,2.2):timeScale);
  }
  const g=body.current;if(!g)return;
  const t=clock.elapsedTime,mode=procedural.current;
  let y=0,rx=0,rz=0;
  if(mode==="idle"){y=Math.sin(t*1.6)*.015;}
  else if(mode==="walk"){y=Math.abs(Math.sin(t*8))*.06;rz=Math.sin(t*8)*.04;}
  else if(mode==="eat"||mode==="work"||mode==="bathe"){rx=.12+Math.sin(t*4)*.05;}
  else if(mode==="dance"){y=.03+Math.abs(Math.sin(t*4))*.08;rx=Math.sin(t*4.5)*.08;rz=Math.sin(t*3.2)*.18;}
  else if(mode==="exercise"){y=Math.abs(Math.sin(t*5))*.08;rx=Math.sin(t*5)*.12;}
  else if(mode==="football"){y=Math.abs(Math.sin(t*7))*.07;rz=Math.sin(t*7)*.08;}
  else if(mode==="sit"){y=-.35;}
  else if(mode==="sleep"){y=.22;rx=-Math.PI/2;}
  g.position.y=THREE.MathUtils.damp(g.position.y,y,8,dt);
  g.rotation.x=THREE.MathUtils.damp(g.rotation.x,rx,6,dt);
  g.rotation.z=THREE.MathUtils.damp(g.rotation.z,rz,10,dt);
 });

  return <group scale={scale*ak*(kid?kidScale:1)*AVATAR_SIZE} onClick={e=>{e.stopPropagation();onClick?.();}}><group ref={body} scale={[BUILDS[style.build??"average"]??1,1,BUILDS[style.build??"average"]??1]}><group scale={fit.s} position={[0,fit.y,0]}><primitive object={scene}/></group></group>{name&&<PlayerNameplate name={name} {...(health!==undefined?{health}:{})} {...(energy!==undefined?{energy}:{})}/>}{selected&&<mesh position={[0,.03,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.55,.62,32]}/><meshBasicMaterial color="#f4cf70"/></mesh>}</group>;
}

class AvatarLoadBoundary extends Component<{children:ReactNode;fallback:ReactNode;onFail:()=>void},{failed:boolean}> {
 override state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 override componentDidCatch(error:Error){console.warn("Player GLB unavailable; using a fallback.",error);this.props.onFail();}
 override render(){return this.state.failed?this.props.fallback:this.props.children;}
}

export function PlayerAvatar3D(props:RigProps){
 // Keep the requested gender and use a gender-aware fallback if its rigged model is unavailable.
 const[url,setUrl]=useState(props.url);
 useEffect(()=>{setUrl(props.url);},[props.url]);
 const fallback=<FallbackAvatar name={props.name} {...(props.health!==undefined?{health:props.health}:{})} {...(props.energy!==undefined?{energy:props.energy}:{})} {...(props.selected!==undefined?{selected:props.selected}:{})} {...(props.onClick!==undefined?{onClick:props.onClick}:{})} {...(props.scale!==undefined?{scale:props.scale}:{})} {...(props.style!==undefined?{style:props.style}:{})} {...(props.gender!==undefined?{gender:props.gender}:{})}/>;
 return <AvatarLoadBoundary key={url} fallback={fallback} onFail={()=>{ /* keep the gender-aware procedural fallback if this gender model is unavailable */ }}><Suspense fallback={fallback}><Rig {...props} url={url} skinTint={props.skinTint??skinColors[props.style?.skin??"brown"]??"#805239"}/></Suspense></AvatarLoadBoundary>;
}

/** Saved look of a player row as PlayerAvatar3D props (face, build, trousers and shoe colours). */
export function lookExtras(p:any){
 return {faceBuild:{face:p?.face_style||"oval",build:p?.build_style||"average"} as AvatarStyle,clothes:{...(p?.pants_color?{bottom:String(p.pants_color)}:{}),...(p?.shoe_color?{shoes:String(p.shoe_color)}:{})}};
}
