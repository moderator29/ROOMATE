/**
 * The kitchen's paint, light and measurements, in one place. Metres; the cook
 * stands at the origin facing +z, over the worktop, towards the camera.
 *
 * The food goes one way, left to right as the player sees it: the flatmate
 * who feeds it, the knife, the pan.
 */
export const LOOK = {
  wall: '#e9dcc4',
  tile: '#3b7f86',
  tileLight: '#7fb5b0',
  grout: '#d9ceb4',
  top: '#e2dacd',
  cupboard: '#2a4a66',
  panel: '#35608a',
  brass: '#c99a3f',
  wood: '#a86e3c',
  board: '#b9854f',
  iron: '#24262b',
  hob: '#101216',
  steel: '#c9ced4',
  flame: '#5aa9ff',
  flameUp: '#ff9a3c',
  plate: '#fbf6ec',
  well: '#f1e8d8',
  rim: '#d6603f',
  night: { top: '#1a2450', low: '#f08a5a' },
} as const;

/**
 * Where everything stands, bar how high: the worktop's height is the home's
 * own and comes in with the run (`CookFrame.top`). What his paws hold is
 * within a wrist's reach of the near edge; the food is past it, at the end
 * of the knife and the spoon.
 */
export const KITCHEN = {
  /** His edge of the worktop, and the camera's. */
  near: 0.2,
  far: 0.82,
  left: -0.76,
  right: 0.76,
  wallZ: -1.15,
  /** Where the knife comes down. */
  knife: { x: -0.26, z: 0.45 },
  board: { x: -0.37, z: 0.47, wide: 0.7, deep: 0.24, thick: 0.03 },
  pan: { x: 0.33, z: 0.47, radius: 0.19, height: 0.055, sits: 0.05 },
  plate: { x: 0.0, z: 0.69, radius: 0.15 },
  /** Metres of food to a perfect slice, and how thick through the food is. */
  slice: 0.052,
  food: 0.036,
} as const;

/** A place in the pan, from the rules' hundredths of its radius. The camera is over it, so up is away from him. */
export function panPlace(x: number, y: number): { readonly x: number; readonly z: number } {
  const { pan } = KITCHEN;
  return {
    x: pan.x + (x / 100) * pan.radius * 0.94,
    z: pan.z + (y / 100) * pan.radius * 0.94,
  };
}
