/**
 * The day and clock pill, top centre: a phase icon, `Day 12`, a divider and
 * the time. Straight off the HUD board.
 */

import { Moon, Sun, Sunrise, Sunset } from 'lucide-react';
import { PHASE_LABEL, type DayPhase } from '@roomate/content';
import { formatClock } from '@roomate/sim';
import { cx } from '../ui/cx.ts';
import { useGameStore } from '../game/store.ts';
import styles from './hud.module.css';

const PHASE_ICON = {
  morning: Sunrise,
  afternoon: Sun,
  evening: Sunset,
  night: Moon,
} as const satisfies Record<DayPhase, unknown>;

export function ClockPill(): React.JSX.Element {
  const clock = useGameStore((s) => s.clock);
  const phase = useGameStore((s) => s.phase);
  const Icon = PHASE_ICON[phase];

  return (
    <div className={cx(styles.pill, styles.clockPill)} data-testid="clock-pill">
      <span className={styles.phaseIcon} title={PHASE_LABEL[phase]}>
        <Icon size={16} aria-hidden />
      </span>
      <span>Day {clock.day}</span>
      <span className={styles.clockDivider} aria-hidden />
      <span>{formatClock(clock)}</span>
    </div>
  );
}
