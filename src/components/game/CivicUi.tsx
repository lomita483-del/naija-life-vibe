import { useEffect, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { rp } from "@/lib/civic";

export const Card = ({ children, className = "" }: { children: ReactNode; className?: string }) => <div className={"rounded-2xl bg-white p-3 shadow-sm " + className}>{children}</div>;
export const H = ({ children }: { children: ReactNode }) => <h3 className="mb-1.5 px-0.5 text-[11px] font-black uppercase tracking-wider text-black/45">{children}</h3>;
export const Btn = ({ children, onClick, disabled, tone = "green", className = "" }: { children: ReactNode; onClick?: () => void; disabled?: boolean; tone?: "green" | "red" | "blue" | "gray" | "amber"; className?: string }) => {
  const c = { green: "bg-emerald-600 text-white", red: "bg-red-600 text-white", blue: "bg-indigo-600 text-white", gray: "bg-black/10 text-black", amber: "bg-amber-500 text-black" }[tone];
  return <button type="button" disabled={disabled} onClick={onClick} className={"rounded-xl px-3 py-2.5 text-xs font-black disabled:opacity-40 " + c + " " + className}>{children}</button>;
};
export const Inp = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={"w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm outline-none " + (p.className ?? "")} />;
export const Tabs = ({ tabs, value, onChange }: { tabs: [string, string][]; value: string; onChange: (v: string) => void }) => (
  <div className="sticky top-0 z-10 flex gap-1 overflow-x-auto bg-[#f4f5f7] p-2">
    {tabs.map(([id, label]) => <button key={id} type="button" onClick={() => onChange(id)} className={"shrink-0 rounded-full px-3 py-1.5 text-[11px] font-black " + (value === id ? "bg-black text-white" : "bg-white text-black/60")}>{label}</button>)}
  </div>
);
export const Stars = ({ n }: { n: number }) => <span className="text-sm">{"★".repeat(n)}<span className="text-black/20">{"★".repeat(Math.max(0, 5 - n))}</span></span>;
export const Bar = ({ v, color = "bg-emerald-500" }: { v: number; color?: string }) => <div className="h-2 overflow-hidden rounded-full bg-black/10"><div className={"h-full " + color} style={{ width: Math.max(0, Math.min(100, v)) + "%" }} /></div>;

/** Search players by username and pick one. */
export function PlayerPick({ onPick, label = "Find player" }: { onPick: (p: { id: string; name: string; username: string }) => void; label?: string }) {
  const [q, setQ] = useState(""); const [rows, setRows] = useState<any[]>([]);
  useEffect(() => { if (q.trim().length < 2) { setRows([]); return; } const t = window.setTimeout(() => { void rp<any[]>("player_search", { _q: q }).then(setRows).catch(() => setRows([])); }, 250); return () => window.clearTimeout(t); }, [q]);
  return <div><Inp placeholder={label + " (type 2+ letters)"} value={q} onChange={e => setQ(e.target.value)} />
    {rows.length > 0 && <div className="mt-1 overflow-hidden rounded-xl border border-black/10 bg-white">{rows.map(r => <button key={r.id} type="button" onClick={() => { onPick(r); setQ(""); setRows([]); }} className="flex w-full justify-between border-b border-black/5 px-3 py-2 text-left text-xs last:border-0"><b>{r.name}</b><span className="text-black/40">@{r.username}</span></button>)}</div>}
  </div>;
}
