import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Player = Tables<"players">;
export type Location = Tables<"locations">;
export type InventoryRow = Tables<"inventory">;

export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser();

  if (error) throw error;

  return data.user;
}

export async function getMyPlayer(): Promise<Player | null> {
  const user = await getCurrentUser();

  if (!user) return null;

  const { data, error } = await supabase
    .from("players")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) throw error;

  return data;
}

export async function getLocations(): Promise<Location[]> {
  const { data, error } = await supabase
    .from("locations")
    .select("*")
    .order("sort_order");

  if (error) throw error;

  return data ?? [];
}

export async function getMyInventory() {
  const player = await getMyPlayer();

  if (!player) return [];

  const { data, error } = await supabase
    .from("inventory")
    .select("*, items(*)")
    .eq("player_id", player.id)
    .order("created_at");

  if (error) throw error;

  return data ?? [];
}

export async function createCharacter(input: {
  username: string;
  displayName: string;
  gender: string;
  dateOfBirth: string;
  avatar: string;
}) {
  const { data, error } = await supabase.rpc(
    "create_player_character",
    {
      _username: input.username,
      _display_name: input.displayName,
      _gender: input.gender,
      _date_of_birth: input.dateOfBirth,
      _avatar: input.avatar,
    }
  );

  if (error) throw error;

  return data;
}

export async function travelTo(locationId: string) {
  const { data, error } = await supabase.rpc(
    "travel_to_location",
    {
      _location_id: locationId,
    }
  );

  if (error) throw error;

  return data;
}

export async function isAdmin(): Promise<boolean> {
  const user = await getCurrentUser();

  if (!user) return false;

  const { data, error } = await supabase.rpc(
    "has_role",
    {
      _user_id: user.id,
      _role: "admin",
    }
  );

  if (error) throw error;

  return Boolean(data);
}

export function formatNaira(value: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(value);
}
