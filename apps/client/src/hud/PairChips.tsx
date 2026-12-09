/**
 * The choices, beside the pair.
 *
 * Lesson 8 of the founder's experience references, from reference 17: a
 * short stack of small pills floating next to the two characters, with the
 * world still visible behind them. No sheet, no modal, nothing across the
 * middle. On a landscape phone 390 pixels tall that is not one option among
 * several — it is the only interaction menu that leaves the game on screen.
 *
 * What is behind each chip is not new. `respondTo` has priced four
 * approaches by personality, memory, warmth and tiredness since the
 * temperament pass and nothing had ever called it: the one thing a player
 * could do to a roommate was say hello, once, for ever. A chip is the hand
 * on that system, and what comes back is a line in that raccoon's own voice,
 * a mark over their head, a look on their body and a bond that moved.
 *
 * Three rules it keeps:
 *
 * - **The order never changes.** A chip that cannot be taken is dimmed with
 *   its reason written under it, not removed, so nothing moves under a thumb
 *   that is already on its way down.
 * - **It sits on the camera side of the pair.** The yaw is fixed at 45
 *   degrees, so the open floor is south-east of whoever is standing there,
 *   which is where this hangs.
 * - **Touch first.** Every chip is at least 44 pixels tall, nothing depends
 *   on hover, and the stack never takes a touch that was meant for the room.
 */

import { useCallback, useRef } from 'react';
import { PAIR, PAIR_COPY, type PairApproachId } from '@roomate/content';
import { ChipIcon, tap } from '../ui/index.ts';
import { cx } from '../ui/cx.ts';
import { clearAnchor, setAnchor } from '../game/anchors.ts';
import { useGameStore } from '../game/store.ts';
import { useCameraLevel } from '../scene/cameraView.ts';
import type { GameApi } from '../game/types.ts';
import styles from './pairChips.module.css';

/**
 * How far above the floor the stack stands, in metres.
 *
 * Low on purpose. The projector hangs an anchored element *above* its point,
 * and four chips and a kicker are a little over two hundred pixels: anchored
 * at chest height the top of the stack ran off a 390 pixel screen and the
 * name of whoever it was about went under the top bar. At the ankles it
 * stands on the floor beside the pair, which is where the reference puts it
 * anyway.
 */
const STACK_HEIGHT = 0.12;

/** How far onto the open floor it steps, in metres, on each camera axis. */
const ASIDE = 0.72;

export interface PairChipsProps {
  readonly game: GameApi;
}

export function PairChips({ game }: PairChipsProps): React.JSX.Element | null {
  const pair = useGameStore((s) => s.pair);
  const action = useGameStore((s) => s.action);
  const approach = useGameStore((s) => s.approach);
  /* Pulled back above the room, the whole flat is in frame and a stack of
     pills beside one raccoon is clutter on a picture of a floor plan. */
  const level = useCameraLevel();

  /**
   * Where the stack stands, held still.
   *
   * It belongs beside the pair, and the other half of the pair is walking —
   * so a point read straight off the roommate drifts a little every frame,
   * and a control that drifts is a control a thumb misses. The point only
   * moves when the pair has genuinely gone somewhere, `PAIR.driftMetres`
   * worth, so the stack sits still while it is being read and follows when
   * it is actually left behind.
   */
  const stood = useRef<[number, number, number] | null>(null);

  const anchor = useCallback(
    (element: HTMLDivElement | null): void => {
      if (!element) {
        stood.current = null;
        clearAnchor('pair-chips');
        return;
      }
      setAnchor('pair-chips', element, () => {
        const here = useGameStore.getState().pair;
        if (here === null) return stood.current ?? [0, STACK_HEIGHT, 0];
        const want: [number, number, number] = [here.x + ASIDE, STACK_HEIGHT, here.z + ASIDE];
        const held = stood.current;
        if (held === null || Math.hypot(held[0] - want[0], held[2] - want[2]) > PAIR.driftMetres) {
          stood.current = want;
          return want;
        }
        return held;
      });
    },
    [],
  );

  /* Not while he is already doing something: a raccoon mid-chore is not
     standing having a conversation, and the card for that action owns the
     corner the answer would land in. */
  if (pair === null || action !== null || approach !== null) return null;
  if (level !== 'character' && level !== 'room') return null;

  const take = (id: PairApproachId): void => {
    tap();
    game.pairAct(pair.id, id);
  };

  return (
    <div className={styles.layer} data-testid="pair-chips">
      <div className={styles.anchor} ref={anchor}>
        <p className={styles.kicker}>
          {PAIR_COPY.kicker} <strong>{pair.name}</strong>
        </p>
        <ul className={styles.stack}>
          {pair.offers.map((offer) => (
            <li key={offer.chip.id}>
              <button
                type="button"
                className={cx(styles.chip, !offer.ok && styles.shut)}
                disabled={!offer.ok}
                aria-label={`${offer.chip.spoken} ${pair.name}`}
                data-testid={`pair-chip-${offer.chip.id}`}
                onClick={() => {
                  take(offer.chip.id);
                }}
              >
                <span className={styles.mark}>
                  <ChipIcon icon={offer.chip.icon} />
                </span>
                {/*
                  A dimmed chip says why instead of saying its own name: the
                  mark on it already says which chip it is, and the reason is
                  the only thing a dead control has left to tell anybody.
                */}
                <span className={cx(styles.label, !offer.ok && styles.why)}>
                  {offer.ok ? offer.chip.label : offer.refusal}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
