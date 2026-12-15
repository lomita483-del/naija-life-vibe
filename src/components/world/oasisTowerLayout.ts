/** Shared local-frame layout of the OASIS NIGHT CLUB estate (+z = towards the door, x across). All z values are measured from the building's front edge.
 *  The estate is ONE land: the old club plot + the closed street east of it + the free lot between it and the stadium road.
 *  Used by the baked geometry (michaelCityGeo), the walking collision (michaelCityLayout) and the live lights / animations (OasisTowerSign). */
export const OT = {
  half: 44,                                  // estate half-width (x -44..44 around the tower)
  podium: 15.5,                              // half-width of the tower's podium
  plazaZ: [1, 9.8] as [number, number],      // marble forecourt in front of the podium
  laneZ: [9.8, 14.4] as [number, number],    // drop-off lane / car-park aisle running the full width
  endZ: 21,                                  // south edge of the estate (the street is just beyond)
  lotX: [17, 43] as [number, number],        // the two car parks (east and west of the forecourt)
  bayW: 2.6, bayD: 4.4,
};
/** Car-park rows (z of the bay centres): two back-to-back rows north of the lane, one row south of it. */
export const OT_ROWS: { z: number; face: 1 | -1 }[] = [{ z: 3.2, face: 1 }, { z: 7.6, face: -1 }, { z: 16.6, face: -1 }];
/** Bay centres along x for one car park (mirrored for the west one). */
export const OT_BAYS: number[] = Array.from({ length: 10 }, (_, k) => +(OT.lotX[0] + OT.bayW / 2 + k * OT.bayW).toFixed(2));
/** Lamp posts as [x, z]. */
export const OT_LAMPS: [number, number][] = [
  [-14.8, 2], [14.8, 2], [-14.8, 9.6], [14.8, 9.6],
  [-5.6, 15.4], [5.6, 15.4], [-5.6, 20], [5.6, 20],
  ...[-40, -30, -22, 22, 30, 40].map(x => [x, 12.1] as [number, number]),
  ...[-36, -26, 26, 36].map(x => [x, 19.8] as [number, number]),
  ...[-34, -22, 22, 34].map(x => [x, -8] as [number, number]),
  ...[-34, -22, 22, 34].map(x => [x, -20] as [number, number]),
];
export const OT_FOUNTAINS: [number, number][] = [[-12.6, 7.2], [12.6, 7.2]];
/** Garden ponds with jets (north-east and north-west lawns). */
export const OT_PONDS: [number, number][] = [[-30, -13], [30, -13]];
export const OT_VALET: [number, number] = [10.5, 16.2];
export const OT_LANE_C = (OT.laneZ[0] + OT.laneZ[1]) / 2;
