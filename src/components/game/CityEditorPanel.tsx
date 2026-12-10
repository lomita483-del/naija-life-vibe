import { useState } from "react";
import { toast } from "sonner";
import { playerPos } from "@/components/world/playerPos";
import { LAND_KINDS } from "@/components/world/CityEditorLayer";
import { BRIDGE_PIECES, PART_LABEL, pieceById, pieceEnd } from "@/lib/bridgeCatalog";
import { nearestBuiltinRoad, michaelRoadPts, michaelRoadWidth, roadKey } from "@/components/world/michaelCityLayout";
import { EDGES } from "@/components/world/worldData";
import { arcPts, filletPts, smoothPts, straightenPts, alignAngles, resamplePts, simplifyPts, snapGrid, shiftSideways, splitAt, type P } from "@/lib/roadTools";
import { ROADS, setPinEdit, setRoadPick, setPicked, hideEdge, isHidden, setMcEdit, setMcRoadPts, resetMcRoad, useEditor, setCurveDraft, curvePts, landOutline, saveEdit, deleteEdit, draftAdd, setTapAdd, draftClear, setFurnMode, selectFurn, setFurn, resetFurn, gotoCity, setSelPiece, snapPiece, hideUnder, type CityEdit, type EditKind } from "@/lib/cityEditor";

const COLORS = ["#d9d9d4", "#2f4f7a", "#c0392b", "#555a5f", "#d4ad48", "#2e6a4f", "#111111"];
const lbl = (e: CityEdit) => ({ road: "🛣️ Road", car: "🚗 Car", npc: "🧍 " + (e.data?.name ?? "NPC"), construction: "🏗️ " + (e.data?.name ?? "Construction"), land: "📍 " + (e.data?.name || "Land"), bridge: "🌉 " + (e.data?.name || "Bridge"), model: "🧱 " + (e.data?.name || PART_LABEL[pieceById(e.data?.piece)?.part ?? ""] || "Piece") + " " + (e.data?.piece ?? "").replace("bridge_00", "B") } as Record<EditKind, string>)[e.kind];
const err = (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed");

/** Admin-only City Editor: build roads, spawn cars/NPCs/constructions where you stand, nudge/align/delete them, rearrange interior furniture, hop between cities. */
export function CityEditorPanel({ cityId }: { cityId: string }) {
  const ed = useEditor(), building = ed.building;
  const [open, setOpen] = useState(false), [tab, setTab] = useState<"build" | "roads" | "edit" | "furn" | "travel">("build");
  const [color, setColor] = useState(COLORS[0]!), [name, setName] = useState(""), [rw, setRw] = useState(8), [surf, setSurf] = useState("grass"), [bh, setBh] = useState(1.2), [bn, setBn] = useState(1), [pid, setPid] = useState("bridge_001_road_a"), [sl, setSl] = useState(1), [sw, setSw] = useState(1), [sh, setSh] = useState(1), [mir, setMir] = useState(false), [elev, setElev] = useState(0), [cw, setCw] = useState(14), [cd, setCd] = useState(12), [ch, setCh] = useState(8);
  if (!ed.admin) return null;
  const here = () => ({ x: +(ed.lastTap?.[0] ?? playerPos.x).toFixed(2), z: +(ed.lastTap?.[1] ?? playerPos.z).toFixed(2), yaw: +(playerPos.yaw || 0).toFixed(3) });
  const add = async (kind: EditKind, data: any) => { try { await saveEdit(kind, data, cityId); toast.success("Placed"); } catch (e) { err(e); } };
  const patch = async (e: CityEdit, d: any) => { try { await saveEdit(e.kind, { ...e.data, ...d }, cityId, e.id); } catch (x) { err(x); } };
  const nudge = (e: CityEdit, dx: number, dz: number) => (e.kind === "road" || e.kind === "land" || e.kind === "bridge") ? patch(e, { pts: (e.data.pts ?? []).map((p: number[]) => [p[0]! + dx, p[1]! + dz]) }) : patch(e, { x: +(Number(e.data.x) + dx).toFixed(2), z: +(Number(e.data.z) + dz).toFixed(2) });
  const turn = (e: CityEdit, a: number) => (e.kind === "road" || e.kind === "land" || e.kind === "bridge") ? undefined : patch(e, { yaw: +(Number(e.data.yaw || 0) + a).toFixed(3) });
  const snap = (e: CityEdit) => (e.kind === "road" || e.kind === "land" || e.kind === "bridge") ? patch(e, { pts: (e.data.pts ?? []).map((p: number[]) => [Math.round(p[0]!), Math.round(p[1]!)]) }) : patch(e, { x: Math.round(Number(e.data.x)), z: Math.round(Number(e.data.z)), yaw: +(Math.round(Number(e.data.yaw || 0) / (Math.PI / 2)) * Math.PI / 2).toFixed(3) });
  const join = async (a: CityEdit, b: CityEdit) => {
    try {
      const A: number[][] = [...(a.data.pts ?? [])], Bp: number[][] = [...(b.data.pts ?? [])]; if (!A.length || !Bp.length) return;
      const d = (p: number[], q: number[]) => Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!), ae = [A[0]!, A[A.length - 1]!], be = [Bp[0]!, Bp[Bp.length - 1]!];
      let best = [0, 0, 1e9]; ae.forEach((p, i) => be.forEach((q, j) => { const dd = d(p, q); if (dd < best[2]!) best = [i, j, dd]; }));
      const left = best[0] === 0 ? A.reverse() : A, right = best[1] === 1 ? Bp.reverse() : Bp;
      await saveEdit("road", { ...a.data, w: Math.max(Number(a.data.w || 8), Number(b.data.w || 8)), pts: [...left, ...right] }, cityId, a.id); await deleteEdit(b.id, cityId); toast.success("Roads joined");
    } catch (x) { err(x); }
  };
  const lastModel = [...ed.edits].reverse().find(x => x.kind === "model");
  const piece = pieceById(pid);
  const place = (at: { x: number; z: number; yaw: number }, over: any = {}) => add("model", { piece: pid, ...at, y: 0, e: elev, sl, sw, sh, mir, ...over });
  const next = async (e: CityEdit, pieceId = pid) => {
    const end = pieceEnd({ ...e.data, piece: e.data.piece }); if (!end) return;
    const q = pieceById(pieceId);
    await add("model", { piece: pieceId, x: +end.x.toFixed(3), z: +end.z.toFixed(3), yaw: +end.yaw.toFixed(4), e: e.data.e ?? 0, sl: e.data.sl ?? 1, sw: e.data.sw ?? 1, sh: e.data.sh ?? 1, mir: !!q && !!e.data.mir });
  };
  const sc = (e: CityEdit, k: "sl" | "sw" | "sh", f: number) => patch(e, { [k]: +Math.max(.2, Math.min(6, Number(e.data[k] ?? 1) * f)).toFixed(3) });
  const B = "rounded-lg bg-white/10 px-2 py-1 text-[11px] font-bold active:bg-white/25";
  const s = ed.sel;
  const moveSel = (dx: number, dz: number, dr: number) => { if (!s) return; const rot = (s.rot + dr + 4) % 4, n = { ...s, x: +(s.x + dx).toFixed(2), z: +(s.z + dz).toFixed(2), rot }; selectFurn(n); void setFurn(s.building, "b" + s.idx, { x: n.x, z: n.z, rot }).catch(err); };
  return <>
    <button onClick={() => setOpen(o => !o)} className="fixed bottom-[8.5rem] left-2 z-[120] rounded-full bg-amber-400 px-2.5 py-1 text-[10px] font-black text-black shadow-xl">🛠 Editor</button>
    {open && <div className="fixed left-2 top-14 z-[120] w-[min(300px,40vw)] max-h-[calc(100vh-11rem)] overflow-y-auto rounded-2xl border border-amber-300/40 bg-[#10141a]/95 p-3 text-white shadow-2xl">
      <div className="mb-2 flex gap-1">{(["build", "roads", "edit", "furn", "travel"] as const).map(t => <button key={t} onClick={() => setTab(t)} className={"flex-1 rounded-lg px-1 py-1 text-[11px] font-black " + (tab === t ? "bg-amber-400 text-black" : "bg-white/10")}>{{ build: "Build", roads: "Roads", edit: "Edit", furn: "Furniture", travel: "Travel" }[t]}</button>)}</div>
      {tab === "build" && <div className="space-y-2 text-[11px]">
        <button className={B + " w-full !py-2 " + (ed.tapAdd ? "!bg-cyan-400 !text-black" : "")} onClick={() => setTapAdd(!ed.tapAdd)}>{ed.tapAdd ? "👆 Tap mode ON · tap the map to drop points" : "👆 Tap the map instead of walking"}</button>
        <p className="text-white/60">{ed.tapAdd ? "Switch to the Above / eye camera, fly over the city, and tap any spot: each tap adds a point and marks the spot used by the placing buttons below." + (ed.lastTap ? " Marked: " + ed.lastTap[0] + ", " + ed.lastTap[1] + "." : "") : "Without tap mode, things are placed where your character stands, facing the way you face."}</p>
        <div className="font-bold">Points ({ed.draft.length}) · used by roads, land and bridges</div>
        <div className="flex gap-1"><button className={B} onClick={() => draftAdd([here().x, here().z])}>＋ Add point here</button><button className={B} onClick={draftClear}>✕ Clear</button>
          <label className="flex items-center gap-1"><input type="checkbox" checked={ed.curveDraft} onChange={e => setCurveDraft(e.target.checked)} />Curve</label></div>
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Name (land, bridge, NPC, construction)" className="w-full rounded-lg bg-white/10 px-2 py-1 text-[11px] outline-none" />
        <div className="flex items-center gap-1">Width {rw} m<input type="range" min={4} max={16} value={rw} onChange={e => setRw(+e.target.value)} className="flex-1" /></div>
        <div className="flex flex-wrap gap-1">
          <button className={B} disabled={ed.draft.length < 2} onClick={async () => { await add("road", { pts: ed.draft, w: rw, curve: ed.curveDraft }); if (cityId !== "michael_city") void hideUnder(ed.curveDraft ? curvePts(ed.draft) : ed.draft, rw).then(n => n && toast.message(n + " old road piece(s) under the new road removed; reload to see")).catch(() => undefined); draftClear(); }}>🛣️ Make road</button>
          <button className={B} disabled={ed.draft.length < 2} onClick={async () => { await add("land", { pts: ed.draft, curve: ed.curveDraft, surface: surf, name: name || "New land" }); draftClear(); }}>📍 Make land{ed.draft.length === 2 ? " (A→B)" : ""}</button>
          <button className={B} disabled={ed.draft.length < 2} onClick={async () => { await add("bridge", { pts: ed.draft, curve: ed.curveDraft && ed.draft.length >= 3, w: rw, h: bh, name }); draftClear(); }}>🌉 Make bridge</button></div>
        <p className="text-white/50">2 points = land is a rectangle from A to B. 3+ points = outline; tick Curve to round it.</p>
        <div className="font-bold">Vehicle / NPC / Construction</div>
        <div className="flex flex-wrap items-center gap-1"><span className="text-white/60">Land:</span>{(Object.entries(LAND_KINDS) as [string, { label: string; color: string }][]).map(([k, v]) => <button key={k} onClick={() => setSurf(k)} className={"rounded-lg px-2 py-1 font-black " + (surf === k ? "bg-amber-400 text-black" : "bg-white/10")}><span style={{ background: v.color }} className="mr-1 inline-block h-2.5 w-2.5 rounded-full" />{v.label}</button>)}</div>
        <div className="flex items-center gap-1"><span className="w-24">Bridge height</span><input type="range" min={0} max={12} step={.25} value={bh} onChange={e => setBh(+e.target.value)} className="flex-1" /><span className="w-12 text-right">{bh} m</span></div>
        <div className="flex flex-wrap gap-1">{COLORS.map(c => <button key={c} onClick={() => setColor(c)} style={{ background: c, outline: color === c ? "2px solid #fbbf24" : "none" }} className="h-5 w-5 rounded-full border border-white/40" />)}</div>
        <div className="flex gap-1"><button className={B} onClick={() => add("car", { ...here(), color })}>🚗 Spawn car</button></div>
        <div className="flex gap-1"><button className={B} onClick={() => add("npc", { ...here(), name: name || "Citizen", gender: Math.random() < .5 ? "male" : "female", shirt: color })}>🧍 Spawn NPC</button></div>
        <div className="grid grid-cols-3 gap-1">{[["W", cw, setCw], ["D", cd, setCd], ["H", ch, setCh]].map(([l, v, f]: any) => <label key={l} className="flex items-center gap-1">{l}<input type="number" value={v} onChange={e => f(+e.target.value)} className="w-full rounded bg-white/10 px-1 py-0.5" /></label>)}</div>
        <button className={B} onClick={() => add("construction", { ...here(), w: cw, d: cd, h: ch, color, name })}>🏗️ Place construction</button>
      </div>}
      {tab === "roads" && <div className="space-y-2 text-[11px]">
        {ed.selPiece && (() => { const e = ed.edits.find(x => x.id === ed.selPiece && x.kind === "model"); if (!e) return null; const jn = snapPiece(e.id, { ...e.data, x: Number(e.data.x), z: Number(e.data.z) }, ed.edits);
          return <div className="rounded-xl bg-cyan-400/10 p-2 space-y-1.5"><div className="font-bold">🧱 Selected piece: {lbl(e)}</div>
            <p className="text-white/60">Drag the blue dot to move it (it clicks onto the end of a nearby piece), the orange dot to turn it.</p>
            <div className="flex flex-wrap gap-1"><button className={B} onClick={() => nudge(e, -.5, 0)}>◀</button><button className={B} onClick={() => nudge(e, .5, 0)}>▶</button><button className={B} onClick={() => nudge(e, 0, -.5)}>▲</button><button className={B} onClick={() => nudge(e, 0, .5)}>▼</button>
              <button className={B} onClick={() => turn(e, -Math.PI / 36)}>⟲ 5°</button><button className={B} onClick={() => turn(e, Math.PI / 36)}>⟳ 5°</button><button className={B} onClick={() => turn(e, Math.PI / 2)}>90°</button>
              <button className={B} onClick={() => snap(e)}>Align grid</button>
              <button className={B} disabled={!jn} onClick={() => jn && void patch(e, { x: +jn.x.toFixed(3), z: +jn.z.toFixed(3), yaw: +jn.yaw.toFixed(4) })}>🔗 Join nearest piece</button>
              <button className={B} onClick={() => void next(e)}>⏭ Next piece</button>
              <button className={B} onClick={() => patch(e, { x: here().x, z: here().z })}>To me</button>
              <button className={B} onClick={() => setSelPiece(null)}>Done</button></div></div>; })()}
        <RoadToolbox B={B} cityId={cityId} err={err} patch={patch} />
        <p className="text-white/60">Pick a bridge style and piece, set its size, then place it where you stand. “Next piece” snaps the following piece to the end of the last one, same direction, so they line up.</p>
        <div className="flex flex-wrap gap-1">{[1, 2, 3, 4, 5].map(n => <button key={n} onClick={() => { setBn(n); const f = BRIDGE_PIECES.find(q => q.bridge === n && q.part === "road_a") ?? BRIDGE_PIECES.find(q => q.bridge === n)!; setPid(f.id); }} className={"rounded-lg px-2 py-1 font-black " + (bn === n ? "bg-amber-400 text-black" : "bg-white/10")}>Style {n}</button>)}</div>
        <div className="grid max-h-44 grid-cols-3 gap-1 overflow-y-auto">{BRIDGE_PIECES.filter(q => q.bridge === bn).map(q => <button key={q.id} onClick={() => setPid(q.id)} className={"overflow-hidden rounded-lg border text-left " + (pid === q.id ? "border-amber-400 bg-amber-400/15" : "border-white/10 bg-white/5")}><img src={"/models/bridges/previews/" + q.id + ".jpg"} alt="" loading="lazy" className="aspect-square w-full object-cover" /><div className="px-1 py-0.5 text-[10px] font-black leading-tight">{PART_LABEL[q.part] ?? q.part}{q.turn ? " · " + q.turn + "°" : ""}<div className="font-normal text-white/50">{q.size[0]}×{q.size[2]} m</div></div></button>)}</div>
        {piece?.approx && <p className="text-amber-300/80">This curve's turn angle is estimated; nudge/rotate it if the join is slightly off.</p>}
        {[["Length", sl, setSl], ["Width", sw, setSw], ["Height", sh, setSh]].map(([l, v, f]: any) => <div key={l} className="flex items-center gap-1"><span className="w-12">{l}</span><input type="range" min={.3} max={4} step={.05} value={v} onChange={e => f(+e.target.value)} className="flex-1" /><span className="w-24 text-right">×{(+v).toFixed(2)}{l === "Width" && piece?.w ? " ≈ " + (piece.w * v).toFixed(1) + " m" : l === "Length" && piece ? " ≈ " + ((piece.len ?? piece.size[0]) * v).toFixed(1) + " m" : ""}</span></div>)}
        <div className="flex items-center gap-2"><label className="flex items-center gap-1"><input type="checkbox" checked={mir} onChange={e => setMir(e.target.checked)} />Curve right</label><label className="flex items-center gap-1">Raise <input type="number" step={.5} value={elev} onChange={e => setElev(+e.target.value)} className="w-14 rounded bg-white/10 px-1 py-0.5" /> m</label></div>
        <div className="flex flex-wrap gap-1"><button className={B} onClick={() => place({ x: here().x, z: here().z, yaw: +((playerPos.yaw || 0) - Math.PI / 2).toFixed(4) })}>📍 Place here</button>
          <button className={B} disabled={!lastModel} onClick={() => lastModel && void next(lastModel)}>⏭ Next piece (after last)</button></div>
        <p className="text-white/50">Placed pieces appear in the Edit tab where you can move, rotate, resize, raise, mirror, add the next piece or delete them.</p></div>}
      {tab === "edit" && <div className="space-y-1.5 text-[11px]">{ed.edits.length === 0 && <p className="text-white/60">Nothing placed yet.</p>}
        {ed.edits.map(e => <div key={e.id} className="rounded-xl bg-white/5 p-2"><div className="mb-1 flex items-center justify-between font-bold"><span>{lbl(e)}</span><button className="text-red-300" onClick={() => { if (confirm("Delete this?")) void deleteEdit(e.id, cityId).catch(err); }}>🗑</button></div>
          <div className="flex flex-wrap gap-1"><button className={B} onClick={() => nudge(e, -1, 0)}>◀</button><button className={B} onClick={() => nudge(e, 1, 0)}>▶</button><button className={B} onClick={() => nudge(e, 0, -1)}>▲</button><button className={B} onClick={() => nudge(e, 0, 1)}>▼</button>
            {["car", "npc", "construction", "model"].includes(e.kind) && <><button className={B} onClick={() => turn(e, -Math.PI / 12)}>⟲</button><button className={B} onClick={() => turn(e, Math.PI / 12)}>⟳</button></>}
            {e.kind === "model" && <><button className={B} onClick={() => turn(e, Math.PI / 2)}>90°</button><button className={B} onClick={() => sc(e, "sl", .9)}>L−</button><button className={B} onClick={() => sc(e, "sl", 1.1)}>L＋</button><button className={B} onClick={() => sc(e, "sw", .9)}>W−</button><button className={B} onClick={() => sc(e, "sw", 1.1)}>W＋</button><button className={B} onClick={() => sc(e, "sh", .9)}>H−</button><button className={B} onClick={() => sc(e, "sh", 1.1)}>H＋</button><button className={B} onClick={() => patch(e, { e: +(Number(e.data.e || 0) + .5).toFixed(2) })}>Raise</button><button className={B} onClick={() => patch(e, { e: +(Number(e.data.e || 0) - .5).toFixed(2) })}>Lower</button><button className={B} onClick={() => patch(e, { mir: !e.data.mir })}>Mirror</button><button className={B} onClick={() => void next(e)}>⏭ Next</button></>}
            <button className={B} onClick={() => snap(e)}>Align</button>
            {e.kind === "model" && <button className={B + (ed.selPiece === e.id ? " !bg-amber-400 !text-black" : "")} onClick={() => { setSelPiece(ed.selPiece === e.id ? null : e.id); setTab("roads"); }}>📌 Handles</button>}
            {(e.kind === "road" || e.kind === "land" || e.kind === "bridge") && <button className={B + (ed.pinEdit === e.id ? " !bg-amber-400 !text-black" : "")} onClick={() => setPinEdit(e.id)}>📌 Pins</button>}
            {(e.kind === "road") && <><button className={B} onClick={() => patch(e, { curve: !e.data.curve })}>{e.data.curve ? "Straighten" : "Curve"}</button>
              <select className="rounded-lg bg-white/10 px-1 text-[11px]" value="" onChange={ev => { const o = ed.edits.find(x => x.id === ev.target.value); if (o) void join(e, o); }}><option value="">Join with…</option>{ed.edits.filter(x => x.kind === "road" && x.id !== e.id).map(x => <option key={x.id} value={x.id}>{lbl(x)} #{ed.edits.indexOf(x) + 1}</option>)}</select></>}
            {e.kind === "land" && <><button className={B} onClick={() => { const ks = Object.keys(LAND_KINDS), i = ks.indexOf(e.data.surface || "grass"); void patch(e, { surface: ks[(i + 1) % ks.length] }); }}>Surface: {LAND_KINDS[e.data.surface || "grass"]?.label}</button><button className={B} onClick={() => patch(e, { dy: +(Number(e.data.dy ?? 0) + .25).toFixed(2) })}>Raise</button><button className={B} onClick={() => patch(e, { dy: +(Number(e.data.dy ?? 0) - .25).toFixed(2) })}>Lower</button><button className={B} onClick={() => patch(e, { curve: !e.data.curve })}>{e.data.curve ? "Straighten" : "Curve"}</button>
              <button className={B} onClick={() => { const o = landOutline(e.data); const cx = o.reduce((a, p) => a + p[0], 0) / o.length, cz = o.reduce((a, p) => a + p[1], 0) / o.length; playerPos.teleport = [cx, cz]; }}>Find</button>
              <button className={B} onClick={() => { const o = landOutline(e.data); const cx = o.reduce((a, p) => a + p[0], 0) / o.length, cz = o.reduce((a, p) => a + p[1], 0) / o.length; void add("construction", { x: +cx.toFixed(2), z: +cz.toFixed(2), yaw: 0, w: 14, d: 12, h: 8, color, name: (e.data.name || "Building") + " site" }); }}>Build here</button></>}
            {(e.kind === "land" || e.kind === "bridge" || e.kind === "construction") && <button className={B} onClick={() => { const n = prompt("Name", e.data.name || ""); if (n !== null) void patch(e, { name: n }); }}>Rename</button>}
            {e.kind === "bridge" && <><button className={B} onClick={() => patch(e, { h: +(Number(e.data.h ?? 1.2) + .5).toFixed(2) })}>↑</button><button className={B} onClick={() => patch(e, { h: Math.max(0, +(Number(e.data.h ?? 1.2) - .5).toFixed(2)) })}>↓</button></>}
            {["car", "npc", "construction"].includes(e.kind) && <button className={B} onClick={() => patch(e, { ...here() })}>To me</button>}
            {e.kind === "model" && <button className={B} onClick={() => patch(e, { x: here().x, z: here().z })}>To me</button>}
            {e.kind === "road" && <><button className={B} onClick={() => patch(e, { w: Math.max(3, Number(e.data.w || 8) - 1) })}>−w</button><button className={B} onClick={() => patch(e, { w: Number(e.data.w || 8) + 1 })}>＋w</button></>}</div></div>)}
        <BuiltinRoad B={B} err={err} /></div>}
      {tab === "furn" && <div className="space-y-2 text-[11px]">
        {!building ? <p className="text-white/60">Go inside any building (hospital, court, university, shops, airport…), turn editing on and tap a piece of furniture. Your own home is arranged from its Rearrange button.</p> : <>
          <div className="font-bold">{building}</div>
          <div className="flex gap-1"><button className={B} onClick={() => setFurnMode(!ed.furnMode)}>{ed.furnMode ? "Editing: ON" : "Editing: OFF"}</button><button className={B} onClick={() => { if (confirm("Reset all furniture here?")) void resetFurn(building, null).catch(err); }}>Reset all</button></div>
          {s ? <div className="space-y-1"><div>Selected #{s.idx} · x {s.x} z {s.z} · {s.rot * 90}°</div>
            <div className="flex flex-wrap gap-1"><button className={B} onClick={() => moveSel(-.25, 0, 0)}>◀</button><button className={B} onClick={() => moveSel(.25, 0, 0)}>▶</button><button className={B} onClick={() => moveSel(0, -.25, 0)}>▲</button><button className={B} onClick={() => moveSel(0, .25, 0)}>▼</button><button className={B} onClick={() => moveSel(0, 0, 1)}>Rotate 90°</button><button className={B} onClick={() => { void resetFurn(building, "b" + s.idx).catch(err); selectFurn(null); }}>Reset</button></div></div> : <p className="text-white/60">Tap a piece of furniture in the room to select it.</p>}
          <p className="text-white/50">Moved furniture does not change where you can walk yet.</p></>}
      </div>}
      {tab === "travel" && <div className="space-y-2 text-[11px]"><p className="text-white/60">Oasis City is the only city.</p>
        <div className="flex gap-1"><button className={B} onClick={async () => { try { await gotoCity("michael_city"); window.location.reload(); } catch (e) { err(e); } }}>✈ Oasis City</button></div></div>}
    </div>}
  </>;
}

/** Move / widen the closest built-in road of Oasis City. Saved for everyone; the map redraws on reload. */
function BuiltinRoad({ B, err }: { B: string; err: (e: unknown) => void }) {
  const ed = useEditor(), [hit, setHit] = useState<ReturnType<typeof nearestBuiltinRoad>>(null);
  const f = hit ? ed.furn[ROADS]?.["r" + roadKey(hit.i)] ?? { x: 0, z: 0, rot: 0 } : null;
  const set = (o: { x: number; z: number; rot: number }) => hit && void setFurn(ROADS, "r" + roadKey(hit.i), o).catch(err);
  return <div className="space-y-1 border-t border-white/10 pt-2 text-[11px]">
    <div className="font-bold">Built-in roads</div>
    <button className={B} onClick={() => setHit(nearestBuiltinRoad(playerPos.x, playerPos.z))}>🛣️ Pick road nearest me</button>
    {hit && f && <><div>Road #{hit.i} · {hit.kind} · {(hit.w + f.rot).toFixed(1)} m wide · {hit.d.toFixed(0)} m away · shifted {f.x}, {f.z}</div>
      <div className="flex flex-wrap gap-1"><button className={B} onClick={() => set({ ...f, rot: f.rot + 1 })}>Wider</button><button className={B} onClick={() => set({ ...f, rot: f.rot - 1 })}>Narrower</button>
        <button className={B} onClick={() => set({ ...f, x: f.x - 1 })}>◀</button><button className={B} onClick={() => set({ ...f, x: f.x + 1 })}>▶</button><button className={B} onClick={() => set({ ...f, z: f.z - 1 })}>▲</button><button className={B} onClick={() => set({ ...f, z: f.z + 1 })}>▼</button>
        <button className={B} onClick={() => set({ x: 0, z: 0, rot: 0 })}>Reset</button><button className={B} onClick={() => location.reload()}>Reload to see</button></div></>}
    <p className="text-white/50">Moving or widening a built-in road changes where cars and people can go. To make new land beside built-in land, use Make land; it joins the ground and can be walked on.</p></div>;
}

/** Tap a road on the map, then shape it: convert built-in roads to pins, smooth, straighten, align, re-space, shift, split, widen. */
function RoadToolbox({ B, cityId, err, patch }: { B: string; cityId: string; err: (e: unknown) => void; patch: (e: CityEdit, d: any) => Promise<void> }) {
  const ed = useEditor(), [step, setStep] = useState(10), [amt, setAmt] = useState(1), [shift, setShift] = useState(1), [sag, setSag] = useState(20), [rad, setRad] = useState(15);
  const road = ed.edits.find(e => e.kind === "road" && e.id === ed.pinEdit) ?? null;
  const picked = ed.picked;
  const edge = picked?.kind === "edge" ? EDGES.find(e => e.id === picked.id) ?? null : null;
  const mc = ed.mcEdit;
  const pts = (mc !== null ? michaelRoadPts(mc) ?? [] : road?.data.pts ?? []) as P[];
  const set = (n: P[], extra: any = {}) => { if (mc !== null) void setMcRoadPts(mc, n).catch(err); else if (road) void patch(road, { pts: n.map(q => [+q[0].toFixed(2), +q[1].toFixed(2)]), ...extra }); };
  const take = async () => {
    if (!edge) return;
    try {
      const src = edge.pts.map(q => [q[0], q[1]] as P);
      await saveEdit("road", { pts: resamplePts(src, 14).map(q => [+q[0].toFixed(2), +q[1].toFixed(2)]), w: edge.width, curve: true, from: edge.id }, cityId);
      await hideEdge(edge.id, true); setPicked(null); toast.success("Road converted. Drag its pins; reload to hide the original.");
    } catch (e) { err(e); }
  };
  const split = async (i: number) => {
    if (!road) return; const [a, b] = splitAt(pts, i);
    try { await saveEdit("road", { ...road.data, pts: a }, cityId, road.id); await saveEdit("road", { ...road.data, pts: b }, cityId); toast.success("Split in two"); } catch (e) { err(e); }
  };
  return <div className="rounded-xl bg-amber-400/10 p-2 space-y-1.5">
    <div className="font-bold">🛣️ Shape a road</div>
    <button className={B + (ed.roadPick ? " !bg-amber-400 !text-black" : "")} onClick={() => setRoadPick(!ed.roadPick)}>{ed.roadPick ? "👆 Tap a road or kit piece…" : "👆 Tap a road / kit piece to select"}</button>
    {edge && <div className="space-y-1"><div>Built-in road {edge.name || edge.id} · {edge.kind} · {edge.width.toFixed(1)} m · {Math.round(edge.poly.len)} m long{isHidden(edge.id) ? " · converted" : ""}</div>
      <button className={B} onClick={() => void take()}>✏️ Make editable (pins)</button></div>}
    {(road || mc !== null) && <div className="space-y-1">
      <div>{mc !== null ? `Built-in Oasis City road #${mc} · ${pts.length} pins · ${michaelRoadWidth(mc).toFixed(1)} m wide. Its junction links, traffic and collision follow the pins; the painted surface redraws after a reload. ` : "Editing road"} · {pts.length} pins {road ? `· ${Number(road.data.w || 8).toFixed(1)} m wide${road.data.from ? " · from " + road.data.from : ""}. ` : ""}Drag the yellow pins, cyan pins add one, double-tap a pin to delete.</div>
      <div className="flex flex-wrap gap-1">
        <button className={B} onClick={() => set(smoothPts(pts))}>Smooth</button>
        <button className={B} onClick={() => set(straightenPts(pts, amt))}>Straighten</button>
        <button className={B} onClick={() => set(alignAngles(pts))}>Align 45°</button>
        <button className={B} onClick={() => set(simplifyPts(pts))}>Fewer pins</button>
        <button className={B} onClick={() => set(resamplePts(pts, step))}>Even pins</button>
        <button className={B} onClick={() => set(snapGrid(pts, 1))}>Snap 1 m</button>
        <button className={B} onClick={() => set([...pts].reverse())}>Reverse</button>
        <button className={B} onClick={() => set(shiftSideways(pts, -shift))}>⟵ Shift</button>
        <button className={B} onClick={() => set(shiftSideways(pts, shift))}>Shift ⟶</button>
        {road && <><button className={B} onClick={() => patch(road, { curve: !road.data.curve })}>{road.data.curve ? "Straight segments" : "Curve"}</button>
        <button className={B} onClick={() => patch(road, { w: Math.max(3, Number(road.data.w || 8) - 0.5) })}>− width</button>
        <button className={B} onClick={() => patch(road, { w: Number(road.data.w || 8) + 0.5 })}>＋ width</button></>}
        {mc !== null && <><button className={B} onClick={() => void resetMcRoad(mc).catch(err)}>↺ Reset road</button><button className={B} onClick={() => setMcEdit(null)}>Done</button></>}
        {road && pts.length > 3 && <button className={B} onClick={() => void split(Math.floor(pts.length / 2))}>Split middle</button>}
      </div>
      <div className="rounded-lg bg-white/5 p-1.5 space-y-1">
        <div className="font-bold">⌒ Arc tools</div>
        <div className="flex flex-wrap items-center gap-1.5">
          <label className="text-white/70">Bulge {sag} m<input type="range" min={-120} max={120} step={1} value={sag} onChange={e => setSag(+e.target.value)} className="ml-1 w-24 align-middle" /></label>
          <button className={B} onClick={() => set(arcPts(pts, sag, step))}>Arc whole road</button>
          <button className={B} onClick={() => set(arcPts(pts, -sag, step))}>Arc other way</button>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <label className="text-white/70">Corner radius {rad} m<input type="range" min={3} max={80} step={1} value={rad} onChange={e => setRad(+e.target.value)} className="ml-1 w-24 align-middle" /></label>
          <button className={B} onClick={() => set(filletPts(pts, rad))}>Round all corners</button>
        </div>
        <p className="text-white/45">Arc bends the road through its two end pins. Round corners turns each sharp bend into a smooth curve of that radius. Tap the road line to add a pin anywhere.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-white/70">
        <label>Straighten {Math.round(amt * 100)}%<input type="range" min={0.1} max={1} step={0.1} value={amt} onChange={e => setAmt(+e.target.value)} className="ml-1 w-20 align-middle" /></label>
        <label>Pin gap {step} m<input type="range" min={4} max={40} step={2} value={step} onChange={e => setStep(+e.target.value)} className="ml-1 w-20 align-middle" /></label>
        <label>Shift {shift} m<input type="range" min={0.5} max={10} step={0.5} value={shift} onChange={e => setShift(+e.target.value)} className="ml-1 w-20 align-middle" /></label>
      </div></div>}
    {ed.picked?.kind === "mc" && mc === null && <div className="space-y-1"><div>Built-in Oasis City road #{ed.picked.i} · {michaelRoadWidth(ed.picked.i).toFixed(1)} m wide.</div><button className={B} onClick={() => setMcEdit((ed.picked as { i: number }).i)}>✏️ Edit with pins</button></div>}
    {!edge && !road && mc === null && !ed.picked && <p className="text-white/50">Turn on tap mode, then tap any road: built-in Oasis roads convert into editable pins; your own roads open their pins and tools.</p>}
  </div>;
}
