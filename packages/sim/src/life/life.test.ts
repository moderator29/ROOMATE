/**
 * The Spell framework, proved on the two chapters that are drawn.
 *
 * The tests are in the order the brief asks for: a chapter starting, one
 * running across a day boundary, one being helped, one resolving, and one
 * refusing to start twice — then the money, against the rent and the wage
 * the rest of the economy already has.
 */

import { describe, expect, it } from 'vitest';
import {
  ECONOMY,
  ILLNESS,
  LIFE,
  NEIGHBOUR_ROW,
  NIGHT_OUT,
  SPELLS,
  coins,
  drawnSpells,
  spellById,
  type Spell,
} from '@roomate/content';
import { createNeeds } from '../needs/needs.js';
import {
  actOnSpell,
  actionsFor,
  advanceSpell,
  beginSpell,
  bondPerGuest,
  burdenOf,
  canAffordNight,
  daysAway,
  hoursLeft,
  illnessDue,
  illnessRisk,
  isAway,
  outcomeOf,
  quoteNight,
  rentSharePerDayMinor,
  riskBand,
  spellModifiers,
  spellNeedDrift,
  splitBill,
  stageOf,
} from './index.js';

const NOON = { day: 1, minuteOfDay: 12 * 60 };
const RICH = 100_000;

function start(): Spell {
  const begun = beginSpell(ILLNESS, 'player', NOON);
  if (!begun.ok) throw new Error(`illness refused to start: ${begun.reason}`);
  return begun.value;
}

describe('a Spell starts', () => {
  it('opens on the stage its onset names', () => {
    const spell = start();
    expect(spell.stageId).toBe('off-colour');
    expect(spell.startedDay).toBe(1);
    expect(spell.ending).toBeNull();
    expect(stageOf(ILLNESS, spell)?.name).toBe('Off-colour');
  });

  it('REFUSES TO START TWICE', () => {
    const running = start();
    const again = beginSpell(NIGHT_OUT, 'player', NOON, running);
    expect(again.ok).toBe(false);
    if (!again.ok) expect(again.reason).toBe('busy');
  });

  it('starts once the first one has ended', () => {
    const finished: Spell = { ...start(), ending: 'shook-it' };
    const again = beginSpell(NIGHT_OUT, 'player', NOON, finished);
    expect(again.ok).toBe(true);
  });

  it('refuses a chapter that is laid in but not drawn', () => {
    const asked = beginSpell(NEIGHBOUR_ROW, 'player', NOON);
    expect(asked.ok).toBe(false);
    if (!asked.ok) expect(asked.reason).toBe('not-drawn');
  });
});

describe('a Spell runs on the sim clock', () => {
  it('does not turn before its days are up', () => {
    const spell = start();
    const step = advanceSpell(ILLNESS, spell, { day: 1, minuteOfDay: 23 * 60 });
    expect(step.turned).toBe(false);
    expect(step.spell.stageId).toBe('off-colour');
    expect(hoursLeft(ILLNESS, spell, { day: 1, minuteOfDay: 18 * 60 })).toBe(18);
  });

  it('TURNS ACROSS A DAY BOUNDARY, and gets worse when nobody helped', () => {
    const step = advanceSpell(ILLNESS, start(), { day: 2, minuteOfDay: 12 * 60 + 1 });
    expect(step.turned).toBe(true);
    expect(step.spell.stageId).toBe('rough');
    expect(step.spell.care).toBe(0);
    expect(step.ended).toBeNull();
  });

  it('turns more than once when the clock ran away with it', () => {
    // Off-colour (1 day), rough (2 days), carried in (2 days): five days.
    const step = advanceSpell(ILLNESS, start(), { day: 9, minuteOfDay: 12 * 60 });
    expect(step.spell.ending).toBe('carried-back');
    expect(step.ended?.name).toBe('Home again');
  });

  it('bends the needs only while a stage is running', () => {
    const rough = advanceSpell(ILLNESS, start(), { day: 2, minuteOfDay: 13 * 60 }).spell;
    expect(spellModifiers(ILLNESS, rough).rateScale?.energy).toBe(1.8);
    const over: Spell = { ...rough, ending: 'mended' };
    expect(spellModifiers(ILLNESS, over)).toEqual({});
  });

  it('knows when the raccoon is out of the flat', () => {
    const spell = start();
    expect(isAway(ILLNESS, spell)).toBe(false);
    expect(isAway(ILLNESS, { ...spell, stageId: 'at-the-mend' })).toBe(true);
  });
});

describe('a Spell can be helped', () => {
  it('COUNTS A ROOMMATE LOOKING AFTER YOU, and ends it kindly', () => {
    const spell = start();
    const soup = actOnSpell(ILLNESS, spell, 'soup', 'bill-payer', { purseMinor: RICH, now: NOON });
    expect(soup.ok).toBe(true);
    if (!soup.ok) return;
    expect(soup.value.spentMinor).toBe(LIFE.price.soup);
    expect(soup.value.bond).toEqual({ who: 'bill-payer', points: LIFE.care.bondPerAct });

    const chores = actOnSpell(ILLNESS, soup.value.spell, 'cover-chores', 'freeloader', {
      purseMinor: RICH,
      now: NOON,
    });
    expect(chores.ok).toBe(true);
    if (!chores.ok) return;
    expect(chores.value.spell.care).toBe(2);
    expect(chores.value.spell.helpers).toEqual(['bill-payer', 'freeloader']);

    const step = advanceSpell(ILLNESS, chores.value.spell, { day: 2, minuteOfDay: 12 * 60 });
    expect(step.spell.ending).toBe('shook-it');

    const outcome = outcomeOf(ILLNESS, step.spell);
    expect(outcome?.name).toBe('Shook it off');
    expect(outcome?.bondByWho).toEqual({ 'bill-payer': 3, freeloader: 3 });
    expect(outcome?.bondIfAlone).toBe(0);
  });

  it('COSTS EVERYBODY SOMETHING WHEN NOBODY TURNS UP', () => {
    const left = advanceSpell(ILLNESS, start(), { day: 9, minuteOfDay: 12 * 60 }).spell;
    const outcome = outcomeOf(ILLNESS, left);
    expect(outcome?.bondIfAlone).toBe(LIFE.care.bondIfAlone);
    expect(outcome?.moneyDeltaMinor).toBe(-LIFE.price.carried);
  });

  it('offers each raccoon only what is theirs to do', () => {
    const spell = start();
    const mine = actionsFor(ILLNESS, spell, 'player').map((a) => a.id);
    const theirs = actionsFor(ILLNESS, spell, 'bill-payer').map((a) => a.id);
    expect(mine).toEqual(['remedy', 'early-night']);
    expect(theirs).toEqual(['soup', 'cover-chores']);
  });
});

describe('an action is refused for one reason at a time', () => {
  const spell = start();

  it('refuses the patient the roommate actions, and the reverse', () => {
    const wrongWay = actOnSpell(ILLNESS, spell, 'soup', 'player', { purseMinor: RICH, now: NOON });
    expect(wrongWay.ok).toBe(false);
    if (!wrongWay.ok) expect(wrongWay.reason).toBe('not-yours');
  });

  it('refuses an action from another stage', () => {
    const asked = actOnSpell(ILLNESS, spell, 'go-to-mend', 'player', {
      purseMinor: RICH,
      now: NOON,
    });
    expect(asked.ok).toBe(false);
    if (!asked.ok) expect(asked.reason).toBe('wrong-stage');
  });

  it('refuses a once-only action twice', () => {
    const first = actOnSpell(ILLNESS, spell, 'remedy', 'player', { purseMinor: RICH, now: NOON });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const second = actOnSpell(ILLNESS, first.value.spell, 'remedy', 'player', {
      purseMinor: RICH,
      now: NOON,
    });
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.reason).toBe('already-done');
  });

  it('refuses what the jar will not cover', () => {
    const asked = actOnSpell(ILLNESS, spell, 'remedy', 'player', { purseMinor: 10, now: NOON });
    expect(asked.ok).toBe(false);
    if (!asked.ok) expect(asked.reason).toBe('no-money');
  });

  it('refuses everything once it has ended', () => {
    const over: Spell = { ...spell, ending: 'shook-it' };
    const asked = actOnSpell(ILLNESS, over, 'remedy', 'player', { purseMinor: RICH, now: NOON });
    expect(asked.ok).toBe(false);
    if (!asked.ok) expect(asked.reason).toBe('finished');
    expect(actionsFor(ILLNESS, over, 'player')).toEqual([]);
  });
});

describe('walking into the Mend is a choice, and it is priced', () => {
  it('jumps the stage, takes the bill once, and keeps you a day', () => {
    const rough = advanceSpell(ILLNESS, start(), { day: 2, minuteOfDay: 12 * 60 }).spell;
    const walked = actOnSpell(ILLNESS, rough, 'go-to-mend', 'player', {
      purseMinor: RICH,
      now: { day: 2, minuteOfDay: 13 * 60 },
    });
    expect(walked.ok).toBe(true);
    if (!walked.ok) return;
    expect(walked.value.spentMinor).toBe(LIFE.price.clinic);
    expect(walked.value.spell.stageId).toBe('at-the-mend');
    expect(isAway(ILLNESS, walked.value.spell)).toBe(true);

    const home = advanceSpell(ILLNESS, walked.value.spell, { day: 5, minuteOfDay: 14 * 60 });
    expect(home.spell.ending).toBe('mended');
    // The bill was paid walking in, so the ending does not charge again.
    expect(outcomeOf(ILLNESS, home.spell)?.moneyDeltaMinor).toBe(0);
  });
});

describe('illness is always something you could see coming', () => {
  const well = createNeeds();

  it('never fires on one neglected need alone', () => {
    const hungry = illnessRisk({ ...well, hunger: 0 }, 80);
    expect(hungry.risk).toBeLessThan(LIFE.risk.warnAt);
    expect(riskBand(hungry.risk)).toBe('safe');
  });

  it('warns on two, and names every cause it counted', () => {
    const rough = illnessRisk({ ...well, hunger: 5, hygiene: 10 }, 80);
    expect(riskBand(rough.risk)).toBe('watch');
    expect(rough.causes.map((c) => c.id)).toEqual(['hunger', 'hygiene']);
  });

  it('bites on three and a filthy flat', () => {
    const bad = illnessRisk({ ...well, hunger: 0, hygiene: 0, energy: 0 }, 10);
    expect(riskBand(bad.risk)).toBe('bad');
    expect(bad.causes).toHaveLength(4);
  });

  it('only ever lands when a day has turned', () => {
    const bad = illnessRisk({ ...well, hunger: 0, hygiene: 0, energy: 0 }, 10).risk;
    expect(illnessDue(bad, false)).toBe(false);
    expect(illnessDue(bad, true)).toBe(true);
  });
});

describe('a night out says what it costs first', () => {
  it('quotes the door, the round and the ride home', () => {
    const alone = quoteNight(0);
    expect(alone.totalMinor).toBe(coins(100));
    expect(quoteNight(1).totalMinor).toBe(coins(175));
    expect(quoteNight(2).totalMinor).toBe(coins(250));
  });

  it('never takes more company than the night allows', () => {
    expect(quoteNight(9).guests).toBe(LIFE.night.maxCompany);
    expect(quoteNight(-3).guests).toBe(0);
  });

  it('pays each guest the same, never the whole pair to each of them', () => {
    expect(bondPerGuest(quoteNight(0))).toBe(0);
    expect(bondPerGuest(quoteNight(1))).toBe(LIFE.night.bondPerGuest);
    expect(bondPerGuest(quoteNight(2))).toBe(LIFE.night.bondPerGuest);
  });

  it('refuses a night the jar cannot cover', () => {
    expect(canAffordNight(quoteNight(2), coins(249))).toBe(false);
    expect(canAffordNight(quoteNight(2), coins(250))).toBe(true);
  });

  it('runs out of the night and into the morning after', () => {
    const begun = beginSpell(NIGHT_OUT, 'player', { day: 3, minuteOfDay: 21 * 60 });
    expect(begun.ok).toBe(true);
    if (!begun.ok) return;
    // Six sim hours out, so three in the morning.
    const morning = advanceSpell(NIGHT_OUT, begun.value, { day: 4, minuteOfDay: 3 * 60 });
    expect(morning.spell.stageId).toBe('morning-after');
    expect(spellModifiers(NIGHT_OUT, morning.spell).rateScale?.energy).toBe(1.6);

    const alone = advanceSpell(NIGHT_OUT, morning.spell, { day: 4, minuteOfDay: 15 * 60 });
    expect(alone.spell.ending).toBe('rough-morning');
  });

  it('is a softer morning when somebody left water out', () => {
    const begun = beginSpell(NIGHT_OUT, 'player', { day: 3, minuteOfDay: 21 * 60 });
    if (!begun.ok) throw new Error(begun.reason);
    const morning = advanceSpell(NIGHT_OUT, begun.value, { day: 4, minuteOfDay: 3 * 60 }).spell;
    const helped = actOnSpell(NIGHT_OUT, morning, 'water-and-bread', 'boss', {
      purseMinor: RICH,
      now: { day: 4, minuteOfDay: 9 * 60 },
    });
    expect(helped.ok).toBe(true);
    if (!helped.ok) return;
    const end = advanceSpell(NIGHT_OUT, helped.value.spell, { day: 4, minuteOfDay: 16 * 60 });
    expect(end.spell.ending).toBe('worth-it');
    expect(outcomeOf(NIGHT_OUT, end.spell)?.bondByWho).toEqual({ boss: 3 });
  });
});

describe('an absence lands on the others', () => {
  it('counts their rent share and their chores, per day away', () => {
    const two = burdenOf(ILLNESS, 2);
    expect(two.rentShareMinor).toBe(rentSharePerDayMinor() * 2);
    expect(two.chores).toBe(4);
  });

  it('BILLS NOBODY FOR DAYS SPENT ILL IN THEIR OWN BED', () => {
    // Three days of illness at home, then one at the Mend: one day away.
    const athome = start();
    expect(daysAway(ILLNESS, athome, { day: 4, minuteOfDay: 12 * 60 })).toBe(0);

    const kept = {
      ...athome,
      stageId: 'at-the-mend',
      stageStarted: { day: 4, minuteOfDay: 12 * 60 },
    };
    expect(daysAway(ILLNESS, kept, { day: 5, minuteOfDay: 12 * 60 })).toBe(1);
    expect(
      burdenOf(ILLNESS, daysAway(ILLNESS, kept, { day: 5, minuteOfDay: 12 * 60 })).chores,
    ).toBe(2);
  });

  it('stops counting once it has ended', () => {
    const over: Spell = {
      ...start(),
      stageId: 'at-the-mend',
      ending: 'mended',
    };
    expect(daysAway(ILLNESS, over, { day: 9, minuteOfDay: 0 })).toBe(0);
  });

  it('charges no rent share for a Spell that does not take them away', () => {
    expect(burdenOf(NIGHT_OUT, 1).rentShareMinor).toBe(0);
    expect(burdenOf(NIGHT_OUT, 1).chores).toBe(1);
  });
});

describe('the money, against the economy that already exists', () => {
  /** What a sensibly worked week brings in, from the work lane's own figure. */
  const WEEK = coins(1845);
  const SURPLUS = WEEK - ECONOMY.rentAmount;

  it('prices catching it early at a seventh of letting it run', () => {
    expect(LIFE.price.remedy * 7).toBe(LIFE.price.clinic);
    expect(LIFE.price.carried).toBeGreaterThan(LIFE.price.clinic);
  });

  it('leaves a hospital bill painful and survivable', () => {
    // The worst case: carried in, plus two days of work missed.
    const dayOfWork = Math.round(WEEK / ECONOMY.rentEveryDays);
    const worst = LIFE.price.carried + dayOfWork * 2;
    expect(worst).toBeGreaterThan(ECONOMY.rentAmount / 2);
    expect(worst).toBeLessThan(WEEK);
    // Recoverable inside two weeks of surplus, with nothing else going wrong.
    expect(worst).toBeLessThan(SURPLUS * 2);
  });

  it('never lets one night out bankrupt a careful raccoon', () => {
    const biggest = quoteNight(2).totalMinor + LIFE.night.round * 3;
    expect(biggest).toBeLessThan(SURPLUS);
    expect(quoteNight(0).totalMinor).toBeLessThan(ECONOMY.startBalance);
  });
});

describe('a bill bigger than the jar is not forgiven', () => {
  it('splits it: what the purse holds, and what the flat had to find', () => {
    const split = splitBill(LIFE.price.carried, coins(100));
    expect(split.paidMinor).toBe(coins(100));
    expect(split.coveredMinor).toBe(LIFE.price.carried - coins(100));
    expect(split.bondEach).toBe(LIFE.care.bondIfCovered);
    // Every Coin of the bill is accounted for. Nothing vanishes.
    expect(split.paidMinor + split.coveredMinor).toBe(LIFE.price.carried);
  });

  it('costs the flat nothing when the purse covers it', () => {
    const split = splitBill(LIFE.price.clinic, RICH);
    expect(split.coveredMinor).toBe(0);
    expect(split.bondEach).toBe(0);
  });

  it('never pays out of an empty purse', () => {
    const split = splitBill(LIFE.price.clinic, 0);
    expect(split.paidMinor).toBe(0);
    expect(split.coveredMinor).toBe(LIFE.price.clinic);
  });
});

describe('a stage really does bend the needs', () => {
  it('drains faster while a raccoon is properly ill', () => {
    const rough = advanceSpell(ILLNESS, start(), { day: 2, minuteOfDay: 12 * 60 }).spell;
    const drift = spellNeedDrift(ILLNESS, rough, 10);
    // rateScale 1.8 on energy: eight tenths of the ordinary decay, again.
    expect(drift.energy).toBeCloseTo(-0.8 * 4 * 10, 5);
    expect(drift.hunger).toBeLessThan(0);
  });

  it('fills what a stage gains, and leaves untouched needs alone', () => {
    const mending: Spell = { ...start(), stageId: 'mending' };
    const drift = spellNeedDrift(ILLNESS, mending, 4);
    expect(drift.energy).toBeCloseTo(1.5 * 4, 5);
    expect(drift.hygiene).toBeUndefined();
  });

  it('does nothing once it has ended, and nothing over no time', () => {
    const over: Spell = { ...start(), ending: 'shook-it' };
    expect(spellNeedDrift(ILLNESS, over, 10)).toEqual({});
    expect(spellNeedDrift(ILLNESS, start(), 0)).toEqual({});
  });
});

describe('the register', () => {
  it('holds all six chapters and draws two', () => {
    expect(SPELLS).toHaveLength(6);
    expect(drawnSpells().map((s) => s.id)).toEqual(['illness', 'night-out']);
  });

  it('says who owes every chapter that is not drawn yet', () => {
    for (const spell of SPELLS.filter((one) => !one.drawn)) {
      expect(spell.owedBy, `${spell.id} has nobody who owes it`).toBeTruthy();
    }
  });

  it('finds a chapter by id', () => {
    expect(spellById('illness')?.kind).toBe('illness');
    expect(spellById('nothing-here')).toBeUndefined();
  });
});
