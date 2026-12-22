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
 * own and comes in with the run (`CookFrame.top`), and so does how near him
 * the knife is (`CookFrame.knifeZ`). The knife lies across him, from his
 * right, as an arm wants it, so the food comes to it from in front, down a
 * board turned to match.
 */
export const KITCHEN = {
  /** His edge of the worktop, and the camera's. */
  near: 0.2,
  far: 0.82,
  left: -0.76,
  right: 0.76,
  wallZ: -1.15,
  /** Where the knife comes down, and how far ahead of straight across him it points, radians. */
  knife: { x: -0.06, ahead: 0.31 },
  /** How far along it is laid from under the knife, and its size: `long` away from him. */
  board: { along: 0.23, wide: 0.27, long: 0.53, thick: 0.036 },
  /** What is cut waits beside the board's load, on his left: across, the first one's place along, and between them. */
  heap: { across: 0.09, along: 0.1, each: 0.08, columns: 4 },
  pan: { x: 0.3, z: 0.42, radius: 0.19, height: 0.055, sits: 0.05, handleTo: 0.52 },
  plate: { x: -0.1, z: 0.52, radius: 0.15 },
  plateWaits: { x: -0.52, z: 0.5 },
  /** Metres of food to a perfect slice, and how thick through the food is. */
  slice: 0.052,
  food: 0.036,
} as const;

/** A place in the pan, from the rules' hundredths of its radius. The camera is over it, so up is away from him. */
export function panPlace(x: number, y: number): { readonly x: number; readonly z: number } {
  const { pan } = KITCHEN;
  return {
    x: pan.x + (x / 100) * pan.radius * 0.87,
    z: pan.z - (y / 100) * pan.radius * 0.87,
  };
}

const { ahead } = KITCHEN.knife;
/** Away from him down the board, and across it to his left. */
const ALONG = { x: -Math.sin(ahead), z: Math.cos(ahead) } as const;
const ACROSS = { x: Math.cos(ahead), z: Math.sin(ahead) } as const;

/** A place on the board: metres from under the knife, away from him down it and across to his left. */
export function boardPlace(
  knifeZ: number,
  along: number,
  across: number,
): { readonly x: number; readonly z: number } {
  return {
    x: KITCHEN.knife.x + ALONG.x * along + ACROSS.x * across,
    z: knifeZ + ALONG.z * along + ACROSS.z * across,
  };
}
