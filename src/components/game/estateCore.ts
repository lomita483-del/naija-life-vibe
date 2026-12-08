/** Shared geometry + live state for the estate circulation core (2x2 lift + straight stair flight), three storeys of FLOOR_H. */
export const FLOOR_H = 3.2;
/** Local frame, origin = lift centre. Lift shaft x,z in [-1,1] (doors face +z). Stair flight runs along +x at z = ST.z. */
export const ST = { x0: 2.6, x1: 7.0, z: 2.6, w: 1.3, steps: 16, exitX: 7.7, footX: 2.0 };
export const coreOrigin = (size: number): [number, number] => [Math.max(-size / 2 + 2.2, size / 2 - 9.6), -size / 2 + 2.4];
/** Live animation state (mutated by the driver inside the canvas, read by meshes each frame). */
export const LIFT = { y: 0, car: 0, door: 0, busy: false, cmd: null as null | { to: number; via: "stairs" | "lift" } };
export const stairY = (xLocal: number) => Math.min(1, Math.max(0, (xLocal - ST.x0) / (ST.x1 - ST.x0))) * FLOOR_H;
