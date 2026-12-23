/**
 * The HUD out of doors: the same two top corners as the flat, with only what
 * still means something on the street.
 *
 * How the player is doing, folded into one chip top left; the hour, the purse and the phone, top
 * right beside the pause key. The flat's own controls — the household, the
 * quest, the wheel of flat verbs, the action for the thing in reach — stay
 * indoors, and the street's bottom-right corner belongs to Go and the
 * counter. Same classes as `Hud.tsx`, so the corners are the same corners.
 */

import { useRef } from 'react';
import { ClockPill } from './ClockPill.tsx';
import { CoinPill } from './CoinPill.tsx';
import { EyesKey } from './EyesKey.tsx';
import { HideHudKey } from './HideHudKey.tsx';
import { HudSlot } from './HudSlot.tsx';
import { useHudHidden } from './hudHidden.ts';
import { useHudSlot } from './hudSlots.ts';
import { StatusChip } from './StatusChip.tsx';
import { Phone } from './phone/Phone.tsx';
import { PhoneKey } from './phone/PhoneKey.tsx';
import { useSlotBelow } from './useSlotBelow.ts';
import { cx } from '../ui/cx.ts';
import { useInterfaceHour } from '../ui/useInterfaceHour.ts';
import { useGameStore } from '../game/store.ts';
import { CHAPTERS } from '@roomate/content';
import { currentObjective } from '@roomate/sim';
import { useDriving } from '../state/driving.ts';
import { useStorySave } from '../state/storySave.ts';
import styles from './hud.module.css';
import { StoryPill } from '../story/missions/index.ts';

export function StreetHud(): React.JSX.Element {
  const phase = useGameStore((s) => s.phase);
  useInterfaceHour(phase);
  const left = useRef<HTMLDivElement>(null);
  const hidden = useHudHidden((s) => s.hidden);
  const atWheel = useDriving((s) => s.riding !== null);
  const driveMap = useHudSlot('drive-map');
  const mapSlot = atWheel && driveMap !== null ? 'drive-map' : 'map';
  /* The chapter line stays only while it names a place he can drive to. */
  const forTheTrip = useStorySave((s) => currentObjective(s.story, CHAPTERS)?.kind === 'arrive');
  useSlotBelow(left, hidden);

  return (
    <div
      className={styles.hud}
      data-rm="ink"
      data-phase={phase}
      data-testid="street-hud"
      data-driving={atWheel ? (forTheTrip ? 'trip' : 'clear') : undefined}
    >
      {hidden ? null : (
        <div className={styles.topLeft} ref={left}>
          <div className={styles.onFoot} data-walking="">
            <StatusChip />
          </div>
          <div
            className={cx(styles.cards, styles.onFoot)}
            data-walking={forTheTrip ? undefined : ''}
            data-testid="hud-cards"
          >
            <StoryPill />
          </div>
        </div>
      )}

      {hidden ? null : <HudSlot key={mapSlot} id={mapSlot} />}

      <div className={styles.topRight} data-testid="hud-corner">
        {hidden ? null : (
          <>
            <div className={cx(styles.card, styles.chip)} data-testid="hud-clock">
              <ClockPill />
              <CoinPill />
            </div>
            <PhoneKey />
          </>
        )}
        {hidden ? null : <HudSlot id="nosy" />}
        <HideHudKey />
      </div>

      {/* At the wheel the car has the lens. */}
      {hidden || atWheel ? null : <EyesKey />}

      <Phone />
    </div>
  );
}
