/** Selectable 3D character models: the classic rig plus the imported packs. Preference is stored on this device. */
export type CharacterOption = { id: string; label: string; group: "Standard" | "Modern" | "Services" | "Medieval"; url?: string; kid?: boolean; gender?: "male" | "female" };
const I = "/models/characters/imported/";
export const CLASSIC_MALE = "/models/characters/player.glb";
export const CLASSIC_FEMALE = "/models/characters/player_female.glb";
export const CHARACTERS: CharacterOption[] = [
  { id: "default", label: "Classic", group: "Standard" },
  { id: "kid", label: "Child", group: "Standard", kid: true },
  { id: "casual_male", label: "Casual guy", group: "Modern", url: I + "char_male_casual.glb", gender: "male" },
  { id: "office_female", label: "Office lady", group: "Modern", url: I + "char_secretary.glb", gender: "female" },
  { id: "psx", label: "Retro PSX", group: "Modern", url: I + "char_psx.glb" },
  { id: "cop", label: "Police officer", group: "Services", url: I + "char_cop.glb" },
  { id: "king", label: "King", group: "Medieval", url: I + "med_king.glb", gender: "male" },
  { id: "queen", label: "Queen", group: "Medieval", url: I + "med_queen.glb", gender: "female" },
  ...[1, 2, 3, 4, 5, 6].map(n => ({ id: "peasant" + n, label: "Villager " + n, group: "Medieval" as const, url: I + `med_peasant_${n}.glb` })),
  ...[1, 2].map(n => ({ id: "dweller" + n, label: "Townsfolk " + n, group: "Medieval" as const, url: I + `med_city_dwellers_${n}.glb` })),
  ...[1, 2, 3, 4].map(n => ({ id: "rich" + n, label: "Noble " + n, group: "Medieval" as const, url: I + `med_rich_citizens_${n}.glb` })),
];
const classic = (gender?: string | null) => ["female", "woman"].includes(String(gender ?? "").toLowerCase()) ? CLASSIC_FEMALE : CLASSIC_MALE;
export function characterUrl(id: string | null | undefined, gender?: string | null): string {
  const c = CHARACTERS.find(x => x.id === id);
  if (!c || c.id === "default") return classic(gender);
  if (c.kid) return classic(gender) + "?kid=1";
  return c.url ?? classic(gender);
}
const KEY = "preferredCharacter";
export function getPreferredCharacter(): string { try { return window.localStorage.getItem(KEY) || "default"; } catch { return "default"; } }
export function setPreferredCharacter(id: string) { try { window.localStorage.setItem(KEY, id); window.dispatchEvent(new CustomEvent("lagos-character-changed")); } catch { /* ignore */ } }
/** The model for the local player (their saved preference). */
export const myAvatarUrl = (gender?: string | null) => characterUrl(typeof window === "undefined" ? "default" : getPreferredCharacter(), gender);

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return Math.abs(h); };
/** A deterministic model for an NPC: mostly the classic rig, with imported modern characters mixed in; police use the cop model; some are children. */
export function npcAvatarUrl(seed: string, gender?: string | null, role: "citizen" | "cop" = "citizen"): string {
  if (role === "cop") return characterUrl("cop", gender);
  const h = hash(seed) % 100, female = ["female", "woman"].includes(String(gender ?? "").toLowerCase());
  if (h < 8) return characterUrl("kid", gender);
  if (female) return CLASSIC_FEMALE;
  if (h < 22) return characterUrl("casual_male", gender);
  if (h < 38) return characterUrl("psx", gender);
  return classic(gender);
}

const NPC_HAIR_M = ["short", "fade", "parted", "buzzed", "beard", "short"], NPC_HAIR_F = ["long", "buns", "buzzed", "long", "bun", "braids"];
const NPC_HAIR_COLOR = ["black", "black", "dark_brown", "brown", "black", "burgundy", "blonde"];
/** Deterministic hairstyle and colour for an NPC so the shared female / male model does not look cloned. */
export function npcHair(seed: string, gender?: string | null): { hair: string; hairColor: string } {
  const g = ["female", "woman"].includes(String(gender ?? "").toLowerCase()) ? NPC_HAIR_F : NPC_HAIR_M;
  return { hair: g[hash(seed + "h") % g.length]!, hairColor: NPC_HAIR_COLOR[hash(seed + "c") % NPC_HAIR_COLOR.length]! };
}
