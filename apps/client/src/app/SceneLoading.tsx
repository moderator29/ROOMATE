import { t, thresholdOf } from '@roomate/content';
import { Button } from '../ui/index.ts';
import { useWorldLoad } from '../perf/worldLoad.ts';
import { usePlace } from '../world/place/placeStore.ts';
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
 * way into wherever he is, which at the start of a game is Flat 3B. Never a
 * blank frame. The veil over the world (`GameReveal`) is this same door, so the
 * code arriving and the world being built are one wait, and it ends the way
 * coming home does.
 *
 * It says nothing while things go well (the founder, 23 December: "not all
 * this text on the down"). Only a slow or a stuck door has words.
 */
export function SceneLoading({
  measured = false,
  open = false,
  door = 'waiting',
  onReload,
}: SceneLoadingProps): React.JSX.Element {
  const place = usePlace((s) => s.place);
  const from = usePlace((s) => s.from);
  const sought = usePlace((s) => s.sought);
  const way = thresholdOf(place, from?.place ?? null, sought);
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
        {door === 'waiting' || door === 'open' || onReload === undefined ? undefined : (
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
