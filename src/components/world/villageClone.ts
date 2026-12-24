// WESTBROOK VILLAGE: an exact copy of Oasis City Village on the west mainland. Nothing is redrawn by hand: the village's own plan (roads,
// compounds, shops, market, mechanics, refinery, farms, square, stage) is re-used. Every building keeps its exact size and shape; only its
// POSITION is stretched WB.S times from the gate, so the copy is the same village with far more room around everything.
import { VIL, VIL_BRIDGE, VIL_ROADS, VIL_NODES, VIL_PLACES, VIL_STAGE, VIL_COMPOUNDS, VIL_SHOPS, villageSolids, type Pt, type VilShifts, type Compound } from "./village";

/** S = spread factor. The gate (village bridge head) of the copy stands at (tx, tz) on the west highway, the village runs north from there. */
export const WB = { S: 4, tx: -2500, tz: 50, slug: "westbrook-", name: "Westbrook" };
export const wbX = (x: number) => WB.tx + WB.S * (x - VIL_BRIDGE.x);
export const wbZ = (z: number) => WB.tz + WB.S * (z - VIL_BRIDGE.toZ);
export const wbPt = (p: Pt): Pt => [wbX(p[0]), wbZ(p[1])];
/** Land the copy covers (with a margin): [x0, x1, z0, z1]. */
export const WB_RECT = { x0: wbX(VIL.x0) - 60, x1: wbX(VIL.x1) + 60, z0: wbZ(VIL.z0) - 60, z1: wbZ(VIL.z1) + 60 };
export const inWestbrook = (x: number, z: number, m = 0) => x > WB_RECT.x0 - m && x < WB_RECT.x1 + m && z > WB_RECT.z0 - m && z < WB_RECT.z1 + m;

const ctr = (r: { x0: number; x1: number; z0: number; z1: number }): Pt => [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2];
const sh = (x: number, z: number): Pt => [wbX(x) - x, wbZ(z) - z];
const shp = (p: Pt): Pt => sh(p[0], p[1]);
const P = VIL_PLACES;
/** Offset of every rigid group of the village in the copy. */
export const WB_SHIFTS = {
  compound: (c: Compound) => sh(c.x, c.z),
  field: (f: { x0: number; x1: number; z0: number; z1: number }) => shp(ctr(f)),
  shops: shp(ctr(P.commercial)), mech: shp(ctr(P.mechanic)), refinery: shp(ctr(P.refinery)), market: shp(ctr(P.market)),
  square: sh(P.square.x, P.square.z), stage: sh(VIL_STAGE.x, VIL_STAGE.z),
  gate: sh(VIL_BRIDGE.x, VIL_BRIDGE.toZ),
};
export const WB_VIL_SHIFTS: VilShifts = { compound: WB_SHIFTS.compound, shops: WB_SHIFTS.shops, mech: WB_SHIFTS.mech, refinery: WB_SHIFTS.refinery, square: WB_SHIFTS.square, stage: WB_SHIFTS.stage, market: WB_SHIFTS.market, checkpoint: null };
export const WB_SOLIDS = villageSolids(WB_VIL_SHIFTS);

/** The village's main street (nodes 0-5) is the ring road itself in the copy: it is drawn as asphalt by the mainland, so only the side streets are village dirt. */
export const isAxisRoad = (r: (typeof VIL_ROADS)[number]) => r[2] === "arterial" && r[0] >= 0 && r[0] <= 4 && r[1] === r[0] + 1;
/** Side streets of the copy: [from node, to node, kind, width, points] with the same node numbers as the village. */
export const WB_STREETS: [number, number, "arterial" | "street", number, Pt[]][] = VIL_ROADS.filter(r => r[2] !== "bridge" && !isAxisRoad(r)).map(r => [r[0], r[1], r[2] as "arterial" | "street", r[3], r[4].map(wbPt)]);
export const WB_NODES: Pt[] = VIL_NODES.map(wbPt);

