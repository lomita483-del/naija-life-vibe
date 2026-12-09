/** Gentle ground relief INSIDE Oasis City: a few soft grassy rises on open land only.
 *  Chosen by a scan so each one is clear of roads, plots, buildings, houses, water and walls (see the margins used there).
 *  The ONE height function below is read by michaelGroundY, so walking, cars, NPCs, the camera and admin-placed pieces all follow it.
 *  Heights stay low (<= 2.4 over 30 m), so the steepest slope is about 6 degrees: walkable everywhere, no collision rule needed. */
export type Rise = { x: number; z: number; R: number; H: number };
export const RISES: Rise[] = [
  { x: 418, z: -232, R: 30, H: 2.4 },
  { x: 268, z: -244, R: 18, H: 1.4 },
  { x: 334, z: -178, R: 18, H: 1.4 },
  { x: 334, z: -130, R: 18, H: 1.4 },
  { x: -164, z: -28, R: 20, H: 1.6 },
  { x: -98, z: -646, R: 30, H: 2.4 },
  { x: 160, z: -640, R: 30, H: 2.4 },
  { x: 292, z: -652, R: 30, H: 2.4 },
];
/** Smooth bump: exactly zero height AND zero slope at the rim, so it blends into flat ground with no step. */
export function reliefY(x: number, z: number): number {
  let y = 0;
  for (const r of RISES) {
    const d = Math.hypot(x - r.x, z - r.z);
    if (d >= r.R) continue;
    const u = .5 + .5 * Math.cos(Math.PI * d / r.R);
    y = Math.max(y, r.H * u * u * (3 - 2 * u) * .999);
  }
  return y;
}
export const onRelief = (x: number, z: number) => reliefY(x, z) > .02;
