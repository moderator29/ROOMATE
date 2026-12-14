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

import { Hammer } from '../../ui/icons/index.ts';
import { BEATS_PER_SHIFT, formatNumber, shiftById, tw } from '@roomate/content';
import { Button, Meter, Panel } from '../../ui/index.ts';
import { useWork, type ShiftRun } from './workStore.ts';
import styles from './work.module.css';

export interface ShiftRunViewProps {
  readonly run: ShiftRun;
}

export function ShiftRunView({ run }: ShiftRunViewProps): React.JSX.Element {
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
