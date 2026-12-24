/**
 * Go: every way out of here, and every place in town, behind one key.
 *
 * The ways out used to be a panel standing on the right edge of the room,
 * three rows deep, whether or not the player was anywhere near a door. The
 * founder's ruling is that nothing sits over the middle and that panels go
 * away once the player has acted, so the panel became a key in the bottom-
 * right action bar and a side sheet behind it:
 *
 *   WAYS OUT      the doors, stairs and lift within reach, and the block
 *   AROUND TOWN   home, the street, the square and every open building,
 *                 read off the place graph, each with its cheapest way
 *
 * One tap on a row goes: a door is crossed, a destination is travelled to
 * with the cheapest way that runs, and the sheet closes behind the player.
 * The key lights up while a door is in reach, so a player standing at one
 * knows the way out is a tap away without a panel saying so.
 *
 * It knows no rules: the portals in reach are handed to it, taking one is
 * the caller's job, and a journey is the travel store's.
 */

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  DoorClosed,
  DoorOpen,
  Footprints,
  House,
  MoveVertical,
  Navigation,
  Signpost,
  Store,
  Trees,
} from '../ui/icons/index.ts';
import {
  BLOCK_COPY,
  formatCoins,
  t,
  type InteriorObjectDef,
  type PortalDef,
  TRAIN_RIDE,
  thresholdOf,
} from '@roomate/content';
import { placeId } from '@roomate/world';
import { HotKey, Sheet } from '../ui/index.ts';
import { cx } from '../ui/cx.ts';
import { BlockView } from '../world/building/BlockView.tsx';
import { WORLD } from '../world/place/arrive.ts';
import { noteAdds } from '../world/place/PortalPrompt.tsx';
import { usePlace } from '../world/place/placeStore.ts';
import type { PortalInReach } from '../world/place/usePortals.ts';
import { useTravel } from '../map/travelStore.ts';
import { targetFor } from '../map/travelWorld.ts';
import { fetchPlace } from '../game/aheadOfHim.ts';
import { fetchDoorPictures } from '../threshold/fetchPictures.ts';
import { useGameStore } from '../game/store.ts';
import { useMinute } from '../game/steady.ts';
import { StoryChip, useStoryRun } from '../story/index.ts';
import { useProfile } from '../state/profile.ts';
import { useToasts } from '../state/toasts.ts';
import { goPlaces, type GoKind, type GoPlace } from './go/goPlaces.ts';
import { useOnFoot } from './go/onFoot.ts';
import { mapMinute } from '../map/format.ts';
import { playerPoint } from '../map/registry.ts';
import { useJarClock } from '../state/jar.ts';
import { ridesTheTrain, useTrainRide } from '../state/trainRide.ts';
import styles from './wayOut.module.css';

const ICON_PROPS = { size: 20, 'aria-hidden': true } as const;

const PORTAL_ICON = {
  door: <DoorOpen {...ICON_PROPS} />,
  street: <DoorOpen {...ICON_PROPS} />,
  stair: <Footprints {...ICON_PROPS} />,
  lift: <MoveVertical {...ICON_PROPS} />,
} as const;

const PLACE_ICON: Readonly<Record<GoKind, React.JSX.Element>> = {
  home: <House {...ICON_PROPS} />,
  street: <Signpost {...ICON_PROPS} />,
  square: <Trees {...ICON_PROPS} />,
  building: <Store {...ICON_PROPS} />,
};

/** At most this many ways out at once: a stair and a lift together is three. */
const MOST = 3;

/** As many rows of the town as are on the screen when the sheet comes up. */
const PICTURED_ROWS = 6;

/** Asks for the picture of the way in to where a row leads. */
function fetchWayIn(to: string, from: string): void {
  const target = targetFor(to);
  if (target !== null) fetchDoorPictures([thresholdOf(target.place, from, to)]);
}

/** The longest one real frame may spend of a journey, in seconds. */
const LONGEST_FRAME_S = 0.25;

export interface WayOutProps {
  /** Where the player is standing. */
  readonly place: string;
  /** The ways out within reach, nearest first. */
  readonly portals: readonly PortalInReach[];
  /** What the player bought and put down, for the block view's cutaway. */
  readonly extras?: readonly InteriorObjectDef[];
  /** True inside Number 14, where the whole building can be looked at. */
  readonly block?: boolean;
  /** Takes a way out. False when the door said no: the sheet stays, with the reason. */
  readonly onTake: (portal: PortalDef) => boolean;
}

/** The name of a place, off the same world graph the map and the title read. */
function nameOf(place: string | null): string | null {
  if (place === null) return null;
  return WORLD.nodes.get(placeId(...place.split('/')))?.name ?? null;
}

/**
 * The second line of a door's row: what is on the other side. The portal's
 * own note where it adds something, otherwise the name of where it leads.
 */
function underOf(portal: PortalDef): string | null {
  if (portal.to === null) return null;
  if (portal.note !== undefined && noteAdds(portal.label, portal.note)) return portal.note;
  const name = nameOf(portal.to);
  return name === null || !noteAdds(portal.label, name) ? null : name;
}

/** "Walk, 4 min, free": what getting there costs, before the tap. The map's numbers. */
function wayLine(place: GoPlace): string {
  const { label, minutes, fareMinor } = place.way;
  const at = { mode: label, minutes: String(Math.max(1, Math.round(minutes))) };
  return fareMinor === 0
    ? t('map.way.free', at)
    : t('map.way.fare', { ...at, coins: formatCoins(fareMinor) });
}

/**
 * Spends the playback of a journey this sheet started, one frame at a time,
 * and puts the arrival card away once it lands: the arrival is the room
 * itself, so there is nothing for a card to say.
 */
function useOwnJourney(mine: boolean, landed: () => void): void {
  const travelling = useTravel((s) => s.journey?.phase === 'travelling');
  const arrived = useTravel((s) => s.arrival !== null);

  /* On the train, the carriage's own frames spend the journey (`state/trainRide.ts`). */
  const onTrain = useTrainRide((s) => s.riding !== null);
  useEffect(() => {
    if (!travelling || !mine || onTrain) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function step(now: number) {
      useTravel.getState().tick(Math.min(LONGEST_FRAME_S, (now - last) / 1000));
      last = now;
      frame = requestAnimationFrame(step);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [travelling, mine, onTrain]);

  useEffect(() => {
    if (!arrived || !mine) return;
    useTravel.getState().acknowledge();
    landed();
  }, [arrived, mine, landed]);

  /* Gone from the screen halfway, there is nobody left to play it: it is over, and his day goes on. */
  const ours = useRef(false);
  ours.current = mine;
  useEffect(
    () => () => {
      if (ours.current && useTrainRide.getState().riding === null) useTravel.getState().settle();
    },
    [],
  );
}

/**
 * A door that says no while the sheet is away says it out loud: a friend who
 * is not in answers after the knock, and by then he stands on the step.
 */
function useSaidOutLoud(sheetOpen: boolean): void {
  const refused = usePlace((s) => s.refused);
  const open = useRef(sheetOpen);
  open.current = sheetOpen;
  useEffect(() => {
    if (refused === null || open.current) return;
    useToasts.getState().push(refused.line, 'warning');
  }, [refused]);
}

export function WayOut({
  place,
  portals,
  extras,
  block = false,
  onTake,
}: WayOutProps): React.JSX.Element {
  const crossing = usePlace((s) => s.crossing);
  const refused = usePlace((s) => s.refused);
  const journey = useTravel((s) => s.journey);
  const refusal = useTravel((s) => s.refusal);
  const coinsMinor = useProfile((s) => s.coinsMinor);
  const landing = usePlace((s) => s.landing);
  const ahead = useTravel((s) => s.ahead);
  const clock = useMinute();
  const at = useJarClock();
  const [open, setOpen] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  /** The door asked last, for its answer to stand under its own row. */
  const [asked, setAsked] = useState<string | null>(null);
  useSaidOutLoud(open);
  /** The destination of a journey this sheet started, while it runs. */
  const [trip, setTrip] = useState<GoPlace | null>(null);
  const landed = useCallback(() => {
    setTrip(null);
  }, []);
  useOwnJourney(trip !== null, landed);

  const shown = portals.slice(0, MOST);
  const here = nameOf(place);
  const towns = useMemo(() => {
    if (!open) return [];
    const minuteOfDay = mapMinute(clock);
    return goPlaces({
      place,
      point: playerPoint(place, landing),
      minute: clock.day * 1440 + minuteOfDay,
      minuteOfDay,
      balanceMinor: coinsMinor,
      hunger: useGameStore.getState().needs.hunger,
    });
  }, [open, place, landing, clock, coinsMinor]);
  /* The ways in he is most likely to choose, while he reads the list: the picture is what he sees first. */
  useEffect(() => {
    for (const town of towns.slice(0, PICTURED_ROWS)) fetchWayIn(town.id, place);
  }, [towns, place]);
  const travelling = journey?.phase === 'travelling';
  const onTrainNow = useTrainRide((s) => s.riding !== null);
  const run = useStoryRun();
  const busy = crossing !== null || travelling;

  const close = (): void => {
    setOpen(false);
    usePlace.getState().clearRefusal();
    useTravel.getState().clearRefusal();
  };

  const travel = (to: GoPlace): void => {
    const store = useTravel.getState();
    // A journey taken on the map and never looked at again is over.
    if (store.journey?.phase === 'arrived') store.acknowledge();
    store.departOn(
      {
        to: to.id,
        modeId: to.way.kind,
        coins: to.way.fareMinor,
        minutes: to.way.minutes,
        distanceM: to.way.metres,
      },
      t('nav.paid.note', { way: to.way.label, place: to.name }),
      at,
      to.way.route,
    );
    if (useTravel.getState().journey === null) {
      // Refused: the line says why, under the rows, and the sheet stays.
      store.clearDestination();
      return;
    }
    setTrip(to);
    setOpen(false);
    /* A rail way is ridden, not skipped over: the platform, the carriage, the far platform. */
    if (ridesTheTrain(to.way.kind)) {
      useTrainRide
        .getState()
        .begin({ fromName: TRAIN_RIDE.fromStation, toName: to.name, label: to.way.label });
      return;
    }
    store.goAhead();
  };

  /* He has walked out of a front door: the journey is begun here, like every other. */
  const onFoot = useOnFoot((s) => s.leaving);
  useEffect(() => {
    if (onFoot === null) return;
    useOnFoot.getState().away();
    travel(onFoot);
  });

  return (
    <>
      {/*
       * On the way: the journey told as beats, beside the key.
       *
       * This was a bar with the destination's name over it. The founder's
       * note of 10 December is that the wait should be the content, so the
       * bar is now the stretch the raccoon is actually on, with one line
       * about it. The slot and its place on the edge are unchanged.
       */}
      {trip !== null && run !== null && travelling && !onTrainNow ? (
        <div
          className={styles.trip}
          data-testid="go-trip"
          /* Over the way in he is already standing before. */
          data-ahead={ahead ? 'true' : undefined}
        >
          <StoryChip
            place={trip.name}
            line={run.line}
            index={run.mark.index}
            progress={run.mark.progress}
            total={run.total}
            onSkip={run.skip}
            testId="go-story"
          />
        </div>
      ) : null}

      <div
        className={styles.key}
        data-testid="go-slot"
        data-hud-rest=""
        data-due="errand"
        /* Which ways out are in reach, for the end-to-end specs to wait on. */
        data-ways={shown.map(({ portal }) => portal.id).join(' ')}
      >
        <HotKey
          icon={<Navigation {...ICON_PROPS} />}
          label={t('go.key')}
          onClick={() => {
            usePlace.getState().clearRefusal();
            setOpen(true);
          }}
          busy={busy}
          lit={shown.some(({ portal }) => portal.to !== null)}
          testId="go-key"
        />
      </div>

      <Sheet open={open} title={here ?? t('go.title')} onClose={close} testId="go-sheet" half>
        <nav className={styles.sheet} aria-label={t('wayout.aria')}>
          {shown.length === 0 && !block ? null : (
            <section className={styles.group} data-testid="way-out">
              <h3 className={styles.kicker}>{t('go.out')}</h3>
              {shown.map(({ portal }, index) => {
                const shut = portal.to === null;
                const under = underOf(portal);
                return (
                  <Fragment key={portal.id}>
                    <button
                      type="button"
                      className={cx(styles.row, shut ? styles.shut : undefined)}
                      style={{ animationDelay: `${String(index * 40)}ms` }}
                      disabled={busy}
                      data-testid={`portal-${portal.id}`}
                      onClick={() => {
                        setAsked(portal.id);
                        if (onTake(portal)) setOpen(false);
                      }}
                    >
                      <span
                        className={cx(styles.tile, index === 0 && !shut ? styles.lead : undefined)}
                      >
                        {shut ? <DoorClosed {...ICON_PROPS} /> : PORTAL_ICON[portal.kind]}
                      </span>
                      <span className={styles.text}>
                        <span className={styles.label}>{portal.label}</span>
                        {under === null ? null : <span className={styles.under}>{under}</span>}
                      </span>
                    </button>
                    {/* A shut door answers under the row it belongs to. */}
                    {refused === null || asked !== portal.id ? null : (
                      <p className={styles.refusal} data-testid="portal-refused" role="status">
                        {refused.line}
                      </p>
                    )}
                  </Fragment>
                );
              })}

              {block ? (
                <button
                  type="button"
                  className={styles.row}
                  data-testid="block-open"
                  onClick={() => {
                    setOpen(false);
                    setBlockOpen(true);
                  }}
                >
                  <span className={styles.tile}>
                    <Building2 {...ICON_PROPS} />
                  </span>
                  <span className={styles.text}>
                    <span className={styles.label}>{BLOCK_COPY.title}</span>
                    <span className={styles.under}>{BLOCK_COPY.subtitle}</span>
                  </span>
                </button>
              ) : null}
            </section>
          )}

          <section className={styles.group} data-testid="go-town">
            <h3 className={styles.kicker}>{t('go.town')}</h3>
            {towns.map((town, index) => (
              <button
                key={town.id}
                type="button"
                className={styles.row}
                style={{ animationDelay: `${String((shown.length + index) * 40)}ms` }}
                disabled={busy}
                data-testid={`go-to-${town.id.split('/').at(-1) ?? town.id}`}
                data-kind={town.kind}
                /* A finger down is a tenth of a second's start on the picture and the place. */
                onPointerDown={() => {
                  fetchWayIn(town.id, place);
                  const target = targetFor(town.id);
                  if (target !== null) fetchPlace(target.place);
                }}
                onClick={() => {
                  travel(town);
                }}
              >
                <span className={styles.tile}>{PLACE_ICON[town.kind]}</span>
                <span className={styles.text}>
                  <span className={styles.label}>{town.name}</span>
                  <span className={styles.under}>{wayLine(town)}</span>
                </span>
                {town.why === null ? null : (
                  <span className={styles.why} data-testid="go-why">
                    {t(`go.why.${town.why}`)}
                  </span>
                )}
              </button>
            ))}
            {refusal === null ? null : (
              <p className={styles.refusal} data-testid="go-refused" role="status">
                {refusal}
              </p>
            )}
          </section>
        </nav>
      </Sheet>

      {blockOpen ? (
        <BlockView
          clock={clock}
          here={place}
          {...(extras === undefined ? {} : { extras })}
          onTake={onTake}
          onClose={() => {
            setBlockOpen(false);
          }}
        />
      ) : null}
    </>
  );
}
