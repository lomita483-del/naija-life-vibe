/** How catalogue items sit in a home (floor / wall / ceiling / on a table) and what you can do with them. */
type ItemLike = { id: string; name: string; category: string; size_h?: number; size_w?: number; size_d?: number; shape?: string };
export type Mount = "floor" | "wall" | "ceiling" | "surface";

const WALL = /(^|_)(wall_clock|ward_clock|picture_frame|painting|mirror_[ab]|wall_light|wall_shelf|wall_bookshelf|curtains|bed_curtain|towel_holder|toilet_roll_holder|lamp_bedhead|clock)($|_)/;
const CEIL = /(ceiling_fan|ceiling_light)/;
const SURF = /(laptop|keyboard|monitor|_pc$|_phone$|tablet|mouse|kettle|toaster|microwave|blender|mug|glass|plate|bowl|_pan$|_pot$|knife_block|kitchen_roll|books?_|_book$|globe|vase|plant_[ab]|cactus_pot|seedling|flower|triple_cactus|green_plant|table_lamp|alarm_clock|lamp_[abc]$|_lamp$|^imp_hh_lamp|toilet_rolls|console_|speaker$|gaming_screen|old_screen)/;

export function mountOf(it: ItemLike): Mount {
  const id = it.id;
  if (it.category === "Walls") return "floor";
  if (id.includes("standing_mirror") || id.includes("alarm_clock")) return id.includes("alarm") ? "surface" : "floor";
  if (CEIL.test(id)) return "ceiling";
  if (WALL.test(id) && !id.includes("wall_light_floor")) return "wall";
  if (SURF.test(id) && !/(ceiling|cylinder_lamp|vaselamp_floor)/.test(id)) return "surface";
  return "floor";
}
/** Items that other things can stand on. */
export const isHost = (it: ItemLike) => ["Tables", "Storage", "Office", "Kitchen"].includes(it.category) && (it.size_h ?? 0) >= 0.35 && (it.size_h ?? 0) <= 1.3 && (it.size_w ?? 0) >= 0.45 && mountOf(it) === "floor";

/** Height (m) of the item's base above the floor. */
export function baseY(it: ItemLike, mount: Mount, hostTop = 0): number {
  const h = it.size_h ?? 0.5;
  if (mount === "ceiling") return Math.max(0, 3 - h);
  if (mount === "wall") return h > 1.2 ? Math.max(0, 2.9 - h) : Math.max(0.3, 1.75 - h / 2);
  if (mount === "surface") return hostTop;
  return 0;
}

export type HomeAction = { key: string; label: string; icon: string; kind: "server" | "local" | "work"; action?: string; duration: number; emote?: string };
const SIT: HomeAction = { key: "sit", label: "Sit down", icon: "🪑", kind: "local", duration: 20, emote: "UAL_Sitting_Idle_Loop" };
const TV: HomeAction = { key: "tv", label: "Watch TV", icon: "📺", kind: "server", action: "watch_tv", duration: 10 };
const GAMES: HomeAction = { key: "games", label: "Play video games", icon: "🎮", kind: "server", action: "play_games", duration: 12, emote: "UAL_Sitting_Idle_Loop" };
const WORK: HomeAction = { key: "work", label: "Work from home", icon: "💼", kind: "work", duration: 0 };
export function actionsFor(it: ItemLike): HomeAction[] {
  const id = it.id, n = it.name.toLowerCase(), out: HomeAction[] = [];
  const has = (r: RegExp) => r.test(id) || r.test(n);
  if (has(/bed/) && !has(/bedside|curtain|lamp/)) out.push({ key: "sleep", label: has(/hospital/) ? "Rest" : "Sleep", icon: "🛏️", kind: "server", action: "sleep", duration: 30 }, { ...SIT, label: "Sit on the bed" });
  else if (has(/sofa|couch|armchair|chair|stool/)) { out.push(SIT); if (has(/sofa|couch|armchair/)) out.push(TV); if (has(/gaming/)) out.push(GAMES); }
  if (has(/tv|screen|monitor/) && !has(/stand/)) out.push(TV);
  if (has(/console|gaming/) && !out.includes(GAMES)) out.push(GAMES);
  if (has(/desk|laptop|_pc|desktop|computer|keyboard|monitor/) && !has(/mouse/)) out.push(WORK);
  if (has(/speaker/)) out.push({ key: "dance", label: "Dance", icon: "💃", kind: "server", action: "dance", duration: 15, emote: "UAL_Dance_Loop" });
  if (has(/rug|carpet|treadmill|dumbbell|weight|gym|yoga|bench_press/)) out.push({ key: "workout", label: "Work out", icon: "🏋️", kind: "server", action: "workout", duration: 20, emote: "UAL_Jog_Fwd_Loop" });
  if (has(/shower|bath/) && !has(/towel/)) out.push({ key: "bath", label: "Take a bath", icon: "🚿", kind: "server", action: "bath", duration: 12 });
  if (has(/toilet/) && !has(/roll/)) out.push({ key: "wc", label: "Use the toilet", icon: "🚽", kind: "server", action: "restroom", duration: 5 });
  if (has(/fridge|oven|stove|microwave|kettle|toaster|cupboard|counter/)) out.push({ key: "eat", label: "Eat a meal", icon: "🍲", kind: "server", action: "eat_amala", duration: 8 });
  if (has(/bookshelf|books|book_/)) out.push({ key: "read", label: "Read a book", icon: "📖", kind: "local", duration: 15, emote: "UAL_Sitting_Idle_Loop" });
  if (has(/mirror/)) out.push({ key: "mirror", label: "Check your look", icon: "🪞", kind: "local", duration: 6, emote: "UAL_Idle_Talking_Loop" });
  return out.filter((a, i, arr) => arr.findIndex(b => b.key === a.key) === i);
}
