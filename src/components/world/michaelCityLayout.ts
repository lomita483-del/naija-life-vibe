/**
 * OASIS CITY master layout (single source of truth).
 *
 * Roads, coastline, building plots and every landmark come from michaelCityMap.ts, which was traced from
 * the approved master map image. This file turns that data into the one coordinate system the 2D map,
 * 3D world, navigation, collision, doors and database rows all share.
 *
 *  - "map" coordinates are percentages of the master map (0..100, x right, y down). `locations.map_x/map_y` use them.
 *  - "world" coordinates are 3D units (metres). Convert with michaelWorldPoint()/michaelMapPoint().
 */
import { RBX } from "./roundaboutLayout";
import { GOV_SOLIDS, govGroundY } from "./governmentGeo";
import { OASIS_SLOT, OASIS_DOOR, OASIS_TOWER_SLOT, OASIS_TOWER_DOOR, OASIS_TOWER_SLUG, OASIS_TOWER_NAME, OASIS_NODES, OASIS_LINKS, OASIS_BRIDGE, OASIS_NAME, oasisTerrain, oasisHeight, oasisWalkable, oasisBlocked, inOasisBox } from "./oasisIsland";
import { UNI_SOLIDS, UNI_DOORS, uniGroundY } from "./universityGeo";
import { COURT_SOLIDS, COURT_DOORS } from "./courtGeo";
import { POLICE_SOLIDS, POLICE, POLICE_DOORS } from "./policeGeo";
import { CASINO_SOLIDS, CASINO, CASINO_DOOR } from "./casinoGeo";
import { AIRPORT_SOLIDS, AIRPORT, AIRPORT_DOOR } from "./airportGeo";
import { POLLING_SOLIDS, POLLING, POLLING_DOOR } from "./pollingGeo";
import { MARKET, MARKET_SOLIDS, MARKET_DOORS, MARKET_BLDG } from "./marketGeo";
import { STAD, STADIUM_SOLIDS, STADIUM_DOOR } from "./stadiumGeo";
import { UNI_PARTS, uniSlug } from "./universityParts";
import { EF_ROAD_IDS, EF_ANNEX, efPt, efShiftXZ, efSrcIn } from "./cityClone";
import { REG_EXTRA_SOLIDS, REG_HOOK, regionTerrain, regionGroundY, onRegionDeck, regionBlocked, regionShoreOk, REG_NET } from "./region";
import { VIL_ROADS, VIL_NODES, villageTerrain, villageSolids, onVillagePier, VIL_PIER } from "./village";
import { ESTATE_DX, EST_SX, shiftOf, ESTATE_CAUSEWAY, estateTerrain, estateWalls, COMPOUND_STAMPS, COMPOUND_SLOTS, compoundTerrain, compoundWalls, ISLAND_SLOTS, ISLAND_BRIDGES, ISLAND_LAND_ROADS, islandTerrain, islandHeight, islandWalkable, islandOf } from "./islands";
import { reliefY } from "./cityRelief";
import { civicPlan } from "./civicComplexGeo";
import { MC_K as K, MC, MC_GRID, MC_ROADS as MC_ROADS_RAW, MC_PARCELS, MC_SLOTS as MC_SLOTS_BASE, MC_NODES as MC_NODES_REF, type McRoad, type McSlot } from "./michaelCityMap";
import { rnd } from "./geom";

import { VILLAGE_LANDMARKS, WESTBROOK_LANDMARKS } from "@/components/world/villageLandmarks";
export { VILLAGE_LANDMARKS, WESTBROOK_LANDMARKS };
import { editorSurfaceAt } from "@/lib/editGeo";
export type MichaelDistrict =
  | "Airport District" | "Stadium District" | "University District"
  | "Civic District" | "Legal District" | "Island District"
  | "Nightlife District" | "Residential District" | "Commercial District"
  | "Healthcare District" | "Security District" | "Market District"
  | "Entertainment District" | "Transport District" | "Port District"
  | "Beachfront District" | "Harbour District" | "Village District";

export type MichaelModel =
  | "airport" | "polling" | "market_square" | "market_part" | "stadium" | "seaport" | "beach" | "island" | "roundabout" | "estates" | "residential" | "park"
  | "campus" | "campus_part" | "high_court" | "club" | "lounge" | "bar" | "nightlife" | "casino" | "cinema"
  | "government" | "city_hall" | "court" | "hospital" | "pharmacy" | "police_station" | "police_outpost" | "efcc"
  | "market" | "food_stalls" | "black_market" | "retail" | "boutique" | "dealership" | "grocery" | "convenience"
  | "carpark" | "transit" | "train" | "busstop" | "gas" | "office" | "employment" | "job_board" | "license" | "gym" | "auction" | "apartments";

export type MichaelLandmark = {
  slug: string; name: string; district: MichaelDistrict;
  /** Centre of the plot in map percent. */
  x: number; y: number;
  icon: string;
  kind: "landmark" | "terminal" | "residential" | "recreation";
  model: MichaelModel;
  /** Plot size in map percent (kept for the 2D map). */
  footprint: [number, number];
  /** Building height in metres. */
  height: number;
  /** World frame of the plot: centre, size along local axes, door side and yaw. */
  cx: number; cz: number; slotW: number; slotD: number; side: "N" | "S" | "E" | "W"; yaw: number;
  /** Main building: world centre and axis aligned size (after yaw). */
  bx: number; bz: number; bw: number; bd: number;
  /** Where the player stands to use the door (outside, on the forecourt). */
  door: [number, number];
};

export type MichaelRoadKind = "highway" | "arterial" | "street" | "bridge" | "promenade";
export type MichaelRoad = { id: string; name: string; kind: MichaelRoadKind; points: [number, number][] };

/** Master-map slots plus the gym borrowed from Oasis City (free parcel 19, north-east of the roundabout). */
const MC_SLOTS: Record<string, McSlot> = {
  ...MC_SLOTS_BASE,
  ...ISLAND_SLOTS,
  ...COMPOUND_SLOTS,
  // OASIS ISLAND: the private luxury estate east of the city (the penthouse stands on its hill); the old placeholder plot is gone
  "michael-island": OASIS_SLOT,
  [OASIS_TOWER_SLUG]: OASIS_TOWER_SLOT,
  // OASIS NIGHT CLUB estate: the old club plot (parcel 10), the street that cut it off on the east and the free lot (parcel 11, where the university used to be) are ONE land now; the tower stands in its middle.
  "michael-club-party": { ...MC_SLOTS_BASE["michael-club-party"]!, cx: -48 * K, w: 88, d: 44 },
  // CITY HALL (Civic Centre): the plot now fills the whole parcel (x 105.5..167, z 173.85..249.5; the rear car park runs on to z 150) so the building, frontage plaza, fence and car park cover the old empty lots
  "michael-city-hall": { parcel: MC_SLOTS_BASE["michael-city-hall"]!.parcel, cx: 136.25, cz: 211.68, w: 61.5, d: 75.65, side: "S" },
  "michael-club-annex": { parcel: 11, cx: -25 * K, cz: -137 * K, w: 50, d: 54, side: "S" },
  // POLICE STATION: the two old police plots (parcels 24 and 25) and the street between them are one walled compound; "michael-police" is its garage.
  "michael-police-station": { parcel: 24, cx: 156.5 * K, cz: -37 * K, w: POLICE.W, d: POLICE.D, side: "S" },
  // OASIS GRAND CASINO: moved onto the reclaimed NEW CASINO land (parcel 36 stays reserved so the old yellow box is gone and nothing is rebuilt there)
  "michael-casino": { parcel: 36, cx: 281 * K, cz: 92 * K, w: CASINO.W, d: CASINO.D, side: "S" },
  // OASIS INTERNATIONAL AIRPORT: reclaimed land north of the city (parcel 4 stays reserved so the old strip of terminal is gone)
  "michael-airport": { parcel: 4, cx: -42 * K, cz: -370 * K, w: AIRPORT.W, d: AIRPORT.D, side: "S" },
  // OASIS CITY POLLING UNIT: the Civic Green strip between the northern road and the arterial (no parcel is reused)
  "michael-polling-unit": { parcel: -1, cx: 18 * K, cz: -216 * K, w: POLLING.W, d: POLLING.D, side: "S" },
  // OASIS CITY MARKET SQUARE: the old plot (parcel 37 stays reserved) grew into the free block between the northern highway and the east street; the three buildings are enterable parts
  "michael-market-square": { parcel: 37, cx: MARKET.CX, cz: MARKET.CZ, w: MARKET.W, d: MARKET.D, side: "S" },
  "michael-market-admin": { parcel: -1, cx: MARKET.CX + MARKET_BLDG.admin[0], cz: MARKET.CZ + MARKET_BLDG.admin[1], w: MARKET_BLDG.admin[2], d: MARKET_BLDG.admin[3], side: "S" },
  "michael-market-mall": { parcel: -1, cx: MARKET.CX + MARKET_BLDG.mall[0], cz: MARKET.CZ + MARKET_BLDG.mall[1], w: MARKET_BLDG.mall[2], d: MARKET_BLDG.mall[3], side: "S" },
  "michael-market-food": { parcel: -1, cx: MARKET.CX + MARKET_BLDG.food[0], cz: MARKET.CZ + MARKET_BLDG.food[1], w: MARKET_BLDG.food[2], d: MARKET_BLDG.food[3], side: "S" },
  "michael-police": { parcel: 25, cx: 137 * K, cz: -53 * K, w: 15, d: 12, side: "S" },
  // Oasis City Stadium: moved onto the open lawn west of the old ring road (the old site is parkland now)
  "michael-stadium": { parcel: -1, cx: 60 * K, cz: -144 * K, w: STAD.SLOT_W, d: STAD.SLOT_D, side: "S" },
  // Stadium car park: the pocket south of the stadium road, clear of the roundabout arc (about 6 m of grass on every side)
  "michael-central-carpark": { parcel: 19, cx: 38 * K, cz: -91 * K, w: 40, d: 18, side: "N" },
  // Hospital: moved off the roundabout onto the squared-off block on the old stadium lawn (north-east); its old parcel (22) now gets ordinary city buildings
  "michael-hospital": { parcel: -1, cx: 150 * K, cz: -172.5 * K, w: 58, d: 60, side: "S" },
  // Harbour Heights: reclaimed land south-west of the seaport
  "michael-auction-house": { parcel: -1, cx: -174 * K, cz: 184 * K, w: 52, d: 28, side: "S" },
  "michael-apartments": { parcel: -1, cx: -108 * K, cz: 227 * K, w: 38, d: 28, side: "N" },
  // The Estates now own the whole west strip (old estate + old residential land): 4 columns x 5 rows of rental houses
  // The Estates: gated compound on its own land west of the city (fence x -480..-312, z -62..72)
  "michael-estates": { parcel: -1, cx: -396 + EST_SX, cz: 5, w: 168, d: 134, side: "S" },
  "michael-estate-visitors-n": { parcel: -1, cx: -336 + EST_SX, cz: -24, w: 40, d: 26, side: "S" },
  "michael-estate-visitors-s": { parcel: -1, cx: -336 + EST_SX, cz: 34, w: 40, d: 26, side: "N" },
  // Residential Area (starter homes) moved to new land in Harbour Heights
  "michael-residential-area": { parcel: -1, cx: -93 * K, cz: 186 * K, w: 74, d: 44, side: "S" },
};

/**
 * The traced road centre-lines have only a handful of vertices, so bends and the roundabout ring
 * show as straight facets. Corner-cutting (Chaikin) rounds every interior bend while the end points
 * (the junctions) stay exactly where the map puts them.
 */
function smoothPts(pts: [number, number][], iters = 4): [number, number][] {
  let p = pts;
  if (p.length < 3) return p;
  // nearly straight roads become dead straight (the traced centre-lines wobble by a metre or two)
  const a = p[0]!, b = p[p.length - 1]!, cl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let dev = 0;
  for (const q of p) dev = Math.max(dev, Math.abs((q[0] - a[0]) * (b[1] - a[1]) - (q[1] - a[1]) * (b[0] - a[0])) / cl);
  if (dev < 2.4) return [a, b];
  for (let k = 0; k < iters; k++) {
    const q: [number, number][] = [p[0]!], last = p.length - 2;
    for (let i = 0; i <= last; i++) {
      const a = p[i]!, b = p[i + 1]!;
      if (i > 0) q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
      if (i < last) q.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    q.push(p[p.length - 1]!);
    p = q;
  }
  return p;
}
/** The roundabout ring was a few straight facets; rebuild its roads as true circular arcs (the map is slightly stretched in z). */
const RB_CENTER: [number, number] = [(808 / 15.36 - 50) * MC.W * MC.S / 100, (431 / 10.24 - 50) * MC.H * MC.S * MC.ZS / 100];
const RB_STRETCH = 1.129, RB_RING_R = 23.2;
const ell = (q: [number, number]) => Math.hypot(q[0] - RB_CENTER[0], (q[1] - RB_CENTER[1]) / RB_STRETCH);
function ringArc(pts: [number, number][]): [number, number][] | null {
  const ds = pts.map(ell);
  if (Math.min(...ds) < 19.5 || Math.max(...ds) > 26.6) return null;
  const ang = (q: [number, number]) => Math.atan2((q[1] - RB_CENTER[1]) / RB_STRETCH, q[0] - RB_CENTER[0]);
  let sweep = 0;
  for (let i = 1; i < pts.length; i++) { let d = ang(pts[i]!) - ang(pts[i - 1]!); while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; sweep += d; }
  if (Math.abs(sweep) < 0.05 || Math.abs(sweep) > Math.PI * 1.2) return null;
  const a0 = ang(pts[0]!), r0 = ds[0]!, r1 = ds[ds.length - 1]!, n = Math.max(6, Math.ceil(Math.abs(sweep) / (Math.PI / 30)));
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, th = a0 + sweep * t, r = RB_RING_R + (r0 - RB_RING_R) * Math.pow(1 - t, 4) + (r1 - RB_RING_R) * Math.pow(t, 4);
    out.push([RB_CENTER[0] + Math.cos(th) * r, RB_CENTER[1] + Math.sin(th) * r * RB_STRETCH]);
  }
  out[0] = pts[0]!; out[n] = pts[pts.length - 1]!;
  return out;
}
type P2 = [number, number];
const S = (x: number, z: number): P2 => [x * K, z * K];                                   // stretched city
const U = (x: number, z: number): P2 => [x + shiftOf([-410, 205])[0], z + shiftOf([-410, 205])[1]];   // University block (rigid)
const G = (x: number, z: number): P2 => [x + shiftOf([-134.7, 405])[0], z + shiftOf([-134.7, 405])[1]];   // Government House block
const C = (x: number, z: number): P2 => [x + shiftOf([260, -172])[0], z + shiftOf([260, -172])[1]];   // High Court block
const E = (x: number, z: number): P2 => [x + EST_SX, z];                                  // Estates block
/** Harbour Heights road network: a spur from the seaport coast road (node 200) into the reclaimed land. */
const HH_NODES: [number, number][] = [
  S(-134.7, 205), S(-203, 205), S(-90, 205), S(-134.7, 239),
  // Estates grid junctions (N0+4..), inside the gated compound
  E(-441.8, -37), E(-399.4, -37), E(-441.8, 37), E(-399.4, 37), E(-374, 37), E(-374, 5),
  // Residential Area street (N0+10..)
  S(-134.7, 186), S(-60, 186), S(-60, 205),
  E(-374, -37),
  // University gate + drive end, Government gate + drive end
  U(-296, 205), U(-435, 205), G(-134.7, 326), G(-134.7, 347),
  // University campus network (rigid block): front road, middle avenue, fountain circle, academic avenue, west spine, rear road
  U(-320, 205), U(-320, 109), U(-398, 205), U(-398, 109), U(-398, 443), U(-454, 224), U(-473, 205), U(-454, 186), U(-454, 443), U(-454, 111), U(-516, 443), U(-516, 205), U(-516, 111), U(-300, 443),
  // High Court gate (N0+32): the compound drive starts here
  C(214, -172),
];
const ISL_NODES: [number, number][] = [ISLAND_BRIDGES.mountain.to, ISLAND_LAND_ROADS.mountain[2]!, ISLAND_BRIDGES.volcano.to, ISLAND_LAND_ROADS.volcano[2]!, ...OASIS_NODES];
export const MC_NODES: [number, number][] = [...MC_NODES_REF, ...HH_NODES, ...ISL_NODES, ...VIL_NODES];
const N0 = MC_NODES_REF.length;
const IN0 = N0 + HH_NODES.length;
const [CUG, CUI, CGG, CGI] = [N0 + 14, N0 + 15, N0 + 16, N0 + 17];
const [EN1, EN2, ES1, ES2, ESE, EE1, RN0, RSE, RSS, ENE] = [N0 + 4, N0 + 5, N0 + 6, N0 + 7, N0 + 8, N0 + 9, N0 + 10, N0 + 11, N0 + 12, N0 + 13];
const ARC = (a0: number, a1: number): [number, number][] => { const n = 6, o: [number, number][] = []; for (let i = 0; i <= n; i++) { const t = (a0 + (a1 - a0) * i / n) * Math.PI / 180; o.push(U(-454 + Math.cos(t) * 19, 205 + Math.sin(t) * 19)); } return o; };
type RawRoad = [number, number, McRoad["kind"], number, [number, number][]];
const HH_ROADS: McRoad[] = ([
  [200, RN0, "arterial", 8, [S(-134.7, 166.8), S(-134.7, 186)]],
  [RN0, N0, "arterial", 8, [S(-134.7, 186), S(-134.7, 205)]],
  [N0, N0 + 1, "arterial", 8, [S(-134.7, 205), S(-170, 205), S(-203, 205)]],
  [N0, N0 + 2, "arterial", 8, [S(-134.7, 205), S(-112, 205), S(-90, 205)]],
  [N0, N0 + 3, "street", 6.4, [S(-134.7, 205), S(-134.7, 239)]],
  // Residential street, dead straight, looping back to the harbour arterial
  [RN0, RSE, "street", 6.4, [S(-134.7, 186), S(-60, 186)]],
  [RSE, RSS, "street", 6.4, [S(-60, 186), S(-60, 205)]],
  [RSS, N0 + 2, "street", 6.4, [S(-60, 205), S(-90, 205)]],
  // Estates: the arterial runs west across the causeway, through the gate, then the private grid
  [133, EE1, "arterial", 8, [S(-106, 5), [-210 * K, 5], [-312 + EST_SX, 5], E(-374, 5)]],
  [EE1, ENE, "street", 6.4, [E(-374, 5), E(-374, -37)]],
  [EE1, ESE, "street", 6.4, [E(-374, 5), E(-374, 37)]],
  [ENE, EN2, "street", 6.4, [E(-374, -37), E(-399.4, -37)]],
  [ESE, ES2, "street", 6.4, [E(-374, 37), E(-399.4, 37)]],
  [EN1, EN2, "street", 6.4, [E(-441.8, -37), E(-399.4, -37)]],
  [ES1, ES2, "street", 6.4, [E(-441.8, 37), E(-399.4, 37)]],
  [EN1, ES1, "street", 6.4, [E(-441.8, -37), E(-441.8, 37)]],
  [EN2, ES2, "street", 6.4, [E(-399.4, -37), E(-399.4, 37)]],
  // University (west causeway, gate, drive) and Government House (south causeway, gate, drive)
  [N0 + 1, CUG, "arterial", 8, [S(-203, 205), U(-296, 205)]],
  [CUG, N0 + 18, "arterial", 8, [U(-296, 205), U(-320, 205)]],
  [N0 + 18, N0 + 20, "arterial", 8, [U(-320, 205), U(-398, 205)]],
  [N0 + 20, CUI, "arterial", 8, [U(-398, 205), U(-435, 205)]],
  [N0 + 18, N0 + 19, "street", 7, [U(-320, 205), U(-320, 109)]],
  [N0 + 20, N0 + 21, "street", 8, [U(-398, 205), U(-398, 109)]],
  [N0 + 20, N0 + 22, "street", 8, [U(-398, 205), U(-398, 443)]],
  [CUI, N0 + 23, "street", 8, ARC(0, 90)], [N0 + 23, N0 + 24, "street", 8, ARC(90, 180)], [N0 + 24, N0 + 25, "street", 8, ARC(180, 270)], [N0 + 25, CUI, "street", 8, ARC(270, 360)],
  [N0 + 23, N0 + 26, "street", 8, [U(-454, 224), U(-454, 443)]],
  [N0 + 25, N0 + 27, "street", 8, [U(-454, 186), U(-454, 111)]],
  [N0 + 22, N0 + 26, "street", 8, [U(-398, 443), U(-454, 443)]],
  [N0 + 26, N0 + 28, "street", 8, [U(-454, 443), U(-516, 443)]],
  [N0 + 22, N0 + 31, "street", 8, [U(-398, 443), U(-300, 443)]],
  [N0 + 28, N0 + 29, "street", 8, [U(-516, 443), U(-516, 205)]],
  [N0 + 29, N0 + 30, "street", 8, [U(-516, 205), U(-516, 111)]],
  [28, N0 + 32, "street", 7, [S(192, -166), C(214, -172)]],
  [N0 + 3, CGG, "arterial", 8, [S(-134.7, 239), G(-134.7, 326)]],
  [CGG, CGI, "street", 6.4, [G(-134.7, 326), G(-134.7, 347)]],
] as RawRoad[]).map((r, i) => ({ id: "hh-road-" + i, a: r[0], b: r[1], kind: r[2], w: r[3], pts: r[4] }));
/** Old winding streets that crossed the Estates land are removed; the ones that led in from outside are re-attached to the new straight grid. */
/* 37, 41, 49, 53: the small north-south street at x~66 that cut the lawn the new Stadium stands on; 16: the inner access loop of the old stadium site. */
const OLD_REMOVED = new Set([16, 37, 41, 49, 53, 101, 176, 177, 136, 150, 114, 116, 117, 121, 124, 128, 132, 133, 135, 137, 139, 143, 158, 161, 169, 171, 173, 174, 236, 239, 88]);   // 88 = the short street between the two old police plots: it is the merged police compound's own yard now
/** Hospital lawn loop: x 110..190, z -212..-133, corners rounded with radius SQ_R. */
const NR_Z = -276;   // stadium road (north side of the stadium plot)
const SQ_X0 = 165, SQ_X1 = 285, SQ_Z0 = -318, SQ_Z1 = -199.5, SQ_R = 16;
function sqArc(vx: number, vz: number, sx: number, sz: number) {
  // points on the rounded corner from t=a (end of the horizontal edge, t=0) to t=b (end of the vertical edge, t=1)
  return (a: number, b: number): [number, number][] => {
    const n = Math.max(1, Math.round(Math.abs(b - a) * 10)), out: [number, number][] = [];
    for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n, th = (1 - t) * Math.PI / 2; out.push([vx + sx * SQ_R - sx * SQ_R * Math.cos(th), vz + sz * SQ_R - sz * SQ_R * Math.sin(th)]); }
    return out;
  };
}
const SQ_ARC = { nw: sqArc(SQ_X0, SQ_Z0, 1, 1), ne: sqArc(SQ_X1, SQ_Z0, -1, 1), se: sqArc(SQ_X1, SQ_Z1, -1, -1), sw: sqArc(SQ_X0, SQ_Z1, 1, -1) };
const OLD_REWIRED: Record<number, Partial<McRoad>> = {
  // North-east lawn loop (hospital site): the old curving loop squared off with rounded corners (radius SQ_R). Corner junctions sit at the middle of each rounded corner.
  11: { a: 10, b: 12, pts: [...SQ_ARC.nw(.5, 0), [225, SQ_Z0]] },
  14: { a: 12, b: 15, pts: [[225, SQ_Z0], ...SQ_ARC.ne(0, .5)] },
  17: { a: 19, b: 15, pts: [[SQ_X1, -264], ...SQ_ARC.ne(1, .5)] },
  27: { a: 19, b: 28, pts: [[SQ_X1, -264], [SQ_X1, -249]] },
  38: { a: 38, b: 28, pts: [[SQ_X1, -237], [SQ_X1, -249]] },
  40: { a: 40, b: 38, pts: [...SQ_ARC.se(.5, 1), [SQ_X1, -237]] },
  46: { a: 40, b: 46, pts: [SQ_ARC.se(.5, .5)[0]!, [294, -205.5], [303.8, -194.2], [306, -180]] },   // links the loop's south-east corner to the road network on the right
  58: { a: 59, b: 34, pts: [[183, -157.5], [181.5, -174], [177, -190.5], SQ_ARC.sw(.5, .5)[0]!] },   // joins the south road to the loop's south-west corner
  43: { a: 34, b: 40, pts: [...SQ_ARC.sw(.5, 0), ...SQ_ARC.se(0, .5)] },
  18: { a: 10, b: 20, pts: [...SQ_ARC.nw(.5, 1), [SQ_X0, NR_Z]] },
  33: { a: 20, b: 34, pts: [[SQ_X0, NR_Z], ...SQ_ARC.sw(1, .5)] },
  // Stadium road moved 14 m north so the Stadium has a real yard on every side (its ends stay on the same junctions)
  26: { a: 32, b: 23, pts: [[97.6, NR_Z + 2], [96.8, -294.3]] },
  29: { pts: [[4.8, NR_Z + 1.3], [16.2, NR_Z + 3.3]] },
  30: { pts: [[4.8, NR_Z + 1.3], [-21, NR_Z + 2.5], [-45, -264], [-76.9, -254.9]] },
  31: { pts: [[97.6, NR_Z + 2], [16.2, NR_Z + 3.3]] },
  32: { pts: [[107.7, NR_Z + .7], [SQ_X0, NR_Z]] },
  35: { pts: [[107.7, NR_Z + .7], [97.6, NR_Z + 2]] },
  36: { pts: [[4.8, NR_Z + 1.3], [4.7, -209.5]] },
  39: { pts: [[16, -209.5], [16.2, NR_Z + 3.3]] },
};
/** Junctions of that loop moved onto the square (roads ending on them follow). */
const SQ_MOVES: [number, [number, number]][] = [[12, [225, SQ_Z0]], [15, SQ_ARC.ne(.5, .5)[0]!], [19, [SQ_X1, -264]], [28, [SQ_X1, -249]], [38, [SQ_X1, -237]], [40, SQ_ARC.se(.5, .5)[0]!], [34, SQ_ARC.sw(.5, .5)[0]!], [10, SQ_ARC.nw(.5, .5)[0]!], [20, [SQ_X0, NR_Z]], [30, [4.8, NR_Z + 1.3]], [31, [16.2, NR_Z + 3.3]], [32, [97.6, NR_Z + 2]], [33, [107.7, NR_Z + .7]]];
const SQ_IDS = new Set(["mc-road-11", "mc-road-14", "mc-road-17", "mc-road-40", "mc-road-43", "mc-road-18", "mc-road-33"]);
/** Roundabout ring: junction nodes sit on the ring ellipse, and every ring piece is the same width. */
const RB_NODES = [69, 76, 99, 104, 114, 121, 116, 101, 98, 92, 86, 74];
const RB_ROADS = new Set([84, 85, 86, 94, 99, 100, 102, 105, 111, 112, 115, 116]);   // indices in the list before retiring
/** Inner dead-end stubs of the roundabout (they ran into the lawn). Admin pin / fix keys keep the ORIGINAL index (see roadKey). */
const RETIRED = new Set([15, 18, 33, 42, 46, 48, 49, 56, 104, 108, 210, 248]);   // 48 + 49: the diagonal road and the triangle arc south-east of the hospital loop (removed at the owner's request)
   // 18 and 42: dead-end stubs at the hospital loop's west corners (they made signal junctions with a leg that leads nowhere)
   // 15 and 210: the loop's old inner diagonal and spur, now inside the hospital lawn
   // 56: the short arterial between the Oasis Night Club plot and the free lot south of it, closed so both form ONE site (forecourt, drop-off and parking)
const RETIRED_SORTED = [...RETIRED].sort((a, b) => a - b);
/** Stable storage key of road i: the index it had before retired roads were dropped. */
export const roadKey = (i: number) => { let k = i; for (const r of RETIRED_SORTED) if (r <= k) k++; return k; };
/** Bridges and island roads: Summit Island (east) and Ember Island (south-east). */
const ISL_ROADS: McRoad[] = ([
  [95, IN0, "bridge", 9, ISLAND_BRIDGES.mountain.pts],
  [IN0, IN0 + 1, "street", 8, ISLAND_LAND_ROADS.mountain],
  [197, IN0 + 2, "bridge", 9, ISLAND_BRIDGES.volcano.pts],
  [IN0 + 2, IN0 + 3, "street", 8, ISLAND_LAND_ROADS.volcano],
  // OASIS ISLAND: the long bridge from the city's south-east coast (node 197) to the gate, then the estate roads (ids start with "oasis-": drawn by oasisIslandGeo.ts, which follows the hill)
  [197, IN0 + 4, "bridge", 9, OASIS_BRIDGE],
  ...OASIS_LINKS.map(l => [IN0 + 4 + l.a, IN0 + 4 + l.b, l.kind, l.w, l.pts] as RawRoad),
] as RawRoad[]).map((r, i) => ({ id: i >= 5 ? "oasis-road-" + i : i === 4 ? "oasis-bridge" : "isl-road-" + i, a: r[0], b: r[1], kind: r[2], w: r[3], pts: r[4] }));
// Oasis City Village: the long bridge from the northern coast node (1) and the dusty village road network
const VN0 = IN0 + ISL_NODES.length;
const VIL_MC_ROADS: McRoad[] = VIL_ROADS.map((r, i) => ({ id: r[2] === "bridge" ? "vil-bridge" : "vil-road-" + i, a: r[0] < 0 ? 1 : VN0 + r[0], b: VN0 + r[1], kind: r[2], w: r[3], pts: r[4] }));
const MC_ROADS_BASE: McRoad[] = MC_ROADS_RAW.flatMap((r, i) => OLD_REMOVED.has(i) ? [] : [OLD_REWIRED[i] ? { ...r, ...OLD_REWIRED[i] } as McRoad : r]);
const RB_SNAP = new Map<number, [number, number]>();
for (const n of RB_NODES) {
  const q = MC_NODES[n]!, an = Math.atan2((q[1] - RB_CENTER[1]) / RB_STRETCH, q[0] - RB_CENTER[0]);
  RB_SNAP.set(n, [RB_CENTER[0] + Math.cos(an) * RB_RING_R, RB_CENTER[1] + Math.sin(an) * RB_RING_R * RB_STRETCH]);
}
for (const [n, q] of SQ_MOVES) RB_SNAP.set(n, q);
const RB_OLD = new Map<number, [number, number]>([...RB_SNAP.keys()].map(n => [n, [...MC_NODES[n]!] as [number, number]]));
for (const [n, q] of RB_SNAP) MC_NODES[n] = q;
const near1 = (p: [number, number], q: [number, number]) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.6;
export const MC_ROADS: McRoad[] = [...MC_ROADS_BASE, ...HH_ROADS, ...ISL_ROADS, ...VIL_MC_ROADS].flatMap((r0, i) => {
  if (RETIRED.has(i)) return [];
  let r = r0;
  // re-attach road ends to the snapped roundabout junctions
  const pts = r.pts.map(p => [...p] as [number, number]);
  const sa = RB_SNAP.get(r.a), sb = RB_SNAP.get(r.b);
  if (sa && near1(pts[0]!, RB_OLD.get(r.a)!)) pts[0] = sa;
  if (sb && near1(pts[pts.length - 1]!, RB_OLD.get(r.b)!)) pts[pts.length - 1] = sb;
  r = { ...r, pts };
  if (RB_ROADS.has(i)) r = { ...r, kind: "arterial", w: 9 };
  return [{ ...r, pts: SQ_IDS.has(r.id) ? r.pts : ringArc(r.pts) ?? smoothPts(r.pts) }];
});
// Oasis Mainland road network (causeways, highways, ring road): extra nodes joined to the city's graph so rides, GPS and routes can cross.
const REG_N0 = MC_NODES.length;
for (const p of REG_NET.nodes) MC_NODES.push([p[0], p[1]]);
// only nodes of the biggest connected piece of the road network can host a causeway (leftover stubs would strand the route)
const USED_NODES = (() => {
  const adj = new Map<number, number[]>(); for (const r of MC_ROADS) { (adj.get(r.a) ?? adj.set(r.a, []).get(r.a)!).push(r.b); (adj.get(r.b) ?? adj.set(r.b, []).get(r.b)!).push(r.a); }
  const seen = new Set<number>(); let best: number[] = [];
  for (const n of adj.keys()) { if (seen.has(n)) continue; const comp = [n], st = [n]; seen.add(n); while (st.length) { const u = st.pop()!; for (const v of adj.get(u) ?? []) if (!seen.has(v)) { seen.add(v); comp.push(v); st.push(v); } } if (comp.length > best.length) best = comp; }
  return new Set(best);
})();
const nearCityNode = (p: [number, number]) => { let b = 0, bd = 1e18; for (let i = 0; i < REG_N0; i++) { if (!USED_NODES.has(i)) continue; const q = MC_NODES[i]!, d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; b = i; } } return b; };
// EASTFIELD OASIS CITY: the connected road network of the city, copied at EF.S times the spacing on the east mainland (same widths and kinds, drawn by the same code),
// plus a link road from Eastfield town. Buildings follow in later steps.
const EF_NODE = new Map<number, number>();
const efNode = (i: number) => { let n = EF_NODE.get(i); if (n === undefined) { n = MC_NODES.length; EF_NODE.set(i, n); MC_NODES.push(efPt(MC_NODES[i]!)); } return n; };
{
  const copies: McRoad[] = MC_ROADS.filter(r => EF_ROAD_IDS.has(r.id)).map(r => ({ id: "ef-" + r.id, a: efNode(r.a), b: efNode(r.b), kind: r.kind, w: r.w, pts: r.pts.map(p => efPt(p as [number, number]) as [number, number]) }));
  const town = MC_NODES[REG_N0 + 6]!; let west = [...EF_NODE.values()][0]!;
  for (const n of EF_NODE.values()) if (MC_NODES[n]![0] < MC_NODES[west]![0] || (MC_NODES[n]![0] === MC_NODES[west]![0] && Math.abs(MC_NODES[n]![1] - town[1]) < Math.abs(MC_NODES[west]![1] - town[1]))) west = n;
  const wp = MC_NODES[west]!;
  copies.push({ id: "ef-link", a: REG_N0 + 6, b: west, kind: "arterial", w: 8.4, pts: [[town[0], town[1]], [(town[0] + wp[0]) / 2, (town[1] + wp[1]) / 2], [wp[0], wp[1]]] });
  MC_ROADS.push(...copies);
}
const REG_ROAD_BASE = 100000;
const REG_EDGES = REG_NET.edges.map(e => {
  const a = e.a < 0 ? nearCityNode(e.pts[0]!) : REG_N0 + e.a, b = e.b < 0 ? nearCityNode(e.pts[e.pts.length - 1]!) : REG_N0 + e.b;
  const pts = e.pts.map(q => [q[0], q[1]] as [number, number]);
  const na = MC_NODES[a]!, nb = MC_NODES[b]!;   // make the drivable line start and end exactly on its graph nodes
  if (Math.hypot(na[0] - pts[0]![0], na[1] - pts[0]![1]) > 1) pts.unshift([na[0], na[1]]);
  if (Math.hypot(nb[0] - pts[pts.length - 1]![0], nb[1] - pts[pts.length - 1]![1]) > 1) pts.push([nb[0], nb[1]]);
  return { a, b, pts };
});
const MX = MC.W * MC.S / 100, MZ = MC.H * MC.S * MC.ZS / 100;
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
export function michaelWorldPoint(x: number, y: number): [number, number] { return [(x - 50) * MX, (y - 50) * MZ]; }
export function michaelMapPoint(x: number, z: number): [number, number] { return [clamp(50 + x / MX, -90, 330), clamp(50 + z / MZ, -200, 190)]; }
/** World size of the whole map. */
export const MICHAEL_WORLD = { w: MC.W * MC.S, d: MC.H * MC.S * MC.ZS };

export const MICHAEL_CITY = {
  id: "michael_city",
  name: "OASIS CITY",
  tagline: "Live • Work • Play • Thrive",
  bounds: { minX: 0, minY: 0, maxX: 100, maxY: 100 },
  /** Map percent of the roundabout centre (px 808,431 on the master map). */
  roundabout: { x: 808 / 15.36, y: 431 / 10.24, radius: 25 },
  island: { center: [150 / 15.36, 290 / 10.24] as [number, number], radius: [7, 8] as [number, number] },
} as const;

// -------------------------------------------------------------------------------------------------
// Terrain grid (0 water, 1 grass, 2 sand, 3 bridge/pier deck)
// -------------------------------------------------------------------------------------------------
let gridCache: Uint8Array | null = null;
export function michaelGrid(): Uint8Array {
  if (gridCache) return gridCache;
  const out = new Uint8Array(MC_GRID.cols * MC_GRID.rows);
  let k = 0;
  for (const run of MC_GRID.rle.split(",")) {
    const v = Number(run[0]), n = Number(run.slice(1));
    out.fill(v, k, k + n); k += n;
  }
  // Harbour Heights: reclaimed land (rounded rectangle with a sand beach edge) south-west of the seaport
  const R = { x0: -212 * K, x1: -80 * K, z0: 168 * K, z1: 248 * K, r: 16 };
  for (let r = 0; r < MC_GRID.rows; r++) for (let c = 0; c < MC_GRID.cols; c++) {
    const wx = ((c + .5) * MC_GRID.cell - MC.CX) * MC.S, wz = ((r + .5) * MC_GRID.cell - MC.CY) * MC.S * MC.ZS;
    const qx = Math.abs(wx - (R.x0 + R.x1) / 2) - ((R.x1 - R.x0) / 2 - R.r), qz = Math.abs(wz - (R.z0 + R.z1) / 2) - ((R.z1 - R.z0) / 2 - R.r);
    const d = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - R.r;
    const i = r * MC_GRID.cols + c;
    if (d < -4) { if (out[i] !== 3) out[i] = 1; } else if (d < 1.5 && out[i] === 0) out[i] = 2;
    // Estates (flat rectangle over the old winding west strip) and the new Residential Area patch
    for (const P of [{ x0: -207 * K, x1: -104 * K, z0: -46 * K, z1: 46 * K, r: 8 }, { x0: -131 * K, x1: -56 * K, z0: 164 * K, z1: 208 * K, r: 6 }, ESTATE_CAUSEWAY, ...COMPOUND_STAMPS]) {
      const px = Math.abs(wx - (P.x0 + P.x1) / 2) - ((P.x1 - P.x0) / 2 - P.r), pz = Math.abs(wz - (P.z0 + P.z1) / 2) - ((P.z1 - P.z0) / 2 - P.r);
      const dd = Math.hypot(Math.max(px, 0), Math.max(pz, 0)) + Math.min(Math.max(px, pz), 0) - P.r;
      if (dd < -2) { if (out[i] !== 3) out[i] = 1; } else if (dd < 1.5 && out[i] === 0) out[i] = 2;
    }
  }
  gridCache = out;
  return out;
}
REG_HOOK.borderWater = (x, z) => { const c = Math.max(0, Math.min(MC_GRID.cols - 1, Math.floor((x / MC.S + MC.CX) / MC_GRID.cell))), r = Math.max(0, Math.min(MC_GRID.rows - 1, Math.floor((z / (MC.S * MC.ZS) + MC.CY) / MC_GRID.cell))); return michaelGrid()[r * MC_GRID.cols + c] === 0; };
/** Land that belongs to the master grid or to a hand-built satellite (islands, estates, compounds, village), i.e. anything except the open mainland. */
export function michaelClaimedLand(x: number, z: number): boolean {
  const px = x / MC.S + MC.CX, py = z / (MC.S * MC.ZS) + MC.CY;
  const c = Math.floor(px / MC_GRID.cell), r = Math.floor(py / MC_GRID.cell);
  if (c >= 0 && r >= 0 && c < MC_GRID.cols && r < MC_GRID.rows) return true;
  return !!(islandTerrain(x, z) || oasisTerrain(x, z) || estateTerrain(x, z) || compoundTerrain(x, z) || villageTerrain(x, z));
}
REG_HOOK.claimed = michaelClaimedLand;
/** Terrain class under a world point. */
export function michaelTerrain(x: number, z: number): number {
  const px = x / MC.S + MC.CX, py = z / (MC.S * MC.ZS) + MC.CY;
  const c = Math.floor(px / MC_GRID.cell), r = Math.floor(py / MC_GRID.cell);
  if (c < 0 || r < 0 || c >= MC_GRID.cols || r >= MC_GRID.rows) return islandTerrain(x, z) || oasisTerrain(x, z) || estateTerrain(x, z) || compoundTerrain(x, z) || villageTerrain(x, z) || regionTerrain(x, z);
  return michaelGrid()[r * MC_GRID.cols + c] ?? 0;
}

// -------------------------------------------------------------------------------------------------
// Landmarks
// -------------------------------------------------------------------------------------------------
type Meta = { name: string; district: MichaelDistrict; icon: string; kind: MichaelLandmark["kind"]; model: MichaelModel; height: number; pw: number; pd: number };
const M = (name: string, district: MichaelDistrict, icon: string, kind: MichaelLandmark["kind"], model: MichaelModel, height: number, pw: number, pd: number): Meta => ({ name, district, icon, kind, model, height, pw, pd });
/** Preferred building footprint (pw x pd) is clamped to the plot; plots keep a forecourt in front of the door. */
const META: Record<string, Meta> = {
  "michael-airport": M("Oasis International Airport", "Airport District", "airport", "terminal", "airport", 12, 44, 12),
  "michael-polling-unit": M("Polling Unit", "Civic District", "civic", "landmark", "polling", 6, 32, 8),
  "michael-stadium": M("Stadium", "Stadium District", "stadium", "landmark", "stadium", 16, 62, 58),
  "michael-island": M(OASIS_NAME, "Island District", "island", "recreation", "island", 4, 36, 86),
  [OASIS_TOWER_SLUG]: M(OASIS_TOWER_NAME, "Island District", "island", "recreation", "island", 6, 11, 11),
  "michael-club-party": M("Club Party", "Nightlife District", "club", "landmark", "club", 10, 22, 26),
  "michael-lounge": M("Lounge", "Nightlife District", "lounge", "landmark", "lounge", 6, 14, 13),
  "michael-bar": M("Bar", "Nightlife District", "bar", "landmark", "bar", 5, 13, 11),
  "michael-university": M("University Campus", "University District", "university", "landmark", "campus", 14, 40, 42),
  "michael-government": M("Government Building", "Civic District", "government", "landmark", "government", 21, 82, 28),
  "michael-high-court": M("High Court", "Legal District", "court", "landmark", "high_court", 14, 40, 42),
  "michael-social-grounds": M("Social Grounds", "Beachfront District", "park", "recreation", "park", 3, 18, 21),
  "michael-estates": M("Estates", "Residential District", "house", "residential", "estates", 7, 18, 8),
  "michael-residential-area": M("Residential Area", "Residential District", "house", "residential", "residential", 7, 25, 19),
  "michael-retail-shops": M("Retail Shops", "Commercial District", "shop", "landmark", "retail", 8, 20, 36),
  "michael-boutique": M("Boutique", "Commercial District", "boutique", "landmark", "boutique", 6, 22, 12),
  "michael-car-dealership": M("Car Dealership", "Commercial District", "car", "landmark", "dealership", 6, 22, 11),
  "michael-city-roundabout": M("City Roundabout", "Commercial District", "roundabout", "landmark", "roundabout", 20, 30, 36),
  "michael-hospital": M("Hospital", "Healthcare District", "hospital", "landmark", "hospital", 18.8, 37, 33),
  "michael-pharmacy": M("Pharmacy", "Healthcare District", "pharmacy", "landmark", "pharmacy", 5, 15, 14),
  "michael-police-station": M("Police Station", "Security District", "police", "landmark", "police_station", 9, 15, 26),
  "michael-police": M("Police", "Security District", "police", "landmark", "police_outpost", 5, 14, 14),
  "michael-efcc-office": M("EFCC Office", "Security District", "efcc", "landmark", "efcc", 14, 14, 28),
  "michael-groceries-stores": M("Groceries Stores", "Commercial District", "grocery", "landmark", "grocery", 6, 36, 14),
  "michael-market-square": M("Market Square", "Market District", "market", "landmark", "market_square", 8, 40, 20),
  "michael-market-admin": M("Market Administration", "Market District", "office", "landmark", "market_part", 8, 16, 10),
  "michael-market-mall": M("Shopping Mall", "Market District", "retail", "landmark", "market_part", 9, 16, 14),
  "michael-market-food": M("Food Court", "Market District", "food", "landmark", "market_part", 5, 11, 9),
  "michael-food-stalls": M("Food Stalls", "Market District", "food", "landmark", "food_stalls", 3, 16, 50),
  "michael-transit-hub": M("Transit Hub", "Transport District", "bus", "terminal", "transit", 9, 46, 24),
  "michael-movie-theater": M("Movie Theater", "Entertainment District", "cinema", "landmark", "cinema", 11, 20, 28),
  "michael-nightlife-venue": M("Nightlife Venue", "Entertainment District", "nightlife", "landmark", "nightlife", 11, 26, 28),
  "michael-casino": M("Oasis Grand Casino", "Entertainment District", "casino", "landmark", "casino", 19, 40, 40),
  "michael-black-market": M("Black Market", "Market District", "market", "landmark", "black_market", 3, 28, 22),
  "michael-convenience-store": M("Convenience Store", "Commercial District", "store", "landmark", "convenience", 4, 14, 11),
  "michael-seaport": M("Seaport", "Port District", "port", "landmark", "seaport", 8, 26, 18),
  "michael-train-station": M("Train Station", "Transport District", "train", "terminal", "train", 8, 22, 30),
  "michael-employment-center": M("Employment Center", "Civic District", "briefcase", "landmark", "employment", 12, 26, 24),
  "michael-job-board": M("Job Board", "Civic District", "jobs", "landmark", "job_board", 8, 26, 22),
  "michael-ccyaba-center-office": M("CCYABA Center Office", "Civic District", "office", "landmark", "office", 15, 20, 12),
  "michael-city-hall": M("City Hall", "Civic District", "government", "landmark", "city_hall", 15, 56, 36),
  "michael-license-center": M("License Center", "Civic District", "license", "landmark", "license", 8, 28, 28),
  "michael-gas-station": M("Gas Station", "Commercial District", "fuel", "landmark", "gas", 5, 24, 24),
  "michael-busstop": M("Busstop", "Transport District", "busstop", "terminal", "busstop", 3, 9, 4.5),
  "michael-estate-visitors-n": M("Estate Visitor Parking (North)", "Residential District", "car", "recreation", "carpark", 2, 36, 20),
  "michael-estate-visitors-s": M("Estate Visitor Parking (South)", "Residential District", "car", "recreation", "carpark", 2, 36, 20),
  "michael-central-carpark": M("Stadium Car Park", "Stadium District", "car", "recreation", "carpark", 2, 40, 18),
  "michael-mountain-carpark": M("Summit Island Car Park", "Beachfront District", "car", "recreation", "carpark", 2, 40, 22),
  "michael-volcano-carpark": M("Ember Island Car Park", "Beachfront District", "car", "recreation", "carpark", 2, 40, 22),
  "michael-gym": M("Gym & Fitness Centre", "Beachfront District", "dumbbell", "landmark", "gym", 8, 30, 15),
  "michael-auction-house": M("Auction House", "Harbour District", "gavel", "landmark", "auction", 11, 40, 20),
  "michael-apartments": M("Harbour Apartments", "Harbour District", "apartment", "landmark", "apartments", 30, 22, 12),
  "michael-beach": M("Beach", "Beachfront District", "beach", "recreation", "beach", 3, 120, 22),
};
/** Models that fill the whole plot instead of one building with a forecourt. */
const OPEN_PLOT = new Set<MichaelModel>(["campus", "high_court", "market", "food_stalls", "black_market", "park", "beach", "island", "estates", "residential", "roundabout", "seaport", "stadium", "airport", "polling", "market_square", "market_part", "busstop", "carpark", "police_station", "casino"]);
const YAW: Record<string, number> = { S: 0, N: Math.PI, E: Math.PI / 2, W: -Math.PI / 2 };

function frame(slug: string, slot: McSlot, meta: Meta): MichaelLandmark {
  const yaw = YAW[slot.side]!, s = Math.sin(yaw), c = Math.cos(yaw);
  const lw = slot.side === "N" || slot.side === "S" ? slot.w : slot.d, ld = slot.side === "N" || slot.side === "S" ? slot.d : slot.w;
  let bw: number, bd: number, zc: number;
  if (OPEN_PLOT.has(meta.model)) { bw = lw; bd = ld; zc = 0; }
  else if (meta.model === "hospital") { bw = lw - 2; bd = ld - 21; zc = -ld / 2 + bd / 2 + 1.5; }   // the hospital fills its plot: building to the back fence, 15 m fenced forecourt in front
  else { bw = Math.max(6, Math.min(meta.pw, lw - 3)); bd = Math.max(6, Math.min(meta.pd, ld - 6)); zc = -ld / 2 + bd / 2 + 1.5; }
  const bx = slot.cx + zc * s, bz = slot.cz + zc * c;
  const swap = slot.side === "E" || slot.side === "W";
  const zDoor = OPEN_PLOT.has(meta.model) ? ld / 2 + 2.6 : zc + bd / 2 + 3;
  const door: [number, number] = [slot.cx + zDoor * s, slot.cz + zDoor * c];
  const xPct = 50 + slot.cx / MX, yPct = 50 + slot.cz / MZ;
  return {
    slug, name: meta.name, district: meta.district, x: xPct, y: yPct, icon: meta.icon, kind: meta.kind, model: meta.model,
    footprint: [slot.w / MX, slot.d / MZ], height: meta.height,
    cx: slot.cx, cz: slot.cz, slotW: lw, slotD: ld, side: slot.side, yaw,
    bx, bz, bw: swap ? bd : bw, bd: swap ? bw : bd, door,
  };
}

/** The Estates are entered at the guarded gate, not on the compound\'s south side. */
const DOOR_AT: Record<string, [number, number]> = { "michael-market-square": [MARKET.CX + MARKET_DOORS.square[0], MARKET.CZ + MARKET_DOORS.square[1]], "michael-market-admin": [MARKET.CX + MARKET_DOORS["admin"][0], MARKET.CZ + MARKET_DOORS["admin"][1]], "michael-market-mall": [MARKET.CX + MARKET_DOORS.mall[0], MARKET.CZ + MARKET_DOORS.mall[1]], "michael-market-food": [MARKET.CX + MARKET_DOORS.food[0], MARKET.CZ + MARKET_DOORS.food[1]], "michael-polling-unit": [18 * K + POLLING_DOOR[0], -216 * K + POLLING_DOOR[1]], "michael-airport": [-42 * K + AIRPORT_DOOR[0], -370 * K + AIRPORT_DOOR[1]], "michael-casino": [281 * K + CASINO_DOOR[0], 92 * K + CASINO_DOOR[1]], "michael-police-station": [156.5 * K + POLICE_DOORS.hq[0], -37 * K + POLICE_DOORS.hq[1]], "michael-police": [156.5 * K + POLICE_DOORS.garage[0], -37 * K + POLICE_DOORS.garage[1]], "michael-island": OASIS_DOOR, [OASIS_TOWER_SLUG]: OASIS_TOWER_DOOR, "michael-stadium": [60 * K + STADIUM_DOOR[0], -144 * K + STADIUM_DOOR[1]], "michael-estates": [-306 + EST_SX, 5], "michael-government": [-134.7 * K, 397 * K], "michael-university": [-410 * K + UNI_DOORS["admin"]![1], 205 * K - UNI_DOORS["admin"]![0]], "michael-high-court": [260 * K - COURT_DOORS["main"]![1], -172 * K + COURT_DOORS["main"]![0]] };
export const MICHAEL_LANDMARKS: MichaelLandmark[] = Object.keys(META).filter(k => MC_SLOTS[k]).map(k => { const l = frame(k, MC_SLOTS[k]!, META[k]!); return DOOR_AT[k] ? { ...l, door: DOOR_AT[k]! } : l; });
/** Enterable campus buildings: separate landmarks (own slug, own door) inside the University plot. Not drawn by the city (the campus draws them). */
export const MICHAEL_UNI_PARTS: MichaelLandmark[] = UNI_PARTS.filter(p => UNI_DOORS[p.id]).map(p => {
  const [lx, lz] = UNI_DOORS[p.id]!, wx = -410 + lz, wz = 205 - lx;
  return { slug: uniSlug(p.id), name: p.name, district: "University District", x: 50 + wx / MX, y: 50 + wz / MZ, icon: p.icon, kind: "landmark", model: "campus_part", footprint: [10 / MX, 10 / MZ], height: 10,
    cx: wx, cz: wz, slotW: 10, slotD: 10, side: "E", yaw: Math.PI / 2, bx: wx, bz: wz, bw: 10, bd: 10, door: [wx, wz] } as MichaelLandmark;
});
export function getMichaelLandmark(slug: string) { return MICHAEL_LANDMARKS.find(l => l.slug === slug) ?? MICHAEL_UNI_PARTS.find(l => l.slug === slug) ?? EF_LANDMARKS.find(l => l.slug === slug) ?? VILLAGE_LANDMARKS.find(l => l.slug === slug) ?? WESTBROOK_LANDMARKS.find(l => l.slug === slug); }
// EASTFIELD OASIS CITY, step 2: each landmark of the city that stands on land inside the copied road network is copied whole to its stretched position (same size, same shape).
const EF_BOX = { x0: -340, x1: 400, z0: -430, z1: 340 };
export const EF_SOURCE: MichaelLandmark[] = MICHAEL_LANDMARKS.filter(l => EF_ANNEX[l.slug] || (l.cx > EF_BOX.x0 && l.cx < EF_BOX.x1 && l.cz > EF_BOX.z0 && l.cz < EF_BOX.z1 && michaelTerrain(l.cx, l.cz) === 1 && l.model !== "seaport"));
export const efShiftOf = (l: { cx: number; cz: number; slug?: string }): [number, number] => { const a = l.slug ? EF_ANNEX[l.slug] : undefined; const p = a ?? efPt([l.cx, l.cz]); return [p[0] - l.cx, p[1] - l.cz]; };
const efSlug = (slug: string) => "eastfield-" + slug.replace(/^michael-/, "");
const EF_UNI = EF_SOURCE.find(l => l.slug === "michael-university");
const efCopy = (l: MichaelLandmark, sh: [number, number]): MichaelLandmark => ({ ...l, slug: efSlug(l.slug), name: "Eastfield " + l.name, x: 50 + (l.cx + sh[0]) / MX, y: 50 + (l.cz + sh[1]) / MZ, cx: l.cx + sh[0], cz: l.cz + sh[1], bx: l.bx + sh[0], bz: l.bz + sh[1], door: [l.door[0] + sh[0], l.door[1] + sh[1]] });
export const EF_LANDMARKS: MichaelLandmark[] = [
  ...EF_SOURCE.map(l => efCopy(l, efShiftOf(l))),
  ...(EF_UNI ? MICHAEL_UNI_PARTS.map(l => efCopy(l, efShiftOf(EF_UNI))) : []),
];
// short streets from the door of each annex plot to the nearest corner of the copied network
for (const l of EF_LANDMARKS) {
  const src = MICHAEL_LANDMARKS.find(m => efSlug(m.slug) === l.slug);
  if (!src || !EF_ANNEX[src.slug]) continue;
  let near = -1, bd = 1e18;
  for (const n of EF_NODE.values()) { const q = MC_NODES[n]!, d = Math.hypot(q[0] - l.door[0], q[1] - l.door[1]); if (d < bd) { bd = d; near = n; } }
  const q = MC_NODES[near]!, dn = MC_NODES.length; MC_NODES.push([l.door[0], l.door[1]]);
  MC_ROADS.push({ id: "ef-spur-" + l.slug, a: dn, b: near, kind: "street", w: 6.4, pts: [[l.door[0], l.door[1]], [(l.door[0] + q[0]) / 2, (l.door[1] + q[1]) / 2], [q[0], q[1]]] });
}

/** Local->world helper for a landmark frame: local +z is the door direction. */
export function landmarkAt(l: MichaelLandmark, lx: number, lz: number): [number, number] {
  const s = Math.sin(l.yaw), c = Math.cos(l.yaw);
  return [l.cx + lx * c + lz * s, l.cz - lx * s + lz * c];
}

// -------------------------------------------------------------------------------------------------
// Residential lots (estates and the residential area): shared by renderer and collision
// -------------------------------------------------------------------------------------------------
export type MichaelHouseKind = "bungalow" | "villa" | "duplex" | "flat";
export type MichaelHouse = { x: number; z: number; w: number; d: number; floors: number; tint: number; roof: number; kind: MichaelHouseKind };
function inPoly(p: [number, number], poly: [number, number][]) {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!, b = poly[j]!;
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) ins = !ins;
  }
  return ins;
}
export function michaelInParcel(id: number, x: number, z: number): boolean {
  const p = MC_PARCELS.find(q => q.id === id);
  return !!p && inPoly([x, z], p.poly);
}
const INFILL_HOUSES = false;
let housesCache: MichaelHouse[] | null = null;
/** Dense, varied housing for the Estates and the Residential Area: bungalows, villas, duplexes and small flat blocks on a grid clipped to each parcel. */
export function michaelHouses(): MichaelHouse[] {
  // The old procedural infill houses were retired: the Estates and Residential Area now use the imported house models.
  if (!INFILL_HOUSES) return [];
  if (housesCache) return housesCache;
  const out: MichaelHouse[] = [];
  for (const pid of [27, 20, 31]) {
    const p = MC_PARCELS.find(q => q.id === pid); if (!p) continue;
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (const [x, z] of p.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    // candidate points on a fine grid, visited in a deterministic shuffled order and packed greedily (rectangle test incl. front yard)
    const cands: [number, number, number][] = [];
    for (let z = z0 + 3; z < z1 - 3; z += 1) for (let x = x0 + 3; x < x1 - 3; x += 1) cands.push([x, z, rnd("hs" + pid + x + z)]);
    cands.sort((a, b) => (Math.round(a[1] / 6) - Math.round(b[1] / 6)) || (a[0] - b[0]));
    const mine: MichaelHouse[] = [];
    for (const [x, z] of cands) {
      const r = rnd("hk" + pid + x + z);
      const kind: MichaelHouseKind = r < .42 ? "bungalow" : r < .7 ? "villa" : r < .88 ? "duplex" : "flat";
      const w = kind === "flat" ? 6.6 : kind === "duplex" ? 6.4 : kind === "villa" ? 5.2 : 4.6 + rnd("hw" + x + z) * .6;
      const d = kind === "flat" ? 5.6 : kind === "duplex" ? 4.8 : kind === "villa" ? 5 : 4.4 + rnd("hd" + x + z) * .5;
      const m = .7;
      const ok = [[-w / 2 - m, -d / 2 - m], [w / 2 + m, -d / 2 - m], [w / 2 + m, d / 2 + 3], [-w / 2 - m, d / 2 + 3], [0, 0], [0, d / 2 + 3]].every(([dx, dz]) => inPoly([x + dx!, z + dz!], p.poly));
      if (!ok || michaelTerrain(x, z) !== 1) continue;
      const nearSlot = ['michael-estates', 'michael-residential-area'].some(k => { const sl = MC_SLOTS[k]; return sl && Math.abs(x - sl.cx) < sl.w / 2 + 6 && Math.abs(z - sl.cz) < sl.d / 2 + 6; });
      if (nearSlot) continue;
      if (mine.some(h => Math.abs(x - h.x) < (w + h.w) / 2 + 1.6 && Math.abs(z - h.z) < (d + h.d) / 2 + 3.4)) continue;
      mine.push({ x, z, w, d, kind, floors: kind === "flat" ? 3 + (rnd("hf" + x + z) < .4 ? 1 : 0) : kind === "villa" ? 2 : 1, tint: Math.floor(rnd("ht" + x + z) * 6), roof: Math.floor(rnd("hr" + x + z) * 4) });
    }
    out.push(...mine);
  }
  housesCache = out;
  return out;
}

// -------------------------------------------------------------------------------------------------
// Infill blocks: shop-house rows / apartments on the free city parcels, port sheds on the inland port yard
// -------------------------------------------------------------------------------------------------
export type MichaelBlockBuilding = { x: number; z: number; w: number; d: number; yaw: number; h: number; style: number; parcel: number };
/** Front-facing yaw of a parcel: its longest edge is the street side, so fronts point outward across it. */
export function michaelParcelFrame(poly: [number, number][]): { yaw: number; cx: number; cz: number } {
  let cx = 0, cz = 0; for (const [x, z] of poly) { cx += x; cz += z; } cx /= poly.length; cz /= poly.length;
  let best = 0, bx = 0, bz = 0, mx = 0, mz = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j]!, b = poly[i]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l > best) { best = l; bx = b[0] - a[0]; bz = b[1] - a[1]; mx = (a[0] + b[0]) / 2; mz = (a[1] + b[1]) / 2; }
  }
  let nx = -bz, nz = bx; if (nx * (mx - cx) + nz * (mz - cz) < 0) { nx = -nx; nz = -nz; }
  return { yaw: Math.atan2(nx, nz), cx, cz };
}
const BLOCK_PARCELS: { id: number; kind: "shops" | "port" }[] = [{ id: 26, kind: "shops" }, { id: 44, kind: "shops" }, { id: 9, kind: "shops" }, { id: 21, kind: "shops" }, { id: 3, kind: "shops" }, { id: 42, kind: "port" }];
/** Parcels that host a landmark slot (so infill and green belts leave them alone). */
export const MC_SLOT_PARCELS: number[] = Object.values(MC_SLOTS).map(sl => sl.parcel);
let blockCache: MichaelBlockBuilding[] | null = null;
const RB_C = michaelWorldPoint(808 / 15.36, 431 / 10.24);
export function michaelBlockBuildings(): MichaelBlockBuilding[] {
  if (blockCache) return blockCache;
  const out: MichaelBlockBuilding[] = [];
  for (const { id, kind } of BLOCK_PARCELS) {
    const p = MC_PARCELS.find(q => q.id === id); if (!p) continue;
    const { yaw, cx, cz } = michaelParcelFrame(p.poly), s = Math.sin(yaw), c = Math.cos(yaw);
    const W = (u: number, v: number): [number, number] => [cx + u * c + v * s, cz - u * s + v * c];
    const cands: [number, number][] = [];
    for (let v = 45; v >= -45; v -= 1.5) for (let u = -70; u <= 70; u += 1.5) cands.push([u, v]);
    const mine: MichaelBlockBuilding[] = [];
    for (const [u, v] of cands) {
      const r = rnd("bb" + id + u + v);
      const w = kind === "port" ? 16 + r * 6 : 9 + Math.floor(r * 4) * 1.6, d = kind === "port" ? 9 : 8 + rnd("bd" + id + u) * 2;
      const m = kind === "port" ? .8 : 1.4, fe = kind === "port" ? .8 : 2.6;
      const corners = [[-w / 2 - m, -d / 2 - m], [w / 2 + m, -d / 2 - m], [w / 2 + m, d / 2 + m + fe], [-w / 2 - m, d / 2 + m + fe]];
      if (!corners.every(([du, dv]) => { const [x, z] = W(u + du!, v + dv!); return inPoly([x, z], p.poly) && michaelTerrain(x, z) === 1; })) continue;
      if (mine.some(b => { const dx = (b.x - W(u, v)[0]), dz = (b.z - W(u, v)[1]); const lu = dx * c - dz * s, lv = dx * s + dz * c; return Math.abs(lu) < (w + b.w) / 2 + 1.2 && Math.abs(lv) < (d + b.d) / 2 + 3.2; })) continue;
      const [x, z] = W(u, v);
      if (Math.hypot((x - RB_C[0]) / 1.2, (z - RB_C[1]) / 1.3) < 32) continue; // the roundabout island holds only the monument
      mine.push({ x, z, w, d, yaw, h: kind === "port" ? 7 + r * 2 : 2.7 * (2 + Math.floor(rnd("bh" + id + u + v) * 3)), style: Math.floor(rnd("bs" + id + u + v) * 6), parcel: id });
    }
    out.push(...mine);
  }
  blockCache = out.filter(b => !(b.x > -210 && b.x < -100 && b.z > -48 && b.z < 48) && !(b.x > -5 && b.x < 115 && b.z > NR_Z - 12 && b.z < NR_Z + 12));   // last: the moved stadium road
  return blockCache;
}

// -------------------------------------------------------------------------------------------------
// Roads (map percent polylines, used by the minimap and traffic)
// -------------------------------------------------------------------------------------------------
const toMap = (x: number, z: number): [number, number] => [50 + x / MX, 50 + z / MZ];
export const MICHAEL_ROADS: MichaelRoad[] = MC_ROADS.map((r: McRoad) => ({
  id: r.id, name: "", kind: r.kind === "pier" ? "street" : r.kind, points: r.pts.map(p => toMap(p[0], p[1])),
}));
export { MC_PARCELS };

// -------------------------------------------------------------------------------------------------
// Collision and ground height
// -------------------------------------------------------------------------------------------------
export type MichaelHomeKind = "two" | "a" | "b";
/** An imported Kenney house: centre, facing (yaw turns door +z), kind, footprint width. */
export type MichaelStarterHome = { x: number; z: number; yaw: number; w: number; kind: MichaelHomeKind };
export type MichaelEstateLot = MichaelStarterHome & { x0: number; x1: number; z0: number; z1: number; /** +1 faces east (+x), -1 faces west */ face: 1 | -1 };
export const ESTATE_GRID = { cols: [{ x0: -201 + ESTATE_DX, face: 1 }, { x0: -174.6 + ESTATE_DX, face: -1 }, { x0: -158.6 + ESTATE_DX, face: 1 }, { x0: -132.2 + ESTATE_DX, face: -1 }] as { x0: number; face: 1 | -1 }[], lotW: 16, rowPitch: 13.5, rows: 5, zStart: -33.75, streets: [-179.8 + ESTATE_DX, -137.4 + ESTATE_DX], rings: [-37, 37] };
let estateCache: MichaelEstateLot[] | null = null;
/** 20 two-storey rental houses: two blocks, each a street with 5 houses facing 5 houses; the back yards of the blocks meet. */
export function michaelEstateHomes(): MichaelEstateLot[] {
  if (estateCache) return estateCache;
  const out: MichaelEstateLot[] = [], G = ESTATE_GRID;
  for (const col of G.cols) for (let r = 0; r < G.rows; r++) {
    const z0 = G.zStart + r * G.rowPitch, x0 = col.x0, x1 = x0 + G.lotW;
    const hx = col.face === 1 ? x0 + 3 + 4 : x1 - 3 - 4;
    out.push({ x: hx, z: z0 + G.rowPitch / 2, yaw: col.face === 1 ? Math.PI / 2 : -Math.PI / 2, w: 8, kind: "two", x0, x1, z0, z1: z0 + G.rowPitch, face: col.face });
  }
  return (estateCache = out);
}
let starterCache: MichaelStarterHome[] | null = null;
/** Residential Area: starter homes in the same "face me, face you" format along one straight street with no fences. */
export const RES_STREET = { z: 186 * K, x0: -128 * K, lot: 11, per: 6, w: 6.4 };
export function michaelStarterHomes(): MichaelStarterHome[] {
  if (starterCache) return starterCache;
  const out: MichaelStarterHome[] = [], R = RES_STREET;
  for (let k = 0; k < R.per; k++) {
    const x = R.x0 + R.lot / 2 + k * R.lot;
    out.push({ x, z: R.z - R.w / 2 - 1.8 - 1.5 - 3.75, yaw: 0, w: 7.5, kind: k % 2 ? "b" : "a" });
    out.push({ x, z: R.z + R.w / 2 + 1.8 + 1.5 + 3.75, yaw: Math.PI, w: 7.5, kind: k % 2 ? "a" : "b" });
  }
  return (starterCache = out);
}
/** Solid building rectangles (centre, half sizes), axis aligned in world space. */
/** Collision boxes of one landmark (its building and compound). */
function landmarkSolids(l: MichaelLandmark, out: [number, number, number, number][]) {
    if (l.model === "roundabout") {
      // tower basin (octagon from three overlapping boxes), entrance sign wall + pillars, long pool and the two secondary fountains
      const R = RBX.basinR + 1.2, k = R * .41;
      for (const [hx, hz] of [[R, k], [k, R], [R * .8, R * .8]] as [number, number][]) out.push([l.cx, l.cz, hx, hz]);
      out.push([l.cx, l.cz + RBX.signZ, RBX.signHalf, 1.0]);
      out.push([l.cx + RBX.frontPool[0], l.cz + RBX.frontPool[1], 7.8, 1.3]);
      for (const [dx, dz] of RBX.fountains) out.push([l.cx + dx, l.cz + dz, RBX.fountainR + .5, RBX.fountainR + .5]);
      return;
    }
    if (l.kind === "recreation" || l.model === "estates" || l.model === "residential" || l.model === "busstop") return;
    if (l.model === "stadium") { for (const [lx, lz, hx, hz] of STADIUM_SOLIDS) out.push([l.cx + lx, l.cz + lz, hx, hz]); return; }
    if (l.model === "market" || l.model === "food_stalls" || l.model === "black_market" || l.model === "seaport") return;
    if (l.model === "market_part") return;
    if (l.model === "market_square") { for (const [lx, lz, hx, hz] of MARKET_SOLIDS) out.push([l.cx + lx, l.cz + lz, hx, hz]); return; }
    if (l.model === "polling") { for (const [lx, lz, hx, hz] of POLLING_SOLIDS) out.push([l.cx + lx, l.cz + lz, hx, hz]); return; }
    if (l.model === "airport") { for (const [lx, lz, hx, hz] of AIRPORT_SOLIDS) out.push([l.cx + lx, l.cz + lz, hx, hz]); return; }
    if (l.slug === "michael-government") {
      // compound solids (building, gate pillars, walls, fountain...) from the plot-local plan
      const sn = Math.sin(l.yaw), cs = Math.cos(l.yaw), swap = l.side === "E" || l.side === "W";
      for (const [lx, lz, hx, hz] of GOV_SOLIDS) out.push([l.cx + lx * cs + lz * sn, l.cz - lx * sn + lz * cs, swap ? hz : hx, swap ? hx : hz]);
      return;
    }
    if (l.slug === "michael-university") {
      // campus solids (buildings, gate, walls, fountain, stands...) from the plot-local plan
      const sn = Math.sin(l.yaw), cs = Math.cos(l.yaw), swap = l.side === "E" || l.side === "W";
      for (const [lx, lz, hx, hz] of UNI_SOLIDS) out.push([l.cx + lx * cs + lz * sn, l.cz - lx * sn + lz * cs, swap ? hz : hx, swap ? hx : hz]);
      return;
    }
    if (l.slug === "michael-club-party") {
      // OASIS tower: the building box, the podium wings, the two fountains, flower beds, valet booth and the photo wall block walking; the forecourt, lane and parking lot stay open
      const sn = Math.sin(l.yaw), cs = Math.cos(l.yaw), swap = l.side === "E" || l.side === "W";
      const zc = (l.bx - l.cx) * sn + (l.bz - l.cz) * cs, bd = swap ? l.bw : l.bd, fr = zc + bd / 2;
      const loc: [number, number, number, number][] = [
        [0, zc, (swap ? l.bd : l.bw) / 2, bd / 2],
        [-13.25, zc + .5, 2.3, bd / 2 + .5], [13.25, zc + .5, 2.3, bd / 2 + .5],
        [-12.6, fr + 7.2, 2.7, 2.7], [12.6, fr + 7.2, 2.7, 2.7],
        [-9.4, fr + 2.6, 1.8, .8], [9.4, fr + 2.6, 1.8, .8],
        [10.5, fr + 16.2, 1.5, 1.2], [-15.6, fr + 5.4, .4, 1.9],
        [-30, fr - 13, 5.9, 5.9], [30, fr - 13, 5.9, 5.9],
      ];

      for (const [lx, lz, hx, hz] of loc) out.push([l.cx + lx * cs + lz * sn, l.cz - lx * sn + lz * cs, swap ? hz : hx, swap ? hx : hz]);
      return;
    }
    if (l.slug === "michael-casino") { for (const [lx, lz, hx, hz] of CASINO_SOLIDS) out.push([l.cx + lx, l.cz + lz, hx, hz]); return; }
    if (l.model === "police_outpost") return;   // the garage is part of the police compound solids
    if (l.slug === "michael-police-station") { for (const [lx, lz, hx, hz] of POLICE_SOLIDS) out.push([l.cx + lx, l.cz + lz, hx, hz]); return; }
    if (l.slug === "michael-high-court") {
      const sn = Math.sin(l.yaw), cs = Math.cos(l.yaw), swap = l.side === "E" || l.side === "W";
      for (const [lx, lz, hx, hz] of COURT_SOLIDS) out.push([l.cx + lx * cs + lz * sn, l.cz - lx * sn + lz * cs, swap ? hz : hx, swap ? hx : hz]);
      return;
    }
    if (l.model === "city_hall") {
      out.push([l.bx, l.bz, l.bw / 2, l.bd / 2]);
      for (const [lx, lz, hx, hz] of civicPlan(l.slotW, l.slotD, l.bd, l.bz - l.cz).solids) out.push([l.cx + lx, l.cz + lz, hx, hz]);   // yaw 0 (side S): wall runs (gaps = gates), gatehouses, fountain island, monument wall, service block
      return;
    }
    out.push([l.bx, l.bz, l.bw / 2, l.bd / 2]);
  }
export function michaelSolids(): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  for (const l of MICHAEL_LANDMARKS) landmarkSolids(l, out);
  for (const h of michaelHouses()) out.push([h.x, h.z, h.w / 2, h.d / 2]);
  for (const h of michaelStarterHomes()) out.push([h.x, h.z, 3.9, 3.9]);
  for (const h of michaelEstateHomes()) out.push([h.x, h.z, 4.3, 4.3]);
  for (const w of estateWalls()) out.push(w);
  for (const w of compoundWalls()) out.push(w);
  for (const v of villageSolids()) out.push(v);
  for (const b of michaelBlockBuildings()) { const s = Math.abs(Math.sin(b.yaw)), c = Math.abs(Math.cos(b.yaw)); out.push([b.x, b.z, (b.w * c + b.d * s) / 2, (b.w * s + b.d * c) / 2]); }
  return out;
}
let solidsCache: [number, number, number, number][] | null = null;
/** True when the point is on a bridge or pier deck (these cross open water, so the terrain grid says "water"). */
export function michaelDeckAt(x: number, z: number): boolean {
  if (onRegionDeck(x, z, .6) || onVillagePier(x, z, .3)) return true;
  deckIndex = deckIndex ?? MC_ROADS.filter(r => r.kind === "bridge" || r.kind === "pier").map(r => ({ w: r.w, segs: r.pts.slice(1).map((p, i) => [r.pts[i]![0], r.pts[i]![1], p[0], p[1]] as [number, number, number, number]) }));
  for (const { w, segs } of deckIndex) for (const [ax, az, bx, bz] of segs) {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
    if (Math.hypot(x - ax - dx * t, z - az - dz * t) < w / 2 + .6) return true;
  }
  return false;
}
let deckIndex: { w: number; segs: [number, number, number, number][] }[] | null = null;
export function michaelCanStand(x: number, z: number, pad = 0.5): boolean {
  // Admin-built land/roads make water and bare terrain walkable, but buildings and walls must still block. Only raised pieces (bridges) skip the solids.
  const es = editorSurfaceAt(x, z, 0), edOk = es !== null;
  if (edOk && es! > 1.2) return true;
  if (michaelDeckAt(x, z)) return true;
  if (onVillagePier(x, z, 0)) return true;
  if (onRegionDeck(x, z, 0)) return true;
  const t = michaelTerrain(x, z);
  if (t === 0 && !edOk) return false;
  if (!edOk && regionTerrain(x, z) > 0 && !michaelClaimedLand(x, z)) return regionShoreOk(x, z) && !regionBlocked(x, z, pad);
  if (inOasisBox(x, z)) return oasisWalkable(x, z) && !oasisBlocked(x, z, pad);
  if (islandOf(x, z)) { if (!edOk && !islandWalkable(x, z)) return false; solidsCache = solidsCache ?? michaelSolids(); for (const [cx, cz, hw, hd] of solidsCache) if (Math.abs(x - cx) < hw + pad && Math.abs(z - cz) < hd + pad) return false; return true; }
  // keep a little margin from open water
  if (!edOk && michaelTerrain(x + pad * 2, z) === 0 && michaelTerrain(x - pad * 2, z) === 0) return false;
  solidsCache = solidsCache ?? michaelSolids();
  for (const [cx, cz, hw, hd] of solidsCache) if (Math.abs(x - cx) < hw + pad && Math.abs(z - cz) < hd + pad) return false;
  return true;
}

let roadIndex: { r: McRoad; segs: [number, number, number, number][] }[] | null = null;
function roadNear(x: number, z: number): { kind: McRoad["kind"] } | null {
  roadIndex = roadIndex ?? MC_ROADS.map(r => ({ r, segs: r.pts.slice(1).map((p, i) => [r.pts[i]![0], r.pts[i]![1], p[0], p[1]] as [number, number, number, number]) }));
  for (const { r, segs } of roadIndex) {
    for (const [ax, az, bx, bz] of segs) {
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < r.w / 2 + 1.2) return { kind: r.kind };
    }
  }
  return null;
}
let govLm: MichaelLandmark | undefined, uniLm: MichaelLandmark | undefined;
/** Height of the person-standing surface including admin-built decks and land. */
export function michaelSurfaceY(x: number, z: number): number {
  const ey = editorSurfaceAt(x, z, michaelGroundY(x, z)); return ey !== null ? ey : michaelGroundY(x, z);
}
/** The built-in ground only (what admin pieces are placed on). */
export function michaelGroundY(x: number, z: number): number {
  govLm = govLm ?? MICHAEL_LANDMARKS.find(l => l.slug === "michael-government");
  if (govLm) {
    const dx = x - govLm.cx, dz = z - govLm.cz;
    if (Math.abs(dx) < 95 && Math.abs(dz) < 85) { const sn = Math.sin(govLm.yaw), cs = Math.cos(govLm.yaw), g = govGroundY(dx * cs - dz * sn, dx * sn + dz * cs); if (g >= 0) return g; }
  }
  uniLm = uniLm ?? MICHAEL_LANDMARKS.find(l => l.slug === "michael-university");
  if (uniLm) {
    const dx = x - uniLm.cx, dz = z - uniLm.cz;
    if (dx > -150 && dx < 125 && dz > -115 && dz < 262) { const sn = Math.sin(uniLm.yaw), cs = Math.cos(uniLm.yaw), g = uniGroundY(dx * cs - dz * sn, dx * sn + dz * cs); if (g >= 0) return g; }
  }
  if (onVillagePier(x, z, .3)) return VIL_PIER.y;
  const rg = regionGroundY(x, z); if (rg !== null && (onRegionDeck(x, z, .6) || !michaelClaimedLand(x, z))) return rg;
  const oh = oasisHeight(x, z);
  if (oh !== null) return oasisTerrain(x, z) > 0 || oh > .2 ? Math.max(.04, oh) : .04;
  const road = roadNear(x, z);
  if (road) return road.kind === "bridge" ? 0.5 : road.kind === "pier" ? 0.3 : 0.04;
  const ih = islandHeight(x, z);
  if (ih !== null && islandTerrain(x, z) > 0) return Math.max(.04, ih);
  const t = michaelTerrain(x, z);
  return t === 3 ? 0.3 : t === 1 ? 0.04 + reliefY(x, z) : 0.04;
}

/** Ride time in seconds between two WORLD points. */
export function michaelTripSeconds(from: [number, number], to: [number, number], mode: string): number {
  const distance = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const speed = mode === "suv" ? 22 : mode === "bike" ? 17 : mode === "pilot" ? 40 : mode === "uber" || mode === "indrive" ? 19 : 15;
  return Math.max(7, Math.min(60, distance / speed + 5));
}

export const SIGNAL_CYCLE = 28;
/** "g" | "y" | "r" for a car travelling on the given axis (ns = mostly north-south) at time t. */
export function signalFor(ns: boolean, t: number): "g" | "y" | "r" {
  const c = ((t % SIGNAL_CYCLE) + SIGNAL_CYCLE) % SIGNAL_CYCLE;
  if (ns) return c < 11 ? "g" : c < 13 ? "y" : "r";
  return c >= 13 && c < 24 ? "g" : c >= 24 && c < 26 ? "y" : "r";
}

// -------------------------------------------------------------------------------------------------
// Road routing: rides and navigation follow the traced road graph
// -------------------------------------------------------------------------------------------------
let graph: { adj: Map<number, { to: number; len: number; road: number; rev: boolean }[]>; nodes: [number, number][] } | null = null;
/** Admin-built bridges that join two parts of the road network. They are routing edges only (the 3D deck comes from the editor layer). */
const EXTRA_ROADS: { a: number; b: number; pts: [number, number][] }[] = [];
const roadPts = (i: number): [number, number][] => (i >= REG_ROAD_BASE ? REG_EDGES[i - REG_ROAD_BASE]!.pts : i >= MC_ROADS.length ? EXTRA_ROADS[i - MC_ROADS.length]!.pts : MC_ROADS[i]!.pts.map(q => [q[0], q[1]] as [number, number]));
export const editorBridgePaths = (): [number, number][][] => EXTRA_ROADS.map(r => r.pts);
export function setEditorBridgeRoutes(bridges: [number, number][][]) {
  EXTRA_ROADS.length = 0;
  const base = roadGraph();
  const snap = (p: [number, number]) => { let best = -1, bd = 45; base.nodes.forEach((n, i) => { if (!base.adj.has(i)) return; const d = Math.hypot(n[0] - p[0], n[1] - p[1]); if (d < bd) { bd = d; best = i; } }); return best; };
  for (const pts of bridges) {
    if (pts.length < 2) continue;
    const a = snap(pts[0]!), b = snap(pts[pts.length - 1]!);
    if (a < 0 || b < 0 || a === b) continue;
    EXTRA_ROADS.push({ a, b, pts: [base.nodes[a]!, ...pts, base.nodes[b]!] });
  }
  graph = null;
}
function roadGraph() {
  if (graph) return graph;
  const nodes = MC_NODES;
  const adj = new Map<number, { to: number; len: number; road: number; rev: boolean }[]>();
  MC_ROADS.forEach((r, i) => {
    let len = 0; for (let k = 1; k < r.pts.length; k++) len += Math.hypot(r.pts[k]![0] - r.pts[k - 1]![0], r.pts[k]![1] - r.pts[k - 1]![1]);
    (adj.get(r.a) ?? adj.set(r.a, []).get(r.a)!).push({ to: r.b, len, road: i, rev: false });
    (adj.get(r.b) ?? adj.set(r.b, []).get(r.b)!).push({ to: r.a, len, road: i, rev: true });
  });
  EXTRA_ROADS.forEach((r, k) => {
    const len = routeLen(r.pts), id = MC_ROADS.length + k;
    (adj.get(r.a) ?? adj.set(r.a, []).get(r.a)!).push({ to: r.b, len, road: id, rev: false });
    (adj.get(r.b) ?? adj.set(r.b, []).get(r.b)!).push({ to: r.a, len, road: id, rev: true });
  });
  REG_EDGES.forEach((r, k) => {
    const len = routeLen(r.pts), id = REG_ROAD_BASE + k;
    (adj.get(r.a) ?? adj.set(r.a, []).get(r.a)!).push({ to: r.b, len, road: id, rev: false });
    (adj.get(r.b) ?? adj.set(r.b, []).get(r.b)!).push({ to: r.a, len, road: id, rev: true });
  });
  graph = { adj, nodes };
  return graph;
}
function nearestNode(p: [number, number]) {
  const { nodes, adj } = roadGraph(); let best = 0, bd = 1e9;
  nodes.forEach((n, i) => { if (!adj.has(i)) return; /* nodes with no road (left over from retired roads) cannot start a route */ const d = Math.hypot(n[0] - p[0], n[1] - p[1]); if (d < bd) { bd = d; best = i; } });
  return best;
}
/** Drivable polyline (world points) from one world point to another, along the roads. */
export function michaelRoute(from: [number, number], to: [number, number]): [number, number][] {
  // Share the same road-only router used by booked rides. Never draw a direct
  // pickup-to-destination segment through buildings when graph nodes are disconnected.
  return roadOnlyRoute(from, to);
}
export function michaelRouteSeconds(from: [number, number], to: [number, number], mode: string): number {
  const r = michaelRoute(from, to); let len = 0;
  for (let i = 1; i < r.length; i++) len += Math.hypot(r[i]![0] - r[i - 1]![0], r[i]![1] - r[i - 1]![1]);
  return Math.max(7, Math.min(70, michaelTripSeconds([0, 0], [len, 0], mode)));
}

export type MichaelRideFrame = {
  phase: "approach" | "board" | "ride" | "exit" | "done";
  car: { x: number; y: number; z: number; yaw: number; visible: boolean };
  person: { x: number; z: number; yaw: number; visible: boolean; walking: boolean };
};
const routeLen = (r: [number, number][]) => { let l = 0; for (let i = 1; i < r.length; i++) l += Math.hypot(r[i]![0] - r[i - 1]![0], r[i]![1] - r[i - 1]![1]); return l; };
function alongRoute(r: [number, number][], d: number): { x: number; z: number; yaw: number } {
  let acc = 0;
  for (let i = 1; i < r.length; i++) {
    const a = r[i - 1]!, b = r[i]!, s = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (s < 1e-6) continue;
    if (acc + s >= d || i === r.length - 1) { const t = Math.max(0, Math.min(1, (d - acc) / s)); return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }; }
    acc += s;
  }
  const p = r[r.length - 1] ?? [0, 0]; return { x: p[0], z: p[1], yaw: 0 };
}

function nodePath(a: number, b: number): [number, number][] | null {
  const { adj, nodes } = roadGraph();
  if (a === b) return [nodes[a]!];
  const dist = new Map<number, number>([[a, 0]]), prev = new Map<number, { n: number; road: number; rev: boolean }>();
  const open = new Set<number>([a]);
  while (open.size) {
    let u = -1, du = 1e18; for (const n of open) { const d = dist.get(n)!; if (d < du) { du = d; u = n; } }
    open.delete(u); if (u === b) break;
    for (const e of adj.get(u) ?? []) { const nd = du + e.len; if (nd < (dist.get(e.to) ?? 1e18)) { dist.set(e.to, nd); prev.set(e.to, { n: u, road: e.road, rev: e.rev }); open.add(e.to); } }
  }
  if (!prev.has(b)) return null;
  const segs: [number, number][][] = []; let cur = b;
  while (cur !== a) { const p = prev.get(cur)!; const pts = roadPts(p.road); segs.push(p.rev ? pts.reverse() : pts); cur = p.n; }
  const out: [number, number][] = []; segs.reverse().forEach(sg => sg.forEach(pt => out.push(pt)));
  return out;
}
function nearestRoadVertex(p: [number, number]) {
  let best = { r: 0, k: 0, d: 1e18 };
  MC_ROADS.forEach((r, ri) => { if (r.kind === "pier") return; r.pts.forEach((q, k) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < best.d) best = { r: ri, k, d }; }); });
  REG_EDGES.forEach((r, ri) => r.pts.forEach((q, k) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < best.d) best = { r: REG_ROAD_BASE + ri, k, d }; }));
  return best;
}
const dedupe = (pts: [number, number][]) => pts.filter((p, i) => i === 0 || Math.hypot(p[0] - pts[i - 1]![0], p[1] - pts[i - 1]![1]) > 0.01);
/** A drivable polyline that stays on the roads from the road point nearest `from` to the road point nearest `to`. */
export function roadOnlyRoute(from: [number, number], to: [number, number]): [number, number][] {
  const A = nearestRoadVertex(from), B = nearestRoadVertex(to);
  const roadObj = (ri: number): { a: number; b: number; pts: [number, number][] } => (ri >= REG_ROAD_BASE ? REG_EDGES[ri - REG_ROAD_BASE]! : MC_ROADS[ri]! as unknown as { a: number; b: number; pts: [number, number][] });
  const sub = (ri: number, k0: number, k1: number): [number, number][] => { const pts = roadObj(ri).pts.map(q => [q[0], q[1]] as [number, number]); return k0 <= k1 ? pts.slice(k0, k1 + 1) : pts.slice(k1, k0 + 1).reverse(); };
  const ra = roadObj(A.r), rb = roadObj(B.r);
  let best: [number, number][] | null = A.r === B.r ? sub(A.r, A.k, B.k) : null, bl = best ? routeLen(best) : 1e18;
  const aOpts = [{ node: ra.a, pts: sub(A.r, A.k, 0) }, { node: ra.b, pts: sub(A.r, A.k, ra.pts.length - 1) }];
  const bOpts = [{ node: rb.a, pts: sub(B.r, 0, B.k) }, { node: rb.b, pts: sub(B.r, rb.pts.length - 1, B.k) }];
  for (const ao of aOpts) for (const bo of bOpts) {
    const mid = nodePath(ao.node, bo.node); if (!mid) continue;
    const all = dedupe([...ao.pts, ...mid, ...bo.pts]), l = routeLen(all);
    if (l < bl) { bl = l; best = all; }
  }
  // two places on the same stretch of road (or the same road vertex): a straight line would cut through the buildings,
  // so drive out to the nearest *other* road vertex near the destination instead
  if (!best || routeLen(best) < 24) {
    let alt: { r: number; k: number; d: number } = { r: -1, k: 0, d: 1e18 };
    MC_ROADS.forEach((r, ri) => { if (r.kind === "pier") return; r.pts.forEach((q, k) => { if (ri === A.r && k === A.k) return; const d = Math.hypot(q[0] - to[0], q[1] - to[1]); if (d < alt.d && Math.hypot(q[0] - roadObj(A.r).pts[A.k]![0], q[1] - roadObj(A.r).pts[A.k]![1]) > 18) alt = { r: ri, k, d }; }); });
    if (alt.r >= 0) {
      const rc = MC_ROADS[alt.r]!, bo2 = [{ node: rc.a, pts: sub(alt.r, 0, alt.k) }, { node: rc.b, pts: sub(alt.r, rc.pts.length - 1, alt.k) }];
      let b2: [number, number][] | null = A.r === alt.r ? sub(A.r, A.k, alt.k) : null, l2 = b2 ? routeLen(b2) : 1e18;
      for (const ao of aOpts) for (const bo of bo2) { const mid = nodePath(ao.node, bo.node); if (!mid) continue; const all = dedupe([...ao.pts, ...mid, ...bo.pts]), l = routeLen(all); if (l < l2 && l > 18) { l2 = l; b2 = all; } }
      if (b2 && b2.length > 1) return b2;
    }
  }
  // A disconnected road graph must never turn into a straight-line car route.
  // If the destination's road is unreachable, drive only as far as the nearest
  // reachable road endpoint; the passenger can finish the last stretch on foot.
  if (!best) {
    const candidates = MC_ROADS
      .map((r, ri) => ({ ri, near: Math.min(Math.hypot(r.pts[0]![0] - to[0], r.pts[0]![1] - to[1]), Math.hypot(r.pts[r.pts.length - 1]![0] - to[0], r.pts[r.pts.length - 1]![1] - to[1])) }))
      .filter(v => MC_ROADS[v.ri]!.kind !== "pier")
      .sort((a, b) => a.near - b.near)
      .slice(0, 24);
    let fallbackScore = 1e18;
    for (const candidate of candidates) {
      const rc = MC_ROADS[candidate.ri]!;
      const ends = [
        { node: rc.a, pts: sub(candidate.ri, 0, 0) },
        { node: rc.b, pts: sub(candidate.ri, rc.pts.length - 1, rc.pts.length - 1) },
      ];
      for (const ao of aOpts) for (const bo of ends) {
        const mid = nodePath(ao.node, bo.node);
        if (!mid) continue;
        const all = dedupe([...ao.pts, ...mid, ...bo.pts]);
        if (all.length < 2) continue;
        const last = all[all.length - 1]!;
        const score = routeLen(all) + Math.hypot(last[0] - to[0], last[1] - to[1]) * 1.35;
        if (score < fallbackScore) { fallbackScore = score; best = all; }
      }
    }
  }
  if (best && best.length > 1) return best;
  // Even a single isolated road segment is safer than inventing a route through buildings.
  const nextK = A.k < ra.pts.length - 1 ? A.k + 1 : Math.max(0, A.k - 1);
  return dedupe([ra.pts[A.k]!, ra.pts[nextK]!]);
}

let wIndex: { w: number; segs: [number, number, number, number][] }[] | null = null;
function roadWidthAt(x: number, z: number): number {
  wIndex = wIndex ?? MC_ROADS.filter(r => r.kind !== "pier").map(r => ({ w: r.w, segs: r.pts.slice(1).map((p, i) => [r.pts[i]![0], r.pts[i]![1], p[0], p[1]] as [number, number, number, number]) }));
  let bw = 8, bd = 1e9;
  for (const { w, segs } of wIndex) for (const [ax, az, bx, bz] of segs) {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9, t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < bd) { bd = d; bw = w; }
  }
  return bw;
}
/** Move a route onto the right-hand lane (same offset the ambient traffic uses), so booked rides keep to their side of the road. */
export function laneRoute(r: [number, number][]): [number, number][] {
  if (r.length < 2) return r;
  const out: [number, number][] = [];
  for (let i = 0; i < r.length; i++) {
    const p = r[i]!;
    const a = r[Math.max(0, i - 1)]!, b = r[Math.min(r.length - 1, i + 1)]!;
    let h0x = 0, h0z = 0, h1x = 0, h1z = 0;
    if (i > 0) { h0x = p[0] - a[0]; h0z = p[1] - a[1]; const l = Math.hypot(h0x, h0z) || 1; h0x /= l; h0z /= l; }
    if (i < r.length - 1) { h1x = b[0] - p[0]; h1z = b[1] - p[1]; const l = Math.hypot(h1x, h1z) || 1; h1x /= l; h1z /= l; }
    let hx = h0x + h1x, hz = h0z + h1z; const hl = Math.hypot(hx, hz);
    if (hl < 1e-6) { hx = h1x || h0x; hz = h1z || h0z; } else { hx /= hl; hz /= hl; }
    const off = Math.min(2.1, roadWidthAt(p[0], p[1]) * .26), cosHalf = Math.max(.62, hx * (h1x || h0x) + hz * (h1z || h0z));
    const k = off / cosHalf;
    out.push([p[0] - hz * k, p[1] + hx * k]);
  }
  return out;
}

type SignalStop = { d: number; j: number; ns: boolean };
/** Signalled junctions along a route (same junction numbering and rules as the ambient traffic and signal heads). */
function signalStops(route: [number, number][]): SignalStop[] {
  const js = michaelJunctions(), rb = michaelWorldPoint(808 / 15.36, 431 / 10.24), out: SignalStop[] = [];
  let acc = 0;
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1]!, b = route[i]!, seg = Math.hypot(b[0] - a[0], b[1] - a[1]); acc += seg;
    const j = js.findIndex(q => Math.hypot(q.x - b[0], q.z - b[1]) < 1.5);
    if (j < 0) continue;
    if (Math.hypot(js[j]!.x - rb[0], (js[j]!.z - rb[1]) / 1.129) < 40) continue;
    out.push({ d: acc, j, ns: Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]) });
  }
  return out;
}
/** Drive a route from rest with the same signal rules as the ambient cars (stop 3 m before a red / late amber). */
function driveRoute(len: number, vmax: number, startT: number, stops: SignalStop[], brakeEnd: boolean) {
  const dt = 0.1, ts = [0], ss = [0]; let s = 0, v = 0, t = 0;
  while (s < len - 0.05 && t < 200) {
    let target = vmax;
    if (brakeEnd) target = Math.min(target, Math.sqrt(2 * 5 * Math.max(len - s, 0)) + 0.8);
    for (const st of stops) {
      const gap = st.d - s;
      if (gap < 14 && gap > 0.5) { const L = signalFor(st.ns, startT + t + st.j * 5.3); if (L === "r" || (L === "y" && gap > 6)) target = Math.min(target, Math.max(0, (gap - 3.2) * 1.3)); }
    }
    v += Math.max(-10 * dt, Math.min(4 * dt, target - v)); v = Math.max(0, v);
    s += v * dt; t += dt; ts.push(t); ss.push(Math.min(s, len));
  }
  if (s < len) { ts.push(t + 0.1); ss.push(len); }
  const total = ts[ts.length - 1]!;
  const at = (x: number) => { if (x <= 0) return 0; if (x >= total) return len; let lo = 0, hi = ts.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ts[m]! <= x) lo = m; else hi = m; } const u = (x - ts[lo]!) / Math.max(1e-6, ts[hi]! - ts[lo]!); return ss[lo]! + (ss[hi]! - ss[lo]!) * u; };
  return { total, at };
}

/** Where a hailed car starts from: somewhere on the roads 30–120 m (by road) from the pick-up point. */
function rideSpawn(from: [number, number]): [number, number][] {
  const offs: [number, number][] = [[60, 0], [-60, 0], [0, 60], [0, -60], [90, 40], [-90, -40], [40, 90], [-40, -90]];
  for (const o of offs) {
    const p: [number, number] = [from[0] + o[0], from[1] + o[1]];
    if (!michaelCanStand(p[0], p[1], 1.5)) continue;
    const r = roadOnlyRoute(p, from), l = routeLen(r);
    if (l > 30 && l < 130) return r;
  }
  const rv = roadOnlyRoute(from, from); return rv.length > 1 ? rv : [from];
}
/**
 * A taxi ride in Oasis City: the car is hailed from along the road, drives up to where the
 * player stands, the player gets in, it drives them along the roads to the destination, and
 * they get out and walk to the door. The player is never moved before the car reaches them.
 */
export function michaelRidePlan(from: [number, number], to: [number, number], mode: string, startT = 0) {
  const approach = laneRoute(rideSpawn(from)), ride = laneRoute(roadOnlyRoute(from, to));
  const la = routeLen(approach), lr = routeLen(ride);
  const ta0 = Math.max(3, Math.min(14, michaelTripSeconds([0, 0], [la, 0], mode))), tb = 1.4;
  const tc0 = Math.max(5, Math.min(60, michaelTripSeconds([0, 0], [lr, 0], mode))), te = 2.2;
  const stop = Math.max(0, lr - 3.5), drop = alongRoute(ride, stop);
  const sa = driveRoute(la, Math.max(8, Math.min(18, (la / ta0) * 1.6)), startT, [], true);
  const rideStops: SignalStop[] = []; // booked rides ignore traffic lights
  const sr = driveRoute(stop, Math.max(9, Math.min(22, (lr / tc0) * 1.4)), startT + sa.total + tb, rideStops, true);
  const ta = sa.total, tc = sr.total;
  const total = ta + tb + tc + te;
  const s0 = alongRoute(ride, 0);
  const at = (t: number): MichaelRideFrame => {
    const ease = (u: number) => u * u * (3 - 2 * u);
    if (t < ta) { const s = alongRoute(approach, sa.at(t)); return { phase: "approach", car: { x: s.x, y: 0, z: s.z, yaw: s.yaw, visible: true }, person: { x: from[0], z: from[1], yaw: s.yaw + Math.PI, visible: true, walking: false } }; }
    if (t < ta + tb) {
      const u = (t - ta) / tb, w = Math.min(1, u / 0.6), px = from[0] + (s0.x - from[0]) * w, pz = from[1] + (s0.z - from[1]) * w;
      return { phase: "board", car: { x: s0.x, y: 0, z: s0.z, yaw: s0.yaw, visible: true }, person: { x: px, z: pz, yaw: Math.atan2(s0.x - from[0], s0.z - from[1]), visible: u < 0.6, walking: u < 0.6 } };
    }
    if (t < ta + tb + tc) { const s = alongRoute(ride, sr.at(t - ta - tb)); return { phase: "ride", car: { x: s.x, y: 0, z: s.z, yaw: s.yaw, visible: true }, person: { x: s.x, z: s.z, yaw: s.yaw, visible: false, walking: false } }; }
    const u = Math.max(0, Math.min(1, (t - ta - tb - tc) / te));
    const x = drop.x + (to[0] - drop.x) * ease(u), z = drop.z + (to[1] - drop.z) * ease(u);
    return { phase: u >= 1 ? "done" : "exit", car: { x: drop.x, y: 0, z: drop.z, yaw: drop.yaw, visible: true }, person: { x, z, yaw: Math.atan2(to[0] - drop.x, to[1] - drop.z), visible: u > 0.1, walking: u > 0.1 && u < 0.95 } };
  };
  return { total, at };
}

/** Mid-points of the hospital loop's rounded corners (no signals, kerb pads or zebra crossings there). */
export const HOSPITAL_CORNERS: [number, number][] = [[114.7, -207.3], [114.7, -137.7], [185.3, -137.7], [185.3, -207.3]];
/** Road junctions (3+ roads meet) in world metres, for traffic signals. */
export function michaelJunctions(): { node: number; x: number; z: number }[] {
  const { adj, nodes } = roadGraph();
  const out: { node: number; x: number; z: number }[] = [];
  nodes.forEach((n, i) => { if (n[0] < -300 && n[1] > 90) return; /* university campus: no signals */ if (n[1] < -560) return; /* village: no traffic lights */ if (HOSPITAL_CORNERS.some(c => Math.hypot(c[0] - n[0], c[1] - n[1]) < 2)) return; /* rounded corners of the hospital loop: no signals */ if ((adj.get(i)?.length ?? 0) >= 3) out.push({ node: i, x: n[0], z: n[1] }); });
  return out;
}

/** Stall grid of the Market Square in the plot's local frame (shared by the geometry and the crowd). */
export function marketGrid(sw: number, sd: number) {
  const dx = 4.6, dz = 5, per = Math.max(3, Math.min(7, Math.floor((sw - 6) / dx) + 1)), rows = Math.max(2, Math.min(5, Math.floor((sd - 18) / dz)));
  const x0 = -((per - 1) * dx) / 2;
  return { n: per * rows, per, rows, x0, z0: -sd / 2 + 4, dx, dz, shopZ: sd / 2 - 4 };
}

// -------------------------------------------------------------------------------------------------
// Road clearance: how far a point is from the nearest road surface (negative = on a road).
// Used to keep trees, lamps and signal posts off the carriageway, including at crossings.
// -------------------------------------------------------------------------------------------------
type ClrSeg = { ax: number; az: number; bx: number; bz: number; half: number };
let CLR_GRID: Map<string, ClrSeg[]> | null = null;
const CLR_CELL = 40;
function clrGrid() {
  if (CLR_GRID) return CLR_GRID;
  const g = new Map<string, ClrSeg[]>();
  for (const r of MC_ROADS) {
    if (r.kind === "pier") continue;
    for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1]!, b = r.pts[i]!, half = r.w / 2 + (r.kind === "highway" ? 1.2 : .6), seg = { ax: a[0], az: a[1], bx: b[0], bz: b[1], half };
      const x0 = Math.floor((Math.min(a[0], b[0]) - half - 4) / CLR_CELL), x1 = Math.floor((Math.max(a[0], b[0]) + half + 4) / CLR_CELL);
      const z0 = Math.floor((Math.min(a[1], b[1]) - half - 4) / CLR_CELL), z1 = Math.floor((Math.max(a[1], b[1]) + half + 4) / CLR_CELL);
      for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) { const k = cx + "," + cz; (g.get(k) ?? g.set(k, []).get(k)!).push(seg); }
    }
  }
  return (CLR_GRID = g);
}
export function michaelRoadClearance(x: number, z: number): number {
  const list = clrGrid().get(Math.floor(x / CLR_CELL) + "," + Math.floor(z / CLR_CELL));
  let best = 99;
  if (!list) return best;
  for (const s of list) {
    const dx = s.bx - s.ax, dz = s.bz - s.az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / l2));
    const d = Math.hypot(x - (s.ax + dx * t), z - (s.az + dz * t)) - s.half;
    if (d < best) best = d;
  }
  return best;
}
/** Corner spots next to a junction: one in the gap between each pair of neighbouring roads, always off the carriageway. */
export function michaelJunctionCorners(jx: number, jz: number, dirs: number[]): { x: number; z: number; ns: boolean }[] {
  const a = [...dirs].sort((p, q) => p - q), out: { x: number; z: number; ns: boolean }[] = [];
  for (let i = 0; i < a.length; i++) {
    const a0 = a[i]!, a1 = i + 1 < a.length ? a[i + 1]! : a[0]! + Math.PI * 2, mid = (a0 + a1) / 2;
    for (let d = 5; d <= 22; d += 1) {
      const x = jx + Math.cos(mid) * d, z = jz + Math.sin(mid) * d;
      if (michaelRoadClearance(x, z) > 1.1) { out.push({ x, z, ns: Math.abs(Math.sin(a0)) > Math.abs(Math.cos(a0)) }); break; }
    }
  }
  return out;
}

// ---- admin overrides of the built-in roads (moved / widened); applied at load, so a reload shows them ----
const ROAD_ORIG = new Map<number, { pts: McRoad["pts"]; w: number }>();
let FIX: Record<string, { x: number; z: number; rot: number }> = {};
let PINS: Record<string, { x: number; z: number; rot: number }> = {};
/** Rebuild every built-in road from its original points, then the admin's pin edits, then shift / width fixes. */
function recomputeRoads() {
  MC_ROADS.forEach((r, i) => {
    let o = ROAD_ORIG.get(i); if (!o) { o = { pts: r.pts, w: r.w }; ROAD_ORIG.set(i, o); }
    const key = roadKey(i), n = Number(PINS["n" + key]?.rot ?? 0);
    let base = o.pts;
    if (n >= 2) { const q: McRoad["pts"] = []; for (let k = 0; k < n; k++) { const p = PINS["p" + key + "." + k]; if (!p) { q.length = 0; break; } const c = [p.x, p.z] as unknown as McRoad["pts"][number]; q.push(c); } if (q.length === n) base = q; }
    const f = FIX["r" + key];
    if (!f) { r.pts = base; r.w = o.w; return; }
    r.pts = base.map(q => { const c = [...q] as typeof q; c[0] = q[0] + f.x; c[1] = q[1] + f.z; return c; });
    r.w = Math.max(2, o.w + f.rot);
  });
  roadIndex = null; wIndex = null; deckIndex = null;
}
export function applyRoadFixes(fix: Record<string, { x: number; z: number; rot: number }>) { FIX = fix; recomputeRoads(); }
/** Admin pin edits of built-in roads: keys n<i> (pin count in rot) and p<i>.<k> (absolute x,z). */
export function applyRoadPins(pins: Record<string, { x: number; z: number; rot: number }>) { PINS = pins; recomputeRoads(); }
export function michaelRoadWidth(i: number): number { return MC_ROADS[i]?.w ?? 8; }
/** Centre line of built-in road i, for highlighting. */
export function michaelRoadPts(i: number): [number, number][] | null { const r = MC_ROADS[i]; return r ? r.pts.map(q => [q[0], q[1]] as [number, number]) : null; }
/** The built-in road closest to a point (piers excluded), for the admin editor. */
export function nearestBuiltinRoad(x: number, z: number): { i: number; w: number; kind: string; d: number } | null {
  let best: { i: number; w: number; kind: string; d: number } | null = null;
  MC_ROADS.forEach((r, i) => {
    if (r.kind === "pier") return;
    for (let k = 1; k < r.pts.length; k++) {
      const a = r.pts[k - 1]!, b = r.pts[k]!, dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1e-9, t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
      if (!best || d < best.d) best = { i, w: r.w, kind: r.kind, d };
    }
  });
  return best;
}

// collision boxes of the Eastfield landmarks (rigidly moved with their landmark), merged into the mainland collision grid
for (const l of EF_SOURCE) { const [dx, dz] = efShiftOf(l), out: [number, number, number, number][] = []; landmarkSolids(l, out); for (const [x, z, hx, hz] of out) REG_EXTRA_SOLIDS.push([x + dx, z + dz, hx, hz]); }
// and of the copied houses and block buildings
for (const h of michaelHouses()) if (efSrcIn(h.x, h.z)) { const [dx, dz] = efShiftXZ(h.x, h.z); REG_EXTRA_SOLIDS.push([h.x + dx, h.z + dz, h.w / 2, h.d / 2]); }
for (const b of michaelBlockBuildings()) if (efSrcIn(b.x, b.z)) { const [dx, dz] = efShiftXZ(b.x, b.z), sn = Math.abs(Math.sin(b.yaw)), cs = Math.abs(Math.cos(b.yaw)); REG_EXTRA_SOLIDS.push([b.x + dx, b.z + dz, (b.w * cs + b.d * sn) / 2, (b.w * sn + b.d * cs) / 2]); }
