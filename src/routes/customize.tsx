import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { Palette, Shirt, UserRound } from "lucide-react";
import { GameShell } from "@/components/GameShell";
import { getMyPlayer, updateCharacterStyle } from "@/lib/game";

export const Route=createFileRoute("/customize")({component:Customize,head:()=>({meta:[
 {title:"Character Studio — Michael City RP"},
 {name:"description",content:"Personalize your Michael City character’s look, hair and outfit."},
 {property:"og:title",content:"Character Studio — Michael City RP"},
 {property:"og:description",content:"Personalize your Michael City character’s look, hair and outfit."},
 {property:"og:type",content:"website"},
 {name:"twitter:card",content:"summary"},
]})});

const skins:[string,string][]=[["deep","Deep"],["dark","Dark"],["brown","Brown"],["light_brown","Light brown"],["fair","Fair"]];
const hairs:[string,string][]=[["short","Short"],["low_cut","Low cut"],["fade","Fade"],["afro","Afro"],["braids","Braids"],["locs","Locs"],["long","Long"],["ponytail","Ponytail"]];
const hairColors=["black","brown","dark_brown","blonde","red","burgundy"];
const maleOutfits=["casual","streetwear","polo","hoodie","jersey","native","senator","agbada","kaftan","smart","sport","party"];
const femaleOutfits=["casual","streetwear","gown","bubu","ankara","two_piece","native","smart","sport","party"];
const shirts=["white","black","red","blue","green","yellow","purple","pink"];

function Customize(){
 const [player,setPlayer]=useState<any>(null); const [skin,setSkin]=useState("brown"); const [hair,setHair]=useState("short"); const [hairColor,setHairColor]=useState("black"); const [shirt,setShirt]=useState("white"); const [outfit,setOutfit]=useState("casual"); const [message,setMessage]=useState(""); const [busy,setBusy]=useState(false);
 const outfits=player?.gender==="woman"?femaleOutfits:maleOutfits;
 useEffect(()=>{void getMyPlayer().then(p=>{setPlayer(p);if(p){setSkin(p.skin_tone??"brown");setHair(p.hair_style??"short");setHairColor(p.hair_color??"black");setShirt(p.shirt_color??"white");setOutfit(p.outfit_style??"casual");}});},[]);
 async function save(){setBusy(true);try{const p=await updateCharacterStyle({skin,hairStyle:hair,hairColor,shirtColor:shirt,outfitStyle:outfit});setPlayer(p);setMessage("Character appearance saved.");}catch(e){setMessage(e instanceof Error?e.message:"Could not save appearance.");}finally{setBusy(false);}}
 return <GameShell><section className="rounded-[2rem] border border-amber-300/15 bg-[#0d100e] p-6 sm:p-8"><div className="flex items-start gap-4"><div className="grid h-12 w-12 place-items-center rounded-2xl border border-amber-300/20 bg-amber-300/10 text-amber-300"><UserRound size={22}/></div><div><p className="text-[10px] uppercase tracking-[.25em] text-amber-300">Character studio</p><h1 className="mt-2 text-3xl font-black">{player?.display_name??"Your character"}</h1><p className="mt-2 text-sm text-white/45">Your in-game display name stays unique. Change your skin tone, hair, hair colour, shirt colour and outfit style.</p></div></div>
 <div className="mt-6 grid gap-5 lg:grid-cols-[.7fr_1.3fr]"><div className="rounded-3xl border border-white/10 bg-black/20 p-6"><div className="mx-auto grid h-52 w-44 place-items-center rounded-[2rem] border border-white/10 bg-gradient-to-b from-white/[.06] to-black/30"><div className="text-7xl">🧑🏿</div></div><div className="mt-5 grid grid-cols-2 gap-2 text-xs"><div className="rounded-xl border border-white/10 p-3"><span className="text-white/35">Gender</span><p className="mt-1 font-bold">{player?.gender??"—"}</p></div><div className="rounded-xl border border-white/10 p-3"><span className="text-white/35">Username</span><p className="mt-1 font-bold">@{player?.username??"—"}</p></div></div></div>
 <div className="space-y-5"><Style label="Skin tone" icon={<Palette size={15}/>} options={skins} value={skin} setValue={setSkin}/><Style label="Hair style" options={hairs} value={hair} setValue={setHair}/><Style label="Hair colour" options={hairColors.map(x=>[x,x.replace("_"," ")])} value={hairColor} setValue={setHairColor}/><Style label="Shirt colour" options={shirts.map(x=>[x,x])} value={shirt} setValue={setShirt}/><Style label="Outfit" icon={<Shirt size={15}/>} options={outfits.map(x=>[x,x.replace("_"," ")])} value={outfit} setValue={setOutfit}/>{message&&<div className="rounded-xl border border-amber-300/15 bg-amber-300/[.04] p-3 text-sm text-amber-100">{message}</div>}<button disabled={busy} onClick={()=>void save()} className="w-full rounded-2xl bg-amber-300 py-3 font-black text-black disabled:opacity-40">{busy?"Saving...":"Save appearance"}</button></div></div></section></GameShell>
}
function Style({label,icon,options,value,setValue}:{label:string;icon?:ReactNode;options:readonly (readonly [string,string])[];value:string;setValue:(v:string)=>void}){return <div><div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-white/40">{icon}{label}</div><div className="flex flex-wrap gap-2">{options.map(([v,l])=><button type="button" key={v} onClick={()=>setValue(v)} className={"rounded-xl border px-3 py-2 text-xs font-bold "+(value===v?"border-amber-300/50 bg-amber-300/10 text-amber-200":"border-white/10 bg-white/[.03] text-white/45")}>{l}</button>)}</div></div>}
