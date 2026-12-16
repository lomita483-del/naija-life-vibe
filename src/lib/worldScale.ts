import { createContext } from "react";
/**
 * The city is WORLD_K times bigger than it used to be *relative to the people in it*. The map data (roads, plots,
 * buildings, collisions, GPS points) stays in one set of coordinates, so nothing can overlap or collide differently;
 * instead every actor (characters, cars, camera, walking/driving speed) is drawn and moves at ACTOR = 1/WORLD_K.
 * Set WORLD_K to 1 to go back to the old scale. Interiors are separate scenes and are not affected.
 */
export const WORLD_K = 2;
export const ACTOR = 1 / WORLD_K;
export const ActorScaleCtx = createContext(1);
