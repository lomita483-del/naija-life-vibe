import { DailyReward } from "@/components/game/DailyReward";
import { NewcomerGuide } from "@/components/game/NewcomerGuide";
import { LAST_SEEN } from "@/lib/lastSeen";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CityEditorPanel } from "@/components/game/CityEditorPanel";
import { cityOfLocation } from "@/lib/city";
import { useHereLabel } from "@/lib/herePlace";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { loadFurn, ROADS, HIDE, MC_PINS } from "@/lib/cityEditor";
import { loadSettings, saveSettings } from "@/lib/phoneApps";
import { BriefcaseBusiness, Home } from "lucide-react";
import { workLock } from "@/lib/workLock";
import { unitDues } from "@/lib/units";
import { JobShiftOverlay } from "@/components/game/JobShiftOverlay";
import { toast } from "sonner";
import { achievementsList, relRequest } from "@/lib/phoneApps";
import { WorldMap } from "@/components/WorldMap";
import { playerEmergencyRespawn } from "@/lib/playerEmergency";
import { locationPoint } from "@/components/WorldMap3DScene";
import { Bar, Action, ding } from "@/components/game/GamePrimitives";
import { AnimWheel } from "@/components/game/AnimWheel";
import { CameraButtons, InfoStrip } from "@/components/game/CityHud";
import { useUpdatesUnread } from "@/components/game/Phone";
import { HomeScene, animationForActivity } from "@/components/game/HomeScene";
import { InventoryPanel, MarketPanel, TradingPanel, EncounterModal, RosterDrawer, SocialFeed } from "@/components/game/GamePanels";
import { KnockNotifier } from "@/components/game/KnockNotifier";
import { AdminOverlay } from "@/components/game/AdminOverlay";
import { TopHud, LocationSheet, BottomNav, NeedsSheet, PhoneSheet, ActivityBar, STATS, type Activity } from "@/components/game/GameHud";
import { getCurrentUser, getMyPlayer, getLocations, getMyHome, returnHome, type Player, type Location } from "@/lib/game";
import { getHustleState, hustleAction, tickHustle, getLagosLeaderboard, sendLagosChat, subscribeLagosChat, formatNaira, transferLagosCash, setLagosPresence, ensureLagosSystems, beginHomeAction, cancelHomeAction, beginWorkShift, cancelWorkShift, getWorkStatus, isWorkJob, WORK_JOBS, getPlayerJobStatus, startPlayerJobShift, skipPlayerJobToday, completePlayerJobInteraction, endPlayerJobShift, type PlayerJobStatus, type HustleState, type LeaderboardRow, type NearbyPlayer } from "@/lib/lagosHustle";

export const Route=createFileRoute("/game")({
 component:Game,
 head:()=>({meta:[
  {title:"Your City — Oasis City RP"},
  {name:"description",content:"Live, explore, meet other players and build your life in Oasis City."},
  {property:"og:title",content:"Your City — Oasis City RP"},
  {property:"og:description",content:"Live, explore, meet other players and build your life in Oasis City."},
  {property:"og:type",content:"website"},
  {name:"twitter:card",content:"summary"},
 ]}),
});
const PANEL_TABS=[["dashboard","Life"],["market","Market"],["trading","Trading"],["social","Social"],["inventory","Inventory"],["housing","Housing"]] as const;

function Game(){
 const navigate=useNavigate();
 useEffect(()=>{
  const apply=(raw?:any)=>{let v=raw;try{if(!v)v=JSON.parse(localStorage.getItem("oasis-city-hud-layout-v1")||"{}");}catch{v={};}
   const keys=["identity","wallet","quick","joystick","actions","map","location"];
   for(const key of keys){const x=Math.max(-window.innerWidth*.45,Math.min(window.innerWidth*.45,Number(v?.[key+"X"]??0)||0));const y=Math.max(-window.innerHeight*.45,Math.min(window.innerHeight*.45,Number(v?.[key+"Y"]??0)||0));document.documentElement.style.setProperty("--hud-"+key+"-x",x+"px");document.documentElement.style.setProperty("--hud-"+key+"-y",y+"px");}
  };
  apply();const changed=(e:Event)=>apply((e as CustomEvent).detail);window.addEventListener("oasis-hud-layout-changed",changed);return()=>window.removeEventListener("oasis-hud-layout-changed",changed);
 },[]);
 const[player,setPlayer]=useState<Player|null>(null);
 const[state,setState]=useState<HustleState|null>(null);
 const[tab,setTab]=useState("world");
 const[needsOpen,setNeedsOpen]=useState(false);
 const[roadsReady,setRoadsReady]=useState(false);
 useEffect(()=>{let ok=true;const t=window.setTimeout(()=>ok&&setRoadsReady(true),3000);void Promise.all([loadFurn(ROADS),loadFurn(HIDE),loadFurn(MC_PINS)]).finally(()=>{if(ok)setRoadsReady(true);});return()=>{ok=false;window.clearTimeout(t);};},[]);
 const[needsTab,setNeedsTab]=useState<"Needs"|"Career">("Needs");
 const[phoneOpen,setPhoneOpen]=useState(false);
 const[phoneDestination,setPhoneDestination]=useState<"bank"|"messages"|"settings"|"stores"|"relations"|null>(null);
 const[unread,clearUnread]=useUpdatesUnread(!!player);
 const openPhone=(destination:"bank"|"messages"|"settings"|"stores"|"relations"|null=null)=>{setPhoneDestination(destination);setPhoneOpen(true);};
 const[homeSceneOpen,setHomeSceneOpen]=useState(false);
 const rideHome=async()=>{
  if(workLock.on){toast.info("You are on shift. End your shift first.");return;}
  try{
   const d=await unitDues();
   if(!d.length){toast.info("You do not have a home yet. Rent or buy one at the Auction House.");return;}
   const h=d[0]!;setTab("world");setPhoneOpen(false);
   toast.success("Booking a ride to your home ("+h.building_code.toUpperCase()+")...");
   window.dispatchEvent(new CustomEvent("lagos-ride-to-door",{detail:{code:h.building_code}}));
  }catch(e){toast.error((e as Error).message);}
 };
 useEffect(()=>{LAST_SEEN.inHome=homeSceneOpen;},[homeSceneOpen]);
 // Browsers only allow full screen after a tap, so ask on the first one (the installed app is already full screen).
 useEffect(()=>{if(typeof document==="undefined"||/OasisCityApp\//.test(navigator.userAgent))return;const go=()=>{try{const d=document.documentElement as any;if(!document.fullscreenElement&&(d.requestFullscreen||d.webkitRequestFullscreen))void(d.requestFullscreen?.({navigationUI:"hide"})??d.webkitRequestFullscreen?.());}catch{/* not allowed here */}};window.addEventListener("pointerup",go,{once:true});return()=>window.removeEventListener("pointerup",go);},[]);
 const spawnedRef=useRef(false);
 useEffect(()=>{if(!player||spawnedRef.current)return;spawnedRef.current=true;void(async()=>{try{const{data}=await(supabase as any).rpc("spawn_without_home");if(data?.moved){const p=await getMyPlayer();if(p){setPlayer(p);window.setTimeout(()=>window.dispatchEvent(new CustomEvent("lagos-teleport-location",{detail:{locationId:data.location_id}})),700);}}}catch{/* spawn stays where it was */}})();},[player]);
 useEffect(()=>{const open=()=>{if(workLock.on){toast.info("You are on shift. End your shift first.");return;}setHomeSceneOpen(true);};window.addEventListener("lagos-open-home",open);return()=>window.removeEventListener("lagos-open-home",open);},[]);
 useEffect(()=>{const open=()=>setPhoneOpen(true);window.addEventListener("lagos-open-phone",open);return()=>window.removeEventListener("lagos-open-phone",open);},[]);
 useEffect(()=>{const handler=(event:Event)=>{const p=(event as CustomEvent).detail?.player as NearbyPlayer|undefined;if(!p?.username)return;void relRequest(p.username,"friend").then(()=>toast.success("Friend request sent",{description:"Your request was sent to "+(p.display_name||p.username)+"."})).catch(e=>toast.error(e instanceof Error?e.message:"Could not send friend request."));};window.addEventListener("oasis-player-long-press",handler);return()=>window.removeEventListener("oasis-player-long-press",handler);},[]);
 useEffect(()=>{
  if(!player)return;
  let alive=true,channel:any=null;
  void getCurrentUser().then(user=>{
   if(!alive||!user?.id)return;
   channel=supabase.channel("oasis-admin-help-replies:"+user.id).on("postgres_changes",{event:"UPDATE",schema:"public",table:"admin_reports",filter:"reporter_user_id=eq."+user.id},payload=>{
    const row=payload.new as any;
    if(row?.resolution)toast.message("Admin response",{description:String(row.resolution).slice(0,240)});
   }).subscribe();
  }).catch(()=>{});
  return()=>{alive=false;if(channel)void supabase.removeChannel(channel);};
 },[player?.id]);
 const[locations,setLocations]=useState<Location[]>([]);
 const[locationName,setLocationName]=useState("Lagos Hustle");
 const hereLabel=useHereLabel(locationName);
 const[focusId,setFocusId]=useState<string|null>(null);
 const[gameClock,setGameClock]=useState(new Date());
 const[moneyFx,setMoneyFx]=useState<{text:string;positive:boolean}|null>(null);
 const[leaders,setLeaders]=useState<LeaderboardRow[]>([]);
 const[msg,setMsg]=useState("");
 const[rentSeconds,setRentSeconds]=useState(600);
 const[selectedPlayer,setSelectedPlayer]=useState<LeaderboardRow|null>(null);
 const[transfer,setTransfer]=useState("");
 const[nearby,setNearby]=useState<NearbyPlayer[]>([]);
 const[rosterOpen,setRosterOpen]=useState(false);
 const[selectedNearby,setSelectedNearby]=useState<NearbyPlayer|null>(null);
 const[encounter,setEncounter]=useState<{type:string;title:string}|null>(null);
 const[serverEvents,setServerEvents]=useState<any[]>([]);
 const[activity,setActivity]=useState<Activity|null>(null);
 const[activityProgress,setActivityProgress]=useState(0);
 const needsMutationAt=useRef(0);
 const[activityBusy,setActivityBusy]=useState(false);
 const[jobStatus,setJobStatus]=useState<PlayerJobStatus|null>(null);
 const[jobPrompt,setJobPrompt]=useState(false);
 const[jobPromptDismissed,setJobPromptDismissed]=useState(false);
 const[jobShift,setJobShift]=useState<{jobTitle:string;startedAt:string;scheduledEndAt:string;sceneCount:number}|null>(null);
 const[jobCommute,setJobCommute]=useState<"to-work"|"to-home"|null>(null);
 const[jobEndBusy,setJobEndBusy]=useState(false);

 useEffect(()=>{let alive=true;void(async()=>{let u=null;try{u=await getCurrentUser();}catch{if(alive)await navigate({to:"/login"});return;}if(!u){if(alive)await navigate({to:"/login"});return;}let p=null;try{p=await getMyPlayer();}catch(e){if(alive)toast.error("Your account is signed in, but your character could not be loaded. Please retry.");return;}if(!alive)return;if(!p){await navigate({to:"/create-character"});return;}setPlayer(p);if(!alive)return;try{setState(await getHustleState());}catch{toast.error("Some game data could not be loaded. Your login is still active; refresh to retry.");}if(alive)setHomeSceneOpen(false);})();return()=>{alive=false;};},[navigate]);
 useEffect(()=>{const requestLandscape=()=>{const orientation=(window.screen as any).orientation;if(typeof orientation?.lock==="function")void orientation.lock("landscape").catch(()=>{});};window.addEventListener("pointerdown",requestLandscape,{once:true,passive:true});return()=>window.removeEventListener("pointerdown",requestLandscape);},[]);
 useEffect(()=>{const t=window.setInterval(()=>setGameClock(new Date()),30000);return()=>window.clearInterval(t);},[]);
 useEffect(()=>{let departure:number|undefined;const leaving=()=>{departure=window.setTimeout(()=>setHomeSceneOpen(false),2800);};const arrived=()=>{setHomeSceneOpen(false);setPhoneOpen(false);toast.success("You have arrived. Your destination entrance is ready.");};window.addEventListener("lagos-ride-arriving",leaving);window.addEventListener("lagos-ride-arrival",arrived);return()=>{if(departure)window.clearTimeout(departure);window.removeEventListener("lagos-ride-arriving",leaving);window.removeEventListener("lagos-ride-arrival",arrived);};},[]);
 useEffect(()=>{if(!player)return;void getLocations().then(rows=>{setLocations(rows);setLocationName(rows.find(x=>x.id===player.location_id)?.name??"Lagos Hustle");}).catch(()=>setLocationName("Lagos Hustle"));},[player?.location_id]);

 // Server presence heartbeat + incoming nearby chat. The live roster itself comes from the single WorldMap (its presence channel).
 useEffect(()=>{
  if(!player)return;
  void ensureLagosSystems().catch(()=>{});
  void getLagosLeaderboard().then(setLeaders).catch(()=>{});
  void setLagosPresence(player.location_id,true).catch(()=>{});
  const t=window.setInterval(()=>{void setLagosPresence(player.location_id,true).catch(()=>{});},15000);
  const unsubscribe=subscribeLagosChat(m=>{if(m.player_id===player.id)return;if(m.location_id&&m.location_id!==player.location_id)return;toast(m.display_name+": "+m.message);});
  return()=>{window.clearInterval(t);unsubscribe();};
 },[player?.id,player?.location_id]);
 const lastStarveHint=useRef(0);
 useEffect(()=>{if(!player)return;const t=window.setInterval(()=>{const requestAt=Date.now();void tickHustle().then(s=>{if(s&&requestAt>=needsMutationAt.current){setState(s);if(s.evicted)toast.warning("Landlord eviction: you have been moved to Tier 1.");if(s.hospitalized){const now=Date.now();if(now-lastStarveHint.current>10*60000){lastStarveHint.current=now;toast.warning("You are starving or very weak. Eat something to recover. Nothing has been charged.");}}if(s.active_event)toast.info(s.active_event);}}).catch(()=>{});},15000);return()=>window.clearInterval(t);},[player?.id]);
 useEffect(()=>{void import("@/lib/lagosHustle").then(async m=>{try{setServerEvents(await m.getActiveEvents())}catch{}});const ch=supabase.channel("lagos-server-events").on("postgres_changes",{event:"*",schema:"public",table:"active_events"},payload=>setServerEvents(x=>[payload.new,...x].filter(e=>new Date(e.expires_at)>new Date())));void ch.subscribe();return()=>{void supabase.removeChannel(ch)}},[]);
 useEffect(()=>{if(!player)return;const t=window.setInterval(()=>{if(Math.random()<0.18){const pool=[["checkpoint","LASTMA / Task Force Checkpoint"],["agbero","Agbero Fare Increase"],["tech_client","Unexpected Tech Client"],["pickpocket","Street Pickpocket"]];const e=pool[Math.floor(Math.random()*pool.length)];if(e&&e[0]!==undefined&&e[1]!==undefined)setEncounter({type:e[0],title:e[1]})}},60000);return()=>window.clearInterval(t)},[player?.id]);
 useEffect(()=>{if(!state)return;const t=window.setInterval(()=>setRentSeconds(Math.max(0,Math.floor((new Date(state.rent_due_at).getTime()-Date.now())/1000))),1000);return()=>window.clearInterval(t);},[state?.rent_due_at]);

 // Daily employment reminder and resumable 30-minute job shifts use Lagos local time on the server.
 useEffect(()=>{
  if(!player)return;
  let alive=true;
  const check=async()=>{
   try{
    const s=await getPlayerJobStatus();if(!alive)return;setJobStatus(s);
    if(s.shift?.status==="working"){
     setJobShift({jobTitle:s.job?.title??"Work shift",startedAt:s.shift.started_at,scheduledEndAt:s.shift.scheduled_end_at,sceneCount:s.shift.scene_count??0});
     setJobPrompt(false);
    }else if(s.hired&&s.eligible_window&&!s.already_today&&!jobPromptDismissed){setJobPrompt(true);}
    else if(s.already_today||!s.eligible_window){setJobPrompt(false);}
   }catch{}
  };
  void check();const t=window.setInterval(()=>void check(),15000);
  return()=>{alive=false;window.clearInterval(t);};
 },[player?.id,jobPromptDismissed]);
 useEffect(()=>{workLock.on=!!jobShift;return()=>{workLock.on=false;};},[jobShift]);
 // the cab has dropped us at the workplace: start the shift and walk into the building
 useEffect(()=>{
  const arrived=(e:Event)=>{const loc=(e as CustomEvent).detail?.locationId;void getPlayerJobStatus().then(status=>{setJobStatus(status);if(status.shift?.status==="working"){setJobShift({jobTitle:status.job?.title??"Work shift",startedAt:status.shift.started_at,scheduledEndAt:status.shift.scheduled_end_at,sceneCount:status.shift.scene_count??0});window.dispatchEvent(new CustomEvent("lagos-open-interior",{detail:{locationId:loc}}));}}).catch(()=>{});};
  window.addEventListener("lagos-job-arrived",arrived);return()=>window.removeEventListener("lagos-job-arrived",arrived);
 },[]);
 const startDailyJob=async()=>{
  try{
   const s=await startPlayerJobShift();
   setJobShift(null);
   // leave whatever interior we are in, then the cab comes to the door
   window.dispatchEvent(new CustomEvent("lagos-close-interior"));
   setJobPrompt(false);setPhoneOpen(false);setHomeSceneOpen(false);setJobCommute(null);
   const p=await getMyPlayer();if(p)setPlayer(p);
   window.setTimeout(()=>window.dispatchEvent(new CustomEvent("lagos-book-ride",{detail:{locationId:s.workplace_location_id,mode:"job"}})),1500);
   toast.success("Your ride is here",{description:(s.cross_city_commute?"Your employer shuttle is taking you across to ":"Your driver is taking you to ")+(s.workplace_name||"your workplace")+". Your 30-minute shift begins when you arrive."});
  }catch(e){toast.error(e instanceof Error?e.message:"Unable to start today's shift.");}
 };
 const skipDailyJob=async()=>{
  try{await skipPlayerJobToday();setJobPrompt(false);setJobPromptDismissed(true);toast("You skipped work today.");const s=await getPlayerJobStatus();setJobStatus(s);}
  catch(e){toast.error(e instanceof Error?e.message:"Could not skip today's shift.");}
 };
 const finishDailyJob=async(early:boolean)=>{
  if(jobEndBusy)return;setJobEndBusy(true);
  try{
   const result=await endPlayerJobShift(early);setJobShift(null);window.dispatchEvent(new CustomEvent("lagos-close-interior"));setJobCommute("to-home");
   const p=await getMyPlayer();if(p)setPlayer(p);
   setJobStatus(await getPlayerJobStatus());
   toast.success(early?"Shift closed early":"Workday complete",{description:"You earned "+formatNaira(result.payout)+(result.tax?" after "+formatNaira(result.tax)+" income tax":"")+(early?" for "+Math.floor(result.seconds_worked/60)+" minutes of work.":" full pay.")+(result.cross_city_return?" Your employer shuttle is taking you back to "+(result.return_terminal_name||"your home city")+".":" Your ride is taking you home.")});
   setJobCommute(null);
  }catch(e){toast.error(e instanceof Error?e.message:"Unable to close your shift.");}
  finally{setJobEndBusy(false);}
 };
 const submitWorkScene=async(choice:"careful"|"quick"|"collaborate")=>{
  try{const result:any=await completePlayerJobInteraction(choice);setJobShift(s=>s?{...s,sceneCount:Number(result.scene_number??s.sceneCount+1)}:s);toast.success("Work interaction completed", {description:result.message||"Your response was recorded."});}
  catch(e){toast.error(e instanceof Error?e.message:"Could not save your work response.");}
 };

 // Resume a work shift that was running when the page was closed or refreshed.
 useEffect(()=>{
  if(!player)return;
  void getWorkStatus().then(s=>{
   if(!s.active||!s.action||activity)return;
   const duration=Number(s.duration_seconds??30),left=Number(s.seconds_left??0);
   setActivity({id:s.action,label:WORK_JOBS[s.action]?.label??"Work shift",duration,started:Date.now()-(duration-left)*1000,kind:"work"});
  }).catch(()=>{});
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[player?.id]);

 const flashMoney=(text:string,positive:boolean)=>{setMoneyFx({text,positive});window.setTimeout(()=>setMoneyFx(null),1100);};
 const refresh=async()=>{const[s,p]=await Promise.all([getHustleState(),getMyPlayer()]);setState(s);if(p)setPlayer(p);};
 const refreshRef=useRef(refresh);refreshRef.current=refresh;
 const sendWorldChat=async()=>{
  if(!player)return;
  const raw=msg.trim();if(!raw)return;
  const [command,...rest]=raw.split(/\\s+/);const arg=rest.join(" ").trim();const cmd=command.toLowerCase();
  try{
   if(cmd==="/commands"||cmd==="/help-commands"){
    toast("World chat commands",{description:"/help [message] · /respawn · /players · /where · /me [action] · /chat · /friends · /admin · /helpqueue"});
   }else if(cmd==="/respawn"){
    const result=await playerEmergencyRespawn();
    const updated=await getMyPlayer();if(updated)setPlayer(updated);
    window.dispatchEvent(new CustomEvent("oasis-hospital-respawn",{detail:{locationId:(result as any)?.location_id}}));
    toast.success("Hospital respawn",{description:(result as any)?.message||"You have been moved to the hospital."});
   }else if(cmd==="/help"){
    const description=arg||"Player requested an admin's assistance from World Chat.";
    const {error}=await (supabase as any).rpc("submit_player_report",{_reported_player_id:null,_category:"World Chat Admin Help",_description:description,_evidence:{source:"world_chat",player_id:player.id,user_id:player.user_id??null,display_name:player.display_name||player.username,location_id:player.location_id}});
    if(error)throw error;
    toast.success("Admin help request sent",{description:"Your request has been added to the admin reports queue."});
   }else if(cmd==="/friends"){
    openPhone("relations");
   }else if(cmd==="/chat"){
    window.dispatchEvent(new CustomEvent("oasis-open-world-chat"));
    toast.message("Nearby chat opened.");
   }else if(cmd==="/helpqueue"){
    window.dispatchEvent(new CustomEvent("oasis-open-admin-help-centre"));
   }else if(cmd==="/admin"){
    await navigate({to:"/admin"});
   }else if(cmd==="/players"){
    toast("Players at your location",{description:nearby.length?nearby.map(p=>p.display_name||p.username).slice(0,8).join(", "):"No other players are nearby right now."});
   }else if(cmd==="/where"){
    toast("Your current location",{description:hereLabel});
   }else if(cmd==="/me"){
    if(!arg)throw new Error("Usage: /me [action]");
    await sendLagosChat(player.id,player.display_name||player.username||"Player",`* ${player.display_name||player.username||"Player"} ${arg} *`,player.location_id);
   }else if(cmd.startsWith("/")){
    throw new Error("Unknown command. Type /commands to see available commands.");
   }else{
    await sendLagosChat(player.id,player.display_name||player.username||"Player",raw,player.location_id);
   }
   setMsg("");
  }catch(e){toast.error(e instanceof Error?e.message:"Could not send world chat command.");}
 };
 useEffect(()=>{const h=()=>{void refreshRef.current().catch(()=>undefined);};window.addEventListener("lagos-refresh-player",h);const t=window.setInterval(h,15000);return()=>{window.removeEventListener("lagos-refresh-player",h);window.clearInterval(t);};},[]);
 const resolveEncounter=async(choice:string)=>{if(!encounter)return;try{const {data,error}=await supabase.rpc("lagos_apply_encounter",{_event_type:encounter.type,_choice:choice});if(error)throw error;toast.success("Encounter resolved",{description:(typeof data==="object"&&data!==null&&!Array.isArray(data)&&data["success"])?"You handled it successfully.":"The street did not go your way."});setEncounter(null);await refresh()}catch(e){toast.error(e instanceof Error?e.message:"Encounter failed")}};
 const sendTo=async(id:string,amount:number)=>{if(!id||!Number.isFinite(amount)||amount<=0)throw new Error("Enter a valid recipient and amount.");await transferLagosCash(id,amount);ding("down");toast.success("Naira sent");await refresh()};

 // One server-timed activity pipeline for both home actions and work shifts.
 const achSeen=useRef(new Set<string>());
 const startRef=useRef<(a:string,l:string,d:number)=>void>(()=>{});
 const startActivity=async(action:string,label:string,duration:number)=>{
  if(activityBusy||activity)return;
  setActivityBusy(true);
  try{
   const kind:"home"|"work"=isWorkJob(action)?"work":"home";
   const data=kind==="work"?await beginWorkShift(action):await beginHomeAction(action);
   setActivity({id:action,label,duration:Number(data?.duration_seconds??duration),started:Date.now(),kind});
   setActivityProgress(0);
  }catch(e){toast.error(e instanceof Error?e.message:"Unable to start activity.");}
  finally{setActivityBusy(false);}
 };
 useEffect(()=>{
  if(!activity)return;
  const timer=window.setInterval(()=>{
   const p=Math.min(1,(Date.now()-activity.started)/(activity.duration*1000));
   setActivityProgress(p);
   if(p>=1){
    window.clearInterval(timer);
    void(async()=>{
     try{
      const result=await hustleAction(activity.id);
      needsMutationAt.current=Date.now();
      toast.success(activity.label,{description:result.message+(result.reward?" +"+formatNaira(result.reward):"")+(result.cost?" · -"+formatNaira(result.cost):"")});
      if(result.reward){flashMoney("+"+formatNaira(result.reward),true);ding("up");}
      else if(result.cost){flashMoney("-"+formatNaira(result.cost),false);ding("down");}
      await refresh();
      if(activity.kind==="work")void getLagosLeaderboard().then(setLeaders).catch(()=>{});
      // pay out any achievement this activity just unlocked
      void achievementsList().then(list=>{
       const seen=achSeen.current,fresh=list.filter(a=>a.earned&&seen.size>0&&!seen.has(a.key));
       list.forEach(a=>{if(a.earned)seen.add(a.key);});
       if(!seen.size)seen.add("_");
       fresh.forEach(a=>{toast.success("🏆 "+a.title,{description:a.description+" · +"+formatNaira(a.reward)});flashMoney("+"+formatNaira(a.reward),true);});
       if(fresh.length)void refresh();
      }).catch(()=>{});
     }catch(e){toast.error(e instanceof Error?e.message:"Activity failed.");}
     finally{setActivity(null);setActivityProgress(0);}
    })();
   }
  },100);
  return()=>window.clearInterval(timer);
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[activity]);
 const cancelActivity=()=>{
  if(!activity)return;
  const cancel=activity.kind==="work"?cancelWorkShift():cancelHomeAction();
  void cancel.catch(e=>toast.error(e instanceof Error?e.message:"Cancel failed."));
  setActivity(null);setActivityProgress(0);
 };
 startRef.current=(a,l,d)=>void startActivity(a,l,d);
 useEffect(()=>{const D:Record<string,number>={eat_amala:8,bath:12,restroom:5,sleep:30,watch_tv:10,workout:20,play_games:12,dance:15};const h=(e:Event)=>{const d=(e as CustomEvent).detail as{action:string;label:string};if(d?.action)startRef.current(d.action,d.label,D[d.action]??10);};window.addEventListener("oasis:home",h);return()=>window.removeEventListener("oasis:home",h);},[]);
 const startJobFromSheet=(action:string,label:string,seconds:number)=>{setNeedsOpen(false);void startActivity(action,label,seconds);};

 const spots=useMemo(()=>{
  const cur=locations.find(l=>l.id===player?.location_id);
  if(!cur)return[] as Location[];
  const[cx,cz]=locationPoint(cur);
  return locations.filter(l=>l.id!==cur.id).map(l=>{const[x,z]=locationPoint(l);return{l,d:Math.hypot(x-cx,z-cz)};}).sort((a,b)=>a.d-b.d).slice(0,4).map(s=>s.l);
 },[locations,player?.location_id]);

 const tier=["","Mushin Face-Me-I-Face-You","Yaba Studio Self-Contain","Lekki Phase 1 Luxury Flat","Ikoyi Penthouse / Banana Island Mansion"][state?.housing_tier??1];
 const rentClock=Math.floor(rentSeconds/60)+":"+String(rentSeconds%60).padStart(2,"0");
 if(!player)return <div className="grid min-h-screen place-items-center bg-[#05030a] text-white">Entering Lagos Hustle...</div>;
 const panelOpen=tab!=="world"&&tab!=="map"&&tab!=="phone";
 const mapOpen=tab==="map";
 const mood=Number(player.happiness??player.mood??90);
 return <main className="oasis-hud relative h-[100dvh] min-h-0 overflow-hidden bg-[#05030a] text-white">
  {moneyFx&&<motion.div initial={{y:20,opacity:0,scale:.8}} animate={{y:-35,opacity:1,scale:1}} exit={{opacity:0}} className={"pointer-events-none fixed left-1/2 top-24 z-[200] -translate-x-1/2 rounded-full px-4 py-2 text-lg font-black shadow-2xl "+(moneyFx.positive?"bg-emerald-400 text-black":"bg-red-400 text-black")}>{moneyFx.text}</motion.div>}
  {state&&Math.min(Number(state.hunger),Number(state.energy),Number(state.hygiene),Number(state.bladder),Number(state.fun),Number(state.social))<10&&<motion.div initial={{opacity:0}} animate={{opacity:[0,.35,0,.25,0]}} transition={{duration:1.2,repeat:Infinity}} className="pointer-events-none fixed inset-0 z-[150] border-[5px] border-red-500/60 bg-red-500/5"/>}

  {/* The single, full-screen 3D world. It switches to its map UI when the Map tab is active. */}
  <div className={"fixed inset-0 "+(mapOpen?"z-[80]":"z-0")}>{roadsReady&&<WorldMap player={{...player,energy:Number(state?.energy??player.energy??100)}} onPlayerChange={setPlayer} immersive={!mapOpen} embedded focusLocationId={focusId} onNearby={setNearby} {...(activity?{avatarAnimation:animationForActivity(activity.id)}:{})}/>}</div>

  <KnockNotifier/>
  <AdminOverlay myPlayerId={String(player.id)} myLocationId={String(player.location_id??"")}/>
  {!homeSceneOpen&&!panelOpen&&<ViewKey/>}
  {!mapOpen&&!homeSceneOpen&&!panelOpen&&<><CameraButtons/><InfoStrip id={String(player.id).replace(/\D/g,"").slice(0,5)||String(player.id).slice(0,5)} city="Oasis City RP" clock={gameClock} {...(Number(state?.energy??100)<20?{warning:"Low energy"}:Number(state?.hunger??100)<20?{warning:"Hungry"}:{})}/></>}
  {!homeSceneOpen&&<DailyReward ready={!!player}/>}
  {!homeSceneOpen&&<NewcomerGuide ready={!!player}/>}
  <CityEditorPanel cityId={cityOfLocation(locations.find(l=>l.id===player.location_id))}/>
  {!mapOpen&&!homeSceneOpen&&!panelOpen&&<TopHud player={player} state={state} balance={Number(state?.balance??player.balance??0)} unread={unread} onOpenProfile={()=>{setNeedsTab("Needs");setNeedsOpen(true);}} onCash={()=>openPhone("bank")} onPremium={()=>openPhone("stores")} onNotifications={()=>openPhone("messages")} onSettings={()=>openPhone("settings")}/>}
  {!mapOpen&&!homeSceneOpen&&!panelOpen&&<LocationSheet locationName={hereLabel} mood={state?.active_event||"A new day in Lagos. Make it count."} spots={spots} onSpot={l=>{setFocusId(String(l.id));setTab("map");}} players={nearby} locationId={String(player.location_id??"")} youName={player.display_name||player.username||"You"} onOpenPeople={()=>setRosterOpen(true)} onSelectPlayer={setSelectedNearby} msg={msg} setMsg={setMsg} onSend={()=>{void sendWorldChat();}} onGoHome={()=>void rideHome()} onGoTo={()=>setTab("map")}/>}
  {activity&&!homeSceneOpen&&<ActivityBar activity={activity} progress={activityProgress} onCancel={cancelActivity} className={mapOpen?"bottom-[84px] left-3 right-3":"left-[168px] right-3 top-[76px]"}/>}
  {!mapOpen&&!homeSceneOpen&&!panelOpen&&<BottomNav onPhone={()=>openPhone()} onBag={()=>setTab("inventory")}/>}

  {panelOpen&&<div className="fixed inset-x-2 bottom-[84px] top-[60px] z-[85] overflow-y-auto rounded-[1.5rem] border border-white/10 bg-[#080a0c]/95 shadow-2xl backdrop-blur-xl">
   <div className="sticky top-0 z-10 flex gap-1.5 overflow-x-auto border-b border-white/10 bg-[#080a0c]/95 p-2">{PANEL_TABS.map(([id,label])=><button key={id} onClick={()=>setTab(id)} className={"shrink-0 rounded-full px-3 py-1.5 text-[11px] font-black "+(tab===id?"bg-emerald-400 text-black":"bg-white/10")}>{label}</button>)}<button onClick={()=>setTab("world")} className="ml-auto shrink-0 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-black">✕</button></div>
   {tab==="dashboard"?<div className="p-3"><h2 className="mb-3 text-lg font-black">Your life</h2>{state&&<div className="grid grid-cols-2 gap-2">{STATS.map(([k,l,i])=><Bar key={k} label={l??""} value={Number(state[k])} icon={i}/>)}</div>}<div className="mt-3 space-y-2"><Action icon={Home} title="Ride home" sub={(tier??"Starter housing")+" · walk to your door to go in"} onClick={()=>void rideHome()}/><Action icon={BriefcaseBusiness} title="Career ladder" sub="Server-timed shifts · build your skills and income" onClick={()=>{setNeedsTab("Career");setNeedsOpen(true);}}/></div></div>
   :tab==="market"?<MarketPanel onRefresh={refresh}/>
   :tab==="trading"?<TradingPanel onRefresh={refresh}/>
   :tab==="social"?<div className="p-3"><SocialFeed/></div>
   :tab==="inventory"?<InventoryPanel onRefresh={refresh}/>
   :tab==="housing"?<div className="p-4"><h2 className="mb-2 text-lg font-black">Housing</h2><p className="text-xs text-white/50">{tier} · Rent due in {rentClock}</p></div>:null}
  </div>}

  <AnimWheel/>
  {homeSceneOpen&&<HomeScene player={player} housingTier={state?.housing_tier??1} state={state} balance={Number(state?.balance??player.balance??0)} mood={mood} onExit={()=>{setHomeSceneOpen(false);void(async()=>{try{await returnHome();const hp=await getMyPlayer();if(hp)setPlayer(hp);}catch{/* keep current location */}})();}} onOpenPhone={()=>setPhoneOpen(true)} onOpenNeeds={()=>{setNeedsTab("Needs");setNeedsOpen(true);}} onAction={(id,label,duration)=>void startActivity(id,label,duration)} action={activity} progress={activityProgress} onCancel={cancelActivity}/>}
  {needsOpen&&<NeedsSheet key={needsTab} state={state} players={nearby} initialTab={needsTab} busy={activityBusy||!!activity} onClose={()=>setNeedsOpen(false)} onStartJob={startJobFromSheet} onSelectPlayer={p=>{setNeedsOpen(false);setSelectedNearby(p);}}/>}
  {phoneOpen&&<PhoneSheet player={player} locations={locations} nearby={nearby} balance={Number(state?.balance??player.balance??0)} {...(phoneDestination?{initialApp:phoneDestination}:{})} unread={unread} onUpdatesSeen={clearUnread} onClose={()=>setPhoneOpen(false)} onTransfer={sendTo} onShowOnMap={id=>{setFocusId(id);setTab("map");setPhoneOpen(false);}} onPlayerUpdate={setPlayer}/>}
  {jobPrompt&&!jobShift&&<div className="fixed inset-0 z-[185] grid place-items-center bg-black/70 p-4 backdrop-blur-sm"><div className="w-full max-w-sm rounded-[2rem] border border-emerald-300/20 bg-[#0b1718] p-5 text-white shadow-2xl"><div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[.18em] text-emerald-300"><BriefcaseBusiness size={15}/> Work reminder · Lagos time</div><h2 className="mt-3 text-2xl font-black">Time to go to work?</h2><p className="mt-2 text-sm leading-relaxed text-white/65">Your {jobStatus?.job?.title??"job"} shift is ready. Accept and your ride will pick you up from home and take you to work. You'll be on duty for 30 minutes.</p><div className="mt-4 rounded-2xl bg-white/[.06] p-3"><div className="text-[10px] text-white/45">FULL SHIFT PAY</div><div className="mt-1 text-xl font-black text-emerald-300">{formatNaira(Number(jobStatus?.job?.base_pay??0))}</div><div className="mt-1 text-[10px] text-white/45">Start between 9:00 AM and 11:00 AM · Early finish is paid proportionally</div></div><div className="mt-4 grid grid-cols-2 gap-2"><button onClick={()=>void skipDailyJob()} className="rounded-xl bg-white/10 py-3 text-xs font-black">Skip work today</button><button onClick={()=>void startDailyJob()} className="rounded-xl bg-emerald-400 py-3 text-xs font-black text-black">Accept & go to work</button></div><button onClick={()=>{setJobPrompt(false);setJobPromptDismissed(true);}} className="mt-3 w-full py-2 text-[10px] text-white/45">Remind me later</button></div></div>}
  {jobShift&&<JobShiftOverlay jobTitle={jobShift.jobTitle} startedAt={jobShift.startedAt} scheduledEndAt={jobShift.scheduledEndAt} sceneCount={jobShift.sceneCount} onChoice={submitWorkScene} onEnd={finishDailyJob}/>}
  {jobCommute&&<div className="fixed inset-0 z-[195] grid place-items-center bg-[#06110f]/85 p-6 text-center text-white backdrop-blur-xl"><div className="w-full max-w-xs rounded-[2rem] border border-emerald-300/20 bg-[#0d2422] p-6 shadow-2xl"><div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-emerald-400/15 text-emerald-300"><BriefcaseBusiness size={30}/></div><h2 className="mt-4 text-xl font-black">{jobCommute==="to-work"?"Your ride is on the way":"Your shift is over"}</h2><p className="mt-2 text-xs leading-relaxed text-white/65">{jobCommute==="to-work"?"Your driver has picked you up. You're travelling to your workplace.":"Your driver is taking you home to rest, eat, chill or sleep."}</p><div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full w-full origin-left animate-[progress_7s_linear] rounded-full bg-emerald-400"/></div><div className="mt-3 text-[10px] font-bold text-emerald-200">{jobCommute==="to-work"?"EN ROUTE TO WORK":"RETURNING HOME"}</div></div></div>}
  {rosterOpen&&<RosterDrawer players={nearby} onSelect={p=>{setRosterOpen(false);setSelectedNearby(p);}} onClose={()=>setRosterOpen(false)}/>}
  {encounter&&<EncounterModal event={encounter} onClose={()=>setEncounter(null)} onResolve={choice=>void resolveEncounter(choice)}/>}

  {selectedNearby&&<div className="fixed inset-0 z-[165] grid place-items-end bg-black/65 p-3 backdrop-blur-sm" onClick={()=>setSelectedNearby(null)}><motion.div initial={{y:40,opacity:0}} animate={{y:0,opacity:1}} onClick={e=>e.stopPropagation()} className="w-full max-w-md rounded-[2rem] border border-white/10 bg-[#0c0911] p-5 shadow-2xl"><div className="flex items-center gap-3"><div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-purple-500/30 to-emerald-400/20 text-xl font-black">{(selectedNearby.display_name||selectedNearby.username||"?").slice(0,2).toUpperCase()}</div><div className="min-w-0 flex-1"><h2 className="truncate text-xl font-black">{selectedNearby.display_name||selectedNearby.username}</h2><p className="text-xs text-white/35">@{selectedNearby.username} · {selectedNearby.title||"Lagos resident"}</p></div><button onClick={()=>setSelectedNearby(null)} className="text-white/30">×</button></div><div className="mt-4 grid grid-cols-2 gap-2"><div className="rounded-xl bg-white/[.04] p-3"><small className="text-[9px] text-white/30">NET WORTH</small><b className="mt-1 block text-sm text-emerald-200">{formatNaira(selectedNearby.net_worth??0)}</b></div><div className="rounded-xl bg-white/[.04] p-3"><small className="text-[9px] text-white/30">HOUSING TIER</small><b className="mt-1 block text-sm text-amber-200">{selectedNearby.housing_tier??1}</b></div></div><div className="mt-4 flex gap-2"><input type="number" min="1" value={transfer} onChange={e=>setTransfer(e.target.value)} placeholder="Amount to send" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[.04] px-3 py-3 text-xs outline-none"/><button onClick={async()=>{try{await transferLagosCash(selectedNearby.user_id,Number(transfer),"cash");toast.success("Cash sent");setTransfer("");await refresh();}catch(e){toast.error(e instanceof Error?e.message:"Transfer failed.");}}} className="rounded-xl bg-emerald-500 px-4 py-3 text-xs font-black text-black">Send Cash</button></div></motion.div></div>}
  {selectedPlayer&&<div className="fixed inset-0 z-[100] grid place-items-end bg-black/65 p-3 backdrop-blur-sm" onClick={()=>setSelectedPlayer(null)}><motion.div initial={{y:40,opacity:0}} animate={{y:0,opacity:1}} onClick={e=>e.stopPropagation()} className="w-full max-w-md rounded-[2rem] border border-white/10 bg-[#0c0911] p-5 shadow-2xl"><div className="flex items-center gap-3"><div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-purple-500/30 to-emerald-400/20 text-xl font-black">{selectedPlayer.display_name.slice(0,2).toUpperCase()}</div><div className="min-w-0 flex-1"><h2 className="truncate text-xl font-black">{selectedPlayer.display_name}</h2><p className="text-xs text-white/35">@{selectedPlayer.username} · {selectedPlayer.background.replaceAll("_"," ")}</p></div><button onClick={()=>setSelectedPlayer(null)} className="text-white/30">×</button></div><div className="mt-4 grid grid-cols-2 gap-2"><div className="rounded-xl bg-white/[.04] p-3"><small className="text-[9px] text-white/30">NET WORTH</small><b className="mt-1 block text-sm text-emerald-200">{formatNaira(selectedPlayer.net_worth)}</b></div><div className="rounded-xl bg-white/[.04] p-3"><small className="text-[9px] text-white/30">HOUSING</small><b className="mt-1 block text-sm text-amber-200">{formatNaira(selectedPlayer.housing_value)}</b></div></div><div className="mt-4 flex gap-2"><input type="number" min="1" value={transfer} onChange={e=>setTransfer(e.target.value)} placeholder="Amount to send" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[.04] px-3 py-3 text-xs outline-none"/><button onClick={async()=>{try{const receiver=(selectedPlayer as LeaderboardRow & {user_id?:string}).user_id;if(!receiver)throw new Error("Player transfer ID unavailable.");await transferLagosCash(receiver,Number(transfer),"cash");toast.success("Cash sent");setTransfer("");await refresh();}catch(e){toast.error(e instanceof Error?e.message:"Transfer failed.");}}} className="rounded-xl bg-emerald-500 px-4 py-3 text-xs font-black text-black">Send Cash</button></div><p className="mt-2 text-[9px] text-white/25">Direct transfers use a secure Supabase RPC.</p></motion.div></div>}
 </main>;
}

/** Quick switch between third-person and first-person camera (also in Phone → Settings → Camera). */
function ViewKey(){
 const[first,setFirst]=useState(()=>{try{return loadSettings().view==="first";}catch{return false;}});
 useEffect(()=>{const f=()=>{try{setFirst(loadSettings().view==="first");}catch{/* ignore */}};window.addEventListener("phone-settings-changed",f);return()=>window.removeEventListener("phone-settings-changed",f);},[]);
 useEffect(()=>{const k=(e:KeyboardEvent)=>{const t=e.target as HTMLElement|null;if(e.key.toLowerCase()!=="v"||e.ctrlKey||e.metaKey||e.altKey||t?.closest("input,textarea,select,[contenteditable]"))return;try{const n={...loadSettings(),view:loadSettings().view==="first"?"third" as const:"first" as const};saveSettings(n);setFirst(n.view==="first");}catch{/* ignore */}};window.addEventListener("keydown",k);return()=>window.removeEventListener("keydown",k);},[]);
 void first;return null;
}
