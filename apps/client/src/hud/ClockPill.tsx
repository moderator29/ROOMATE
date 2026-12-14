/**
 * The day and clock pill, top centre: a phase icon, `Day 12`, a divider and
 * the time. Straight off the HUD board.
 *
 * The hour turning is the one thing in this HUD that used to happen in
 * silence — a number quietly becoming another number, in a game about
 * surviving until rent day. So the pill marks it: the icon turns over, the
 * name of the new phase slides in, and a soft bell rings a little lower
 * each time, from the morning through to the night.
 */

import { useEffect, useRef, useState } from 'react';
import { Moon, Sun, Sunrise, Sunset } from '../ui/icons/index.ts';
import { formatNumber, PHASE_LABEL, t, type DayPhase } from '@roomate/content';
import { formatClock } from '@roomate/sim';
import { cx } from '../ui/cx.ts';
import { haptic, prefersReducedMotion } from '../ui/index.ts';
import { playSound } from '../audio/bus.ts';
import { useGameStore } from '../game/store.ts';
import styles from './hud.module.css';

const PHASE_ICON = {
  morning: Sunrise,
  afternoon: Sun,
  evening: Sunset,
  night: Moon,
} as const satisfies Record<DayPhase, unknown>;

/** The bell, a step lower as the day goes on. One file, four pitches. */
const PHASE_PITCH: Readonly<Record<DayPhase, number>> = {
  morning: 1.18,
  afternoon: 1.06,
  evening: 0.94,
  night: 0.84,
};

/** How long the turn-over runs. Matches `turnOver` in the stylesheet. */
const TURN_MS = 620;

export function ClockPill(): React.JSX.Element {
  const clock = useGameStore((s) => s.clock);
  const phase = useGameStore((s) => s.phase);
  const Icon = PHASE_ICON[phase];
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

  return (
    <div
      className={cx(styles.pill, styles.clockPill, turning && styles.hourTurn)}
      data-testid="clock-pill"
    >
      <span className={styles.phaseIcon} title={PHASE_LABEL[phase]}>
        <Icon size={16} aria-hidden />
      </span>
      <span className={styles.clockDay}>
        {t('hud.clock.day', { day: formatNumber(clock.day) })}
      </span>
      <span className={cx(styles.clockDivider, styles.clockDay)} aria-hidden />
      <span>{formatClock(clock)}</span>
      {/* The hour has a name as well as a number, where there is room for
          it. On a phone the icon says the same thing in 16 pixels. */}
      <span key={phase} className={styles.phaseWord}>
        {PHASE_LABEL[phase]}
      </span>
    </div>
  );
}
