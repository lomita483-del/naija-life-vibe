// EASTFIELD OASIS CITY: a copy of Oasis City's connected road network on the east mainland. Roads keep their exact widths and kinds and are drawn by the
// same code as the original; only their POSITIONS are stretched EF.S times around the city centre, so the copy is the same city with more room.

type Pt = [number, number];
/** S = spread factor; (ox, oz) = centre of the original road network, (tx, tz) = where that centre stands in the copy. */
export const EF = { S: 2, ox: 32, oz: -45, tx: 4600, tz: -45, slug: "eastfield-", name: "Eastfield" };
export const efX = (x: number) => EF.tx + EF.S * (x - EF.ox);
export const efZ = (z: number) => EF.tz + EF.S * (z - EF.oz);
export const efPt = (p: Pt): Pt => [efX(p[0]), efZ(p[1])];
/** Land of the copy (road network box plus margin). */
export const EF_RECT = { x0: efX(-272.2) - 90, x1: efX(335.7) + 90, z0: efZ(-366.2) - 90, z1: efZ(276.2) + 90 };
/** Landmarks that stood outside the copied road network (airport, university, government, casino...) are moved whole to free land around it: slug -> where the plot centre goes. */
export const EF_ANNEX: Record<string, [number, number]> = {
  "michael-airport": [5600, -420], "michael-casino": [5560, 120], "michael-gym": [5560, 330], "michael-apartments": [5560, 480],
  "michael-government": [4750, 850], "michael-university": [4150, 1000],
};
/** Whole area of the copy including the annex plots (used to keep random scenery away). */
export const EF_AREA = { x0: 3560, x1: 5740, z0: -700, z1: 1130 };
export const inEfCity = (x: number, z: number, m = 0) => x > EF_AREA.x0 - m && x < EF_AREA.x1 + m && z > EF_AREA.z0 - m && z < EF_AREA.z1 + m;

/** Ids ("mc-road-N") of the Oasis City roads that are on land and joined to the main network; bridges, piers, island and village roads are left out. */
export const EF_ROAD_IDS: ReadonlySet<string> = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 18, 20, 21, 22, 23, 24, 25, 26, 28, 29, 30, 31, 32, 33, 35, 39, 42, 44, 47, 48, 58, 62, 63, 64, 65, 66, 70, 71, 72, 73, 74, 75, 76, 77, 79, 80, 81, 82, 83, 84, 85, 86, 87, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 102, 103, 104, 105, 106, 107, 108, 109, 110, 112, 113, 115, 119, 120, 122, 123, 126, 127, 129, 130, 131, 134, 138, 140, 141, 142, 144, 145, 146, 147, 148, 151, 152, 153, 154, 155, 156, 157, 159, 160, 162, 163, 164, 165, 166, 167, 168, 170, 172, 175, 178, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188, 189, 190, 191, 192, 193, 194, 195, 196, 197, 198, 199, 201, 203, 204, 205, 206, 207, 208, 210, 211, 213, 214, 215, 216, 217, 218, 219, 220, 221, 222, 223, 224, 225, 226, 227, 228, 229, 230, 231, 232, 233, 234, 235, 238].map(n => "mc-road-" + n));

/** Rigid move that takes a point of the original city to its stretched place in the copy. */
export const efShiftXZ = (x: number, z: number): [number, number] => [efX(x) - x, efZ(z) - z];
/** Is this point of the original city inside the part that was copied (the connected road network and its blocks)? */
export const efSrcIn = (x: number, z: number) => x > -272 && x < 336 && z > -366 && z < 276;
