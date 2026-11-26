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

export type EmoteDef = { key: string; label: string; icon: string };
/** Every animation imported so far: the Universal Animation Library clips plus the game's own state clips. */
export const EMOTES: EmoteDef[] = [
  { key: "UAL_Idle_Loop", label: "Idle", icon: "🧍" }, { key: "UAL_Walk_Loop", label: "Walk", icon: "🚶" },
  { key: "UAL_Walk_Formal_Loop", label: "Formal walk", icon: "🕴️" }, { key: "UAL_Jog_Fwd_Loop", label: "Jog", icon: "🏃" },
  { key: "UAL_Sprint_Loop", label: "Sprint", icon: "💨" }, { key: "UAL_Crouch_Idle_Loop", label: "Crouch", icon: "🧎" },
  { key: "UAL_Crouch_Fwd_Loop", label: "Sneak", icon: "🥷" }, { key: "UAL_Jump_Start", label: "Jump start", icon: "⬆️" },
  { key: "UAL_Jump_Loop", label: "Jump", icon: "🦘" }, { key: "UAL_Jump_Land", label: "Land", icon: "⬇️" },
  { key: "UAL_Roll", label: "Roll", icon: "🤸" }, { key: "UAL_Sitting_Enter", label: "Sit down", icon: "🪑" },
  { key: "UAL_Sitting_Idle_Loop", label: "Sit", icon: "🛋️" }, { key: "UAL_Sitting_Talking_Loop", label: "Sit & talk", icon: "🗣️" },
  { key: "UAL_Sitting_Exit", label: "Stand up", icon: "🧍‍♂️" }, { key: "UAL_Idle_Talking_Loop", label: "Talk", icon: "💬" },
  { key: "UAL_Dance_Loop", label: "Dance", icon: "💃" }, { key: "UAL_Driving_Loop", label: "Drive", icon: "🚗" },
  { key: "UAL_Interact", label: "Interact", icon: "👆" }, { key: "UAL_PickUp_Table", label: "Pick up", icon: "📦" },
  { key: "UAL_Push_Loop", label: "Push", icon: "🫸" }, { key: "UAL_Fixing_Kneeling", label: "Fix", icon: "🔧" },
  { key: "UAL_Punch_Cross", label: "Punch", icon: "🥊" }, { key: "UAL_Punch_Jab", label: "Jab", icon: "👊" },
  { key: "UAL_Hit_Chest", label: "Hit", icon: "💥" }, { key: "UAL_Death01", label: "Fall", icon: "😵" },
  { key: "dance", label: "Party dance", icon: "🕺" }, { key: "eat", label: "Eat", icon: "🍲" },
  { key: "work", label: "Work", icon: "💼" }, { key: "bathe", label: "Bathe", icon: "🚿" },
];
