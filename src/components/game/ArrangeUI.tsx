import { useMemo, useState, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import { useCatalog, type Furn } from "@/lib/furniture";
import { Thumb } from "@/components/game/FurnitureShop";

const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");
const catIcon = (c: string) => {
  const s = c.toLowerCase();
  if (s === "all") return "▦";
  if (/kitchen|cook/.test(s)) return "🍳";
  if (/bath|toilet|wash/.test(s)) return "🚿";
  if (/bed|sleep/.test(s)) return "🛏️";
  if (/office|desk|study/.test(s)) return "💼";
  if (/table|dining/.test(s)) return "🍽️";
  if (/stor|shelf|cabinet/.test(s)) return "🗄️";
  if (/light|lamp/.test(s)) return "💡";
  if (/wall/.test(s)) return "🧱";
  if (/garden|outdoor|plant/.test(s)) return "🌿";
  if (/tech|tv|electr|screen/.test(s)) return "📺";
  if (/fun|game|play|music/.test(s)) return "🎮";
  if (/rug|carpet|floor/.test(s)) return "🟫";
  if (/decor|art|frame/.test(s)) return "🖼️";
  return "🛋️";
};

export type ArrangeProps = {
  open: boolean; onOpen: () => void; onClose: () => void;
  balance: number; cartTotal: number; cartCost: number; cartWithTax: number; committing: boolean; hasChanges: boolean;
  onChoose: (item: Furn) => void;
  onDone: () => void; onCancelAll: () => void; onResetAll: () => void;
  picked: string | null; pickedName: string; pickedIcon: string; pickedPrice: number; pickedKind: "cart" | "owned" | "wall" | "lift" | "base" | null;
  rotDeg: number; onTurn: (a: number) => void; onNudge: (dx: number, dz: number) => void; onPlace: () => void; onCancelPick: () => void;
  onStore: () => void; onSell: () => void; sellPrice: number; onRemoveWall: () => void; onReset: () => void; busy: boolean;
  hasLift: boolean; onPickLift: () => void;
  storedItems: { id: string; item: Furn }[]; onPlaceStored: (id: string) => void;
  wallPieces: string[]; onPlaceWall: (id: string) => void;
  design: ReactNode; estate: ReactNode;
};

const glass = "border border-white/30 bg-black/35 text-white backdrop-blur-md active:bg-black/55";

/** Simple, translucent arrange-mode UI: catalogue with side categories, tap-to-place, and a bottom placement card. */
export function ArrangeUI(p: ArrangeProps) {
  const list = useCatalog();
  const cats = useMemo(() => ["All", ...Array.from(new Set(list.map(i => i.category)))], [list]);
  const [cat, setCat] = useState("All"), [q, setQ] = useState(""), [pad, setPad] = useState(false), [limit, setLimit] = useState(40);
  const special = cat === "__storage" || cat === "__design" || cat === "__estate";
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return list.filter(i => (cat === "All" || i.category === cat) && (!s || (i.name + " " + i.category).toLowerCase().includes(s)));
  }, [list, cat, q]);
  const storedCount = p.storedItems.length + p.wallPieces.length;
  const rail = (id: string, icon: string, label: string, badge?: number) => <button key={id} onClick={() => { setCat(id); setLimit(40); }} className={"relative flex w-full flex-col items-center gap-0.5 rounded-2xl px-1 py-2 text-[9px] font-medium " + (cat === id ? "bg-violet-200/90 text-violet-900" : "text-slate-600")}>
    <span className="text-base leading-none">{icon}</span><span className="max-w-full truncate capitalize">{label}</span>
    {!!badge && <span className="absolute right-0.5 top-0.5 rounded-full bg-violet-600 px-1 text-[8px] font-bold text-white">{badge}</span>}
  </button>;
  const nudgeBtn = (l: string, dx: number, dz: number) => <button key={l} onClick={() => p.onNudge(dx, dz)} className="grid h-9 w-9 place-items-center rounded-full border border-white/40 bg-white/70 text-xs text-slate-800 backdrop-blur active:bg-white">{l}</button>;
  const pill = "rounded-full px-3 py-1.5 text-[11px] font-medium ";

  return <>
    {/* top toolbar */}
    <div className="absolute left-1/2 top-2 z-40 flex max-w-[92%] -translate-x-1/2 items-center gap-1.5 overflow-x-auto [scrollbar-width:none]">
      <button onClick={p.open ? p.onClose : p.onOpen} className={pill + glass}>🛒 Catalogue</button>
      {p.hasLift && <button onClick={p.onPickLift} className={pill + glass}>🛗 Elevator</button>}
      {p.hasChanges && <button onClick={p.onCancelAll} className={pill + glass}>Cancel</button>}
      <button onClick={p.onResetAll} className={pill + glass}>Reset</button>
      <button disabled={p.committing} onClick={p.onDone} className={pill + "border border-white/60 bg-white/85 text-slate-900 backdrop-blur disabled:opacity-50"}>{p.committing ? "Paying…" : p.cartCost > 0 ? "Done · " + naira(p.cartWithTax) : "Done"}</button>
    </div>

    {/* hint when nothing is picked */}
    {!p.picked && !p.open && <div className="pointer-events-none absolute bottom-3 left-1/2 z-30 -translate-x-1/2 rounded-full border border-white/25 bg-black/35 px-4 py-1.5 text-[11px] text-white backdrop-blur-md">Tap an item to move it, or open the catalogue</div>}

    {/* catalogue */}
    {p.open && <div className="absolute bottom-2 right-2 top-12 z-50 flex w-[min(52%,400px)] min-w-[270px] flex-col overflow-hidden rounded-3xl border border-white/50 bg-white/80 text-slate-900 shadow-xl backdrop-blur-xl">
      <div className="flex items-center justify-between px-4 pt-3"><b className="text-base font-semibold">Catalogue</b><div className="flex items-center gap-2"><span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-800">{naira(Math.max(0, p.balance - p.cartTotal))}</span><button onClick={p.onClose} aria-label="Close" className="grid h-7 w-7 place-items-center rounded-full bg-slate-900/10"><X size={14} /></button></div></div>
      <div className="flex min-h-0 flex-1 gap-1 px-2 pb-2 pt-2">
        <nav className="flex w-[58px] shrink-0 flex-col gap-0.5 overflow-y-auto overscroll-contain rounded-2xl bg-slate-900/5 p-1 [scrollbar-width:none]">
          {cats.map(c => rail(c, catIcon(c), c))}
          {rail("__storage", "📦", "Storage", storedCount)}
          {rail("__design", "🎨", "Design")}
          {p.estate && rail("__estate", "🏡", "Estate")}
        </nav>
        <div className="flex min-w-0 flex-1 flex-col">
          {!special && <label className="mb-1.5 flex items-center gap-2 rounded-full bg-slate-900/10 px-3 py-1.5"><Search size={13} className="shrink-0 opacity-60" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search chairs, beds, fans…" className="w-full min-w-0 bg-transparent text-xs outline-none placeholder:text-slate-500" /></label>}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain" style={{ touchAction: "pan-y" }}>
            {cat === "__design" && <div className="text-slate-900 [&_*]:!text-slate-800">{p.design}</div>}
            {cat === "__estate" && <div className="text-slate-900 [&_*]:!text-slate-800">{p.estate}</div>}
            {cat === "__storage" && <div>
              <p className="mb-2 text-[11px] text-slate-600">Things you own that aren't placed. Tap one to put it in your home.</p>
              {!storedCount && <p className="p-4 text-center text-xs text-slate-500">Nothing in storage.</p>}
              <div className="grid grid-cols-2 gap-1.5">
                {p.storedItems.map(e => <button key={e.id} disabled={p.busy} onClick={() => p.onPlaceStored(e.id)} className="rounded-2xl bg-white/70 p-1.5 text-left disabled:opacity-50"><Thumb item={e.item} /><div className="mt-1 line-clamp-2 text-[10px] font-medium leading-3">{e.item.name}</div></button>)}
                {p.wallPieces.map(id => <button key={id} onClick={() => p.onPlaceWall(id)} className="rounded-2xl bg-white/70 p-2 text-left"><div className="grid aspect-square place-items-center text-3xl">🧱</div><div className="text-[10px] font-medium">Wall piece</div></button>)}
              </div>
            </div>}
            {!special && <>
              <div className="grid grid-cols-2 gap-1.5">{shown.slice(0, limit).map(i => <button key={i.id} onClick={() => p.onChoose(i)} className="rounded-2xl bg-white/70 p-1.5 text-left active:bg-violet-100">
                <Thumb item={i} />
                <div className="mt-1 line-clamp-2 min-h-[1.5rem] text-[10px] font-medium leading-3">{i.name}</div>
                <div className="mt-0.5 text-[10px] font-semibold text-violet-700">{naira(i.price)}</div>
              </button>)}</div>
              {shown.length > limit && <button onClick={() => setLimit(l => l + 40)} className="mx-auto mt-2 block rounded-full bg-slate-900/10 px-4 py-1.5 text-[11px] font-medium">Show more</button>}
              {!shown.length && <p className="p-6 text-center text-xs text-slate-500">{list.length ? "Nothing matches that search." : "Loading catalogue…"}</p>}
            </>}
          </div>
        </div>
      </div>
    </div>}

    {/* placement card */}
    {p.picked && !p.open && <>
      {pad && <div className="absolute bottom-[8.2rem] right-3 z-40 grid grid-cols-3 gap-1">{["", "▲", "", "◀", "", "▶", "", "▼", ""].map((l, i) => l ? nudgeBtn(l, l === "◀" ? -.5 : l === "▶" ? .5 : 0, l === "▲" ? -.5 : l === "▼" ? .5 : 0) : <span key={i} className="h-9 w-9" />)}</div>}
      <div className="absolute bottom-2 left-1/2 z-40 w-[min(760px,94%)] -translate-x-1/2 rounded-3xl border border-white/50 bg-white/80 p-3 text-slate-900 shadow-xl backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-2">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-violet-100 text-xl">{p.pickedIcon}</div>
          <div className="min-w-0 flex-1 basis-32"><div className="truncate text-sm font-semibold">{p.pickedName}</div><div className="text-[10px] text-slate-500">Drag it, or tap the floor · {p.rotDeg}°</div></div>
          <button onClick={() => p.onTurn(Math.PI / 4)} className="rounded-full bg-slate-900/10 px-3 py-1.5 text-[11px] font-medium">⟳ Turn</button>
          {p.pickedKind !== "lift" && <button onClick={() => setPad(v => !v)} className={"rounded-full px-3 py-1.5 text-[11px] font-medium " + (pad ? "bg-violet-200 text-violet-900" : "bg-slate-900/10")}>✥ Arrows</button>}
          {p.pickedKind === "cart" && <button onClick={p.onCancelPick} className="rounded-full px-3 py-1.5 text-[11px] font-medium text-slate-600">Cancel</button>}
          {p.pickedKind === "cart" && <button onClick={p.onOpen} className="rounded-full px-3 py-1.5 text-[11px] font-medium text-slate-700">＋ 1 more</button>}
          <button onClick={p.onPlace} className="rounded-full bg-violet-300/90 px-4 py-2 text-[12px] font-semibold text-violet-950">{p.pickedKind === "cart" ? "Place · " + naira(p.pickedPrice) : "Place"}</button>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <button onClick={() => p.onTurn(-Math.PI / 4)} className="grid h-8 w-8 place-items-center rounded-full bg-slate-900/10 text-sm">⟲</button>
          <button onClick={() => p.onTurn(Math.PI / 4)} className="grid h-8 w-8 place-items-center rounded-full bg-slate-900/10 text-sm">⟳</button>
          <button onClick={p.onReset} className="rounded-full bg-slate-900/10 px-3 py-1 text-[10px] font-medium">Reset item</button>
          {p.pickedKind === "owned" && <><button disabled={p.busy} onClick={p.onStore} className="rounded-full bg-sky-100 px-3 py-1 text-[10px] font-medium text-sky-900 disabled:opacity-50">📦 Store</button><button disabled={p.busy} onClick={p.onSell} className="rounded-full bg-rose-100 px-3 py-1 text-[10px] font-medium text-rose-900 disabled:opacity-50">Sell {naira(p.sellPrice)}</button></>}
          {p.pickedKind === "wall" && <button onClick={p.onRemoveWall} className="rounded-full bg-sky-100 px-3 py-1 text-[10px] font-medium text-sky-900">📦 Remove wall</button>}
          {p.cartCost > 0 && <span className="ml-auto text-[10px] text-slate-500">Cart {naira(p.cartWithTax)} · paid when you press Done</span>}
        </div>
      </div>
    </>}
  </>;
}
