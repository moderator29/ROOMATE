/**
 * What the car gives up, and gets, while the lens is in the driver's seat.
 *
 * A lens has to stand back from the glass to have the dash and the wheel in
 * the picture, and from there a hatchback's roof is a lid over the top third
 * of an upright phone. So the front of the car over the window line is not
 * drawn from the seat, and two slim pieces stand in for it at the edge of the
 * glass: a dark pillar, and the mirror. They are placed by the screen's shape
 * (`DRIVER_EYE`), so the road is as open upright as held sideways.
 */

import {
  BufferAttribute,
  BufferGeometry,
  Group,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Vector3,
} from 'three';
import { DRIVER_EYE } from '@roomate/content';
import { byShape } from '../../../scene/camera/driveLens.ts';
import { join, pipe, put, softBox, tint } from '../build/geo.ts';
import { CABIN_COLOURS } from './cabin.ts';
import type { HeroCarRig } from './heroCar.ts';

const RAD = Math.PI / 180;

/** Whether a corner, in the cabin frame, is in the part the seat does without. */
export function overTheGlass(y: number, z: number): boolean {
  return y > DRIVER_EYE.open.above && z > DRIVER_EYE.open.behind;
}

/**
 * The same shape with the triangles the seat does without at the end of its
 * index, and how many corners come before them. Null when it has none.
 */
export function cutOpen(
  from: BufferGeometry,
  place: Matrix4,
): { readonly geometry: BufferGeometry; readonly kept: number } | null {
  const position = from.getAttribute('position');
  const index = from.getIndex();
  const count = index === null ? position.count : index.count;
  const at = new Vector3();
  const over: boolean[] = [];
  /* The door mirrors stand outside of this, and are kept whole. */
  const inside: boolean[] = [];
  for (let i = 0; i < position.count; i += 1) {
    at.fromBufferAttribute(position, i).applyMatrix4(place);
    over.push(overTheGlass(at.y, at.z));
    inside.push(Math.abs(at.x) < DRIVER_EYE.open.within);
  }
  const kept: number[] = [];
  const cut: number[] = [];
  for (let t = 0; t < count; t += 3) {
    const corners = [t, t + 1, t + 2].map((i) => (index === null ? i : index.getX(i)));
    const gone = corners.some((i) => over[i] === true) && corners.every((i) => inside[i] === true);
    (gone ? cut : kept).push(...corners);
  }
  if (cut.length === 0) return null;
  /* The corners are the car's own: only the order they are drawn in is new. */
  const geometry = new BufferGeometry();
  for (const [name, attribute] of Object.entries(from.attributes)) {
    geometry.setAttribute(name, attribute);
  }
  geometry.setIndex(new BufferAttribute(Uint32Array.from([...kept, ...cut]), 1));
  return { geometry, kept: kept.length };
}

/** A point off the eye: degrees to the left, degrees up, metres away. */
function off(left: number, up: number, far: number): readonly [number, number, number] {
  const flat = Math.cos(up * RAD) * far;
  return [Math.sin(left * RAD) * flat, Math.sin(up * RAD) * far, Math.cos(left * RAD) * flat];
}

/** The pillar, leaning out from the end of the dash to over his head: dark, with a paler inner edge. */
function pillar(): BufferGeometry {
  const { lean, far, thickM } = DRIVER_EYE.pillar;
  const steps = [-22, -6, 12, 32, 54];
  const line = (more: number, near: number): (readonly [number, number, number])[] =>
    steps.map((up) => off(more + (lean * (up + 14)) / 68, up, far - near));
  return join([
    tint(pipe(line(1.2, 0), thickM, 10, 14), CABIN_COLOURS.dashTop),
    tint(pipe(line(-0.4, 0.012), thickM * 0.42, 8, 14), CABIN_COLOURS.vinylDark),
  ]);
}

function mirror(): BufferGeometry {
  const { wideM } = DRIVER_EYE.mirror;
  const tall = wideM * 0.27;
  return join([
    tint(put(softBox(wideM, tall, 0.022, 16), {}), CABIN_COLOURS.black),
    tint(
      put(softBox(wideM * 0.92, tall * 0.76, 0.004, 12), { at: [0, 0, -0.0125] }),
      CABIN_COLOURS.metalDark,
    ),
    tint(
      pipe(
        [
          [0, tall * 0.4, 0.01],
          [0, tall * 1.6, 0.03],
          [0, tall * 5, 0.05],
        ],
        0.005,
        6,
        6,
      ),
      CABIN_COLOURS.black,
    ),
  ]);
}

export interface SeatView {
  /** Open the front for the seat, or put the car back whole. `aspect` is the screen's. */
  readonly show: (open: boolean, aspect: number) => void;
  readonly dispose: () => void;
}

/** Ready a built car, doors shut, to be looked out of. */
export function seatViewOf(rig: HeroCarRig): SeatView {
  rig.fitted.updateMatrixWorld(true);
  const toCabin = rig.cabin.matrixWorld.clone().invert();
  const place = new Matrix4();
  const parts: { readonly geometry: BufferGeometry; readonly kept: number }[] = [];
  rig.sprung.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const mesh = node as Mesh<BufferGeometry>;
    const made = cutOpen(mesh.geometry, place.multiplyMatrices(toCabin, mesh.matrixWorld));
    if (made === null) return;
    mesh.geometry = made.geometry;
    parts.push(made);
  });

  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  const edge = new Group();
  edge.name = 'seat-view';
  edge.position.set(...DRIVER_EYE.at);
  edge.visible = false;
  const [post, glass] = [pillar(), mirror()].map((geometry) => {
    const mesh = new Mesh(geometry, material);
    mesh.userData['roomateNoSnow'] = true;
    edge.add(mesh);
    return mesh;
  });
  rig.cabin.add(edge);

  let open = false;
  return {
    show: (asked, aspect) => {
      if (asked && post !== undefined && glass !== undefined) {
        post.rotation.y = byShape(aspect, 'pillar') * RAD;
        glass.rotation.x = -byShape(aspect, 'mirrorUp') * RAD;
        /* Square to the glass wherever it hangs, so it never looks crooked. */
        glass.position.set(
          ...off(-byShape(aspect, 'mirrorOut'), byShape(aspect, 'mirrorUp'), DRIVER_EYE.mirror.far),
        );
      }
      if (asked === open) return;
      open = asked;
      edge.visible = asked;
      for (const { geometry, kept } of parts) {
        geometry.setDrawRange(0, asked ? kept : Number.POSITIVE_INFINITY);
      }
    },
    dispose: () => {
      for (const { geometry } of parts) geometry.dispose();
      post?.geometry.dispose();
      glass?.geometry.dispose();
      material.dispose();
    },
  };
}
