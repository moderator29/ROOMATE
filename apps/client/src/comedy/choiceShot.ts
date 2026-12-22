/**
 * Where the picture has to stand for a choice: the faces of the two it is
 * between, whole and close, in the part of the screen the sheet leaves.
 *
 * Arithmetic only, in CSS pixels, so it can be tested without a camera.
 */

export interface Rect {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** A window on the camera's own picture: its corner, and its size as a share of the whole. */
export interface Shot {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

export const WHOLE: Shot = { x: 0, y: 0, scale: 1 };

/** The scene's share of an upright screen, from the top (the founder's lead, 22 December). */
const SCENE_SHARE = 0.55;
/** Under the top row, and off the edges and the sheet. */
const TOP = 104;
const EDGE = 20;
/** How much of that room the faces fill, and how far the picture may move for it. */
const FILL = { wide: 0.84, tall: 0.86 } as const;
const CLOSEST = 0.72;
const FARTHEST = 1.5;

/** The room the sheet leaves the scene, whichever edge it stands on. */
export function sceneRoom(width: number, height: number, sheet: Rect | null): Rect {
  const along = sheet !== null && sheet.left < width / 2;
  const right = sheet !== null && !along ? sheet.left : width;
  const bottom = along
    ? Math.min(height * SCENE_SHARE, sheet.top)
    : width > height
      ? height
      : height * SCENE_SHARE;
  return {
    left: EDGE,
    top: Math.min(TOP, height * 0.2),
    right: right - EDGE,
    bottom: bottom - EDGE,
  };
}

/** What it would take to fit `faces` in `room`: over one is further back. */
function scaleOf(faces: Rect, room: Rect): number {
  const wide = (faces.right - faces.left) / ((room.right - room.left) * FILL.wide);
  const tall = (faces.bottom - faces.top) / ((room.bottom - room.top) * FILL.tall);
  return Math.max(wide, tall, CLOSEST);
}

/**
 * The shot that puts the player, and whoever it is about, in the middle of
 * `room` as large as fits. Where the two are too far apart for one picture
 * the player keeps it: a card never lands on him.
 */
export function shotOf(player: Rect, other: Rect | null, room: Rect): Shot {
  const pair =
    other === null
      ? player
      : {
          left: Math.min(player.left, other.left),
          right: Math.max(player.right, other.right),
          top: Math.min(player.top, other.top),
          bottom: Math.max(player.bottom, other.bottom),
        };
  const faces = scaleOf(pair, room) > FARTHEST ? player : pair;
  const scale = Math.min(scaleOf(faces, room), FARTHEST);
  return {
    x: (faces.left + faces.right) / 2 - ((room.left + room.right) / 2) * scale,
    y: (faces.top + faces.bottom) / 2 - ((room.top + room.bottom) / 2) * scale,
    scale,
  };
}
