import { useState } from "react";
import { toast } from "sonner";
import { playerPos } from "@/components/world/playerPos";
import { useEditor, saveEdit, deleteEdit, draftAdd, draftClear, setFurnMode, selectFurn, setFurn, resetFurn, gotoCity, type CityEdit, type EditKind } from "@/lib/cityEditor";

const COLORS = ["#d9d9d4", "#2f4f7a", "#c0392b", "#555a5f", "#d4ad48", "#2e6a4f", "#111111"];
const lbl = (e: CityEdit) => ({ road: "🛣️ Road", car: "🚗 Car", npc: "🧍 " + (e.data?.name ?? "NPC"), construction: "🏗️ " + (e.data?.name ?? "Construction") } as Record<EditKind, string>)[e.kind];
const err = (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed");

/** Admin-only City Editor: build roads, spawn cars/NPCs/constructions where you stand, nudge/align/delete them, rearrange interior furniture, hop between cities. */
export function CityEditorPanel({ cityId }: { cityId: string }) {
  const ed = useEditor(), building = ed.building;
  const [open, setOpen] = useState(false), [tab, setTab] = useState<"build" | "edit" | "furn" | "travel">("build");
  const [color, setColor] = useState(COLORS[0]!), [name, setName] = useState(""), [rw, setRw] = useState(8), [cw, setCw] = useState(14), [cd, setCd] = useState(12), [ch, setCh] = useState(8);
  if (!ed.admin) return null;
  const here = () => ({ x: +playerPos.x.toFixed(2), z: +playerPos.z.toFixed(2), yaw: +(playerPos.yaw || 0).toFixed(3) });
  const add = async (kind: EditKind, data: any) => { try { await saveEdit(kind, data, cityId); toast.success("Placed"); } catch (e) { err(e); } };
  const patch = async (e: CityEdit, d: any) => { try { await saveEdit(e.kind, { ...e.data, ...d }, cityId, e.id); } catch (x) { err(x); } };
  const nudge = (e: CityEdit, dx: number, dz: number) => e.kind === "road" ? patch(e, { pts: (e.data.pts ?? []).map((p: number[]) => [p[0]! + dx, p[1]! + dz]) }) : patch(e, { x: +(Number(e.data.x) + dx).toFixed(2), z: +(Number(e.data.z) + dz).toFixed(2) });
  const turn = (e: CityEdit, a: number) => e.kind === "road" ? undefined : patch(e, { yaw: +(Number(e.data.yaw || 0) + a).toFixed(3) });
  const snap = (e: CityEdit) => e.kind === "road" ? patch(e, { pts: (e.data.pts ?? []).map((p: number[]) => [Math.round(p[0]!), Math.round(p[1]!)]) }) : patch(e, { x: Math.round(Number(e.data.x)), z: Math.round(Number(e.data.z)), yaw: +(Math.round(Number(e.data.yaw || 0) / (Math.PI / 2)) * Math.PI / 2).toFixed(3) });
  const B = "rounded-lg bg-white/10 px-2 py-1 text-[11px] font-bold active:bg-white/25";
  const s = ed.sel;
  const moveSel = (dx: number, dz: number, dr: number) => { if (!s) return; const rot = (s.rot + dr + 4) % 4, n = { ...s, x: +(s.x + dx).toFixed(2), z: +(s.z + dz).toFixed(2), rot }; selectFurn(n); void setFurn(s.building, "b" + s.idx, { x: n.x, z: n.z, rot }).catch(err); };
  return <>
    <button onClick={() => setOpen(o => !o)} className="fixed bottom-24 left-2 z-[120] rounded-full bg-amber-400 px-3 py-2 text-[11px] font-black text-black shadow-xl">🛠 Editor</button>
    {open && <div className="fixed bottom-36 left-2 z-[120] w-[min(330px,92vw)] max-h-[60vh] overflow-y-auto rounded-2xl border border-amber-300/40 bg-[#10141a]/95 p-3 text-white shadow-2xl">
      <div className="mb-2 flex gap-1">{(["build", "edit", "furn", "travel"] as const).map(t => <button key={t} onClick={() => setTab(t)} className={"flex-1 rounded-lg px-1 py-1 text-[11px] font-black " + (tab === t ? "bg-amber-400 text-black" : "bg-white/10")}>{{ build: "Build", edit: "Edit", furn: "Furniture", travel: "Travel" }[t]}</button>)}</div>
      {tab === "build" && <div className="space-y-2 text-[11px]">
        <p className="text-white/60">Everything is placed where your character stands, facing the way you face. Walk to the spot first.</p>
        <div className="font-bold">Road (width {rw} m)</div>
        <div className="flex items-center gap-1"><input type="range" min={4} max={16} value={rw} onChange={e => setRw(+e.target.value)} className="flex-1" /><span>{ed.draft.length} pts</span></div>
        <div className="flex gap-1"><button className={B} onClick={() => draftAdd([+playerPos.x.toFixed(2), +playerPos.z.toFixed(2)])}>＋ Add point here</button>
          <button className={B} disabled={ed.draft.length < 2} onClick={async () => { await add("road", { pts: ed.draft, w: rw }); draftClear(); }}>✓ Finish</button><button className={B} onClick={draftClear}>✕</button></div>
        <div className="font-bold">Vehicle / NPC / Construction</div>
        <div className="flex flex-wrap gap-1">{COLORS.map(c => <button key={c} onClick={() => setColor(c)} style={{ background: c, outline: color === c ? "2px solid #fbbf24" : "none" }} className="h-5 w-5 rounded-full border border-white/40" />)}</div>
        <div className="flex gap-1"><button className={B} onClick={() => add("car", { ...here(), color })}>🚗 Spawn car</button></div>
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Name (NPC / construction)" className="w-full rounded-lg bg-white/10 px-2 py-1 text-[11px] outline-none" />
        <div className="flex gap-1"><button className={B} onClick={() => add("npc", { ...here(), name: name || "Citizen", gender: Math.random() < .5 ? "male" : "female", shirt: color })}>🧍 Spawn NPC</button></div>
        <div className="grid grid-cols-3 gap-1">{[["W", cw, setCw], ["D", cd, setCd], ["H", ch, setCh]].map(([l, v, f]: any) => <label key={l} className="flex items-center gap-1">{l}<input type="number" value={v} onChange={e => f(+e.target.value)} className="w-full rounded bg-white/10 px-1 py-0.5" /></label>)}</div>
        <button className={B} onClick={() => add("construction", { ...here(), w: cw, d: cd, h: ch, color, name })}>🏗️ Place construction</button>
      </div>}
      {tab === "edit" && <div className="space-y-1.5 text-[11px]">{ed.edits.length === 0 && <p className="text-white/60">Nothing placed yet.</p>}
        {ed.edits.map(e => <div key={e.id} className="rounded-xl bg-white/5 p-2"><div className="mb-1 flex items-center justify-between font-bold"><span>{lbl(e)}</span><button className="text-red-300" onClick={() => { if (confirm("Delete this?")) void deleteEdit(e.id, cityId).catch(err); }}>🗑</button></div>
          <div className="flex flex-wrap gap-1"><button className={B} onClick={() => nudge(e, -1, 0)}>◀</button><button className={B} onClick={() => nudge(e, 1, 0)}>▶</button><button className={B} onClick={() => nudge(e, 0, -1)}>▲</button><button className={B} onClick={() => nudge(e, 0, 1)}>▼</button>
            {e.kind !== "road" && <><button className={B} onClick={() => turn(e, -Math.PI / 12)}>⟲</button><button className={B} onClick={() => turn(e, Math.PI / 12)}>⟳</button></>}
            <button className={B} onClick={() => snap(e)}>Align</button>
            {e.kind !== "road" && <button className={B} onClick={() => patch(e, { ...here() })}>To me</button>}
            {e.kind === "road" && <><button className={B} onClick={() => patch(e, { w: Math.max(3, Number(e.data.w || 8) - 1) })}>−w</button><button className={B} onClick={() => patch(e, { w: Number(e.data.w || 8) + 1 })}>＋w</button></>}</div></div>)}
        <p className="pt-1 text-white/50">The roads built into the map itself cannot be edited yet; only roads placed here.</p></div>}
      {tab === "furn" && <div className="space-y-2 text-[11px]">
        {!building ? <p className="text-white/60">Go inside a building (hospital, court, university…), then turn editing on and tap a piece of furniture.</p> : <>
          <div className="font-bold">{building}</div>
          <div className="flex gap-1"><button className={B} onClick={() => setFurnMode(!ed.furnMode)}>{ed.furnMode ? "Editing: ON" : "Editing: OFF"}</button><button className={B} onClick={() => { if (confirm("Reset all furniture here?")) void resetFurn(building, null).catch(err); }}>Reset all</button></div>
          {s ? <div className="space-y-1"><div>Selected #{s.idx} · x {s.x} z {s.z} · {s.rot * 90}°</div>
            <div className="flex flex-wrap gap-1"><button className={B} onClick={() => moveSel(-.25, 0, 0)}>◀</button><button className={B} onClick={() => moveSel(.25, 0, 0)}>▶</button><button className={B} onClick={() => moveSel(0, -.25, 0)}>▲</button><button className={B} onClick={() => moveSel(0, .25, 0)}>▼</button><button className={B} onClick={() => moveSel(0, 0, 1)}>Rotate 90°</button><button className={B} onClick={() => { void resetFurn(building, "b" + s.idx).catch(err); selectFurn(null); }}>Reset</button></div></div> : <p className="text-white/60">Tap a piece of furniture in the room to select it.</p>}
          <p className="text-white/50">Moved furniture does not change where you can walk yet.</p></>}
      </div>}
      {tab === "travel" && <div className="space-y-2 text-[11px]"><p className="text-white/60">Admin-only for now. Oasis City is closed to everyone else.</p>
        <div className="flex gap-1"><button className={B} onClick={async () => { try { await gotoCity("oasis"); window.location.reload(); } catch (e) { err(e); } }}>✈ Oasis City</button><button className={B} onClick={async () => { try { await gotoCity("michael_city"); window.location.reload(); } catch (e) { err(e); } }}>✈ Michael City</button></div></div>}
    </div>}
  </>;
}
