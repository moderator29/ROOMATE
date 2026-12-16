/**
 * The sipper's can, for every modelled body (any passenger may be the one
 * sipping): upright in his paw at the chest, and at the top of the sip its
 * rim at his own mouth, tipped back toward his face. Read off the posed
 * model as the game draws it, the can placed as `CarriedThing` places it.
 */

import { beforeAll, describe, expect, it } from 'vitest';
import { Quaternion, Vector3 } from 'three';
import { CHARACTERS, MOUTH_UNDER_NOSE_M } from '@roomate/content';
import { loadBody, type PosedBody } from '../clips/posedBody.testkit.ts';
import { socketDef } from '../wearSockets.ts';
import { heldPlacement } from './pawGrip.ts';

const CAST = CHARACTERS.flatMap((c) => (c.model === null ? [] : [{ id: c.id, model: c.model }]));

/** Seconds into `seated-sip`: the can at his chest, and at the top of the sip. */
const AT_CHEST_S = 0;
const AT_LIPS_S = 2.3;
/** How far the rim may be from the front of his mouth, metres: fur and lip. */
const RIM_TO_LIPS_M = 0.05;

interface Can {
  readonly base: Vector3;
  readonly top: Vector3;
  /** Base to top, unit length. */
  readonly up: Vector3;
}

function canIn(body: PosedBody): Can {
  const placement = heldPlacement('fizz-can');
  const hand = body.joint('mixamorigRightHand');
  if (placement === null || hand === undefined) throw new Error('no can in a right paw');
  const at = new Vector3();
  const turn = new Quaternion();
  hand.decompose(at, turn, new Vector3());
  const base = new Vector3(...placement.base)
    .add(new Vector3(...socketDef('hand-right').offset))
    .applyQuaternion(turn)
    .add(at);
  const up = new Vector3(1, 0, 0).applyQuaternion(turn);
  return { base, top: base.clone().addScaledVector(up, placement.length), up };
}

/** His mouth, in his head joint's frame: under his nose, the furthest-forward fur level with it. */
function mouthInHead(body: PosedBody): Vector3 {
  const head = body.joint('mixamorigHead');
  if (head === undefined) throw new Error('no head');
  const skull = new Vector3().setFromMatrixPosition(head);
  const snout = body.points.filter(
    (v) => Math.abs(v.x - skull.x) < 0.03 && v.y > skull.y - 0.04 && v.y < skull.y + 0.06,
  );
  const nose = snout.reduce((a, b) => (b.z > a.z ? b : a));
  const [down, back] = MOUTH_UNDER_NOSE_M;
  return new Vector3(nose.x, nose.y - down, nose.z - back).applyMatrix4(head.clone().invert());
}

describe.each(CAST)('$id sipping a can', ({ model }) => {
  let chest: Can;
  let lips: Can;
  let mouth: Vector3;
  beforeAll(async () => {
    const body = await loadBody(model);
    const local = mouthInHead(body.pose('idle', 0));
    chest = canIn(body.pose('seated-sip', AT_CHEST_S));
    const sip = body.pose('seated-sip', AT_LIPS_S);
    lips = canIn(sip);
    const head = sip.joint('mixamorigHead');
    if (head === undefined) throw new Error('no head');
    mouth = local.applyMatrix4(head);
  });

  it('holds it upright at his chest', () => {
    expect(chest.up.y).toBeGreaterThan(0.7);
  });

  it('puts its rim to his mouth at the top of the sip', () => {
    expect(lips.top.distanceTo(mouth)).toBeLessThan(RIM_TO_LIPS_M);
  });

  it('tips it back toward his face, not across it like a stick', () => {
    const toFace = new Vector3().subVectors(mouth, lips.base).normalize();
    expect(lips.up.dot(toFace)).toBeGreaterThan(0.7);
  });

  it('tips its base up, as a can is drunk from', () => {
    expect(lips.up.y).toBeLessThan(-0.15);
  });
});
