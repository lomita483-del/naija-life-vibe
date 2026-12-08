// OASIS CITY STADIUM: shared constants for the geometry (michaelCityGeo.stadium) and the dynamic night parts (StadiumExtras).
// Local frame (plot "michael-stadium", side S): origin = stadium centre, +x east, +z south = toward the main entrance and plaza.
import type { UniSign } from "./universityGeo";

/** Outer wall semi-axes, plot slot size and the pitch. */
export const STAD = { RX: 34, RZ: 22, SLOT_W: 92, SLOT_D: 72, PITCH_X: 36, PITCH_Z: 20, TRACK: 3 };

const sign = (text: string, sub: string | undefined, x: number, y: number, z: number, w: number, h: number, ry: number, bg = "#14265a", fg = "#ffffff"): UniSign => ({ text, ...(sub !== undefined ? { sub } : {}), x, y, z, w, h, ry, bg, fg });
export const STADIUM_SIGNS: UniSign[] = [
  sign("OASIS CITY STADIUM", undefined, 0, 9.6, STAD.RZ + 2.3, 17, 4.2, 0),
  sign("⚽", undefined, 0, 13.4, STAD.RZ + 2.3, 3.2, 3.2, 0, "#14265a", "#ffffff"),
  sign("TICKETS", "Enter · Gate A", -9.5, 3.1, STAD.RZ + 2.3, 3.4, 1.2, 0, "#1d4f9f"),
  sign("TICKETS", "Enter · Gate B", 9.5, 3.1, STAD.RZ + 2.3, 3.4, 1.2, 0, "#1d4f9f"),
  sign("OASIS CITY STADIUM", "Football · Events · Concerts", -33, 2.6, STAD.RZ + 4.2, 6.2, 1.9, 0, "#14265a"),
  sign("NORTH GATE", undefined, 0, 4.2, -STAD.RZ - .2, 5.4, 1.1, Math.PI, "#1d4f9f"),
  sign("EAST GATE", undefined, STAD.RX + .15, 4.2, 0, 5.4, 1.1, Math.PI / 2, "#1d4f9f"),
  sign("WEST GATE", undefined, -STAD.RX - .15, 4.2, 0, 5.4, 1.1, -Math.PI / 2, "#1d4f9f"),
];
export const STADIUM_LAMPS: [number, number][] = [
  ...[-30, -22, -14, 14, 22, 30].map(x => [x, STAD.RZ + 4.6] as [number, number]),
  [-36, -4], [-36, 12], [36, -4], [36, 12],
];
/** Floodlight tower heads [x, z] (they glow at night). */
export const STADIUM_FLOODS: [number, number][] = [[-29, -24.5], [29, -24.5], [-29, 24.5], [29, 24.5], [-37.5, 0], [37.5, 0]];
/** Plot-local door-front point (where visitors stand to enter): in front of the glass pavilion. */
export const STADIUM_DOOR: [number, number] = [0, STAD.RZ + 5.2];
/** Plot-local solids [cx, cz, halfX, halfZ]: bowl body + entrance pavilion. */
export const STADIUM_SOLIDS: [number, number, number, number][] = [[0, 0, STAD.RX - 1.5, STAD.RZ - 1.5], [0, STAD.RZ + .8, 11, 3.2]];
