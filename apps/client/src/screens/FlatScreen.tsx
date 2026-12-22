import { useEffect, useState } from 'react';
import { House, Pause } from '../ui/icons/index.ts';
import { t, tp, type CharacterId } from '@roomate/content';
import { FlatGame } from '../game/FlatGame.tsx';
import { Nosy } from '../copilot/Nosy.tsx';
import { IconButton } from '../kit/index.ts';
import { Button, Modal } from '../ui/index.ts';
import { FlatCoach } from './FlatCoach.tsx';
import { FlatTips } from './FlatTips.tsx';
import { PauseSheet } from './pause/index.ts';
import { holdInput } from '../input/lifecycle.ts';
import { useCoversWorld } from '../perf/worldCovered.ts';
import { useLeaving } from '../ui/leaving.ts';
import { usePause } from '../state/pause.ts';
import { useFlatCoachStep } from '../state/welcome.ts';
import { useProfile } from '../state/profile.ts';
import { DayRecap } from './parts/DayRecap.tsx';
import { LarderScreen } from './larder/LarderScreen.tsx';
import { useKitchen } from '../state/kitchen.ts';
import { useDayWatch } from '../state/dayRecap.ts';
import { useCabinRide } from '../state/cabinRide.ts';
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
 * which the HUD deliberately does not: the pause button, the pause screen
 * that explains the game, and the recap that lands when the sim turns a day
 * over. What pause actually holds lives in `screens/pause/`.
 */
export function FlatScreen({
  characterId,
  seed,
  onSettings,
  onLeave,
}: FlatScreenProps): React.JSX.Element {
  const paused = usePause((s) => s.paused);
  const setPaused = usePause((s) => s.setPaused);
  const [leaving, setLeaving] = useState(false);
  const kitchenOpen = useKitchen((s) => s.open);
  const closeKitchen = useKitchen((s) => s.close);
  /*
   * Another screen is over the game, or it is on its way out: it is not
   * drawn, not steered, and the next visit starts neither paused nor with
   * the cupboards open.
   */
  const left = useLeaving();
  useCoversWorld(left);
  useEffect(() => (left ? holdInput() : undefined), [left]);
  useEffect(() => {
    const putAway = (): void => {
      setPaused(false);
      closeKitchen();
    };
    if (left) putAway();
    return putAway;
  }, [left, setPaused, closeKitchen]);
  // The tour teaches the same two things while it is running. One at a time.
  const tourInFlat = useFlatCoachStep() !== null;
  /* Seated on a flight: no walking lesson. */
  const seated = useCabinRide((s) => s.riding !== null);
  useDayWatch();

  /*
   * Play opens the flat, so this is where a player who has filled nothing in
   * becomes somebody: the raccoon from the title screen, under its own name.
   * Harmless for everyone else, and it has to be here rather than on the
   * button, because a pasted link to the flat is a way in too.
   */
  const beginAsDefault = useProfile((s) => s.beginAsDefault);
  useEffect(() => {
    beginAsDefault();
  }, [beginAsDefault]);

  return (
    <div className={styles.flat} data-testid="flat-screen">
      <FlatGame
        characterId={characterId}
        {...(seed === undefined ? {} : { seed })}
        onSettings={onSettings}
      >
        <FlatCoach paused={paused} />

        <FlatTips hidden={paused || tourInFlat || seated} />

        <DayRecap onLeave={onLeave} />

        <span className={styles.pause} data-rm="ink">
          <IconButton
            icon={Pause}
            size="s"
            label={tp('pause.open')}
            onClick={() => {
              setPaused(true);
            }}
            testId="pause-button"
          />
        </span>

        {/* The cupboards, opened at the cooker: the Cook tab over the live flat (ACT-094). */}
        {kitchenOpen ? (
          <div className={styles.kitchen}>
            <LarderScreen startOn="cook" onClose={closeKitchen} />
          </div>
        ) : null}

        {/* The copilot: its key one rung under pause, its sheet from the right. */}
        <Nosy />

        <PauseSheet
          open={paused}
          onResume={() => {
            setPaused(false);
          }}
          onSettings={onSettings}
          onLeave={() => {
            setLeaving(true);
          }}
        />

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
