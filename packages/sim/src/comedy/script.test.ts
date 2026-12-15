import { describe, expect, it } from 'vitest';
import { GATE_SCENE, type SceneScriptDef } from '@roomate/content';
import { scriptScene } from './script.js';

const lines = (scene: ReturnType<typeof scriptScene>): readonly string[] =>
  scene.directions.flatMap((d) => (d.beat === 'say' ? [`${d.who}: ${d.line}`] : []));

describe('scriptScene', () => {
  const scene = scriptScene(GATE_SCENE);

  it('plays the same, every time', () => {
    expect(scriptScene(GATE_SCENE)).toEqual(scene);
  });

  it('plays the acts in order, one after another, on one clock', () => {
    expect(scene.acts.map((a) => a.bitId)).toEqual(['midnight-thief', 'last-slice']);
    const [first, second] = scene.acts;
    expect(first?.startMs).toBe(0);
    expect(second?.startMs).toBeGreaterThanOrEqual(first?.endMs ?? Infinity);
    expect(scene.endMs).toBe(second?.endMs);
    for (let i = 1; i < scene.directions.length; i += 1) {
      expect(scene.directions[i]?.atMs).toBeGreaterThanOrEqual(scene.directions[i - 1]?.atMs ?? 0);
    }
  });

  it('decides the answer instead of rolling it', () => {
    expect(scene.acts.map((a) => a.landed)).toEqual([false, false]);
    const landed: SceneScriptDef = {
      ...GATE_SCENE,
      acts: GATE_SCENE.acts.map((a) => ({ ...a, outcome: 'landed' as const })),
    };
    const kind = scriptScene(landed);
    expect(kind.acts.map((a) => a.landed)).toEqual([true, true]);
    expect(lines(kind)).toContain('freeloader: Food poisoning does not respect office hours.');
  });

  it('speaks the library: the flopped excuse, the sauce, the screen', () => {
    const said = lines(scene);
    expect(said).toContain('gymbro: That was mine. It had my name on it.');
    expect(said).toContain('freeloader: I am only testing your food. Safety first.');
    expect(said).toContain('gymbro: You have sauce all over your face.');
    expect(said).toContain('freeloader: Sorry, I have to take this.');
    expect(said).toContain('gymbro: Your screen is off.');
    expect(said.indexOf('gymbro: You have sauce all over your face.')).toBeLessThan(
      said.indexOf('gymbro: Your screen is off.'),
    );
  });

  it('lets every personality react in the first act and nobody repeat it in the second', () => {
    const said = lines(scene);
    expect(said).toContain('gymbro: Compensation. In protein. Today.');
    expect(said.filter((l) => l === 'influencer: Hold that face. This is content.')).toHaveLength(
      1,
    );
  });

  it('leaves its ripple on the relationships, and both nicknames on the flat', () => {
    const [first, second] = scene.acts;
    const soured = first?.ripple.bonds.find((b) => b.who === 'gymbro' && b.toward === 'freeloader');
    expect((soured?.warmth ?? 0) + (soured?.trust ?? 0)).toBeLessThan(0);
    expect(first?.ripple.nicknames).toEqual([{ who: 'freeloader', name: 'The Night Chef' }]);
    expect(second?.ripple.nicknames).toEqual([{ who: 'freeloader', name: 'Captain Sharing' }]);
    expect(scene.memory.nicknames.map((n) => n.name)).toEqual(
      expect.arrayContaining(['The Night Chef', 'Captain Sharing']),
    );
  });

  it('runs between 45 and 60 seconds, the length of the gate film', () => {
    expect(scene.endMs).toBeGreaterThan(45_000);
    expect(scene.endMs).toBeLessThan(60_000);
  });
});
