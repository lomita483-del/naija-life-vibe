// Purchase / spending history kept on this device (localStorage) so it never has to be stored in or read from the database.
import { useEffect, useState } from "react";
export type SpendEntry = { t: number; text: string; amount: number | null };
const KEY = "mc_spend_v1", MAX = 150;
export function readSpend(): SpendEntry[] { try { const v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } }
export function logSpend(text: string, amount?: number | null) {
  try {
    const m = /₦\s*([\d,]+)/.exec(text), a = amount ?? (m ? Number(m[1]!.replace(/,/g, "")) : null);
    const list = [{ t: Date.now(), text, amount: a }, ...readSpend()].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent("mc-spend-log"));
  } catch { /* storage unavailable: nothing to do */ }
}
export function clearSpend() { try { localStorage.removeItem(KEY); window.dispatchEvent(new CustomEvent("mc-spend-log")); } catch { /* ignore */ } }
export function useSpendLog() {
  const [list, setList] = useState<SpendEntry[]>(() => readSpend());
  useEffect(() => { const f = () => setList(readSpend()); window.addEventListener("mc-spend-log", f); window.addEventListener("storage", f); return () => { window.removeEventListener("mc-spend-log", f); window.removeEventListener("storage", f); }; }, []);
  return list;
}
