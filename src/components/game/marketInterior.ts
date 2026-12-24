import { Pl, type UniPlan } from "@/components/game/planKit";

/**
 * OASIS CITY MARKET SQUARE interiors (the Village market reuses the same plans).
 *   Traders' Centre (main slug)  : permits, stall allocation, wholesale desk, delivery orders, notice board
 *   Administration               : manager, deputy, registration, stall allocation, finance, security, complaints, conference room, staff room
 *   Shopping Mall                : ground floor units M01-M06 and first floor units M07-M12, joined by a staircase
 *   Food Court                   : eight vendor counters and a seating hall
 * Every screen opens the real market panel (mk_* RPCs).
 */
export const MARKET_SLUGS = { square: "market-square", admin: "market-admin", mall: "market-mall", food: "market-food" } as const;
/** Slug -> plan key for both the city (michael-market-*) and the village (village-market*) copies. */
export function marketKind(slug: string): "square" | "admin" | "mall" | "food" | null {
  const s = slug.replace(/^(michael|village|westbrook)-/, "");
  if (s === "market" || s === "market-square") return "square";
  if (s === "market-admin") return "admin";
  if (s === "market-mall") return "mall";
  if (s === "market-food") return "food";
  return null;
}
const BLUE = "#1d5fb0", ORANGE = "#e08a1e", CREAM = "#efe6cc", WALL = "#eee7d2", WOOD = "#8a6549", NAVY = "#12356b", GREEN = "#2e8a52", RED = "#b3262e";
const cache: Partial<Record<string, UniPlan>> = {};
export const marketPlan = (kind: "square" | "admin" | "mall" | "food"): UniPlan => (cache[kind] ??= build(kind));

type Out = UniPlan;
const finish = (p: Pl): Out => ({ w: p.w, d: p.d, floor: p.floor, wall: p.wall, accent: p.accent, boxes: p.boxes, walls: p.walls, blocks: p.blocks, spots: p.spots, staff: p.staff, labels: p.labels, floors: p.floors, locks: p.locks });
const mk = (p: Pl, x: number, z: number, icon: string, label: string, line: string, tab: string) => p.spot(x, z, icon, label, line, { mk: tab } as never);

function build(kind: "square" | "admin" | "mall" | "food"): Out {
  if (kind === "admin") return admin();
  if (kind === "mall") return mall();
  if (kind === "food") return food();
  return square();
}

function square(): Out {
  const p = new Pl(44, 32, "#e6dfca", WALL, BLUE);
  p.wl(-22, 15.8, -3, 15.8, [], true); p.wl(3, 15.8, 22, 15.8, [], true);
  p.floorTint(0, 0, 42, 30, "#ebe4cf"); p.floorTint(0, 12, 6, 6, "#c9d7ea");
  // permits desk
  p.counter(-12, 6, 7, BLUE); p.pc(-14, 5.3); p.pc(-10, 5.3); p.label(-12, 8.4, "PERMITS & LICENCES"); p.npc("Licensing Officer Ngozi", -12, 4.2, "female", BLUE); p.npc("Licensing Officer Sule", -9, 4.2, "male", NAVY);
  mk(p, -12, 8.9, "📜", "Trader permits", "Buy a trader, retailer or wholesaler permit. Permits last 7 days and are needed to rent a space or order stock.", "permits");
  // stall allocation
  p.counter(0, 4, 7, ORANGE); p.pc(-1.6, 3.3); p.label(0, 6.4, "STALL ALLOCATION"); p.npc("Allocation Officer Femi", 0, 2.2, "male", ORANGE);
  mk(p, 0, 6.9, "🏪", "Stall allocation", "Rent an open-air stall by the day. Numbered stalls are grouped by department.", "shop");
  // wholesale desk
  p.counter(12, 6, 7, GREEN); p.pc(10.4, 5.3); p.pc(13.6, 5.3); p.label(12, 8.4, "WHOLESALE DESK"); p.npc("Wholesale Agent Bala", 12, 4.2, "male", GREEN);
  mk(p, 12, 8.9, "📦", "Wholesale orders", "Order wholesale stock for your stall or shop. Wholesaler permit holders get 15% off.", "business");
  // jobs / orders
  p.desk(-17, -8, WOOD, 3); p.label(-17, -5.8, "MARKET JOBS"); p.npc("Market HR Grace", -17, -9.4, "female", GREEN);
  mk(p, -17, -5.2, "💼", "Market jobs & orders", "Apply for a market career, take delivery orders, start a shift and claim missions.", "jobs");
  p.desk(17, -8, WOOD, 3); p.label(17, -5.8, "COMPLAINTS"); p.npc("Complaints Clerk Ada", 17, -9.4, "female", RED);
  mk(p, 17, -5.2, "📝", "Complaints desk", "File a complaint with the market office.", "office");
  // notice board + shop
  p.deco(0, -14.6, 12, .2, 2.4, "#0b1620", 1.2, BLUE); p.label(0, -12.8, "MARKET NOTICE BOARD");
  mk(p, 0, -12.2, "📢", "Notice board", "Shop at any stall in the compound or check how your business is doing.", "shop");
  p.bench(-8, -3, 4, "#6f5337"); p.bench(8, -3, 4, "#6f5337"); p.plant(-20, 13); p.plant(20, 13); p.plant(-20, -13); p.plant(20, -13);
  p.npc("Trader Mama Ola", -5, -6, "female", "#c0562a"); p.npc("Trader Chidi", 6, -7, "male", "#3b6aa8");
  return finish(p);
}

function admin(): Out {
  const p = new Pl(58, 40, "#e5dfca", WALL, NAVY);
  p.wl(-29, 19.8, -3, 19.8, [], true); p.wl(3, 19.8, 29, 19.8, [], true);
  p.floorTint(0, 8, 56, 22, "#ece5d0");
  // reception hall (z -2..19); back row of rooms z -20..-2
  const rooms: [number, number, string][] = [[-29, -20, "MARKET MANAGER"], [-20, -12, "DEPUTY MANAGER"], [-12, -4, "REGISTRATION"], [-4, 4, "STALL ALLOCATION"], [4, 12, "FINANCE"], [12, 20, "SECURITY"], [20, 29, "COMPLAINTS"]];
  p.wl(-29, -2, 29, -2, rooms.map(([a, b]) => [(a + b) / 2, 2.2] as [number, number]));
  for (const [a, , t] of rooms) { if (a > -29) p.wl(a, -20, a, -2, []); p.label(a + (rooms.find(r => r[0] === a)![1] - a) / 2, -1.2, t); }
  p.wl(-29, -20, 29, -20, []);
  p.desk(-24.5, -15, WOOD, 3.4); p.pc(-24.5, -15.4); p.npc("Market Manager Alhaji Bello", -24.5, -12.6, "male", NAVY);
  mk(p, -24.5, -5, "🏛️", "Market manager", "The manager sets stall rents, handles evictions and reviews complaints. Managers are admins or senior market clerks.", "office");
  p.desk(-16, -15, WOOD, 3); p.npc("Deputy Manager Mrs Eze", -16, -12.6, "female", BLUE); mk(p, -16, -5, "👔", "Deputy manager", "The deputy runs day-to-day allocation and resolves disputes.", "office");
  p.counter(-8, -12, 5, GREEN); p.pc(-9.5, -12.5); p.npc("Registration Clerk Tunde", -8, -14, "male", GREEN); mk(p, -8, -5, "🪪", "Trader registration", "Buy or extend your trader, retailer or wholesaler permit.", "permits");
  p.counter(0, -12, 5, ORANGE); p.pc(-1.5, -12.5); p.npc("Allocation Clerk Kemi", 0, -14, "female", ORANGE); mk(p, 0, -5, "🏪", "Stall allocation office", "Rent a stall or a mall unit. Managers adjust rents here.", "shop");
  p.counter(8, -12, 5, "#7a5aa8"); p.pc(6.5, -12.5); p.npc("Finance Officer Musa", 8, -14, "male", "#7a5aa8"); mk(p, 8, -5, "💰", "Market finance", "Fees, rents and levies go to the city treasury. Collect your shop takings in My business.", "business");
  p.desk(16, -15, WOOD, 3); p.npc("Security Chief Eze", 16, -13, "male", "#2a3138"); p.npc("Guard Danjuma", 18.5, -9, "male", "#2a3138"); mk(p, 16, -5, "🛡️", "Market security", "Security staff apply and start shifts here.", "jobs");
  p.desk(24.5, -15, WOOD, 3); p.npc("Complaints Officer Ify", 24.5, -13, "female", RED); mk(p, 24.5, -5, "📝", "Complaints office", "File a complaint. Managers review and resolve them.", "office");
  // conference + staff along the east/west halls
  p.floorTint(-22, 10, 12, 14, "#dbe3ef"); p.table(-22, 10, 6); p.label(-22, 4.2, "CONFERENCE ROOM"); p.npc("Trade Union Rep Obi", -22, 7.4, "male", BLUE);
  mk(p, -22, 14, "🤝", "Conference room", "Traders meet the market management here.", "office");
  p.floorTint(22, 10, 12, 14, "#e6e0d0"); p.sofa(22, 15, 4, "#3f6b5c"); p.table(22, 10, 2.4); p.label(22, 4.2, "STAFF ROOM"); p.npc("Market Clerk Sade", 22, 7, "female", GREEN);
  mk(p, 22, 13, "☕", "Staff room", "Market staff start and end their shift here.", "jobs");
  p.bench(0, 10, 6, "#6f5337"); p.plant(-27.5, 18); p.plant(27.5, 18);
  return finish(p);
}

function mall(): Out {
  // Ground floor z 0..20 (entrance at +z), first floor z -20..0 reached by the staircase at x=0.
  const p = new Pl(60, 44, "#e8e2d2", "#f1ecde", BLUE);
  p.wl(-30, 21.8, -3, 21.8, [], true); p.wl(3, 21.8, 30, 21.8, [], true);
  p.floorTint(0, 11, 58, 21, "#efe9da"); p.floorTint(0, -11, 58, 21, "#e7edf6");
  p.wl(-30, 0, -2, 0, []); p.wl(2, 0, 30, 0, []);
  p.label(0, 1.6, "▲ FIRST FLOOR · STAIRCASE ▼");
  const g: [string, string, string][] = [["M01", "💊", "Pharmacy"], ["M02", "💄", "Cosmetics"], ["M03", "💈", "Barber shop"], ["M04", "💇", "Hair salon"], ["M05", "🧵", "Tailoring"], ["M06", "🛠️", "Repairs"]];
  const u: [string, string, string][] = [["M07", "👟", "Shoes"], ["M08", "👜", "Bags"], ["M09", "💍", "Jewellery"], ["M10", "⌚", "Watches"], ["M11", "🧶", "Fabrics"], ["M12", "🔩", "Hardware"]];
  const place = (list: readonly [string, string, string][], z: number, face: number) => list.forEach(([id, ic, name], i) => {
    const x = -24.5 + i * 9.8; p.counter(x, z, 6, i % 2 ? ORANGE : BLUE); p.pc(x - 1.5, z - .6); p.label(x, z + face * 2.4, `${id} · ${name.toUpperCase()}`);
    p.npc(`${name} clerk`, x + 1.2, z - face * 1.4, i % 2 ? "female" : "male", i % 2 ? ORANGE : BLUE);
    mk(p, x, z + face * 3.2, ic, `${id} ${name}`, `Unit ${id}: ${name}. Rent it, buy it outright, or browse and shop here.`, "mall");
  });
  place(g, 17, -1); place(u, -17, 1);
  // staircase teleports
  p.box(0, 4, 6, .2, 3, "#d6cfbd"); p.box(0, -4, 6, .2, 3, "#d6cfbd");
  p.spot(-1.2, 3.2, "🪜", "Stairs up", "Go up to the first floor.", { tp: [-1.2, -3.2] } as never);
  p.spot(1.2, -3.2, "🪜", "Stairs down", "Go down to the ground floor.", { tp: [1.2, 3.2] } as never);
  p.deco(0, 10, 4, 4, .9, "#6fb3e0", 0, "#6fb3e0"); p.label(0, 12.4, "FOUNTAIN COURT");
  p.bench(-12, 8, 5, "#6f5337"); p.bench(12, 8, 5, "#6f5337"); p.bench(-12, -8, 5, "#6f5337"); p.bench(12, -8, 5, "#6f5337");
  p.plant(-28, 19); p.plant(28, 19); p.plant(-28, -19); p.plant(28, -19);
  p.npc("Shopper Amaka", -6, 9, "female", "#c0562a"); p.npc("Shopper Tobi", 7, 7, "male", "#3b6aa8"); p.npc("Mall Guard Yusuf", 20, 14, "male", "#2a3138");
  mk(p, 24, 10, "🛍️", "Mall directory", "Browse every unit in the mall.", "mall");
  return finish(p);
}

function food(): Out {
  const p = new Pl(44, 30, "#eadfc6", WALL, ORANGE);
  p.wl(-22, 14.8, -3, 14.8, [], true); p.wl(3, 14.8, 22, 14.8, [], true);
  p.floorTint(0, 0, 42, 28, "#efe3c8");
  const v = ["Mama Put Kitchen", "Suya Spot", "Jollof Junction", "Bukka Hut", "Shawarma Corner", "Pepper Soup Bar", "Chicken & Chips", "Zobo & Drinks"];
  v.forEach((name, i) => { const x = -17.5 + (i % 4) * 11.7, z = i < 4 ? -9 : -2; p.counter(x, z, 7, i % 2 ? ORANGE : RED); p.label(x, z + 2.3, name.toUpperCase()); p.npc(`${name} cook`, x, z - 1.8, i % 2 ? "male" : "female", i % 2 ? ORANGE : RED);
    mk(p, x, z + 3.2, "🍲", name, `${name} (vendor F0${i + 1}). Buy a hot meal and restore your hunger.`, "food"); });
  for (let i = 0; i < 4; i++) { p.table(-15 + i * 10, 7, 3); p.table(-15 + i * 10, 11, 3); }
  p.npc("Diner Bisi", -5, 6, "female", "#7a3b8f"); p.npc("Diner Ken", 5, 10, "male", "#3b6aa8");
  p.plant(-20, 13); p.plant(20, 13); p.plant(-20, -13); p.plant(20, -13);
  return finish(p);
}
void CREAM;
