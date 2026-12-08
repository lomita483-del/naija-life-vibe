import { rp } from "@/lib/civic";

type Msg = { ok?: boolean; message?: string };
export type FacCode = "police" | "court" | "hospital" | "government" | "efcc";
export type FacInfo = { code: FacCode; member: boolean; title: string | null; rank: number; on_duty: boolean; can_apply: boolean; apply_role: string | null; on_duty_count: number };
export type FacOverview = { factions: FacInfo[]; admin: boolean };
export type FacMember = { id: string; name: string; title: string | null; rank: number; on_duty: boolean };
export type FacPost = { id: string; kind: "chat" | "announce"; body: string; created_at: string; mine: boolean; who: string; title: string | null };
export type EfccTarget = { id: string; name: string; risk: number; has_case: boolean };

export const facOverview = () => rp<FacOverview>("fac_overview");
export const facDuty = (f: FacCode, on: boolean) => rp<Msg>("fac_duty_set", { _f: f, _on: on });
export const facRoster = (f: FacCode) => rp<FacMember[]>("fac_roster", { _f: f });
export const facFeed = (f: FacCode) => rp<FacPost[]>("fac_feed", { _f: f });
export const facPost = (f: FacCode, body: string, kind: "chat" | "announce") => rp<Msg>("fac_post", { _f: f, _body: body, _kind: kind });
export const efccWatchlist = () => rp<EfccTarget[]>("efcc_watchlist");
export const efccInvestigate = (id: string) => rp<Msg>("efcc_investigate", { _target: id });
export const efccCharge = (id: string, reason: string) => rp<Msg>("efcc_charge", { _target: id, _reason: reason });
export const facApply = (role: string) => rp<Msg>("role_apply", { _role: role });
export const facSalary = () => rp<Msg & { paid?: number }>("role_claim_salary");
