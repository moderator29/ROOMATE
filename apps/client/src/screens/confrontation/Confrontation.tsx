/**
 * Somebody is standing in front of you.
 *
 * The founder's board, both panels: the character fills the frame, their
 * name sits on a plate above what they say, the line runs along the bottom
 * left, and the numbered answers stack down the bottom right. The landlord
 * holds the eviction notice, and the amount on it is the real amount owed.
 *
 * It is laid out on the edges, never across the middle, so the flat behind
 * it is still a room you can see into — CLAUDE.md section 3. Nothing in here
 * scrolls at 390px tall: three answers at the kit's own key height, and a
 * line of at most two rows beside them.
 *
 * Presentational only. It is handed the offers, which were worked out by
 * `offersFor` in `packages/sim`, so no rule about what you can afford is
 * decided on this side of the wire.
 */

import { createPortal } from 'react-dom';
import { useLeaving } from '../../ui/leaving.ts';
import { ScrollText } from '../../ui/icons/index.ts';
import { formatCoinsFull, j, ODDS_HINT, type ConfrontationDef } from '@roomate/content';
import type { ChoiceOffer } from '@roomate/sim';
import { Button, ChoiceButton, RaccoonMark, vars } from '../../ui/index.ts';
import { useInputHold } from '../../input/useInputHold.ts';
import styles from './confrontation.module.css';

/** What a choice's small print says, when it has any. */
function hintFor(offer: ChoiceOffer): string | undefined {
  if (offer.choice.requires === 'can-settle-arrears') {
    return offer.enabled
      ? j('confront.pays', { amount: offer.hint })
      : j('confront.short', { amount: offer.hint });
  }
  if (offer.choice.chance !== undefined) {
    const chance = offer.choice.chance;
    if (chance >= ODDS_HINT.good) return j('confront.odds.good');
    return chance < ODDS_HINT.long ? j('confront.odds.long') : j('confront.odds.even');
  }
  return undefined;
}

export interface ConfrontationProps {
  readonly def: ConfrontationDef;
  readonly offers: readonly ChoiceOffer[];
  /** What is outstanding, for the paper in his hand. Nought hides the sum. */
  readonly owedMinor: number;
  /** The outcome of the answer just given, or null while it is still open. */
  readonly outcome: string | null;
  /** Why the last answer was refused, or null. Shown under the line. */
  readonly refusal: string | null;
  readonly onChoose: (choiceId: string) => void;
  readonly onDismiss: () => void;
}

export function Confrontation({
  def,
  offers,
  owedMinor,
  outcome,
  refusal,
  onChoose,
  onDismiss,
}: ConfrontationProps): React.JSX.Element | null {
  const settled = outcome !== null;
  const leaving = useLeaving();
  useInputHold(!leaving);
  /* On the body, so it would outlast the game it belongs to. */
  if (leaving) return null;

  /*
   * Drawn into the document body, over everything. Inside the HUD it was
   * trapped in the HUD's own layer, and the ways out and the roommate
   * panel, which sit above that layer, were drawn across the answers.
   */
  return createPortal(
    <div
      className={styles.layer}
      role="dialog"
      aria-modal="true"
      aria-label={j('confront.heading')}
      data-testid="confrontation"
    >
      <div className={styles.vignette} aria-hidden="true" />

      <div className={styles.stage}>
        <span className={styles.portrait}>
          <RaccoonMark characterId={def.speaker} variant="body" size={96} title={def.speakerName} />
        </span>
        {def.prop === 'eviction-notice' ? (
          <span className={styles.notice} data-testid="eviction-notice">
            <span className={styles.noticeMark} aria-hidden="true">
              <ScrollText size={18} strokeWidth={2.6} />
            </span>
            <span className={styles.noticeTitle}>{j('confront.notice')}</span>
            {owedMinor > 0 ? (
              <span className={styles.noticeAmount}>
                {j('confront.notice.amount', { amount: formatCoinsFull(owedMinor) })}
              </span>
            ) : null}
          </span>
        ) : null}
      </div>

      <div className={styles.say} data-testid="confrontation-line">
        <span className={styles.plate}>{def.speakerName}</span>
        <p className={styles.line}>{settled ? outcome : def.line}</p>
        {refusal === null ? null : <p className={styles.refusal}>{refusal}</p>}
      </div>

      <div className={styles.answers} role="group" aria-label={j('confront.choices')}>
        {settled ? (
          <Button
            onClick={onDismiss}
            variant="primary"
            block
            feedback="confirm"
            testId="confrontation-done"
          >
            {j('confront.done')}
          </Button>
        ) : (
          offers.map((offer) => {
            const hint = hintFor(offer);
            return (
              <div
                key={offer.choice.id}
                className={styles.answer}
                style={vars({ '--i': String(offer.index - 1) })}
              >
                <ChoiceButton
                  index={offer.index}
                  onClick={() => {
                    onChoose(offer.choice.id);
                  }}
                  disabled={!offer.enabled}
                  risky={offer.choice.risky ?? false}
                  {...(hint === undefined ? {} : { hint })}
                  testId={`confrontation-choice-${offer.choice.id}`}
                >
                  {offer.choice.label}
                </ChoiceButton>
              </div>
            );
          })
        )}
      </div>
    </div>,
    document.body,
  );
}
