import { rp } from "@/lib/civic";

export type PdAccess = { member: boolean; rank: number; title: string | null; floors: number[]; zones: string[] };
export type PdReport = { id: string; kind: string; body: string; status: "open" | "closed"; note: string | null; created_at: string; who: string | null };
export type PdCar = { id: string; name: string; min_rank: number; out: boolean };

export const pdAccess = () => rp<PdAccess>("police_hq_access");
/** The server decides who may ride the lift; it throws "Access denied: ..." for civilians and low ranks. */
export const pdLift = (floor: number) => rp<{ ok: boolean; floor: number }>("police_lift", { _floor: floor });
export const pdFile = (kind: string, body: string) => rp<{ ok: boolean; message: string }>("pd_file_report", { _kind: kind, _body: body });
export const pdReports = () => rp<PdReport[]>("pd_reports_list");
export const pdClose = (id: string, note: string) => rp("pd_report_close", { _id: id, _note: note });
export const pdPromote = (target: string, rank: number) => rp<{ ok: boolean; message: string }>("pd_promote", { _target: target, _rank: rank });
export const pdFleet = () => rp<PdCar[]>("pd_fleet_list");
export const pdCheckout = (id: string) => rp<{ ok: boolean; message: string }>("pd_fleet_checkout", { _id: id });
export const pdReturn = () => rp<{ ok: boolean; message: string }>("pd_fleet_return");
export const PD_RANKS = ["Police Cadet", "Constable", "Inspector", "Superintendent", "Commissioner of Police"];
