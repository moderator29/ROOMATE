/**
 * The card a phone held upright gets, and on an iPhone the first screen of
 * the game.
 *
 * On the neutral base (DECISIONS, 14 December 19:00): charcoal ground, off-
 * white type, the wordmark as the only identity colour, and a hairline
 * handset that tips onto its side with the game's horizon inside it. One
 * idea on the screen and nothing competing with it.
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
          {/* The handset: a hairline body, the way a device is drawn in a
              system dialog, not an ink-outlined cartoon. */}
          <rect className={styles.body} x="5" y="5" width="110" height="190" rx="20" />
          <rect className={styles.screen} x="14" y="16" width="92" height="168" rx="12" />
          {/* The game inside it, drawn level for the phone on its side:
              a sky, a row of blocks, a street. Upright it reads sideways,
              which is the point; tipped, the horizon is level. */}
          <g className={styles.scene} transform="rotate(90 60 100)">
            <rect x="-22" y="56" width="164" height="62" className={styles.sky} />
            <path
              d="M-22 122v-18h16v-12h14v20h12v-30h20v22h14v-16h18v26h12v-20h20v14h16v-6h22v20z"
              className={styles.city}
            />
            <rect x="-22" y="122" width="164" height="22" className={styles.ground} />
          </g>
          <rect className={styles.notch} x="48" y="10" width="24" height="3" rx="1.5" />
        </svg>
        <span className={styles.spin} aria-hidden="true">
          <RotateCw size={22} strokeWidth={2.25} />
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
