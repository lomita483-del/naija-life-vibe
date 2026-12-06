import { supabase as typedSupabase } from "@/integrations/supabase/client";
import { loadAdmin } from "@/lib/cityEditor";
import { layoutLocations } from "@/components/world/worldData";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
import { installGuestGuard, isGuest, guestPlayer } from "@/lib/guest";
installGuestGuard();
const supabase: any = typedSupabase;

// Backend types are regenerated after reconnect; keep game rows loosely typed.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Player = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Location = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type InventoryRow = any;

export type CityNpc = {
  id: string;
  name: string;
  role: string;
  location_id: string;
  personality: string;
  avatar: string | null;
  gender?: "male" | "female";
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
  if (isGuest()) return { id: "guest-local", email: null, user_metadata: {}, is_guest: true } as any;
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  return data.user;
}

export async function getMyPlayer(): Promise<Player | null> {
  if (isGuest()) return guestPlayer();
  const user = await getCurrentUser();
  if (!user) return null;
  // Synchronize an expired jail sentence and restore the player's pre-arrest location.
  try { await (supabase.rpc as any)("sync_jail_state"); } catch { /* allow character loading if jail sync is temporarily unavailable */ }
  const { data, error } = await (supabase.from("players" as any).select("*").eq("user_id", user.id).maybeSingle() as any);
  if (error) throw error;
  return data;
}

export async function getLocations(): Promise<Location[]> {
  const admin = await loadAdmin();
  const q = supabase.from("locations" as any).select("*");
  const { data, error } = await ((admin ? q : q.eq("enabled", true)).order("sort_order") as any);
  if (error) throw error;
  const rows = ((data ?? []) as Location[]).filter(l => String((l as any).city_id ?? "") === "michael_city");   // Oasis City is the only city; any other row is ignored
  layoutLocations(rows); // gives every location its own city block before anything asks where its door is
  return rows;
}

type OnlineCountListener = (count: number) => void;
const onlineCountListeners = new Set<OnlineCountListener>();
let onlinePresenceChannel: ReturnType<typeof supabase.channel> | null = null;
let onlinePresenceRemoval: Promise<unknown> | null = null;

async function ensureOnlinePresence(playerId: string | number) {
  if (onlinePresenceChannel || onlineCountListeners.size === 0) return;
  if (onlinePresenceRemoval) await onlinePresenceRemoval;
  if (onlinePresenceChannel || onlineCountListeners.size === 0) return;

  const channel = supabase.channel("oasis-city-online", {
    config: { presence: { key: String(playerId) } },
  });
  onlinePresenceChannel = channel;
  channel.on("presence", { event: "sync" }, () => {
    const count = Math.max(1, Object.keys(channel.presenceState()).length);
    onlineCountListeners.forEach((listener) => listener(count));
  });
  channel.subscribe(async (status: string) => {
    if (status === "SUBSCRIBED" && onlinePresenceChannel === channel) {
      await channel.track({ player_id: playerId, at: new Date().toISOString() });
    }
  });
}

export function watchOnlinePlayers(playerId: string | number, onCount: OnlineCountListener) {
  const listener = (count: number) => onCount(count);
  onlineCountListeners.add(listener);
  void ensureOnlinePresence(playerId);

  return () => {
    onlineCountListeners.delete(listener);
    if (onlineCountListeners.size !== 0 || !onlinePresenceChannel) return;

    const channel = onlinePresenceChannel;
    onlinePresenceChannel = null;
    const removal = supabase.removeChannel(channel);
    onlinePresenceRemoval = removal;
    const restartWaitingListeners = () => {
      if (onlinePresenceRemoval === removal) onlinePresenceRemoval = null;
      if (onlineCountListeners.size > 0) {
        const firstListener = onlineCountListeners.values().next().value;
        if (firstListener) void ensureOnlinePresence(playerId);
      }
    };
    void removal.then(restartWaitingListeners, restartWaitingListeners);
  };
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

export async function recordWrapCharacterUsage(modelId: string, modelLabel: string) {
  if (isGuest()) return;
  const { error } = await (supabase.rpc as any)("log_my_wrap_character", {
    _model_id: modelId,
    _model_label: modelLabel,
  });
  if (error) throw error;
}

export async function getAdminRole(): Promise<string> {
  const { data, error } = await (supabase.rpc as any)("admin_actor_role");
  if (error) throw error;
  return String(data ?? "player");
}

export async function isAdmin(): Promise<boolean> {
  const role = await getAdminRole();
  return ["owner", "super_admin", "admin", "moderator", "support"].includes(role);
}

export async function getPublicGameSettings(): Promise<Record<string, unknown>> {
  const { data, error } = await (supabase.rpc as any)("get_public_game_settings");
  if (error) throw error;
  return (data ?? {}) as Record<string, unknown>;
}

export async function adminConsoleSnapshot(): Promise<any> {
  const { data, error } = await (supabase.rpc as any)("admin_console_snapshot");
  if (error) throw error;
  return data ?? null;
}

export async function adminSearchPlayers(query = ""): Promise<any[]> {
  const { data, error } = await (supabase.rpc as any)("admin_search_players", { _query: query });
  if (error) throw error;
  return (data ?? []) as any[];
}

export async function adminPlayerDetail(playerId: string): Promise<any> {
  const { data, error } = await (supabase.rpc as any)("admin_player_detail", { _player_id: playerId });
  if (error) throw error;
  return data;
}

export async function adminMutation(action: string, payload: Record<string, unknown> = {}): Promise<any> {
  const { data, error } = await (supabase.rpc as any)("admin_mutation", { _action: action, _payload: payload });
  if (error) throw error;
  return data;
}

export async function touchPlayerPresence(sessionId: string) {
  const { data, error } = await (supabase.rpc as any)("touch_presence", { _session_id: sessionId });
  if (error) throw error;
  return Boolean(data);
}

export async function submitPlayerReport(playerId: string, category: string, description: string, evidence: Record<string, unknown> = {}) {
  const { data, error } = await (supabase.rpc as any)("submit_player_report", {
    _reported_player_id: playerId,
    _category: category,
    _description: description,
    _evidence: evidence,
  });
  if (error) throw error;
  return data;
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
  let query = (supabase.from as any)("city_npcs").select("id,name,role,location_id,personality,avatar,gender").order("name");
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

export async function nightlifeAction(action: "dance" | "spray-10000" | "spray-100000" | "spray-1000000" | "spray-3000000" | "spray-10000000" | "drink-obule" | "drink-dorime" | "drink-agbga") {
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


export type Home = {
  id: string; house_id: string; name: string; property_type: string; neighborhood: string;
  zone: string; description: string; entry_rent: number; weekly_rent: number;
  rent_paid_until: string | null; free_reason: string | null;
};
export type HomeItem = {
  id: string; item_id: string; name: string; category: string; price: number;
  tier: string; reason: string; x: number; y: number; rotation: number; description: string;
};
export type HomeState = { home: Home | null; items: HomeItem[] };
export type HomeCatalogItem = {
  id: string; category: string; name: string; description: string; price: number;
  tier: string; value_reason: string; room: string; icon: string | null;
};

export async function getHomes() {
  const { data, error } = await supabase.from("houses" as any).select("*").order("entry_rent").order("weekly_rent");
  if (error) throw error;
  return (data ?? []) as any[];
}
export async function getHomeCatalog(category?: string) {
  let query = (supabase.from as any)("home_catalog").select("*").order("category").order("price");
  if (category && category !== "all") query = query.eq("category", category);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as HomeCatalogItem[];
}
export async function getMyHome(): Promise<HomeState> {
  await (supabase.rpc as any)("ensure_starter_home");
  const { data, error } = await (supabase.rpc as any)("get_my_home");
  if (error) throw error;
  return (data as HomeState) ?? { home: null, items: [] };
}
export async function rentHouse(houseId: string) {
  const { data, error } = await (supabase.rpc as any)("rent_house", { _house_id: houseId });
  if (error) throw error;
  return data as { ok: boolean; home_id?: string; entry_rent?: number; weekly_rent?: number; message: string };
}
export async function buyHomeItem(homeId: string, itemId: string) {
  const { data, error } = await (supabase.rpc as any)("buy_home_item", { _home_id: homeId, _item_id: itemId });
  if (error) throw error;
  return data;
}
export async function moveHomeItem(furnitureId: string, x: number, y: number, rotation = 0) {
  const { data, error } = await (supabase.rpc as any)("move_home_item", { _furniture_id: furnitureId, _pos_x: x, _pos_y: y, _rotation: rotation });
  if (error) throw error;
  return data;
}
export async function updateCharacterStyle(input: { skin: string; hairStyle: string; hairColor: string; shirtColor: string; outfitStyle: string }) {
  const { data, error } = await (supabase.rpc as any)("update_character_style", {
    _skin: input.skin, _hair_style: input.hairStyle, _hair_color: input.hairColor,
    _shirt_color: input.shirtColor, _outfit_style: input.outfitStyle,
  });
  if (error) throw error;
  return data;
}
export async function travelWithTransport(locationId: string, mode: "walk" | "bike" | "keke" | "bus" | "car", speedBoost = false) {
  const { data, error } = await (supabase.rpc as any)("travel_with_transport", {
    _location_id: locationId, _mode: mode, _speed_boost: speedBoost,
  });
  if (error) throw error;
  return data as { price: number; distance_km: number; eta_seconds: number; mode: string; speed_boost?: boolean; arrived: boolean };
}
export async function claimClubDrop(dropId: string) {
  const { data, error } = await (supabase.rpc as any)("claim_club_drop", { _drop_id: dropId });
  if (error) throw error;
  return data as { claimed: boolean; value: number };
}

export async function payWeeklyRent() {
  const { data, error } = await (supabase.rpc as any)("pay_weekly_rent");
  if (error) throw error;
  return data as { paid: boolean; amount: number; paid_until?: string; message: string };
}


export async function saveCharacterSlot(slot:number,input:{displayName:string;gender:string;skin:string;hairStyle:string;hairColor:string;shirtColor:string;outfitStyle:string}){
 const{data,error}=await (supabase.rpc as any)("lagos_character_slot",{_action:"save",_slot:slot,_display_name:input.displayName,_gender:input.gender,_skin_tone:input.skin,_hair_style:input.hairStyle,_hair_color:input.hairColor,_shirt_color:input.shirtColor,_outfit_style:input.outfitStyle});
 if(error)throw error;return data;
}
export async function loadCharacterSlot(slot:number){
 const{data,error}=await (supabase.rpc as any)("lagos_character_slot",{_action:"load",_slot:slot});
 if(error)throw error;return data;
}

export async function returnHome(){const{data,error}=await (supabase.rpc as any)("lagos_return_home");if(error){if(/closed for now|only city open/i.test(error.message||""))return null as unknown as {location_id:string;location_name:string};throw error;}return data as {location_id:string;location_name:string};}
