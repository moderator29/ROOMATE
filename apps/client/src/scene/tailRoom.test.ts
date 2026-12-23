import { describe, expect, it } from 'vitest';
import { SkinnedMesh } from 'three';
import { CHARACTERS, FUR_LIFE } from '@roomate/content';
import { loadFile } from './clips/posedBody.testkit.ts';
import { markFur } from './furLife.ts';
import { withinRoom, type TailRoom } from './tailRoom.ts';
import { bindPlace, mendWeights } from './tailWeights.ts';

async function roomOf(id: string): Promise<TailRoom | null> {
  const model = CHARACTERS.find((one) => one.id === id)?.model ?? null;
  if (model === null) return null;
  const { scene } = await loadFile(model);
  mendWeights(scene);
  let room: TailRoom | null = null;
  scene.traverse((node) => {
    if (!(node instanceof SkinnedMesh)) return;
    const mesh = node as SkinnedMesh;
    const hips = bindPlace(mesh, /Hips$/);
    if (hips !== null) room = markFur(mesh.geometry, hips, bindPlace(mesh, /Head$/)).room;
  });
  return room;
}

describe('the room a tail has to swing in', () => {
  it('is short on the side where the Boss is joined to his, and full for a free one', async () => {
    const { most } = FUR_LIFE.room;
    const boss = await roomOf('boss');
    /* Left to go the whole way it caved in: 75% of its volume at 0.8 radians. */
    expect(boss?.plus).toBeLessThan(0.75);
    expect(boss?.minus).toBeCloseTo(most, 5);
    expect(await roomOf('rider')).toEqual({ minus: most, plus: most });
  });

  it('leaves a small swing alone and never lets a big one past the end', () => {
    const room = { minus: 1.2, plus: 0.6 };
    expect(withinRoom(0.2, room)).toBe(0.2);
    expect(withinRoom(-0.5, room)).toBe(-0.5);
    let before = 0;
    for (let angle = 0; angle < 3; angle += 0.05) {
      const now = withinRoom(angle, room);
      expect(now).toBeLessThanOrEqual(room.plus);
      expect(now).toBeGreaterThanOrEqual(before);
      before = now;
    }
  });
});
