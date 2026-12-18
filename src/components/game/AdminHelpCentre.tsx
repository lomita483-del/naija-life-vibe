import { useCallback, useEffect, useMemo, useState } from "react";
import { adminConsoleSnapshot, adminMutation, adminPlayerDetail, getAdminRole } from "@/lib/game";
import { supabase } from "@/integrations/supabase/client";

type HelpReport = {
  id: string;
  category?: string;
  description?: string;
  evidence?: Record<string, unknown> | null;
  reporter_user_id?: string;
  reported_name?: string | null;
  status?: string;
  resolution?: string | null;
  created_at?: string;
  assigned_to?: string | null;
};

const allowed = new Set(["owner", "super_admin", "admin", "moderator", "support"]);
const evidenceOf = (r: HelpReport) => r.evidence && typeof r.evidence === "object" ? r.evidence : {};
const stamp = (v?: string) => v ? new Date(v).toLocaleString() : "Just now";

/** Persistent in-game support queue. It reuses the existing admin_reports queue and role-checked admin_mutation RPC. */
export function AdminHelpCentre({ myLocationId }: { myLocationId?: string }) {
  const [role, setRole] = useState("player");
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<HelpReport[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [playerDetail, setPlayerDetail] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    const [r, snapshot] = await Promise.all([getAdminRole(), adminConsoleSnapshot()]);
    setRole(r);
    if (!allowed.has(r)) return;
    const all = Array.isArray(snapshot?.reports) ? snapshot.reports as HelpReport[] : [];
    const queue = all.filter(x => String(x.category ?? "").toLowerCase().includes("world chat admin help") && ["open", "investigating"].includes(String(x.status ?? "open")));
    setRows(queue);
    setSelectedId(current => current && queue.some(x => x.id === current) ? current : queue[0]?.id ?? null);
  }, []);
  useEffect(() => { const openQueue = () => setOpen(true); window.addEventListener("oasis-open-admin-help-centre", openQueue); return () => window.removeEventListener("oasis-open-admin-help-centre", openQueue); }, []);
  useEffect(() => {
    let alive = true;
    const tick = async () => { try { await refresh(); if (alive) setError(""); } catch (e) { if (alive) setError(e instanceof Error ? e.message : "Could not refresh help requests."); } };
    void tick();
    const timer = window.setInterval(() => { if (alive) void tick(); }, 5000);
    return () => { alive = false; window.clearInterval(timer); };
  }, [refresh]);
  const selected = useMemo(() => rows.find(x => x.id === selectedId) ?? null, [rows, selectedId]);
  useEffect(() => { let alive = true; const id = selected ? String(evidenceOf(selected).player_id ?? "") : ""; if (!id) { setPlayerDetail(null); return; } void adminPlayerDetail(id).then(v => { if (alive) setPlayerDetail(v); }).catch(() => { if (alive) setPlayerDetail(null); }); return () => { alive = false; }; }, [selected?.id]);
  const act = async (status: "investigating" | "resolved") => {
    if (!selected || busy) return;
    setBusy(true); setError("");
    try {
      const { data } = await supabase.auth.getUser();
      const reply = note.trim() || (status === "resolved" ? "Request marked as resolved." : "Request accepted and is being investigated.");
      const previous = String(selected.resolution ?? "").trim();
      const entry = `[${new Date().toLocaleString()}] ${role.replaceAll("_", " ").toUpperCase()}: ${reply}`;
      const transcript = [previous, entry].filter(Boolean).join("\\n\\n").slice(-8000);
      await adminMutation("report_update", {
        id: selected.id,
        status,
        assigned_to: data.user?.id ?? null,
        resolution: transcript
      });
      setNote("");
      await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update this request."); }
    finally { setBusy(false); }
  };

  const bringPlayerToAdmin = async () => {
    const playerId = String(evidenceOf(selected ?? ({} as HelpReport)).player_id ?? "");
    if (!playerId || !myLocationId) { setError("The player or your current location is unavailable."); return; }
    setBusy(true); setError("");
    try {
      await adminMutation("player_teleport", { player_id: playerId, location_id: myLocationId });
      setError("Player has been moved to your current location. Their game will refresh the location.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not bring player."); }
    finally { setBusy(false); }
  };
  const teleportToPlayer = (offset: 0 | 2) => {
    const userId = String(evidenceOf(selected ?? ({} as HelpReport)).user_id ?? "");
    if (!userId) { setError("This request has no live-world player identity. New help requests will include it."); return; }
    const requestId = String(Date.now()) + "-" + Math.random().toString(36).slice(2);
    const onResult = (event: Event) => {
      const d = (event as CustomEvent).detail ?? {};
      if (d.requestId !== requestId) return;
      window.removeEventListener("oasis-admin-teleport-result", onResult);
      window.clearTimeout(timeout);
      setError(d.ok ? "" : String(d.message ?? "Teleport failed."));
    };
    const timeout = window.setTimeout(() => {
      window.removeEventListener("oasis-admin-teleport-result", onResult);
      setError("The player position was not available. Confirm they are online in the same city.");
    }, 1800);
    window.addEventListener("oasis-admin-teleport-result", onResult);
    window.dispatchEvent(new CustomEvent("oasis-admin-teleport-to-player", { detail: { requestId, userId, offset } }));
  };
  if (!allowed.has(role)) return null;
  const evidence = selected ? evidenceOf(selected) : {};
  const locationId = String(evidence.location_id ?? "");
  return <>
    <button type="button" onClick={() => setOpen(true)} className="fixed left-3 top-[calc(62px+env(safe-area-inset-top))] z-[155] rounded-full border border-emerald-300/40 bg-[#071711]/95 px-3 py-2 text-[10px] font-black text-emerald-100 shadow-xl backdrop-blur">
      <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-emerald-400"/>Help Centre {rows.length > 0 && <span className="ml-1 rounded-full bg-rose-500 px-1.5 py-0.5 text-white">{rows.length}</span>}
    </button>
    {open && <section className="fixed inset-3 z-[260] flex max-h-[calc(100dvh-24px)] flex-col overflow-hidden rounded-3xl border border-emerald-300/25 bg-[#07110e]/[.98] text-white shadow-2xl backdrop-blur-2xl">
      <header className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div><p className="text-[9px] font-black uppercase tracking-[.22em] text-emerald-300">OASIS CITY · Operations</p><h2 className="text-lg font-black">Admin Help Centre</h2><p className="text-[10px] text-white/45">{role.replaceAll("_", " ")} · live request queue</p></div>
        <div className="flex items-center gap-2"><button type="button" onClick={() => void refresh()} className="rounded-xl bg-white/10 px-3 py-2 text-xs">Refresh</button><button type="button" onClick={() => setOpen(false)} aria-label="Close help centre" className="grid h-9 w-9 place-items-center rounded-full bg-white/10">✕</button></div>
      </header>
      <div className="grid min-h-0 flex-1 gap-3 overflow-hidden p-3 md:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)]">
        <div className="min-h-0 overflow-y-auto rounded-2xl border border-white/10 bg-black/20 p-2">
          <div className="mb-2 flex items-center justify-between px-2"><b className="text-xs">Incoming requests</b><span className="text-[10px] text-white/40">{rows.length} open</span></div>
          {rows.length === 0 && <p className="p-4 text-xs text-white/45">No pending World Chat help requests.</p>}
          {rows.map(r => { const ev = evidenceOf(r); return <button key={r.id} type="button" onClick={() => { setSelectedId(r.id); setNote(""); }} className={"mb-2 w-full rounded-xl border p-3 text-left " + (r.id === selectedId ? "border-emerald-300/50 bg-emerald-300/10" : "border-white/10 bg-white/[.03]")}>
            <div className="flex items-center justify-between gap-2"><b className="truncate text-xs">{String(ev.display_name ?? r.reported_name ?? "Player")}</b><span className="shrink-0 rounded-full bg-amber-300/10 px-2 py-1 text-[9px] text-amber-200">{r.status ?? "open"}</span></div>
            <p className="mt-1 line-clamp-2 text-[11px] text-white/65">{r.description}</p><p className="mt-2 text-[9px] text-white/35">{stamp(r.created_at)}</p>
          </button>; })}
        </div>
        <div className="min-h-0 overflow-y-auto rounded-2xl border border-white/10 bg-black/20 p-3">
          {!selected ? <p className="text-xs text-white/45">Select a request to inspect it.</p> : <>
            <div className="flex items-center justify-between gap-2"><h3 className="text-base font-black">{String(evidence.display_name ?? selected.reported_name ?? "Player")}</h3><span className="rounded-full bg-emerald-300/10 px-2 py-1 text-[9px] text-emerald-200">Level / profile available in player admin</span></div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-[10px]">
              <div className="rounded-xl bg-white/[.05] p-3"><span className="text-white/35">Level</span><p className="mt-1 font-bold">{playerDetail?.player?.level ?? "—"}</p></div>
              <div className="rounded-xl bg-white/[.05] p-3"><span className="text-white/35">Health / Energy</span><p className="mt-1 font-bold">{playerDetail?.player ? String(playerDetail.player.health ?? "—")+"% / "+String(playerDetail.player.energy ?? "—")+"%" : "Loading player…"}</p></div>
              <div className="rounded-xl bg-white/[.05] p-3"><span className="text-white/35">Current location</span><p className="mt-1 font-bold">{playerDetail?.location?.name ?? (locationId || "Not supplied")}</p></div>
              <div className="rounded-xl bg-white/[.05] p-3"><span className="text-white/35">Balance</span><p className="mt-1 font-bold">{playerDetail?.player?.balance == null ? "—" : "₦"+Number(playerDetail.player.balance).toLocaleString("en-NG")}</p></div>
              <div className="col-span-2 rounded-xl bg-white/[.05] p-3"><span className="text-white/35">Player / submitted</span><p className="mt-1 break-all">{String(evidence.player_id ?? "Not supplied")} · {stamp(selected.created_at)}</p></div>
            </div>
            <p className="mt-3 text-[9px] font-black uppercase tracking-wider text-emerald-200">Player's message</p><p className="mt-1 whitespace-pre-wrap rounded-xl bg-white/[.05] p-3 text-xs leading-relaxed text-white/80">{selected.description}</p>
            <label className="mt-3 block text-[9px] font-black uppercase tracking-wider text-white/45">Reply to player / resolution</label>{selected.resolution && <div className="mt-1 max-h-32 overflow-y-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-black/20 p-3 text-[10px] leading-relaxed text-white/55"><b className="mb-1 block text-[9px] uppercase tracking-wider text-emerald-200/70">Saved support history</b>{selected.resolution}</div>}
            <textarea value={note} onChange={e => setNote(e.target.value)} rows={3} placeholder="Write a new reply. Previous replies are retained in the support history..." className="mt-1 w-full resize-y rounded-xl border border-white/10 bg-black/30 p-3 text-xs outline-none focus:border-emerald-300/40"/>
            <div className="mt-3 flex flex-wrap gap-2">
              {role !== "support" && Boolean(evidence.player_id) && Boolean(myLocationId) && <button type="button" disabled={busy} onClick={() => void bringPlayerToAdmin()} className="rounded-xl border border-violet-300/30 bg-violet-300/10 px-3 py-2.5 text-xs font-bold text-violet-100">Bring player to my location</button>}
              {Boolean(evidence.user_id) && role !== "support" && <><button type="button" onClick={() => teleportToPlayer(0)} className="rounded-xl border border-sky-300/30 bg-sky-300/10 px-3 py-2.5 text-xs font-bold text-sky-100">Teleport to player</button><button type="button" onClick={() => teleportToPlayer(2)} className="rounded-xl border border-sky-300/30 bg-sky-300/10 px-3 py-2.5 text-xs font-bold text-sky-100">Teleport 2m away</button></>}
              <button disabled={busy} onClick={() => void act("investigating")} className="rounded-xl bg-amber-300 px-4 py-2.5 text-xs font-black text-black disabled:opacity-50">Accept / In progress</button><button disabled={busy} onClick={() => void act("resolved")} className="rounded-xl bg-emerald-400 px-4 py-2.5 text-xs font-black text-black disabled:opacity-50">Resolve request</button>
            </div>
            <p className="mt-3 text-[9px] text-white/35">Teleport uses the live presence position and works only when the requesting player is visible in the same city. Bring-player moves the player to the admin’s current location through the existing role-checked server action. Exact coordinate arrival and the 5m player/NPC freeze remain gated until their live-world controls are validated.</p>
          </>}
          {error && <p role="alert" className="mt-3 rounded-xl bg-rose-500/10 p-3 text-[10px] text-rose-200">{error}</p>}
        </div>
      </div>
    </section>}
  </>;
}
