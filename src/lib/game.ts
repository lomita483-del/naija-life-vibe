import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Player = Tables<"players">;
export type Location = Tables<"locations">;
export type InventoryRow = Tables<"inventory">;

export type CityNpc = {
  id: string;
  name: string;
  role: string;
  location_id: string;
  personality: string;
  avatar: string | null;
};

export type LifeIdentity = {
  background: string;
  state_of_origin: string;
  neighborhood: string;
  origin: {
    name: string;
    description: string;
    starter_balance: number;
    starter_rent_value: number;
    starter_vehicle_value: number;
    starter_debt: number;
    weekly_debt_payment: number;
    starter_job_name: string | null;
    starter_job_hourly: number;
  };
  phone: { model: string; phone_number: string; battery: number; data_balance: number };
  vehicle: { name: string; estimated_value: number; condition: number } | null;
  debt: number;
  next_debt_payment_at: string | null;
};

export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  return data.user;
}

export async function getMyPlayer(): Promise<Player | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const { data, error } = await supabase.from("players").select("*").eq("user_id", user.id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function getLocations(): Promise<Location[]> {
  const { data, error } = await supabase.from("locations").select("*").order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function getMyInventory() {
  const player = await getMyPlayer();
  if (!player) return [];
  const { data, error } = await supabase.from("inventory").select("*, items(*)").eq("player_id", player.id).order("created_at");
  if (error) throw error;
  return data ?? [];
}

export async function createCharacter(input: { username: string; displayName: string; gender: string; dateOfBirth: string; avatar: string }) {
  const { data, error } = await supabase.rpc("create_player_character", {
    _username: input.username, _display_name: input.displayName, _gender: input.gender,
    _date_of_birth: input.dateOfBirth, _avatar: input.avatar,
  });
  if (error) throw error;
  return data;
}

export async function travelTo(locationId: string) {
  const { data, error } = await supabase.rpc("travel_to_location", { _location_id: locationId });
  if (error) throw error;
  return data;
}

export async function isAdmin(): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user) return false;
  const { data, error } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
  if (error) throw error;
  return Boolean(data);
}

export async function getMyLifeIdentity(): Promise<LifeIdentity | null> {
  const { data, error } = await (supabase.rpc as any)("get_my_life_identity");
  if (error) throw error;
  return (data as LifeIdentity | null) ?? null;
}

export async function attemptCrime(crimeType: "pickpocket" | "bank_robbery" | "vip_sneak" | "counterfeit_goods") {
  const { data, error } = await (supabase.rpc as any)("attempt_crime", { _crime_type: crimeType });
  if (error) throw error;
  return data as { incident_id: string; detected: boolean; escaped: boolean; arrested: boolean; fine: number; jail_minutes: number; jail_until: string | null };
}

export async function getCityNpcs(locationId?: string): Promise<CityNpc[]> {
  let query = (supabase.from as any)("city_npcs").select("id,name,role,location_id,personality,avatar").order("name");
  if (locationId) query = query.eq("location_id", locationId);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as CityNpc[];
}

export async function talkToNpc(npcId: string, action = "talk") {
  const { data, error } = await (supabase.rpc as any)("npc_dialogue", { _npc_id: npcId, _action: action });
  if (error) throw error;
  return data as { npc: string; role: string; reply: string };
}

export async function nightlifeAction(action: "dance" | "buy-drinks" | "vip-table" | "big-spend" | "club-hop") {
  const { data, error } = await (supabase.rpc as any)("nightlife_action", { _action: action });
  if (error) throw error;
  return data as { action: string; amount: number; caption: string; efcc_flagged: boolean; efcc_case_id: string | null };
}

export async function getMyLifeStatus() {
  const { data, error } = await (supabase.rpc as any)("get_my_life_status");
  if (error) throw error;
  return data as { jailed: boolean; jail_until: string | null; efcc_risk: number; open_efcc_cases: number } | null;
}

export function formatNaira(value: number) {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(value);
}
