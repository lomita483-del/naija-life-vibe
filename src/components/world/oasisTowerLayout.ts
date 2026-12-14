/** Shared local-frame layout of the OASIS NIGHT CLUB site (+z = towards the door). All z values are measured from the building's front edge.
 *  Used by the baked geometry (michaelCityGeo) and the live lights / animations (OasisTowerSign). */
export const OT = {
  half: 15.5,                                // site half-width (the streets run just outside it)
  plazaZ: [1, 15.4] as [number, number],     // marble forecourt
  dropZ: [15.4, 20.4] as [number, number],   // drop-off lane
  rowA: 22.7, aisle: 27.3, rowB: 31.9,       // parking bay centres (bays are 4.6 deep)
  bayW: 2.3,
};
/** Parking bay centres along x: three groups of four bays with planting islands between them. */
export const OT_BAYS: number[] = [-10.8, 0, 10.8].flatMap(g => [-3.45, -1.15, 1.15, 3.45].map(o => +(g + o).toFixed(2)));
export const OT_ISLANDS = [-5.4, 5.4];
/** Lamp posts as [x, z]. */
export const OT_LAMPS: [number, number][] = [
  [-14.6, 12], [-7.4, 14.4], [7.4, 14.4], [14.6, 12],
  [-14.8, 18], [14.8, 18],
  ...OT_ISLANDS.flatMap(x => [[x, 22.7], [x, 31.9]] as [number, number][]),
  [-14.8, 27.3], [14.8, 27.3],
];
export const OT_FOUNTAINS: [number, number][] = [[-12, 9.5], [12, 9.5]];
export const OT_VALET: [number, number] = [13, 13];
