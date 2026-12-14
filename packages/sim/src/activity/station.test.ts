import { describe, expect, it } from 'vitest';
import { STATIONS, activityById, stationFor, type ActivityDef } from '@roomate/content';
import {
  onEquipment,
  startStations,
  stationClip,
  stepStation,
  type StationInput,
  type StationPhase,
  type StationRun,
} from './station.js';

function gym(): ActivityDef {
  const found = activityById('gym-workout');
  if (found === undefined) throw new Error('no gym');
  return found;
}

const ON = (beatNow: number | null): StationInput => ({ beatNow, atApproach: true, aligned: true });

describe('using a station', () => {
  it('walks up, lines up, starts, loops, stops, rests, and moves on, in that order', () => {
    const activity = gym();
    /* The treadmill is beat 1. */
    let run: StationRun = { ...startStations(activity), beatIndex: 1, anchor: 'treadmill' };
    const seen: StationPhase[] = [run.phase];
    const note = (): void => {
      if (seen[seen.length - 1] !== run.phase) seen.push(run.phase);
    };
    const treadmill = stationFor('treadmill');
    run = stepStation(run, activity, { beatNow: 1, atApproach: false, aligned: false }, 1);
    expect(run.phase).toBe('approach');
    run = stepStation(run, activity, { beatNow: 1, atApproach: true, aligned: false }, 0.1);
    note();
    run = stepStation(run, activity, { beatNow: 1, atApproach: true, aligned: false }, 0.5);
    expect(run.phase).toBe('align');
    run = stepStation(run, activity, ON(1), 0.1);
    note();
    for (let t = 0; t < 30; t += 0.1) {
      run = stepStation(run, activity, ON(1), 0.1);
      note();
    }
    expect(run.phase).toBe('loop');
    for (let t = 0; t < treadmill.stopSeconds + treadmill.restSeconds + 1; t += 0.1) {
      run = stepStation(run, activity, ON(2), 0.1);
      note();
    }
    expect(seen.slice(0, 7)).toEqual([
      'approach',
      'align',
      'start',
      'loop',
      'stop',
      'rest',
      'approach',
    ]);
    expect(run.beatIndex).toBe(2);
    expect(run.anchor).toBe('exercise-bike');
  });

  it('never starts a clip off its mark', () => {
    const activity = gym();
    let run = startStations(activity);
    for (let i = 0; i < 100; i += 1) {
      run = stepStation(run, activity, { beatNow: 0, atApproach: true, aligned: false }, 0.1);
    }
    expect(run.phase).toBe('align');
    expect(onEquipment(run)).toBe(false);
  });

  it('holds the loop for as long as the session is on that beat', () => {
    const activity = gym();
    let run: StationRun = { ...startStations(activity), beatIndex: 3, anchor: 'weight-bench' };
    for (let i = 0; i < 600; i += 1) run = stepStation(run, activity, ON(3), 0.1);
    expect(run.phase).toBe('loop');
    expect(stationClip(run)).toBe(STATIONS['weight-bench']?.loop);
  });

  it('skips a station whose beat ended before the raccoon got there', () => {
    const activity = gym();
    let run = startStations(activity);
    run = stepStation(run, activity, { beatNow: 2, atApproach: false, aligned: false }, 0.1);
    expect(run.phase).toBe('approach');
    expect(run.beatIndex).toBe(2);
  });

  it('finishes after the last station with no rest, and when the session ends', () => {
    const activity = gym();
    const last = activity.beats.length - 1;
    let run: StationRun = { ...startStations(activity), beatIndex: last, anchor: 'gym-mat' };
    run = stepStation(run, activity, ON(last), 0.1);
    run = stepStation(run, activity, ON(last), 0.1);
    for (let i = 0; i < 40; i += 1) run = stepStation(run, activity, ON(last), 0.1);
    expect(run.phase).toBe('loop');
    for (let i = 0; i < 40; i += 1) run = stepStation(run, activity, ON(null), 0.1);
    expect(run.phase).toBe('done');
    expect(stationClip(run)).toBe('idle');
  });

  it('plays each phase on its own clip', () => {
    const run: StationRun = { beatIndex: 1, anchor: 'treadmill', phase: 'start', phaseSeconds: 0 };
    const t = STATIONS.treadmill;
    expect(stationClip(run)).toBe(t?.start);
    expect(stationClip({ ...run, phase: 'stop' })).toBe(t?.stop);
    expect(stationClip({ ...run, phase: 'rest' })).toBe(t?.rest);
    expect(stationClip({ ...run, phase: 'approach' })).toBe('walk');
  });
});
