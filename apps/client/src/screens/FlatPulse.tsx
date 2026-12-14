import { Clock, Users } from '../ui/icons/index.ts';
import { PHASE_LABEL, t } from '@roomate/content';
import { useGameStore } from '../game/store.ts';
import styles from './FlatPulse.module.css';

/**
 * One quiet line that says the flat is a place, not a menu: how many raccoons
 * are in it and what time it is in there.
 *
 * **Every number here is read from the running simulation.** Until a flat has
 * actually been stepped there is nothing true to say, so the strip does not
 * render at all. Nothing on this screen is ever invented, estimated or
 * rounded up from a guess — a made-up player count is worse than no count.
 */
export function FlatPulse(): React.JSX.Element | null {
  const roommates = useGameStore((s) => s.roommates);
  const clock = useGameStore((s) => s.clock);
  const phase = useGameStore((s) => s.phase);

  const inFlat = roommates.filter((mate) => mate.online).length;
  if (inFlat === 0) return null;

  return (
    <div className={styles.pulse} data-testid="flat-pulse">
      <span className={styles.item}>
        <Users size={16} strokeWidth={2.6} aria-hidden="true" />
        <span className={styles.count}>{inFlat}</span>
        {t('title.pulse.inflat')}
      </span>
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.item}>
        <Clock size={16} strokeWidth={2.6} aria-hidden="true" />
        {t('title.pulse.line', { day: clock.day, phase: PHASE_LABEL[phase] })}
      </span>
    </div>
  );
}
