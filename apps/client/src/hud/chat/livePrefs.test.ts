/**
 * Audit 2026-12-09, finding 1, the second half: live voice was on for
 * everybody who had never looked at the switch, in the street as much as at
 * home. A player who has not asked for it is not in it anywhere public.
 */

import { describe, expect, it } from 'vitest';
import { HOME_UNIT, SEED_DISTRICT } from '@roomate/content';
import { DEFAULT_PREFS, prefsFromStored, type ChatPrefs } from './chatStore.ts';
import { liveVoiceOn } from './livePrefs.ts';

const chose = (live: boolean): ChatPrefs => ({ ...DEFAULT_PREFS, live, liveChosen: true });

describe('live voice before the player has touched the switch', () => {
  it('is on in their own flat and off in a public place', () => {
    expect(liveVoiceOn(DEFAULT_PREFS, HOME_UNIT)).toBe(true);
    expect(liveVoiceOn(DEFAULT_PREFS, SEED_DISTRICT)).toBe(false);
  });

  it('is off in a public place for an older stored record as well', () => {
    // What the shipped version wrote: the three switches, no answer about live.
    const stored = JSON.stringify({ text: true, voice: true, live: true });
    expect(liveVoiceOn(prefsFromStored(stored), SEED_DISTRICT)).toBe(false);
    expect(liveVoiceOn(prefsFromStored(stored), HOME_UNIT)).toBe(true);
  });

  it('keeps an older deliberate no, everywhere', () => {
    const stored = JSON.stringify({ text: true, voice: true, live: false });
    expect(prefsFromStored(stored).liveChosen).toBe(true);
    expect(liveVoiceOn(prefsFromStored(stored), HOME_UNIT)).toBe(false);
    expect(liveVoiceOn(prefsFromStored(stored), SEED_DISTRICT)).toBe(false);
  });
});

describe('once the player has answered', () => {
  it('their answer stands in every place', () => {
    expect(liveVoiceOn(chose(true), SEED_DISTRICT)).toBe(true);
    expect(liveVoiceOn(chose(false), HOME_UNIT)).toBe(false);
  });
});
