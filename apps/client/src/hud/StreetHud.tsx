/**
 * The HUD out of doors: the same two top corners as the flat, with only what
 * still means something on the street.
 *
 * How the player is doing, top left; the hour, the purse and the phone, top
 * right beside the pause key. The flat's own controls — the household, the
 * quest, the wheel of flat verbs, the action for the thing in reach — stay
 * indoors, and the street's bottom-right corner belongs to Go and the
 * counter. Same classes as `Hud.tsx`, so the corners are the same corners.
 */

import { useRef } from 'react';
import { ClockPill } from './ClockPill.tsx';
import { CoinPill } from './CoinPill.tsx';
import { NeedsPanel } from './NeedsPanel.tsx';
import { Phone } from './phone/Phone.tsx';
import { PhoneKey } from './phone/PhoneKey.tsx';
import { useSlotBelow } from './useSlotBelow.ts';
import { cx } from '../ui/cx.ts';
import { useInterfaceHour } from '../ui/useInterfaceHour.ts';
import { useGameStore } from '../game/store.ts';
import styles from './hud.module.css';
import { StoryPill } from '../story/missions/index.ts';

export function StreetHud(): React.JSX.Element {
  const phase = useGameStore((s) => s.phase);
  useInterfaceHour(phase);
  const left = useRef<HTMLDivElement>(null);
  useSlotBelow(left);

  return (
    <div className={styles.hud} data-phase={phase} data-testid="street-hud">
      <div className={styles.topLeft} ref={left}>
        <div className={cx(styles.card, styles.status)} data-testid="hud-strip">
          <NeedsPanel />
        </div>
        <div className={styles.cards} data-testid="hud-cards">
          <StoryPill />
        </div>
      </div>

      <div className={styles.topRight} data-testid="hud-corner">
        <div className={cx(styles.card, styles.chip)} data-testid="hud-clock">
          <ClockPill />
          <CoinPill />
        </div>
        <PhoneKey />
      </div>

      <Phone />
    </div>
  );
}
