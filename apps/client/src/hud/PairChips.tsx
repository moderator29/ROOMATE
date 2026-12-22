/**
 * What there is to do with the roommate in front of you, at the right edge.
 *
 * Folded, it is one chip: who it is about and how many things can be done.
 * Pressed, the list opens above it, beside the thumb that pressed it. It was
 * a stack of four that stood open for as long as anybody was near, half of
 * it things that could not be done, and it read as four broken buttons.
 *
 * What is behind each row is the same: `respondTo` prices four approaches
 * by personality, memory, warmth and tiredness, and what comes back is a
 * line in that raccoon's own voice, a mark over their head, a look on their
 * body and a bond that moved.
 *
 * Rules it keeps:
 *
 * - **The order never changes.** A row that cannot be taken keeps its place
 *   and says why, with a lock and no plate, so nothing moves under a thumb
 *   that is already on its way down and nothing dead looks pressable.
 * - **Never over the characters.** The dock keeps to the outer quarter of
 *   the screen, clear of the middle `hud-layout.spec.ts` keeps empty, and
 *   steps out of the way while the stick is held.
 * - **Touch first.** Every target is at least 44 pixels tall, nothing
 *   depends on hover, and the dock takes no touch outside its own rows.
 */

import { useEffect, useState } from 'react';
import { getCharacter, t, type CharacterId, type PairApproachId } from '@roomate/content';
import { ChipIcon, haptic } from '../ui/index.ts';
import { ChevronUp, Lock } from '../ui/icons/index.ts';
import { cx } from '../ui/cx.ts';
import { Unfold } from '../ui/Unfold.tsx';
import { useGameStore } from '../game/store.ts';
import { useCameraLevel } from '../scene/cameraView.ts';
import type { GameApi } from '../game/types.ts';
import styles from './pairChips.module.css';

export interface PairChipsProps {
  readonly game: GameApi;
}

/** "The Bill-Payer" is "Bill-Payer" where there is no room for an article. */
function shortName(name: string): string {
  return name.replace(/^The\s+/, '');
}

export function PairChips({ game }: PairChipsProps): React.JSX.Element | null {
  const pair = useGameStore((s) => s.pair);
  /* Whose list is open, not whether one is: walking up to somebody else, or
     back to the same one later, never opens a list nobody asked for. */
  const [openFor, setOpenFor] = useState<CharacterId | null>(null);
  const pairId = pair?.id ?? null;
  useEffect(() => {
    setOpenFor(null);
  }, [pairId]);
  const open = pairId !== null && openFor === pairId;
  const greetable = useGameStore((s) => s.greetable);
  const action = useGameStore((s) => s.action);
  const approach = useGameStore((s) => s.approach);
  /* Pulled back above the room, the whole flat is in frame and a stack of
     pills beside one raccoon is clutter on a picture of a floor plan. */
  const level = useCameraLevel();

  /* Not while he is already doing something: a raccoon mid-chore is not
     standing having a conversation, and the card for that action owns the
     corner the answer would land in. */
  if (action !== null || approach !== null) return null;
  if (level !== 'character' && level !== 'room') return null;

  /* One offer at a time: a stranger is met on the main key, and this only
     says who they are. What else there is to do opens once hello is said. */
  const stranger = greetable[0];
  if (stranger !== undefined) {
    return (
      <div className={styles.layer} data-hud-rest="">
        <div className={styles.dock}>
          <span className={cx(styles.head, styles.name)} data-testid="greet-name" aria-hidden>
            {shortName(getCharacter(stranger).name)}
          </span>
        </div>
      </div>
    );
  }
  if (pair === null) return null;
  const { offers } = pair;
  if (offers.length === 0) return null;

  const take = (id: PairApproachId): void => {
    haptic('select');
    setOpenFor(null);
    game.pairAct(pair.id, id);
  };

  return (
    <div className={styles.layer} data-testid="pair-chips" data-hud-rest="">
      <div className={styles.dock}>
        <Unfold open={open} from="below" className={styles.sheet}>
          <ul className={styles.stack} data-testid="pair-list">
            {offers.map((offer) => (
              <li key={offer.chip.id}>
                <button
                  type="button"
                  className={cx(styles.row, !offer.ok && styles.shut)}
                  disabled={!offer.ok}
                  aria-label={`${offer.chip.spoken} ${pair.name}`}
                  data-testid={`pair-chip-${offer.chip.id}`}
                  onClick={() => {
                    take(offer.chip.id);
                  }}
                >
                  <span className={styles.mark}>
                    {offer.ok ? <ChipIcon icon={offer.chip.icon} /> : <Lock size={14} />}
                  </span>
                  <span className={styles.label}>{offer.chip.label}</span>
                  {offer.ok ? null : <span className={styles.why}>{offer.refusal}</span>}
                </button>
              </li>
            ))}
          </ul>
        </Unfold>
        <button
          type="button"
          className={styles.head}
          aria-expanded={open}
          aria-label={open ? t('hud.pair.close') : t('hud.pair.open', { name: pair.name })}
          data-testid="pair-toggle"
          onClick={() => {
            haptic(open ? 'close' : 'open');
            setOpenFor(open ? null : pair.id);
          }}
        >
          <span className={styles.who}>{t('hud.pair.with', { name: shortName(pair.name) })}</span>
          <ChevronUp className={cx(styles.caret, open && styles.caretOpen)} size={14} aria-hidden />
        </button>
      </div>
    </div>
  );
}
