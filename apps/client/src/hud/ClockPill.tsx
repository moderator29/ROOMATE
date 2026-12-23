/**
 * The day and clock pill, top centre: the sky icon (the hour, and the day's
 * weather from the sim), `Day 12`, a divider and the time. Straight off the
 * HUD board.
 *
 * The hour turning is the one thing in this HUD that used to happen in
 * silence — a number quietly becoming another number, in a game about
 * surviving until rent day. So the pill marks it: the icon turns over, the
 * name of the new phase slides in, and a soft bell rings a little lower
 * each time, from the morning through to the night.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarClock } from '../ui/icons/index.ts';
import { formatNumber, PHASE_LABEL, t, WINTER, type DayPhase } from '@roomate/content';
import { formatClock } from '@roomate/sim';
import { weatherToday } from '../world/weatherNow.ts';
import { cx } from '../ui/cx.ts';
import { haptic, prefersReducedMotion } from '../ui/index.ts';
import { playSound } from '../audio/bus.ts';
import { useGameStore } from '../game/store.ts';
import { useMinute } from '../game/steady.ts';
import { winterAsked } from '../world/winter/season.ts';
import { skyIcon } from './skyIcon.ts';
import styles from './hud.module.css';

/** The bell, a step lower as the day goes on. One file, four pitches. */
const PHASE_PITCH: Readonly<Record<DayPhase, number>> = {
  morning: 1.18,
  afternoon: 1.06,
  evening: 0.94,
  night: 0.84,
};

/** How long the turn-over runs. Matches `turnOver` in the stylesheet. */
const TURN_MS = 620;

export interface ClockPillProps {
  /** Rent is near: the date's mark takes the sky's place, and the hour opens it. */
  readonly due?: { readonly label: string; readonly onOpen: () => void } | undefined;
}

export function ClockPill({ due }: ClockPillProps): React.JSX.Element {
  const clock = useMinute();
  const phase = useGameStore((s) => s.phase);
  /* The city's sky, the one the street and its sound are under. */
  const weather = useMemo(() => weatherToday(clock.day), [clock.day]);
  /*
   * A winter city is snowing whatever the day's roll: the pill says so,
   * never "Clear". Sleet names itself.
   */
  const snowing = useMemo(() => winterAsked(), []) && weather.id !== 'sleet';
  const Icon = skyIcon(phase, weather.id, snowing);
  const sky = t('hud.clock.sky', {
    phase: PHASE_LABEL[phase],
    weather: snowing ? WINTER.skyName : weather.name,
  });
  const [turning, setTurning] = useState(false);
  const was = useRef<DayPhase | null>(null);

  useEffect(() => {
    const before = was.current;
    was.current = phase;
    // Not on the first paint: arriving in the flat in the morning is not
    // the morning arriving.
    if (before === null || before === phase) return;

    playSound('hour', { rate: PHASE_PITCH[phase] });
    haptic('tick');
    if (prefersReducedMotion()) return;
    setTurning(true);
    const timer = window.setTimeout(() => {
      setTurning(false);
    }, TURN_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [phase]);

  const shape = cx(styles.pill, styles.clockPill, turning && styles.hourTurn);
  const day = (
    <>
      <span className={styles.clockDay}>
        {t('hud.clock.day', { day: formatNumber(clock.day) })}
      </span>
      <span className={cx(styles.clockDivider, styles.clockDay)} aria-hidden />
      <span className={styles.figure}>{formatClock(clock)}</span>
    </>
  );

  if (due !== undefined) {
    return (
      <button
        type="button"
        className={cx(shape, styles.clockDue)}
        aria-label={`${formatClock(clock)}. ${due.label}`}
        data-testid="clock-pill"
        onClick={() => {
          haptic('open');
          due.onOpen();
        }}
      >
        <CalendarClock size={16} aria-hidden />
        {day}
      </button>
    );
  }

  return (
    <div className={shape} data-testid="clock-pill">
      <span
        className={styles.phaseIcon}
        role="img"
        aria-label={sky}
        title={sky}
        data-weather={weather.id}
        data-testid="clock-sky"
      >
        <Icon size={16} aria-hidden />
      </span>
      {day}
      {/* The hour and the sky have names as well as an icon, where there
          is room for them. On a phone the icon says both in 16 pixels. */}
      <span key={phase} className={styles.phaseWord}>
        {sky}
      </span>
    </div>
  );
}
