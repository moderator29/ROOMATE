/**
 * Every seat in every interior, under every body in the cast.
 *
 * The founder has reported the same thing since the 8th: legs standing on
 * the sofa, legs through the cushion. Each spot was fixed and the next one
 * was wrong, so this asks the furniture that is really drawn: the cushion is
 * where content says, the hips are on it, both shins hang clear of it, and
 * no foot is under the floor. Whatever clip has the rest of him.
 */

import { beforeAll, describe, expect, it } from 'vitest';
import { Line3, Vector3 } from 'three';
import { CHARACTERS, INTERIORS, REST, type InteriorObjectDef } from '@roomate/content';
import { restAnchorsFor, restFrameFor } from '@roomate/sim';
import { seatGeometry } from '../props/seatGeometry.testkit.ts';
import { loadBody, type LoadedBody, type PosedBody } from './posedBody.testkit.ts';

interface Seat {
  readonly name: string;
  readonly object: InteriorObjectDef;
  readonly index: number;
}

/** One of each shape: a thousand identical gate seats are one seat. */
function everySeat(): Seat[] {
  const seen = new Map<string, Seat>();
  for (const [place, interior] of Object.entries(INTERIORS)) {
    for (const object of interior.objects) {
      restAnchorsFor(object, 'sit').forEach((anchor, index) => {
        const { kind, width, depth, height } = object;
        const key = [kind, width, depth, height, anchor.surfaceY, 'kit' in object ? object.kit : '']
          .map(String)
          .join('/');
        if (!seen.has(key)) seen.set(key, { name: `${place}/${object.id}`, object, index });
      });
    }
  }
  return [...seen.values()];
}

const SEATS = everySeat();
const BODIES = CHARACTERS.flatMap((c) => (c.model === null ? [] : [{ id: c.id, url: c.model }]));

function place(body: PosedBody, bone: string): Vector3 {
  const matrix = body.joint(`mixamorig${bone}`);
  if (matrix === undefined) throw new Error(`no ${bone}`);
  return new Vector3().setFromMatrixPosition(matrix);
}

describe('every seat, every body', () => {
  const cast = new Map<string, LoadedBody>();
  beforeAll(async () => {
    for (const { id, url } of BODIES) cast.set(id, await loadBody(url));
  }, 120_000);

  it('finds the seats', () => {
    expect(SEATS.length).toBeGreaterThan(20);
  });

  it('lays both paws on his own thighs on a chair, sat with nothing to do', () => {
    const wrong: string[] = [];
    const chair = SEATS.find(({ object }) => object.kind === 'chair');
    const frame = chair === undefined ? undefined : restFrameFor(chair.object, 'sit', 0);
    if (frame === undefined) throw new Error('No chair to sit on.');
    for (const [id, loaded] of cast) {
      const body = loaded.sit(frame, 'seated');
      for (const side of ['Left', 'Right']) {
        const [hip, knee, wrist] = ['UpLeg', 'Leg', 'Hand'].map((b) => place(body, side + b));
        if (hip === undefined || knee === undefined || wrist === undefined) continue;
        const on = new Line3(hip, knee).closestPointToPoint(wrist, true, new Vector3());
        const beside = Math.hypot(wrist.x - on.x, wrist.z - on.z);
        const over = wrist.y - on.y;
        if (beside > 0.05 || over < 0.08 || over > 0.17) {
          wrong.push(`${id} ${side}: ${beside.toFixed(2)} off, ${over.toFixed(2)} over`);
        }
      }
    }
    expect(wrong).toEqual([]);
  });

  it('knows where the drawn cushion is, sits on it, and hangs both shins clear of it', async () => {
    const wrong: string[] = [];
    for (const { name, object, index } of SEATS) {
      const frame = restFrameFor(object, 'sit', index);
      if (frame === undefined) continue;
      const surface = frame.origin.y + REST.sitSink;
      const lift = object.elevation ?? 0;
      const drawn = await seatGeometry(object);
      for (const { id } of BODIES) {
        const loaded = cast.get(id);
        if (loaded === undefined) continue;
        for (const clip of ['seated', 'argue-point']) {
          const body = loaded.sit(frame, clip);
          const said = (what: string): void => {
            wrong.push(`${name} ${id} ${clip}: ${what}`);
          };
          /* Across him too: a slatted bench has gaps. */
          const tops = [-0.09, -0.05, 0, 0.05, 0.09].flatMap(
            (d) =>
              drawn.topAt(
                body.hip.x + d * Math.sin(frame.facing),
                body.hip.z + d * Math.cos(frame.facing),
                surface - lift + 0.12,
              ) ?? [],
          );
          const top = tops.length === 0 ? null : Math.max(...tops);
          if (top === null || Math.abs(top + lift - surface) > 0.055) {
            said(`cushion drawn at ${String(top?.toFixed(2))}, content says ${surface.toFixed(2)}`);
          }
          const over = body.hip.y - surface;
          const meant = frame.hipOver ?? REST.sitHipOverSeatM;
          if (Math.abs(over - meant) > 0.04) said(`hips ${over.toFixed(2)} over the cushion`);
          for (const side of ['Left', 'Right']) {
            const knee = place(body, `${side}Leg`);
            const ankle = place(body, `${side}Foot`);
            if (knee.y < surface - 0.02) said(`${side} knee sunk`);
            if (ankle.y < 0.05) said(`${side} foot under the floor`);
            for (let t = 0.1; t <= 1; t += 0.1) {
              const shin = knee.clone().lerp(ankle, t);
              const under = drawn.topAt(shin.x, shin.z, knee.y);
              if (under !== null && under + lift > shin.y + 0.01) {
                said(`${side} shin inside the seat`);
                break;
              }
            }
          }
        }
      }
    }
    expect(wrong.slice(0, 400)).toEqual([]);
  }, 300_000);
});
