import { t, thresholdOf } from '@roomate/content';
import { Button } from '../ui/index.ts';
import { CalmLine } from '../motto/CalmLine.tsx';
import { useWorldLoad } from '../perf/worldLoad.ts';
import { sentBackTo } from '../platform/comeBack.ts';
import type { DoorPhase } from '../threshold/doorPhase.ts';
import { Threshold } from '../threshold/Threshold.tsx';
import styles from './SceneLoading.module.css';

export interface SceneLoadingProps {
  /**
   * The way into the world, which knows how far it has got
   * (`perf/worldLoad.ts`): the light under the door fills. Everywhere else
   * only code is on its way, which reports no progress, and the light
   * breathes instead of pretending to measure.
   */
  readonly measured?: boolean;
  /** The world behind is drawn: the door opens onto it. */
  readonly open?: boolean;
  /** How the wait is going: a slow one says so, a stuck one offers a reload. */
  readonly door?: DoorPhase;
  readonly onReload?: (() => void) | undefined;
}

/**
 * What fills the screen while the 3D arrives (FRONTEND-INVENTORY 1.2): the
 * outside of Flat 3B, with everybody's shoes by the mat. Never a blank
 * frame. The veil over the world (`GameReveal`) is this same door, so the
 * code arriving and the world being built are one wait, and it ends the way
 * coming home does.
 *
 * Loading is the calm half of the motto (DECISIONS, 15 December): calm lines
 * turn at the foot. The status is named once for a screen reader; the
 * turning lines are not read out every few seconds.
 */
export function SceneLoading({
  measured = false,
  open = false,
  door = 'waiting',
  onReload,
}: SceneLoadingProps): React.JSX.Element {
  /* A page loaded again waits at the door he was standing at, not at home. */
  const back = sentBackTo();
  const way = (back === null ? null : thresholdOf(back.place)) ?? 'home';
  const fraction = useWorldLoad((s) => s.fraction);
  return (
    <div
      className={styles.loading}
      data-testid="scene-loading"
      role="status"
      aria-label={t('boot.label.assets')}
    >
      <Threshold
        door={way}
        named={way === 'home'}
        open={open}
        fraction={measured ? fraction : undefined}
      >
        {door === 'waiting' || door === 'open' || onReload === undefined ? (
          <CalmLine />
        ) : (
          <>
            <span>{t(door === 'slow' ? 'boot.label.slow' : 'arrival.stuck.line')}</span>
            {door === 'stuck' ? (
              <Button variant="secondary" onClick={onReload} testId="world-reload">
                {t('error.action.reload')}
              </Button>
            ) : null}
          </>
        )}
      </Threshold>
    </div>
  );
}
