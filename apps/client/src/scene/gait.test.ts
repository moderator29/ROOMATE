/**
 * The gait thresholds, which nothing tested until now.
 *
 * Flicker is the failure mode that matters here: a stick held at the edge of
 * a threshold must not change the clip twice a second, and the dead bands are
 * the only thing stopping it. They are cheap to get wrong in a refactor and
 * impossible to see in a screenshot, so they are pinned.
 */

import { describe, expect, it } from 'vitest';
import { BODY_FEEL, MOVEMENT } from '@roomate/content';
import { RUN_THRESHOLD, gaitForSpeed, poseBeforeMeasured, poseGait } from './gait.ts';

describe('gaitForSpeed', () => {
  it('stands still when he is standing still', () => {
    expect(gaitForSpeed(0)).toBe('idle');
  });

  it('walks at walking pace and runs at running pace', () => {
    expect(gaitForSpeed(MOVEMENT.walkSpeed, 'walk')).toBe('walk');
    expect(gaitForSpeed(MOVEMENT.runSpeed, 'run')).toBe('run');
  });

  it('holds its clip at the walk-to-run line, whichever side it came from', () => {
    // The flicker case: a joystick resting on the run tilt sits here.
    expect(gaitForSpeed(RUN_THRESHOLD, 'walk')).toBe('walk');
    expect(gaitForSpeed(RUN_THRESHOLD, 'run')).toBe('run');
  });

  it('takes more speed to break into a run than to keep one', () => {
    const above = RUN_THRESHOLD + BODY_FEEL.runHysteresis / 2;
    expect(gaitForSpeed(above, 'walk')).toBe('walk');
    expect(gaitForSpeed(above, 'run')).toBe('run');
  });

  it('keeps walking below the speed it took to set off', () => {
    const creeping = (BODY_FEEL.gaitStop + BODY_FEEL.gaitStart) / 2;
    expect(gaitForSpeed(creeping, 'idle')).toBe('idle');
    expect(gaitForSpeed(creeping, 'walk')).toBe('walk');
  });

  it('never flickers while a speed is held anywhere on the range', () => {
    for (let speed = 0; speed <= MOVEMENT.runSpeed + 0.5; speed += 0.01) {
      let gait = gaitForSpeed(speed);
      // Hold the same speed for a second of frames: the gait may settle once
      // and must then stay put.
      const settled = gaitForSpeed(speed, gait);
      for (let frame = 0; frame < 60; frame += 1) {
        gait = gaitForSpeed(speed, gait);
        expect(gait).toBe(settled);
      }
    }
  });
});

describe('poseGait', () => {
  it('reads an action as something done standing still', () => {
    expect(poseGait('scrub')).toBe('idle');
    expect(poseGait('sit')).toBe('idle');
  });

  it('leaves the two moving gaits alone', () => {
    expect(poseGait('walk')).toBe('walk');
    expect(poseGait('run')).toBe('run');
  });
});

describe('poseBeforeMeasured', () => {
  it('holds a seated clip back until the body has been measured standing', () => {
    expect(poseBeforeMeasured(false, 'seated-sip', 'idle')).toBe('idle');
    expect(poseBeforeMeasured(true, 'seated-sip', 'idle')).toBe('seated-sip');
  });

  it('lets a walk through either way', () => {
    expect(poseBeforeMeasured(false, 'walk', 'walk')).toBe('walk');
  });
});
