/**
 * The choices for the roommate in front of you, docked at the right edge.
 *
 * They used to hang in the room beside the pair, from lesson 8 of the
 * experience references. The founder's own screenshots of 14 December
 * (`docs/refs/founder-bugs/2026-12-14/inside-wardrobe.png`) show what that
 * cost: the list stood over the middle of the room and over the two
 * raccoons it was about. His ruling is that choices sit at the edge and
 * never over the characters, so they are a compact list on the right edge,
 * under the top line and above the action bar, where the thumb already is.
 *
 * What is behind each chip is the same: `respondTo` prices four approaches
 * by personality, memory, warmth and tiredness, and what comes back is a
 * line in that raccoon's own voice, a mark over their head, a look on their
 * body and a bond that moved.
 *
 * Rules it keeps:
 *
 * - **The order never changes.** A chip that cannot be taken is dimmed with
 *   its reason as its name, not removed, so nothing moves under a thumb
 *   that is already on its way down. On a short screen it is left out, so
 *   the right edge is two rows at most (wave 53).
 * - **Never over the characters.** The dock keeps to the outer quarter of
 *   the screen, clear of the middle `hud-layout.spec.ts` keeps empty.
 * - **Touch first.** Every chip is at least 44 pixels tall, nothing depends
 *   on hover, and the dock takes no touch outside its own chips.
 */

import { PAIR_COPY, type PairApproachId } from '@roomate/content';
import { ChipIcon, tap } from '../ui/index.ts';
import { cx } from '../ui/cx.ts';
import { useGameStore } from '../game/store.ts';
import { useCameraLevel } from '../scene/cameraView.ts';
import type { GameApi } from '../game/types.ts';
import styles from './pairChips.module.css';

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
      <div className={styles.dock}>
        <div className={styles.hold}>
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
    </div>
  );
}
