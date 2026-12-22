import { useEffect, useRef } from 'react';
import { COPILOT_UI, formatCoinsFull } from '@roomate/content';
import { registryPlaceSource, type CopilotProposal } from '@roomate/sim';
import { mapMinute } from '../map/format.ts';
import { playerPoint, recordOf } from '../map/registry.ts';
import { waysTo } from '../map/ways.ts';
import { useGameStore } from '../game/store.ts';
import { useProfile } from '../state/profile.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { Button } from '../ui/index.ts';
import styles from './nosy.module.css';

/**
 * The confirm card (`docs/design/COPILOT.md` §6).
 *
 * It states what will happen and the real prices, worked out by the same
 * `waysTo` the map's own confirm step uses (`map/ways.ts`), against the same
 * purse, so Nosy and the map can never quote two prices.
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
  const landing = usePlace((s) => s.landing);
  const clock = useGameStore((s) => s.clock);
  const purse = useProfile((s) => s.coinsMinor);

  useEffect(() => {
    no.current?.focus({ preventScroll: true });
  }, []);

  const place = registryPlaceSource.byId(proposal.target.id);
  if (proposal.action !== 'go-here' || place === undefined) return null;
  const record = recordOf(place.id);
  const minuteOfDay = mapMinute(clock);
  const ways =
    record === null
      ? []
      : waysTo(
          record,
          playerPoint(from, landing),
          clock.day * 1440 + minuteOfDay,
          minuteOfDay,
          purse,
        ).filter((way) => way.available);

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
            <li key={way.id} className={styles.way} data-testid="nosy-confirm-way">
              <span>{way.label}</span>
              <span>{COPILOT_UI.confirmGoMinutes(Math.max(1, Math.round(way.minutes)))}</span>
              <span className={styles.figure}>
                {way.fareMinor === 0
                  ? COPILOT_UI.confirmGoFree
                  : COPILOT_UI.pays(formatCoinsFull(way.fareMinor))}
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
