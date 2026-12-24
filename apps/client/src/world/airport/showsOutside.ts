/**
 * Which side of the terminal shows through its glass, from where the lens is.
 *
 * The hall is glazed all round and closed above, so the field and the
 * forecourt are only ever seen through a pane. A side none of whose panes is
 * in the picture is not drawn at all, nor one that everything in the picture
 * leads away from: through the hall's east end he sees the road or the field,
 * and seldom both. The picture is taken a little wider than
 * it is, so on the quickest turn a side is there before its glass is.
 */

import { Box3, Frustum, Matrix4, Vector3, type PerspectiveCamera } from 'three';
import { HALL } from './buildings/hallCeilingShape.ts';

export type OutsideOf = 'field' | 'front';

/** The panes of a side: from the floor to where the ceiling begins, and at the hall's two ends up to its crown. */
const EAVES = HALL.eaves + 0.6;
const CROWN = HALL.eaves + HALL.rise + 0.6;
const pane = (x0: number, x1: number, z0: number, z1: number, top: number): Box3 =>
  new Box3(new Vector3(x0, 0, z0), new Vector3(x1, top, z1));
const ENDS = [
  pane(HALL.x0 - 0.5, HALL.x0, HALL.z0, HALL.z1, CROWN),
  pane(HALL.x1, HALL.x1 + 0.5, HALL.z0, HALL.z1, CROWN),
];
const PANES: Readonly<Record<OutsideOf, readonly Box3[]>> = {
  field: [pane(HALL.x0, HALL.x1, HALL.z0 - 0.5, HALL.z0, EAVES), ...ENDS],
  front: [pane(HALL.x0, HALL.x1, HALL.z1, HALL.z1 + 0.5, EAVES), ...ENDS],
};

/** Nearer the glass than this the lens may look past its edge, metres. */
const AT_THE_GLASS_M = 0.4;
/** The picture as it is here, against as wide as it is judged: some seven degrees more to every side. */
const WIDER = 0.7;

const CORNERS = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
] as const;
const ray = new Vector3();

const picture = new Frustum();
const seen = new Matrix4();

/** Reads the camera's own matrices: call it once they are this frame's. */
export function showsOutside(camera: PerspectiveCamera, into: Record<OutsideOf, boolean>): void {
  const { x, y, z } = camera.position;
  const inside =
    x > HALL.x0 + AT_THE_GLASS_M &&
    x < HALL.x1 - AT_THE_GLASS_M &&
    z > HALL.z0 + AT_THE_GLASS_M &&
    z < HALL.z1 - AT_THE_GLASS_M &&
    y < CROWN;
  if (!inside) {
    into.field = true;
    into.front = true;
    return;
  }
  seen.copy(camera.projectionMatrix);
  for (const at of [0, 5, 8, 9]) seen.elements[at] = (seen.elements[at] ?? 0) * WIDER;
  picture.setFromProjectionMatrix(seen.multiply(camera.matrixWorldInverse));
  const through = (box: Box3): boolean => picture.intersectsBox(box);
  /* The most any line of sight goes to the north and to the south: at the picture's corners. */
  let [north, south] = [false, false];
  const back = seen.invert();
  for (const [left, up] of CORNERS) {
    const along = ray.set(left, up, 0.5).applyMatrix4(back).z - z;
    north ||= along < 0;
    south ||= along > 0;
  }
  into.field = north && PANES.field.some(through);
  into.front = south && PANES.front.some(through);
}
