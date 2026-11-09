import { useCallback, useEffect, useState } from "react";
import { supabase as typedSupabase } from "@/integrations/supabase/client";
const supabase: any = typedSupabase;
async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args ?? {});
  if (error) throw new Error(error.message || "Request failed");
  return data as T;
}
export type CarRow = { id: string; name: string; kind: "obj" | "glb"; file: string; price: number; top_speed: number; seats: number; owned: boolean; active: boolean };
export type ActiveCar = { id: string; name: string; kind: "obj" | "glb"; file: string } | null;
export const carCatalog = () => call<CarRow[]>("car_catalog_list");
export const carBuy = (id: string) => call<unknown>("car_buy", { _id: id });
export const carSetActive = (id: string) => call<unknown>("car_set_active", { _id: id });
export const myActiveCar = () => call<ActiveCar>("my_active_car");
export type BankOv = { balance: number; account: string; vault: number; history: { amount: number; kind: string; metadata: unknown; created_at: string }[] };
export const bankOv = () => call<BankOv>("bank_overview");
export const bankSend = (username: string, amount: number) => call<unknown>("bank_transfer_username", { _username: username, _amount: amount });
export const bankVault = (amount: number) => call<unknown>("bank_vault_move", { _amount: amount });

/** The player's chosen personal car (null = default). Refreshes when "lagos-car-changed" fires. */
export function useActiveCar(): ActiveCar {
  const [car, setCar] = useState<ActiveCar>(null);
  const load = useCallback(() => { void myActiveCar().then(setCar).catch(() => setCar(null)); }, []);
  useEffect(() => { load(); window.addEventListener("lagos-car-changed", load); return () => window.removeEventListener("lagos-car-changed", load); }, [load]);
  return car;
}
