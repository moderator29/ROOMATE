/**
 * The numbers the debug overlay shows.
 *
 * A plain mutable record rather than React state: it is written every frame
 * and read a few times a second, and neither should cause a render.
 */

export interface PerfStats {
  fps: number;
  /** Device pixel ratio the renderer is currently using. */
  dpr: number;
  drawCalls: number;
  triangles: number;
  /** True while the renderer is stopped because the tab is hidden. */
  paused: boolean;
  /** Every frame the renderer has drawn. Stops dead while paused. */
  frames: number;
  /** The ratio the renderer would use if nothing were capping it. */
  deviceDpr: number;
  /** Where the local raccoon is standing, in metres. */
  x: number;
  z: number;
  /**
   * Where his body actually is, once a settle onto a seat has been applied:
   * on the cushion rather than on the floor in front of it. `x` and `z`
   * above are where his feet would be; these are where he is drawn.
   */
  bodyX: number;
  bodyY: number;
  bodyZ: number;
  /**
   * How far off vertical the local raccoon's spine is, in degrees: the angle
   * between straight up and the line from his hips to his head.
   *
   * A screenshot cannot prove a pose — a sitting raccoon and one folded flat
   * across the sofa are the same brown shape from the flat's camera — so
   * this is the number the sitting spec reads instead. Written only behind
   * `?debug=1`, which is the only place anything reads it.
   */
  bodyTiltDeg: number;
  /**
   * The clip the local raccoon is being drawn in: a gait, or the action
   * pose he is holding. The sitting spec reads it so that it measures the
   * sit itself and not the last frames of the walk that led into it.
   */
  bodyPose: string;
  /**
   * How high his hips and his lowest toe are off the floor, in metres,
   * read off the posed skeleton after the mixer and the stance.
   *
   * The founder photographed a raccoon on a dining chair on 8 December and
   * said *"is leg is on top the chair not sitting down"*. A sitting body is
   * hips on the seat and toes near the floor, and these two numbers are the
   * only way to tell that from a raccoon perched on the seat with his feet
   * folded on top of it, which from the flat's camera is the same shape.
   * Written only behind `?debug=1`.
   */
  bodyHipY: number;
  bodyToeY: number;
  /**
   * How far back the camera is sitting, in metres. The rig writes it every
   * frame: it is the one number that says whether the viewport, the zoom
   * toggle, the player's pinch and the chore push-in added up to a sensible
   * framing, and it is how the camera spec checks them from outside.
   */
  cameraDistance: number;
  /**
   * Who moved the raccoon this frame (`input/drive.ts`): nobody, the
   * player, a walk to something he chose, a journey, or a scene holding
   * him. And which control the player's own push came from. The spec that
   * proves he never moves by himself reads both.
   */
  /**
   * The camera as drawn this frame, for the measured shooter
   * (`tools/dev/shoot-camera.ts`): pitch and lens in degrees, the indoor arm
   * in metres as it is and as the stop asked for it, and the raccoon's box
   * on screen in CSS pixels. Written only behind `?debug=1`.
   */
  cameraPitch: number;
  cameraFov: number;
  cameraArm: number;
  cameraArmWanted: number;
  playerBox: { left: number; top: number; right: number; bottom: number };
  driver: string;
  inputDevice: string;
  /** How hard the thumb stick is pushed as the input holds it, 0 to 1. Written when it changes, not when it is read. */
  stickPush: number;
  /**
   * Raccoons whose model is still loading, so only their soft shadow is on
   * the floor (`scene/ArrivingShadow.tsx`). The no-capsule e2e reads it.
   */
  raccoonsArriving: number;
  /**
   * The nearest raccoon to the camera this frame, in metres, and how solid
   * the near-camera fade is drawing him, 1 whole and 0 gone. Written only
   * behind `?debug=1`, and reset each frame by `AdaptiveQuality`. They are
   * how the fade in `scene/nearFade.ts` is checked from outside: a
   * screenshot cannot tell a raccoon who dissolved from one who walked away.
   */
  nearestRaccoonM: number;
  nearFadeMin: number;
  /** Where every cyclist is, x and z: a film's lens waits for one to come. */
  cyclists: readonly { readonly x: number; readonly z: number }[];
  /**
   * The stop on the zoom ladder the camera counts itself at: character,
   * room, building, and the two above them once there is a world to see
   * from up there. The camera spec reads it to check the ladder from
   * outside, and the debug read-out shows it.
   */
  cameraLevel: string;
  /** Indoors, in debug: the share of the frame that is the room the player is in; -1 outside one. */
  roomShare: number;
  /** Self-opening doors hung in the interior on screen, and how many stand open (`AutoDoors`). */
  doorsHung: number;
  doorsOpen: number;
  /** The camera's compass bearing in degrees, as drawn: the stick is read against it. */
  cameraYaw: number;
  /** How much of the first look on arrival is still turned in, 1 held to 0 over (`camera/arrival.ts`). */
  arrivalLook: number;
  /** How far along the world is (`perf/worldLoad.ts`): a still waits for `ready`. Written only behind `?debug=1`. */
  worldStage: string;
  /** Late dressing the home has asked for, and how much of it has landed and faded up. A still waits for both to match. */
  dressingDue: number;
  dressingIn: number;
  /** Which way the local raccoon faces, in radians, 0 towards +Z. */
  facing: number;
  /**
   * How fast the vehicle the player is driving is going, in metres a second,
   * and whether it is stopped enough to be got out of.
   *
   * A screenshot cannot prove a car moved: on a software renderer two
   * frames of the same street differ by the renderer as much as by the road.
   * These are what the walk-through spec reads instead, and like everything
   * else in this record they are only hung off the window behind `?debug=1`.
   */
  driveSpeedMps: number;
  driveParked: number;
  /** The street's people: full models drawn, flipbook figures drawn. */
  crowdNear: number;
  crowdFar: number;
  /** Metres from the lens to the nearest far copy drawn; never under `CROWD_LOD.farFromLens.neverM`. */
  crowdFarNearestM: number;
  /** People on screen not drawn, being too near the lens with no full model. */
  crowdLeftOut: number;
  /** Umbrellas drawn over the crowd this frame (sleet, rain). */
  crowdUmbrellas: number;
  /** Street motion drawn: lamp banners, facade cloths (washing, curtains), pigeons. */
  streetBanners: number;
  facadeCloths: number;
  pigeons: number;
  /** Triangles in one far figure, and GPU bytes the far crowd's textures hold. */
  crowdFarTriangles: number;
  crowdTextureBytes: number;
  /**
   * Where each counter in the current place is stood at, by venue id. The
   * venue walk reads it so it aims at the counter the game measures to,
   * rather than at a copy of the layout that goes stale when a street moves.
   */
  counters: Record<string, { readonly x: number; readonly z: number }>;
  /** Where each other raccoon was last drawn, by id, so a walk can go up to one. Debug only. */
  others: Record<string, { readonly x: number; readonly z: number }>;
  /** The first look: the lens and what each flatmate was doing at the last check of the line to it. Debug only. */
  firstLook: { readonly lens: readonly number[]; readonly mates: readonly string[] } | null;
  /**
   * How many raccoons were drawn at each level of detail this frame, full,
   * LOD1 and LOD2 (`perf/characterLod.ts`), counted afresh each frame.
   * The walk-through spec reads it.
   */
  characterLods: [number, number, number];
  /** Where each way out of the current place is used, by portal id, for the same walk. */
  portals: Record<string, { readonly x: number; readonly z: number }>;
  /**
   * The cost of the frame by graphics tier (`docs/QUALITY-BAR.md`), for the
   * cost harness: which tier is drawing, how many render passes the post
   * stack adds, and the textures and geometries resident on the GPU. Draw
   * calls and triangles above count every pass, shadow map included.
   */
  tier: string;
  postPasses: number;
  textures: number;
  geometries: number;
}

export const perfStats: PerfStats = {
  fps: 0,
  dpr: 1,
  drawCalls: 0,
  triangles: 0,
  paused: false,
  frames: 0,
  deviceDpr: 1,
  x: 0,
  z: 0,
  bodyX: 0,
  bodyY: 0,
  bodyZ: 0,
  bodyTiltDeg: 0,
  bodyPose: 'idle',
  bodyHipY: 0,
  bodyToeY: 0,
  cameraDistance: 0,
  cameraPitch: 0,
  cameraFov: 0,
  cameraArm: 0,
  cameraArmWanted: 0,
  playerBox: { left: 0, top: 0, right: 0, bottom: 0 },
  driver: 'nobody',
  inputDevice: 'none',
  stickPush: 0,
  raccoonsArriving: 0,
  nearestRaccoonM: Infinity,
  nearFadeMin: 1,
  cyclists: [],
  cameraLevel: 'room',
  roomShare: -1,
  doorsHung: 0,
  doorsOpen: 0,
  cameraYaw: 45,
  arrivalLook: 0,
  worldStage: 'code',
  dressingDue: 0,
  dressingIn: 0,
  facing: 0,
  driveSpeedMps: 0,
  driveParked: 0,
  crowdNear: 0,
  crowdFar: 0,
  crowdFarNearestM: Infinity,
  crowdLeftOut: 0,
  crowdUmbrellas: 0,
  streetBanners: 0,
  facadeCloths: 0,
  pigeons: 0,
  crowdFarTriangles: 0,
  crowdTextureBytes: 0,
  counters: {},
  others: {},
  firstLook: null,
  portals: {},
  characterLods: [0, 0, 0],
  tier: 'none',
  postPasses: 0,
  textures: 0,
  geometries: 0,
};

/**
 * Behind `?debug=1`, hang the same record off the window.
 *
 * This is how the pixel-ratio cap and the hidden-tab pause are checked from
 * the outside: a test can read the ratio the renderer settled on and watch
 * the frame counter stop. Without the flag nothing is attached, so there is
 * nothing on a player's window and nothing on a page a player can reach.
 */
declare global {
  interface Window {
    __roomatePerf?: PerfStats;
  }
}

export function exposeStatsForDebug(): void {
  if (!debugEnabled()) return;
  window.__roomatePerf = perfStats;
}

/** `?debug=1` and nothing else. The overlay never appears without it. */
export function debugEnabled(search: string = window.location.search): boolean {
  return new URLSearchParams(search).get('debug') === '1';
}

/**
 * `?debug=1&hour=21.5`: the hour the proof pack holds the game at, or null.
 * Read by the street's sky and by the game clock alike, so a screenshot's
 * HUD shows the hour its sky is lit for.
 */
export function debugHour(search: string = window.location.search): number | null {
  if (!debugEnabled(search)) return null;
  const raw = new URLSearchParams(search).get('hour');
  const value = raw === null ? Number.NaN : Number(raw);
  return Number.isFinite(value) && value >= 0 && value < 24 ? value : null;
}
