import { describe, expect, it } from 'vitest';
import { COPILOT_ACTIONS } from '@roomate/content';
import {
  answerQuestion,
  registryPlaceSource,
  type CopilotProposal,
  type CopilotContext,
} from '@roomate/sim';
import { dispatchProposal, type NosyEffects } from './dispatch.ts';

/** Effects that only record what they were asked to do. */
function recorder(): { effects: NosyEffects; calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    effects: {
      openMap: () => calls.push('map'),
      openWallet: () => calls.push('wallet'),
      openJobBoard: () => calls.push('jobs'),
      planTrip: (id) => calls.push(`trip:${id}`),
    },
  };
}

const CONTEXT: CopilotContext = { clock: { day: 3, minuteOfDay: 9 * 60 } };

/** Every proposal Nosy makes across a spread of questions. */
const PROPOSALS: readonly CopilotProposal[] = [
  'Where can I eat?',
  'Where is the Green Crate?',
  'places nearby',
  'what is my balance',
  'What work is on now?',
  'take me to the market hall',
].flatMap(
  (question) =>
    answerQuestion(
      question,
      { ...CONTEXT, money: { balanceMinor: 0, rentPaidThroughDay: 0 } },
      registryPlaceSource,
    ).proposals,
);

describe('nothing consequential runs without a confirm', () => {
  it('has consequential proposals to test against', () => {
    expect(PROPOSALS.some((p) => p.consequential)).toBe(true);
    expect(PROPOSALS.some((p) => !p.consequential)).toBe(true);
  });

  it('a tap on a consequential action does nothing but ask for the confirm card', () => {
    for (const proposal of PROPOSALS.filter((p) => p.consequential)) {
      const { effects, calls } = recorder();
      expect(dispatchProposal(proposal, false, effects)).toBe('needs-confirm');
      expect(calls).toEqual([]);
    }
  });

  it('the confirm card runs it, through the game’s own trip planner', () => {
    const go = PROPOSALS.find((p) => p.action === 'go-here');
    if (go === undefined) throw new Error('Nosy offered no journey to test.');
    const { effects, calls } = recorder();
    expect(dispatchProposal(go, true, effects)).toBe('ran');
    expect(calls).toEqual([`trip:${go.target.id}`]);
  });

  it('looking actions run on a tap and never plan a trip', () => {
    for (const proposal of PROPOSALS.filter((p) => !p.consequential)) {
      const { effects, calls } = recorder();
      expect(dispatchProposal(proposal, false, effects)).toBe('ran');
      expect(calls).toHaveLength(1);
      expect(calls[0]?.startsWith('trip:')).toBe(false);
    }
  });

  it('every consequential action in content is held, whatever its target', () => {
    for (const def of COPILOT_ACTIONS.filter((a) => a.consequential)) {
      const { effects, calls } = recorder();
      const proposal: CopilotProposal = {
        action: def.id,
        target: { source: 'place', id: 'anything' },
        consequential: true,
        confirm: 'required',
      };
      expect(dispatchProposal(proposal, false, effects)).toBe('needs-confirm');
      expect(calls).toEqual([]);
    }
  });
});
