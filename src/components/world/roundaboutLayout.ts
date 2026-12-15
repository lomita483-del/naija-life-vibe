/** Offsets (from the roundabout centre, world axes) of the city-centre pieces shared by the baked geometry, collision and the live fountains/signs. */
export const RBX = {
  signZ: 40.8, signHalf: 9.2,                 // entrance sign wall: x -9.2..9.2 at the south pocket (+z = south)
  fountains: [[-12.8, 43], [12.8, 43]] as [number, number][],   // secondary fountain gardens
  fountainR: 3.7,
  frontPool: [0, 45.2] as [number, number],   // long pool in front of the sign
  basinR: 8.8,                                // fountain basin around the tower
  towerH: 36,                                 // top of the observation ring above the pavement
};
/** Jets of the main basin: [radius from centre, angle offset, height]. */
export const RB_JETS: [number, number, number][] = [
  [0, 0, 9.5], ...Array.from({ length: 6 }, (_, k) => [2.7, k / 6 * Math.PI * 2, 6.2] as [number, number, number]),
  ...Array.from({ length: 14 }, (_, k) => [6.0, (k + .5) / 14 * Math.PI * 2, 3.6] as [number, number, number]),
  ...Array.from({ length: 14 }, (_, k) => [7.7, k / 14 * Math.PI * 2, 1.9] as [number, number, number]),
];
