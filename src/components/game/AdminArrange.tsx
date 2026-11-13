import { useState } from "react";
import { Thumb } from "@/components/game/FurnitureShop";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { adminItemAdd, adminItemDelete, adminItemMove, useCatalog, type BItem } from "@/lib/furniture";
import { FurnitureProp } from "@/components/game/FurnitureProp";
import { useGameAdmin } from "@/lib/adminTools";

/** Scene part: furniture placed by admins in a public building. Everyone sees it. */
export function BuildingFurniture3D({ items, selected, onSelect, arranging }: { items: BItem[]; selected: string | null; onSelect: (id: string) => void; arranging: boolean }) {
  const cat = useCatalog();
  return <>{items.map(b => { const it = cat.find(c => c.id === b.item_id); if (!it) return null; const r = Math.max(it.size_w, it.size_d) * .75;
    return <group key={b.id} position={[b.x, 0, b.z]} rotation={[0, b.rot, 0]} onClick={e => { if (arranging) { e.stopPropagation(); onSelect(b.id); } }}>
      <FurnitureProp item={it} />
      {selected === b.id && <mesh position={[0, .06, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[r, r + .12, 32]} /><meshBasicMaterial color="#fbbf24" /></mesh>}
    </group>; })}</>;
}

/** Admin-only DOM panel to add, move, rotate and delete furniture in a public building. */
export function AdminArrangePanel({ slug, position, items, setItems, reload, selected, setSelected, arranging, setArranging }: { slug: string; position: [number, number]; items: BItem[]; setItems: (f: (o: BItem[]) => BItem[]) => void; reload: () => Promise<void>; selected: string | null; setSelected: (id: string | null) => void; arranging: boolean; setArranging: (v: boolean) => void }) {
  const admin = useGameAdmin();
  const cat = useCatalog();
  const [adding, setAdding] = useState(false);
  if (!admin || slug.startsWith("unit-") || slug === "my_room") return null;
  const sel = items.find(i => i.id === selected) ?? null;
  const selItem = sel ? cat.find(c => c.id === sel.item_id) : null;
  const move = async (dx: number, dz: number, dr: number) => {
    if (!sel) return;
    const n = { ...sel, x: sel.x + dx, z: sel.z + dz, rot: sel.rot + dr };
    setItems(o => o.map(i => i.id === n.id ? n : i));
    try { await adminItemMove(n.id, n.x, n.z, n.rot); } catch (e) { toast.error((e as Error).message); void reload(); }
  };
  const add = async (item: string) => { try { const id = await adminItemAdd(slug, item, position[0], position[1] + 1.5); await reload(); setSelected(id); setAdding(false); toast.success("Added. Move it with the arrows."); } catch (e) { toast.error((e as Error).message); } };
  const del = async () => { if (!sel) return; try { await adminItemDelete(sel.id); setSelected(null); await reload(); } catch (e) { toast.error((e as Error).message); } };
  return createPortal(<>
    {!arranging && <button type="button" onClick={() => setArranging(true)} className="fixed bottom-24 right-3 z-[150] rounded-full bg-amber-400 px-3 py-2 text-[11px] font-black text-black shadow-xl">🛠 Admin arrange</button>}
    {arranging && <div className="fixed inset-x-3 bottom-3 z-[150] rounded-2xl border border-amber-300/40 bg-[#101a14]/95 p-3 text-white shadow-2xl">
      <div className="flex items-center justify-between"><b className="text-xs text-amber-200">{sel ? `Moving ${selItem?.icon ?? ""} ${selItem?.name ?? "item"}` : "Tap an item you placed, or add one"}</b><button onClick={() => { setArranging(false); setSelected(null); }} className="rounded-lg bg-amber-300 px-3 py-1 text-[10px] font-black text-black">Done</button></div>
      {sel ? <div className="mt-2 flex items-center gap-2">
        <div className="grid grid-cols-3 gap-1">{[["", 0, 0], ["▲", 0, -.4], ["", 0, 0], ["◀", -.4, 0], ["", 0, 0], ["▶", .4, 0], ["", 0, 0], ["▼", 0, .4], ["", 0, 0]].map(([l, dx, dz], i) => l ? <button key={i} onClick={() => void move(Number(dx), Number(dz), 0)} className="h-9 w-9 rounded-lg bg-white/10 text-sm font-black">{l}</button> : <span key={i} className="h-9 w-9" />)}</div>
        <div className="flex flex-1 flex-col gap-1"><div className="flex gap-1"><button onClick={() => void move(0, 0, -Math.PI / 4)} className="flex-1 rounded-lg bg-white/10 py-2 text-[10px] font-black">⟲ Rotate</button><button onClick={() => void move(0, 0, Math.PI / 4)} className="flex-1 rounded-lg bg-white/10 py-2 text-[10px] font-black">Rotate ⟳</button></div>
          <div className="flex gap-1"><button onClick={() => setSelected(null)} className="flex-1 rounded-lg bg-white/10 py-2 text-[10px] font-bold">Drop</button><button onClick={() => void del()} className="flex-1 rounded-lg bg-red-400/30 py-2 text-[10px] font-black">Delete</button></div></div>
      </div> : <button onClick={() => setAdding(true)} className="mt-2 w-full rounded-xl bg-amber-300 py-2.5 text-xs font-black text-black">＋ Add furniture / decor here</button>}
    </div>}
    {adding && <div className="fixed inset-0 z-[280] flex items-end justify-center bg-black/60 p-3" onClick={() => setAdding(false)}><div className="max-h-[70vh] w-full max-w-md overflow-y-auto rounded-2xl bg-[#13190f] p-3 text-white" onClick={e => e.stopPropagation()}>
      <b className="text-sm text-amber-200">Add to this building</b>
      <div className="mt-2 grid grid-cols-3 gap-2">{cat.map(c => <button key={c.id} onClick={() => void add(c.id)} className="rounded-xl bg-white/5 p-2 text-center"><Thumb item={c}/><div className="mt-1 text-[10px] font-bold leading-3">{c.name}</div><div className="text-[9px] text-white/50">{c.size_w.toFixed(1)}×{c.size_d.toFixed(1)} m</div></button>)}</div>
    </div></div>}
  </>, document.body);
}
