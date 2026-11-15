import { supabase as typedSupabase } from "@/integrations/supabase/client";
import type { ClothingSlot, Worn } from "@/lib/clothing";
const supabase: any = typedSupabase; // eslint-disable-line @typescript-eslint/no-explicit-any

async function rpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(name, args ?? {});
  if (error) throw new Error(error.message);
  return data as T;
}
export type WardrobeState = { owned: string[]; worn: Worn };
export const wardrobeMine = () => rpc<WardrobeState>("wardrobe_mine");
export const wardrobeBuy = (item: string) => rpc<{ ok: boolean; message: string }>("wardrobe_buy", { _item: item });
export const wardrobeWear = (slot: ClothingSlot, item: string | null) => rpc<{ ok: boolean; worn: Worn }>("wardrobe_wear", { _slot: slot, _item: item });
