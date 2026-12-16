import { describe, expect, it } from 'vitest';
import { CULPRIT_CHOICES } from './types.js';
import { KITCHEN_3AM_FREEZE, OWNER_VOICE, kitchen3amPlay } from './kitchen3amPlay.js';

const CAST = { thief: 'boss', owner: 'billpayer', third: 'bosslady' } as const;

describe('the 3am kitchen thief in play', () => {
  it('runs to the catch and holds there before an answer', () => {
    const { scene } = kitchen3amPlay(CAST, null);
    expect(scene.seconds).toBe(KITCHEN_3AM_FREEZE);
    expect(scene.cast.map((m) => m.id)).toEqual(['boss', 'billpayer', 'bosslady']);
    for (const member of scene.cast) {
      for (const beat of member.blocking) expect(beat.to).toBeLessThanOrEqual(KITCHEN_3AM_FREEZE);
    }
    // The accusation hangs over the owner while the player chooses.
    expect(
      scene.lines.some(
        (l) => l.who === 'billpayer' && l.from < KITCHEN_3AM_FREEZE && l.to > KITCHEN_3AM_FREEZE,
      ),
    ).toBe(true);
  });

  for (const choice of CULPRIT_CHOICES) {
    for (const landed of [true, false]) {
      it(`plays the ${choice} ending (${landed ? 'landed' : 'flopped'}) with the real cast`, () => {
        const { scene, thiefEnds } = kitchen3amPlay(CAST, { choice, landed });
        expect(scene.seconds).toBeGreaterThan(KITCHEN_3AM_FREEZE + 5);
        const ids = new Set(scene.cast.map((m) => m.id));
        for (const member of scene.cast) {
          expect(member.blocking[0]?.from).toBe(0);
          member.blocking.forEach((beat, i) => {
            expect(beat.to).toBeGreaterThan(beat.from);
            const next = member.blocking[i + 1];
            if (next !== undefined) expect(next.from).toBeCloseTo(beat.to, 5);
            if (typeof beat.look === 'string') expect(ids.has(beat.look)).toBe(true);
          });
        }
        for (const line of scene.lines) {
          expect(ids.has(line.who)).toBe(true);
          expect(line.text.split(/\s+/).length).toBeLessThanOrEqual(12);
        }
        expect(scene.camera.at(-1)?.t).toBeCloseTo(scene.seconds, 0);
        expect(thiefEnds).toHaveLength(2);
      });
    }
  }

  it('lets the blame fall on nobody when nobody else is home', () => {
    const { scene } = kitchen3amPlay({ ...CAST, third: null }, { choice: 'blame', landed: false });
    expect(scene.cast).toHaveLength(2);
    expect(scene.lines.at(-1)?.who).toBe('billpayer');
  });

  it('gives each owner his own comebacks, all short', () => {
    for (const voice of Object.values(OWNER_VOICE)) {
      for (const line of Object.values(voice ?? {}) as string[]) {
        expect(line.split(/\s+/).length).toBeLessThanOrEqual(12);
      }
    }
    expect(OWNER_VOICE.billpayer?.run).not.toBe(OWNER_VOICE.bosslady?.run);
  });
});
