/**
 * What the car gives up, and gets, while the lens is in the driver's seat.
 *
 * A lens has to stand back from the glass to have the dash and the wheel in
 * the picture, and from there a hatchback's roof is a lid over the top third
 * of an upright phone. So the front of the car over the window line is not
 * drawn from the seat, and slim pieces stand in for it at the edge of the
 * glass: a dark pillar, and
 * the roof's edge with the mirror on it. They are placed by the screen's shape
 * (`DRIVER_EYE`), so the road is as open upright as held sideways.
 */

import {
  BufferAttribute,
  BufferGeometry,
  Group,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Vector3,
  Color,
} from 'three';
import { DRIVER_EYE } from '@roomate/content';
import { byShape } from '../../../scene/camera/driveLens.ts';
import { join, pipe, softBox, tint } from '../build/geo.ts';
import { CABIN_COLOURS } from './cabin.ts';
import { cabinTextures } from './cabinTextures.ts';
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

/** The mirror's case and its stalk. The stalk runs up past the roof's edge, which hides its end. */
function mirrorCase(): BufferGeometry {
  const { wideM } = DRIVER_EYE.mirror;
  const tall = wideM * 0.27;
  return join([
    tint(softBox(wideM, tall, 0.022, 16), CABIN_COLOURS.black),
    tint(
      pipe(
        [
          [0, tall * 0.4, 0.01],
          [0, tall * 1.4, 0.02],
          [0, tall * 4, 0.03],
        ],
        0.0065,
        6,
        6,
      ),
      CABIN_COLOURS.black,
    ),
  ]);
}

/** The glass in it, looking back at him. */
function mirrorGlass(): PlaneGeometry {
  const { wideM } = DRIVER_EYE.mirror;
  const made = new PlaneGeometry(wideM * 0.92, wideM * 0.2);
  const uv = made.getAttribute('uv');
  for (let i = 0; i < uv.count; i += 1) uv.setX(i, 0.5 - (uv.getX(i) - 0.5) * 0.45);
  made.rotateY(Math.PI);
  made.translate(0, 0, -0.0125);
  return made;
}

export interface SeatView {
  /** Open the front for the seat, or put the car back whole. `aspect` is the screen's, `night` how dark it is. */
  readonly show: (open: boolean, aspect: number, night: number) => void;
  readonly dispose: () => void;
}

/** Ready a built car to be looked out of. */
export function seatViewOf(rig: HeroCarRig): SeatView {
  /* Measured with every door shut: he is still getting in, and an open door's frame was left up. */
  const doors = Object.values(rig.doors);
  const swung = doors.map((door) => door.rotation.y);
  for (const door of doors) door.rotation.y = 0;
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
  doors.forEach((door, i) => {
    door.rotation.y = swung[i] ?? 0;
  });

  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  const edge = new Group();
  edge.name = 'seat-view';
  edge.position.set(...DRIVER_EYE.at);
  edge.visible = false;
  const behind = cabinTextures().behind.clone();
  /* After dark the same street with its windows and lamps lit, over the day's put out. */
  const dark = cabinTextures().behindNight.clone();
  const silver = new MeshStandardMaterial({
    ...{ map: behind, emissiveMap: dark, emissive: new Color('#ffffff') },
    ...{ emissiveIntensity: 0, roughness: 0.35 },
  });
  const piece = (geometry: BufferGeometry, look = material): Mesh => {
    const mesh = new Mesh(geometry, look);
    mesh.userData['roomateNoSnow'] = true;
    return mesh;
  };
  const post = piece(pillar());
  const mirror = piece(mirrorCase());
  mirror.add(piece(mirrorGlass(), silver));
  const roof = piece(tint(softBox(...DRIVER_EYE.roof.size, 12, 9), DRIVER_EYE.roof.lining));
  edge.add(post, mirror, roof);
  rig.cabin.add(edge);

  /* What the cabin's own pieces shade is seen from in here and nowhere else. */
  const shading: Mesh[] = [];
  rig.sprung.traverse((node) => {
    if (node instanceof Mesh && node.name.startsWith('cabin.') && node.name !== 'cabin.mirror') {
      shading.push(node as Mesh);
    }
  });

  let open = false;
  let shades = false;
  return {
    show: (asked, aspect, night) => {
      if (asked) {
        const { aheadM, size } = DRIVER_EYE.roof;
        const up = byShape(aspect, 'mirrorUp');
        post.rotation.y = byShape(aspect, 'pillar') * RAD;
        mirror.position.set(...off(-byShape(aspect, 'mirrorOut'), up, DRIVER_EYE.mirror.far));
        mirror.rotation.x = -up * RAD;
        roof.position.set(
          0,
          Math.tan(byShape(aspect, 'roof') * RAD) * aheadM,
          aheadM - size[2] / 2,
        );
        /* The street behind goes by as he turns. */
        behind.offset.x = (rig.root.parent?.rotation.y ?? 0) / Math.PI;
        dark.offset.x = behind.offset.x;
        silver.color.setScalar(1 - night);
        silver.emissiveIntensity = night;
      }
      /* By day only: under the moon the dials light it, and the sun's shadows are what is seen. */
      const wanted = asked && night < 0.5;
      if (wanted !== shades) for (const mesh of shading) mesh.castShadow = wanted;
      shades = wanted;
      if (asked === open) return;
      open = asked;
      edge.visible = asked;
      for (const { geometry, kept } of parts) {
        geometry.setDrawRange(0, asked ? kept : Number.POSITIVE_INFINITY);
      }
    },
    dispose: () => {
      for (const { geometry } of parts) geometry.dispose();
      edge.traverse((node) => {
        if (node instanceof Mesh) (node as Mesh).geometry.dispose();
      });
      material.dispose();
      silver.dispose();
      behind.dispose();
      dark.dispose();
    },
  };
}
