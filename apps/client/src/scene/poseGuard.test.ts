import { describe, expect, it } from 'vitest';
import { FLAT_3B, type AnimHint, type CharacterClip } from '@roomate/content';
import { restFrameFor } from '@roomate/sim';
import type { Motion } from './motion.ts';
import { guarded } from './poseGuard.ts';
import { expectPieces, pieceShown } from './seatDrawn.ts';

const sofa = FLAT_3B.objects.find(({ kind }) => kind === 'sofa');
const rest = sofa && restFrameFor(sofa, 'sit', 0);
if (sofa === undefined || rest === undefined) throw new Error('No sofa.');

const motion = (over: Partial<Motion>): Motion => ({
  x: 0,
  z: 0,
  facing: 0,
  speed: 0,
  action: null,
  ...over,
});

describe('the one door every pose comes in by', () => {
  it('stands up whoever sits or lies on nothing, by action or by clip', () => {
    for (const action of ['sit', 'lie'] satisfies AnimHint[]) {
      expect(guarded({ current: motion({ action }) }).current.action).toBeNull();
    }
    for (const clip of ['seated', 'seated-talk', 'seated-doze'] satisfies CharacterClip[]) {
      expect(guarded({ current: motion({ clip }) }).current.clip).toBeNull();
    }
  });

  it('leaves everybody else as he is', () => {
    const fine = [
      motion({ action: 'eat', clip: 'talk' }),
      motion({ action: 'sit', rest }),
      motion({ clip: 'seated', aboard: true }),
    ];
    for (const one of fine) expect(guarded({ current: one }).current).toBe(one);
  });

  it('keeps him on his feet until the sofa is on the screen, and then sits him', () => {
    const undo = expectPieces([sofa.id]);
    const { current: him } = { current: motion({ action: 'sit', rest }) };
    const seen = guarded({ current: him });
    expect([seen.current.action, seen.current.rest]).toEqual([null, null]);
    /* What the rig writes goes to the motion everybody else reads. */
    seen.current.stand = 0.2;
    expect(him.stand).toBe(0.2);
    pieceShown(sofa.id);
    expect(seen.current).toBe(him);
    undo();
  });
});
