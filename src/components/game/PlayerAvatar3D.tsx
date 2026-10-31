import { Suspense, useEffect, useMemo, useRef } from "react";
import { Html, useAnimations, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";\nimport { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

export type AvatarStyle = { skin?: string; hair?: string; hairColor?: string; shirt?: string; outfit?: string };
const skinColors:Record<string,string>={deep:"#452719",dark:"#603a27",brown:"#805239",light_brown:"#b77b55",fair:"#e4b99a"};
const colorNames:Record<string,string>={black:"#171513",brown:"#68432d",dark_brown:"#3b261d",blonde:"#c69a45",red:"#8c332c",burgundy:"#572332",white:"#eee9df",blue:"#2863a4",green:"#27734a",yellow:"#d4ad36",purple:"#74469b",pink:"#d878a5"};
const aliases:Record<string,string[]>={idle:["idle","breathing","standing"],walk:["walk","walking","run"],eat:["eat","eating","chew"],sleep:["sleep","sleeping","lie"],bathe:["bathe","bath","shower"],sit:["sit","sitting"],work:["work","typing","working"]};

function Rig({url,style={},animation="idle",name,selected,onClick,scale=1}:{url:string;style?:AvatarStyle;animation?:string;name:string;selected?:boolean;onClick?:()=>void;scale?:number}){
 const root=useRef<THREE.Group>(null);
 const gltf=useGLTF(url);
 const {actions,names}=useAnimations(gltf.animations,root);
 const targets=useMemo(()=>({skin:new THREE.Color(skinColors[style.skin??"brown"]??style.skin??"#805239"),hair:new THREE.Color(colorNames[style.hairColor??"black"]??"#171513"),shirt:new THREE.Color(colorNames[style.shirt??"white"]??"#eee9df")}),[style.skin,style.hairColor,style.shirt]);
 useEffect(()=>{scene.traverse(o=>{const mesh=o as THREE.Mesh;if(!mesh.isMesh||!mesh.material)return;const mats=(Array.isArray(mesh.material)?mesh.material:[mesh.material]).map(m=>{const c=m.clone() as THREE.MeshStandardMaterial;const n=(mesh.name+" "+c.name).toLowerCase();if(/skin|face|body|arm|hand|leg/.test(n))c.color.copy(targets.skin);else if(/hair|beard/.test(n))c.color.copy(targets.hair);else if(/shirt|top|jacket|cloth|outfit|torso/.test(n))c.color.copy(targets.shirt);return c;});mesh.material=Array.isArray(mesh.material)?mats:mats[0];});return()=>{gltf.scene.traverse(o=>{const m=o as THREE.Mesh;if(m.isMesh&&m.material){(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>x.dispose());}});};},[scene,targets]);
 useEffect(()=>{const wanted=aliases[animation]??aliases.idle;const key=names.find(n=>wanted.some(a=>n.toLowerCase().includes(a)))??names.find(n=>n.toLowerCase().includes("idle"))??names[0];Object.entries(actions).forEach(([n,a])=>{if(n===key)a?.reset().fadeIn(.2).play();else a?.fadeOut(.18);});return()=>{Object.values(actions).forEach(a=>a?.fadeOut(.1));};},[actions,names,animation]);
 return <group ref={root} scale={scale} onClick={e=>{e.stopPropagation();onClick?.();}}><primitive object={scene} />{name&&<Html position={[0,2.05,0]} center distanceFactor={12} style={{pointerEvents:"none"}}><span className="whitespace-nowrap rounded-full border border-white/25 bg-[#101a15]/90 px-2 py-1 text-[10px] font-bold text-white shadow-lg">{name}</span></Html>}{selected&&<mesh position={[0,.03,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.55,.62,32]}/><meshBasicMaterial color="#f4cf70"/></mesh>}</group>;
}

export function PlayerAvatar3D(props:Parameters<typeof Rig>[0]){return <Suspense fallback={null}><Rig {...props}/></Suspense>;}
export const DEFAULT_PLAYER_GLB="/models/characters/player.glb";
