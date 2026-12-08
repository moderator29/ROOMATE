/**
 * One job, in full: who you work for, what it asks, what you will actually
 * be doing, and what is above it.
 *
 * The board answers "what pays today". This answers "what is this job",
 * which is the founder's note of 8 December: a career is a description, an
 * employer, a workplace, hours, pay, what it asks of you and where it leads
 * — not a button that pays.
 *
 * Every line is a fact the game already holds. The beats are the real beats
 * the shift will run, the requirements are checked against the real permit
 * and the real level, and the rung above is a shift that really exists. If
 * there is nothing above it, it says so rather than drawing an empty space.
 */

import {
  BEATS,
  ROSTERS,
  SHIFTS,
  formatCoins,
  formatNumber,
  tw,
  type ShiftDef,
} from '@roomate/content';
import { allowed, formatClock } from '@roomate/sim';
import { Sheet } from '../../ui/index.ts';
import { useJar } from '../../state/jar.ts';
import { Coins } from '../parts/Coins.tsx';
import { nextRung } from './careerPath.ts';
import { standingHere, useWork, workStanding } from './workStore.ts';
import styles from './work.module.css';

export interface JobSheetProps {
  /** The job being read, or null when the sheet is shut. */
  readonly shift: ShiftDef | null;
  readonly onClose: () => void;
}

export function JobSheet({ shift, onClose }: JobSheetProps): React.JSX.Element | null {
  const papers = useJar((s) => s.papers);
  const signed = useWork((s) => s.roster);
  if (shift === null) return null;

  const standing = workStanding();
  const hasPermit = allowed(papers, 'take-a-job', standing.clock.day);
  const beats = BEATS[shift.kind];
  const roster = ROSTERS.find((def) => def.expectsShiftId === shift.id);
  const next = nextRung(shift, SHIFTS);
  /* Standing is counted per site, so this is the rung at this employer and
     not a number the player carries around with them. */
  const here = standingHere(shift.placeId);

  return (
    <Sheet open title={shift.name} onClose={onClose} testId="job-sheet">
      <div className={styles.job} data-testid={`job-${shift.id}`}>
        <p className={styles.line}>{shift.line}</p>

        <h3 className={styles.jobHeading}>{tw('work.job.employer')}</h3>
        <p className={styles.meta}>{tw('work.at', { place: shift.placeName })}</p>
        {roster === undefined ? null : (
          <p className={styles.meta} data-testid="job-books">
            {signed !== null && signed.rosterId === roster.id
              ? tw('work.job.books')
              : tw('work.job.booksfree')}
          </p>
        )}

        <h3 className={styles.jobHeading}>{tw('work.job.standing')}</h3>
        <div data-testid={`job-standing-${shift.id}`}>
          {here.shiftsWorked === 0 ? (
            <p className={styles.meta}>
              {tw('work.job.standing.new', { place: shift.placeName })}
            </p>
          ) : (
            <p className={styles.meta}>
              {tw('work.job.standing.at', {
                name: here.name,
                place: shift.placeName,
                worked: formatNumber(here.shiftsWorked),
              })}
            </p>
          )}
          {here.risePct > 100 ? (
            <p className={styles.meta} data-testid="job-rise">
              {tw('work.job.standing.rise', { pct: formatNumber(here.risePct - 100) })}
            </p>
          ) : null}
          <p className={styles.meta}>
            {here.nextIn === null || here.nextName === null
              ? tw('work.job.standing.top')
              : tw('work.job.standing.next', {
                  shifts: formatNumber(here.nextIn),
                  name: here.nextName,
                })}
          </p>
        </div>

        <h3 className={styles.jobHeading}>{tw('work.job.terms')}</h3>
        <p className={styles.meta}>
          {tw('work.hours', {
            from: hourText(shift.opensHour),
            to: hourText(shift.closesHour - 1),
          })}
        </p>
        <p className={styles.meta}>{tw('work.takes', { minutes: formatNumber(shift.minutes) })}</p>
        <p className={styles.meta}>
          {tw('work.job.pay')}
          <Coins amountMinor={shift.payMinor} size="row" testId={`job-pay-${shift.id}`} />
        </p>
        <p className={styles.meta} data-testid="job-xp">
          {tw('work.job.xp', { xp: formatNumber(shift.xp) })}
        </p>

        <h3 className={styles.jobHeading}>{tw('work.job.asks')}</h3>
        <p className={styles.meta} data-testid="job-permit">
          {hasPermit ? tw('work.job.permit.have') : tw('work.job.permit.need')}
        </p>
        <p className={styles.meta} data-testid="job-level">
          {shift.needsLevel === undefined
            ? tw('work.job.level.none')
            : tw(
                standing.level >= shift.needsLevel
                  ? 'work.job.level.have'
                  : 'work.job.level.need',
                {
                  needs: formatNumber(shift.needsLevel),
                  level: formatNumber(standing.level),
                },
              )}
        </p>

        <h3 className={styles.jobHeading}>{tw('work.job.doing')}</h3>
        <ul className={styles.jobBeats} data-testid="job-beats">
          {beats.map((beat) => (
            <li key={beat.id} className={styles.meta}>
              {beat.prompt}
            </li>
          ))}
        </ul>

        <h3 className={styles.jobHeading}>{tw('work.job.leads')}</h3>
        {next === null ? (
          <p className={styles.meta} data-testid="job-next">
            {tw('work.job.top')}
          </p>
        ) : (
          <div data-testid="job-next">
            <p className={styles.meta}>
              {tw('work.job.next', { name: next.name, place: next.placeName })}
            </p>
            <p className={styles.meta}>
              {next.needsLevel === undefined
                ? tw('work.job.nextopen', { pay: formatCoins(next.payMinor) })
                : tw('work.job.nextlevel', {
                    level: formatNumber(next.needsLevel),
                    pay: formatCoins(next.payMinor),
                  })}
            </p>
          </div>
        )}
      </div>
    </Sheet>
  );
}

/** An hour of the day, written the way the board writes it. */
function hourText(hour: number): string {
  return formatClock({ day: 1, minuteOfDay: (hour % 24) * 60 });
}
