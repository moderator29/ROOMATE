import type { DayPhase } from '@roomate/content';
import styles from './WorldBackdrop.module.css';

/** The flat, shot from the real scene. See `ui/NightCity.tsx` for the bake. */
const WORLD_STILL = '/assets/backdrops/flat-evening.webp';

export interface WorldBackdropProps {
  readonly phase: DayPhase;
}

/**
 * The world behind a sheet (DECISIONS 14 December: no screen is a full
 * black page; the game world stays visible).
 *
 * A routed screen is not mounted inside the running scene, so what shows
 * is the flat's own still, graded by the hour the world is at: open and
 * warm by day, deeper and cool at night. It is a seam: once a screen can
 * open over the live canvas, the canvas goes here and the grade stays.
 */
export function WorldBackdrop({ phase }: WorldBackdropProps): React.JSX.Element {
  return (
    <div className={styles.world} data-phase={phase} aria-hidden="true">
      <img className={styles.still} src={WORLD_STILL} alt="" decoding="async" />
      <span className={styles.grade} />
    </div>
  );
}
