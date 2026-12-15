import { describe, expect, it } from 'vitest';
import { FLAT_3B, GATE_SCENE } from '@roomate/content';
import { scriptScene } from '@roomate/sim';
import { blockScene, poseAt } from './blocking.ts';

const scene = scriptScene(GATE_SCENE);
const blocking = blockScene(scene.directions, GATE_SCENE, FLAT_3B, scene.endMs);
const actor = (t: number, id: string) => poseAt(blocking, t).actors.find((a) => a.id === id);

describe('blockScene and poseAt', () => {
  it('reads the same frame for the same moment', () => {
    expect(poseAt(blocking, 12_345)).toEqual(poseAt(blocking, 12_345));
  });

  it('keeps the owner and the witness off stage until they walk in', () => {
    expect(actor(1000, 'gymbro')?.onStage).toBe(false);
    expect(actor(1000, 'influencer')?.onStage).toBe(false);
    expect(actor(1000, 'freeloader')?.onStage).toBe(true);
    expect(actor(16_000, 'gymbro')?.onStage).toBe(true);
  });

  it('walks the culprit to his mark at the fridge', () => {
    const at = actor(10_000, 'freeloader');
    expect(at?.x).toBeCloseTo(8.55, 1);
    expect(at?.z).toBeCloseTo(1.35, 1);
    expect(actor(5000, 'freeloader')?.speed ?? 0).toBeGreaterThan(0);
  });

  it('shows the lines as bubbles, one at a time per mouth', () => {
    const lines = poseAt(blocking, 16_500).bubbles.map((b) => b.line);
    expect(lines).toContain('That was mine. It had my name on it.');
    for (const b of blocking.bubbles) {
      const overlap = blocking.bubbles.filter(
        (o) => o.who === b.who && o !== b && o.from < b.to && b.from < o.to,
      );
      expect(overlap).toEqual([]);
    }
  });

  it('puts the sauce on his face and keeps it there', () => {
    const props = poseAt(blocking, 40_000).props;
    expect(props).toContainEqual(
      expect.objectContaining({
        prop: 'sauce-face',
        place: { kind: 'face', who: 'freeloader' },
      }),
    );
  });

  it('acts through the adapter: the excuse is a call, the catch a freeze', () => {
    expect(actor(13_700, 'freeloader')?.clip).toBe('caught-freeze');
    expect(actor(41_500, 'freeloader')?.clip).toBe('fake-call');
    expect(actor(13_700, 'freeloader')?.expression).toBe('surprised');
  });
});
