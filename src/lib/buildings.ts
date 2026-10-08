import { supabase as typedSupabase } from "@/integrations/supabase/client";
const supabase: any = typedSupabase;

export type Building = {
  id: string;
  name: string;
  location_id: string;
  category: "residential" | "commercial" | "entertainment" | "service" | "landmark";
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  max_capacity: number;
  description: string;
  interior_layout: string; // "apartment" | "shop" | "club" | "office" | "home"
  avatar_icon: string;
};

export type InteriorRoom = {
  id: string;
  building_id: string;
  name: string;
  layout_type: string; // "living_room", "bedroom", "kitchen", "office", "dance_floor", etc.
  max_occupants: number;
  description: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type BuildingOccupant = {
  id: string;
  building_id: string;
  player_id: string;
  player_display_name: string;
  player_avatar: string;
  current_room_id: string;
  x: number; // position within room
  y: number;
  rotation: number; // character facing direction
  entered_at: string;
};

// Fetch all buildings in a location
export async function getLocationBuildings(locationId: string): Promise<Building[]> {
  const { data, error } = await supabase
    .from("buildings")
    .select("*")
    .eq("location_id", locationId)
    .order("category");
  
  if (error) throw error;
  return data ?? [];
}

// Get a specific building's details
export async function getBuilding(buildingId: string): Promise<Building | null> {
  const { data, error } = await supabase
    .from("buildings")
    .select("*")
    .eq("id", buildingId)
    .single();
  
  if (error) throw error;
  return data;
}

// Fetch all rooms in a building
export async function getBuildingRooms(buildingId: string): Promise<InteriorRoom[]> {
  const { data, error } = await supabase
    .from("interior_rooms")
    .select("*")
    .eq("building_id", buildingId)
    .order("name");
  
  if (error) throw error;
  return data ?? [];
}

// Get players currently in a building
export async function getBuildingOccupants(buildingId: string): Promise<BuildingOccupant[]> {
  const { data, error } = await supabase
    .from("building_occupants")
    .select(`
      *,
      players:player_id(display_name, avatar)
    `)
    .eq("building_id", buildingId)
    .order("entered_at");
  
  if (error) throw error;
  return data ?? [];
}

// Get players in a specific room
export async function getRoomOccupants(roomId: string): Promise<BuildingOccupant[]> {
  const { data, error } = await supabase
    .from("building_occupants")
    .select("*")
    .eq("current_room_id", roomId)
    .order("entered_at");
  
  if (error) throw error;
  return data ?? [];
}

// Player enters a building
export async function enterBuilding(buildingId: string): Promise<{ building: Building; rooms: InteriorRoom[] }> {
  const player = await typedSupabase.auth.getUser();
  if (!player.data.user) throw new Error("Not authenticated");

  // Check capacity
  const occupants = await getBuildingOccupants(buildingId);
  const building = await getBuilding(buildingId);
  
  if (!building) throw new Error("Building not found");
  if (occupants.length >= building.max_capacity) throw new Error("Building is full");

  // Get first room (main room)
  const rooms = await getBuildingRooms(buildingId);
  const mainRoom = rooms[0];
  
  if (!mainRoom) throw new Error("Building has no rooms");

  // Create occupant record
  const { error } = await supabase.from("building_occupants").insert({
    building_id: buildingId,
    player_id: player.data.user.id,
    current_room_id: mainRoom.id,
    x: mainRoom.width / 2,
    y: mainRoom.height / 2,
    rotation: 0,
  });

  if (error) throw error;

  return { building, rooms };
}

// Player leaves a building
export async function leaveBuilding(buildingId: string): Promise<void> {
  const player = await typedSupabase.auth.getUser();
  if (!player.data.user) throw new Error("Not authenticated");

  const { error } = await supabase
    .from("building_occupants")
    .delete()
    .eq("building_id", buildingId)
    .eq("player_id", player.data.user.id);

  if (error) throw error;
}

// Move to a different room in the building
export async function changeRoom(buildingId: string, roomId: string): Promise<void> {
  const player = await typedSupabase.auth.getUser();
  if (!player.data.user) throw new Error("Not authenticated");

  const room = await supabase
    .from("interior_rooms")
    .select("width, height")
    .eq("id", roomId)
    .single();

  const { error } = await supabase
    .from("building_occupants")
    .update({
      current_room_id: roomId,
      x: room.data.width / 2,
      y: room.data.height / 2,
    })
    .eq("building_id", buildingId)
    .eq("player_id", player.data.user.id);

  if (error) throw error;
}

// Update player position within room (real-time movement)
export async function updatePlayerPositionInRoom(
  buildingId: string,
  roomId: string,
  x: number,
  y: number,
  rotation: number
): Promise<void> {
  const player = await typedSupabase.auth.getUser();
  if (!player.data.user) throw new Error("Not authenticated");

  const { error } = await supabase
    .from("building_occupants")
    .update({
      x,
      y,
      rotation,
      current_room_id: roomId,
    })
    .eq("building_id", buildingId)
    .eq("player_id", player.data.user.id);

  if (error) throw error;
}

// Subscribe to real-time updates for building occupants
export function subscribeToRoomOccupants(
  roomId: string,
  onUpdate: (occupants: BuildingOccupant[]) => void
) {
  const channel = supabase
    .channel(`room:${roomId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "building_occupants",
        filter: `current_room_id=eq.${roomId}`,
      },
      async () => {
        const occupants = await getRoomOccupants(roomId);
        onUpdate(occupants);
      }
    )
    .subscribe();

  return () => supabase.removeChannel(channel);
}

// Get current player's building state
export async function getPlayerBuildingState(): Promise<{
  buildingId: string | null;
  roomId: string | null;
  building: Building | null;
} | null> {
  const player = await typedSupabase.auth.getUser();
  if (!player.data.user) return null;

  const { data, error } = await supabase
    .from("building_occupants")
    .select(`
      building_id,
      current_room_id,
      buildings:building_id(*)
    `)
    .eq("player_id", player.data.user.id)
    .maybeSingle();

  if (error) throw error;
  
  if (!data) return null;

  return {
    buildingId: data.building_id,
    roomId: data.current_room_id,
    building: data.buildings,
  };
}
