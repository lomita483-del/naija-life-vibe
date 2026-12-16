import { useEffect, useState } from "react";
import { toast } from "sonner";
import { rp } from "@/lib/civic";
import { ncAdminOverview, type NcAdmin, type NcAdminTable, type NcMenuItem, type NcType } from "@/lib/nightclub";

const card = "rounded-3xl border border-white/10 bg-gradient-to-b from-white/[.07] to-white/[.02] p-4";
const inp = "w-full rounded-xl border border-white/10 bg-black/35 px-2.5 py-2 text-sm text-white";
const btn = "rounded-xl bg-gradient-to-b from-amber-300 to-amber-400 px-3.5 py-2 text-xs font-bold text-black";
const naira = (n: number) => "₦" + Math.round(Number(n) || 0).toLocaleString("en-NG");

/** Oasis Night Club controls: opening, VIP/pool, ticket prices, bookings, DJ permissions, visitor and revenue stats. */
export function NightClubAdmin() {
  const [d, setD] = useState<NcAdmin | null>(null), [types, setTypes] = useState<NcType[]>([]), [dj, setDj] = useState(""), [tbls, setTbls] = useState<NcAdminTable[]>([]), [menu, setMenu] = useState<NcMenuItem[]>([]);
  const load = () => { void ncAdminOverview().then(x => { setD(x); setTypes(x.types); setTbls(x.tables ?? []); setMenu(x.menu ?? []); }).catch(e => toast.error((e as Error).message)); };
  useEffect(load, []);
  const run = async (fn: string, args: Record<string, unknown>, ok: string) => { try { await rp(fn, args); toast.success(ok); load(); } catch (e) { toast.error((e as Error).message); } };
  if (!d) return <div className="text-sm text-white/50">Loading…</div>;
  const c = d.config, setC = (p: Partial<typeof c>) => setD({ ...d, config: { ...c, ...p } });
  const saveCfg = () => run("nc_admin_set_config", { _enabled: c.enabled, _always_open: c.always_open, _open_hour: c.open_hour, _close_hour: c.close_hour, _vip: c.vip_enabled, _pool: c.pool_enabled, _lounge: c.lounge_enabled }, "Club settings saved");
  const Tog = ({ k, label }: { k: "enabled" | "always_open" | "vip_enabled" | "pool_enabled" | "lounge_enabled"; label: string }) => <label className="flex items-center justify-between rounded-xl bg-black/25 px-3 py-2 text-xs"><span>{label}</span><input type="checkbox" checked={c[k]} onChange={e => setC({ [k]: e.target.checked } as never)} className="h-4 w-4" /></label>;
  const s = d.stats;
  return <div className="space-y-5">
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[["Visitors (24h)", s["visitors_today"]], ["Elevator rides (24h)", s["visits_today"]], ["Tickets sold (24h)", s["tickets_today"]], ["Revenue (24h)", naira(s["revenue_today"] ?? 0)], ["Tickets total", s["tickets_total"]], ["Revenue total", naira(s["revenue_total"] ?? 0)]].map(([a, b]) => <div key={String(a)} className={card}><div className="text-[10px] uppercase tracking-wider text-white/45">{a}</div><div className="mt-1 text-xl font-black">{b ?? 0}</div></div>)}</div>
    <div className={card}>
      <div className="mb-3 font-bold">Access & opening hours</div>
      <div className="grid gap-2 sm:grid-cols-2"><Tog k="enabled" label="Club open to players" /><Tog k="always_open" label="Open 24/7 (ignore hours)" /><Tog k="vip_enabled" label="VIP tickets & lounge" /><Tog k="pool_enabled" label="Pool area" /><Tog k="lounge_enabled" label="Oasis Lounge (floor 1)" /></div>
      <div className="mt-3 grid grid-cols-2 gap-3"><label className="text-[10px] uppercase text-white/45">Opens (hour, Lagos)<input type="number" min={0} max={23} className={inp} value={c.open_hour} onChange={e => setC({ open_hour: Number(e.target.value) })} /></label><label className="text-[10px] uppercase text-white/45">Closes (hour, Lagos)<input type="number" min={0} max={23} className={inp} value={c.close_hour} onChange={e => setC({ close_hour: Number(e.target.value) })} /></label></div>
      <button className={btn + " mt-3"} onClick={() => void saveCfg()}>Save settings</button>
    </div>
    <div className={card}>
      <div className="mb-3 font-bold">Ticket categories & prices</div>
      <div className="space-y-3">{types.map((t, i) => { const up = (p: Partial<NcType>) => setTypes(types.map((x, j) => j === i ? { ...x, ...p } : x)); return <div key={t.slug} className="grid gap-2 rounded-2xl bg-black/20 p-3 sm:grid-cols-6">
        <input className={inp + " sm:col-span-2"} value={t.name} onChange={e => up({ name: e.target.value })} />
        <input className={inp} type="number" value={t.price} onChange={e => up({ price: Number(e.target.value) })} title="Price (₦)" />
        <input className={inp} type="number" value={t.valid_minutes} onChange={e => up({ valid_minutes: Number(e.target.value) })} title="Valid minutes" />
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={t.enabled} onChange={e => up({ enabled: e.target.checked })} />On sale</label>
        <button className={btn} onClick={() => void run("nc_admin_set_type", { _slug: t.slug, _name: t.name, _blurb: t.blurb, _price: t.price, _valid_minutes: t.valid_minutes, _enabled: t.enabled }, t.name + " saved")}>Save</button>
        <input className={inp + " sm:col-span-6"} value={t.blurb} onChange={e => up({ blurb: e.target.value })} placeholder="Short description" />
      </div>; })}</div>
      <p className="mt-2 text-[10px] text-white/40">Columns: name · price (₦) · valid for (minutes). Booking cost = category price × guests.</p>
    </div>
    <div className={card}>
      <div className="mb-3 font-bold">VIP tables ({s["tables_reserved"] ?? 0} reserved now)</div>
      <div className="space-y-2">{tbls.map((t, i) => <div key={t.id} className="grid grid-cols-6 gap-2 rounded-2xl bg-black/20 p-2"><span className="col-span-1 self-center text-[10px] uppercase text-white/50">{t.venue}</span><input className={inp + " col-span-2"} value={t.name} onChange={e => setTbls(tbls.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} /><input className={inp} type="number" value={t.price} onChange={e => setTbls(tbls.map((x, j) => j === i ? { ...x, price: Number(e.target.value) } : x))} /><label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={t.enabled} onChange={e => setTbls(tbls.map((x, j) => j === i ? { ...x, enabled: e.target.checked } : x))} />On</label><button className={btn} onClick={() => void run("nc_admin_set_table", { _id: t.id, _name: t.name, _price: t.price, _enabled: t.enabled }, "Table saved")}>Save</button></div>)}</div>
    </div>
    <div className={card}>
      <div className="mb-3 font-bold">Bar menu prices</div>
      <div className="space-y-2">{menu.map((m, i) => <div key={m.slug} className="grid grid-cols-5 gap-2 rounded-2xl bg-black/20 p-2"><span className="col-span-2 self-center text-xs">{m.emoji} {m.name}</span><input className={inp} type="number" value={m.price} onChange={e => setMenu(menu.map((x, j) => j === i ? { ...x, price: Number(e.target.value) } : x))} /><label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={m.enabled} onChange={e => setMenu(menu.map((x, j) => j === i ? { ...x, enabled: e.target.checked } : x))} />On</label><button className={btn} onClick={() => void run("nc_admin_set_menu", { _slug: m.slug, _price: m.price, _enabled: m.enabled }, "Menu saved")}>Save</button></div>)}</div>
    </div>
    <div className={card}>
      <div className="mb-3 font-bold">Occasion bookings</div>
      <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-xs"><thead className="text-[10px] uppercase text-white/40"><tr>{["Player", "Occasion", "Date", "Guests", "Category", "Paid", "Status"].map(h => <th key={h} className="px-2 py-2">{h}</th>)}</tr></thead>
        <tbody>{d.bookings.map(b => <tr key={b.id} className="border-t border-white/5"><td className="px-2 py-2">{b.username}</td><td className="px-2">{b.occasion}</td><td className="px-2">{b.event_date}</td><td className="px-2">{b.guests}</td><td className="px-2">{b.type_slug}</td><td className="px-2">{naira(b.price)}</td><td className="px-2"><select className="rounded bg-black/40 px-1 py-1" value={b.status} onChange={e => void run("nc_admin_booking_status", { _id: b.id, _status: e.target.value }, "Booking updated")}>{["pending", "confirmed", "completed", "cancelled"].map(x => <option key={x}>{x}</option>)}</select></td></tr>)}{!d.bookings.length && <tr><td className="px-2 py-4 text-white/40" colSpan={7}>No bookings yet.</td></tr>}</tbody></table></div>
    </div>
    <div className={card}>
      <div className="mb-2 font-bold">DJ permissions</div>
      <div className="flex gap-2"><input className={inp} placeholder="Player username" value={dj} onChange={e => setDj(e.target.value)} /><button className={btn} onClick={() => void run("nc_admin_dj", { _username: dj, _on: true }, "DJ access granted").then(() => setDj(""))}>Grant</button></div>
      <div className="mt-2 flex flex-wrap gap-2">{d.djs.map(x => <span key={x.id} className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs">🎧 {x.username}<button onClick={() => void run("nc_admin_dj", { _username: x.username, _on: false }, "Removed")}>✕</button></span>)}</div>
    </div>
  </div>;
}
