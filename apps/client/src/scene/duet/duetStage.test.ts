import { describe, expect, it } from 'vitest';
import { DUETS } from '@roomate/content';
import type { Motion } from '../CharacterRig.tsx';
import { DuetStage } from './duetStage.ts';

const at = (x: number, z: number): Motion => ({ x, z, facing: 0, speed: 0, action: null });

function run(stage: DuetStage, lead: Motion, other: Motion, seconds: number): boolean {
  let finished = false;
  for (let t = 0; t < seconds; t += 1 / 30)
    finished = stage.update(1 / 30, lead, other) || finished;
  return finished;
}

describe('DuetStage', () => {
  it('brings two raccoons to the spacing, facing each other', () => {
    const stage = new DuetStage();
    const lead = at(0, 0);
    const other = at(3, 0);
    stage.start('chat', lead, other);
    run(stage, lead, other, 3);
    expect(other.x - lead.x).toBeCloseTo(DUETS.chat.spacingM, 2);
    expect(Math.sin(lead.facing)).toBeCloseTo(1, 2);
    expect(Math.sin(other.facing)).toBeCloseTo(-1, 2);
  });

  it('hands out clips and faces by beat, then lets go', () => {
    const stage = new DuetStage();
    const lead = at(0, 0);
    const other = at(1, 0);
    stage.start('caught', lead, other);
    run(stage, lead, other, 1.5);
    expect(lead.clip).toBe('caught-freeze');
    expect(other.clip).toBe('double-take');
    const finished = run(stage, lead, other, DUETS.caught.seconds);
    expect(finished).toBe(true);
    expect(stage.playing).toBeNull();
    expect(lead.clip).toBeNull();
    expect(other.expression).toBeNull();
  });
});
