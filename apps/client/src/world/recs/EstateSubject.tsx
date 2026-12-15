/** Kingswell on the review stage: the gate, the guard, the barrier and the clubhouse (W-12). */

import { useCallback, useMemo, useRef, useState } from 'react';
import { BLUE_HOUR, formatCoinsFull, type FacilityId } from '@roomate/content';
import {
  blueHourAt,
  bookSlot,
  guardPost,
  openWallet,
  requestEntry,
  type Booking,
  type GateLogEntry,
  type Wallet,
} from '@roomate/sim';
import '../../styles/tokens.css';
import { DuskLight } from './DuskLight.tsx';
import { EstatePanel } from './EstatePanel.tsx';
import { GateView } from './GateView.tsx';
import { PartsView } from './kit/PartsView.tsx';
import { LightSlots } from './LightSlots.tsx';
import { buildEstate } from './make/estate.ts';
import { PoolView } from './PoolView.tsx';
import { ReviewStage } from './ReviewStage.tsx';
import { StageRaccoon } from './StageRaccoon.tsx';
import { tierOf } from './StreetSubject.tsx';
import type { StageQuery, StageSubject } from './stageTypes.ts';

/** The player on this page: a visitor the Boss and the Gardener are expecting. */
const PLAYER = 'scrapper';
const OPENING_MINOR = 12_000;

export function EstateSubject({ query }: { readonly query: StageQuery }): React.JSX.Element {
  const built = useMemo(() => buildEstate(), []);
  const subject = useMemo<StageSubject>(
    () => ({ door: built.door, interior: built.interior, blockers: built.blockers }),
    [built],
  );
  const night = blueHourAt(query.hours, BLUE_HOUR).lamps;
  const day = Number(query.raw.get('day') ?? '5');
  const clock = useMemo(
    () => ({ day, minuteOfDay: Math.round(query.hours * 60) }),
    [day, query.hours],
  );

  const [log, setLog] = useState<readonly GateLogEntry[]>([]);
  const [said, setSaid] = useState<{ line: string; admitted: boolean } | null>(null);
  const [wallet, setWallet] = useState<Wallet>(() => openWallet(PLAYER, OPENING_MINOR));
  const [bookings, setBookings] = useState<readonly Booking[]>([]);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const logRef = useRef(log);
  logRef.current = log;

  const onAsk = useCallback(
    (house: string): void => {
      const answer = requestEntry(built.estate, PLAYER, house, clock, logRef.current);
      setLog(answer.log);
      setSaid({ line: answer.line, admitted: answer.admitted });
    },
    [built.estate, clock],
  );

  const onBook = useCallback(
    (facility: FacilityId, hour: number): void => {
      const result = bookSlot(built.estate, bookings, wallet, facility, day, hour, clock);
      if (!result.ok) {
        setNotice({ text: result.reason, ok: false });
        return;
      }
      /* Only now, with the debit done, is the booking said to exist. */
      setWallet(result.wallet);
      setBookings(result.bookings);
      const name =
        built.estate.facilities.find((one) => one.id === facility)?.name ?? 'The clubhouse';
      setNotice({
        text:
          result.booking.paidMinor === 0
            ? `${name}, ${hour}:00. Booked, no charge.`
            : `${name}, ${hour}:00. Booked. Paid ${formatCoinsFull(result.booking.paidMinor)}.`,
        ok: true,
      });
    },
    [built.estate, bookings, wallet, day, clock],
  );

  const admitted = said?.admitted === true || query.raw.get('barrier') === 'up';
  const post = guardPost(built.estate, query.hours);
  const gate = built.gate;
  /* Where the guard is, by his post: at the window, out by the arm, walking the wall, or at his tea. */
  const guard =
    post === 'barrier'
      ? { x: gate.x - 1.4, z: gate.z + 2.2, facing: 250 }
      : post === 'patrol'
        ? { x: gate.x - 2.6, z: gate.z + 13, facing: 200 }
        : post === 'tea'
          ? { x: gate.x - 2.6, z: gate.z + 6.4, facing: 20 }
          : { x: built.ask.x - 0.2, z: built.ask.z + 1.5, facing: 200 };

  return (
    <div
      style={{ position: 'relative', height: '100%' }}
      data-admitted={admitted}
      data-testid="estate-stage"
    >
      <ReviewStage
        query={query}
        subject={subject}
        light={<DuskLight hours={query.hours} bare={query.voidProbe} />}
      >
        <PartsView parts={built.parts} night={night} />
        <GateView gate={gate} barrier={admitted ? 1 : 0} night={night} />
        <PoolView pool={built.pool} night={night} />
        <LightSlots slots={built.lights} tier={tierOf(query)} night={night} />
        {query.raw.get('people') === 'off' ? null : (
          <>
            <StageRaccoon
              characterId="caretaker"
              x={guard.x}
              y={0.14}
              z={guard.z}
              facing={guard.facing}
            />
            <StageRaccoon
              characterId="freeloader"
              x={built.ask.x - 1.2}
              y={0.02}
              z={built.ask.z - 0.6}
              facing={20}
            />
            <StageRaccoon
              characterId="gymbro"
              x={built.club.spots.court.x}
              y={0.14}
              z={built.club.spots.court.z}
              facing={180}
            />
            <StageRaccoon
              characterId="boss"
              x={built.club.spots.board.x}
              y={0.14}
              z={built.club.spots.board.z}
              facing={90}
            />
            <StageRaccoon
              characterId="cook"
              x={built.club.spots.pool.x}
              y={0.14}
              z={built.club.spots.pool.z}
              facing={10}
            />
          </>
        )}
      </ReviewStage>
      {query.raw.get('panel') === 'off' ? null : (
        <EstatePanel
          estate={built.estate}
          day={day}
          hour={query.hours}
          wallet={wallet}
          bookings={bookings}
          log={log}
          said={said}
          notice={notice}
          onAsk={onAsk}
          onBook={onBook}
        />
      )}
    </div>
  );
}
