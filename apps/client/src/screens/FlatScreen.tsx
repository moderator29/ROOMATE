import { useState } from 'react';
import {
  ArrowLeft,
  Brush,
  CircleHelp,
  Gamepad2,
  Heart,
  House,
  Pause,
  Play,
  HandCoins,
  Settings,
} from 'lucide-react';
import { t, type CharacterId } from '@roomate/content';
import { FlatGame } from '../game/FlatGame.tsx';
import { Button, Modal, Sheet, tap } from '../ui/index.ts';
import { FlatCoach } from './FlatCoach.tsx';
import { FlatTips } from './FlatTips.tsx';
import { Pockets } from './parts/Pockets.tsx';
import { useWelcomeStep } from '../state/welcome.ts';
import { DayRecap } from './parts/DayRecap.tsx';
import { useDayWatch } from '../state/dayRecap.ts';
import styles from './FlatScreen.module.css';

/** The four things a new player has to be told, in the order they need them. */
const HELP: readonly {
  readonly id: string;
  readonly icon: React.JSX.Element;
  readonly line: string;
}[] = [
  { id: 'move', icon: <Gamepad2 size={18} strokeWidth={2.4} />, line: t('flat.help.move') },
  { id: 'interact', icon: <Brush size={18} strokeWidth={2.4} />, line: t('flat.help.interact') },
  { id: 'needs', icon: <Heart size={18} strokeWidth={2.4} />, line: t('flat.help.needs') },
  { id: 'rent', icon: <HandCoins size={18} strokeWidth={2.4} />, line: t('flat.help.rent') },
];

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
 * which the HUD deliberately does not: settings, back to Home, and the
 * recap that lands when the sim turns a day over.
 */
export function FlatScreen({
  characterId,
  seed,
  onSettings,
  onLeave,
}: FlatScreenProps): React.JSX.Element {
  const [paused, setPaused] = useState(false);
  const [helping, setHelping] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const step = useWelcomeStep();
  // The tour teaches the same two things while it is running. One at a time.
  const tourInFlat = step !== null && step.phase === 'flat';
  useDayWatch();

  return (
    <div className={styles.flat} data-testid="flat-screen">
      <FlatGame
        characterId={characterId}
        {...(seed === undefined ? {} : { seed })}
        onSettings={onSettings}
      >
        <FlatCoach paused={paused} />

        <FlatTips hidden={paused || tourInFlat} />

        <DayRecap onLeave={onLeave} />

        <button
          type="button"
          className={styles.pause}
          aria-label={t('flat.pause.open')}
          aria-expanded={paused}
          onClick={() => {
            tap();
            setHelping(false);
            setPaused(true);
          }}
          data-testid="pause-button"
        >
          <Pause size={20} strokeWidth={2.8} />
        </button>

        <Sheet
          open={paused}
          title={helping ? t('flat.help.title') : t('flat.pause.title')}
          onClose={() => {
            setPaused(false);
          }}
          testId="pause-sheet"
        >
          {helping ? (
            <div className={styles.menu} data-testid="pause-help">
              <ul className={styles.help}>
                {HELP.map((item) => (
                  <li key={item.id} className={styles.helpRow}>
                    <span className={styles.helpIcon} aria-hidden="true">
                      {item.icon}
                    </span>
                    <span>{item.line}</span>
                  </li>
                ))}
              </ul>
              <Button
                variant="secondary"
                block
                icon={<ArrowLeft size={18} strokeWidth={2.6} />}
                onClick={() => {
                  setHelping(false);
                }}
                testId="pause-help-back"
              >
                {t('flat.help.back')}
              </Button>
            </div>
          ) : (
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
                icon={<CircleHelp size={18} strokeWidth={2.6} />}
                onClick={() => {
                  setHelping(true);
                }}
                testId="pause-help-open"
              >
                {t('flat.pause.help')}
              </Button>
              <Button
                variant="secondary"
                block
                icon={<House size={18} strokeWidth={2.6} />}
                onClick={() => {
                  setPaused(false);
                  setLeaving(true);
                }}
                testId="pause-leave"
              >
                {t('flat.pause.leave')}
              </Button>
              <div className={styles.pockets}>
                <h3 className={styles.pocketsTitle}>{t('flat.pockets.title')}</h3>
                <Pockets
                  onUsed={() => {
                    setPaused(false);
                  }}
                />
              </div>
              <p className={styles.note}>{t('flat.pause.note')}</p>
            </div>
          )}
        </Sheet>

        <Modal
          open={leaving}
          title={t('flat.leave.title')}
          onClose={() => {
            setLeaving(false);
          }}
          actions={
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  setLeaving(false);
                  setPaused(true);
                }}
                testId="leave-stay"
              >
                {t('flat.leave.stay')}
              </Button>
              <Button
                icon={<House size={18} strokeWidth={2.6} />}
                feedback="none"
                onClick={() => {
                  setLeaving(false);
                  onLeave();
                }}
                testId="leave-confirm"
              >
                {t('flat.leave.go')}
              </Button>
            </>
          }
          testId="leave-modal"
        >
          <p className={styles.note}>{t('flat.leave.line')}</p>
        </Modal>
      </FlatGame>
    </div>
  );
}
