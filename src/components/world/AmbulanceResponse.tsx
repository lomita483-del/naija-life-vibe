import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { supabase } from "@/integrations/supabase/client";
import { michaelRoute } from "@/components/world/michaelCityLayout";
import { playerEmergencyStatus, playerEmergencyNpcTreatmentStart, playerEmergencyNpcArrive } from "@/lib/playerEmergency";

/** A local NPC rescue vehicle. The server owns the knockout coordinates, fee and treatment completion. */
const GATE: [number, number] = [60.8, -9.6];
const ETA_SECONDS = 25;
type Mine = {
  id: string; remaining: number; ambulance_remaining: number | null;
  knockout_x: number | null; knockout_z: number | null; city_id: string;
  rescue_type: "npc" | "ems" | null; npc_treatment_started_at: string | null;
} | null;
type Phase = "driving" | "walking" | "treating" | "done";

function Paramedic({ group, phase }: { group: RefObject<THREE.Group | null>; phase: Phase }) {
  const leftArm = useRef<THREE.Group>(null), rightArm = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Group>(null), rightLeg = useRef<THREE.Group>(null);
  useFrame(({clock}) => {
    const elapsed = clock.elapsedTime;
    const walking = phase === "walking";
    const treating = phase === "treating";
    const swing = Math.sin(elapsed * 8) * .48;
    if (leftArm.current) leftArm.current.rotation.x = treating ? -1.05 + Math.sin(elapsed * 5) * .12 : walking ? swing : -.08;
    if (rightArm.current) rightArm.current.rotation.x = treating ? -1.1 - Math.sin(elapsed * 5) * .12 : walking ? -swing : -.08;
    if (leftLeg.current) leftLeg.current.rotation.x = walking ? -swing : 0;
    if (rightLeg.current) rightLeg.current.rotation.x = walking ? swing : 0;
    if (group.current && treating) group.current.rotation.x = -.08;
  });
  return <group ref={group} visible={phase === "walking" || phase === "treating"}>
    <group position={[0, 1.45, 0]}>
      <mesh castShadow><capsuleGeometry args={[.24,.58,4,8]}/><meshStandardMaterial color="#f4f1e8" roughness={.8}/></mesh>
      <mesh position={[0,-.12,.19]}><boxGeometry args={[.31,.36,.08]}/><meshStandardMaterial color="#d63b3b"/></mesh>
      <mesh position={[0,.57,0]} castShadow><sphereGeometry args={[.19,12,10]}/><meshStandardMaterial color="#805239"/></mesh>
      <mesh position={[0,.72,-.015]}><sphereGeometry args={[.195,12,8,0,Math.PI*2,0,Math.PI*.45]}/><meshStandardMaterial color="#202323"/></mesh>
      <mesh position={[0,.08,.2]}><boxGeometry args={[.2,.08,.025]}/><meshStandardMaterial color="#f3d66b" emissive="#f3d66b" emissiveIntensity={.25}/></mesh>
    </group>
    <group ref={leftArm} position={[-.28,1.62,0]}><mesh position={[0,-.25,0]} castShadow><capsuleGeometry args={[.075,.42,4,7]}/><meshStandardMaterial color="#f4f1e8"/></mesh></group>
    <group ref={rightArm} position={[.28,1.62,0]}><mesh position={[0,-.25,0]} castShadow><capsuleGeometry args={[.075,.42,4,7]}/><meshStandardMaterial color="#f4f1e8"/></mesh></group>
    <group ref={leftLeg} position={[-.13,.88,0]}><mesh position={[0,-.27,0]} castShadow><capsuleGeometry args={[.09,.48,4,7]}/><meshStandardMaterial color="#27343b"/></mesh></group>
    <group ref={rightLeg} position={[.13,.88,0]}><mesh position={[0,-.27,0]} castShadow><capsuleGeometry args={[.09,.48,4,7]}/><meshStandardMaterial color="#27343b"/></mesh></group>
  </group>;
}

export function AmbulanceResponse({ focus, lite, cityId = "michael_city" }: { focus: RefObject<THREE.Vector3>; lite: boolean; cityId?: string }) {
  const [mine,setMine] = useState<Mine>(null);
  const [remoteMine,setRemoteMine] = useState<Mine>(null);
  const visibleMine = mine ?? remoteMine;
  const remoteOnly = !mine && !!remoteMine;
  const [phase,setPhase] = useState<Phase>("driving");
  const [elapsed,setElapsed] = useState(0);
  const base = useRef<Mine>(null), mineRef = useRef<Mine>(null), syncAt = useRef(0), treatmentAt = useRef(0);
  const startSent = useRef(false), finishSent = useRef(false);
  const ambulance = useRef<THREE.Group>(null), paramedic = useRef<THREE.Group>(null);
  const red = useRef<THREE.MeshStandardMaterial>(null), blue = useRef<THREE.MeshStandardMaterial>(null);

  useEffect(() => {
    let alive=true;
    const poll=async()=>{try{const s=await playerEmergencyStatus();if(!alive)return;const m=(s?.mine?.rescue_type==="npc"?s.mine:null) as Mine;base.current=m;mineRef.current=m;syncAt.current=performance.now();setMine(m);if(!m){setPhase("driving");startSent.current=false;finishSent.current=false;}}catch{/* reconnect on next poll */}};
    void poll();const timer=window.setInterval(()=>void poll(),1500);return()=>{alive=false;window.clearInterval(timer);};
  },[]);

  // Broadcast the rescue so every client in the city renders the same ambulance and paramedic.
  // Only the knocked-out player runs the authoritative treatment RPC; other clients render it.
  useEffect(() => {
    let alive = true, joined = false;
    const channel = supabase.channel("ambulance-world:" + cityId, { config: { broadcast: { self: false, ack: false } } });
    const publish = () => {
      const active = mineRef.current;
      if (!joined || !active || active.rescue_type !== "npc") return;
      void channel.send({ type: "broadcast", event: "rescue", payload: {
        id: active.id, city_id: cityId, status: "active", rescue_type: "npc",
        knockout_x: active.knockout_x, knockout_z: active.knockout_z,
        ambulance_remaining: active.ambulance_remaining, npc_treatment_started_at: active.npc_treatment_started_at
      } }).catch(() => {});
    };
    channel.on("broadcast", { event: "rescue" }, ({ payload }: { payload: any }) => {
      if (!alive || !payload || payload.city_id !== cityId || payload.rescue_type !== "npc" || payload.status !== "active") return;
      if (mineRef.current?.id && String(payload.id) === mineRef.current.id) return;
      const x = Number(payload.knockout_x), z = Number(payload.knockout_z);
      if (!Number.isFinite(x) || !Number.isFinite(z) || Math.abs(x) > 5000 || Math.abs(z) > 5000) return;
      setRemoteMine({ id: String(payload.id), city_id: cityId, status: "active", remaining: 0, rescue_type: "npc",
        knockout_x: x, knockout_z: z,
        ambulance_remaining: Math.max(0, Number(payload.ambulance_remaining) || 0),
        npc_treatment_started_at: typeof payload.npc_treatment_started_at === "string" ? payload.npc_treatment_started_at : null } as Mine);
      syncAt.current = performance.now();
    });
    channel.subscribe(status => { if (status === "SUBSCRIBED") { joined = true; publish(); } });
    const heartbeat = window.setInterval(publish, 1200);
    return () => { alive = false; joined = false; window.clearInterval(heartbeat); void supabase.removeChannel(channel); };
  }, [cityId]);

  useEffect(() => {
    if (!remoteMine) return;
    const timeout = window.setTimeout(() => setRemoteMine(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [remoteMine]);
  const target = useMemo<[number,number]>(() => {
    if(visibleMine?.knockout_x!==null&&visibleMine?.knockout_x!==undefined&&visibleMine?.knockout_z!==null&&visibleMine?.knockout_z!==undefined)
      return [visibleMine.knockout_x,visibleMine.knockout_z];
    const f=focus.current;return [f?.x??GATE[0],f?.z??GATE[1]];
  },[visibleMine?.id,visibleMine?.knockout_x,visibleMine?.knockout_z]); // local fallback only for legacy knockout records
  const vanTarget: [number,number] = [target[0]+4.6,target[1]+2.2];
  const route=useMemo(()=>{
    const pts=michaelRoute(GATE,vanTarget),cum=[0];
    for(let i=1;i<pts.length;i++)cum.push(cum[i-1]!+Math.hypot(pts[i]![0]-pts[i-1]![0],pts[i]![1]-pts[i-1]![1]));
    return {pts,cum,total:cum[cum.length-1]||1};
  },[mine?.id,target[0],target[1]]);
  
  useEffect(()=>{
    if(!mine||mine.rescue_type!=="npc"||Number(mine.ambulance_remaining)>0||startSent.current)return;
    startSent.current=true;
    void playerEmergencyNpcTreatmentStart().then(()=>{
      treatmentAt.current=performance.now();setPhase("walking");
    }).catch(error=>{startSent.current=false;console.warn("NPC paramedic could not start treatment yet.",error);});
  },[mine?.id,mine?.ambulance_remaining,mine?.rescue_type]);

  useFrame(({clock})=>{
    if(!visibleMine||!ambulance.current)return;
    const active = visibleMine;
    const remaining=Math.max(0,Number(base.current?.ambulance_remaining??active.ambulance_remaining??ETA_SECONDS)-(performance.now()-syncAt.current)/1000);
    const progress=Math.min(1,Math.max(0,1-remaining/ETA_SECONDS)),distance=progress*route.total;
    let i=1;while(i<route.cum.length-1&&route.cum[i]!<distance)i++;
    const a=route.pts[i-1]!,b=route.pts[i]!,seg=Math.max(.001,route.cum[i]!-route.cum[i-1]!),t=Math.min(1,Math.max(0,(distance-route.cum[i-1]!)/seg));
    const remoteElapsed = active.npc_treatment_started_at ? Math.max(0,(Date.now()-new Date(active.npc_treatment_started_at).getTime())/1000) : 0;
    const visualPhase: Phase = remoteOnly ? (!active.npc_treatment_started_at ? "driving" : remoteElapsed < 2.2 ? "walking" : "treating") : phase;
    const driving=visualPhase==="driving";
    if(driving){ambulance.current.position.set(a[0]+(b[0]-a[0])*t,0,a[1]+(b[1]-a[1])*t);ambulance.current.rotation.y=Math.atan2(b[0]-a[0],b[1]-a[1]);}
    else {ambulance.current.position.set(vanTarget[0],0,vanTarget[1]);ambulance.current.rotation.y=Math.atan2(target[0]-vanTarget[0],target[1]-vanTarget[1]);}
    const flash=Math.floor(clock.elapsedTime*6)%2===0;
    if(red.current)red.current.emissiveIntensity=flash?2.4:.15;if(blue.current)blue.current.emissiveIntensity=flash ? .15 : 2.4;
    if(visualPhase==="walking"||visualPhase==="treating"){
      const e=remoteOnly ? remoteElapsed : (performance.now()-treatmentAt.current)/1000;
      const fromX=vanTarget[0]-1.3,fromZ=vanTarget[1]+.2,toX=target[0]+1.0,toZ=target[1]+.2;
      const walk=Math.min(1,e/2.2);
      if(paramedic.current){paramedic.current.position.set(fromX+(toX-fromX)*walk,0,fromZ+(toZ-fromZ)*walk);paramedic.current.rotation.y=Math.atan2(target[0]-toX,target[1]-toZ);}
      if(!remoteOnly&&e>=2.2&&phase==="walking")setPhase("treating");
      if(!remoteOnly&&e>=7.2&&phase!=="done"&&!finishSent.current){
        finishSent.current=true;setPhase("done");
        void playerEmergencyNpcArrive().then(r=>{
          window.dispatchEvent(new CustomEvent("oasis-emergency-rescued",{detail:{health:Number(r?.health??50)}}));
          setMine(null);mineRef.current=null;base.current=null;
        }).catch(error=>{finishSent.current=false;setPhase("treating");console.warn("NPC paramedic treatment completion failed.",error);});
      }
    }
  });

  if(!visibleMine||visibleMine.rescue_type!=="npc")return null;
  const activePhase: Phase = remoteOnly ? (visibleMine.npc_treatment_started_at ? (Date.now()-new Date(visibleMine.npc_treatment_started_at).getTime()<2200 ? "walking" : "treating") : "driving") : phase;
  return <group>
    <group ref={ambulance}>
      <mesh position={[0,1.15,0]} castShadow><boxGeometry args={[2.1,1.9,5.2]}/><meshStandardMaterial color="#f6f6f2" roughness={.5}/></mesh>
      <mesh position={[0,1.2,2.7]}><boxGeometry args={[2,1.4,.3]}/><meshStandardMaterial color="#cfe3f2" roughness={.2}/></mesh>
      <mesh position={[0,.9,0]}><boxGeometry args={[2.14,.35,5.24]}/><meshStandardMaterial color="#d63a3a"/></mesh>
      <mesh position={[1.07,1.5,-.8]}><boxGeometry args={[.05,.9,.9]}/><meshStandardMaterial color="#d63a3a"/></mesh><mesh position={[-1.07,1.5,-.8]}><boxGeometry args={[.05,.9,.9]}/><meshStandardMaterial color="#d63a3a"/></mesh>
      <mesh position={[-.5,2.2,1.6]}><boxGeometry args={[.7,.22,.35]}/><meshStandardMaterial ref={red} color="#ff2a2a" emissive="#ff2a2a" emissiveIntensity={2}/></mesh>
      <mesh position={[.5,2.2,1.6]}><boxGeometry args={[.7,.22,.35]}/><meshStandardMaterial ref={blue} color="#2a6aff" emissive="#2a6aff" emissiveIntensity={2}/></mesh>
      {[[-1,1.8],[1,1.8],[-1,-1.8],[1,-1.8]].map(([x,z],k)=><mesh key={k} position={[x!*1.05,.42,z!]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.42,.42,.3,10]}/><meshStandardMaterial color="#1b1b1b"/></mesh>)}
      {!lite&&<pointLight position={[0,3,1.6]} intensity={40} distance={14} color="#ff4a4a"/>}
    </group>
    <Paramedic group={paramedic} phase={activePhase}/>
    {activePhase==="treating"&&<group position={[target[0]+1,.25,target[1]+.2]}><mesh><ringGeometry args={[.45,.52,24]}/><meshBasicMaterial color="#52d69a" transparent opacity={.8}/></mesh></group>}
  </group>;
}
