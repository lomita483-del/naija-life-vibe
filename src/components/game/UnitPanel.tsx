import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { X } from "lucide-react";
import { unitEnter, unitInvite, unitKnock, unitKnockStatus, unitPanel, type UnitPanelData, type UnitSlot } from "@/lib/units";

/** Opens at a house front door: five private interiors share this building. */
export function UnitPanel({ code, label, onClose, onEnter }: { code: string; label: string; onClose: () => void; onEnter: (slot: number) => void }) {
  const [data, setData] = useState<UnitPanelData | null>(null);
  const [err, setErr] = useState("");
  const [knocking, setKnocking] = useState<number | null>(null);
  const [inviteFor, setInviteFor] = useState<number | null>(null);
  const [who, setWho] = useState("");
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const refresh = useCallback(async () => { try { const d = await unitPanel(code); if (alive.current) { setData(d); setErr(""); } } catch (e) { if (alive.current) setErr((e as Error).message); } }, [code]);
  useEffect(() => { void refresh(); }, [refresh]);

  const enter = async (slot: number) => { try { await unitEnter(code, slot); onEnter(slot); } catch (e) { toast.error((e as Error).message); void refresh(); } };
  const knock = async (slot: number) => {
    setKnocking(slot);
    try {
      const id = await unitKnock(code, slot);
      toast.message("You knocked. Waiting for the owner to open the door…");
      for (let i = 0; i < 30 && alive.current; i++) {
        await new Promise(r => setTimeout(r, 2000));
        const s = await unitKnockStatus(id);
        if (s === "accepted") { toast.success("The owner opened the door."); onEnter(slot); return; }
        if (s === "declined") { toast.error("The owner did not open the door."); break; }
      }
    } catch (e) { toast.error((e as Error).message); } finally { if (alive.current) setKnocking(null); }
  };
  const invite = async (slot: number) => {
    try { const r = await unitInvite(code, slot, who.trim()); toast.success(r.message); setWho(""); setInviteFor(null); } catch (e) { toast.error((e as Error).message); }
  };

  const row = (s: UnitSlot) => {
    if (s.state === "mine") return <div key={s.slot} className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3">
      <div className="text-sm font-black">Interior {s.slot}: <span className="text-emerald-200">your interior</span>, click to enter</div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button onClick={() => void enter(s.slot)} className="rounded-lg bg-emerald-400 px-3 py-2 text-xs font-black text-black">Enter</button>
        <button onClick={() => setInviteFor(inviteFor === s.slot ? null : s.slot)} className="rounded-lg bg-white/15 px-3 py-2 text-xs font-black">Invite someone</button>
      </div>
      {inviteFor === s.slot && <div className="mt-2 flex gap-2"><input value={who} onChange={e => setWho(e.target.value)} placeholder="@username" className="min-w-0 flex-1 rounded-lg bg-white/10 px-3 py-2 text-xs outline-none" /><button onClick={() => void invite(s.slot)} className="rounded-lg bg-amber-300 px-3 py-2 text-xs font-black text-black">Send</button></div>}
    </div>;
    if (s.state === "taken") return <div key={s.slot} className="rounded-xl border border-white/10 bg-white/5 p-3">
      <div className="text-sm font-black">Interior {s.slot}: {s.owner_name}'s interior</div>
      <div className="text-[11px] text-white/60">{s.invited ? "You are invited. Click to enter." : "You can't access it. Knock to let the owner open the door for you."}</div>
      <div className="mt-2">{s.invited
        ? <button onClick={() => void enter(s.slot)} className="w-full rounded-lg bg-emerald-400 px-3 py-2 text-xs font-black text-black">Enter (invited)</button>
        : <button disabled={knocking !== null} onClick={() => void knock(s.slot)} className="w-full rounded-lg bg-sky-400/25 px-3 py-2 text-xs font-black text-sky-100 disabled:opacity-40">{knocking === s.slot ? "Waiting…" : "Knock"}</button>}</div>
    </div>;
    return <div key={s.slot} className="rounded-xl border border-amber-300/20 bg-amber-300/5 p-3">
      <div className="text-sm font-black">Interior {s.slot}: <span className="text-amber-200">out for rent</span></div>
      <div className="text-[11px] text-white/60">Nobody owns it yet. Rent it at the Auction House.</div>
    </div>;
  };

  return createPortal(
    <div className="fixed inset-0 z-[95] flex items-end justify-center bg-black/60 p-3 sm:items-center" onClick={onClose}>
      <div className="max-h-[88vh] w-full max-w-md overflow-y-auto rounded-2xl border border-white/15 bg-[#10141a] p-4 text-white shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between"><h2 className="text-sm font-black">🚪 {label} · 5 private interiors</h2>
          <button onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full bg-white/10"><X size={16} /></button></div>
        <div className="mt-2 rounded-lg border border-amber-300/15 bg-amber-300/5 p-2 text-[10px] text-amber-100/80">{code.startsWith("est-") ? "Estate home · 35×35m starting size · expandable up to 60×60m · Ground, 1st and 2nd floors with stairs and a 2×2m elevator." : "Residential home · fixed 14×14m · one floor · not expandable."}</div>
        <div className="mt-3 space-y-2">
          {!data && !err && <p className="text-xs text-white/60">Loading…</p>}
          {err && <p className="rounded-lg bg-red-400/10 p-2 text-xs text-red-200">{err}</p>}
          {data?.slots.map(row)}
        </div>
      </div>
    </div>, document.body);
}
