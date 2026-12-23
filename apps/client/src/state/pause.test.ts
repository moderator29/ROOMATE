import { afterEach, describe, expect, it } from 'vitest';
import { holdsSim, simHeldNow, usePause } from './pause.ts';
import { useWalking } from '../input/walking.ts';
import { useDayRecap, type DaySummary } from './dayRecap.ts';

const DAY: DaySummary = {
  day: 2,
  score: 60,
  grade: 'B',
  line: 'A day.',
  choresDone: 1,
  cleanliness: 70,
  balanceStart: 0,
  balanceEnd: 0,
  purseEarned: 0,
  rentPaid: false,
  daysUntilRent: 5,
  lowestNeed: 'social',
  lowestNeedValue: 40,
  mates: [],
  ledger: [],
};

describe('pause', () => {
  afterEach(() => {
    usePause.getState().setPaused(false);
    useDayRecap.getState().dismiss();
  });

  it('holds the solo sim while paused alone', () => {
    expect(holdsSim(true, 'idle')).toBe(true);
    expect(holdsSim(true, 'failed')).toBe(true);
    expect(holdsSim(true, 'connecting')).toBe(true);
  });

  it('keeps a shared room going: only the local view pauses', () => {
    expect(holdsSim(true, 'connected')).toBe(false);
  });

  it('never holds a sim nobody paused', () => {
    expect(holdsSim(false, 'idle')).toBe(false);
    expect(holdsSim(false, 'connected')).toBe(false);
  });

  it('remembers the flag for the loop to read', () => {
    usePause.getState().setPaused(true);
    expect(usePause.getState().paused).toBe(true);
  });

  it('holds the flat while the day recap is up, and lets go when it closes', () => {
    expect(simHeldNow()).toBe(false);
    useDayRecap.setState({ pending: DAY });
    expect(simHeldNow()).toBe(true);
    useDayRecap.getState().dismiss();
    expect(simHeldNow()).toBe(false);
  });

  it('holds nothing for a recap that is waiting for his thumb', () => {
    useDayRecap.setState({ pending: DAY });
    useWalking.setState({ walking: true });
    expect(simHeldNow()).toBe(false);
    useWalking.setState({ walking: false });
    expect(simHeldNow()).toBe(true);
  });
});
