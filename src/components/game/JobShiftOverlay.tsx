import { useEffect, useRef, useState } from "react";
import { BriefcaseBusiness, Clock3, Home, MessageSquareText, CarFront } from "lucide-react";

type Scene={title:string;body:string;options:{id:"careful"|"quick"|"collaborate";label:string;reply:string}[]};
const scenes:Scene[]=[
 {title:"A customer needs help",body:"A customer walks over with a request that needs attention. How do you handle it?",options:[{id:"careful",label:"Handle it carefully",reply:"You took your time and got the details right."},{id:"quick",label:"Work quickly",reply:"You cleared the request quickly and moved on."},{id:"collaborate",label:"Ask a colleague",reply:"You worked together and kept things moving."}]},
 {title:"Your supervisor checks in",body:"Your supervisor asks for an update while the team is busy. What's your response?",options:[{id:"careful",label:"Give a clear update",reply:"Your supervisor appreciates the clear report."},{id:"quick",label:"Give a quick summary",reply:"You gave a short update and returned to work."},{id:"collaborate",label:"Coordinate with the team",reply:"The team aligned and shared the workload."}]},
 {title:"A busy work period",body:"Work picks up and two tasks arrive at once. How will you manage them?",options:[{id:"careful",label:"Prioritise accuracy",reply:"You completed the important task accurately."},{id:"quick",label:"Clear the quick task first",reply:"You made fast progress on the queue."},{id:"collaborate",label:"Share the tasks",reply:"Your teamwork helped the department."}]},
 {title:"A colleague asks for support",body:"A colleague is behind schedule and asks if you can assist.",options:[{id:"careful",label:"Finish my current task first",reply:"You kept your own work organised."},{id:"quick",label:"Give a quick hand",reply:"You helped without slowing down the shift."},{id:"collaborate",label:"Work on it together",reply:"Your collaboration strengthened the team."}]},
 {title:"End-of-shift review",body:"You are asked what improvement would help the workplace.",options:[{id:"careful",label:"Improve quality checks",reply:"You suggested a practical quality improvement."},{id:"quick",label:"Reduce delays",reply:"You highlighted a way to speed up delivery."},{id:"collaborate",label:"Improve teamwork",reply:"You suggested better team coordination."}]}
];

export function JobShiftOverlay({jobTitle,startedAt,scheduledEndAt,sceneCount,onChoice,onEnd}:{jobTitle:string;startedAt:string;scheduledEndAt:string;sceneCount:number;onChoice:(choice:"careful"|"quick"|"collaborate")=>Promise<void>;onEnd:(early:boolean)=>void}){
 const [now,setNow]=useState(Date.now());
 const [scene,setScene]=useState<Scene|null>(null);
 const [busy,setBusy]=useState(false);
 const ended=useRef(false);
 const onEndRef=useRef(onEnd);
 useEffect(()=>{onEndRef.current=onEnd;},[onEnd]);
 const start=new Date(startedAt).getTime(),end=new Date(scheduledEndAt).getTime();
 const elapsed=Math.max(0,Math.floor((now-start)/1000));
 const left=Math.max(0,Math.ceil((end-now)/1000));
 const mins=String(Math.floor(left/60)).padStart(2,"0"),secs=String(left%60).padStart(2,"0");
 const progress=Math.min(1,elapsed/1800);
 useEffect(()=>{const t=window.setInterval(()=>setNow(Date.now()),1000);return()=>window.clearInterval(t);},[]);
 useEffect(()=>{if(left===0&&!ended.current){const t=window.setTimeout(()=>{if(!ended.current){ended.current=true;onEndRef.current(false);}},2500);return()=>window.clearTimeout(t);}return undefined;},[left]);
 useEffect(()=>{if(sceneCount<5&&elapsed>=(sceneCount+1)*300){setScene(s=>s??scenes[Math.min(sceneCount,scenes.length-1)]??null);}},[elapsed,sceneCount]);
 const choose=async(id:"careful"|"quick"|"collaborate")=>{if(busy)return;setBusy(true);try{await onChoice(id);setScene(null);}finally{setBusy(false);}};
 return <div className="fixed inset-0 z-[190] flex items-end justify-center bg-black/65 p-3 backdrop-blur-sm sm:items-center">
  <section className="w-full max-w-md overflow-hidden rounded-[2rem] border border-emerald-300/20 bg-[#0b1718] text-white shadow-2xl">
   <div className="bg-gradient-to-r from-[#075b48] to-[#142e3c] p-4"><div className="flex items-center justify-between"><span className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[.18em] text-emerald-100"><BriefcaseBusiness size={14}/> On duty</span><span className="rounded-full bg-white/10 px-2 py-1 text-[9px]">30-minute shift</span></div><h2 className="mt-2 text-xl font-black">{jobTitle}</h2><p className="mt-1 text-[11px] text-white/65">Stay on duty until your shift ends to earn the full pay.</p></div>
   <div className="p-4"><div className="flex items-center justify-between"><span className="flex items-center gap-2 text-xs font-bold text-white/65"><Clock3 size={15}/> Time remaining</span><strong className="text-3xl tabular-nums text-emerald-300">{mins}:{secs}</strong></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-emerald-400 transition-all" style={{width:(progress*100)+"%"}}/></div><div className="mt-2 flex justify-between text-[9px] text-white/40"><span>{Math.floor(elapsed/60)} minutes worked</span><span>{sceneCount}/5 work interactions</span></div>
    <div className="mt-4 rounded-2xl bg-white/[.06] p-3"><div className="flex items-center gap-2 text-xs font-black"><CarFront size={15} className="text-emerald-300"/> You're at work</div><p className="mt-1 text-[10px] leading-relaxed text-white/55">Your shift is being recorded. Work interactions appear every five minutes. Your ride home is arranged when you finish.</p></div>
    {scene&&<div className="mt-4 rounded-2xl border border-amber-300/20 bg-amber-300/10 p-3"><div className="flex items-center gap-2 text-xs font-black text-amber-200"><MessageSquareText size={15}/> Work scene · {sceneCount+1}</div><h3 className="mt-2 text-sm font-black">{scene.title}</h3><p className="mt-1 text-xs leading-relaxed text-white/70">{scene.body}</p><div className="mt-3 space-y-2">{scene.options.map(o=><button key={o.id} disabled={busy} onClick={()=>void choose(o.id)} className="w-full rounded-xl bg-white/10 px-3 py-2.5 text-left text-[11px] font-bold hover:bg-white/15 disabled:opacity-50">{o.label}</button>)}</div></div>}
    <button onClick={()=>{ended.current=true;onEnd(true);}} className="mt-4 w-full rounded-xl border border-white/15 bg-white/10 py-3 text-xs font-black">End shift early & go home</button>
    <p className="mt-2 text-center text-[9px] text-white/35">Early departure pays only for the minutes completed.</p>
   </div>
  </section>
 </div>;
}
