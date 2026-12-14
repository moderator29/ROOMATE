/**
 * Work kit on the body: a tabard, a coat, an apron, a lanyard, a tool belt,
 * a pair of boots.
 *
 * Ruled on 14 December: a work costume is worn **over** a character's own
 * look for the length of a shift, and its small pieces hang on sockets. A
 * hard hat is a hat and goes through `WornItems` like any other; this is
 * the rest, which sit on the body rather than the head.
 *
 * The clothing cuts stay off the body (`WornItems`, `UNDRAWN`) because a
 * rigid shell round a raccoon read as a pack on his back. Kit is different
 * in kind: a tabard is two flat panels, an apron is one, a belt is a band
 * and a boot is a boot. Built that way and stretched to the trunk, hips or
 * foot each raccoon actually has — measured off the skin by `kitFit` — they
 * lie on the Gym Bro and the Student alike.
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3, type Group, type Object3D } from 'three';
import { GARMENT_FIT, workKitFor } from '@roomate/content';
import {
  KIT_SOCKET,
  characterFit,
  followFit,
  kitFit,
  mountFor,
  type KitFit,
  type KitPart,
  type SocketMount,
} from './wearSockets.ts';
import { garmentGeometry } from './garmentShapes.ts';
import { matte } from './wornMaterials.ts';

const B = GARMENT_FIT.body;
const K = GARMENT_FIT.kit;

/**
 * The body part each piece was drawn round at scale 1, in metres: across,
 * up, front to back. A raccoon's own measurement over this is the stretch.
 * The waist has no height of its own, so a belt keeps its proportions by
 * taking the stretch across.
 */
const DRAWN_FOR: Readonly<Record<KitPart, readonly [number, number | null, number]>> = {
  trunk: [B.halfWidth * 2, B.halfHeight * 2, B.halfDepth * 2],
  waist: [K.waist.width, null, K.waist.depth],
  'foot-left': [K.foot.width, K.foot.height, K.foot.length],
  'foot-right': [K.foot.width, K.foot.height, K.foot.length],
};

/** No stretch past these, so a measurement taken mid-load cannot blow a coat up. */
const STRETCH_MIN = 0.45;
const STRETCH_MAX = 2.6;

function stretch(measured: number, drawn: number): number {
  const ratio = measured / drawn;
  if (!Number.isFinite(ratio) || ratio <= 0) return 1;
  return Math.min(STRETCH_MAX, Math.max(STRETCH_MIN, ratio));
}

/** The stretch for one measured part, written into `into`. */
export function kitStretch(part: KitPart, size: KitFit['size'], into: Vector3): Vector3 {
  const [w, h, d] = DRAWN_FOR[part];
  const across = stretch(size[0], w);
  return into.set(across, h === null ? across : stretch(size[1], h), stretch(size[2], d));
}

export interface KitPieceProps {
  readonly itemId: string;
  readonly part: KitPart;
  readonly root: Object3D;
}

/**
 * One piece of kit following the part of the body it was measured on.
 *
 * Measured again twice a second until a measurement comes back — the model
 * arrives behind a Suspense boundary — and then only the follow runs each
 * frame. With no skeleton at all it still goes on, at the socket's own
 * height, so issued kit is never invisible.
 */
export function KitPiece({ itemId, part, root }: KitPieceProps): React.JSX.Element | null {
  const holder = useRef<Group>(null);
  const socket = KIT_SOCKET[part];
  const mount = useRef<SocketMount>(mountFor(root, socket));
  const fit = useRef<KitFit | null>(null);
  const since = useRef(99);
  const away = useRef(new Vector3());
  const kit = workKitFor(itemId);

  useFrame(() => {
    const piece = holder.current;
    if (!piece) return;
    since.current += 1;
    if (fit.current === null && since.current >= 30) {
      since.current = 0;
      if (mount.current.joint === null) mount.current = mountFor(root, socket);
      const joint = mount.current.joint;
      fit.current = joint === null ? null : kitFit(root, joint, part);
      if (fit.current === null) piece.scale.setScalar(characterFit(root));
      else kitStretch(part, fit.current.size, piece.scale);
    }
    const joint = mount.current.joint;
    if (joint === null || fit.current === null) {
      piece.position.set(...mount.current.offset);
      return;
    }
    followFit(joint, root, piece, fit.current, away.current.set(...fit.current.offset));
  });

  if (kit === undefined) return null;
  const built = garmentGeometry(kit.cut);
  /* A coat and a tabard change the silhouette on the floor; a card does not. */
  const shadow = kit.slot === 'body';
  return (
    <group ref={holder} name={`worn-${itemId}`}>
      <mesh geometry={built.main} material={matte(kit.colour)} castShadow={shadow} />
      {built.trim === null ? null : (
        <mesh geometry={built.trim} material={matte(kit.trim)} castShadow={shadow} />
      )}
    </group>
  );
}
