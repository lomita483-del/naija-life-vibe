import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState, Component, type ComponentRef, type ReactNode } from "react";
import { Banknote, Compass, Minus, Plus, X, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, RotateCcw, Bus, CarFront, Users } from "lucide-react";
import { toast } from "sonner";
import { getLocations, getMyPlayer, formatNaira, watchOnlinePlayers, type Location, type Player } from "@/lib/game";
import { getLagosBillboards, travelHustle, getNearbyPlayers, type Billboard, type NearbyPlayer } from "@/lib/lagosHustle";
import { WorldMapFallback } from "@/components/WorldMapFallback";
import { EnterableInterior } from "@/components/EnterableInterior";
import { CityScene, locationPoint, tripSeconds, type ControlsRef } from "@/components/WorldMap3DScene";
import { isLiteGraphics } from "@/lib/graphics";
import { OasisEventIsland } from "@/components/world/OasisEventIsland";

const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
function webglAvailable(){if(typeof window=="undefined")return true;try{const c=document.createElement("canvas");return !!(c.getContext("webgl2")||c.getContext("webgl"));}catch{return false;}}
class MapErrorBoundary extends Component<{fallback:ReactNode;children:ReactNode},{failed:boolean}>{override state={failed:false};static getDerivedStateFromError(){return{failed:true}}override render(){return this.state.failed?this.props.fallback:this.props.children;}}

function DPad({onMove}:{onMove:(x:number,z:number)=>void}){return <div className="pointer-events-auto grid grid-cols-3 gap-1.5 rounded-2xl bg-white/92 p-1.5 shadow-xl ring-1 ring-black/5"><span/><[...]
