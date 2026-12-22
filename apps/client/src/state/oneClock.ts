/**
 * One clock, on the map as in the flat.
 *
 * The flat owns the day while it is on screen, and it is off screen while the
 * map is up. So the map lives the minutes itself, by the flat's own rules
 * (`passTime`), and hands the day back: what he watched for ten minutes cost
 * him ten minutes, hunger and all, and a train he followed is where he left it.
 *
 * The rules a frame is held to are the flat's too: a slow frame is worth
 * `CLOCK.maxFrameSeconds` at most, a hidden tab is worth nothing, and a pause
 * holds everything.
 */

import { CLOCK, FLAT_3B, type CharacterId } from '@roomate/content';
import {
  clockPhase,
  frameStepSeconds,
  passTime,
  simMinutesFor,
  wholeMinute,
  type SimClock,
} from '@roomate/sim';
import { houseCast } from '../game/household.ts';
import { useGameStore } from '../game/store.ts';
import { useComedy } from './comedy.ts';
import { flatRunning } from './feed.ts';
import { readFlatSave, writeFlatSave } from './flatSave.ts';
import { useJar } from './jar.ts';
import { passOutings, useOutings } from './outings.ts';
import { simHeldNow } from './pause.ts';
import { useProfile } from './profile.ts';

/** Lived, and not yet a whole minute: the store turns over a minute at a time. */
let owed = 0;
/** The day is written down this often while the map is up, in sim minutes. */
const SAVE_EVERY_MINUTES = 15;
let sinceSave = 0;

/** Whether there is a day to live: a new player's has not begun until he walks in. */
export function dayBegun(clock: SimClock = useGameStore.getState().clock): boolean {
  return clock.minuteOfDay > 0 || clock.day > CLOCK.startDay;
}

/** After a reload the day is on the disk, not in memory. The map reads the same one the flat will. */
export function wakeDay(): void {
  if (dayBegun()) return;
  const saved = readFlatSave();
  if (saved === null) return;
  const { clock, household, needs, stayedIn } = saved;
  useOutings.getState().keep(stayedIn ?? []);
  useGameStore.getState().patch({ clock, household, needs, phase: clockPhase(clock) });
}

function write(): void {
  sinceSave = 0;
  const { clock, household, needs } = useGameStore.getState();
  /* Whatever else the flat keeps in the same save (his hellos, its comedy) stays in it. */
  const comedy = useComedy.getState().soloFlat;
  writeFlatSave({
    ...readFlatSave(),
    clock,
    household,
    needs,
    stayedIn: useOutings.getState().stayedIn,
    ...(comedy === null ? {} : { comedy }),
  });
}

/** Spends sim minutes on the day: his needs, the flat's dirt and rent, and the hour. */
export function spendMinutes(minutes: number): void {
  if (!(minutes > 0) || !dayBegun() || flatRunning()) return;
  const store = useGameStore.getState();
  const player: CharacterId = useProfile.getState().characterId;
  const mates = houseCast(player);
  const { clock, needs, household } = store;
  const { day } = passTime({ clock, needs, household }, minutes, 1 + mates.length);
  passOutings(clock, day.clock);
  store.patch({ ...day, phase: clockPhase(day.clock) });
  if (day.clock.day > clock.day)
    useJar.getState().hearRoommates(
      FLAT_3B.id,
      mates.map(({ id }) => id),
      player,
      wholeMinute(day.clock),
    );
  sinceSave += minutes;
  if (sinceSave >= SAVE_EVERY_MINUTES) write();
}

/** One frame of watching, in real seconds. */
export function watchFrame(elapsedSeconds: number): void {
  if (!dayBegun() || flatRunning() || simHeldNow()) return;
  owed += simMinutesFor(frameStepSeconds(elapsedSeconds));
  if (owed < 1) return;
  const whole = Math.floor(owed);
  owed -= whole;
  spendMinutes(whole);
}

/** The absolute sim minute, to the fraction: what the timetable is read at. */
export function minuteNow(): number {
  const { clock } = useGameStore.getState();
  return clock.day * CLOCK.minutesPerDay + clock.minuteOfDay + owed;
}

/** The map is going: the last part of a minute is lived too, and the day is written down. */
export function endWatch(): void {
  spendMinutes(owed);
  owed = 0;
  if (dayBegun() && !flatRunning()) write();
}
