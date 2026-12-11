/**
 * The journey the player is watching, told as beats.
 *
 * This is the one place that turns a journey in flight into something a
 * screen can draw: it asks `route.ts` which stretches this trip is made of,
 * asks the simulation to deal the journey's minutes out across them, and
 * reports which stretch the raccoon is on and what it says.
 *
 * Three things it is careful about:
 *
 * 1. **It invents no time.** The progress comes off the journey itself and
 *    the span is the playback the store already set, so the beats start and
 *    end exactly when the watching does. If the playback speed changes
 *    tomorrow the story follows it for free.
 * 2. **The sound follows the walk, not the journey.** On each beat change it
 *    hands the beat's scene to the background (`storyScene.ts`) and strikes
 *    the small accent for a turn; on the last beat it plays the arrival
 *    chord. The city is never muted — the bed crosses over.
 * 3. **Skipping costs the fare and the minutes.** `settle()` on the travel
 *    store spends every remaining minute at once. Watching is the only thing
 *    a skip saves, which is what keeps it from being a way to travel free.
 *
 * A trip you have made before is shorter: `beatsToPlay` drops stretches from
 * the middle as the count goes up. The count is this session's, held in
 * `storyStore.ts`.
 */

import { useEffect, useMemo, useRef } from 'react';
import { STORY_BEAT, legLine } from '@roomate/content';
import { beatsToPlay, planStory, storyAt, type StoryBeat, type StoryMark } from '@roomate/sim';
import { playSound } from '../audio/bus.ts';
import { setStoryScene } from '../audio/storyScene.ts';
import { journeyView, useTravel } from '../map/travelStore.ts';
import { legsFor } from './route.ts';
import { useStorySeen } from './storyStore.ts';

/**
 * How many stretches will fit in the seconds the player is going to watch.
 *
 * Two reasons to cut a telling short, and the tighter one wins: a trip made
 * before needs less telling, and a trip that is over in four and a half
 * seconds has no room for five lines whether you have made it before or
 * not. `beatsToPlay` takes one number, so both reasons are expressed as
 * stretches to drop and the larger is passed.
 */
function dropsFor(legs: number, span: number, visits: number): number {
  const room = Math.max(STORY_BEAT.fewest, Math.floor(span / STORY_BEAT.shortestSeconds));
  return Math.max(visits, legs - room);
}

export interface StoryRun {
  readonly mark: StoryMark;
  /** What this stretch says, or null if its words are missing. */
  readonly line: string | null;
  /** How many stretches this telling has. */
  readonly total: number;
  /** Spend the rest of the journey at once. The fare is already paid. */
  readonly skip: () => void;
}

/** The story of the journey in flight, or null when nobody is travelling. */
export function useStoryRun(): StoryRun | null {
  const journey = useTravel((s) => s.journey);
  /*
   * The story is told over the seconds the player watches, not the sim
   * minutes the journey costs. Across this district a walk is 0.6 sim
   * minutes and the playback floor holds it on screen for four and a half
   * real seconds, so minutes would deal four of five stretches nought and
   * the chip would show one beat for every journey in the game. The clock
   * is untouched either way: `land()` spends the plan's minutes whatever
   * the playback did. See `STORY_BEAT` in content.
   */
  const span = useTravel((s) => s.playbackSeconds);
  const travelling = journey?.phase === 'travelling';
  const seen = useStorySeen((s) => s.seen);

  /*
   * The telling is fixed when the journey starts and not recomputed as it
   * runs: a story that grew a beat halfway would move the chip the player is
   * reading. `from` is the journey's own origin, which the plan records.
   */
  const story = useMemo(() => {
    if (journey === null || span <= 0) return null;
    const legs = legsFor(journey.from, journey.plan.to);
    const telling = beatsToPlay(
      legs,
      dropsFor(legs.length, span, seen[journey.plan.to] ?? 0),
      STORY_BEAT.fewest,
    );
    return planStory(span, telling);
  }, [journey?.from, journey?.plan.to, journey, span, seen]);

  const mark = useMemo(() => {
    if (story === null || journey === null) return null;
    return storyAt(story, journeyView(journey).progress * story.minutes);
  }, [story, journey]);

  /** The beat we last struck a sound for, so a frame cannot strike it twice. */
  const sounded = useRef<string | null>(null);

  useEffect(() => {
    if (!travelling || mark === null) {
      setStoryScene(null);
      sounded.current = null;
      return;
    }
    setStoryScene(mark.scene);
    if (sounded.current === mark.beatId) return;
    /* The first beat opens the story; every later one is a turn. */
    playSound(sounded.current === null ? 'storyBeat' : 'storyNext');
    sounded.current = mark.beatId;
  }, [travelling, mark?.beatId, mark?.scene, mark]);

  /* Arriving is its own sound, and it plays once the last beat is done. */
  const landed = useRef(false);
  useEffect(() => {
    if (journey?.phase !== 'arrived') {
      landed.current = false;
      return;
    }
    if (landed.current) return;
    landed.current = true;
    setStoryScene(null);
    playSound('storyArrive');
    useStorySeen.getState().mark(journey.plan.to);
  }, [journey?.phase, journey?.plan.to, journey]);

  if (!travelling || story === null || mark === null) return null;
  return {
    mark,
    line: legLine(mark.beatId) ?? null,
    total: story.beats.filter((beat: StoryBeat) => beat.minutes > 0).length,
    skip: () => {
      useTravel.getState().settle();
    },
  };
}
