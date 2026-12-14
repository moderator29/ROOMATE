/**
 * Using equipment, one station at a time: walk up, line up, start, the
 * exercise loop, stop, rest, and on to the next.
 *
 * The founder, 14 December: gyms must be usable, every piece of equipment
 * with an approach anchor, an aligned start, an exercise loop, a stop, rest,
 * and a move to the next station. This machine is that, for any activity.
 *
 * There is one clock. The session's beats (`currentBeat`, sim minutes) say
 * which station the raccoon should be at; this machine only choreographs
 * getting there and getting out. The loop holds while the session is on this
 * station's beat and stops when the session moves on. The walk and the turn
 * are the scene's: it reports `atApproach` once the raccoon reached the
 * anchor's approach spot and `aligned` once it stands on the use spot facing
 * the anchor's way, so nothing ever starts a clip off its mark. A slow walk
 * that arrives after its beat is over skips that station rather than playing
 * it late. Pure: real seconds in, state out.
 */

import { stationFor, type ActivityDef } from '@roomate/content';

export type StationPhase = 'approach' | 'align' | 'start' | 'loop' | 'stop' | 'rest' | 'done';

export interface StationRun {
  /** The beat, and so the anchor, being worked. */
  readonly beatIndex: number;
  readonly anchor: string;
  readonly phase: StationPhase;
  readonly phaseSeconds: number;
}

export interface StationInput {
  /** The session's beat now (`currentBeat(...).index`), or null once it is not active. */
  readonly beatNow: number | null;
  /** The raccoon stands at the anchor's approach spot. */
  readonly atApproach: boolean;
  /** The raccoon stands on the use spot, facing the anchor's way. */
  readonly aligned: boolean;
}

function at(activity: ActivityDef, beatIndex: number): StationRun {
  return {
    beatIndex,
    anchor: activity.beats[beatIndex]?.anchor ?? '',
    phase: 'approach',
    phaseSeconds: 0,
  };
}

/** The first station of an activity, walking up to it. */
export function startStations(activity: ActivityDef): StationRun {
  return at(activity, 0);
}

function done(run: StationRun): StationRun {
  return { ...run, phase: 'done', phaseSeconds: 0 };
}

/** Moving on: to the beat the session is on, or done when there is none. */
function moveOn(run: StationRun, activity: ActivityDef, beatNow: number | null): StationRun {
  if (beatNow === null) return done(run);
  const next = Math.max(run.beatIndex + 1, beatNow);
  return next >= activity.beats.length ? done(run) : at(activity, next);
}

function enter(run: StationRun, phase: StationPhase): StationRun {
  return { ...run, phase, phaseSeconds: 0 };
}

/** Advance by `dtSeconds` of real time. */
export function stepStation(
  run: StationRun,
  activity: ActivityDef,
  input: StationInput,
  dtSeconds: number,
): StationRun {
  if (run.phase === 'done') return run;
  const station = stationFor(run.anchor);
  const r = { ...run, phaseSeconds: run.phaseSeconds + Math.max(0, dtSeconds) };
  const beatOver = input.beatNow === null || input.beatNow > r.beatIndex;

  switch (r.phase) {
    case 'approach':
    case 'align':
      /* Never start a station whose time is already up: go to the one that is on. */
      if (beatOver) return input.beatNow === null ? done(r) : at(activity, input.beatNow);
      if (r.phase === 'approach') return input.atApproach ? enter(r, 'align') : r;
      return input.aligned ? enter(r, 'start') : r;
    case 'start':
      return r.phaseSeconds >= station.startSeconds ? enter(r, 'loop') : r;
    case 'loop':
      return beatOver ? enter(r, 'stop') : r;
    case 'stop': {
      if (r.phaseSeconds < station.stopSeconds) return r;
      const last = r.beatIndex >= activity.beats.length - 1;
      return station.restSeconds > 0 && !last
        ? enter(r, 'rest')
        : moveOn(r, activity, input.beatNow);
    }
    case 'rest':
      return r.phaseSeconds >= station.restSeconds ? moveOn(r, activity, input.beatNow) : r;
    case 'done':
      return r;
  }
}

/** The clip the body plays now, for the scene. Walking and turning are the locomotion's. */
export function stationClip(run: StationRun): string {
  const station = stationFor(run.anchor);
  switch (run.phase) {
    case 'approach':
      return 'walk';
    case 'align':
      return 'turn-in-place';
    case 'start':
      return station.start;
    case 'loop':
      return station.loop;
    case 'stop':
      return station.stop;
    case 'rest':
      return station.rest;
    case 'done':
      return 'idle';
  }
}

/** Whether the raccoon is on the equipment (between the start and the end of the stop). */
export function onEquipment(run: StationRun): boolean {
  return run.phase === 'start' || run.phase === 'loop' || run.phase === 'stop';
}
