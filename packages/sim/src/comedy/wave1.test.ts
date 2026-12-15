import { describe, expect, it } from 'vitest';
import { COMEDY_BITS, FLATMATES, WAVE_1, type BitDef, type ChoiceKind } from '@roomate/content';
import { createNeeds } from '../needs/needs.js';
import { createFlatMemory, nicknamesOf, scarUp, type FlatMemory } from '../ai/memory.js';
import { createComedyDirector, tickComedy, type ComedyDirector } from './director.js';
import { resolveBit } from './resolve.js';
import { callbacksFor } from './callbacks.js';
import { flatScene } from './flatScene.js';
import { sceneMinute, type BitRun, type ComedyScene } from './scene.js';

const DAY = 3;

/** The flat as it really is at a minute: all four flatmates, by their own schedules. */
function sceneAt(def: BitDef, minute: number): ComedyScene {
  const tired = createNeeds({ hunger: 25, energy: 15 });
  const mateNeeds = Object.fromEntries(FLATMATES.map((m) => [m.id, tired]));
  const below = def.when.cleanlinessBelow;
  return flatScene({
    day: DAY,
    minute,
    players: [],
    mates: FLATMATES,
    mateNeeds,
    facts: def.when.facts ?? [],
    cleanliness: below === undefined ? 80 : below - 15,
    critical: false,
  });
}

/** The first seed and minute, inside the bit's own hours, at which the director starts it. */
function firstStart(
  def: BitDef,
  memory: FlatMemory = createFlatMemory(),
  fromSeed = 1,
): { director: ComedyDirector; run: BitRun; scene: ComedyScene } {
  for (let seed = fromSeed; seed < fromSeed + 400; seed += 1) {
    for (let minute = 0; minute < 1440; minute += 30) {
      const scene = sceneAt(def, minute);
      const tick = tickComedy(createComedyDirector(seed), scene, memory, [def]);
      if (tick.started !== null) return { director: tick.director, run: tick.started, scene };
    }
  }
  throw new Error(`${def.id} never fires from a real flat`);
}

describe('Wave 1: every bit fires from the real flat', () => {
  it('has seventeen bits', () => {
    expect(WAVE_1).toHaveLength(17);
  });

  for (const def of COMEDY_BITS) {
    describe(def.id, () => {
      it('fires from a real flat state and puts its choice to a cast actor', () => {
        const { run, scene } = firstStart(def);
        expect(run.bitId).toBe(def.id);
        const ids = scene.actors.map((a) => a.id);
        expect(ids).toContain(run.chooserId);
        const last = run.setup.directions.at(-1);
        expect(last?.beat).toBe('choice');
        expect(run.setup.choice?.options.map((o) => o.kind)).toEqual(
          def.choices.map((c) => c.kind),
        );
        for (const direction of run.setup.directions) {
          if ('who' in direction) expect(ids).toContain(direction.who);
        }
      });

      for (const choice of def.choices) {
        it(`answers "${choice.kind}" and remembers it tomorrow`, () => {
          const { director, run, scene } = firstStart(def);
          const done = resolveBit(
            director,
            run,
            choice.kind,
            createFlatMemory(),
            sceneMinute(scene),
            [def],
          );
          expect(done.director.running).toBeNull();
          expect(done.stage.part).toBe('outcome');
          expect(done.stage.directions.length).toBeGreaterThan(0);
          expect(done.clip.stages).toEqual([run.setup, done.stage]);
          expect(done.memory.bits.map((b) => b.bitId)).toEqual([def.id]);

          const tomorrow = callbacksFor(done.memory, DAY + 1, [def]);
          expect(tomorrow.length).toBeGreaterThan(0);
          expect(tomorrow.every((s) => s.part === 'callback' && s.runId === run.runId)).toBe(true);

          for (const { who, name } of done.ripple.nicknames) {
            expect(nicknamesOf(done.memory, who, DAY + 1)).toContain(name);
          }
          for (const scar of done.ripple.scars) {
            expect(scarUp(done.memory, scar, DAY + 1)).toBe(true);
          }
        });
      }

      const rolled = def.choices.filter((c) => c.flopped !== undefined);
      for (const choice of rolled) {
        it(`"${choice.kind}" can land and can flop`, () => {
          const seen = new Set<boolean>();
          for (let seed = 1; seed < 400 && seen.size < 2; seed += 7) {
            const { director, run, scene } = firstStart(def, createFlatMemory(), seed);
            const done = resolveBit(
              director,
              run,
              choice.kind,
              createFlatMemory(),
              sceneMinute(scene),
              [def],
            );
            seen.add(done.landed);
          }
          expect([...seen].sort()).toEqual([false, true]);
        });
      }
    });
  }
});

describe('the director', () => {
  const bit = WAVE_1.find((b) => b.id === 'last-slice');
  if (bit === undefined) throw new Error('last-slice is a Wave 1 bit');

  it('never fires in a critical moment', () => {
    for (let seed = 1; seed < 200; seed += 1) {
      const scene = { ...sceneAt(bit, 19 * 60), critical: true };
      expect(tickComedy(createComedyDirector(seed), scene, createFlatMemory(), [bit]).started).toBe(
        null,
      );
    }
  });

  it('keeps quiet after a bit and holds one bit at a time', () => {
    const { director, run, scene } = firstStart(bit);
    const waiting = tickComedy(
      { ...director, nextCheckAt: 0 },
      { ...scene, minute: scene.minute + 10 },
      createFlatMemory(),
      [bit],
    );
    expect(waiting.started).toBeNull();
    const done = resolveBit(director, run, 'own-it', createFlatMemory(), sceneMinute(scene));
    expect(done.director.quietUntil).toBeGreaterThan(sceneMinute(scene));
  });

  it('casts a real player first, and gives the player the choice', () => {
    const def = WAVE_1.find((b) => b.id === 'last-slice');
    if (def === undefined) throw new Error('last-slice is a Wave 1 bit');
    let playerChose = 0;
    for (let seed = 1; seed < 300; seed += 1) {
      const scene = flatScene({
        day: DAY,
        minute: 19 * 60,
        players: [{ id: 'p1', character: 'gymbro' }],
        mates: FLATMATES,
        facts: ['pizza-in'],
        cleanliness: 80,
        critical: false,
      });
      const tick = tickComedy(createComedyDirector(seed), scene, createFlatMemory(), [def]);
      if (tick.started === null) continue;
      expect(scene.actors.filter((a) => a.character === 'gymbro')).toHaveLength(1);
      if (tick.started.chooserId === 'p1') playerChose += 1;
      expect(tick.started.chooserIsPlayer).toBe(tick.started.chooserId === 'p1');
    }
    expect(playerChose).toBeGreaterThan(0);
  });

  it('sharpens the line the second time the same culprit does it', () => {
    const { director, run, scene } = firstStart(bit);
    const done = resolveBit(director, run, 'own-it', createFlatMemory(), sceneMinute(scene), [bit]);
    const later = { ...scene, day: DAY + bit.cooldownDays };
    for (let seed = 1; seed < 400; seed += 1) {
      const tick = tickComedy(createComedyDirector(seed), later, done.memory, [bit]);
      const again = tick.started;
      if (again !== null && again.cast.culprit === run.cast.culprit) {
        expect(again.level).toBeGreaterThan(0);
        return;
      }
    }
    throw new Error('the same culprit never came round again');
  });
});

describe('every answer is one the bit offers', () => {
  it('refuses an answer a bit does not offer', () => {
    const def = WAVE_1[0];
    if (def === undefined) throw new Error('Wave 1 has bits');
    const { director, run, scene } = firstStart(def);
    const offered = new Set<ChoiceKind>(def.choices.map((c) => c.kind));
    const stranger: ChoiceKind = offered.has('confront') ? 'own-it' : 'confront';
    expect(() =>
      resolveBit(director, run, stranger, createFlatMemory(), sceneMinute(scene), [def]),
    ).toThrow();
  });
});
