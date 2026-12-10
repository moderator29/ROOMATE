/**
 * The cat's data, checked against the rest of the game.
 *
 * Every test here can fail on one edit. The thresholds that make the cat
 * fair, the prices that make it felt, the props it sits on and the lines it
 * says are all things a later tuning pass can quietly break, and each one is
 * pinned to something outside this folder so the pin means something.
 */

import { describe, expect, it } from 'vitest';
import {
  CAT,
  CAT_ACTIONS,
  CAT_BEHAVIOURS,
  CAT_BOND_MOVERS,
  CAT_COPY,
  CAT_JOBS,
  CAT_POORLY_BEHAVIOUR,
  CAT_SPOTS,
  CAT_WARM_SPOTS,
  catAction,
  catBehaviour,
  catJob,
  catSpot,
  catText,
  catWeeklyUpkeepMinor,
  THE_CAT,
} from './index.js';
import { FLAT_3B } from '../apartment/flat-3b.js';
import { CHARACTERS } from '../characters.js';
import { ECONOMY } from '../economy.js';
import { LIFE } from '../life/tuning.js';
import { COIN_MINOR } from '../money.js';

describe('the cat belongs to somebody real', () => {
  it('is owned by a raccoon in the cast, and not by the player', () => {
    const owner = CHARACTERS.find((character) => character.id === THE_CAT.ownerId);
    expect(owner, 'the cat has an owner who does not exist').toBeDefined();
    expect(THE_CAT.ownerId).toBe('freeloader');
  });
});

describe('every spot is a prop that is actually in the flat', () => {
  it('names an object id from flat 3B', () => {
    const ids = new Set(FLAT_3B.objects.map((object) => object.id));
    for (const spot of CAT_SPOTS) {
      expect(
        ids.has(spot.objectId),
        `${spot.id} sits on ${spot.objectId}, which is not there`,
      ).toBe(true);
    }
  });

  it('has somewhere warm to sleep and somewhere to sulk', () => {
    expect(CAT_WARM_SPOTS.length).toBeGreaterThan(0);
    expect(CAT_SPOTS.some((spot) => !spot.warm)).toBe(true);
    expect(catSpot('under-bed').warm).toBe(false);
  });

  it('puts the quiet state somewhere out of the way', () => {
    const hiding = catBehaviour(CAT_POORLY_BEHAVIOUR);
    expect(hiding.spots).toEqual(['under-bed']);
  });
});

describe('the behaviour table is usable by the sim', () => {
  it('always leaves the cat something to do that needs no trigger', () => {
    const untriggered = CAT_BEHAVIOURS.filter(
      (def) => Object.keys(def.trigger).length === 0 && def.weight > 0,
    );
    expect(untriggered.map((def) => def.id)).toContain('sleeping');
    expect(untriggered.length).toBeGreaterThanOrEqual(2);
  });

  it('gives the quiet state no weight, so it is never rolled for', () => {
    expect(catBehaviour(CAT_POORLY_BEHAVIOUR).weight).toBe(0);
    for (const def of CAT_BEHAVIOURS) {
      if (def.id === CAT_POORLY_BEHAVIOUR) continue;
      expect(def.weight, `${def.id} can never be chosen`).toBeGreaterThan(0);
    }
  });

  it('says nothing when nothing happened, and something when it did', () => {
    for (const def of CAT_BEHAVIOURS) {
      const quiet = ['sleeping', 'loafing', 'asking', CAT_POORLY_BEHAVIOUR];
      if (quiet.includes(def.id)) {
        expect(def.onFinish, `${def.id} should not announce itself`).toBeUndefined();
      } else {
        expect(def.onFinish, `${def.id} finishes without a consequence`).toBeDefined();
      }
    }
  });

  it('never gives a behaviour a money chance without an amount', () => {
    for (const def of CAT_BEHAVIOURS) {
      if (def.onFinish?.moneyChance === undefined) continue;
      expect(def.onFinish.moneyDelta, `${def.id} rolls for nothing`).toBeLessThan(0);
    }
  });

  it('gives the owner something to answer for only where he should', () => {
    const answered = CAT_BEHAVIOURS.filter((def) => def.onFinish?.ownerAnswersFor === true);
    expect(answered.map((def) => def.id).sort()).toEqual(['knocking', 'night-yowl', 'raiding']);
  });

  it('only costs the flat money where the cat destroyed or ate something', () => {
    const costly = CAT_BEHAVIOURS.filter((def) => def.onFinish?.moneyDelta !== undefined);
    expect(costly.map((def) => def.id).sort()).toEqual(['knocking', 'raiding']);
    for (const def of costly) {
      expect(def.onFinish?.moneyDelta).toBeLessThan(0);
    }
  });

  it('wakes the flat only in the small hours', () => {
    const yowl = catBehaviour('night-yowl');
    expect(yowl.trigger.hours).toEqual({ from: 1, to: 5 });
    expect(yowl.trigger.someoneAsleep).toBe(true);
  });
});

describe('the thresholds leave the flat a fair warning', () => {
  it('asks for five hours before it helps itself', () => {
    expect(CAT.askBelow).toBeGreaterThan(CAT.raidBelow);
    const warningHours = (CAT.askBelow - CAT.raidBelow) / CAT.decay.fedPerHour;
    expect(warningHours).toBeGreaterThanOrEqual(5);
  });

  it('needs feeding about once a day and no more', () => {
    const hoursFromFull = CAT.max / CAT.decay.fedPerHour;
    expect(hoursFromFull).toBeGreaterThan(20);
    expect(hoursFromFull).toBeLessThan(28);
    expect(CAT.care.feedFed).toBeLessThan(CAT.max);
  });

  it('gets bored on the second day, not the first afternoon', () => {
    const hours = (CAT.max - CAT.boredBelow) / CAT.decay.contentPerHour;
    expect(hours).toBeGreaterThan(18);
  });

  it('goes quiet only long after the flat was told', () => {
    expect(CAT.poorly.fedBelow).toBeLessThan(CAT.raidBelow);
    expect(CAT.poorly.afterHours).toBeGreaterThanOrEqual(12);
    expect(CAT.poorly.trayUsesAt).toBeGreaterThan(CAT.tray.fullAt * 2);
  });

  it('can be brought round without paying, as well as by paying', () => {
    const vet = catAction('vet');
    expect(vet.mends).toBe(true);
    expect(CAT.poorly.recoverHours).toBeGreaterThan(0);
    expect(CAT_ACTIONS.filter((def) => def.mends === true)).toHaveLength(1);
  });
});

describe('the tray is what reaches the illness rules', () => {
  it('is enough on its own to take a respectable flat under the notice line', () => {
    const respectable = ECONOMY.startCleanliness;
    expect(respectable - CAT.tray.penaltyMax).toBeLessThan(LIFE.risk.flatNoticeBelow);
  });

  it('costs nothing at all until it is full', () => {
    expect(CAT.tray.fullAt).toBeGreaterThan(0);
    expect(CAT.tray.penaltyPerUse).toBeGreaterThan(0);
    expect(CAT.tray.penaltyMax / CAT.tray.penaltyPerUse).toBeGreaterThan(4);
  });

  it('is emptied by the one action that uses litter', () => {
    const tray = catAction('empty-tray');
    expect(tray.clears).toBe('tray');
    expect(tray.litterFills).toBe(1);
    expect(CAT_ACTIONS.filter((def) => def.litterFills !== undefined)).toHaveLength(1);
  });
});

describe('the money is felt and never ruinous', () => {
  const weekly = catWeeklyUpkeepMinor();
  /* Rent is 1,200 a week against about 1,845 earned, so the surplus after
     rent is about 645. The figure is LIFE's own, quoted in its header. */
  const weeklySurplus = 645 * COIN_MINOR;

  it('costs real money to keep, but under a quarter of the week spare', () => {
    expect(weekly).toBeGreaterThan(LIFE.price.remedy);
    expect(weekly).toBeLessThan(weeklySurplus / 4);
  });

  it('is cheaper at the vet than a raccoon is at the clinic', () => {
    expect(CAT.price.vet).toBeLessThan(LIFE.price.clinic);
    expect(CAT.price.vet).toBeGreaterThan(weekly);
  });

  it('makes neglect the expensive option over a week, by a long way', () => {
    /* A cat nobody feeds raids, gets `fedDelta` back, and raids again the
       moment that runs out. Both figures come off the tables, so a retune
       that makes neglect cheaper than shopping fails here. */
    const back = catBehaviour('raiding').fedDelta ?? 0;
    const hoursBetweenRaids = back / CAT.decay.fedPerHour;
    const raidsPerWeek = (7 * 24) / hoursBetweenRaids;
    const badWeek = raidsPerWeek * CAT.price.raidedFood + CAT.price.vet;
    expect(badWeek).toBeGreaterThan(weekly * 3);
  });

  it('never costs more than one bag, one tray and one vet in a bad week', () => {
    const worst = weekly + CAT.price.vet;
    expect(worst).toBeLessThan(ECONOMY.rentAmount / 2);
  });

  it('prices both bags in whole Coins', () => {
    expect(CAT.price.foodBag % COIN_MINOR).toBe(0);
    expect(CAT.price.litterBag % COIN_MINOR).toBe(0);
    expect(CAT.price.vet % COIN_MINOR).toBe(0);
  });
});

describe('the grievance numbers are small and bounded', () => {
  it('is worth twice as much to help as one piece of chaos costs', () => {
    expect(CAT.bond.perCleanUpOverShare).toBe(-CAT.bond.perGrievance * 2);
  });

  it('cannot bury a bond on its own', () => {
    const bandWidth = 20;
    expect(Math.abs(CAT.bond.floor)).toBeLessThan(bandWidth * 2);
    expect(CAT.bond.floor).toBeLessThan(0);
  });

  it('names a mover for every direction a bond can move', () => {
    const ids = CAT_BOND_MOVERS.map((mover) => mover.id).sort();
    expect(ids).toEqual(['cat-cleaned-up', 'cat-job-left', 'cat-neglected']);
    expect(CAT_BOND_MOVERS.filter((mover) => mover.direction === 'up')).toHaveLength(1);
  });
});

describe('the jobs are real work with a real payoff', () => {
  it('gives every job a length and a label', () => {
    for (const job of CAT_JOBS) {
      expect(job.minutes).toBeGreaterThan(0);
      expect(job.label.length).toBeGreaterThan(8);
      expect(catJob(job.kind)).toBe(job);
    }
  });

  it('puts back less than the mess took, so the cat is a net cost', () => {
    const sweep = catJob('sweep');
    const knocking = catBehaviour('knocking');
    expect(sweep.cleanlinessRestore).toBeLessThanOrEqual(
      Math.abs(knocking.onFinish?.cleanlinessDelta ?? 0),
    );
  });

  it('restores nothing for the tray, which is a standing penalty instead', () => {
    expect(catJob('tray').cleanlinessRestore).toBe(0);
  });

  it('makes even feeding it leave somebody a job', () => {
    expect(catAction('feed').job).toBe('bowl');
  });
});

describe('every word it says is fit to ship', () => {
  const lines = Object.entries(CAT_COPY);

  it('has a line for every consequence the table names', () => {
    for (const def of CAT_BEHAVIOURS) {
      const result = def.onFinish;
      if (result === undefined) continue;
      expect(CAT_COPY[result.lineId], `${def.id} has no line`).toBeDefined();
      if (result.lineIfCost !== undefined) {
        expect(CAT_COPY[result.lineIfCost], `${def.id} has no costly line`).toBeDefined();
      }
    }
  });

  it('keeps every line to twelve words or fewer', () => {
    for (const [id, line] of lines) {
      const words = line.split(/\s+/).length;
      expect(words, `${id} is ${String(words)} words: "${line}"`).toBeLessThanOrEqual(12);
    }
  });

  it('uses no emoji, no currency symbol and no placeholder filler', () => {
    for (const [id, line] of lines) {
      expect(line, id).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
      expect(line, id).not.toMatch(/[$\u00A3\u20AC\u00A5\u20B9\u20A6]/);
      expect(line, id).not.toMatch(/coming soon|lorem|TODO|TBD/i);
    }
  });

  it('describes a cat that has gone quiet, never one in distress', () => {
    for (const [id, line] of lines) {
      expect(line, id).not.toMatch(/dying|dead|starving|suffering|bleeding|cruel/i);
    }
    expect(catText('cat.poorly.line')).toContain('quiet');
  });

  it('fills a hole when it is given one and leaves it visible when it is not', () => {
    expect(catText('cat.owner', { name: 'the Freeloader' })).toContain('the Freeloader');
    expect(catText('cat.owner')).toContain('{name}');
  });

  it('names every action it offers', () => {
    for (const action of CAT_ACTIONS) {
      expect(action.label.length).toBeGreaterThan(3);
      expect(action.outcome.length).toBeGreaterThan(8);
      expect(catAction(action.id)).toBe(action);
    }
  });
});

describe('a lookup for something that does not exist is a bug, not a blank', () => {
  it('throws rather than handing back undefined', () => {
    /* Cast through unknown because the point is the runtime guard, which a
       caller reaches from data off the wire rather than from a literal. */
    expect(() => catSpot('nowhere' as unknown as Parameters<typeof catSpot>[0])).toThrow();
    expect(() =>
      catBehaviour('loitering' as unknown as Parameters<typeof catBehaviour>[0]),
    ).toThrow();
    expect(() => catJob('hoover' as unknown as Parameters<typeof catJob>[0])).toThrow();
    expect(() => catAction('walk' as unknown as Parameters<typeof catAction>[0])).toThrow();
  });
});
