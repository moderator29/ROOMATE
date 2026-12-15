/**
 * Booking and doing an activity, in normal play: the desk prompt, the card,
 * the chip while it runs, and the jump when it is a jump.
 *
 * Walk up to a desk (`ACTIVITY_DESKS`) and the prompt offers the card. The
 * card shows every activity the desk sells with its exact price, length,
 * next start and seats; "Book and pay" goes through `state/activity.ts`,
 * which takes the price through the wallet before the session is marked
 * paid. While it runs, a chip along the top says what is happening; a jump
 * opens its own experience at the slot. When it is done, the card collects:
 * the grade, the practice, any prize, each shown only after it landed.
 *
 * Every rule is in `packages/sim/src/activity`; this polls where the raccoon
 * is and what the session says, and sends intents.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Clock, LogOut, Sparkles, Users } from '../../ui/icons/index.ts';
import {
  ACTIVITY_COPY,
  activityById,
  activityMinutes,
  desksIn,
  formatCoinsFull,
  type ActivityDeskDef,
  type ActivityGrade,
  type ActivityId,
  type CharacterId,
} from '@roomate/content';
import {
  createRng,
  currentBeat,
  levelIn,
  nextStart,
  seedFromString,
  sessionMinutesLeft,
  sessionProgress,
  sessionStage,
  simMinute,
  type ActivityReward,
  type ActivitySession,
  type JumpLanding,
  type Needs,
  type SessionStage,
  type SimClock,
} from '@roomate/sim';
import { Button, CoinChip, Sheet, tap } from '../../ui/index.ts';
import { useToasts } from '../../state/toasts.ts';
import { useActivity } from '../../state/activity.ts';
import { playSound } from '../../audio/bus.ts';
import type { GameApi } from '../../game/types.ts';
import promptStyles from '../venue/prompt.module.css';
import { ACTIVITY_ICONS } from './activityIcons.ts';
import { JumpExperience } from './JumpExperience.tsx';
import { useJump } from './jumpStore.ts';
import styles from './activity.module.css';

const REACH = 1.8;
const POLL_MS = 125;
const CARD = ACTIVITY_COPY.card;

function clockText(minute: number): string {
  const m = ((minute % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
}

export interface ActivityDeskProps {
  readonly place: string;
  readonly at: { readonly current: { readonly x: number; readonly z: number } };
  readonly clock: SimClock;
  readonly needs: Needs;
  readonly coinsMinor: number;
  readonly game: GameApi;
  readonly characterId: CharacterId;
}

interface Result {
  readonly activityName: string;
  readonly reward: ActivityReward;
  readonly prizePaidMinor: number;
  readonly line: string;
}

export function ActivityDesk({
  place,
  at,
  clock,
  needs,
  coinsMinor,
  game,
  characterId,
}: ActivityDeskProps): React.JSX.Element | null {
  const desks = useMemo(() => desksIn(place), [place]);
  const session = useActivity((s) => s.session);
  const skills = useActivity((s) => s.skills);
  const join = useActivity((s) => s.join);
  const finish = useActivity((s) => s.finish);
  const leave = useActivity((s) => s.leave);
  const land = useActivity((s) => s.land);
  const tick = useActivity((s) => s.tick);
  const jump = useJump((s) => s.jump);
  const jumpFor = useJump((s) => s.requestId);
  const startJump = useJump((s) => s.start);
  const clearJump = useJump((s) => s.clear);
  const toast = useToasts((s) => s.push);
  const [near, setNear] = useState<ActivityDeskDef | null>(null);
  const [open, setOpen] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const press = useRef(0);

  const now = simMinute(clock);
  const started = clock.day !== 1 || clock.minuteOfDay !== 0;
  const stage: SessionStage | null =
    session === null || !started ? null : sessionStage(session, now);
  const activity = session === null ? undefined : activityById(session.activityId);
  const isJump = activity?.experience === 'parachute';

  /* Where the raccoon is, eight times a second. */
  useEffect(() => {
    if (desks.length === 0) return undefined;
    const poll = (): void => {
      const here =
        desks.find(
          (d) => Math.hypot(d.serve.x - at.current.x, d.serve.z - at.current.z) <= REACH,
        ) ?? null;
      setNear((previous) => (previous?.id === here?.id ? previous : here));
    };
    poll();
    const timer = window.setInterval(poll, POLL_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [at, desks]);

  useEffect(() => {
    if (near === null) setOpen(false);
  }, [near]);

  /* The clock moved: needs follow the beats, a jump opens at its slot. */
  const lastMinute = useRef<number | null>(started ? now : null);
  const lastStage = useRef<SessionStage | null>(stage);
  useEffect(() => {
    if (!started) return;
    tick(now);
    const held = useActivity.getState().session;
    const next = held === null ? null : sessionStage(held, now);
    if (held !== null && lastMinute.current !== null && now > lastMinute.current) {
      game.activityTick(held, lastMinute.current, now);
    }
    if (next !== lastStage.current) {
      if (next === 'active') toast(ACTIVITY_COPY.started, 'info');
      if (next === 'finished' && !isJump) toast(CARD.ready, 'success');
      lastStage.current = next;
    }
    lastMinute.current = now;
  }, [now, started, tick, game, toast, isJump]);

  /* A jump's slot arrived: the jump begins, seeded from the booking. */
  useEffect(() => {
    if (session === null || !isJump || stage !== 'active') return;
    if (jumpFor === session.requestId) return;
    const kind = session.activityId === 'parachute-solo' ? 'solo' : 'tandem';
    startJump(kind, session.requestId, createRng(seedFromString(session.requestId)));
  }, [session, isJump, stage, jumpFor, startJump]);

  const collect = useCallback(
    (landing: ActivityGrade | null): Result | null => {
      const held = useActivity.getState().session;
      if (held === null) return null;
      const name = activityById(held.activityId)?.name ?? '';
      const done = finish(now, clock, landing);
      if (!done.ok) {
        setSaid(done.line);
        return null;
      }
      game.activityReward(done.reward);
      /* Only now, with the wallet's answer in hand, is a prize announced. */
      if (done.prizePaidMinor > 0) {
        playSound('till');
        toast(`${ACTIVITY_COPY.prize} ${formatCoinsFull(done.prizePaidMinor)}`, 'success');
      }
      const made: Result = {
        activityName: name,
        reward: done.reward,
        prizePaidMinor: done.prizePaidMinor,
        line: done.line,
      };
      setResult(made);
      return made;
    },
    [finish, now, clock, game, toast],
  );

  const onLanded = useCallback(
    (landing: JumpLanding) => {
      land(now);
      collect(landing.grade);
    },
    [land, now, collect],
  );

  const jumping = isJump && jump !== null && session !== null && jumpFor === session.requestId;
  const jumpResult = jumping && result !== null ? result : null;

  if (desks.length === 0 && session === null && jump === null) return null;

  return (
    <>
      {session !== null && stage !== null && stage !== 'settled' && !jumping ? (
        <SessionChip session={session} stage={stage} now={now} />
      ) : null}

      {near !== null && !open && !jumping ? (
        <button
          type="button"
          className={promptStyles.prompt}
          data-testid="activity-desk-prompt"
          onClick={() => {
            tap();
            setSaid(null);
            setOpen(true);
          }}
        >
          <span className={promptStyles.icon}>
            <DeskIcon desk={near} />
          </span>
          <span className={promptStyles.text}>
            <span>{near.label}</span>
          </span>
        </button>
      ) : null}

      {near !== null ? (
        <Sheet
          open={open && !jumping}
          title={near.label}
          onClose={() => {
            setOpen(false);
          }}
          testId="activity-card"
          finish="light"
        >
          <div className={styles.card}>
            <div className={styles.head}>
              <p className={styles.said} data-testid="activity-said">
                {said ?? activityById(near.activities[0] ?? '')?.jokes[0] ?? ''}
              </p>
              <CoinChip amountMinor={coinsMinor} testId="activity-purse" />
            </div>

            {result !== null && !jumping ? <ResultCard result={result} /> : null}

            {session !== null && stage !== null && stage !== 'settled' ? (
              <HeldCard
                session={session}
                stage={stage}
                now={now}
                onCollect={() => {
                  collect(null);
                }}
                onLeave={() => {
                  const done = leave(
                    now,
                    clock,
                    jump !== null &&
                      jump.phase !== 'briefing' &&
                      jump.phase !== 'kit-up' &&
                      jump.phase !== 'board',
                  );
                  setSaid(done.line === '' ? null : done.line);
                  if (done.ok) clearJump();
                  if (done.ok && done.refundedMinor > 0) {
                    toast(
                      `${ACTIVITY_COPY.refunded} ${formatCoinsFull(done.refundedMinor)}`,
                      'success',
                    );
                  }
                }}
              />
            ) : (
              <ul className={styles.list}>
                {near.activities.map((id) => {
                  const def = activityById(id);
                  if (def === undefined) return null;
                  const start = nextStart(def, now);
                  const short = def.priceMinor > coinsMinor;
                  const locked =
                    def.requires !== null &&
                    levelIn(skills, def.requires.skill) < def.requires.level;
                  return (
                    <li key={id} className={styles.row} data-testid={`activity-row-${id}`}>
                      <div className={styles.rowHead}>
                        <span className={styles.name}>
                          <RowIcon id={id} />
                          {def.name}
                        </span>
                        <span className={styles.price}>
                          {def.priceMinor === 0 ? CARD.freePrice : formatCoinsFull(def.priceMinor)}
                        </span>
                      </div>
                      <p className={styles.line}>{def.line}</p>
                      <p className={styles.meta}>
                        <span>
                          <Clock size={14} strokeWidth={2.6} aria-hidden /> {activityMinutes(def)}{' '}
                          {CARD.minutes}
                        </span>
                        <span>
                          <Activity size={14} strokeWidth={2.6} aria-hidden />{' '}
                          {start === null ? ACTIVITY_COPY.refusal.closed : clockText(start)}
                        </span>
                        <span>
                          <Users size={14} strokeWidth={2.6} aria-hidden /> {def.seats} {CARD.seats}
                        </span>
                      </p>
                      <Button
                        variant="primary"
                        size="m"
                        block
                        disabled={short || locked || start === null}
                        onClick={() => {
                          press.current += 1;
                          setResult(null);
                          const requestId = `${id}-${String(now)}-${String(press.current)}`;
                          const done = join(id, clock, needs, requestId, {
                            takenSeats: 0,
                            storm: false,
                          });
                          setSaid(done.line);
                          if (done.ok && done.chargedMinor > 0) playSound('till');
                        }}
                        testId={`activity-book-${id}`}
                      >
                        {locked
                          ? CARD.needsSkill
                          : short
                            ? CARD.short
                            : def.priceMinor === 0
                              ? CARD.free
                              : `${CARD.book}: ${formatCoinsFull(def.priceMinor)}`}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Sheet>
      ) : null}

      {jumping ? (
        <JumpExperience
          characterId={characterId}
          onLanded={onLanded}
          certificate={
            jumpResult === null || jump.landing === null
              ? null
              : {
                  line: jumpResult.line,
                  distance: jump.landing.distance,
                  practice: jumpResult.reward.practice,
                }
          }
          onDone={() => {
            clearJump();
          }}
        />
      ) : null}
    </>
  );
}

/** Along the top while a session is booked or running: what, and how long. */
/** The desk's own glyph: the icon of the first thing it sells. */
function DeskIcon({ desk }: { readonly desk: ActivityDeskDef }): React.JSX.Element {
  const first = desk.activities[0];
  const Icon = first === undefined ? Activity : ACTIVITY_ICONS[first];
  return <Icon size={20} strokeWidth={2.6} aria-hidden data-testid="activity-desk-icon" />;
}

function RowIcon({ id }: { readonly id: ActivityId }): React.JSX.Element {
  const Icon = ACTIVITY_ICONS[id];
  return <Icon size={16} strokeWidth={2.6} aria-hidden className={styles.nameIcon} />;
}

function SessionChip({
  session,
  stage,
  now,
}: {
  readonly session: ActivitySession;
  readonly stage: SessionStage;
  readonly now: number;
}): React.JSX.Element {
  const def = activityById(session.activityId);
  const beat = currentBeat(session, now);
  const left = sessionMinutesLeft(session, now);
  const line =
    stage === 'booked'
      ? `${CARD.startsIn} ${String(left)} ${CARD.minutes}`
      : stage === 'active'
        ? `${beat?.beat.label ?? CARD.under}, ${String(left)} ${CARD.minutes}`
        : stage === 'finished'
          ? CARD.ready
          : '';
  return (
    <div className={styles.chip} data-testid="activity-chip" data-stage={stage} role="status">
      <span
        className={styles.ring}
        style={{ ['--p' as string]: String(sessionProgress(session, now)) }}
        aria-hidden
      >
        <Activity size={16} strokeWidth={2.6} />
      </span>
      <span className={styles.chipText}>
        <span className={styles.kicker}>{def?.name ?? ''}</span>
        <span className={styles.chipLine}>{line}</span>
      </span>
    </div>
  );
}

/** The card while a session is held: booked, under way, or ready to collect. */
function HeldCard({
  session,
  stage,
  now,
  onCollect,
  onLeave,
}: {
  readonly session: ActivitySession;
  readonly stage: SessionStage;
  readonly now: number;
  readonly onCollect: () => void;
  readonly onLeave: () => void;
}): React.JSX.Element {
  const def = activityById(session.activityId);
  const beat = currentBeat(session, now);
  return (
    <div className={styles.held} data-testid="activity-held" data-stage={stage}>
      <p className={styles.name}>{def?.name ?? ''}</p>
      <p className={styles.line}>
        {stage === 'booked'
          ? `${CARD.startsIn} ${String(sessionMinutesLeft(session, now))} ${CARD.minutes}`
          : stage === 'active'
            ? `${CARD.under}: ${beat?.beat.label ?? ''}`
            : CARD.ready}
      </p>
      <div className={styles.bar} aria-hidden>
        <span style={{ ['--p' as string]: String(sessionProgress(session, now)) }} />
      </div>
      {stage === 'finished' ? (
        <Button
          variant="primary"
          size="m"
          block
          icon={<Sparkles size={18} strokeWidth={2.6} aria-hidden />}
          onClick={onCollect}
          testId="activity-collect"
        >
          {CARD.collect}
        </Button>
      ) : (
        <Button
          variant="secondary"
          size="m"
          block
          icon={<LogOut size={18} strokeWidth={2.6} aria-hidden />}
          onClick={onLeave}
          testId="activity-leave"
        >
          {stage === 'booked' ? CARD.cancel : CARD.leave}
        </Button>
      )}
    </div>
  );
}

/** How it went, once the wallet and the needs have both answered. */
function ResultCard({ result }: { readonly result: Result }): React.JSX.Element {
  const { reward } = result;
  return (
    <div className={styles.result} data-testid="activity-result" data-grade={reward.grade}>
      <p className={styles.kickerLine}>{CARD.result}</p>
      <p className={styles.name}>{result.activityName}</p>
      <p className={styles.line}>{result.line}</p>
      <dl className={styles.stats}>
        {reward.skill !== null ? (
          <div>
            <dt>
              {CARD.practice}, {ACTIVITY_COPY.skill[reward.skill]}
            </dt>
            <dd>+{reward.practice}</dd>
          </div>
        ) : null}
        {result.prizePaidMinor > 0 ? (
          <div>
            <dt>{CARD.prize}</dt>
            <dd>{formatCoinsFull(result.prizePaidMinor)}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}
