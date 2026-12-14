import { useEffect, useRef } from 'react';
import { COPILOT_UI, formatCoinsFull } from '@roomate/content';
import { registryPlaceSource, type CopilotProposal } from '@roomate/sim';
import { choicesFor } from '../map/travelWorld.ts';
import { useProfile } from '../state/profile.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { Button } from '../ui/index.ts';
import { cx } from '../ui/cx.ts';
import styles from './nosy.module.css';

/**
 * The confirm card (`docs/design/COPILOT.md` §6).
 *
 * It states what will happen and the real prices, worked out by the same
 * `choicesFor` the game's own journey chooser uses, against the same purse.
 * "Not now" takes the focus, so Enter on a keyboard never confirms by
 * accident. "Do it" only opens the game's chooser: the fare is spent there,
 * on the game's own screen, when the player leaves.
 */
export function NosyConfirm({
  proposal,
  onYes,
  onNo,
}: {
  readonly proposal: CopilotProposal;
  readonly onYes: () => void;
  readonly onNo: () => void;
}): React.JSX.Element | null {
  const no = useRef<HTMLButtonElement | null>(null);
  const from = usePlace((s) => s.place);
  const purse = useProfile((s) => s.coinsMinor);

  useEffect(() => {
    no.current?.focus();
  }, []);

  const place = registryPlaceSource.byId(proposal.target.id);
  if (proposal.action !== 'go-here' || place === undefined) return null;
  const ways = choicesFor(from, place.id, purse).filter((choice) => choice.offered);

  return (
    <section
      className={styles.confirm}
      role="alertdialog"
      aria-labelledby="nosy-confirm-title"
      data-testid="nosy-confirm"
    >
      <h3 id="nosy-confirm-title" className={styles.confirmTitle}>
        {COPILOT_UI.confirmGoTitle(place.name)}
      </h3>
      <p className={styles.cardLine}>{COPILOT_UI.confirmGoLine}</p>
      {ways.length === 0 ? (
        <p className={styles.cardNote}>{COPILOT_UI.confirmGoNone}</p>
      ) : (
        <ul className={styles.ways} aria-label={COPILOT_UI.confirmGoWays}>
          {ways.map((way) => (
            <li key={way.option.mode.id} className={styles.way} data-testid="nosy-confirm-way">
              <span>{way.option.mode.label}</span>
              <span>{COPILOT_UI.confirmGoMinutes(Math.round(way.option.minutes))}</span>
              <span className={cx(styles.figure, way.option.coins > 0 && styles.coin)}>
                {way.option.coins === 0
                  ? COPILOT_UI.confirmGoFree
                  : COPILOT_UI.pays(formatCoinsFull(way.option.coins))}
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className={styles.confirmKeys}>
        <button
          ref={no}
          type="button"
          className={styles.quiet}
          onClick={onNo}
          data-testid="nosy-confirm-no"
        >
          {COPILOT_UI.confirmNo}
        </button>
        <Button size="s" onClick={onYes} disabled={ways.length === 0} testId="nosy-confirm-yes">
          {COPILOT_UI.confirmYes}
        </Button>
      </div>
    </section>
  );
}
