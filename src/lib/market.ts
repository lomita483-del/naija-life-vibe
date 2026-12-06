import { rp } from "@/lib/civic";

type Msg = { ok?: boolean; message?: string };
export type MkStall = {
  id: string; kind: "stall" | "unit" | "vendor"; dept: string; label: string; rent: number; buy_price: number | null; floor: number | null; biz_name: string | null;
  region: string; mine: boolean; vacant: boolean; owner: string | null; rented_until: string | null; rep: number; assistant: string | null; i_assist: boolean;
  cash: number | null; stock: { good: string; qty: number; price: number }[] | null;
};
export type MkGood = { code: string; dept: string; shop: string | null; name: string; wholesale: number; retail: number; kind: string };
export type MkMission = { code: string; title: string; descr: string; reward: number; xp: number; min_minutes: number; done: boolean };
export type MkOrder = { id: string; title: string; dest: string; reward: number; xp: number; status: string; mine: boolean; taken_at: string | null };
export type MkOverview = {
  balance: number; here: string | null; region: "city" | "village"; manager: boolean; admin: boolean;
  profile: { xp: number; rep: number };
  permits: { kind: string; expires_at: string }[];
  prices: { trader: number; retailer: number; wholesaler: number };
  stalls: MkStall[]; goods: MkGood[];
  career: { role: string; title: string; rank: number; points: number; salary: number; next_points: number | null } | null;
  on_shift: boolean; shift_started: string | null; missions: MkMission[];
  careers: { role: string; title: string; salary: number }[];
  orders: MkOrder[];
  my_complaints: { id: string; body: string; status: string; created_at: string }[];
};
export type MkView = { id: string; label: string; biz_name: string | null; owner: string | null; mine: boolean; rep: number; items: { good: string; name: string; qty: number | null; price: number }[] };
export type MkAdmin = {
  complaints: { id: string; body: string; status: string; created_at: string; who: string }[];
  stats: { rented: number; spaces: number; revenue_7d: number; permits: number };
};

export const mkOverview = () => rp<MkOverview>("mk_overview");
export const mkView = (id: string) => rp<MkView>("mk_stall_view", { _id: id });
export const mkPermit = (kind: string) => rp<Msg>("mk_permit_buy", { _kind: kind });
export const mkRent = (id: string, days: number) => rp<Msg>("mk_stall_rent", { _id: id, _days: days });
export const mkUnitBuy = (id: string) => rp<Msg>("mk_unit_buy", { _id: id });
export const mkRelease = (id: string) => rp<Msg>("mk_stall_release", { _id: id });
export const mkRename = (id: string, name: string) => rp<Msg>("mk_stall_rename", { _id: id, _name: name });
export const mkStock = (id: string, good: string, qty: number) => rp<Msg>("mk_stall_stock", { _id: id, _good: good, _qty: qty });
export const mkPrice = (id: string, good: string, price: number) => rp<Msg>("mk_stall_price", { _id: id, _good: good, _price: price });
export const mkCollect = (id: string) => rp<Msg>("mk_collect", { _id: id });
export const mkBuy = (stall: string, good: string, qty: number) => rp<Msg>("mk_buy", { _stall: stall, _good: good, _qty: qty });
export const mkAssistApply = (id: string) => rp<Msg>("mk_assistant_apply", { _id: id });
export const mkAssistEnd = (id: string) => rp<Msg>("mk_assistant_end", { _id: id });
export const mkOrdersRefresh = () => rp<Msg>("mk_orders_refresh");
export const mkOrderTake = (id: string) => rp<Msg>("mk_order_take", { _id: id });
export const mkOrderDeliver = (id: string) => rp<Msg>("mk_order_deliver", { _id: id });
export const mkShiftStart = () => rp<Msg>("mk_shift_start");
export const mkShiftEnd = () => rp<Msg>("mk_shift_end");
export const mkMission = (code: string) => rp<Msg>("mk_mission_claim", { _code: code });
export const mkApply = (role: string) => rp<Msg>("role_apply", { _role: role });
export const mkComplaint = (body: string) => rp<Msg>("mk_complaint", { _body: body });
export const mkAdmin = () => rp<MkAdmin>("mk_admin_overview");
export const mkResolve = (id: string) => rp<Msg>("mk_complaint_resolve", { _id: id });
export const mkSetRent = (id: string, rent: number) => rp<Msg>("mk_admin_set_rent", { _id: id, _rent: rent });
export const mkEvict = (id: string) => rp<Msg>("mk_admin_evict", { _id: id });
