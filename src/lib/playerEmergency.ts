import { supabase } from "@/integrations/supabase/client";

const db: any = supabase;
async function call<T=any>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await db.rpc(name, args ?? {});
  if (error) throw error;
  return data as T;
}
export type EmergencyMine = {
  id: string; status: "active"; remaining: number; knockout_x: number | null; knockout_z: number | null; city_id: string; npc_treatment_started_at: string | null; rescue_type: "npc" | "ems" | null;
  rescue_fee: number; ambulance_remaining: number | null; responder_id: string | null; responder_name: string | null;
};
export type EmergencyCall = {
  id: string; player_id: string; name: string; location_id: string | null;
  rescue_type: "ems"; responder_id: string | null; responder_name: string | null;
};
export type EmergencyStatus = { mine: EmergencyMine | null; open: EmergencyCall[] | null };
export const playerEmergencyKnockout = (x: number, z: number, city: string) => call("player_emergency_knockout", { _x: x, _z: z, _city: city });
export const playerEmergencyStatus = () => call<EmergencyStatus>("player_emergency_status");
export const playerEmergencyRequest = (type: "npc" | "ems") => call("player_emergency_request", { _type: type });
export const playerEmergencyAccept = (id: string) => call("player_emergency_accept", { _id: id });
export const playerEmergencyComplete = (id: string) => call("player_emergency_complete", { _id: id });
export const playerEmergencyNpcTreatmentStart = () => call("player_emergency_npc_treatment_start");
export const playerEmergencyNpcArrive = () => call("player_emergency_npc_arrive");
export const playerEmergencyRespawn = () => call<{health:number;message:string}>("player_emergency_respawn");
