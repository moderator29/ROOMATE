import { DEFAULT_CHARACTER_ID, t, type CharacterId } from '@roomate/content';
import { Settings, Trophy } from '../ui/icons/index.ts';
import { Button, NightCity, Wordmark } from '../ui/index.ts';
import { FlatPulse } from './FlatPulse.tsx';
import { RaccoonPreview } from './RaccoonPreview.tsx';
import styles from './TitleScreen.module.css';

export interface TitleScreenProps {
  /** Whose raccoon stands on the title. The player's, once they have one. */
  readonly characterId?: CharacterId;
  readonly onPlay: () => void;
  readonly onCreate: () => void;
  readonly onSettings: () => void;
  readonly onLeaderboard: () => void;
}

/** The app board's middle phone, built out. */
export function TitleScreen({
  characterId = DEFAULT_CHARACTER_ID,
  onPlay,
  onCreate,
  onSettings,
  onLeaderboard,
}: TitleScreenProps): React.JSX.Element {
  return (
    <div className={styles.title} data-testid="title-screen">
      <NightCity />
      {/*
       * The backdrop is a photograph of the flat, so the type above it needs
       * a stage light rather than a flat overlay: dark at the top for the
       * wordmark, lifted and warm around the raccoon, dark again under the
       * buttons. Drawn here and not in NightCity, which other screens share.
       */}
      <span className={styles.scrim} aria-hidden="true" />
      <span className={styles.vignette} aria-hidden="true" />

      {/*
       * The hero and everything written about it. Upright the wrapper is
       * `display: contents` and this is the one column it always was; held
       * sideways it becomes the left half of the screen, with the raccoon
       * standing in the right half instead of under 390 pixels of type.
       */}
      <div className={styles.column}>
        <div className={styles.mark}>
          <Wordmark width={340} />
        </div>

        <div className={styles.hero}>
          <span className={styles.heroGlow} aria-hidden="true" />
          <span className={styles.heroArt}>
            <RaccoonPreview characterId={characterId} grow height={260} testId="title-raccoon" />
            <span className={styles.heroFloor} aria-hidden="true" />
          </span>
        </div>

        <div className={styles.tagline}>
          <p className={styles.words}>
            {t('title.tagline.survive')}{' '}
            <span className={styles.gold}>{t('title.tagline.decide')}</span>{' '}
            {t('title.tagline.repeat')}
          </p>
          <svg className={styles.swash} viewBox="0 0 180 10" aria-hidden="true">
            <path
              d="M3 7c40-6 134-6 174-2"
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Wrapped so the sideways layout can place it: the pulse is its own
            stylesheet and a grid cannot name a class it does not own. */}
        <div className={styles.pulse}>
          <FlatPulse />
        </div>

        <div className={styles.actions}>
          <Button size="l" block onClick={onPlay} testId="play-button">
            {t('title.action.play')}
          </Button>
          <Button variant="secondary" block onClick={onCreate} testId="create-button">
            {t('title.action.create')}
          </Button>
        </div>

        <div className={styles.footer}>
          <button type="button" className={styles.iconButton} onClick={onSettings}>
            <span className={styles.glyph}>
              <Settings size={26} strokeWidth={2.4} />
            </span>
            <span className={styles.iconLabel}>{t('title.action.settings')}</span>
          </button>
          <span className={styles.divider} aria-hidden="true" />
          <button type="button" className={styles.iconButton} onClick={onLeaderboard}>
            <span className={styles.glyph}>
              <Trophy size={26} strokeWidth={2.4} />
            </span>
            <span className={styles.iconLabel}>{t('title.action.leaderboard')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
