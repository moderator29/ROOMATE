/**
 * The card a phone held upright gets, and on an iPhone the first screen of
 * the game.
 *
 * Matching `docs/refs/brand/10-roomate-app-board.png`: the night chrome and
 * the gold brand — deep violet ground, gold wordmark, chunky rounded display
 * caps, an ink-outlined cartoon panel rather than a web dialog.
 * Matching `docs/refs/city/24-realistic-flat-interior-hud.jpg` for restraint:
 * one idea on the screen and nothing competing with it.
 *
 * Why it exists at all, from `docs/DECISIONS.md` 2026-12-08: an iPhone
 * cannot be turned by a web page. Safari has the orientation interface and
 * not `lock`, and it ignores the manifest's `orientation`. So on the phone
 * most of our players own, this card is the whole answer — which is why it
 * animates, says one thing, and offers the way out underneath.
 *
 * It is not a dead end. The founder, 2026-12-08: *"make option in settings
 * easy to access that if you turned it like you typing it would be able to
 * play"*. Someone who wants to play upright is holding the phone upright at
 * this exact moment, so the switch is on this card and not two screens away.
 */

import { t } from '@roomate/content';
import { RotateCw } from '../ui/icons/index.ts';
import { Button, useIsUpright, Wordmark } from '../ui/index.ts';
import { useProfile } from '../state/profile.ts';
import styles from './RotateCard.module.css';

/**
 * Over everything, whenever the phone is upright and the player has not
 * asked to play that way. It takes itself off the moment the phone turns:
 * the media query behind `useIsUpright` stops matching and this unmounts,
 * with no timer and nothing to dismiss.
 */
export function RotateCard(): React.JSX.Element | null {
  const upright = useIsUpright();
  const orientation = useProfile((s) => s.settings.orientation);
  const setSetting = useProfile((s) => s.setSetting);

  if (!upright || orientation === 'portrait') return null;

  return (
    <div className={styles.card} role="dialog" aria-modal="true" data-testid="rotate-card">
      <span className={styles.glow} aria-hidden="true" />

      <div className={styles.mark}>
        <Wordmark width={260} compact />
      </div>

      {/*
       * A phone that tips on its side and settles there, over and over. The
       * turn is the instruction; the words under it only confirm it.
       */}
      <div className={styles.art}>
        <svg className={styles.phone} viewBox="0 0 120 200" role="img" aria-label={t('rotate.art')}>
          <rect
            x="6"
            y="6"
            width="108"
            height="188"
            rx="18"
            fill="var(--c-night-lift)"
            stroke="var(--c-ink)"
            strokeWidth="6"
          />
          <rect
            x="18"
            y="24"
            width="84"
            height="152"
            rx="8"
            fill="var(--c-night-deep)"
            stroke="var(--c-night-edge)"
            strokeWidth="3"
          />
          <rect x="46" y="14" width="28" height="5" rx="2.5" fill="var(--c-ink)" />
          {/* The gold bar is the game inside it, so the turn has a point. */}
          <rect x="30" y="86" width="60" height="28" rx="9" fill="var(--c-gold)" />
        </svg>
        <span className={styles.spin} aria-hidden="true">
          <RotateCw size={34} strokeWidth={3} />
        </span>
      </div>

      <h1 className={styles.title}>{t('rotate.title')}</h1>
      <p className={styles.line}>{t('rotate.line')}</p>

      <div className={styles.action}>
        <Button
          variant="secondary"
          block
          onClick={() => {
            setSetting('orientation', 'portrait');
          }}
          testId="play-upright"
        >
          {t('rotate.action.upright')}
        </Button>
        <p className={styles.hint}>{t('rotate.hint')}</p>
      </div>
    </div>
  );
}
