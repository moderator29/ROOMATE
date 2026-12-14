import { DEFAULT_CHARACTER_ID, t, type CharacterId } from '@roomate/content';
import { Play, Settings, Trophy } from '../ui/icons/index.ts';
import { Button, NightCity, Wordmark } from '../ui/index.ts';
import { FlatPulse } from './FlatPulse.tsx';
import { RaccoonPreview } from './RaccoonPreview.tsx';
import styles from './TitleScreen.module.css';

export interface TitleScreenProps {
  /** Whose raccoon stands on the title. The player's, once they have one. */
  readonly characterId?: CharacterId;
  /** A player who already has a raccoon is offered their look, not the creator. */
  readonly created?: boolean;
  readonly onPlay: () => void;
  readonly onCreate: () => void;
  readonly onSettings: () => void;
  readonly onLeaderboard: () => void;
}

/**
 * The title (FRONTEND-INVENTORY 1.4). The first screen with a choice on it:
 * the player's own raccoon standing in the flat on the right, and on the
 * left the wordmark, one line, the one light key (Play) and the way to make
 * a raccoon. Settings and the board wait on the bottom edge.
 */
export function TitleScreen({
  characterId = DEFAULT_CHARACTER_ID,
  created = false,
  onPlay,
  onCreate,
  onSettings,
  onLeaderboard,
}: TitleScreenProps): React.JSX.Element {
  return (
    <div className={styles.title} data-testid="title-screen">
      <NightCity />
      {/*
       * The backdrop is a still of the real flat. The light is a stage light
       * rather than a flat dim: deep on the left where the type and the keys
       * stand, open on the right where the raccoon stands in the room.
       */}
      <span className={styles.scrim} aria-hidden="true" />

      <div className={styles.hero}>
        <span className={styles.heroArt}>
          <RaccoonPreview characterId={characterId} grow height={300} testId="title-raccoon" />
          <span className={styles.heroFloor} aria-hidden="true" />
        </span>
      </div>

      <div className={styles.column}>
        <div className={styles.mark}>
          <Wordmark width={260} />
        </div>

        <p className={styles.tagline}>
          {t('title.tagline.survive')} {t('title.tagline.decide')} {t('title.tagline.repeat')}
        </p>

        <div className={styles.actions}>
          <Button
            size="l"
            block
            onClick={onPlay}
            icon={<Play size={18} aria-hidden="true" />}
            testId="play-button"
          >
            {t('title.action.play')}
          </Button>
          <Button variant="secondary" block onClick={onCreate} testId="create-button">
            {created ? t('home.row.look.title') : t('title.action.create')}
          </Button>
        </div>

        <FlatPulse />
      </div>

      {/* The two ways out that are not playing, on the bottom edge where a
          thumb finds them and nothing sits over the raccoon. */}
      <div className={styles.footer}>
        <Button
          variant="ghost"
          size="s"
          onClick={onSettings}
          icon={<Settings size={18} aria-hidden="true" />}
        >
          {t('title.action.settings')}
        </Button>
        <Button
          variant="ghost"
          size="s"
          onClick={onLeaderboard}
          icon={<Trophy size={18} aria-hidden="true" />}
        >
          {t('title.action.leaderboard')}
        </Button>
      </div>
    </div>
  );
}
