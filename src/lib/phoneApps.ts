import { supabase as typedSupabase } from "@/integrations/supabase/client";
const db: any = typedSupabase;
async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await db.rpc(fn, args ?? {});
  if (error) throw new Error(error.message || "Request failed");
  return data as T;
}

// ---- Relationships
export type Relationship = { id: string; kind: "friend" | "dating"; status: "pending" | "active"; affinity: number; incoming: boolean; other_id: string; other_user_id: string; other_name: string; other_username: string; can_hangout: boolean; hangout_in: number };
export const relList = () => rpc<Relationship[]>("rel_list");
export const relRequest = (username: string, kind: "friend" | "dating") => rpc<{ message: string }>("rel_request", { _username: username, _kind: kind });
export const relRespond = (id: string, accept: boolean) => rpc<unknown>("rel_respond", { _id: id, _accept: accept });
export const relEnd = (id: string) => rpc<unknown>("rel_end", { _id: id });
export const relHangout = (id: string) => rpc<{ message: string; affinity: number }>("rel_hangout", { _id: id });
export const affinityLabel = (n: number) => n >= 200 ? "Inseparable" : n >= 100 ? "Close" : n >= 40 ? "Good" : n >= 10 ? "Getting to know" : "New";

// ---- Companies
export type CompanyMember = { player_id: string; name: string; username: string; role: string; salary: number; status: "pending" | "active" };
export type CompanyStatus = {
  has_company: boolean; invites: { company_id: string; name: string; salary: number; role: string }[]; founding_cost?: number;
  is_owner?: boolean; id?: string; name?: string; industry?: string; funds?: number; level?: number; upgrade_cost?: number | null; max_members?: number;
  tax_rate?: number; projected_net?: number; collect_in?: number; members?: CompanyMember[]; owner_name?: string;
};
export const COMPANY_INDUSTRIES = ["Retail", "Logistics", "Tech", "Food & Beverage", "Real Estate", "Entertainment"];
export const companyStatus = () => rpc<CompanyStatus>("company_status");
export const companyFound = (name: string, industry: string) => rpc<unknown>("company_found", { _name: name, _industry: industry });
export const companyCash = (amount: number, deposit: boolean) => rpc<unknown>("company_cash", { _amount: amount, _deposit: deposit });
export const companyHire = (username: string, salary: number, role: string) => rpc<{ message: string }>("company_hire", { _username: username, _salary: salary, _role: role });
export const companyRespondInvite = (id: string, accept: boolean) => rpc<unknown>("company_respond_invite", { _company_id: id, _accept: accept });
export const companyLeaveOrFire = (playerId?: string) => rpc<unknown>("company_leave_or_fire", { _player_id: playerId ?? null });
export const companyCollect = () => rpc<{ gross: number; tax: number; net: number; salaries_paid: number }>("company_collect");
export const companyUpgrade = () => rpc<unknown>("company_upgrade");

// ---- Bank
export type BankOverview = { cash: number; savings: number; rate_per_day: number; savings_cap: number; history: { amount: number; kind: string; balance_after: number; at: string }[] };
export const bankOverview = () => rpc<BankOverview>("bank_overview");
export const bankSavingsMove = (amount: number, deposit: boolean) => rpc<BankOverview>("bank_savings_move", { _amount: amount, _deposit: deposit });

// ---- Games & achievements
export type GameState = { today: number; daily_cap: number; games: { game: string; plays: number; best: number; last_played: string }[] };
export const gameState = () => rpc<GameState>("game_state");
export const gameSubmit = (game: string, score: number) => rpc<{ reward: number; capped: boolean }>("game_submit", { _game: game, _score: Math.max(0, Math.min(100, Math.round(score))) });
export type Achievement = { key: string; title: string; description: string; reward: number; earned: boolean; earned_at: string | null };
export const achievementsList = () => rpc<Achievement[]>("achievements_list");

// ---- Stores
export type StoreItem = { item_id: string; item_name: string; description: string; price: number; category?: string };
export const storeCatalog = () => rpc<StoreItem[]>("lagos_catalog");

// ---- Settings (kept on this device)
export type PhoneSettings = { graphics: "auto" | "lite" | "high"; joystick: "small" | "medium" | "large"; interiorView: "third" | "overview"; clock24: boolean; reduceMotion: boolean; cameraDistance: number; view: "third" | "first"; christmas: boolean };
export const DEFAULT_SETTINGS: PhoneSettings = { graphics: "auto", joystick: "medium", interiorView: "third", clock24: true, reduceMotion: false, cameraDistance: 0.8, view: "third", christmas: true };
export function loadSettings(): PhoneSettings {
  try { return { ...DEFAULT_SETTINGS, ...(JSON.parse(window.localStorage.getItem("phoneSettings") || "{}")) }; } catch { return DEFAULT_SETTINGS; }
}
export function saveSettings(s: PhoneSettings) {
  try {
    window.localStorage.setItem("phoneSettings", JSON.stringify(s));
    // the 3D scenes read these existing keys
    if (s.graphics === "lite") window.localStorage.setItem("graphicsQuality", "lite"); else window.localStorage.removeItem("graphicsQuality");
    window.dispatchEvent(new CustomEvent("phone-settings-changed"));
  } catch { /* storage unavailable */ }
}
export const joystickSize = () => { const j = loadSettings().joystick; return j === "small" ? 100 : j === "large" ? 150 : 124; };

// ---- Economy policy (taxes set by the president / finance minister / admins)
export type EconomyPolicy = { income_tax: number; business_tax: number; sales_tax: number; treasury: number; can_edit: boolean; collected: Record<string, number>; collected_7d: number; updated_at: string; set_by: string | null };
export const economyGet = () => rpc<EconomyPolicy>("economy_policy_get");
export const economySet = (income: number, business: number, sales: number) => rpc<EconomyPolicy>("economy_policy_set", { _income: income, _business: business, _sales: sales });
export const economyGrant = (username: string, amount: number, reason: string) => rpc<EconomyPolicy>("economy_treasury_grant", { _username: username, _amount: amount, _reason: reason });
