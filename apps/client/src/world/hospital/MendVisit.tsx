/**
 * Being seen at the Mend, on screen: the desk, the wait, the call, the bed,
 * the bill.
 *
 * The flow is the one a real clinic runs. Walk up to the desk and Wren
 * quotes both ways of being seen, every line of the bill included. Join
 * the list and sit down; a chime and a line call your name; walk through
 * to bed one and lie down; the bed does its work; stand at the desk again
 * and pay the exact bill you were quoted; the door lets you out.
 *
 * Every rule is in `packages/sim/src/hospital/care.ts` and every number in
 * `packages/content/src/city/hospital.ts`. This polls where the raccoon is,
 * shows what the stay says, and sends three intents: join, lie down, pay.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { BedDouble, HeartPulse, Receipt } from '../../ui/icons/index.ts';
import {
  AT_WORK,
  HOSPITAL,
  MEND,
  MEND_BED_ID,
  MEND_COPY,
  MEND_DESK_ID,
  MEND_STAFF,
  MEND_WORKPLACE_ID,
  THE_MEND,
  formatCoinsFull,
  t,
} from '@roomate/content';
import {
  clockAtRotaMinute,
  hudMeters,
  openBill,
  quoteStay,
  simMinute,
  splitBill,
  stayBillTotal,
  stayMinutesLeft,
  stayProgress,
  stayStage,
  rotaMinute,
  whoIsOn,
  type MendStay,
  type OnDuty,
  type Needs,
  type SimClock,
  type StayStage,
} from '@roomate/sim';
import { Button, CoinChip, Sheet } from '../../ui/index.ts';
import { useGameStore } from '../../game/store.ts';
import { useToasts } from '../../state/toasts.ts';
import { useMend } from '../../state/mend.ts';
import { useNotices } from '../../state/notices.ts';
import { useTrainRide } from '../../state/trainRide.ts';
import { usePlace } from '../place/placeStore.ts';
import { playSound } from '../../audio/bus.ts';
import { Portrait } from '../../kit/Portrait.tsx';
import type { GameApi } from '../../game/types.ts';
import { PromptPill } from '../venue/PromptPill.tsx';
import styles from './mend.module.css';
import { paidLine } from './paidLine.ts';
import { OnDutyList } from '../people/OnDutyList.tsx';

/** How close to the desk or the bed's foot a raccoon has to be, in metres. */
const REACH = 1.7;
const POLL_MS = 125;

const DESK = THE_MEND.objects.find((o) => o.id === MEND_DESK_ID)?.interactAt ?? null;
const BED = THE_MEND.objects.find((o) => o.id === MEND_BED_ID)?.interactAt ?? null;

type Spot = 'desk' | 'bed' | null;

function nearest(x: number, z: number): Spot {
  if (DESK !== null && Math.hypot(DESK.x - x, DESK.z - z) <= REACH) return 'desk';
  if (BED !== null && Math.hypot(BED.x - x, BED.z - z) <= REACH) return 'bed';
  return null;
}

export interface MendVisitProps {
  readonly at: { readonly current: { readonly x: number; readonly z: number } };
  readonly clock: SimClock;
  readonly needs: Needs;
  readonly coinsMinor: number;
  readonly game: GameApi;
}

export function MendVisit({
  at,
  clock,
  needs,
  coinsMinor,
  game,
}: MendVisitProps): React.JSX.Element {
  const stay = useMend((s) => s.stay);
  const join = useMend((s) => s.join);
  const lieDown = useMend((s) => s.lieDown);
  const pay = useMend((s) => s.pay);
  const tick = useMend((s) => s.tick);
  const toast = useToasts((s) => s.push);
  const [spot, setSpot] = useState<Spot>(null);
  const [open, setOpen] = useState(false);
  const [said, setSaid] = useState<string | null>(null);

  const now = simMinute(clock);
  /* Who is on the desk is the rota's answer at this hour (Lane 22). */
  const rotaStep = Math.floor(rotaMinute(clock) / AT_WORK.auditStepMinutes);
  const onDuty = useMemo(
    () => whoIsOn(MEND_WORKPLACE_ID, clockAtRotaMinute(rotaStep * AT_WORK.auditStepMinutes)),
    [rotaStep],
  );
  const deskName =
    onDuty.find((line) => line.postId === 'front-desk')?.name ?? MEND_STAFF.nurse.name;
  /*
   * Day one, minute nought is the store's untouched clock before the flat
   * has started its own (`localGame.ts`, `startClock`). Read as a time, it
   * would pull a saved stay back to the dawn of the world and then hand the
   * whole wait back at once when the real clock arrives.
   */
  const started = clock.day !== 1 || clock.minuteOfDay !== 0;
  const stage: StayStage | null = stay === null || !started ? null : stayStage(stay, now);

  /* Where the raccoon is, eight times a second, as the counters do it. */
  useEffect(() => {
    const poll = (): void => {
      const here = nearest(at.current.x, at.current.z);
      setSpot((previous) => (previous === here ? previous : here));
    };
    poll();
    const timer = window.setInterval(poll, POLL_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [at]);

  /* Walking away from the desk puts the sheet away. */
  useEffect(() => {
    if (spot !== 'desk') setOpen(false);
  }, [spot]);

  /*
   * The clock moved. A bed held too long goes to the next name; a stay that
   * changed stage says so out loud; time in the bed is handed to the flat,
   * which works out what it put back.
   */
  const lastStage = useRef<StayStage | null>(stage);
  const lastMinute = useRef<number | null>(started ? now : null);
  useEffect(() => {
    if (!started) return;
    /* The minutes in the bed are the stay's as it was: the tick may be the one that ends it. */
    const lay = useMend.getState().stay;
    const lapsed = tick(now);
    if (lapsed !== null) toast(MEND_COPY.lostBed, 'warning');
    const current = useMend.getState().stay;
    const next = current === null ? null : stayStage(current, now);
    if (next !== lastStage.current) {
      if (next === 'called') {
        playSound('callChime');
        toast(MEND_COPY.called, 'success');
      } else if (next === 'discharged') {
        toast(MEND_COPY.done, 'success');
      }
      lastStage.current = next;
    }
    if (
      lay !== null &&
      lay.bedAt !== null &&
      lastMinute.current !== null &&
      now > lastMinute.current
    ) {
      game.mendTreat(lay, lastMinute.current, now);
    }
    lastMinute.current = now;
  }, [now, started, tick, toast, game]);

  /*
   * Out with the bill open, by the door, by Go or by train: the phone keeps
   * a line saying where it is. Only a real leaving counts, not a redraw.
   */
  useEffect(
    () => () => {
      const gone =
        usePlace.getState().place !== HOSPITAL || useTrainRide.getState().riding !== null;
      const owes = openBill(useMend.getState().stay, simMinute(useGameStore.getState().clock)) > 0;
      if (gone && owes) useNotices.getState().add('message', MEND_COPY.billWaits, Date.now());
    },
    [],
  );

  return (
    <>
      {stay !== null && stage !== 'paid' && stage !== null ? (
        <StayChip stay={stay} stage={stage} now={now} />
      ) : null}

      {spot === 'desk' && !open ? (
        <PromptPill
          icon={<HeartPulse size={20} strokeWidth={2.6} aria-hidden />}
          label={MEND_COPY.deskPrompt}
          note={deskName}
          testId="mend-desk-prompt"
          onPress={() => {
            setSaid(null);
            setOpen(true);
          }}
        />
      ) : null}

      {spot === 'bed' && stage === 'called' ? (
        <PromptPill
          icon={<BedDouble size={20} strokeWidth={2.6} aria-hidden />}
          label={MEND_COPY.lieDown}
          note="Bed one"
          testId="mend-bed-prompt"
          onPress={() => {
            const done = lieDown(now);
            if (done.ok) playSound('bed');
            toast(done.line, done.ok ? 'info' : 'warning');
          }}
        />
      ) : null}

      <Sheet
        open={open}
        title={MEND_COPY.deskTitle}
        onClose={() => {
          setOpen(false);
        }}
        testId="mend-desk"
      >
        <DeskBody
          deskName={deskName}
          onDuty={onDuty}
          stay={stay}
          stage={stage}
          now={now}
          needs={needs}
          coinsMinor={coinsMinor}
          said={said}
          onJoin={(tierId) => {
            const done = join(tierId, clock, needs);
            setSaid(done.line);
            if (done.ok) toast(done.line, 'info');
          }}
          onPay={() => {
            const done = pay(now, clock);
            if ('paidMinor' in done) {
              /* Only now, with the wallet's answer in hand, does the till ring. */
              if (done.paidMinor > 0) playSound('till');
              if (done.medicine !== null) game.mendDose(done.medicine.id);
              const line = paidLine(done.paidMinor, done.coveredMinor);
              setSaid(line);
              toast(line, 'success');
            } else {
              setSaid(done.line);
            }
          }}
        />
      </Sheet>
    </>
  );
}

/** The chip along the top while a stay is under way: where it is, and how long. */
function StayChip({
  stay,
  stage,
  now,
}: {
  readonly stay: MendStay;
  readonly stage: StayStage;
  readonly now: number;
}): React.JSX.Element {
  const left = stayMinutesLeft(stay, now);
  const progress = stayProgress(stay, now);
  const kicker = stage === 'paid' ? '' : MEND_COPY.kicker[stage];
  /*
   * The time rides with the kicker and the sentence may take two lines, so
   * neither is ever cut mid-word on a 390 pixel screen (Lane 9's review).
   */
  const time =
    stage === 'waiting' ? `About ${left} min` : stage === 'treating' ? `${left} min left` : null;
  const line =
    stage === 'waiting'
      ? MEND_COPY.waiting
      : stage === 'called'
        ? MEND_COPY.called
        : stage === 'treating'
          ? MEND_COPY.treating
          : MEND_COPY.done;
  return (
    <div className={styles.chip} data-testid="mend-stay" data-stage={stage} role="status">
      <span className={styles.ring} style={{ ['--p' as string]: String(progress) }} aria-hidden>
        <HeartPulse size={16} strokeWidth={2.6} />
      </span>
      <span className={styles.chipText}>
        <span className={styles.kicker}>
          {kicker}
          {time === null ? null : <span className={styles.time}>{time}</span>}
        </span>
        <span className={styles.chipLine}>{line}</span>
      </span>
    </div>
  );
}

interface DeskBodyProps {
  /** Who is on the desk this hour, from the rota. */
  readonly deskName: string;
  /** Everybody on at the Mend this hour, for the "who's on" list. */
  readonly onDuty: readonly OnDuty[];
  readonly stay: MendStay | null;
  readonly stage: StayStage | null;
  readonly now: number;
  readonly needs: Needs;
  readonly coinsMinor: number;
  readonly said: string | null;
  readonly onJoin: (tierId: string) => void;
  readonly onPay: () => void;
}

function DeskBody({
  deskName,
  onDuty,
  stay,
  stage,
  now,
  needs,
  coinsMinor,
  said,
  onJoin,
  onPay,
}: DeskBodyProps): React.JSX.Element {
  const health = Math.round(hudMeters(needs).health);
  const greeting = useMemo(() => {
    const lines = MEND_STAFF.nurse.lines.greeting;
    return lines[now % lines.length] ?? lines[0];
  }, [now]);
  const openStay = stay !== null && stage !== 'paid';

  return (
    <div className={styles.desk}>
      <div className={styles.keeper}>
        <span className={styles.face}>
          <Portrait characterId="nurse" size="fill" label={deskName} />
        </span>
        <div className={styles.who}>
          <p className={styles.name}>{deskName}</p>
          <p className={styles.said} data-testid="mend-said">
            {said ?? greeting}
          </p>
        </div>
        <CoinChip amountMinor={coinsMinor} label={t('money.purse.yours')} testId="mend-purse" />
      </div>

      <OnDutyList lines={onDuty} testId="mend-on-duty" />

      <p className={styles.health} data-testid="mend-health">
        {MEND_COPY.health} {health} of 100
        {health >= MEND.treatment.wellAbove ? '. Nothing to treat.' : '.'}
      </p>

      {openStay && stay !== null ? (
        <Bill
          stay={stay}
          title={stage === 'discharged' ? MEND_COPY.bill.title : MEND_COPY.quote}
          coinsMinor={stage === 'discharged' ? coinsMinor : null}
        />
      ) : null}

      {openStay && stage === 'discharged' ? (
        <Button
          variant="primary"
          size="m"
          block
          icon={<Receipt size={18} strokeWidth={2.6} aria-hidden />}
          onClick={onPay}
          testId="mend-pay"
        >
          {`${MEND_COPY.payBill}: ${formatCoinsFull(
            stay === null ? 0 : splitBill(stayBillTotal(stay.bill), coinsMinor).paidMinor,
          )}`}
        </Button>
      ) : null}

      {openStay && stage !== 'discharged' ? (
        <p className={styles.note} data-testid="mend-status">
          {stage === 'waiting'
            ? MEND_COPY.waiting
            : stage === 'called'
              ? MEND_COPY.called
              : MEND_COPY.treating}
        </p>
      ) : null}

      {/* Paid and on the way out: nothing more to sell at the desk. */}
      {openStay || stage === 'paid' ? null : (
        <ul className={styles.tiers}>
          {MEND.tiers.map((tier) => {
            const priced = quoteStay(tier.id, needs, coinsMinor);
            const total = priced?.totalMinor ?? 0;
            const short = total > coinsMinor;
            return (
              <li key={tier.id} className={styles.tier} data-testid={`mend-tier-${tier.id}`}>
                <div className={styles.tierHead}>
                  <span className={styles.tierName}>{tier.label}</span>
                  <span className={styles.tierWait}>
                    {tier.waitMinutes.min} to {tier.waitMinutes.max} min
                  </span>
                </div>
                <p className={styles.tierLine}>{tier.line}</p>
                {priced === null ? null : (
                  <ul className={styles.lines}>
                    {priced.bill.map((line) => (
                      <li key={line.id} className={styles.line}>
                        <span>{line.label}</span>
                        <span>{formatCoinsFull(line.amountMinor)}</span>
                      </li>
                    ))}
                    <li className={styles.total}>
                      <span>{MEND_COPY.bill.total}</span>
                      <span>{formatCoinsFull(total)}</span>
                    </li>
                  </ul>
                )}
                <Button
                  variant={tier.priceMinor > 0 ? 'primary' : 'secondary'}
                  size="m"
                  block
                  disabled={short}
                  onClick={() => {
                    onJoin(tier.id);
                  }}
                  testId={`mend-join-${tier.id}`}
                >
                  {short ? 'Not enough coins' : MEND_COPY.join}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Every line of a stay's bill and its total, exactly as the desk wrote it. */
function Bill({
  stay,
  title,
  coinsMinor,
}: {
  readonly stay: MendStay;
  readonly title: string;
  /** His purse when it is time to pay, so a short one shows who pays what. */
  readonly coinsMinor: number | null;
}): React.JSX.Element {
  const total = stayBillTotal(stay.bill);
  const split = splitBill(total, coinsMinor ?? total);
  return (
    <div className={styles.bill} data-testid="mend-bill">
      <p className={styles.billTitle}>{title}</p>
      <ul className={styles.lines}>
        {stay.bill.map((line) => (
          <li key={line.id} className={styles.line}>
            <span>{line.label}</span>
            <span>{formatCoinsFull(line.amountMinor)}</span>
          </li>
        ))}
        <li className={styles.total}>
          <span>{MEND_COPY.bill.total}</span>
          <span data-testid="mend-bill-total">{formatCoinsFull(total)}</span>
        </li>
        {split.coveredMinor === 0 ? null : (
          <>
            <li className={styles.line} data-testid="mend-bill-yours">
              <span>{MEND_COPY.bill.paid}</span>
              <span>{formatCoinsFull(split.paidMinor)}</span>
            </li>
            <li className={styles.line} data-testid="mend-bill-flat">
              <span>{MEND_COPY.bill.covered}</span>
              <span>{formatCoinsFull(split.coveredMinor)}</span>
            </li>
          </>
        )}
      </ul>
      {/* Whose money, before the player confirms (Lane 9's R-19). */}
      {split.coveredMinor > 0 ? null : (
        <p className={styles.payer} data-testid="mend-bill-payer">
          {t('money.paidFrom.yours')}
        </p>
      )}
    </div>
  );
}
