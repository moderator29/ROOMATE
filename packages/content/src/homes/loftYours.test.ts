/** Your room, held: a bed cut for a raccoon, his way in, and nothing he must climb over to use it. */

import { describe, expect, it } from 'vitest';
import { STAGE_HOME } from '../stage.js';
import { LOFT_3B, LOFT_CUT } from './loft-3b.js';
import { LOFT_YOURS, YOUR_CAT, YOUR_DOOR } from './loftYours.js';

const by = (id: string) => {
  const found = LOFT_YOURS.find((o) => o.id === `loft-yours-${id}`);
  if (found === undefined) throw new Error(`no ${id} in your room`);
  return found;
};
/** An object's box on the floor, turned with it. */
const box = (o: (typeof LOFT_YOURS)[number]) => {
  const turn = (o.rotation * Math.PI) / 180;
  const w = Math.abs(o.width * Math.cos(turn)) + Math.abs(o.depth * Math.sin(turn));
  const d = Math.abs(o.width * Math.sin(turn)) + Math.abs(o.depth * Math.cos(turn));
  return { x: [o.x - w / 2, o.x + w / 2], z: [o.z - d / 2, o.z + d / 2] } as const;
};
const RADIUS = 0.3;

describe('your room', () => {
  it('has a bed to lie on: the mattress at 0.40 m, his head on the pillow, his feet inside it', () => {
    const bed = by('bed');
    const [lie] = bed.restAt ?? [];
    expect(bed.height).toBe(0.4);
    expect(lie).toMatchObject({ pose: 'lie', surfaceY: 0.4, facing: 0 });
    const { x, z } = box(bed);
    expect(lie?.x).toBeGreaterThan(x[0]);
    expect(lie?.x).toBeLessThan(x[1]);
    expect(z[1] - (lie?.z ?? 0)).toBeGreaterThan(1.2);
  });

  it('gives him something to do at each of them: the bed, the wardrobe and the desk', () => {
    for (const id of ['bed', 'wardrobe', 'desk']) {
      expect(by(id).verbs?.length, id).toBeGreaterThan(0);
      expect(by(id).interactAt, id).toBeDefined();
    }
    expect(by('desk').height).toBe(LOFT_CUT.table);
  });

  it('leaves where he stands, and his way in, clear of anything solid', () => {
    const solid = LOFT_YOURS.filter((o) => o.solid);
    const spots = [
      { x: YOUR_DOOR.x, z: 12.9 },
      { x: YOUR_DOOR.x, z: 14 },
      ...['bed', 'wardrobe', 'desk'].map((id) => by(id).interactAt ?? { x: 0, z: 0 }),
    ];
    for (const spot of spots) {
      for (const o of solid) {
        const { x, z } = box(o);
        const dx = Math.max(x[0] - spot.x, spot.x - x[1], 0);
        const dz = Math.max(z[0] - spot.z, spot.z - z[1], 0);
        expect(
          Math.hypot(dx, dz),
          `${o.id} at ${String(spot.x)}, ${String(spot.z)}`,
        ).toBeGreaterThan(RADIUS - 0.02);
      }
    }
  });

  it('has the boxes creation sent him off with, at the size they were', () => {
    const [his] = STAGE_HOME.boxes;
    const held = by('box');
    expect([held.width, held.height, held.depth]).toEqual([...his.size]);
    expect(by('socks').elevation).toBe(held.height);
  });

  it('has the cat asleep in the case, not beside it', () => {
    const { x, z } = box(by('case'));
    expect(YOUR_CAT.at[0]).toBeGreaterThan(x[0]);
    expect(YOUR_CAT.at[0]).toBeLessThan(x[1]);
    expect(YOUR_CAT.at[2]).toBeGreaterThan(z[0]);
    expect(YOUR_CAT.at[2]).toBeLessThan(z[1]);
  });

  it('stands everything inside its own room', () => {
    const room = LOFT_3B.rooms.find((r) => r.id === 'loft-yours');
    if (room === undefined) throw new Error('you have no room');
    for (const o of LOFT_YOURS) {
      const { x, z } = box(o);
      /* A window stands in the wall itself. */
      const wall = o.kind === 'glazing' ? 0.1 : 0;
      expect(x[0], o.id).toBeGreaterThanOrEqual(room.x[0] - wall);
      expect(x[1], o.id).toBeLessThanOrEqual(room.x[1]);
      expect(z[0], o.id).toBeGreaterThanOrEqual(room.z[0]);
      expect(z[1], o.id).toBeLessThanOrEqual(room.z[1]);
    }
  });
});
