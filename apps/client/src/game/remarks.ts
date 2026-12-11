/**
 * Which moment in the flat is worth an aside, and who is standing there to
 * make it.
 *
 * The founder's directive of 10 December: humour is one system with a
 * memory, never "hardcoded separately into every screen". So this file
 * chooses nothing — `pickHumour` in `packages/sim` does all the choosing,
 * and all of it from the content table. What is left is the two questions
 * the engine cannot answer because they are about this screen: **what just
 * happened**, and **whose mouth the line comes out of**.
 *
 * Both are pure, which is the point: `localGame.ts` hands over a snapshot
 * of a step it has already taken and gets back the words and the mouth, so
 * the flat's whole sense of humour can be tested without a renderer, a
 * speaker or a clock.
 *
 * Nine of the twelve written occasions reach a player from here. The other
 * three — a shift ending, shopping, a walk through the city — belong to
 * screens with nothing on them that can speak; see `docs/TODO.md`.
 *
 * ## One aside at a time
 *
 * `occasionFor` returns a single occasion, never a list. A step that pays
 * the rent, finishes a chore and rolls the day over is three things to a
 * player, and three bubbles landing at once is a flat shouting. The order
 * below is the priority, and it is a judgement about what a player would
 * most want remarked on, not an accident of the `if`s.
 *
 * ## It cannot fake anything
 *
 * Nothing here moves money, feeds anybody or finishes a chore. Every field
 * of `FlatMoment` describes something the simulation has already done, and
 * the only thing this returns is which of the twelve written occasions it
 * was. The line that comes back carries no number — the content table
 * cannot hold one, and `remarks.test.ts` checks it at this end too — so a
 * figure is always the interface's own words and never a joke.
 */

import {
  HUMOUR_TUNING,
  type AmbientScene,
  type HumourOccasion,
  type PersonalityId,
} from '@roomate/content';
import { pickHumour, type HumourMemory, type RngState } from '@roomate/sim';

/**
 * What a single simulation step did, at the grain the comedy layer cares
 * about. Everything is a fact about the past tense.
 */
export interface FlatMoment {
  /** The player has just walked back in from somewhere else. */
  readonly justArrived: boolean;
  /** The household's rent-paid-through day went up: the rent really landed. */
  readonly rentJustPaid: boolean;
  /** A chore finished. */
  readonly choreJustDone: boolean;
  /** A proper meal was eaten, not a raid on the fridge. */
  readonly mealJustEaten: boolean;
  /** Somebody went to the kitchen for food this step. */
  readonly kitchenJustUsed: boolean;
  /** And found nothing in the flat to eat. */
  readonly larderEmpty: boolean;
  /** Days until rent, but only on the step a new day began; else null. */
  readonly daysUntilRent: number | null;
  /** What is in the jar, in minor units. */
  readonly balanceMinor: number;
  /** The flat has just crossed from liveable to not. */
  readonly messJustNoticed: boolean;
  /** The clock has just gone past the hour the night lines belong to. */
  readonly nightJustFell: boolean;
}

/**
 * The one occasion this step is worth, or null for a step that passed
 * unremarked — which is most of them, before the engine's own silence has
 * even been consulted.
 */
export function occasionFor(moment: FlatMoment): HumourOccasion | null {
  if (moment.justArrived) return 'arrived-home';
  if (moment.rentJustPaid) return 'paid-up';
  if (moment.choreJustDone) return 'chore-done';
  if (moment.mealJustEaten) return 'ate-well';
  if (moment.kitchenJustUsed && moment.larderEmpty) return 'fridge-empty';
  if (moment.daysUntilRent !== null && moment.daysUntilRent <= HUMOUR_TUNING.rentLoomingDays) {
    return 'rent-looming';
  }
  if (moment.daysUntilRent !== null && moment.balanceMinor < HUMOUR_TUNING.brokeBelowMinor) {
    return 'broke';
  }
  if (moment.messJustNoticed) return 'chore-dodged';
  if (moment.nightJustFell) return 'late-night';
  return null;
}

/** A raccoon in the room, as far as choosing a speaker is concerned. */
export interface Bystander {
  readonly id: string;
  /** Metres from the player. */
  readonly away: number;
}

/**
 * Who says it.
 *
 * The nearest roommate, because a line is for the player to overhear and an
 * aside from across the flat reads as nobody in particular. Deliberately
 * not a roll: the engine's RNG is spent on what is said, and a speaker
 * chosen by distance is the same speaker in two tabs without a byte being
 * sent about it. Null when the player is alone, and then he thinks it
 * instead — the flat is allowed an inner voice, it is not allowed to invent
 * a roommate who is not there.
 */
export function speakerFor(bystanders: readonly Bystander[], reachMetres: number): string | null {
  let best: Bystander | null = null;
  for (const who of bystanders) {
    if (who.away > reachMetres) continue;
    if (best === null || who.away < best.away) best = who;
  }
  return best?.id ?? null;
}

/** Everything the comedy layer needs that is not about the moment itself. */
export interface RemarkWorld {
  readonly rng: RngState;
  readonly history: readonly HumourMemory[];
  /** Minute of the day, for the lines written to an hour. */
  readonly minuteOfDay: number;
  /**
   * Where this is being said.
   *
   * The flat's loop draws the street and the market hall as well as the
   * flat — `FlatGame.tsx` is the scene for any place — so this is not a
   * constant. Pass the wrong one and a raccoon says "Home. The door still
   * sticks." on a market pavement.
   */
  readonly scene: AmbientScene;
  /** The absolute sim minute, for the cooldown. */
  readonly nowMinute: number;
  /** Who is in the room, and how far off. */
  readonly bystanders: readonly Bystander[];
  /** How close a roommate has to be to be the one who says it. */
  readonly reachMetres: number;
  /** The personality of a given roommate, for the lines written to one. */
  readonly personalityOf: (id: string) => PersonalityId;
}

/** What the flat should do about this step. */
export interface Remark {
  readonly rng: RngState;
  readonly history: readonly HumourMemory[];
  /** The words, or undefined when the moment passes in silence. */
  readonly text: string | undefined;
  /** Who says it. Null means the player thinks it instead. */
  readonly speakerId: string | null;
}

/**
 * The flat's whole sense of humour, in one pure call.
 *
 * `localGame.ts` keeps nothing but the plumbing: it hands over a step it
 * has already taken and puts whatever comes back in a bubble. Everything
 * that could be wrong — which moment is worth a word, whose word it is,
 * whether it is said at all — happens here, where it can be tested without
 * a renderer, and the choosing itself is still `pickHumour`'s alone.
 *
 * The RNG and the history come back whether anything was said or not: the
 * engine spends a roll deciding to stay quiet, and a caller that threw that
 * away would re-roll the same silence for ever.
 */
export function remarkOn(moment: FlatMoment, world: RemarkWorld): Remark {
  const occasion = occasionFor(moment);
  if (occasion === null) {
    return { rng: world.rng, history: world.history, text: undefined, speakerId: null };
  }

  const speakerId = speakerFor(world.bystanders, world.reachMetres);
  const picked = pickHumour(
    world.rng,
    {
      occasion,
      minuteOfDay: world.minuteOfDay,
      scene: world.scene,
      ...(speakerId === null ? {} : { personality: world.personalityOf(speakerId) }),
    },
    world.history,
    world.nowMinute,
  );
  return {
    rng: picked.rng,
    history: picked.history,
    text: picked.line?.text,
    speakerId,
  };
}
