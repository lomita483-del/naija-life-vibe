import { rp } from "@/lib/civic";

type Msg = { ok?: boolean; message?: string };
export type DmMe = { number: string | null; share_location: boolean; read_receipts: boolean; show_last_seen: boolean; show_online: boolean; sim_fee: number; at_gov: boolean; unread: number; balance: number };
export type DmChat = { id: string; name: string; username: string; number: string; online: boolean; last_seen: string | null; location: string | null; last_msg: string | null; last_at: string | null; unread: number };
export type DmMsg = { id: string; mine: boolean; kind: "text" | "voice" | "money"; body: string; amount: number | null; reply_to: string | null; reply_text: string | null; created_at: string; status: "sent" | "delivered" | "read" | null };
export type DmFound = Msg & { id?: string; name?: string; username?: string; number?: string; added?: boolean };

export const dmMe = () => rp<DmMe>("dm_me");
export const dmSimRegister = () => rp<Msg>("dm_sim_register");
export const dmFind = (q: string) => rp<DmFound>("dm_find", { _q: q });
export const dmAdd = (id: string) => rp<Msg>("dm_add", { _pid: id });
export const dmRemove = (id: string) => rp<Msg>("dm_remove", { _pid: id });
export const dmList = () => rp<DmChat[]>("dm_list");
export const dmThread = (id: string) => rp<DmMsg[]>("dm_thread", { _with: id, _limit: 100 });
export const dmSend = (to: string, kind: "text" | "voice" | "money", body: string, reply?: string | null, amount?: number) =>
  rp<Msg>("dm_send", { _to: to, _kind: kind, _body: body, _reply: reply ?? null, _amount: amount ?? null });
export const dmPrefs = (p: { share_location: boolean; read_receipts: boolean; show_last_seen: boolean; show_online: boolean }) =>
  rp<Msg>("dm_prefs_set", { _share_location: p.share_location, _read_receipts: p.read_receipts, _show_last_seen: p.show_last_seen, _show_online: p.show_online });
