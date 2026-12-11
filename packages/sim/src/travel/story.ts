/**
 * A journey told as beats instead of a bar.
 *
 * `journey.ts` already prices a trip and counts its minutes. All a screen can
 * draw from that is a bar, which is an apology for a wait: the raccoon stands
 * still, a rectangle fills, and the player is told nothing except that they
 * are not playing yet. The founder's note of 10 December is that the wait
 * should be the content — you watch the raccoon go.
 *
 * So a journey is cut into **named beats**: out the door, down the lane, over
 * the tram line, into the square. Each beat owns a share of the same minutes
 * the journey was already going to take, so this costs a player nothing and
 * cannot disagree with the clock. Pure, like the rest of the simulation: no
 * timers, no `Date.now`, no `Math.random`, and no copy — the words live in
 * `packages/content`, and this file only ever handles their ids.
 *
 * Three rules worth stating, because each one is a way this could go wrong:
 *
 * 1. **The beats are exactly the journey.** Their minutes sum to the plan's
 *    minutes, to the minute. A story that ran long would hold the player past
 *    their arrival; one that ran short would leave them watching nothing.
 * 2. **Skipping is not in here.** A player who taps through still pays the
 *    fare and still spends the minutes — only the watching is optional. That
 *    makes skipping a question for the screen, and keeping it out of the sim
 *    is what stops it becoming a way to travel for free.
 * 3. **The fifth trip is shorter than the first.** A story you have seen
 *    before is a toll. `beatsToPlay` trims the middle and always keeps the
 *    first and the last, so the trip still starts somewhere and lands
 *    somewhere.
 *
 * Every leg also names the **scene** it passes through, which is what makes
 * a journey sound travelled rather than skipped. `docs/design/STORY-SOUND.md`
 * is built on the founder's rule that story mode never mutes the city: it
 * adds a layer over the world's own bed, and the bed crossfades beat by beat
 * rather than journey by journey, so the ear hears the row end and the
 * square open up. The scene is the only thing the sim has to carry for that
 * to work — the mixing is the client's, and the beds are content's.
 */

import type { AmbientScene } from '@roomate/content';

/** One named stretch of a journey. The id is looked up for its words. */
export interface StoryLeg {
  readonly id: string;
  /**
   * This leg's share of the journey, relative to the other legs. Any positive
   * numbers will do: 1/2/1 and 25/50/25 describe the same story.
   */
  readonly share: number;
  /**
   * Where this stretch happens, so the world's own bed can follow the walk.
   * Required rather than optional: a leg that did not know where it was
   * would hold the previous beat's bed over it, and the one place that
   * always shows is the one the player is standing in.
   */
  readonly scene: AmbientScene;
}

/** A journey's legs, with the minutes actually dealt out to each. */
export interface Story {
  readonly beats: readonly StoryBeat[];
  /** The sum of the beats' minutes, which is the journey's own minutes. */
  readonly minutes: number;
}

export interface StoryBeat {
  readonly id: string;
  readonly minutes: number;
  /** Minutes from the start of the journey to the start of this beat. */
  readonly startsAt: number;
  /** The scene this stretch passes through, carried from its leg. */
  readonly scene: AmbientScene;
}

/** Where a journey has got to, for the one chip on screen. */
export interface StoryMark {
  /** Which beat is running, counted from zero. */
  readonly index: number;
  readonly beatId: string;
  /** How far through this beat, 0 to 1. */
  readonly progress: number;
  /** How many beats are finished and behind us. */
  readonly done: number;
  /** True once the last beat has finished. */
  readonly over: boolean;
  /** The scene the journey is in now, for the bed to crossfade to. */
  readonly scene: AmbientScene;
}

/**
 * Deal a journey's minutes out across its legs.
 *
 * The last beat takes the remainder rather than its own rounded share, so the
 * beats always add up to the journey exactly. Rounding each share on its own
 * would lose or gain a minute on most journeys, and the player would arrive
 * at a different time from the one the fare screen quoted them.
 */
export function planStory(minutes: number, legs: readonly StoryLeg[]): Story {
  if (legs.length === 0) throw new Error('A story needs at least one leg.');
  for (const leg of legs) {
    if (!Number.isFinite(leg.share) || leg.share <= 0) {
      throw new Error(`Leg "${leg.id}" has share ${String(leg.share)}: it must be above zero.`);
    }
  }
  const span = Math.max(0, minutes);
  const total = legs.reduce((sum, leg) => sum + leg.share, 0);

  const beats: StoryBeat[] = [];
  let spent = 0;
  legs.forEach((leg, i) => {
    const last = i === legs.length - 1;
    const share = last ? span - spent : Math.round((span * leg.share) / total);
    beats.push({ id: leg.id, minutes: Math.max(0, share), startsAt: spent, scene: leg.scene });
    spent += Math.max(0, share);
  });

  return { beats, minutes: span };
}

/**
 * Which beat a journey is on after this many minutes.
 *
 * A beat with no minutes in it — which a very short journey will produce —
 * is stepped over rather than shown for zero time, so the chip never flashes
 * a place the raccoon did not go.
 */
export function storyAt(story: Story, elapsedMinutes: number): StoryMark {
  const elapsed = Math.min(story.minutes, Math.max(0, elapsedMinutes));
  const playable = story.beats.filter((beat) => beat.minutes > 0);

  if (playable.length === 0) {
    const first = story.beats[0];
    if (first === undefined) throw new Error('A story needs at least one beat.');
    return { index: 0, beatId: first.id, progress: 1, done: 0, over: true, scene: first.scene };
  }

  const lastBeat = playable[playable.length - 1];
  if (lastBeat === undefined) throw new Error('A story needs at least one beat.');

  for (let i = 0; i < playable.length; i += 1) {
    const beat = playable[i];
    if (beat === undefined) continue;
    const ends = beat.startsAt + beat.minutes;
    if (elapsed < ends) {
      return {
        index: i,
        beatId: beat.id,
        progress: (elapsed - beat.startsAt) / beat.minutes,
        done: i,
        over: false,
        scene: beat.scene,
      };
    }
  }

  return {
    index: playable.length - 1,
    beatId: lastBeat.id,
    progress: 1,
    done: playable.length,
    over: true,
    scene: lastBeat.scene,
  };
}

/**
 * How many legs to play on a trip you have made this many times before.
 *
 * The first and last are never dropped, so even the shortest telling leaves
 * somewhere and arrives somewhere. The middle is what goes, and it goes from
 * the front: the stretch nearest the door is the one you already know best.
 */
export function beatsToPlay(
  legs: readonly StoryLeg[],
  visitsBefore: number,
  shortestLegs: number,
): readonly StoryLeg[] {
  const floor = Math.max(1, Math.min(shortestLegs, legs.length));
  if (legs.length <= floor) return legs;

  const keep = Math.max(floor, legs.length - Math.max(0, Math.floor(visitsBefore)));
  if (keep >= legs.length) return legs;

  const first = legs[0];
  const last = legs[legs.length - 1];
  if (first === undefined || last === undefined) return legs;
  if (keep <= 2) return keep <= 1 ? [last] : [first, last];

  /* Drop from the front of the middle, keeping the ends. */
  const middle = legs.slice(1, legs.length - 1).slice(-(keep - 2));
  return [first, ...middle, last];
}
