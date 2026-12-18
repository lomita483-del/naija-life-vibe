import { useCallback, useEffect, useState } from "react";
import { supabase as typedSupabase } from "@/integrations/supabase/client";
const supabase: any = typedSupabase;
async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args ?? {});
  if (error) throw new Error(error.message || "Request failed");
  return data as T;
}
export type Furn = { id: string; name: string; category: string; price: number; icon: string; shape: string; color: string; size_w: number; size_d: number; size_h: number; model_url: string | null };
export type Owned = { id: string; item_id: string; stored?: boolean };
export type BItem = { id: string; item_id: string; x: number; z: number; rot: number };
export const furnitureCatalog = () => call<Furn[]>("furniture_catalog_list");
export const furnitureMine = () => call<Owned[]>("furniture_mine");
export const furnitureBuy = (item: string) => call<{ id: string; message: string }>("furniture_buy", { _item: item });
export const furnitureSell = (id: string) => call<{ refund: number; message: string }>("furniture_sell", { _id: id });
export const furnitureSetStored = (id: string, stored: boolean) => call<void>("furniture_set_stored", { _id: id, _stored: stored });
export const buildingItems = (slug: string) => call<BItem[]>("building_items_list", { _slug: slug });
export const adminItemAdd = (slug: string, item: string, x: number, z: number) => call<string>("admin_building_item_add", { _slug: slug, _item: item, _x: x, _z: z });
export const adminItemMove = (id: string, x: number, z: number, rot: number) => call<void>("admin_building_item_move", { _id: id, _x: x, _z: z, _rot: rot });
export const adminItemDelete = (id: string) => call<void>("admin_building_item_delete", { _id: id });
export type Wallet = { balance: number; by_kind: { kind: string; total: number; n: number }[]; recent: { amount: number; kind: string; who: string | null; created_at: string }[] };
export const adminWalletGet = () => call<Wallet>("admin_wallet_get");
export const adminWalletWithdraw = (amount: number) => call<unknown>("admin_wallet_withdraw", { _amount: amount });

export function useCatalog() {
  const [list, setList] = useState<Furn[]>([]);
  useEffect(() => { void furnitureCatalog().then(setList).catch(() => undefined); }, []);
  return list;
}
export function useOwned() {
  const [owned, setOwned] = useState<Owned[]>([]), [loaded, setLoaded] = useState(false);
  const reload = useCallback(() => { void furnitureMine().then(o => { setOwned(o); setLoaded(true); }).catch(() => setLoaded(true)); }, []);
  useEffect(reload, [reload]);
  return { owned, reload, loaded };
}
export function useBuildingItems(slug: string, enabled: boolean) {
  const [items, setItems] = useState<BItem[]>([]);
  const reload = useCallback(async () => { if (enabled) try { setItems(await buildingItems(slug)); } catch { /* optional */ } }, [slug, enabled]);
  useEffect(() => { void reload(); if (!enabled) return; const t = window.setInterval(() => void reload(), 10000); return () => window.clearInterval(t); }, [reload, enabled]);
  return { items, reload, setItems };
}

export type HomeStyle = { wall: string | null; tile: string | null; paint_price: number; tile_price: number; sales_tax: number };
export const homeStyleGet = () => call<HomeStyle>("home_style_get");
export const homeStyleSet = (wall: string | null, tile: string | null) => call<{ charged: number; message: string }>("home_style_set", { _wall: wall ?? "", _tile: tile ?? "" });
