import { arcPoints, catmull, clamp, connect, dist, hash, lerp, makePoly, nearestOnPoly, offsetPts, polyAt, rightOf, rnd, smooth, type Poly, type Vec } from "./geom";
export { clamp, hash, type Vec };

export const EVENT_ISLAND = {
  center: [164, -148] as [number, number],
  gate: [164, -148] as [number, number],
};

// ===================================================================================================
// Terrain: an island with a coast, a river, hills and a bay. Everything inland is dead flat so roads and
// buildings sit on it; only the hills, the river bed and the beaches change height.
// ===================================================================================================
export const WORLD={rx:230,rz:190,half:250};
export const WATER_Y=-.35;
