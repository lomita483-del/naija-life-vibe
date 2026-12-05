import { useSyncExternalStore } from "react";
import { rp } from "@/lib/civic";

export type CourtAccess = { label: string; role: string; rank: number; judge: boolean; staff: boolean; registrar: boolean; prosecutor: boolean; defender: boolean; lawyer: boolean; police: boolean; chief: boolean; zones: string[] };
export type CourtCase = {
  id: string; case_no: string; category: string; kind: string; title: string; description: string; status: string; court_state: string; fine: number; jail_minutes: number;
  hearing_at: string | null; court_room: string | null; verdict: string | null; judgment: string | null; created_at: string;
  defendant: string | null; plaintiff: string | null; lawyer: string | null; prosecutor: string | null; judge: string | null; officer: string | null;
  appeal_state?: string | null; appeal_reason?: string | null; ruled_at?: string | null; summoned: boolean; evidence: string[] | null; witnesses: string[] | null; proceedings_recent: { at: string; who: string; act: string; text: string }[] | null; my_role: string | null;
};
export type CourtDocket = { access: CourtAccess; cases: CourtCase[] };
export type CourtWarrant = { id: string; target: string; reason: string; status: string; issued_by: string; at: string };

export const courtAccess = () => rp<CourtAccess>("court_access");
export const courtDocket = () => rp<CourtDocket>("court_docket");
export const courtFile = (defendant: string, category: string, title: string, description: string) => rp("court_file", { _defendant: defendant, _category: category, _title: title, _description: description });
export const courtRequestHearing = (id: string) => rp("court_request_hearing", { _id: id });
export const courtSchedule = (id: string, mins: number, room: string) => rp("court_schedule", { _id: id, _mins: mins, _room: room });
export const courtTake = (id: string, as: "prosecutor" | "defender" | "judge") => rp("court_take", { _id: id, _as: as });
export const courtAddWitness = (id: string, name: string) => rp("court_add_witness", { _id: id, _name: name });
export const courtEvidence = (id: string, text: string) => rp("court_evidence", { _id: id, _text: text });
export const courtProceed = (id: string, act: string, text: string) => rp("court_proceed", { _id: id, _act: act, _text: text });
export const courtJudgment = (id: string, verdict: string, fine: number, jail: number, damages: number, text: string) => rp("court_judgment", { _id: id, _verdict: verdict, _fine: fine, _jail: jail, _damages: damages, _text: text });
export const courtAiJudge = (id: string) => rp("court_ai_judge", { _id: id });
export const courtAppealFile = (id: string, reason: string) => rp("court_appeal_file", { _id: id, _reason: reason });
export const courtAppealDecide = (id: string, overturn: boolean, text: string) => rp("court_appeal_decide", { _id: id, _overturn: overturn, _text: text });
export const courtWarrants = () => rp<CourtWarrant[]>("court_warrants");
export const courtWarrantIssue = (name: string, reason: string) => rp("court_warrant_issue", { _name: name, _reason: reason });
export const courtWarrantServe = (id: string) => rp("court_warrant_serve", { _id: id });

export const COURT_CATEGORIES = ["criminal", "civil", "property", "contract", "traffic", "fraud", "assault", "theft", "government"] as const;
export const COURT_ROOMS = ["High Courtroom 1", "High Courtroom 2", "Criminal Courtroom", "Civil Courtroom", "Family Courtroom", "Special Proceedings Courtroom"] as const;

/** Zones the current player may enter inside the court building (movement locks). "public" is always open. */
let zones: ReadonlySet<string> = new Set(["public"]);
const subs = new Set<() => void>();
export const setCourtZones = (z: string[] | null) => { zones = new Set(["public", ...(z ?? [])]); subs.forEach(f => f()); };
export const courtZoneOk = (zone: string) => zone === "public" || zones.has(zone);
export const useCourtZones = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => zones);
