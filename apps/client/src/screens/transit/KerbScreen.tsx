/**
 * the Kerb: stand outside, pick somewhere, pick how, and pay what you agreed.
 *
 * Three ways out of the Row and one rule over all of them: the fare on the
 * card is the fare the Jar loses. The quote is made in
 * `packages/sim/src/transit/fare.ts` from the route data and the sim clock,
 * shown here before anything is agreed, and handed back to the simulation
 * unchanged when the player gets in. Nothing on this screen works out a
 * price, and walking is always there, free, for anybody the other two
 * refuse.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  HOME_KERB,
  LOOP_ROUTE,
  formatCoinsFull,
  formatPercent,
  tt,
  vehicleKind,
  type ServiceId,
  type VehicleKindId,
} from '@roomate/content';
import {
  clockAt,
  journeyMinutes,
  waitMinutes,
  waitPlaybackSeconds,
  type FareQuote,
  type TransitRefusal,
} from '@roomate/sim';
import { playMoment } from '../../audio/index.ts';
import { Button, Sheet, tap } from '../../ui/index.ts';
import { KerbCar } from '../../world/transit/KerbCar.tsx';
import { useProfile } from '../../state/profile.ts';
import { useJarClock, useJarInStep } from '../../state/jar.ts';
import { useRouter } from '../../state/router.ts';
import { ScreenSheet } from '../../shell/ScreenSheet.tsx';
import { LifeLayout } from '../lifekit/LifeLayout.tsx';
import { LifeSection } from '../lifekit/LifeSection.tsx';
import { Bus, Car, Clock3, Footprints } from '../lifekit/icons.ts';
import { Coins } from '../parts/Coins.tsx';
import {
  destinationsFrom,
  kerbMinute,
  kerbName,
  loopStopsBetween,
  offersFor,
  type Offer,
} from './rides.ts';
import { JarDrop } from './JarDrop.tsx';
import { phaseOf, useKerb, type KerbPhase } from './useKerb.ts';
import styles from './KerbScreen.module.css';

const ICON = 20;
const STROKE = 2.4;

/** How often the wait and the ride are counted down, in milliseconds. */
const TICK_MS = 100;

const SERVICE_ICON: Readonly<Record<ServiceId, React.JSX.Element>> = {
  walk: <Footprints size={ICON} strokeWidth={STROKE} />,
  flag: <Car size={ICON} strokeWidth={STROKE} />,
  loop: <Bus size={ICON} strokeWidth={STROKE} />,
};

const SERVICE_LABEL: Readonly<Record<ServiceId, string>> = {
  walk: tt('kerb.walk.label'),
  flag: tt('kerb.flag.label'),
  loop: tt('kerb.loop.label'),
};

const REFUSAL_LINE: Readonly<Record<TransitRefusal, string>> = {
  short: tt('kerb.refuse.short'),
  hours: tt('kerb.refuse.hours'),
  loopHours: tt('kerb.refuse.loopHours'),
  near: tt('kerb.refuse.near'),
  nowhere: tt('kerb.refuse.nowhere'),
  here: tt('kerb.refuse.here'),
  none: tt('kerb.refuse.none'),
};

/** The vehicle that turns up for each paid service. Walking brings none. */
function vehicleFor(service: ServiceId): { readonly id: VehicleKindId; readonly colour: string } {
  const kind = vehicleKind(service === 'loop' ? 'coach' : 'flagcar');
  return { id: kind.id, colour: kind.colours[0] ?? '#3f6f8f' };
}

function lineFor(offer: Offer): string {
  if (offer.quote === null) return offer.refusal === null ? '' : REFUSAL_LINE[offer.refusal];
  if (offer.service === 'walk') {
    return offer.quote.rideMinutes === 1
      ? tt('kerb.walk.line.one')
      : tt('kerb.walk.line', { minutes: offer.quote.rideMinutes });
  }
  if (offer.service === 'flag')
    return tt('kerb.flag.line', { wait: Math.round(waitMinutes(offer.quote)) });
  return tt('kerb.loop.line', { headway: LOOP_ROUTE.headwayMinutes });
}

export function KerbScreen(): React.JSX.Element {
  useJarInStep();
  const back = useRouter((s) => s.back);
  const go = useRouter((s) => s.go);
  const clock = useJarClock();
  const at = { day: clock.day, minuteOfDay: kerbMinute(clock.minuteOfDay, clock.day) };
  const coinsMinor = useProfile((s) => s.coinsMinor);

  const atId = useKerb((s) => s.atId);
  const destinationId = useKerb((s) => s.destinationId);
  const quote = useKerb((s) => s.quote);
  const ride = useKerb((s) => s.ride);
  const refusal = useKerb((s) => s.refusal);
  const choose = useKerb((s) => s.choose);
  const offerQuote = useKerb((s) => s.offer);
  const refuse = useKerb((s) => s.refuse);
  const agree = useKerb((s) => s.agree);
  const tick = useKerb((s) => s.tick);
  const board = useKerb((s) => s.board);
  const skip = useKerb((s) => s.skip);
  const giveUp = useKerb((s) => s.giveUp);
  const land = useKerb((s) => s.land);

  const [sheetOpen, setSheetOpen] = useState(false);
  const progress = useRef(0);
  const waysHeading = useRef<HTMLHeadingElement | null>(null);

  const destinations = useMemo(() => destinationsFrom(atId), [atId]);
  const offers = useMemo(
    () => (destinationId === null ? [] : offersFor(atId, destinationId, at.minuteOfDay)),
    [atId, destinationId, at.minuteOfDay],
  );

  /* Nine kerbs push the ways below the fold on a phone, so picking one
     brings the ways to the player rather than asking them to go looking. */
  useEffect(() => {
    if (destinationId === null) return;
    waysHeading.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [destinationId]);

  const phase = phaseOf({ quote, ride });
  const riding = ride !== null;
  const arriving = ride === null ? null : vehicleFor(ride.quote.service);

  /* The wait and the ride are counted down here: the simulation holds no
     timer of its own, and this is the only place real seconds enter it. */
  useEffect(() => {
    if (ride === null) return undefined;
    if (ride.phase === 'boarding' || ride.phase === 'arrived') return undefined;
    const timer = window.setInterval(() => {
      tick(TICK_MS / 1000);
    }, TICK_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [ride, tick]);

  useEffect(
    () => () => {
      useKerb.getState().leave();
    },
    [],
  );

  /* How far along the arriving vehicle is, for the view of it pulling in. */
  if (ride !== null && ride.phase === 'waiting') {
    progress.current = 1 - ride.secondsLeft / Math.max(0.1, waitPlaybackSeconds(ride.quote));
  } else if (ride !== null) {
    progress.current = 1;
  }

  const open = (madeQuote: FareQuote | null, reason: TransitRefusal | null): void => {
    if (madeQuote === null) {
      refuse(reason ?? 'none');
      setSheetOpen(true);
      return;
    }
    offerQuote(madeQuote, coinsMinor);
    setSheetOpen(true);
  };

  const close = (): void => {
    setSheetOpen(false);
    if (ride !== null && (ride.phase === 'waiting' || ride.phase === 'boarding')) giveUp();
  };

  const takeIt = (): void => {
    if (quote === null) return;
    if (quote.service === 'walk') {
      /* Walking needs no vehicle and no fare: it starts the moment it is
         chosen, and the ride plays out the minutes on foot. Nothing to
         hear either — the journey has its own feet and its own street. */
      agree();
      board(noteFor(quote, destinationId), at);
      return;
    }
    agree();
  };

  /*
   * A door, both ways. The sound is the vehicle rather than the button: it
   * plays as he gets in and as he gets out, which is the only part of a
   * ride across the district a player is in the room for.
   */
  const getIn = (): void => {
    board(noteFor(quote, destinationId), at);
    playMoment('cab-boarded');
  };

  const stepOff = (): void => {
    land();
    playMoment('cab-left');
    setSheetOpen(false);
  };

  const title = tt('kerb.title');
  const here = tt('kerb.here', { place: kerbName(atId) });
  const destinationName = destinationId === null ? '' : kerbName(destinationId);

  return (
    <ScreenSheet
      title={title}
      onBack={() => {
        back();
      }}
      size="wide"
      testId="kerb-screen"
    >
      <LifeLayout
        side="end"
        summary={
          <>
            <div data-testid="kerb-here">
              <p className={styles.here}>{here}</p>
              <p className={styles.note}>{tt('kerb.note')}</p>
            </div>
            {destinationId === null ? (
              <p className={styles.note} data-testid="kerb-pick-first">
                {tt('kerb.refuse.none')}
              </p>
            ) : (
              <>
                <h2 className={styles.heading} ref={waysHeading}>
                  {tt('kerb.how.heading')}
                </h2>
                <ul className={styles.ways}>
                  {offers.map((offer) => (
                    <li key={offer.service}>
                      <button
                        type="button"
                        className={styles.way}
                        /* A way that cannot be taken is still pressable: tapping
                     it is how the player is told why, and what to do. */
                        disabled={riding}
                        data-testid={`kerb-way-${offer.service}`}
                        onClick={() => {
                          open(offer.quote, offer.refusal);
                        }}
                      >
                        <span className={styles.wayIcon} aria-hidden="true">
                          {SERVICE_ICON[offer.service]}
                        </span>
                        <span className={styles.wayText}>
                          <span className={styles.wayName}>{SERVICE_LABEL[offer.service]}</span>
                          <span className={styles.wayLine}>{lineFor(offer)}</span>
                        </span>
                        <span className={styles.wayFare} data-testid={`kerb-fare-${offer.service}`}>
                          {offer.quote === null ? (
                            ''
                          ) : offer.quote.fareMinor === 0 ? (
                            tt('kerb.quote.free')
                          ) : (
                            <Coins amountMinor={offer.quote.fareMinor} exact size="row" />
                          )}
                        </span>
                      </button>
                      {offer.service === 'loop' && offer.departures.length > 0 ? (
                        <p className={styles.timetable} data-testid="kerb-timetable">
                          <Clock3 size={14} strokeWidth={STROKE} aria-hidden="true" />
                          <span>{tt('kerb.loop.timetable')}</span>
                          <span className={styles.times}>
                            {offer.departures.map((departure) => (
                              <span key={departure.minuteOfDay} className={styles.time}>
                                {clockAt(departure.minuteOfDay)}
                              </span>
                            ))}
                          </span>
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        }
      >
        <LifeSection title={tt('kerb.where.heading')}>
          <ul className={styles.places}>
            {destinations.map((place) => (
              <li key={place.id}>
                <button
                  type="button"
                  className={styles.place}
                  aria-pressed={place.id === destinationId}
                  data-chosen={place.id === destinationId ? 'yes' : 'no'}
                  data-testid={`kerb-to-${place.id}`}
                  disabled={riding}
                  onClick={() => {
                    choose(place.id);
                  }}
                >
                  <span className={styles.placeName}>{place.name}</span>
                  <span className={styles.placeLine}>{place.line}</span>
                </button>
              </li>
            ))}
          </ul>
        </LifeSection>
        <LifeSection title={tt('kerb.own.heading')}>
          <button
            type="button"
            className={styles.place}
            data-testid="kerb-yard"
            disabled={riding}
            onClick={() => {
              tap();
              go('forecourt');
            }}
          >
            <span className={styles.placeName}>{tt('yard.title')}</span>
            <span className={styles.placeLine}>{tt('kerb.own.line')}</span>
          </button>
        </LifeSection>
      </LifeLayout>

      <Sheet
        open={sheetOpen}
        title={sheetTitle(phase, destinationName)}
        onClose={close}
        testId="kerb-sheet"
      >
        {/* One Jar for the whole sheet, mounted once: the count-down has to
            survive the step from standing at the kerb to sitting in the car,
            because that step is the moment the coins leave. */}
        {quote !== null && quote.fareMinor > 0 ? (
          <JarDrop balanceMinor={coinsMinor} testId="kerb-jar" />
        ) : null}

        {refusal !== null && quote === null ? (
          <div className={styles.sheetBody}>
            <p className={styles.refusal} role="alert" data-testid="kerb-refusal">
              {REFUSAL_LINE[refusal]}
            </p>
            <Button block variant="secondary" onClick={close} testId="kerb-refusal-close">
              {tt('kerb.quote.cancel')}
            </Button>
          </div>
        ) : null}

        {quote !== null && ride === null ? (
          <div className={styles.sheetBody}>
            <div className={styles.fare} data-testid="kerb-quote-fare">
              {quote.fareMinor === 0 ? (
                <span className={styles.free}>{tt('kerb.quote.free')}</span>
              ) : (
                <Coins amountMinor={quote.fareMinor} exact size="hero" />
              )}
            </div>
            <p className={styles.quoteLine} data-testid="kerb-quote-way">
              {Math.round(journeyMinutes(quote)) === 1
                ? tt('kerb.quote.distance.one', { metres: quote.distanceM })
                : tt('kerb.quote.distance', {
                    metres: quote.distanceM,
                    minutes: Math.round(journeyMinutes(quote)),
                  })}
            </p>
            <p className={styles.quoteLine} data-testid="kerb-quote-band">
              {quote.factorBp === 10_000
                ? tt('kerb.quote.plain')
                : tt('kerb.quote.band', {
                    band: quote.bandLabel,
                    factor: formatPercent(quote.factorBp / 100),
                  })}
            </p>
            {quote.service === 'loop' && destinationId !== null ? (
              <p className={styles.quoteLine}>
                {loopStopsBetween(atId, destinationId) === 1
                  ? tt('kerb.loop.stops.one')
                  : tt('kerb.loop.stops', { count: loopStopsBetween(atId, destinationId) })}
              </p>
            ) : null}
            <p className={styles.quoteLine} data-testid="kerb-quote-after">
              {quote.fareMinor === 0
                ? tt('kerb.arrived.walked')
                : tt('kerb.quote.after', {
                    left: formatCoinsFull(coinsMinor - quote.fareMinor),
                  })}
            </p>
            <p className={styles.agreed}>{tt('kerb.quote.agreed')}</p>
            <Button block size="l" onClick={takeIt} feedback="confirm" testId="kerb-agree">
              {quote.service === 'loop' ? tt('kerb.quote.confirmLoop') : tt('kerb.quote.confirm')}
            </Button>
            <Button block variant="ghost" onClick={close} testId="kerb-cancel">
              {tt('kerb.quote.cancel')}
            </Button>
          </div>
        ) : null}

        {ride !== null && ride.phase === 'waiting' ? (
          <div className={styles.sheetBody}>
            <div className={styles.view}>
              <KerbCar
                kindId={arriving?.id ?? 'flagcar'}
                colour={arriving?.colour ?? '#3f6f8f'}
                progressRef={progress}
                testId="kerb-car"
              />
            </div>
            <p className={styles.waiting} data-testid="kerb-waiting">
              {waitLine(ride.quote.service, Math.max(0, Math.ceil(ride.secondsLeft)))}
            </p>
            <Button block variant="ghost" onClick={close} testId="kerb-giveup">
              {tt('kerb.wait.cancel')}
            </Button>
          </div>
        ) : null}

        {ride !== null && ride.phase === 'boarding' ? (
          <div className={styles.sheetBody}>
            <div className={styles.view}>
              <KerbCar
                kindId={arriving?.id ?? 'flagcar'}
                colour={arriving?.colour ?? '#3f6f8f'}
                progressRef={progress}
              />
            </div>
            <p className={styles.waiting} data-testid="kerb-here-now">
              {tt('kerb.board.line', { fare: formatCoinsFull(ride.quote.fareMinor) })}
            </p>
            <Button block size="l" onClick={getIn} feedback="confirm" testId="kerb-board">
              {tt('kerb.board.action')}
            </Button>
            <Button block variant="ghost" onClick={close} testId="kerb-giveup-late">
              {tt('kerb.wait.cancel')}
            </Button>
          </div>
        ) : null}

        {ride !== null && ride.phase === 'riding' ? (
          <div className={styles.sheetBody}>
            {ride.quote.service === 'walk' ? null : (
              <div className={styles.view}>
                <KerbCar
                  kindId={arriving?.id ?? 'flagcar'}
                  colour={arriving?.colour ?? '#3f6f8f'}
                  progressRef={progress}
                  travelling
                  testId="kerb-moving"
                />
              </div>
            )}
            <p className={styles.waiting} data-testid="kerb-riding">
              {tt('kerb.ride.line', { fare: formatCoinsFull(ride.paidMinor) })}
            </p>
            <Button block variant="secondary" onClick={skip} testId="kerb-skip">
              {tt('kerb.ride.skip')}
            </Button>
          </div>
        ) : null}

        {ride !== null && ride.phase === 'arrived' ? (
          <div className={styles.sheetBody}>
            <p className={styles.arrived} data-testid="kerb-arrived">
              {ride.paidMinor === 0
                ? tt('kerb.arrived.walked')
                : tt('kerb.arrived.line', {
                    fare: formatCoinsFull(ride.paidMinor),
                    left: formatCoinsFull(coinsMinor),
                  })}
            </p>
            <Button block size="l" onClick={stepOff} feedback="confirm" testId="kerb-stay">
              {tt('kerb.arrived.done')}
            </Button>
          </div>
        ) : null}
      </Sheet>
    </ScreenSheet>
  );
}

/** The countdown, with a second that is not "1 seconds". */
function waitLine(service: ServiceId, seconds: number): string {
  const loop = service === 'loop';
  if (seconds === 1) return tt(loop ? 'kerb.wait.loop.one' : 'kerb.wait.flag.one');
  return tt(loop ? 'kerb.wait.loop' : 'kerb.wait.flag', { seconds });
}

/** What the Trail calls this fare. Words from the copy table, never a price. */
function noteFor(quote: FareQuote | null, destinationId: string | null): string {
  const service = SERVICE_LABEL[quote?.service ?? 'walk'];
  const place = destinationId === null ? HOME_KERB.name : kerbName(destinationId);
  return tt('kerb.ledger', { service, place });
}

function sheetTitle(phase: KerbPhase, place: string): string {
  switch (phase) {
    case 'waiting':
      return tt('kerb.wait.heading');
    case 'boarding':
      return tt('kerb.board.heading');
    case 'riding':
      return tt('kerb.ride.heading', { place });
    case 'arrived':
      return tt('kerb.arrived.heading', { place });
    default:
      return tt('kerb.quote.heading');
  }
}
