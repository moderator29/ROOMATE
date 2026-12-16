import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '@roomate/content';
import { creditOnce, EARNING_KEYS_KEPT, storyRewardKey } from './earnings.js';
import { ledgerBalances, openWallet, type Wallet } from './wallet.js';
import { allMissions, claimReward, createStoryState, type StoryState } from '../story/missions.js';

const AT = { day: 2, minuteOfDay: 600 };

describe('an earning with a key is paid once', () => {
  it('pays the first time and remembers the key', () => {
    const paid = creditOnce(openWallet('scrapper'), [], 'story:one', 2500, 'Story', AT);
    expect(paid.ok).toBe(true);
    if (!paid.ok) return;
    expect(paid.wallet.balanceMinor).toBe(2500);
    expect(paid.keys).toEqual(['story:one']);
    expect(paid.txn?.amountMinor).toBe(2500);
  });

  it('pays nothing for a key it has seen, and says so', () => {
    const first = creditOnce(openWallet('scrapper'), [], 'story:one', 2500, 'Story', AT);
    if (!first.ok) throw new Error('first refused');
    const again = creditOnce(first.wallet, first.keys, 'story:one', 2500, 'Story', AT);
    expect(again.ok).toBe(true);
    if (!again.ok) return;
    expect(again.txn).toBeNull();
    expect(again.wallet).toBe(first.wallet);
    expect(again.keys).toBe(first.keys);
  });

  it('refuses a bad amount without spending the key', () => {
    const bad = creditOnce(openWallet('scrapper'), [], 'story:one', -5, 'Story', AT);
    expect(bad.ok).toBe(false);
  });

  it('refuses an empty key: an earning without one could be paid twice', () => {
    expect(creditOnce(openWallet('scrapper'), [], '', 10, 'Story', AT).ok).toBe(false);
  });

  it('keeps a bounded list of keys, oldest dropped first', () => {
    let wallet: Wallet = openWallet('scrapper');
    let keys: readonly string[] = [];
    for (let i = 0; i < EARNING_KEYS_KEPT + 3; i += 1) {
      const paid = creditOnce(wallet, keys, `k${String(i)}`, 1, 'x', AT);
      if (!paid.ok) throw new Error('refused');
      wallet = paid.wallet;
      keys = paid.keys;
    }
    expect(keys).toHaveLength(EARNING_KEYS_KEPT);
    expect(keys[0]).toBe('k3');
  });
});

/*
 * The save as the client keeps it: three separate records, each written on
 * its own. A reload is a JSON round trip of whatever was last written.
 */
interface Saved {
  readonly wallet: Wallet;
  readonly keys: readonly string[];
  readonly story: StoryState;
}

function reload(saved: Saved): Saved {
  return JSON.parse(JSON.stringify(saved)) as Saved;
}

/** The runner's settle, step for step: pay with the key, then claim. */
function settle(saved: Saved, closeBeforeClaim: boolean): Saved {
  let { wallet, keys, story } = saved;
  for (const id of story.owed) {
    const mission = allMissions(CHAPTERS).find((one) => one.id === id);
    if (mission === undefined) continue;
    const paid = creditOnce(wallet, keys, storyRewardKey(id), mission.rewardMinor, 'Story', AT);
    if (!paid.ok) continue;
    wallet = paid.wallet;
    keys = paid.keys;
    if (closeBeforeClaim) continue;
    const claimed = claimReward(story, id);
    if (claimed.ok) story = claimed.state;
  }
  return { wallet, keys, story };
}

describe('a story reward survives a reload between paying and claiming', () => {
  it('holds exactly one payment after two reloads', () => {
    const mission = allMissions(CHAPTERS).find((one) => one.rewardMinor > 0);
    if (mission === undefined) throw new Error('no paid mission');
    const owed: StoryState = { ...createStoryState(), done: [mission.id], owed: [mission.id] };
    const start: Saved = { wallet: openWallet('scrapper'), keys: [], story: owed };

    // The tab closes after the Jar took the coins but before the claim was saved.
    const closed = settle(start, true);
    expect(closed.wallet.balanceMinor).toBe(mission.rewardMinor);
    expect(closed.story.owed).toEqual([mission.id]);

    // First reload: still owed, so it is settled again. The key stops the pay.
    const first = settle(reload(closed), false);
    expect(first.wallet.balanceMinor).toBe(mission.rewardMinor);
    expect(first.story.owed).toEqual([]);
    expect(first.story.paid).toEqual([mission.id]);

    // Second reload: nothing owed, nothing moves.
    const second = settle(reload(first), false);
    expect(second.wallet.balanceMinor).toBe(mission.rewardMinor);
    expect(second.wallet.ledger).toHaveLength(1);
    expect(ledgerBalances(second.wallet)).toBe(true);
  });
});
