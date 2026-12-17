import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { rp } from "@/lib/civic";

type Zone = { key: string; label: string; icon: string; count: number; points: number };
type Comfort = { score: number; level: number; level_name: string; next_at: number | null; bonus: number; complete: boolean; zones: Zone[] };
type State = { comfort: Comfort; is_public: boolean; title: string; likes: number; relax_in: number; has_home: boolean };
type Top = { owner: string; name: string; title: string; likes: number; score: number; level_name: string; mine: boolean; liked_today: boolean };

const TIPS: Record<string, string> = {
  sleep: "Buy a bed (Beds) — it is the biggest comfort boost.",
  kitchen: "Add a fridge, cooker or counter (Kitchen).",
  living: "Add a sofa, table or rug (Seating, Tables, Rugs).",
  bath: "Add a toilet, shower or basin (Bathroom).",
  work: "A desk or PC adds a Workspace.",
  fun: "A TV, console or gym gear adds Entertainment.",
  decor: "Plants, lamps and paintings add Style.",
};

/** Home app: comfort score per room, Home Level, relax perk, and the public showcase. */
export function HomeComfortApp() {
  const [s, setS] = useState<State | null>(null);
  const [top, setTop] = useState<Top[]>([]);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [tiers, setTiers] = useState<{ basic: number; premium: number; luxury: number } | null>(null);
  const [tour, setTour] = useState<{ owner: string; title: string; score: { level_name: string; score: number }; highlights: { name: string; icon: string }[] } | null>(null);
  const [tab, setTab] = useState<"mine" | "top">("mine");
  const load = useCallback(() => {
    rp<State>("home_comfort").then(v => { setS(v); setTitle(t => t || v.title || ""); }).catch(e => toast.error(e instanceof Error ? e.message : "Could not load your home."));
    rp<{ basic: number; premium: number; luxury: number }>("home_tiers").then(setTiers).catch(() => undefined);
    rp<Top[]>("home_top").then(setTop).catch(() => undefined);
  }, []);
  useEffect(() => { load(); }, [load]);
  const run = async (fn: string, args: Record<string, unknown> = {}) => {
    setBusy(true);
    try { const r = await rp<{ message?: string }>(fn, args); if (r?.message) toast.success(r.message); window.dispatchEvent(new CustomEvent("lagos-refresh-player")); load(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Something went wrong."); }
    finally { setBusy(false); }
  };
  if (!s) return <div className="p-6 text-center text-sm text-black/50">Loading…</div>;
  const c = s.comfort;
  const prevAt = [0, 0, 20, 60, 120, 200][c.level] ?? 0;
  const pct = c.next_at ? Math.round(((c.score - prevAt) / (c.next_at - prevAt)) * 100) : 100;
  const missing = c.zones.filter(z => z.count === 0 && ["sleep", "kitchen", "living", "bath"].includes(z.key));
  return <div className="space-y-3 p-3">
    <div className="flex gap-1 rounded-full bg-black/5 p-1 text-xs font-bold">
      {(["mine", "top"] as const).map(t => <button key={t} onClick={() => setTab(t)} className={"flex-1 rounded-full py-1.5 " + (tab === t ? "bg-white shadow" : "text-black/50")}>{t === "mine" ? "My home" : "Top homes"}</button>)}
    </div>
    {tab === "mine" && <>
      <div className="rounded-2xl bg-white p-3 shadow-sm">
        <div className="flex items-center justify-between"><div><div className="text-[11px] font-bold uppercase text-black/40">Home level {c.level}</div><div className="text-lg font-black">{c.level_name}</div></div><div className="text-right"><div className="text-2xl font-black">{c.score}</div><div className="text-[11px] text-black/50">comfort points</div></div></div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/10"><div className="h-full rounded-full bg-emerald-500" style={{ width: Math.max(3, pct) + "%" }} /></div>
        <div className="mt-1 text-[11px] text-black/50">{c.next_at ? `${c.next_at - c.score} more points for the next level.` : "Top level reached."} {c.complete ? "Full home bonus +15 active." : "Own a bed, kitchen, living and bathroom item for +15."}</div>
      </div>
      <div className="rounded-2xl bg-white p-3 shadow-sm">
        <div className="mb-2 text-sm font-black">Rooms</div>
        <div className="grid grid-cols-2 gap-2">{c.zones.map(z => <div key={z.key} className={"rounded-xl p-2 text-xs " + (z.count ? "bg-emerald-50" : "bg-black/5")}><div className="font-bold">{z.icon} {z.label}</div><div className="text-black/60">{z.count} item{z.count === 1 ? "" : "s"} · {z.points} pts</div></div>)}</div>
        {missing.length > 0 && <div className="mt-2 space-y-1 text-[11px] text-black/60">{missing.map(z => <div key={z.key}>💡 {TIPS[z.key]}</div>)}</div>}
      </div>
      {tiers && <div className="rounded-2xl bg-white p-3 shadow-sm">
        <div className="mb-2 text-sm font-black">Furniture quality</div>
        <div className="grid grid-cols-3 gap-2 text-center text-xs"><div className="rounded-xl bg-black/5 p-2"><div className="text-lg font-black">{tiers.basic}</div>Basic</div><div className="rounded-xl bg-sky-50 p-2"><div className="text-lg font-black">{tiers.premium}</div>Premium</div><div className="rounded-xl bg-amber-50 p-2"><div className="text-lg font-black">{tiers.luxury}</div>Luxury</div></div>
        <div className="mt-1 text-[11px] text-black/50">Premium (₦30k+) and Luxury (₦100k+) pieces add the most comfort points.</div>
      </div>}
      <div className="rounded-2xl bg-white p-3 shadow-sm">
        <div className="text-sm font-black">Relax at home</div>
        <div className="text-[11px] text-black/50">Restores energy, fun and health. Higher home level = bigger boost. Once every 30 minutes.</div>
        <button disabled={busy || !s.has_home || s.relax_in > 0} onClick={() => void run("home_relax")} className="mt-2 w-full rounded-xl bg-emerald-600 py-2 text-sm font-bold text-white disabled:opacity-40">{!s.has_home ? "You need a home" : s.relax_in > 0 ? `Relaxed — again in ${s.relax_in}m` : "🛋️ Relax now"}</button>
      </div>
      <div className="rounded-2xl bg-white p-3 shadow-sm">
        <div className="text-sm font-black">Showcase</div>
        <div className="text-[11px] text-black/50">Show your home to other players. Each like tips you ₦500 (first 10 a day). You have {s.likes} like{s.likes === 1 ? "" : "s"}.</div>
        <input value={title} maxLength={40} onChange={e => setTitle(e.target.value)} placeholder="Give your home a name" className="mt-2 w-full rounded-xl border border-black/10 px-3 py-2 text-sm" />
        <div className="mt-2 flex gap-2">
          <button disabled={busy} onClick={() => void run("home_set_showcase", { _public: true, _title: title })} className="flex-1 rounded-xl bg-violet-600 py-2 text-sm font-bold text-white disabled:opacity-40">{s.is_public ? "Update showcase" : "Put on showcase"}</button>
          {s.is_public && <button disabled={busy} onClick={() => void run("home_set_showcase", { _public: false, _title: title })} className="rounded-xl bg-black/10 px-3 py-2 text-sm font-bold">Hide</button>}
        </div>
      </div>
    </>}
    {tab === "top" && tour && <div className="rounded-2xl bg-white p-3 shadow-sm"><div className="flex items-center justify-between"><div><div className="text-sm font-black">{tour.title || tour.owner + "'s home"}</div><div className="text-[11px] text-black/50">{tour.score.level_name} · {tour.score.score} pts</div></div><button onClick={() => setTour(null)} className="rounded-full bg-black/5 px-3 py-1 text-xs font-bold">Close</button></div>
      <div className="mt-2 text-[11px] font-bold text-black/50">Showpieces</div><div className="mt-1 grid grid-cols-2 gap-1 text-xs">{tour.highlights.map((x, i) => <div key={i} className="truncate rounded-lg bg-black/5 px-2 py-1">{x.icon} {x.name}</div>)}</div></div>}
    {tab === "top" && <div className="space-y-2">
      {top.length === 0 && <div className="rounded-2xl bg-white p-4 text-center text-sm text-black/50">No homes on the showcase yet. Be the first!</div>}
      {top.map((h, i) => <div key={h.owner} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
        <div className="w-6 text-center text-sm font-black text-black/40">{i + 1}</div>
        <div className="min-w-0 flex-1"><div className="truncate text-sm font-black">{h.title || h.name + "'s home"}</div><div className="truncate text-[11px] text-black/50">{h.name} · {h.level_name} · {h.score} pts</div></div>
        <button onClick={() => void rp<any>("home_tour", { _owner: h.owner }).then(setTour).catch(e => toast.error(e instanceof Error ? e.message : "Could not open the tour."))} className="rounded-full bg-black/5 px-3 py-1.5 text-xs font-bold">Tour</button>
        <button disabled={busy || h.mine || h.liked_today} onClick={() => void run("home_like", { _owner: h.owner })} className="rounded-full bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-600 disabled:opacity-40">❤ {h.likes}</button>
      </div>)}
    </div>}
  </div>;
}
