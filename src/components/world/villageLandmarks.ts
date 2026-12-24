import type { MichaelLandmark, MichaelModel } from "@/components/world/michaelCityLayout";
import { MC } from "@/components/world/michaelCityMap";
import { VIL_BRIDGE, VIL_COMPOUNDS, VIL_PLACES, VIL_SHOPS } from "@/components/world/village";
import { WB, WB_SHIFTS } from "@/components/world/villageClone";
import { MARKET, MARKET_BLDG, MARKET_DOORS } from "@/components/world/marketGeo";

/**
 * Enterable buildings of Oasis City Village. Each one has a front door on the street, a landmark entry (so the door,
 * the ride destination and the interior all line up) and a matching `locations` row in the database (see the migration).
 * The interior floor plan comes from the building `model`, exactly like every other Oasis City building.
 */
const MX = MC.W * MC.S / 100, MZ = MC.H * MC.S * MC.ZS / 100;
type Def = { slug: string; name: string; icon: string; model: MichaelModel; x: number; z: number; w: number; d: number; height: number; door: [number, number]; yaw?: number; kind?: MichaelLandmark["kind"]; desc: string; cmp?: number };

const SHOP_DEF: { model: MichaelModel; icon: string; desc: string }[] = [
  { model: "grocery", icon: "shop", desc: "The village general store: rice, beans, garri, oil, soap and cold drinks." },
  { model: "convenience", icon: "shop", desc: "Provisions shop for bread, sachet water, airtime and small things." },
  { model: "retail", icon: "shop", desc: "Cement, zinc, nails and paint for the next building project." },
  { model: "food_stalls", icon: "food", desc: "The village bukka: pounded yam, soup, rice and stew served hot." },
  { model: "boutique", icon: "boutique", desc: "Barbing salon. Clippers buzzing and gist all day." },
  { model: "boutique", icon: "boutique", desc: "Tailor. Ankara and lace sewn to measure." },
  { model: "retail", icon: "shop", desc: "Phones, chargers, radios and generators." },
  { model: "bar", icon: "bar", desc: "The drinking spot. Cold beer and loud music after work." },
];
const SHOP_SLUG = ["general-store", "provisions", "building-materials", "bukka", "barber", "tailor", "phones", "drinking-spot"];

const defs: Def[] = [];
VIL_SHOPS.forEach((s, i) => {
  const t = SHOP_DEF[i % SHOP_DEF.length]!;
  defs.push({ slug: "village-" + SHOP_SLUG[i % SHOP_SLUG.length]!, name: "Village " + s.sign.split(" ").map(w => w[0] + w.slice(1).toLowerCase()).join(" "), icon: t.icon, model: t.model, x: s.x, z: s.z, w: s.w, d: s.d, height: 4.1, door: [s.x, s.z + s.d / 2 + 4.6], desc: t.desc });
});
const mc = (VIL_PLACES.mechanic.x0 + VIL_PLACES.mechanic.x1) / 2, mz0 = VIL_PLACES.mechanic.z0;
defs.push(
  { slug: "village-mechanic-workshop", name: "Village Mechanic Workshop", icon: "fuel", model: "gas", x: mc - 15, z: mz0 + 18, w: 34, d: 16, height: 5, door: [mc - 15, mz0 + 18 + 8 + 4], desc: "Mechanic & auto service with three bays, an engine hoist and a pit." },
  { slug: "village-spare-parts", name: "Village Spare Parts", icon: "shop", model: "retail", x: mc + 22, z: mz0 + 16, w: 14, d: 10, height: 3.8, door: [mc + 22, mz0 + 16 + 5 + 4], desc: "Tyres, brake pads, batteries and used engines." },
  { slug: "village-welding-works", name: "Village Welding Works", icon: "shop", model: "retail", x: mc + 40, z: mz0 + 14, w: 12, d: 9, height: 4, door: [mc + 40, mz0 + 14 + 4.5 + 4], desc: "Gates, burglar-proof and trailer frames, sparks flying." },
);
const mk = VIL_PLACES.market, sq = VIL_PLACES.square, rf = VIL_PLACES.refinery;
defs.push(
  // Village Market Square: the same compound as the city market, unfenced and rotated 180 degrees (world = centre - local), gate on the south side.
  { slug: "village-market", name: "Village Market", icon: "market", model: "market_square", x: (mk.x0 + mk.x1) / 2, z: (mk.z0 + mk.z1) / 2, w: MARKET.W, d: MARKET.D, height: 4, yaw: Math.PI, door: [(mk.x0 + mk.x1) / 2 - MARKET_DOORS.square[0], (mk.z0 + mk.z1) / 2 - MARKET_DOORS.square[1]], kind: "landmark", desc: "The village's own Market Square: open stalls, a shopping mall, a food court and the market administration. No fence, everyone is welcome." },
  ...((["admin", "mall", "food"] as const).map(k => { const [bx, bz, bw, bd] = MARKET_BLDG[k], mcx = (mk.x0 + mk.x1) / 2, mcz = (mk.z0 + mk.z1) / 2, nm = k === "admin" ? "Village Market Administration" : k === "mall" ? "Village Shopping Mall" : "Village Food Court";
    return { slug: "village-market-" + k, name: nm, icon: k === "food" ? "food" : k === "mall" ? "shop" : "office", model: "market_part" as MichaelModel, x: mcx - bx, z: mcz - bz, w: bw, d: bd, height: 9.5, yaw: Math.PI, door: [mcx - MARKET_DOORS[k][0], mcz - MARKET_DOORS[k][1]] as [number, number], kind: "landmark" as const, desc: nm + " inside the Village Market Square." }; })),
  { slug: "village-community-hall", name: "Village Community Hall", icon: "office", model: "office", x: sq.x, z: sq.z, w: 11, d: 11, height: 5, door: [sq.x, sq.z + 9], desc: "The meeting pavilion where elders settle matters and the village gathers." },
  { slug: "village-border-post", name: "Oasis City Village Border Post", icon: "police", model: "police_outpost", x: VIL_BRIDGE.x, z: VIL_BRIDGE.checkpointZ, w: 4.5, d: 9, height: 3.4, door: [VIL_BRIDGE.x, VIL_BRIDGE.checkpointZ + 6.2], desc: "Border checkpoint in the middle of the bridge. Officers check papers." },
  { slug: "village-refinery-office", name: "Village Refinery Office", icon: "office", model: "office", x: (rf.x0 + rf.x1) / 2 - 30, z: rf.z1 - 24, w: 26, d: 18, height: 8, door: [(rf.x0 + rf.x1) / 2 - 30, rf.z1 - 24 + 9 + 3.5], desc: "Administration block of the refinery: permits, shifts and safety briefings." },
);
// a dozen family homes along the village streets (bungalows, family houses and storey houses)
let hn = 0;
for (const c of VIL_COMPOUNDS) {
  if (hn >= 12) break;
  if (c.kind === "mud" || c.kind === "farmhouse") continue;
  if ((hn + VIL_COMPOUNDS.indexOf(c)) % 2) continue;
  const hw = c.kind === "storey" ? 12 : 11, hd = 9, f = c.yaw === 0 ? 1 : -1;   // houses face their street: yaw 0 faces +z, yaw PI faces -z
  hn++;
  defs.push({ cmp: VIL_COMPOUNDS.indexOf(c), slug: "village-house-" + hn, name: "Village House " + hn, icon: "house", model: "apartments", x: c.x, z: c.z, w: hw, d: hd, height: c.kind === "storey" ? 8 : 4.2, door: [c.x, c.z + f * (hd / 2 + 3.2)], yaw: c.yaw, kind: "residential", desc: "A family home in the village." });
}

const hullYaw = (y: number | undefined) => y ?? 0;
function toLm(d: Def): MichaelLandmark {
  const yaw = hullYaw(d.yaw), side = Math.abs(yaw) > 1 ? "N" : "S";
  return {
    slug: d.slug, name: d.name, district: "Village District", x: 50 + d.x / MX, y: 50 + d.z / MZ, icon: d.icon, kind: d.kind ?? "landmark", model: d.model,
    footprint: [d.w / MX, d.d / MZ], height: d.height, cx: d.x, cz: d.z, slotW: d.w, slotD: d.d, side, yaw,
    bx: d.x, bz: d.z, bw: d.w, bd: d.d, door: d.door,
  };
}
export const VILLAGE_LANDMARKS: MichaelLandmark[] = defs.map(toLm);
export const VILLAGE_DESC: Record<string, string> = Object.fromEntries(defs.map(d => [d.slug, d.desc]));

// ---- Westbrook Village: the same buildings, same sizes, same doors, at the stretched positions of the copy (see villageClone.ts) ----
const wbShiftOf = (d: Def): [number, number] => {
  if (d.cmp !== undefined) return WB_SHIFTS.compound(VIL_COMPOUNDS[d.cmp]!);
  if (d.slug.startsWith("village-market")) return WB_SHIFTS.market;
  if (d.slug === "village-community-hall") return WB_SHIFTS.square;
  if (d.slug === "village-refinery-office") return WB_SHIFTS.refinery;
  if (["village-mechanic-workshop", "village-spare-parts", "village-welding-works"].includes(d.slug)) return WB_SHIFTS.mech;
  return WB_SHIFTS.shops;
};
const wbDefs: Def[] = defs.filter(d => d.slug !== "village-border-post").map(d => {
  const [dx, dz] = wbShiftOf(d);
  return { ...d, slug: WB.slug + d.slug.slice("village-".length), name: d.name.replace(/^(Oasis City )?Village/, WB.name), x: d.x + dx, z: d.z + dz, door: [d.door[0] + dx, d.door[1] + dz] as [number, number] };
});
export const WESTBROOK_LANDMARKS: MichaelLandmark[] = wbDefs.map(d => ({ ...toLm(d), district: WB.name + " Village" }));
for (const d of wbDefs) VILLAGE_DESC[d.slug] = d.desc;
