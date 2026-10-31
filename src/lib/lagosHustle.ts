import { supabase } from "@/integrations/supabase/client";

export type HustleBackground = "nepo_baby" | "lapo_hustler" | "japa_returnee";
export type HustleState = {
  player_id:string;background:HustleBackground;hunger:number;energy:number;hygiene:number;bladder:number;fun:number;social:number;
  health:number;social_status:number;tech_skill:number;corporate_skill:number;street_smarts:number;haggling:number;corporate_influence:number;stamina:number;
  hospitalized:boolean;housing_tier:number;housing_value:number;rent_due_at:string;balance:number;display_name:string;username:string;location_id:string;
  auto_debit:boolean;active_event:string|null;event_expires_at:string|null;evicted?:boolean;
};
export type HustleChat={id:string;player_id:string;display_name:string;message:string;created_at:string;location_id?:string|null};
export type LeaderboardRow={user_id?:string;display_name:string;username:string;balance:number;housing_value:number;net_worth:number;background:string;location_id?:string;social_status?:number;avatar?:string;title?:string;phone_model?:string;vehicle_item_id?:string;style_rating?:number};
export type Billboard={id:string;title:string;message:string;tone:string;location_id:string|null};
const db:any=supabase;

export async function initializeLagosHustle(background:HustleBackground){const{data,error}=await db.rpc("initialize_lagos_hustle",{_background:background});if(error)throw error;return data;}
export async function getHustleState(){const{data,error}=await db.rpc("get_lagos_hustle_state");if(error)throw error;return data as HustleState|null;}
export async function tickHustle(){const{data,error}=await db.rpc("tick_lagos_hustle");if(error)throw error;return data as HustleState|null;}
export async function hustleAction(action:string){const{data,error}=await db.rpc("lagos_hustle_action",{_action:action});if(error)throw error;return data as {message:string;cost:number;reward:number;balance:number};}
export async function travelHustle(locationId:string,mode:"danfo"|"uber"|"indrive"|"suv"){const{data,error}=await db.rpc("lagos_hustle_travel",{_location_id:locationId,_mode:mode});if(error)throw error;return data as {message:string;cost:number;delay:number};}
export async function getLagosLeaderboard(){const{data,error}=await db.rpc("lagos_forbes_leaderboard");if(error)throw error;return(data??[]) as LeaderboardRow[];}
export async function getLagosBillboards(){const{data,error}=await db.rpc("lagos_hustle_billboards");if(error)throw error;return(data??[]) as Billboard[];}
export async function sendLagosChat(playerId:string,displayName:string,message:string,locationId?:string|null){const clean=message.trim().slice(0,300);if(!clean)return;const{error}=await db.from("lagos_hustle_chat").insert({player_id:playerId,display_name:displayName,message:clean,location_id:locationId??null});if(error)throw error;}
export function subscribeLagosChat(onMessage:(message:HustleChat)=>void){const channel=db.channel("lagos-hustle-global-chat");channel.on("postgres_changes",{event:"INSERT",schema:"public",table:"lagos_hustle_chat"},(payload:any)=>onMessage(payload.new as HustleChat));void channel.subscribe();return()=>{void db.removeChannel(channel);};}
export async function loadRecentLagosChat(locationId?:string|null){let q=db.from("lagos_hustle_chat").select("*").order("created_at",{ascending:false}).limit(60);if(locationId)q=q.eq("location_id",locationId);const{data,error}=await q;if(error)throw error;return((data??[]) as HustleChat[]).reverse();}
export async function setLagosAutoDebit(enabled:boolean){const{data,error}=await db.rpc("set_lagos_auto_debit",{_enabled:enabled});if(error)throw error;return data as {auto_debit:boolean};}
export async function transferLagosCash(receiverPlayerId:string,amount:number,kind:"cash"|"airtime"="cash"){const{data,error}=await db.rpc("lagos_hustle_transfer",{_receiver:receiverPlayerId,_amount:Math.floor(amount),_kind:kind});if(error)throw error;return data as {message:string;amount:number};}
export function formatNaira(value:number){return new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:0}).format(value);}
export const HUSTLE_ACTIONS={
 eat_amala:"eat_amala",tech_shift:"tech_shift",frontend_dev:"frontend_dev",tech_lead:"tech_lead",market_shift:"market_shift",wholesale:"wholesale",import_export:"import_export",
 management:"management",bank_manager:"bank_manager",md:"md",creator:"creator",brand_deal:"brand_deal",quilox:"quilox",club_cubana:"club_cubana",beach:"beach",
 bath:"bath",restroom:"restroom",sleep:"sleep",hospital:"hospital",crypto:"crypto",pos_setup:"pos_setup",pos_collect:"pos_collect",generator:"generator",airtime:"airtime"
} as const;

export type InventoryRow={id:string;item_id:string;item_type:string;item_name:string;quantity:number;is_equipped:boolean;price:number;description:string};
export async function ensureLagosSystems(){const{error}=await db.rpc("ensure_lagos_system_rows");if(error)throw error;}
export async function getLagosInventory(){const{data,error}=await db.rpc("lagos_inventory");if(error)throw error;return(data??[]) as InventoryRow[];}
export async function buyLagosItem(itemId:string,discount=0){const{data,error}=await db.rpc("lagos_buy_item",{_item_id:itemId,_discount:discount});if(error)throw error;return data as {item_id:string;paid:number;discount:number};}
export async function equipLagosItem(id:string){const{data,error}=await db.rpc("lagos_equip_item",{_inventory_id:id});if(error)throw error;return data;}
export async function useLagosItem(id:string){const{data,error}=await db.rpc("lagos_use_item",{_inventory_id:id});if(error)throw error;return data;}
export async function getLagosPrices(){const{data,error}=await db.rpc("lagos_current_prices");if(error)throw error;return data as {btc_ngn:number;usd_ngn:number;candle:number};}
export async function tradeLagos(asset:"BTC"|"USD",side:"buy"|"sell",quantity:number){const{data,error}=await db.rpc("lagos_trade",{_asset:asset,_side:side,_quantity:quantity});if(error)throw error;return data as {asset:string;side:string;quantity:number;price:number;total:number};}
export async function getLagosTradeAccount(){const{data,error}=await db.rpc("lagos_trade_account");if(error)throw error;return(data??{btc_qty:0,usd_qty:0}) as {btc_qty:number;usd_qty:number};}

export async function toggleLagosGenerator(on:boolean){const{data,error}=await db.rpc("toggle_lagos_generator",{_on:on});if(error)throw error;return data as {generator_on:boolean};}
export async function getLagosGenerator(){const{data,error}=await db.from("user_stats").select("generator_on").single();if(error&&error.code!=="PGRST116")throw error;return Boolean(data?.generator_on);}

export type NearbyPlayer={user_id:string;username:string;display_name:string;avatar:string;balance:number;housing_tier:number;title:string|null;style_rating:number;phone_model:string;vehicle_item_id:string|null;net_worth:number;online:boolean;skin_tone?:string;hair_style?:string;hair_color?:string;shirt_color?:string;outfit_style?:string;map_x?:number;map_y?:number};
export async function setLagosPresence(locationId:string,online=true){const{data,error}=await db.rpc("lagos_presence",{_location:locationId,_online:online});if(error)throw error;return data;}
export async function getNearbyPlayers(locationId:string){const{data,error}=await db.rpc("lagos_location_roster",{_location:locationId});if(error)throw error;return(data??[]) as NearbyPlayer[];}
export function subscribeLagosEvents(onEvent:(payload:any)=>void){const ch=db.channel("lagos-live-events");ch.on("postgres_changes",{event:"*",schema:"public",table:"active_events"},onEvent);ch.on("postgres_changes",{event:"*",schema:"public",table:"trades"},onEvent);ch.on("postgres_changes",{event:"*",schema:"public",table:"social_posts"},onEvent);void ch.subscribe();return()=>{void db.removeChannel(ch);};}
export async function getSocialPosts(){const{data,error}=await db.from("social_posts").select("*").order("created_at",{ascending:false}).limit(50);if(error)throw error;return(data??[]) as SocialPost[];}
export type SocialPost={id:string;user_id:string;username:string;avatar_url:string|null;content:string;likes_count:number;reposts_count:number;clout_points:number;created_at:string};
export async function createSocialPost(content:string){const{data,error}=await db.rpc("lagos_social_post",{_content:content.trim().slice(0,500)});if(error)throw error;return data as SocialPost;}
export async function likeSocialPost(id:string){const{data,error}=await db.rpc("lagos_like_post",{_post:id});if(error)throw error;return data;}

export async function simulateStorePack(pack:"handbag"|"odogwu"|"island_big_boy"){const{data,error}=await db.rpc("lagos_simulate_store",{_pack:pack});if(error)throw error;return data as {simulated:boolean;game_naira:number;title_reward:string|null};}
export async function getActiveEvents(){const{data,error}=await db.from("active_events").select("*").gt("expires_at",new Date().toISOString()).order("expires_at");if(error)throw error;return data??[];}
export async function getBillboards(locationId?:string){let q=db.from("billboards").select("*").gt("expires_at",new Date().toISOString()).order("expires_at");if(locationId)q=q.eq("location_id",locationId);const{data,error}=await q.limit(20);if(error)throw error;return data??[];}
export async function offerPlayerTrade(buyerId:string,inventoryId:string,price:number){const{data,error}=await db.rpc("lagos_offer_trade",{_buyer:buyerId,_inventory:inventoryId,_price:Math.floor(price)});if(error)throw error;return data;}
export async function resolvePlayerTrade(tradeId:string,accept:boolean){const{data,error}=await db.rpc("lagos_resolve_trade",{_trade:tradeId,_accept:accept});if(error)throw error;return data;}
export async function getIncomingTrades(){const u=(await db.auth.getUser()).data.user; if(!u)return[];const{data,error}=await db.from("trades").select("*").eq("buyer_id",u.id).eq("status","pending").order("created_at",{ascending:false});if(error)throw error;return data??[];}
