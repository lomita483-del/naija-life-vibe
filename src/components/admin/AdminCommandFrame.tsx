import type { ReactNode } from "react";
import { Activity, Database, ShieldCheck, Users, Zap } from "lucide-react";

type Props = {
  children: ReactNode;
  role: string;
  stats?: Record<string, any>;
  health?: Record<string, any>;
};

export function AdminCommandFrame({ children, role, stats = {}, health = {} }: Props) {
  const healthItems = Object.entries(health).slice(0, 3);
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#03070d] text-white">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 opacity-40" style={{ backgroundImage: "linear-gradient(rgba(34,211,238,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,.045) 1px, transparent 1px)", backgroundSize: "42px 42px", maskImage: "linear-gradient(to bottom, black, transparent 85%)" }} />
      <div aria-hidden="true" className="pointer-events-none fixed -left-48 top-24 h-[34rem] w-[34rem] rounded-full bg-cyan-500/10 blur-[120px]" />
      <div aria-hidden="true" className="pointer-events-none fixed -right-48 bottom-0 h-[34rem] w-[34rem] rounded-full bg-emerald-500/10 blur-[120px]" />
      <div className="relative z-10">
        <div className="border-b border-cyan-300/15 bg-[#06111d]/90 px-4 py-2.5 backdrop-blur-2xl sm:px-6">
          <div className="mx-auto flex max-w-[1800px] flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="grid h-7 w-7 place-items-center rounded-lg border border-cyan-300/25 bg-cyan-300/10 text-cyan-200"><ShieldCheck size={15}/></span>
              <div><div className="text-[9px] font-black uppercase tracking-[.28em] text-cyan-100">Oasis City · Administrator Command Center</div><div className="text-[9px] uppercase tracking-[.16em] text-white/35">Secure operations interface · {role.replaceAll("_", " ")}</div></div>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px]">
              <span className="inline-flex items-center gap-1.5 text-emerald-300"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400"/> Admin session active</span>
              <span className="inline-flex items-center gap-1.5 text-white/55"><Users size={12}/> {Number(stats.online ?? 0).toLocaleString()} online</span>
              <span className="inline-flex items-center gap-1.5 text-white/55"><Activity size={12}/> {Number(stats.players ?? 0).toLocaleString()} residents</span>
              <span className="hidden items-center gap-1.5 text-white/40 md:inline-flex"><Database size={12}/> {healthItems.length ? healthItems.map(([k,v]) => `${k}: ${String(v)}`).join(" · ") : "Telemetry via system monitor"}</span>
              <span className="hidden items-center gap-1.5 text-cyan-200/60 xl:inline-flex"><Zap size={12}/> LIVE CONTROL LINK</span>
            </div>
          </div>
        </div>
        <div className="relative">{children}</div>
        <div className="pointer-events-none fixed bottom-0 left-0 right-0 z-[55] hidden h-[2px] bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent lg:block" />
      </div>
    </div>
  );
}
