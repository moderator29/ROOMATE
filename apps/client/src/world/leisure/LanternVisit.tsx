/**
 * Staying at the Lantern, on screen: the desk, the key card, the roof bar
 * and the bed in room 904.
 *
 * The flow is a real hotel's (`docs/design/HOTELS.md` §6). Walk up to the
 * desk and Opal quotes the room and the nights, every line of it; check in
 * and the purse falls by exactly that, and only then is the card cut. The
 * key chip along the top says which room and floor. Upstairs the card opens
 * 904 and nothing else. On the roof the bar pours from a priced menu. In
 * the room the bed takes the raccoon for the night, and the night puts his
 * energy back.
 *
 * Every rule is in `packages/sim/src/stay`, every number in
 * `packages/content/src/leisure/stay.ts`; this polls where the raccoon is
 * and sends intents.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { BedDouble, ConciergeBell, GlassWater, KeyRound } from 'lucide-react';
import {
  LANTERN_COPY,
  LANTERN_IDS,
  LANTERN_LOBBY,
  LANTERN_ROOF,
  LANTERN_ROOM_904,
  LANTERN_STAFF,
  STAY,
  THE_LANTERN,
  formatCoinsFull,
  interiorAt,
  type RoomTypeDef,
} from '@roomate/content';
import { barOpen, liveStayAt, quoteRoom, type SimClock } from '@roomate/sim';
import { Button, CoinChip, Sheet, tap } from '../../ui/index.ts';
import { useToasts } from '../../state/toasts.ts';
import { useStay } from '../../state/stay.ts';
import { playSound } from '../../audio/bus.ts';
import type { GameApi } from '../../game/types.ts';
import promptStyles from '../venue/prompt.module.css';
import styles from './lantern.module.css';

const REACH = 1.6;
const POLL_MS = 125;

type Spot = 'desk' | 'bar' | 'bed' | null;

function standAt(place: string, objectId: string): { x: number; z: number } | null {
  return interiorAt(place)?.objects.find((o) => o.id === objectId)?.interactAt ?? null;
}

const DESK = standAt(LANTERN_LOBBY, LANTERN_IDS.desk);
const BAR = standAt(LANTERN_ROOF, LANTERN_IDS.bar);
const BED = standAt(LANTERN_ROOM_904, LANTERN_IDS.bed);

function nearest(place: string, x: number, z: number): Spot {
  const near = (at: { x: number; z: number } | null): boolean =>
    at !== null && Math.hypot(at.x - x, at.z - z) <= REACH;
  if (place === LANTERN_LOBBY && near(DESK)) return 'desk';
  if (place === LANTERN_ROOF && near(BAR)) return 'bar';
  if (place === LANTERN_ROOM_904 && near(BED)) return 'bed';
  return null;
}

const RECEPTIONIST = LANTERN_STAFF.find((member) => member.id === 'lantern-receptionist-a');
const BARTENDER = LANTERN_STAFF.find((member) => member.id === 'lantern-bartender');

/** A fresh id for one press, so a double tap is one purchase. */
function pressId(prefix: string): string {
  return `${prefix}-${String(Date.now())}-${String(Math.floor(performance.now()))}`;
}

export interface LanternVisitProps {
  readonly place: string;
  readonly at: { readonly current: { readonly x: number; readonly z: number } };
  readonly clock: SimClock;
  readonly coinsMinor: number;
  readonly game: GameApi;
}

export function LanternVisit({
  place,
  at,
  clock,
  coinsMinor,
  game,
}: LanternVisitProps): React.JSX.Element {
  const stays = useStay((s) => s.stays);
  const asleep = useStay((s) => s.asleep);
  const setAsleep = useStay((s) => s.setAsleep);
  const checkIn = useStay((s) => s.checkIn);
  const order = useStay((s) => s.order);
  const toast = useToasts((s) => s.push);
  const [spot, setSpot] = useState<Spot>(null);
  const [open, setOpen] = useState<'desk' | 'bar' | null>(null);
  const [said, setSaid] = useState<string | null>(null);

  const when = { day: clock.day, minuteOfDay: clock.minuteOfDay };
  const live = useMemo(
    () => liveStayAt(stays, THE_LANTERN.id, { day: clock.day, minuteOfDay: clock.minuteOfDay }),
    [stays, clock.day, clock.minuteOfDay],
  );

  useEffect(() => {
    const poll = (): void => {
      const here = nearest(place, at.current.x, at.current.z);
      setSpot((previous) => (previous === here ? previous : here));
    };
    poll();
    const timer = window.setInterval(poll, POLL_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [at, place]);

  /* Walking away closes the sheet; leaving the room gets him out of bed. */
  useEffect(() => {
    if (spot === null) setOpen(null);
  }, [spot]);
  useEffect(() => {
    if (place !== LANTERN_ROOM_904 && asleep) setAsleep(false);
  }, [place, asleep, setAsleep]);

  /* A night in the bed: every sim minute asleep puts energy back. */
  const lastMinute = useRef<number | null>(null);
  useEffect(() => {
    const now = clock.day * 1440 + clock.minuteOfDay;
    const last = lastMinute.current;
    lastMinute.current = now;
    if (!asleep || last === null || now <= last) return;
    const minutes = Math.min(120, now - last);
    game.awayNeeds({
      energy: STAY.bedEnergyPerMinute * minutes,
      sanity: STAY.bedSanityPerMinute * minutes,
    });
  }, [asleep, clock.day, clock.minuteOfDay, game]);

  return (
    <>
      {live !== null ? (
        <div className={styles.chip} data-testid="lantern-key" role="status">
          <span className={styles.chipIcon} aria-hidden>
            <KeyRound size={18} strokeWidth={2.4} />
          </span>
          <span className={styles.chipText}>
            <span className={styles.kicker}>{LANTERN_COPY.keyKicker}</span>
            <span className={styles.chipLine}>
              {`${LANTERN_COPY.keyChip} ${live.roomNumber}, floor 9`}
            </span>
          </span>
        </div>
      ) : null}

      {spot === 'desk' && open === null ? (
        <Prompt
          testId="lantern-desk-prompt"
          icon={<ConciergeBell size={20} strokeWidth={2.4} aria-hidden />}
          label={LANTERN_COPY.deskPrompt}
          note={RECEPTIONIST?.name ?? ''}
          onPress={() => {
            setSaid(null);
            setOpen('desk');
          }}
        />
      ) : null}

      {spot === 'bar' && open === null ? (
        <Prompt
          testId="lantern-bar-prompt"
          icon={<GlassWater size={20} strokeWidth={2.4} aria-hidden />}
          label={LANTERN_COPY.barPrompt}
          note={BARTENDER?.name ?? ''}
          onPress={() => {
            setSaid(null);
            setOpen('bar');
          }}
        />
      ) : null}

      {spot === 'bed' ? (
        <Prompt
          testId="lantern-bed-prompt"
          icon={<BedDouble size={20} strokeWidth={2.4} aria-hidden />}
          label={asleep ? LANTERN_COPY.getUp : LANTERN_COPY.sleep}
          note="Room 904"
          onPress={() => {
            if (!asleep) {
              playSound('bed');
              toast(LANTERN_COPY.sleeping, 'info');
            }
            setAsleep(!asleep);
          }}
        />
      ) : null}

      <Sheet
        open={open === 'desk'}
        title={LANTERN_COPY.deskTitle}
        onClose={() => {
          setOpen(null);
        }}
        testId="lantern-desk"
      >
        <DeskBody
          clock={clock}
          coinsMinor={coinsMinor}
          said={said}
          staying={live !== null}
          onCheckIn={(roomType, nights) => {
            const done = checkIn(roomType, nights, when, pressId('stay'));
            if (!done.ok) {
              setSaid(done.reason);
              return;
            }
            /* The encoder beeps only once the purse has moved. */
            if (!done.repeat) playSound('till');
            setSaid(LANTERN_COPY.checkedIn);
            toast(LANTERN_COPY.checkedIn, 'success');
          }}
        />
      </Sheet>

      <Sheet
        open={open === 'bar'}
        title={LANTERN_COPY.barTitle}
        onClose={() => {
          setOpen(null);
        }}
        testId="lantern-bar"
      >
        <BarBody
          clock={clock}
          coinsMinor={coinsMinor}
          said={said}
          onOrder={(itemId) => {
            const done = order(itemId, when, pressId('bar'));
            if (!done.ok) {
              setSaid(done.reason);
              return;
            }
            if (!done.repeat) {
              playSound('till');
              game.awayNeeds(done.item.needDeltas);
            }
            setSaid(`${done.item.name}. ${LANTERN_COPY.served}`);
          }}
        />
      </Sheet>
    </>
  );
}

function Prompt({
  testId,
  icon,
  label,
  note,
  onPress,
}: {
  readonly testId: string;
  readonly icon: React.ReactNode;
  readonly label: string;
  readonly note: string;
  readonly onPress: () => void;
}): React.JSX.Element {
  return (
    <button
      type="button"
      className={promptStyles.prompt}
      data-testid={testId}
      onClick={() => {
        tap();
        onPress();
      }}
    >
      <span className={promptStyles.icon}>{icon}</span>
      <span className={promptStyles.text}>
        <span>{label}</span>
        {note === '' ? null : <span className={promptStyles.note}>{note}</span>}
      </span>
    </button>
  );
}

function DeskBody({
  clock,
  coinsMinor,
  said,
  staying,
  onCheckIn,
}: {
  readonly clock: SimClock;
  readonly coinsMinor: number;
  readonly said: string | null;
  readonly staying: boolean;
  readonly onCheckIn: (roomType: string, nights: number) => void;
}): React.JSX.Element {
  const [nights, setNights] = useState(1);
  const greeting = useMemo(() => {
    const lines = LANTERN_COPY.greeting;
    return lines[clock.day % lines.length] ?? lines[0];
  }, [clock.day]);
  return (
    <div className={styles.sheet}>
      <div className={styles.keeper}>
        <div className={styles.who}>
          <p className={styles.name}>{RECEPTIONIST?.name}</p>
          <p className={styles.said} data-testid="lantern-said">
            {said ?? greeting}
          </p>
        </div>
        <CoinChip amountMinor={coinsMinor} testId="lantern-purse" />
      </div>

      {staying ? null : (
        <div className={styles.nights} role="group" aria-label={LANTERN_COPY.nights}>
          <span className={styles.nightsLabel}>{LANTERN_COPY.nights}</span>
          {Array.from({ length: STAY.maxNights }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              className={styles.night}
              aria-pressed={n === nights}
              data-testid={`lantern-nights-${String(n)}`}
              onClick={() => {
                tap();
                setNights(n);
              }}
            >
              {n}
            </button>
          ))}
        </div>
      )}

      <ul className={styles.rooms}>
        {THE_LANTERN.rooms.map((room) => (
          <RoomCard
            key={room.id}
            room={room}
            nights={nights}
            clock={clock}
            coinsMinor={coinsMinor}
            staying={staying}
            onCheckIn={onCheckIn}
          />
        ))}
      </ul>
    </div>
  );
}

function RoomCard({
  room,
  nights,
  clock,
  coinsMinor,
  staying,
  onCheckIn,
}: {
  readonly room: RoomTypeDef;
  readonly nights: number;
  readonly clock: SimClock;
  readonly coinsMinor: number;
  readonly staying: boolean;
  readonly onCheckIn: (roomType: string, nights: number) => void;
}): React.JSX.Element {
  const priced = quoteRoom(THE_LANTERN.id, room.id, nights, clock);
  const total = priced.ok ? priced.quote.totalMinor : 0;
  const short = total > coinsMinor;
  return (
    <li className={styles.room} data-testid={`lantern-room-${room.id}`}>
      <div className={styles.roomHead}>
        <span className={styles.roomName}>{room.name}</span>
        <span className={styles.roomPrice}>{`${formatCoinsFull(room.nightMinor)} a night`}</span>
      </div>
      <p className={styles.roomLine}>{room.shutLine ?? room.line}</p>
      {priced.ok ? (
        <ul className={styles.lines}>
          <li className={styles.line}>
            <span>{`${String(nights)} × ${formatCoinsFull(priced.quote.nightMinor)}`}</span>
            <span>{formatCoinsFull(priced.quote.roomsMinor)}</span>
          </li>
          {priced.quote.earlyMinor > 0 ? (
            <li className={styles.line}>
              <span>{LANTERN_COPY.earlyFee}</span>
              <span>{formatCoinsFull(priced.quote.earlyMinor)}</span>
            </li>
          ) : null}
          <li className={styles.total}>
            <span>{LANTERN_COPY.total}</span>
            <span data-testid={`lantern-total-${room.id}`}>{formatCoinsFull(total)}</span>
          </li>
        </ul>
      ) : null}
      {priced.ok && !staying ? (
        <Button
          variant="primary"
          size="m"
          block
          disabled={short}
          onClick={() => {
            onCheckIn(room.id, nights);
          }}
          testId={`lantern-checkin-${room.id}`}
        >
          {short ? LANTERN_COPY.short : LANTERN_COPY.checkIn}
        </Button>
      ) : null}
    </li>
  );
}

function BarBody({
  clock,
  coinsMinor,
  said,
  onOrder,
}: {
  readonly clock: SimClock;
  readonly coinsMinor: number;
  readonly said: string | null;
  readonly onOrder: (itemId: string) => void;
}): React.JSX.Element {
  const pouring = barOpen(clock.minuteOfDay);
  return (
    <div className={styles.sheet}>
      <div className={styles.keeper}>
        <div className={styles.who}>
          <p className={styles.name}>{BARTENDER?.name}</p>
          <p className={styles.said} data-testid="lantern-bar-said">
            {said ?? (pouring ? LANTERN_COPY.barGreeting : LANTERN_COPY.barClosed)}
          </p>
        </div>
        <CoinChip amountMinor={coinsMinor} testId="lantern-bar-purse" />
      </div>
      <ul className={styles.menu}>
        {THE_LANTERN.bar.map((item) => {
          const short = item.priceMinor > coinsMinor;
          return (
            <li key={item.id} className={styles.menuRow}>
              <span className={styles.menuName}>{item.name}</span>
              <Button
                variant="secondary"
                size="s"
                disabled={!pouring || short}
                onClick={() => {
                  onOrder(item.id);
                }}
                testId={`lantern-order-${item.id}`}
              >
                {formatCoinsFull(item.priceMinor)}
              </Button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
