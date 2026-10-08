import { FormEvent, useMemo, useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ChevronRight, UserRound, Crown, Bike } from "lucide-react";
import { createCharacter } from "@/lib/game";
import { initializeLagosHustle, type HustleBackground } from "@/lib/lagosHustle";

const avatars = [
  ["avatar-coral", "Coral", "CO"], ["avatar-emerald", "Emerald", "EM"], ["avatar-cobalt", "Cobalt", "CB"],
  ["avatar-gold", "Gold", "GO"], ["avatar-violet", "Violet", "VI"], ["avatar-sunset", "Sunset", "SU"],
] as const;
const genders = [["man", "Man"], ["woman", "Woman"], ["non_binary", "Non-binary"], ["prefer_not_to_say", "Prefer not to say"]] as const;

const backgrounds: {id:HustleBackground; title:string; subtitle:string; money:string; home:string; rent:string; stat:number; icon:string; trait:string}[] = [
  {id:"nepo_baby",title:"Nepo Baby",subtitle:"Island comfort, connections and expensive expectations.",money:"₦3,500,000",home:"2-Bedroom Lekki Apartment",rent:"₦200,000 / cycle",stat:100,icon:"💎",trait:"+15 Social Status · faster lifestyle decay"},
  {id:"lapo_hustler",title:"Lapo Hustler",subtitle:"Start from the street and build your own name.",money:"₦15,000",home:"Mushin Face-Me-I-Face-You",rent:"₦8,000 / cycle",stat:50,icon:"🔥",trait:"Higher stamina · street hustle perks"},
  {id:"japa_returnee",title:"Japa Returnee",subtitle:"Back home with savings, skills and tech ambition.",money:"₦500,000",home:"Yaba Self-Contain",rent:"₦45,000 / cycle",stat:75,icon:"✈️",trait:"High Tech Skill starting trait"},
];

export function CharacterForm() {
  const navigate = useNavigate();
  const [username,setUsername]=useState(""); const [displayName,setDisplayName]=useState("");
  const [gender,setGender]=useState<(typeof genders)[number][0]>("man");
  const [dateOfBirth,setDateOfBirth]=useState(""); const [avatar,setAvatar]=useState<(typeof avatars)[number][0]>("avatar-coral");
  const [background,setBackground]=useState<HustleBackground>("lapo_hustler");
  const [accountLocked,setAccountLocked]=useState(false); const [busy,setBusy]=useState(false); const [error,setError]=useState("");
  const today=useMemo(()=>new Date().toISOString().slice(0,10),[]);

  useEffect(()=>{void (async()=>{const {supabase}=await import("@/integrations/supabase/client");const {data:{user}}=await supabase.auth.getUser();const meta=user?.user_metadata as {username?:string;display_name?:string}|undefined;if(meta?.username)setUsername(String(meta.username));if(meta?.display_name)setDisplayName(String(meta.display_name));setAccountLocked(Boolean(meta?.username&&meta?.display_name));})();},[]);

  async function submit(event:FormEvent){
    event.preventDefault();setError("");
    const normalizedUsername=username.trim().toLowerCase(); const name=displayName.trim();
    if(!/^[a-z0-9_]{3,20}$/.test(normalizedUsername)){setError("Username must be 3–20 letters, numbers or underscores.");return;}
    if(name.length<2||name.length>30){setError("Display name must be 2–30 characters.");return;}
    if(!dateOfBirth||dateOfBirth>today){setError("Choose a valid date of birth.");return;}
    setBusy(true);
    try{await createCharacter({username:normalizedUsername,displayName:name,gender,dateOfBirth,avatar});await initializeLagosHustle(background);await navigate({to:"/game",replace:true});}
    catch(e){const m=e instanceof Error?e.message:"Unable to create character.";setError(m.toLowerCase().includes("username")?"That username is unavailable. Choose another one.":m.toLowerCase().includes("display_name")?"That in-game name is already taken. Choose another display name.":m);}
    finally{setBusy(false);}
  }
  return <main className="min-h-screen bg-[#050806] px-4 py-7 text-white sm:px-6 sm:py-10">
    <div className="mx-auto max-w-5xl">
      <div className="mb-7"><p className="text-xs font-black uppercase tracking-[.32em] text-emerald-300">LAGOS HUSTLE • CHARACTER CREATION</p><h1 className="mt-3 text-4xl font-black tracking-tight sm:text-6xl">Choose your life.</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-white/45">Your background changes your starting cash, housing, rent and vital stats. There is no fixed path — hustle your way up.</p></div>
      <form onSubmit={submit} className="grid gap-5 lg:grid-cols-[1fr_1.15fr]">
        <div className="rounded-[2rem] border border-white/10 bg-white/[.035] p-5 sm:p-7">
          <div className="mb-5 flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-300/10 text-emerald-300"><UserRound size={20}/></div><div><h2 className="font-black">Identity</h2><p className="text-xs text-white/35">How other players will know you.</p></div></div>
          <div className="space-y-4">
            <label className="block"><span className="mb-2 block text-[10px] font-black uppercase tracking-widest text-white/40">Username</span><input className="w-full rounded-2xl border border-white/10 bg-white/[.04] px-4 py-3.5 outline-none focus:border-emerald-300/50 disabled:opacity-50" value={username} onChange={e=>setUsername(e.target.value)} placeholder="@username" maxLength={20} disabled={accountLocked}/></label>
            <label className="block"><span className="mb-2 block text-[10px] font-black uppercase tracking-widest text-white/40">Display name</span><input className="w-full rounded-2xl border border-white/10 bg-white/[.04] px-4 py-3.5 outline-none focus:border-emerald-300/50 disabled:opacity-50" value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="e.g. John Smith" maxLength={30} disabled={accountLocked}/></label>
            <div><span className="mb-2 block text-[10px] font-black uppercase tracking-widest text-white/40">Gender</span><div className="grid grid-cols-2 gap-2">{genders.map(([v,l])=><button type="button" key={v} onClick={()=>setGender(v)} className={"rounded-xl border p-3 text-xs font-bold "+(gender===v?"border-emerald-300/60 bg-emerald-300/10 text-emerald-200":"border-white/10 bg-white/[.03] text-white/55")}>{l}</button>)}</div></div>
            <label className="block"><span className="mb-2 block text-[10px] font-black uppercase tracking-widest text-white/40">Date of birth</span><input className="w-full rounded-2xl border border-white/10 bg-white/[.04] px-4 py-3.5 outline-none focus:border-emerald-300/50" type="date" value={dateOfBirth} max={today} onChange={e=>setDateOfBirth(e.target.value)}/></label>
            <div><span className="mb-2 block text-[10px] font-black uppercase tracking-widest text-white/40">Avatar style</span><div className="grid grid-cols-3 gap-2">{avatars.map(([v,l,i])=><button type="button" key={v} onClick={()=>setAvatar(v)} className={"rounded-xl border p-2 "+(avatar===v?"border-emerald-300/60 bg-emerald-300/10":"border-white/10 bg-white/[.03]")}><span className="mx-auto grid aspect-square max-w-16 place-items-center rounded-xl bg-gradient-to-br from-emerald-400/30 to-amber-300/20 text-xs font-black">{i}</span><span className="mt-1 block text-[9px] text-white/45">{l}</span></button>)}</div></div>
          </div>
        </div>
        <div className="space-y-5">
          <div><p className="mb-3 text-[10px] font-black uppercase tracking-widest text-amber-300">Starting background</p><div className="grid gap-3 sm:grid-cols-1 lg:grid-cols-3">{backgrounds.map(bg=><button type="button" key={bg.id} onClick={()=>setBackground(bg.id)} className={"rounded-[1.7rem] border p-5 text-left transition "+(background===bg.id?"border-amber-300/70 bg-gradient-to-br from-amber-300/10 to-emerald-300/5 shadow-[0_0_35px_rgba(245,190,70,.08)]":"border-white/10 bg-white/[.03] hover:border-white/20")}><div className="flex items-start justify-between"><span className="text-3xl">{bg.icon}</span>{background===bg.id&&<span className="rounded-full bg-amber-300 px-2 py-1 text-[8px] font-black text-black">SELECTED</span>}</div><h2 className="mt-3 text-xl font-black">{bg.title}</h2><p className="mt-1 text-xs text-white/40">{bg.subtitle}</p><div className="mt-4 grid gap-2 text-xs"><span className="text-amber-200">{bg.money}</span><span className="text-white/55">🏠 {bg.home}</span><span className="text-white/55">🏷️ {bg.rent}</span><span className="text-white/55">❤️ {bg.stat}% starting vital stats</span><span className="text-purple-200">✨ {bg.trait}</span></div></button>)}</div></div>
          <div className="rounded-[1.7rem] border border-emerald-300/10 bg-emerald-300/[.035] p-5"><div className="flex items-center gap-3"><Crown className="text-amber-300" size={19}/><div><p className="text-xs font-black uppercase tracking-widest text-amber-300">Your first week</p><p className="mt-1 text-sm text-white/55">Work, eat, rest, socialize, pay rent and grow your net worth.</p></div></div><div className="mt-4 grid grid-cols-3 gap-2 text-center"><div className="rounded-xl bg-black/20 p-3"><Bike className="mx-auto text-emerald-300" size={18}/><p className="mt-1 text-[9px] text-white/35">MOVE</p></div><div className="rounded-xl bg-black/20 p-3"><span className="text-lg">💼</span><p className="mt-1 text-[9px] text-white/35">HUSTLE</p></div><div className="rounded-xl bg-black/20 p-3"><span className="text-lg">❤️</span><p className="mt-1 text-[9px] text-white/35">LIVE</p></div></div></div>
          {error&&<div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-200">{error}</div>}
          <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-amber-300 px-5 py-4 font-black text-black disabled:opacity-50">{busy?"Building your Lagos life...":"Enter Lagos Hustle"}<ChevronRight size={18}/></button>
        </div>
      </form>
    </div>
  </main>;
}
