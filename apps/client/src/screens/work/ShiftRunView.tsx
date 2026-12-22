/**
 * The shift itself: three beats, one at a time.
 *
 * A prompt, three answers, and what happened. The answers are not scored on
 * screen — the grade goes into the run and `payForShift` turns the lot into
 * money at the end — so the player finds out how it went from the payslip
 * and not from a number floating over a button.
 *
 * One decision fills the screen on a phone. Nothing is under 44 pixels and
 * nothing depends on hover.
 */

import { lazy, Suspense, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Hammer } from '../../ui/icons/index.ts';
import { BEATS_PER_SHIFT, formatNumber, shiftById, tw } from '@roomate/content';
import { shiftSeed } from '@roomate/sim';
import { Button, Meter, Panel } from '../../ui/index.ts';
import { payLine, playedPayNow } from './playedPay.ts';
import { PlayedSlip } from './PlayedSlip.tsx';
import { siteCount, useWork, type ShiftRun, type WorkDone } from './workStore.ts';
import { ErrorBoundary } from '../../ui/ErrorBoundary.tsx';
import { useProfile } from '../../state/profile.ts';
import { useGameStore } from '../../game/store.ts';
import { loadChunk } from '../../platform/loadChunk.ts';
import styles from './work.module.css';

/** The game and three.js with it: fetched when a porter's shift starts, never with the menus. */
const PorterGame = lazy(async () => {
  const module = await loadChunk(() => import('../../games/porter/index.ts'));
  return { default: module.PorterGame };
});

export interface ShiftRunViewProps {
  /** Null once a played shift is over: its slip is still up, over the place it was worked. */
  readonly run: ShiftRun | null;
  readonly played: WorkDone | null;
}

/** Hauling is played; every other trade is still answered on the card. */
export function ShiftRunView({ run, played }: ShiftRunViewProps): React.JSX.Element | null {
  const [onPaper, setOnPaper] = useState(false);
  const characterId = useProfile((s) => s.characterId);
  const day = useGameStore((s) => s.clock.day);
  const playedShift = useWork((s) => s.playedShift);
  const walkOut = useWork((s) => s.walkOut);
  /* Named when he clocks on: the run is gone from the store by the time its slip is read. */
  const [shift] = useState(() => {
    const def = run === null ? undefined : shiftById(run.shiftId);
    if (def === undefined) return null;
    const pay = playedPayNow(day);
    const here = siteCount(useWork.getState(), def.placeId);
    return { id: def.id, day, playedFor: pay.playedFor, payLine: payLine(pay, def, here) };
  });
  if (run !== null && (shiftById(run.shiftId)?.kind !== 'haul' || onPaper)) {
    return <ShiftCard run={run} />;
  }
  if (shift === null) return null;
  /* If the game itself does not arrive, the shift is still worked, on the card. */
  return createPortal(
    <ErrorBoundary fallback={<PaperInstead onPaper={setOnPaper} />}>
      <Suspense fallback={null}>
        <PorterGame
          characterId={characterId}
          seed={shiftSeed(shift.id, shift.day)}
          day={shift.day}
          playedFor={shift.playedFor}
          payLine={shift.payLine}
          onShift={playedShift}
          after={
            played === null ? undefined : (
              <PlayedSlip done={played} shiftId={shift.id} playedFor={shift.playedFor} />
            )
          }
          onLeave={walkOut}
          onBroken={() => {
            setOnPaper(true);
          }}
        />
      </Suspense>
    </ErrorBoundary>,
    document.body,
  );
}

/** Rendered only when the game would not load: hands the shift to the card. */
function PaperInstead({ onPaper }: { readonly onPaper: (paper: boolean) => void }): null {
  useEffect(() => {
    onPaper(true);
  }, [onPaper]);
  return null;
}

function ShiftCard({ run }: { readonly run: ShiftRun }): React.JSX.Element {
  const answer = useWork((s) => s.answer);
  const carryOn = useWork((s) => s.carryOn);
  const finishShift = useWork((s) => s.finishShift);
  const walkOut = useWork((s) => s.walkOut);

  const shift = shiftById(run.shiftId);
  const beat = run.beats[run.at];
  const count = run.beats.length === 0 ? BEATS_PER_SHIFT : run.beats.length;
  const last = run.at >= run.beats.length - 1;

  return (
    <Panel testId="shift-run">
      <div className={styles.runHead}>
        <h2 className={styles.runTitle}>{shift?.name ?? tw('work.working')}</h2>
        <span className={styles.quiet}>{tw('work.at', { place: shift?.placeName ?? '' })}</span>
      </div>
      <Meter
        label={tw('work.beat', { n: formatNumber(run.at + 1), count: formatNumber(count) })}
        value={(run.at + (run.reply === null ? 0 : 1)) / count}
        tone="gold"
        testId="shift-progress"
      />

      {beat === undefined ? null : (
        <>
          <p className={styles.prompt} data-testid="beat-prompt">
            {beat.prompt}
          </p>

          {run.reply === null ? (
            <ul className={styles.options}>
              {beat.options.map((option) => (
                <li key={option.id}>
                  <Button
                    block
                    size="l"
                    variant="secondary"
                    onClick={() => {
                      answer(option.id);
                    }}
                    testId={`option-${option.id}`}
                  >
                    {option.label}
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <div className={styles.replyBox}>
              <p className={styles.reply} data-testid="beat-reply">
                <Hammer size={18} strokeWidth={2.4} aria-hidden />
                {run.reply}
              </p>
              <Button
                block
                size="l"
                onClick={() => {
                  if (last) finishShift();
                  else carryOn();
                }}
                feedback="confirm"
                testId="beat-next"
              >
                {last ? tw('work.paid.title') : tw('work.beat.next')}
              </Button>
            </div>
          )}
        </>
      )}

      <Button block variant="ghost" onClick={walkOut} feedback="cancel" testId="shift-walk-out">
        {tw('work.leave')}
      </Button>
    </Panel>
  );
}
