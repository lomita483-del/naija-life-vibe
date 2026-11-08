import { supabase as typedSupabase } from "@/integrations/supabase/client";

const KEY = "oasis-guest-v1";
export type GuestLook = {
  gender: string; skin_tone: string; hair_style: string; hair_color: string; shirt_color: string; outfit_style: string;
  pants_color: string; shoe_color: string; face_style: string; build_style: string;
};
export type GuestProfile = GuestLook & { id: string; username: string; display_name: string; location_id: string | null; created_at: string };

function read(): GuestProfile | null {
  try { const raw = localStorage.getItem(KEY); return raw ? (JSON.parse(raw) as GuestProfile) : null; } catch { return null; }
}
export const isGuest = (): boolean => typeof window !== "undefined" && read() !== null;
export function getGuestProfile(): GuestProfile | null { return read(); }
export function saveGuestProfile(p: GuestProfile) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage blocked */ } }
export function clearGuest() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } }

/** Player-shaped object for a guest. Lives only in this browser. */
export function guestPlayer(): any {
  const g = read(); if (!g) return null;
  return { ...g, user_id: g.id, balance: 50000, is_admin: false, is_banned: false, is_frozen: false, avatar: g.shirt_color, is_guest: true };
}
export function guestHustleState(): any {
  const g = read(); if (!g) return null;
  return {
    player_id: g.id, background: "lapo_hustler", hunger: 80, energy: 80, hygiene: 80, bladder: 80, fun: 80, social: 80, health: 100,
    social_status: 20, tech_skill: 10, corporate_skill: 10, street_smarts: 10, haggling: 10, corporate_influence: 0, stamina: 60,
    hospitalized: false, housing_tier: 1, housing_value: 0, rent_due_at: new Date(Date.now() + 365 * 864e5).toISOString(),
    balance: 50000, display_name: g.display_name, username: g.username, location_id: g.location_id ?? "",
  };
}

let installed = false;
/** Guests never touch the database: every server call fails politely instead of writing anything. */
export function installGuestGuard() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const c = typedSupabase as any;
  const real = c.rpc.bind(c);
  c.rpc = (fn: string, args?: unknown, opts?: unknown) => {
    if (!isGuest()) return real(fn, args, opts);
    const res = { data: null, error: { message: "Guest mode: create an account to use this and keep your progress.", code: "guest" } };
    const p: any = Promise.resolve(res);
    p.single = () => p; p.maybeSingle = () => p;
    return p;
  };
}
