// Where the player is right now (written by the 3D scene every frame, read by the minimap and the phone).
export const playerPos={x:30,y:0,z:30,yaw:0,inCar:false};
export type MoveInput={fwd:number;turn:number;run:boolean};
/** Joystick / keyboard input, written by the UI and read by the 3D scene. */
export const moveInput:MoveInput={fwd:0,turn:0,run:false};
