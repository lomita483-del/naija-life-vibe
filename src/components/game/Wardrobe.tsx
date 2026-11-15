import { Suspense, useEffect, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment } from "@react-three/drei";
import { toast } from "sonner";
import { PlayerAvatar3D, lookExtras } from "@/components/game/PlayerAvatar3D";
import { myAvatarUrl } from "@/lib/characters";
import { CLOTHING, SLOT_ICON, SLOT_LABEL, type ClothingItem, type ClothingSlot, type Worn } from "@/lib/clothing";
import { wardrobeBuy, wardrobeMine, wardrobeWear } from "@/lib/wardrobe";
import { naira } from "@/lib/civic";

const SLOTS: ClothingSlot[] = ["top", "bottom", "dress", "shoes", "outer"];
const isFemale = (g: unknown) => ["female", "woman"].includes(String(g ?? "").toLowerCase());

/** Wardrobe (wear what you own) and boutique shop (buy; purchases land in the wardrobe). */
export function WardrobePanel({ player, mode, balance, onChanged }: { player: any; mode: "wardrobe" | "shop"; balance?: number; onChanged?: () => void }) {
  const [owned, setOwned] = useState<Set<string>>(new Set());
  const [worn, setWorn] = useState<Worn>(player?.worn ?? {});
  const [slot, setSlot] = useState<ClothingSlot>("top");
  const [preview, setPreview] = useState<Worn | null>(null);
  const [busy, setBusy] = useState("");
  const [loaded, setLoaded] = useState(false);
  const female = isFemale(player?.gender);
  const load = () => wardrobeMine().then(s => { setOwned(new Set(s.owned ?? [])); setWorn(s.worn ?? {}); setLoaded(true); }).catch(() => setLoaded(true));
  useEffect(() => { void load(); }, []);
  const list = useMemo(() => CLOTHING.filter(i => i.slot === slot && (i.gender === "u" || (i.gender === "f") === female) && (mode === "shop" || owned.has(i.id))), [slot, female, mode, owned]);
  const shownWorn = preview ?? worn;
  const wear = async (s: ClothingSlot, id: string | null) => {
    setBusy(id ?? "x");
    try { const r = await wardrobeWear(s, id); setWorn(r.worn ?? {}); setPreview(null); onChanged?.(); } catch (e) { toast.error((e as Error).message); }
    setBusy("");
  };
  const buy = async (i: ClothingItem) => {
    setBusy(i.id);
    try { const r = await wardrobeBuy(i.id); toast.success(r.message); setOwned(o => new Set(o).add(i.id)); onChanged?.(); } catch (e) { toast.error((e as Error).message); }
    setBusy("");
  };
  const style = { skin: player?.skin_tone, hair: player?.hair_style, hairColor: player?.hair_color, shirt: player?.shirt_color || player?.avatar, outfit: player?.outfit_style, ...lookExtras(player).faceBuild };
  return <div className="space-y-3 p-3">
    <div className="relative h-56 overflow-hidden rounded-2xl bg-[#0b1210]">
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 1.15, 3.1], fov: 36 }}>
        <ambientLight intensity={.8} /><directionalLight position={[3, 5, 4]} intensity={1.8} />
        <Suspense fallback={null}><Environment preset="city" />
          <PlayerAvatar3D url={myAvatarUrl(player?.gender)} gender={female ? "female" : "male"} name="" animation="idle" scale={1.05} style={style} clothes={lookExtras(player).clothes} worn={shownWorn} />
        </Suspense>
        <ContactShadows position={[0, 0, 0]} opacity={.5} scale={5} blur={2.2} />
      </Canvas>
      <div className="pointer-events-none absolute left-3 top-2 text-[10px] font-black uppercase tracking-widest text-emerald-300">{mode === "shop" ? "Boutique" : "Wardrobe"}</div>
      {preview && <div className="absolute bottom-2 right-2 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-black">Previewing</div>}
    </div>
    {mode === "shop" && <div className="flex items-center justify-between px-1 text-[11px] text-black/50"><span>Tap an item to try it on</span><b className="text-emerald-700">{naira(balance ?? Number(player?.balance ?? 0))}</b></div>}
    <div className="flex gap-1 overflow-x-auto pb-1">{SLOTS.filter(s => s !== "dress" || female).map(s => <button key={s} onClick={() => { setSlot(s); setPreview(null); }} className={"shrink-0 rounded-full px-3 py-1.5 text-xs font-bold " + (slot === s ? "bg-emerald-600 text-white" : "bg-black/5 text-black/70")}>{SLOT_ICON[s]} {SLOT_LABEL[s]}</button>)}</div>
    {!loaded && <p className="p-6 text-center text-xs text-black/40">Loading…</p>}
    {mode === "wardrobe" && loaded && <div className="flex gap-2">
      <button disabled={!!busy} onClick={() => wear(slot, null)} className={"flex-1 rounded-xl border px-3 py-2 text-xs font-bold " + (!worn[slot] ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-black/10 bg-white text-black/70")}>Default</button>
      <button disabled={!!busy} onClick={() => wear(slot, "none")} className={"flex-1 rounded-xl border px-3 py-2 text-xs font-bold " + (worn[slot] === "none" ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-black/10 bg-white text-black/70")}>Take off</button>
    </div>}
    {loaded && list.length === 0 && <p className="p-6 text-center text-xs text-black/40">{mode === "wardrobe" ? "Nothing here yet. Buy clothes at the boutique and they will appear in your wardrobe." : "Nothing in this section."}</p>}
    <div className="grid grid-cols-2 gap-2">{list.map(i => {
      const has = owned.has(i.id), on = worn[i.slot] === i.id;
      return <div key={i.id} className={"rounded-2xl bg-white p-2.5 shadow-sm " + (on ? "ring-2 ring-emerald-500" : "")}>
        <button className="block w-full text-left" onClick={() => setPreview({ ...worn, [i.slot]: i.id, ...(i.slot === "dress" ? { top: undefined, bottom: undefined } : i.slot === "top" || i.slot === "bottom" ? { dress: undefined } : {}) } as Worn)}>
          <div className="mb-1.5 flex h-10 items-center justify-center gap-1 rounded-xl" style={{ background: `linear-gradient(135deg, ${i.base} 55%, ${i.pattern === "solid" ? i.trim : i.accent} 55%)` }}><span className="text-lg drop-shadow">{SLOT_ICON[i.slot]}</span></div>
          <b className="block text-[12px] leading-tight">{i.name}</b>
        </button>
        {mode === "shop"
          ? has ? <button disabled={!!busy || on} onClick={() => wear(i.slot, i.id)} className="mt-1.5 w-full rounded-lg bg-emerald-50 py-1.5 text-[11px] font-bold text-emerald-700">{on ? "Wearing" : "Owned · Wear"}</button>
            : <button disabled={!!busy} onClick={() => buy(i)} className="mt-1.5 w-full rounded-lg bg-emerald-600 py-1.5 text-[11px] font-bold text-white">{busy === i.id ? "…" : "Buy " + naira(i.price)}</button>
          : <button disabled={!!busy || on} onClick={() => wear(i.slot, i.id)} className="mt-1.5 w-full rounded-lg bg-emerald-600 py-1.5 text-[11px] font-bold text-white disabled:bg-emerald-100 disabled:text-emerald-700">{on ? "Wearing" : "Wear"}</button>}
      </div>;
    })}</div>
  </div>;
}

/** Full-screen boutique shop shown inside the boutique. */
export function BoutiqueShop({ player, balance, onClose, onChanged }: { player: any; balance?: number; onClose: () => void; onChanged?: () => void }) {
  return <div className="fixed inset-0 z-50 flex flex-col bg-[#f4f5f3] text-black">
    <div className="flex items-center justify-between bg-[#111713] p-3 text-white"><b className="text-sm">👗 Boutique · Stylist Zainab</b><button onClick={onClose} className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold">Close</button></div>
    <div className="min-h-0 flex-1 overflow-y-auto"><WardrobePanel player={player} mode="shop" {...(balance !== undefined ? { balance } : {})} {...(onChanged ? { onChanged } : {})} /></div>
  </div>;
}
