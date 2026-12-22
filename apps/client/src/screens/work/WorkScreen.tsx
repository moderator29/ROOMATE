/**
 * Work: the board, the shift, and the payslip.
 *
 * One screen with three faces, because a phone has room for one thing at a
 * time: the board of what pays today, the shift itself beat by beat, and the
 * receipt at the end. Nothing here decides anything — every refusal, rate
 * and standing comes from `packages/sim/src/work`.
 *
 * Mobile first. The board is a stack of panels at 390, two columns once
 * there is room; every control is at least 44 pixels and nothing depends on
 * hover.
 */

import { useState } from 'react';
import {
  ODD_JOBS,
  ROSTERS,
  SHIFTS,
  formatNumber,
  tw,
  type OddJobDef,
  type RosterDef,
  type ShiftDef,
} from '@roomate/content';
import {
  allowed,
  canTakeOddJob,
  canTakeShift,
  formatClock,
  minutesLate,
  nextCallMinute,
  shiftStanding,
  type ShiftStanding,
  type WorkRefusalId,
} from '@roomate/sim';
import { Badge, Button } from '../../ui/index.ts';
import { Figure } from '../lifekit/Figure.tsx';
import { BrandTile, brandNamed } from '../lifekit/PlaceMark.tsx';
import { LifeLayout } from '../lifekit/LifeLayout.tsx';
import { LifeSection } from '../lifekit/LifeSection.tsx';
import { Clock, Hammer, Info, MapPin, Stamp, Timer, TriangleAlert } from '../lifekit/icons.ts';
import { useRouter } from '../../state/router.ts';
import { useJar, useJarInStep } from '../../state/jar.ts';
import { useBalance } from '../../state/onePurse.ts';
import { Coins } from '../parts/Coins.tsx';
import { ScreenSheet } from '../../shell/ScreenSheet.tsx';
import {
  MISSES_ALLOWED,
  mayStart,
  signedRoster,
  useWork,
  useWorkDay,
  useWorkHarness,
  useWorkLeft,
  useWorkPay,
  workStanding,
  type WorkLeft,
} from './workStore.ts';
import { JobSheet } from './JobSheet.tsx';
import { ShiftRunView } from './ShiftRunView.tsx';
import { PaySlipCard } from './PaySlipCard.tsx';
import { useSavedDay } from '../lifekit/useSavedDay.ts';
import styles from './work.module.css';

const ICON = 18;

/** The sentence behind each refusal. The sim gives the reason, not the words. */
function refusalLine(refusal: WorkRefusalId, placeName: string): string {
  switch (refusal) {
    case 'no-paper':
      return tw('work.no.paper');
    case 'no-level':
      return tw('work.no.level');
    case 'not-here':
      return tw('work.no.here', { place: placeName });
    case 'not-open':
      return tw('work.no.hours');
    case 'gone':
      return tw('work.no.gone');
    case 'already-done':
      return tw('work.no.done');
    case 'day-full':
      return tw('work.no.full');
  }
}

/** The badge above a shift row: where it stands right now. */
/**
 * The one chip on a shift's last line. Quiet unless it needs the player:
 * open is jade, late is coral, everything else is an outline. A shift that
 * opens later says when in the same chip, never in a second one beside it.
 */
function standingBadge(
  standing: ShiftStanding,
  done: boolean,
  opensAt: string | undefined,
): React.JSX.Element {
  if (done) return <Badge tone="quiet">{tw('work.status.done')}</Badge>;
  switch (standing) {
    case 'open':
      return <Badge tone="jade">{tw('work.status.open')}</Badge>;
    case 'late':
      return <Badge tone="coral">{tw('work.status.late')}</Badge>;
    case 'soon':
    case 'shut':
      return (
        <Badge tone="quiet">
          {opensAt === undefined
            ? tw(standing === 'soon' ? 'work.status.soon' : 'work.status.shut')
            : tw('work.status.opens', { time: opensAt })}
        </Badge>
      );
    case 'gone':
      return <Badge tone="quiet">{tw('work.status.gone')}</Badge>;
  }
}

/** A refusal that only means "walk to where it happens", said once in the summary. */
function refusedHere(offer: { readonly ok: boolean; readonly refusal?: WorkRefusalId }): boolean {
  return !offer.ok && offer.refusal === 'not-here';
}

/** The card's lead picture: the sign of the place the work happens at. */
function PlaceLead({ placeName }: { readonly placeName: string }): React.JSX.Element | null {
  const brand = brandNamed(placeName);
  return brand === undefined ? null : <BrandTile brand={brand} />;
}

/** What is left of today's work, paid and practised, said before anything is started. */
function leftNotes({ paid, practice }: WorkLeft): readonly string[] {
  const teaches = practice.shifts > 0 || practice.oddJobs > 0;
  if (paid === null) return [tw(teaches ? 'work.left.unknown' : 'work.left.unknown.nothing')];
  if (paid.shifts === 0 && paid.oddJobs === 0 && !teaches) return [tw('work.left.nothing')];
  const counted = tw('work.left.practice', {
    shifts: formatNumber(practice.shifts),
    odd: formatNumber(practice.oddJobs),
  });
  if (paid.shifts === 0 && paid.oddJobs === 0) return [tw('work.left.none'), counted];
  return [
    tw('work.left.shifts', { count: formatNumber(paid.shifts) }),
    tw('work.left.odd', { count: formatNumber(paid.oddJobs) }),
    // The next thing to know once either kind has run out of pay.
    ...(paid.shifts === 0 || paid.oddJobs === 0 ? [counted] : []),
  ];
}

/** The badge in the wage's place when there is no wage. */
const UNPAID_BADGE = {
  shift: { practice: 'work.practice', 'score-only': 'work.scoreonly' },
  odd: { practice: 'work.practice', 'score-only': 'work.scoreonly.odd' },
} as const;

/** The start key's words, so what a job earns is read on the key that starts it. */
const START_KEY = {
  shift: {
    paid: 'work.start',
    practice: 'work.start.practice',
    'score-only': 'work.start.scoreonly',
  },
  odd: {
    paid: 'work.start.odd',
    practice: 'work.start.practice',
    'score-only': 'work.start.scoreonly.odd',
  },
} as const;

function hourText(hour: number): string {
  return formatClock({ day: 1, minuteOfDay: (hour % 24) * 60 });
}

export function WorkScreen(): React.JSX.Element {
  useSavedDay();
  useJarInStep();
  useWorkHarness();
  useWorkDay();
  const back = useRouter((s) => s.back);
  const go = useRouter((s) => s.go);
  const papers = useJar((s) => s.papers);
  const run = useWork((s) => s.run);
  const done = useWork((s) => s.done);
  const roster = useWork((s) => s.roster);
  const rosterNote = useWork((s) => s.rosterNote);
  const clearRosterNote = useWork((s) => s.clearRosterNote);
  const startShift = useWork((s) => s.startShift);
  const takeOddJob = useWork((s) => s.takeOddJob);
  const signOnTo = useWork((s) => s.signOnTo);
  const handKeysBack = useWork((s) => s.handKeysBack);
  const purseMinor = useBalance();
  const left = useWorkLeft();
  const shiftPay = useWorkPay('shift');
  const oddPay = useWorkPay('odd');

  const [refusal, setRefusal] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  /* Which job is open for reading. Reading one is not taking one. */
  const [reading, setReading] = useState<ShiftDef | null>(null);

  const standing = workStanding();
  const hasPermit = allowed(papers, 'take-a-job', standing.clock.day);
  const signed = signedRoster(roster);

  const sheet = {
    title: tw('work.title'),
    onBack: () => {
      back();
    },
    right: <Coins amountMinor={purseMinor} size="row" testId="work-purse" />,
    size: 'wide',
    testId: 'work-screen',
  } as const;

  if (run !== null) {
    return (
      <ScreenSheet {...sheet}>
        <ShiftRunView run={run} />
      </ScreenSheet>
    );
  }

  if (done !== null) {
    return (
      <ScreenSheet {...sheet}>
        <PaySlipCard done={done} />
      </ScreenSheet>
    );
  }

  const tryShift = (shift: ShiftDef): void => {
    setBusy(shift.id);
    const got = startShift(shift.id);
    setBusy(null);
    setRefusal(got.ok ? null : refusalLine(got.refusal, shift.placeName));
  };

  const tryOdd = (job: OddJobDef): void => {
    setBusy(job.id);
    const got = takeOddJob(job.id);
    setBusy(null);
    setRefusal(got.ok ? null : refusalLine(got.refusal, job.placeName));
  };

  const trySignOn = (def: RosterDef): void => {
    const got = signOnTo(def.id);
    setRefusal(got.ok ? null : refusalLine(got.refusal, def.placeName));
  };

  /* Open means the place is taking people on now, wherever the player is:
     "Start it there" is the next line's job, not this count's. */
  const openNow = SHIFTS.filter((shift) => {
    const where = shiftStanding(shift, standing.clock);
    return where === 'open' || where === 'late';
  }).length;
  const elsewhere =
    SHIFTS.some((shift) => refusedHere(canTakeShift(shift, standing))) ||
    ODD_JOBS.some((job) => refusedHere(canTakeOddJob(job, standing)));
  const next = SHIFTS.map((shift) => ({ shift, at: nextCallMinute(shift, standing.clock) }))
    .filter(
      (entry) => entry.at !== undefined && shiftStanding(entry.shift, standing.clock) === 'soon',
    )
    .sort((a, b) => (a.at ?? 0) - (b.at ?? 0))[0];

  return (
    <ScreenSheet {...sheet}>
      <LifeLayout
        summary={
          <>
            <Figure
              label={tw('work.summary.now')}
              value={<span className={styles.clock}>{formatClock(standing.clock)}</span>}
              notes={[
                openNow > 0
                  ? tw('work.summary.open', { count: formatNumber(openNow) })
                  : tw('work.summary.none'),
                ...(next?.at === undefined
                  ? []
                  : [
                      tw('work.summary.next', {
                        name: next.shift.name,
                        time: formatClock({ day: standing.clock.day, minuteOfDay: next.at }),
                      }),
                    ]),
                ...(elsewhere ? [tw('work.summary.there')] : []),
                ...leftNotes(left),
              ]}
              testId="work-now"
            />
            <Figure
              label={tw('work.summary.done')}
              value={
                <span className={styles.clock} data-testid="work-done-today">
                  {formatNumber(standing.doneToday.length)}
                </span>
              }
            />
            {hasPermit ? null : (
              <div className={styles.noticeBox} data-testid="work-no-permit">
                <div className={styles.notice}>
                  <Stamp size={18} aria-hidden />
                  <p className={styles.noticeLine}>{tw('work.no.paper')}</p>
                  <Button
                    size="s"
                    onClick={() => {
                      go('papers');
                    }}
                    testId="work-get-permit"
                  >
                    {tw('work.papers')}
                  </Button>
                </div>
              </div>
            )}

            {rosterNote === null ? null : (
              <div className={styles.noticeBox} data-testid="work-roster-note">
                <div className={styles.notice}>
                  <Hammer size={18} aria-hidden />
                  <p className={styles.noticeLine}>{rosterNote}</p>
                  <Button size="s" variant="ghost" onClick={clearRosterNote} feedback="cancel">
                    {tw('work.paid.done')}
                  </Button>
                </div>
              </div>
            )}

            {refusal === null ? null : (
              <p className={styles.refusal} role="alert" data-testid="work-refusal">
                <TriangleAlert size={18} aria-hidden />
                {refusal}
              </p>
            )}
          </>
        }
      >
        <LifeSection title={tw('work.shifts.heading')} count={SHIFTS.length} testId="work-shifts">
          <ul className={styles.list}>
            {SHIFTS.map((shift) => {
              const where = shiftStanding(shift, standing.clock);
              const offer = mayStart(canTakeShift(shift, standing));
              const callAt = nextCallMinute(shift, standing.clock);
              const late = minutesLate(shift, standing.clock);
              return (
                <li key={shift.id} className={styles.row} data-testid={`shift-${shift.id}`}>
                  <div className={styles.head}>
                    <PlaceLead placeName={shift.placeName} />
                    <h3 className={styles.name}>{shift.name}</h3>
                    {shiftPay === 'paid' ? (
                      <Coins amountMinor={shift.payMinor} size="row" testId={`pay-${shift.id}`} />
                    ) : (
                      <Badge tone="quiet">{tw(UNPAID_BADGE.shift[shiftPay])}</Badge>
                    )}
                  </div>
                  <p className={styles.line}>{shift.line}</p>
                  <p className={styles.meta}>
                    <MapPin size={ICON} aria-hidden />
                    {tw('work.at', { place: shift.placeName })}
                  </p>
                  <p className={styles.meta}>
                    <Clock size={ICON} aria-hidden />
                    {tw('work.hours', {
                      from: hourText(shift.opensHour),
                      to: hourText(shift.closesHour - 1),
                    })}
                  </p>
                  <p className={styles.meta}>
                    <Timer size={ICON} aria-hidden />
                    {tw('work.takes', { minutes: formatNumber(shift.minutes) })}
                  </p>
                  <div className={styles.foot}>
                    {standingBadge(
                      where,
                      standing.doneToday.includes(shift.id),
                      callAt === undefined
                        ? undefined
                        : formatClock({ day: standing.clock.day, minuteOfDay: callAt }),
                    )}
                  </div>
                  <div className={styles.keys}>
                    <Button
                      size="s"
                      variant="secondary"
                      icon={<Info size={ICON} />}
                      onClick={() => {
                        setReading(shift);
                      }}
                      testId={`about-${shift.id}`}
                    >
                      {tw('work.job.open')}
                    </Button>
                    <Button
                      size="s"
                      variant="secondary"
                      disabled={!offer.ok}
                      loading={busy === shift.id}
                      loadingLabel={tw('work.working')}
                      onClick={() => {
                        tryShift(shift);
                      }}
                      feedback="confirm"
                      testId={`start-${shift.id}`}
                    >
                      {offer.ok
                        ? shiftPay === 'paid' && late > 0
                          ? tw('work.status.late')
                          : tw(START_KEY.shift[shiftPay])
                        : offer.refusal === 'not-here'
                          ? tw('work.start.there')
                          : tw('work.start')}
                    </Button>
                  </div>
                  {offer.ok || offer.refusal === 'not-here' ? null : (
                    <span className={styles.quiet} data-testid={`why-${shift.id}`}>
                      {refusalLine(offer.refusal, shift.placeName)}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </LifeSection>

        <LifeSection title={tw('work.odd.heading')} count={ODD_JOBS.length} testId="work-odd">
          <ul className={styles.list}>
            {ODD_JOBS.map((job) => {
              const offer = mayStart(canTakeOddJob(job, standing));
              return (
                <li key={job.id} className={styles.row} data-testid={`odd-${job.id}`}>
                  <div className={styles.head}>
                    <PlaceLead placeName={job.placeName} />
                    <h3 className={styles.name}>{job.name}</h3>
                    {oddPay === 'paid' ? (
                      <Coins amountMinor={job.payMinor} size="row" testId={`pay-${job.id}`} />
                    ) : (
                      <Badge tone="quiet">{tw(UNPAID_BADGE.odd[oddPay])}</Badge>
                    )}
                  </div>
                  <p className={styles.line}>{job.line}</p>
                  <p className={styles.meta}>
                    <MapPin size={ICON} aria-hidden />
                    {tw('work.at', { place: job.placeName })}
                  </p>
                  <p className={styles.meta}>
                    <Timer size={ICON} aria-hidden />
                    {tw('work.takes', { minutes: formatNumber(job.minutes) })}
                  </p>
                  <div className={styles.keys}>
                    <Button
                      size="s"
                      variant="secondary"
                      disabled={!offer.ok}
                      loading={busy === job.id}
                      loadingLabel={tw('work.working')}
                      onClick={() => {
                        tryOdd(job);
                      }}
                      feedback="confirm"
                      testId={`take-${job.id}`}
                    >
                      {!offer.ok && offer.refusal === 'not-here'
                        ? tw('work.start.there')
                        : tw(START_KEY.odd[oddPay])}
                    </Button>
                  </div>
                  {offer.ok || offer.refusal === 'not-here' ? null : (
                    <span className={styles.quiet} data-testid={`why-${job.id}`}>
                      {refusalLine(offer.refusal, job.placeName)}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </LifeSection>
        <LifeSection title={tw('work.roster.heading')} testId="work-roster">
          {signed === undefined || roster === null ? (
            <>
              <p className={styles.line} data-testid="roster-none">
                {tw('work.roster.none.line')}
              </p>
              <ul className={styles.list}>
                {ROSTERS.map((def) => (
                  <li key={def.id} className={styles.row} data-testid={`roster-${def.id}`}>
                    <div className={styles.head}>
                      <h3 className={styles.name}>{def.name}</h3>
                      <Coins amountMinor={def.dailyMinor} size="row" />
                    </div>
                    <p className={styles.line}>{def.line}</p>
                    <p className={styles.meta}>
                      <MapPin size={ICON} aria-hidden />
                      {tw('work.at', { place: def.placeName })}
                    </p>
                    <p className={styles.meta}>
                      <Clock size={ICON} aria-hidden />
                      {tw('work.roster.daily')}
                    </p>
                    <Button
                      size="s"
                      variant="secondary"
                      onClick={() => {
                        trySignOn(def);
                      }}
                      feedback="confirm"
                      testId={`sign-on-${def.id}`}
                    >
                      {tw('work.roster.signon')}
                    </Button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div className={styles.row} data-testid="roster-signed">
              <div className={styles.head}>
                <h3 className={styles.name}>{signed.name}</h3>
                <Coins amountMinor={signed.dailyMinor} size="row" />
              </div>
              <p className={styles.line}>{signed.line}</p>
              <p className={styles.meta}>
                <MapPin size={ICON} aria-hidden />
                {tw('work.at', { place: signed.placeName })}
              </p>
              <p className={styles.meta} data-testid="roster-misses">
                <TriangleAlert size={ICON} aria-hidden />
                {tw('work.roster.misses', {
                  misses: formatNumber(roster.misses),
                  allowed: formatNumber(MISSES_ALLOWED),
                })}
              </p>
              <p className={styles.meta}>
                <Timer size={ICON} aria-hidden />
                {tw('work.roster.expects', {
                  shift: SHIFTS.find((s) => s.id === signed.expectsShiftId)?.name ?? signed.name,
                })}
              </p>
              <Button
                size="s"
                variant="ghost"
                onClick={handKeysBack}
                feedback="cancel"
                testId="roster-sign-off"
              >
                {tw('work.roster.signoff')}
              </Button>
            </div>
          )}
        </LifeSection>
      </LifeLayout>
      <JobSheet
        shift={reading}
        onClose={() => {
          setReading(null);
        }}
      />
    </ScreenSheet>
  );
}
