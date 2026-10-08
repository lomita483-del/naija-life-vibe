import { supabase } from "@/integrations/supabase/client";

export type HustleBackground = "nepo_baby" | "lapo_hustler";
export type HustleState = {
  player_id: string; background: HustleBackground; hunger: number; energy: number; hygiene: number;
  bladder: number; fun: number; social: number; tech_skill: number; corporate_skill: number;
  hospitalized: boolean; housing_tier: number; housing_value: number; rent_due_at: string;
  balance: number; display_name: string; username: string; location_id: string;
  evicted?: boolean;
};
export type HustleChat = { id: string; player_id: string; display_name: string; message: string; created_at: string };
export type LeaderboardRow = { display_name:string; username:string; balance:number; housing_value:number; net_worth:number; background:string };

const db: any = supabase;

export async function initializeLagosHustle(background: HustleBackground) {
  const { data, error } = await db.rpc("initialize_lagos_hustle", { _background: background });
  if (error) throw error;
  return data;
}
export async function getHustleState(): Promise<HustleState | null> {
  const { data, error } = await db.rpc("get_lagos_hustle_state");
  if (error) throw error;
  return data as HustleState | null;
}
export async function tickHustle(): Promise<HustleState | null> {
  const { data, error } = await db.rpc("tick_lagos_hustle");
  if (error) throw error;
  return data as HustleState | null;
}
export async function hustleAction(action:string) {
  const { data, error } = await db.rpc("lagos_hustle_action", { _action: action });
  if (error) throw error;
  return data as { message:string; cost:number; reward:number; balance:number };
}
export async function getLagosLeaderboard(): Promise<LeaderboardRow[]> {
  const { data, error } = await db.rpc("lagos_hustle_leaderboard");
  if (error) throw error;
  return (data ?? []) as LeaderboardRow[];
}
export async function sendLagosChat(playerId:string, displayName:string, message:string) {
  const clean=message.trim().slice(0,300);
  if(!clean) return;
  const { error } = await db.from("lagos_hustle_chat").insert({player_id:playerId,display_name:displayName,message:clean});
  if(error) throw error;
}
export function subscribeLagosChat(onMessage:(message:HustleChat)=>void) {
  const channel=db.channel("lagos-hustle-global-chat");
  channel.on("postgres_changes",{event:"INSERT",schema:"public",table:"lagos_hustle_chat"},(payload:any)=>onMessage(payload.new as HustleChat));
  void channel.subscribe();
  return ()=>{void db.removeChannel(channel);};
}
export async function loadRecentLagosChat():Promise<HustleChat[]> {
  const { data, error } = await db.from("lagos_hustle_chat").select("*").order("created_at",{ascending:false}).limit(60);
  if(error) throw error;
  return ((data ?? []) as HustleChat[]).reverse();
}
export function formatNaira(value:number) {
  return new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:0}).format(value);
}
export const HUSTLE_ACTIONS = {
  eat_amala:"eat_amala", tech_shift:"tech_shift", market_shift:"market_shift",
  quilox:"quilox", beach:"beach", corporate_shift:"corporate_shift",
  bath:"bath", restroom:"restroom", sleep:"sleep", hospital:"hospital"
} as const;
