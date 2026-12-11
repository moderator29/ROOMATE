import { describe, expect, it } from 'vitest';
import { advanceJourney, startJourney } from './journey.js';
import { beatsToPlay, planStory, storyAt, type StoryLeg } from './story.js';

const LEGS: readonly StoryLeg[] = [
  { id: 'door', share: 1, scene: 'flat' },
  { id: 'lane', share: 3, scene: 'street' },
  { id: 'tram', share: 2, scene: 'street' },
  { id: 'square', share: 2, scene: 'market' },
];

describe('cutting a journey into beats', () => {
  it('deals out every minute the journey has, and not one more', () => {
    /* The binding rule. A story that did not add up would land the player at
       a different time from the one the fare screen quoted them. */
    for (const minutes of [1, 2, 3, 7, 11, 14, 23, 60, 137]) {
      const story = planStory(minutes, LEGS);
      const sum = story.beats.reduce((t, b) => t + b.minutes, 0);
      expect(sum, `${minutes} minutes`).toBe(minutes);
      expect(story.minutes).toBe(minutes);
    }
  });

  it('lays the beats end to end with no gap and no overlap', () => {
    const story = planStory(24, LEGS);
    let at = 0;
    for (const beat of story.beats) {
      expect(beat.startsAt).toBe(at);
      at += beat.minutes;
    }
  });

  it('splits by share, so a long leg gets more of the journey', () => {
    const story = planStory(24, LEGS);
    expect(story.beats.map((b) => b.minutes)).toEqual([3, 9, 6, 6]);
  });

  it('does not care what scale the shares are written on', () => {
    const tens = LEGS.map((leg) => ({ ...leg, share: leg.share * 10 }));
    expect(planStory(24, tens).beats).toEqual(planStory(24, LEGS).beats);
  });

  it("carries each leg's scene onto its beat, so the bed can follow the walk", () => {
    const story = planStory(24, LEGS);
    expect(story.beats.map((b) => b.scene)).toEqual(['flat', 'street', 'street', 'market']);
  });

  it('changes the scene as the journey turns, not once per journey', () => {
    /*
     * The whole claim of `docs/design/STORY-SOUND.md` layer 1: you hear the
     * row end and the square open up. A journey that reported one scene
     * throughout would be a cutscene with a bed, which is the thing the
     * founder ruled out. So walk the clock and assert the scene actually
     * moves, and that it is the scene of the beat we are standing in.
     */
    const story = planStory(24, LEGS);
    const heard: string[] = [];
    for (let minute = 0; minute <= story.minutes; minute += 1) {
      const mark = storyAt(story, minute);
      const beat = story.beats[mark.index];
      expect(mark.scene).toBe(beat?.scene);
      if (heard[heard.length - 1] !== mark.scene) heard.push(mark.scene);
    }
    expect(heard).toEqual(['flat', 'street', 'market']);
  });

  it('refuses a story with no legs, rather than showing an empty chip', () => {
    expect(() => planStory(10, [])).toThrow(/at least one leg/);
  });

  it('refuses a leg that takes up none of the journey', () => {
    expect(() => planStory(10, [{ id: 'a', share: 0, scene: 'street' }])).toThrow(/above zero/);
    expect(() => planStory(10, [{ id: 'a', share: -2, scene: 'street' }])).toThrow(/above zero/);
  });

  it('survives a journey of no minutes at all', () => {
    const story = planStory(0, LEGS);
    expect(story.beats.every((b) => b.minutes === 0)).toBe(true);
    expect(storyAt(story, 0).over).toBe(true);
  });
});

describe('which beat is on screen', () => {
  const story = planStory(24, LEGS);

  it('starts on the first one', () => {
    const mark = storyAt(story, 0);
    expect(mark.beatId).toBe('door');
    expect(mark.index).toBe(0);
    expect(mark.done).toBe(0);
    expect(mark.over).toBe(false);
  });

  it('moves on exactly when a beat runs out, not a minute either side', () => {
    expect(storyAt(story, 2.99).beatId).toBe('door');
    expect(storyAt(story, 3).beatId).toBe('lane');
    expect(storyAt(story, 11.99).beatId).toBe('lane');
    expect(storyAt(story, 12).beatId).toBe('tram');
  });

  it('reports progress through the beat, not through the journey', () => {
    /* The ring on the chip fills once per beat. If this returned the journey's
       progress the ring would crawl and never complete until the arrival. */
    expect(storyAt(story, 3).progress).toBeCloseTo(0, 6);
    expect(storyAt(story, 7.5).progress).toBeCloseTo(0.5, 6);
    expect(storyAt(story, 11.99).progress).toBeGreaterThan(0.99);
  });

  it('counts the beats already ticked off behind it', () => {
    expect(storyAt(story, 0).done).toBe(0);
    expect(storyAt(story, 3).done).toBe(1);
    expect(storyAt(story, 12).done).toBe(2);
  });

  it('ends on the last beat, finished, and stays there', () => {
    for (const at of [24, 25, 1000]) {
      const mark = storyAt(story, at);
      expect(mark.beatId).toBe('square');
      expect(mark.over).toBe(true);
      expect(mark.progress).toBe(1);
      expect(mark.done).toBe(LEGS.length);
    }
  });

  it('never runs backwards as the journey advances', () => {
    let seen = -1;
    for (let m = 0; m <= 24; m += 0.25) {
      const mark = storyAt(story, m);
      expect(mark.index).toBeGreaterThanOrEqual(seen);
      seen = mark.index;
    }
  });

  it('steps over a beat too short to have earned a minute', () => {
    /* A three-minute walk cannot show four places. Showing one for zero time
       would flash a name the raccoon never passed. */
    const tiny = planStory(3, LEGS);
    const shown = new Set<string>();
    for (let m = 0; m <= 3; m += 0.1) shown.add(storyAt(tiny, m).beatId);
    for (const beat of tiny.beats) {
      if (beat.minutes === 0) expect(shown.has(beat.id)).toBe(false);
    }
  });

  it('does not count a skipped beat as one the raccoon has done', () => {
    /* `done` is what the chip counts off. A beat that was dealt no minutes
       never happened, so counting it would have the screen claim a stretch
       was walked before the raccoon had left the door. */
    const tiny = planStory(3, LEGS);
    const unplayed = tiny.beats.filter((b) => b.minutes === 0).length;
    expect(unplayed, 'this fixture is meant to have a skipped beat').toBeGreaterThan(0);

    expect(storyAt(tiny, 0).done).toBe(0);
    expect(storyAt(tiny, 0).index).toBe(0);
    expect(storyAt(tiny, 3).done).toBe(LEGS.length - unplayed);
  });

  it('is clamped, so a negative or overlong reading cannot break the chip', () => {
    expect(storyAt(story, -50).beatId).toBe('door');
    expect(storyAt(story, 10_000).over).toBe(true);
  });
});

describe('the story and the journey agree', () => {
  it('finishes exactly when the journey arrives', () => {
    /* Driven through the real journey functions rather than a loose number,
       because these two are only useful if they cannot drift apart. */
    const started = startJourney({
      from: 'flat',
      plan: { to: 'square', modeId: 'walk', coins: 0, minutes: 14, distanceM: 900 },
      reachable: true,
      offered: true,
      balanceMinor: 0,
    });
    if (!started.ok) throw new Error('the journey refused');

    const story = planStory(started.journey.plan.minutes, LEGS);
    let journey = started.journey;
    while (journey.phase !== 'arrived') {
      expect(storyAt(story, journey.elapsedMinutes).over).toBe(false);
      journey = advanceJourney(journey, 1);
    }
    expect(storyAt(story, journey.elapsedMinutes).over).toBe(true);
  });
});

describe('a trip you have made before', () => {
  it('is told in full the first time', () => {
    expect(beatsToPlay(LEGS, 0, 2)).toEqual(LEGS);
  });

  it('loses a stretch each time you make it again', () => {
    expect(beatsToPlay(LEGS, 1, 2)).toHaveLength(3);
    expect(beatsToPlay(LEGS, 2, 2)).toHaveLength(2);
  });

  it('never shrinks past the floor, however many times you go', () => {
    for (const visits of [3, 10, 500]) {
      expect(beatsToPlay(LEGS, visits, 2), `${visits} visits`).toHaveLength(2);
    }
  });

  it('always keeps the leaving and the arriving', () => {
    /* Trim the ends and the trip stops being a trip: you would be dropped
       into the middle of a lane and cut off before you got anywhere. */
    for (const visits of [0, 1, 2, 9]) {
      const kept = beatsToPlay(LEGS, visits, 2);
      expect(kept[0]?.id, `${visits} visits`).toBe('door');
      expect(kept[kept.length - 1]?.id, `${visits} visits`).toBe('square');
    }
  });

  it('drops from the front of the middle, keeping what is nearest the end', () => {
    expect(beatsToPlay(LEGS, 1, 2).map((l) => l.id)).toEqual(['door', 'tram', 'square']);
  });

  it('keeps the legs in order, whatever it drops', () => {
    const order = LEGS.map((l) => l.id);
    for (const visits of [0, 1, 2, 5]) {
      const kept = beatsToPlay(LEGS, visits, 2).map((l) => l.id);
      const want = order.filter((id) => kept.includes(id));
      expect(kept).toEqual(want);
    }
  });

  it('leaves a one-leg trip alone', () => {
    const one: readonly StoryLeg[] = [{ id: 'only', share: 1, scene: 'street' }];
    expect(beatsToPlay(one, 99, 2)).toEqual(one);
  });

  it('ignores a floor bigger than the story', () => {
    expect(beatsToPlay(LEGS, 99, 99)).toEqual(LEGS);
  });
});
