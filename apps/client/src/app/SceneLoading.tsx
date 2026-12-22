import { MOTTO, t } from '@roomate/content';
import { Button, Wordmark, cx } from '../ui/index.ts';
import { CalmLine } from '../motto/CalmLine.tsx';
import { useWorldLoad } from '../perf/worldLoad.ts';
import styles from './SceneLoading.module.css';

export interface SceneLoadingProps {
  /**
   * The way into the world, which knows how far it has got
   * (`perf/worldLoad.ts`): the hairline fills. Everywhere else only code is
   * on its way, which reports no progress, and the hairline runs instead of
   * pretending to measure.
   */
  readonly measured?: boolean;
  /** Shown once the wait is long enough to need a way out of it. */
  readonly onReload?: (() => void) | undefined;
}

/**
 * What fills the screen while the 3D bundle arrives (FRONTEND-INVENTORY
 * 1.2). Never a blank frame. It is the loading identity, the same one the
 * boot card wears: the night, the mark and a hairline, so the trip from the
 * title into the world reads as one hand-over rather than a spinner on
 * black. The veil over the world (`GameReveal`) is this same card, so the
 * code arriving and the world being built are one wait, not two screens.
 *
 * Loading is the calm half of the motto (DECISIONS, 15 December): it is
 * said once under the mark, and calm lines turn under the hairline. The
 * status is named once for a screen reader; the turning lines are not read
 * out every few seconds.
 */
export function SceneLoading({ measured = false, onReload }: SceneLoadingProps): React.JSX.Element {
  const fraction = useWorldLoad((s) => s.fraction);
  const slow = onReload !== undefined;
  return (
    <div
      className={cx(styles.loading, !measured && styles.appearing)}
      data-testid="scene-loading"
      role="status"
      aria-label={t('boot.label.assets')}
    >
      <div className={styles.stack}>
        <span className={styles.mark} aria-hidden="true">
          <Wordmark width={180} compact idle={false} />
        </span>
        <span className={styles.motto} aria-hidden="true">
          {MOTTO.calm}
        </span>
        <span className={styles.track} aria-hidden="true">
          <span
            className={cx(measured ? styles.fill : styles.run)}
            data-working={measured ? undefined : ''}
            style={measured ? { transform: `scaleX(${fraction.toFixed(3)})` } : undefined}
          />
        </span>
        {slow ? (
          <>
            <span className={styles.line}>{t('boot.label.slow')}</span>
            <Button variant="secondary" onClick={onReload} testId="world-reload">
              {t('error.action.reload')}
            </Button>
          </>
        ) : (
          <CalmLine className={styles.line} />
        )}
      </div>
    </div>
  );
}
