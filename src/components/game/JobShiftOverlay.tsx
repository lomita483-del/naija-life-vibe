import { useEffect, useRef, useState } from "react";
import { BriefcaseBusiness, MessageSquareText } from "lucide-react";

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
 // A slim banner at the top so the workplace stays visible; a work scene opens as a small card at the bottom.
 return <div className="pointer-events-none fixed inset-x-0 top-0 z-[190] flex flex-col items-center gap-2 p-2">
  <section className="pointer-events-auto w-full max-w-md overflow-hidden rounded-2xl border border-emerald-300/25 bg-[#0b1718]/95 text-white shadow-xl">
   <div className="flex items-center gap-3 px-3 py-2">
    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-400/15 text-emerald-300"><BriefcaseBusiness size={16}/></span>
    <div className="min-w-0 flex-1"><b className="block truncate text-xs">On duty · {jobTitle}</b><div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-emerald-400 transition-all" style={{width:(progress*100)+"%"}}/></div></div>
    <div className="text-right"><strong className="block text-base tabular-nums leading-none text-emerald-300">{mins}:{secs}</strong><span className="text-[8px] text-white/45">{sceneCount}/5 tasks</span></div>
    <button onClick={()=>{ended.current=true;onEnd(true);}} className="shrink-0 rounded-lg bg-white/10 px-2 py-1.5 text-[9px] font-black">End early</button>
   </div>
  </section>
  {scene&&<section className="pointer-events-auto fixed inset-x-3 bottom-4 mx-auto max-w-md rounded-2xl border border-amber-300/25 bg-[#17140a]/95 p-3 text-white shadow-2xl">
   <div className="flex items-center gap-2 text-xs font-black text-amber-200"><MessageSquareText size={14}/> Work scene · {sceneCount+1}</div>
   <h3 className="mt-1.5 text-sm font-black">{scene.title}</h3><p className="mt-1 text-[11px] leading-relaxed text-white/70">{scene.body}</p>
   <div className="mt-2 space-y-1.5">{scene.options.map(o=><button key={o.id} disabled={busy} onClick={()=>void choose(o.id)} className="w-full rounded-xl bg-white/10 px-3 py-2 text-left text-[11px] font-bold disabled:opacity-50">{o.label}</button>)}</div>
  </section>}
 </div>;
}
