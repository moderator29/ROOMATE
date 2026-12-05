import { useState } from 'react';
import { House, Pause, Play, Settings } from 'lucide-react';
import { t, type CharacterId } from '@roomate/content';
import { FlatGame } from '../game/FlatGame.tsx';
import { Button, Sheet, tap } from '../ui/index.ts';
import { FlatCoach } from './FlatCoach.tsx';
import styles from './FlatScreen.module.css';

export interface FlatScreenProps {
  readonly characterId: CharacterId;
  /** Anything stable. The same seed lives the same week of events. */
  readonly seed?: string;
  readonly onSettings: () => void;
  readonly onLeave: () => void;
}

/**
 * Flat 3B with the shell's pause menu over it.
 *
 * `FlatGame` owns the room, the raccoon and the HUD. This owns the way out,
 * which the HUD deliberately does not: settings, and back to Home.
 */
export function FlatScreen({
  characterId,
  seed,
  onSettings,
  onLeave,
}: FlatScreenProps): React.JSX.Element {
  const [paused, setPaused] = useState(false);

  return (
    <div className={styles.flat} data-testid="flat-screen">
      <FlatGame
        characterId={characterId}
        {...(seed === undefined ? {} : { seed })}
        onSettings={onSettings}
      />

      <FlatCoach paused={paused} />

      <button
        type="button"
        className={styles.pause}
        aria-label={t('flat.pause.open')}
        aria-expanded={paused}
        onClick={() => {
          tap();
          setPaused(true);
        }}
        data-testid="pause-button"
      >
        <Pause size={20} strokeWidth={2.8} />
      </button>

      <Sheet
        open={paused}
        title={t('flat.pause.title')}
        onClose={() => {
          setPaused(false);
        }}
        testId="pause-sheet"
      >
        <div className={styles.menu}>
          <Button
            block
            icon={<Play size={18} strokeWidth={2.8} />}
            onClick={() => {
              setPaused(false);
            }}
            testId="pause-resume"
          >
            {t('flat.pause.resume')}
          </Button>
          <Button
            variant="secondary"
            block
            icon={<Settings size={18} strokeWidth={2.6} />}
            onClick={() => {
              setPaused(false);
              onSettings();
            }}
            testId="pause-settings"
          >
            {t('flat.pause.settings')}
          </Button>
          <Button
            variant="secondary"
            block
            icon={<House size={18} strokeWidth={2.6} />}
            onClick={() => {
              setPaused(false);
              onLeave();
            }}
            testId="pause-leave"
          >
            {t('flat.pause.leave')}
          </Button>
          <p className={styles.note}>{t('flat.pause.note')}</p>
        </div>
      </Sheet>
    </div>
  );
}
