import { useSpendLog, clearSpend } from "@/lib/spendLog";
/** What this player bought, stored only on this device. */
export function SpendHistory({ dark = false }: { dark?: boolean }) {
  const list = useSpendLog();
  const muted = dark ? "text-white/50" : "text-black/45";
  return <div className="mb-3">
    <div className="mb-1 flex items-center justify-between px-1"><h3 className={"text-xs font-black uppercase tracking-wider " + muted}>Purchases (this device)</h3>
      {list.length > 0 && <button onClick={clearSpend} className={"text-[10px] underline " + muted}>Clear</button>}</div>
    {list.length === 0 && <p className={"px-1 text-xs " + muted}>Nothing bought yet.</p>}
    {list.slice(0, 30).map((e, i) => <div key={e.t + "_" + i} className={"mb-1.5 flex items-center justify-between rounded-xl p-2.5 text-xs shadow-sm " + (dark ? "bg-white/10 text-white" : "bg-white")}>
      <div><b className="block">{e.text}</b><span className={muted}>{new Date(e.t).toLocaleString("en-NG", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" })}</span></div>
      {e.amount !== null && <b>−₦{e.amount.toLocaleString("en-NG")}</b>}
    </div>)}
  </div>;
}
