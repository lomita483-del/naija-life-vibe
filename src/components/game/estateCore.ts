/** Shared geometry + live state for the estate circulation core (2x2 lift + straight stair flight), three storeys of FLOOR_H. */
export const FLOOR_H = 3.2;
/** Local frame, origin = lift centre. Lift shaft x,z in [-1,1] (doors face +z). Stair flight runs along +x at z = ST.z. */
export const ST = { x0: 2.6, x1: 7.0, z: 2.6, w: 1.3, steps: 16, exitX: 7.7, footX: 2.0 };
/** Where the player put the lift (one shaft through all three floors). Set from the saved layout; null = the default corner. */
let CORE_POS: [number, number] | null = null;
export const setCorePos = (p: [number, number] | null) => { CORE_POS = p; };
export const clampCore = (size: number, x: number, z: number): [number, number] => { const h = size / 2; return [Math.min(h - 1.8, Math.max(-h + 1.8, x)), Math.min(h - 3.6, Math.max(-h + 1.8, z))]; };
export const coreOrigin = (size: number): [number, number] => CORE_POS ? clampCore(size, CORE_POS[0], CORE_POS[1]) : [Math.max(-size / 2 + 2.2, size / 2 - 9.6), -size / 2 + 2.4];
/** Live animation state (mutated by the driver inside the canvas, read by meshes each frame). */
export const LIFT = { y: 0, car: 0, door: 0, busy: false, cmd: null as null | { to: number; via: "stairs" | "lift" } };
export const stairY = (xLocal: number) => Math.min(1, Math.max(0, (xLocal - ST.x0) / (ST.x1 - ST.x0))) * FLOOR_H;

export type UWall = { x: number; z: number; w: number; d: number };
/** Fixed room partitions for storeys 2 and 3 (thin 0.12 m walls with door gaps), kept clear of the lift/stair core. */
export function upperWalls(size: number, n: number): UWall[] {
  const S = size, h = S / 2, T = .12, out: UWall[] = [];
  const seg = (axis: "x" | "z", fixed: number, a: number, b: number, gaps: number[], gw = 1.8) => {
    const cuts = [a, ...gaps.flatMap(g => [g - gw / 2, g + gw / 2]), b];
    for (let i = 0; i < cuts.length; i += 2) { const p = cuts[i]!, q = cuts[i + 1]!; if (q - p < .2) continue; out.push(axis === "x" ? { x: (p + q) / 2, z: fixed, w: q - p, d: T } : { x: fixed, z: (p + q) / 2, w: T, d: q - p }); }
  };
  const [ox] = coreOrigin(size);
  if (n === 2) {
    seg("x", -S / 6, -h, ox - 3, [-S / 4]);                 // north-west rooms
    seg("x", S / 6, -h, h, [-S / 4, S / 4]);                // corridor wall, two doors
    seg("z", -S / 6, S / 6, h, [(S / 6 + h) / 2]); seg("z", S / 6, S / 6, h, [(S / 6 + h) / 2]);   // three south rooms
  } else {
    seg("z", -S / 6, -h, h, [-S / 4, S / 4]);               // master suite on the west side
    seg("x", S / 4, -S / 6, h, [S / 12]);                   // south-east rooms
    seg("z", S / 6 + S / 12, S / 4, h, [(S / 4 + h) / 2]);
  }
  const oz = coreOrigin(size)[1];
  return out.filter(w => !(Math.abs(w.x - ox) < w.w / 2 + 2.6 && Math.abs(w.z - oz - .6) < w.d / 2 + 2.6));
}
