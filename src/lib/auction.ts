import { supabase as typedSupabase } from "@/integrations/supabase/client";
const supabase: any = typedSupabase;

export type AuctionListing = {
  code: string; name: string; area: string; kind: string; bedrooms: number; buy_price: number; rent_price: number;
  owner_taken: boolean; mine: "owned" | "rented" | null; rent_until: string | null;
};
async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args ?? {});
  if (error) throw new Error(error.message || "Request failed");
  return data as T;
}
export const auctionList = () => call<AuctionListing[]>("auction_list");
export const auctionBuy = (code: string) => call<{ ok: boolean; message: string }>("auction_buy", { _code: code });
export const auctionRent = (code: string) => call<{ ok: boolean; message: string }>("auction_rent", { _code: code });
