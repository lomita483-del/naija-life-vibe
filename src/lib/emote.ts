import { useSyncExternalStore } from "react";

/**
 * The player's chosen emote ("Anim" wheel). A UAL_* name plays that Universal Animation Library clip; any other value is one
 * of the game's own animation states (dance, eat, work, bathe...). Cleared when the player starts to walk.
 */
let current: string | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => f());
export const playEmote = (key: string) => { current = key; emit(); };
export const getEmote = (): string | null => current;
export const stopEmote = () => { if (current !== null) { current = null; emit(); } };
export const useEmote = (): string | null => useSyncExternalStore(
  f => { subs.add(f); return () => { subs.delete(f); }; },
  () => current,
  () => null,
);

export type EmoteCat = "Social" | "Moves" | "Rest" | "Activity" | "Fun" | "Fight";
export type EmoteDef = { key: string; label: string; icon: string; cat?: EmoteCat };
/** Every animation imported so far: the Universal Animation Library clips plus the game's own state clips. */
const E = (cat: EmoteCat, key: string, label: string, icon: string): EmoteDef => ({ key, label, icon, cat });
export const EMOTES: EmoteDef[] = [
  E("Social", "UAL_Idle_Talking_Loop", "Talk", "💬"), E("Social", "UAL_Sitting_Talking_Loop", "Sit & talk", "🗣️"),
  E("Social", "UAL_Yes", "Yes", "👍"), E("Social", "UAL_Idle_No_Loop", "No", "🙅"),
  E("Social", "UAL_Idle_FoldArms_Loop", "Arms folded", "🤨"), E("Social", "UAL_Idle_TalkingPhone_Loop", "On the phone", "📱"),
  E("Social", "UAL_Idle_Lantern_Loop", "Hold lantern", "🏮"), E("Social", "UAL_Idle_Rail_Call", "Call out", "📣"),
  E("Moves", "UAL_Walk_Loop", "Walk", "🚶"), E("Moves", "UAL_Walk_Formal_Loop", "Formal walk", "🕴️"),
  E("Moves", "UAL_Walk_Carry_Loop", "Carry", "📦"), E("Moves", "UAL_Jog_Fwd_Loop", "Jog", "🏃"),
  E("Moves", "UAL_Sprint_Loop", "Sprint", "💨"), E("Moves", "UAL_Crouch_Idle_Loop", "Crouch", "🧎"),
  E("Moves", "UAL_Crouch_Fwd_Loop", "Sneak", "🥷"), E("Moves", "UAL_Roll", "Roll", "🤸"),
  E("Moves", "UAL_Slide_Loop", "Slide", "🛷"), E("Moves", "UAL_ClimbUp_1m", "Climb up", "🧗"),
  E("Moves", "UAL_Jump_Loop", "Jump", "🦘"), E("Moves", "UAL_NinjaJump_Idle_Loop", "Ninja jump", "🥋"),
  E("Rest", "UAL_Sitting_Enter", "Sit down", "🪑"), E("Rest", "UAL_Sitting_Idle_Loop", "Sit", "🛋️"),
  E("Rest", "UAL_Sitting_Exit", "Stand up", "🧍‍♂️"), E("Rest", "UAL_Idle_Loop", "Idle", "🧍"),
  E("Rest", "UAL_LayToIdle", "Get up", "🛏️"), E("Rest", "UAL_Zombie_Idle_Loop", "Zombie idle", "🧟"),
  E("Activity", "UAL_Consume", "Eat / drink", "🥤"), E("Activity", "UAL_Farm_Watering", "Water plants", "🚿"),
  E("Activity", "UAL_Farm_PlantSeed", "Plant seed", "🌱"), E("Activity", "UAL_Farm_Harvest", "Harvest", "🌾"),
  E("Activity", "UAL_TreeChopping_Loop", "Chop wood", "🪓"), E("Activity", "UAL_Chest_Open", "Open chest", "🧰"),
  E("Activity", "UAL_Interact", "Interact", "👆"), E("Activity", "UAL_PickUp_Table", "Pick up", "🫳"),
  E("Activity", "UAL_Push_Loop", "Push", "🫸"), E("Activity", "UAL_Fixing_Kneeling", "Fix", "🔧"),
  E("Activity", "UAL_Driving_Loop", "Drive", "🚗"), E("Activity", "UAL_OverhandThrow", "Throw", "🤾"),
  E("Fun", "UAL_Dance_Loop", "Dance", "💃"), E("Fun", "dance", "Party dance", "🕺"),
  E("Fun", "UAL_Zombie_Walk_Fwd_Loop", "Zombie walk", "🧟‍♂️"), E("Fun", "UAL_Zombie_Scratch", "Zombie scratch", "🫨"),
  E("Fun", "UAL_Death01", "Fall", "😵"), E("Fun", "UAL_Hit_Knockback", "Knocked back", "🌀"),
  E("Fun", "eat", "Eat (pose)", "🍲"), E("Fun", "work", "Work (pose)", "💼"), E("Fun", "bathe", "Bathe", "🚿"),
  E("Fight", "UAL_Punch_Jab", "Jab", "👊"), E("Fight", "UAL_Punch_Cross", "Punch", "🥊"),
  E("Fight", "UAL_Melee_Hook", "Hook", "🥊"), E("Fight", "UAL_Hit_Chest", "Hit", "💥"),
  E("Fight", "UAL_Idle_Shield_Loop", "Guard", "🛡️"), E("Fight", "UAL_Shield_Dash", "Dash", "⚡"),
];
export const EMOTE_CATS: EmoteCat[] = ["Social", "Moves", "Rest", "Activity", "Fun", "Fight"];
