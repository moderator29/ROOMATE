/**
 * The city map: the city itself, with everything else kept to its edges.
 *
 * Phone upright first. The map fills the screen; a sheet along the bottom
 * rests at a peek (search and the three nearest places), half or full. Held
 * sideways, and on anything wide, the sheet stands down the side. The city is
 * drawn from the world's own data (`../draw`), lit by the game's hour and
 * weather, and nothing on it is offered that a player cannot reach.
 */

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AIRPORT_DISTRICT,
  SEED_CITY,
  t,
  type CharacterId,
  type PlaceCategory,
  HOME_UNIT,
} from '@roomate/content';
import {
  ancestorOfKind,
  discover,
  simMinutesFor,
  type CityPoint,
  type Measured,
} from '@roomate/sim';
import { useGameStore } from '../../game/store.ts';
import { Button, Icon, IconButton, useGround } from '../../kit/index.ts';
import { useGarage } from '../../state/garage.ts';
import { dayBegun, endWatch, minuteNow, wakeDay, watchFrame } from '../../state/oneClock.ts';
import { useProfile } from '../../state/profile.ts';
import { useRouter } from '../../state/router.ts';
import { holdDismiss } from '../../ui/dismissStack.ts';
import { cx, useReducedMotion } from '../../ui/index.ts';
import { usePlace } from '../../world/place/placeStore.ts';
import { weatherToday } from '../../world/weatherNow.ts';
import { cityDrawing } from '../draw/city.ts';
import { isDark, lightAt, paletteAt } from '../draw/colours.ts';
import type { MapFrame, ScreenPoint } from '../draw/projection.ts';
import { distanceLabel, hoursStep, mapMinute, openingEdges, openingOf } from '../format.ts';
import { openNow, ownCarAt, vehiclesAt, whoIsIn } from '../live.ts';
import { CITY_WITHIN, cityView, closeUpOf, districtRecords, placeSpan } from '../cityView.ts';
import { fitView, viewAt } from '../motion.ts';
import { areaNames, pinPoint, placePins, signposts } from '../pinLayout.ts';
import { isGround } from '../entry.ts';
import { nameOfPerson, peopleFrom, peopleSeen, personOfKey, pointOfPerson } from '../people.ts';
import { openedSince } from '../lifted.ts';
import { REGISTRY, WALK_KPH, cityOf, playerPoint, recordOf } from '../registry.ts';
import { streetsAt, walkBetween } from '../streets.ts';
import { useSavedPlaces } from '../saved.ts';
import { showWay } from '../../story/missions/way.ts';
import { useTravel } from '../travelStore.ts';
import { pointAlong, waysTo } from '../ways.ts';
import { BrowseList, OpenWord, PlaceDisc, type ListTab } from './BrowseList.tsx';
import { SetOffKey, SkyKey } from './clockKeys.tsx';
import { CloudCover } from './CloudCover.tsx';
import { CompassKey } from './CompassKey.tsx';
import { FloatKey, SignpostKey } from './controls.tsx';
import { ArrivalCard, TripCard, WaysList } from './GoPanel.tsx';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  LocateFixed,
  Minus,
  Navigation,
  Plus,
  Search,
  X,
} from './icons.ts';
import { markOf } from './marks.tsx';
import { MapEngine, type Settled } from './mapEngine.ts';
import { MapPins, type Said } from './MapPins.tsx';
import { MapSheet, sheetSizes, type SheetRest } from './MapSheet.tsx';
import { PersonHead } from './PersonHead.tsx';
import { PlaceCard } from './PlaceCard.tsx';
import { useMapGestures } from './useMapGestures.ts';
import styles from './CityMap.module.css';
import { useLeaving } from '../../ui/leaving.ts';

type SheetView = 'list' | 'place' | 'go' | 'person';

/** Room along the top for the keys there, and the side sheet's width. */
const TOP_PX = 64;
const SIDE_PX = 364;
const SIDE_FROM_PX = 900;
/** How long a landmark's word stays up. */
const SAID_MS = 2400;
/** The light moves in steps of this many minutes: enough to see dusk come, cheap enough to paint. */
const LIGHT_STEP = 10;
const STREET_SPAN_M = 150;
const PLACE_SPAN_M = 74;
const PERSON_SPAN_M = 110;
/** Two faces this close would be one face. */
const ASIDE_PX = 38;
/** Two on a phone, with room to say how far and whether it is open; three where there is width. */
const QUICK_PICKS = { phone: 2, wide: 3 } as const;
const QUICK_WIDE_PX = 600;

const OPENING_EDGES = openingEdges(REGISTRY.records);

function useSize(target: React.RefObject<HTMLElement | null>): { width: number; height: number } {
  const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight });
  useEffect(() => {
    const element = target.current;
    if (element === null) return undefined;
    const measure = (): void => {
      setSize({ width: element.clientWidth, height: element.clientHeight });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [target]);
  return size;
}

const isFarHome = ({ record, basis }: Measured): boolean =>
  record.id === HOME_UNIT && basis !== 'street';

/** After a reload the day is still on the disk: it is woken before anything reads the hour. */
export function CityMap(): React.JSX.Element | null {
  const [awake, setAwake] = useState(() => dayBegun());
  useLayoutEffect(() => {
    wakeDay();
    setAwake(true);
  }, []);
  return awake ? <OpenMap /> : null;
}

function OpenMap(): React.JSX.Element {
  const back = useRouter((s) => s.back);
  const go = useRouter((s) => s.go);
  const reduced = useReducedMotion();
  const place = usePlace((s) => s.place);
  const landing = usePlace((s) => s.landing);
  const characterId = useProfile((s) => s.characterId);
  const balanceMinor = useProfile((s) => s.coinsMinor);
  const agents = useGameStore((s) => s.agents);
  const day = useGameStore((s) => s.clock.day);
  /* The map is not drawn again for a minute that changes nothing on it: the clock key counts them. */
  const hoursMinute = useGameStore((s) => hoursStep(OPENING_EDGES, mapMinute(s.clock)));
  const lightStep = useGameStore((s) => Math.floor(mapMinute(s.clock) / LIGHT_STEP) * LIGHT_STEP);
  const begun = useGameStore((s) => dayBegun(s.clock));
  const owned = useGarage((s) => s.garage.vehicles.length);
  const savedIds = useSavedPlaces((s) => s.ids);
  const toggleSaved = useSavedPlaces((s) => s.toggle);
  const journey = useTravel((s) => s.journey);
  const arrival = useTravel((s) => s.arrival);
  const journeyRoute = useTravel((s) => s.route);

  const root = useRef<HTMLDivElement | null>(null);
  const stage = useRef<HTMLDivElement | null>(null);
  const still = useRef<HTMLCanvasElement | null>(null);
  const live = useRef<HTMLCanvasElement | null>(null);
  const shade = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<MapEngine | null>(null);
  const [engine, setEngine] = useState<MapEngine | null>(null);
  const [settled, setSettled] = useState<Settled | null>(null);
  const [opened] = useState(() => openedSince(cityDrawing().districts));

  /* ---------- What the sheet shows ---------- */

  const [view, setView] = useState<SheetView>(journey !== null || arrival !== null ? 'go' : 'list');
  const [selectedId, setSelectedId] = useState<string | null>(useTravel.getState().destination);
  const [rest, setRest] = useState<SheetRest>(view === 'list' ? 'peek' : 'half');
  const [head, setHead] = useState(150);
  const [content, setContent] = useState(Number.POSITIVE_INFINITY);
  const [tab, setTab] = useState<ListTab>('nearby');
  const [filter, setFilter] = useState<PlaceCategory | null>(null);
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const [personId, setPersonId] = useState<CharacterId | null>(null);
  const selected = selectedId === null ? null : recordOf(selectedId);
  const searching = search.trim().length > 0;

  const { width, height } = useSize(root);
  const side = width > height && (width >= SIDE_FROM_PX || height < 560);
  /* On the way and at the door the head says it all: the sheet is that tall and no taller. */
  const bare =
    view === 'go' && selected !== null && (arrival !== null || journey?.phase === 'travelling');
  const sizes = useMemo(
    () => sheetSizes(height, head, bare ? height : TOP_PX, content),
    [height, head, bare, content],
  );
  const frame: MapFrame = useMemo(
    () =>
      side
        ? { width, height, left: SIDE_PX + 24, right: 0, top: 44, bottom: 30 }
        : {
            width,
            height,
            left: 0,
            right: 0,
            top: TOP_PX,
            bottom: rest === 'peek' ? sizes.peek : sizes.half,
          },
    [side, width, height, rest, sizes],
  );
  const frameRef = useRef(frame);
  frameRef.current = frame;

  /* ---------- Where and when ---------- */

  /* What a way costs and when it leaves does turn on the minute. */
  const wayMinute = useGameStore((s) => (view === 'go' ? mapMinute(s.clock) : null));
  const weather = useMemo(() => weatherToday(day), [day]);
  const palette = useMemo(() => paletteAt(lightAt(lightStep, weather.id)), [lightStep, weather.id]);

  const self = agents.find((agent) => agent.id === characterId) ?? null;
  const onStreet = self !== null && place.split('/').length === 3;
  const localX = onStreet ? self.x : landing.x;
  const localZ = onStreet ? self.z : landing.z;
  const player = useMemo(
    () => playerPoint(place, { x: localX, z: localZ }),
    [place, localX, localZ],
  );
  const hereId = useMemo(() => {
    const parts = place.split('/');
    for (let depth = parts.length; depth > 0; depth -= 1) {
      const id = parts.slice(0, depth).join('/');
      if (REGISTRY.byId.has(id) && recordOf(id)?.kind !== 'city') return id;
    }
    return place;
  }, [place]);
  const city = cityOf(place) ?? SEED_CITY;

  /* ---------- The engine ---------- */

  const paletteRef = useRef(palette);
  paletteRef.current = palette;
  const measured = width > 0 && height > 0;
  useEffect(() => {
    if (!measured || still.current === null || live.current === null || shade.current === null)
      return undefined;
    const open = cityView(frameRef.current);
    const made = new MapEngine({
      still: still.current,
      live: live.current,
      edges: shade.current,
      drawing: cityDrawing(),
      within: CITY_WITHIN,
      /* It opens a little closer and lower, over your own street, and rises to the city. */
      view: reduced
        ? open
        : {
            ...open,
            cx: open.cx + (player.x - open.cx) * 0.5,
            cz: open.cz + (player.z - open.cz) * 0.5,
            scale: open.scale * 1.7,
            tilt: open.tilt + 0.22,
          },
      frame: frameRef.current,
      palette: paletteRef.current,
      reduced,
      opened,
      onSettle: setSettled,
    });
    engineRef.current = made;
    setEngine(made);
    made.fly(open, 900);
    return () => {
      made.stop();
      engineRef.current = null;
    };
    // Made once: everything that changes is handed to it below.
  }, [measured, reduced]);

  useEffect(() => {
    engine?.setFrame(frame);
  }, [engine, frame]);
  const firstPalette = useRef(palette);
  useEffect(() => {
    if (firstPalette.current === palette) return;
    firstPalette.current = palette;
    engine?.setPalette(palette);
  }, [engine, palette]);
  const [said, setSaid] = useState<Said | null>(null);
  const onTap = useRef((at: ScreenPoint): void => {
    const now = engineRef.current;
    const under = now?.landmarkUnder(at) ?? null;
    if (now === null || under === null) return;
    const { district, foot } = under;
    now.stir(district.id);
    setSaid({
      district,
      scale: now.current.scale,
      screen: { x: foot.x, width: frameRef.current.width },
      turn: performance.now(),
    });
  });
  useEffect(() => {
    if (said === null) return undefined;
    const done = window.setTimeout(() => {
      setSaid(null);
    }, SAID_MS);
    return () => {
      window.clearTimeout(done);
    };
  }, [said]);
  useMapGestures(stage, engineRef, onTap);
  useWatch(engineRef);
  usePlayback();

  /* ---------- Ways, and the line drawn for them ---------- */

  const ways = useMemo(
    () =>
      selected === null || wayMinute === null
        ? []
        : waysTo(selected, player, day * 1440 + wayMinute, wayMinute, balanceMinor),
    [selected, player, day, wayMinute, balanceMinor],
  );
  const chosen =
    ways.find((way) => way.id === picked && way.available) ??
    ways.find((way) => way.recommended) ??
    null;

  const route = useMemo(() => {
    if (journeyRoute !== null && journey !== null) return journeyRoute;
    if (chosen !== null) return chosen.route;
    if (selected === null || selected.kind === 'district' || selected.id === hereId) return null;
    const way = walkBetween(player, pinPoint(selected));
    return way.basis === 'street' ? way.points : null;
  }, [selected, player, hereId, journeyRoute, journey, chosen]);

  const riding = journey?.phase === 'travelling' ? journey.plan.modeId : null;
  const progress =
    journey === null
      ? null
      : journey.plan.minutes <= 0
        ? 1
        : journey.elapsedMinutes / journey.plan.minutes;
  const traveller =
    journeyRoute === null || progress === null ? null : pointAlong(journeyRoute, progress);

  useEffect(() => {
    engine?.setLive({
      vehicles: (seconds) => vehiclesAt(minuteFor(seconds)),
      route,
      follow: personId === null ? null : () => pointOfPerson(personId),
      movedTo: (key) => {
        const id = personOfKey(key);
        return id === null ? null : pointOfPerson(id);
      },
    });
  }, [engine, route, personId]);

  /* Setting off is a moment: the whole way is framed, then the traveller runs it. */
  const setOff = riding !== null;
  useEffect(() => {
    if (!setOff || engine === null || journeyRoute === null) return;
    setRest('peek');
    /* The long walk home has no line: the two ends of it are framed instead. */
    const seen =
      journeyRoute.length > 1
        ? journeyRoute
        : [player, selected === null ? player : pinPoint(selected)];
    engine.fly(fitView([...seen], frameRef.current, { margin: 56, closest: 3 }), 900);
    // The player stands still while the journey runs; the ends are read as it starts.
  }, [setOff, engine, journeyRoute]);
  const arrivedAt = arrival?.place ?? null;
  useEffect(() => {
    if (arrivedAt !== null) setRest('peek');
  }, [arrivedAt]);

  /* ---------- Lists ---------- */

  const rows: readonly Measured[] = useMemo(() => {
    const all = discover(
      REGISTRY,
      { from: player, city: searching ? null : city, filter, search, limit: searching ? 20 : 40 },
      streetsAt(player),
      WALK_KPH,
    );
    /* Kerbs and stations are on the map and under Transport; the list leads with places to go. */
    if (searching) return all;
    if (tab === 'saved') return all.filter((entry) => savedIds.includes(entry.record.id));
    return filter === 'transport' ? all : all.filter((entry) => entry.record.source === 'place');
  }, [player, city, filter, search, searching, tab, savedIds]);

  const quick = useMemo(
    () =>
      rows
        /* Somewhere to go now: never a door that is shut. */
        .filter(
          ({ record }) =>
            record.stage === 'open' &&
            record.id !== hereId &&
            record.kind !== 'district' &&
            openingOf(record, hoursMinute).tone === 'open',
        )
        /* Away from his own street, the way home comes first. */
        .sort((a, b) => Number(isFarHome(b)) - Number(isFarHome(a)))
        .slice(0, width >= QUICK_WIDE_PX ? QUICK_PICKS.wide : QUICK_PICKS.phone),
    [rows, hereId, width, hoursMinute],
  );

  const near = useMemo(
    () =>
      selected === null || selected.kind === 'district'
        ? []
        : discover(
            REGISTRY,
            { from: pinPoint(selected), city: selected.city, includeUnavailable: false },
            streetsAt(pinPoint(selected)),
            WALK_KPH,
          )
            .filter((entry) => entry.record.id !== selected.id && entry.record.source === 'place')
            .slice(0, 3),
    [selected],
  );
  const measuredSelected: Measured | null = useMemo(() => {
    if (selected === null) return null;
    const way = walkBetween(player, pinPoint(selected));
    return {
      record: selected,
      metres: way.metres,
      walkMinutes: (way.metres / 1000 / WALK_KPH) * 60,
      basis: way.basis,
    };
  }, [selected, player]);

  /* ---------- Pins ---------- */

  const narrowed = view === 'list' && (searching || filter !== null || tab === 'saved');
  const pins = useMemo(() => {
    if (settled === null) return [];
    const wanted = narrowed ? new Set(rows.map((entry) => entry.record.id)) : null;
    return placePins(
      REGISTRY.records,
      settled.view,
      settled.frame,
      settled.level,
      selectedId,
      wanted === null ? null : (record) => wanted.has(record.id),
    );
  }, [settled, selectedId, narrowed, rows]);
  const areas = useMemo(
    () =>
      settled?.level !== 'city' || narrowed
        ? []
        : areaNames(cityDrawing(), settled.view, settled.frame, player),
    [settled, narrowed, player],
  );
  const posts = useMemo(() => {
    if (settled === null) return [];
    const things =
      settled.level === 'city'
        ? districtRecords
            .filter((record) => record.status === 'open')
            .map((record) => ({
              id: record.id,
              name: record.name,
              /* The airport is known by its plane; any other district by the map's own mark. */
              mark: record.place === AIRPORT_DISTRICT ? 'plane' : record.mark,
              at: record.point,
            }))
        : [];
    return signposts(things, settled.view, settled.frame);
  }, [settled]);
  const car = useMemo(() => ownCarAt(owned), [owned]);

  /* ---------- Who is out ---------- */

  const peopleSaid = useGameStore(peopleSeen);
  const people = useMemo(() => peopleFrom(peopleSaid), [peopleSaid]);
  const faces = useMemo(
    () =>
      narrowed
        ? []
        : people.flatMap(({ id }) => {
            const at = pointOfPerson(id);
            if (at === null) return [];
            const near = Math.hypot(at.x - player.x, at.z - player.z) * (settled?.view.scale ?? 1);
            return [{ id, name: nameOfPerson(id), at, aside: near < ASIDE_PX ? ASIDE_PX : 0 }];
          }),
    [people, narrowed, player, settled],
  );
  const person = people.find(({ id }) => id === personId) ?? null;

  /* ---------- What a press does ---------- */

  const pick = useCallback(
    (id: string) => {
      const record = recordOf(id);
      if (record === null) return;
      setSelectedId(id);
      setPicked(null);
      setView('place');
      setRest((now) => (now === 'peek' ? 'half' : now === 'full' ? 'half' : now));
      const next = { ...frameRef.current };
      const framed = side ? next : { ...next, bottom: sizes.half };
      engineRef.current?.fly(
        record.kind === 'district'
          ? fitView(closeUpOf(record.place), framed, { margin: 18, closest: 2.6 })
          : viewAt(pinPoint(record), placeSpan(record.place, PLACE_SPAN_M), framed),
      );
    },
    [side, sizes],
  );

  const gather = useCallback((at: CityPoint) => {
    const now = engineRef.current;
    if (now === null) return;
    now.fly({
      ...viewAt(at, STREET_SPAN_M, frameRef.current),
      scale: now.current.scale * 2.4,
    });
  }, []);

  const meet = useCallback((id: CharacterId) => {
    const at = pointOfPerson(id);
    if (at === null) return;
    setPersonId(id);
    setSelectedId(null);
    setView('person');
    setRest('half');
    engineRef.current?.fly(viewAt(at, PERSON_SPAN_M, frameRef.current));
  }, []);

  const toList = useCallback(() => {
    setView('list');
    setPersonId(null);
    setSelectedId(null);
    setPicked(null);
    setRest('peek');
    useTravel.getState().clearDestination();
  }, []);

  /* He has gone in at his own front door: there is nobody to follow any more. */
  const gone = view === 'person' && person === null;
  useEffect(() => {
    if (gone) toList();
  }, [gone, toList]);

  const stepBack = useCallback(() => {
    if (view === 'go') {
      if (useTravel.getState().journey !== null) return;
      useTravel.getState().clearDestination();
      setPicked(null);
      setView('place');
      return;
    }
    if (view === 'place' || view === 'person') toList();
    else back();
  }, [view, back, toList]);

  /* Escape belongs to the sheet while it is showing a place or a journey. */
  const leaving = useLeaving();
  useEffect(() => {
    if (view === 'list' || leaving) return undefined;
    const release = holdDismiss();
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') stepBack();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      release();
      window.removeEventListener('keydown', onKey);
    };
  }, [view, stepBack, leaving]);

  /* A winter city is snowing whatever the day's roll, as the HUD's clock says. Sleet names itself. */
  const snowing = palette.snowy && weather.id !== 'sleet';
  /* The sheet and the keys turn with the city's lamps, as every sheet of the game does. */
  /* Until the clock has run the map reads the hour a day begins at, and so must its sheet. */
  const ground = useGround(begun ? 'clock-live' : 'day');
  const canGo =
    selected?.stage === 'open' &&
    selected.id !== hereId &&
    /* A district is somewhere to go when a trip puts you down on its own ground. */
    (selected.kind !== 'district' ||
      (ancestorOfKind(place, 'district') !== selected.place && isGround(selected.place)));

  /* ---------- The sheet's own parts ---------- */

  const browseHead = (
    <>
      <label className={styles.search}>
        <Icon icon={Search} size="m" />
        <input
          type="search"
          value={search}
          onFocus={() => {
            setRest('full');
          }}
          onChange={(event) => {
            setSearch(event.target.value);
          }}
          placeholder={t('nav.search')}
          aria-label={t('nav.search')}
          enterKeyHint="search"
          data-testid="map-search"
        />
        {searching ? (
          <IconButton
            icon={X}
            size="s"
            label={t('nav.search.clear')}
            onClick={() => {
              setSearch('');
            }}
          />
        ) : (
          <span className={styles.openCount} data-testid="map-open-count">
            {t('nav.open.count', { count: String(openNow(hoursMinute, city)) })}
          </span>
        )}
      </label>
      {side || rest !== 'peek' ? null : (
        <div className={styles.quick} data-testid="map-quick">
          {quick.map(({ record, metres, basis }) => (
            <Button
              key={record.id}
              variant="quiet"
              onClick={() => {
                pick(record.id);
              }}
              testId={`quick-${record.id}`}
            >
              <span className={styles.quickIn}>
                <PlaceDisc record={record} />
                <span className={styles.quickText}>
                  <span className={styles.quickName}>{record.name}</span>
                  <span className={styles.quickTime}>
                    {distanceLabel(metres, basis, true)} ·{' '}
                    <OpenWord record={record} minuteOfDay={hoursMinute} />
                  </span>
                </span>
              </span>
            </Button>
          ))}
        </div>
      )}
    </>
  );

  const placeHead =
    selected === null || measuredSelected === null ? null : (
      <div className={styles.placeHead}>
        <IconButton
          icon={ArrowLeft}
          label={view === 'go' ? t('nav.back.place') : t('nav.back.list')}
          onClick={stepBack}
          testId={view === 'go' ? 'go-back' : 'panel-back'}
        />
        <div className={styles.placeTitle}>
          <h2 className={styles.title} data-testid="panel-name">
            {selected.name}
          </h2>
          <p className={styles.sub}>
            {view === 'go'
              ? t('nav.from', { place: recordOf(hereId)?.name ?? t('map.here') })
              : selected.stage === 'open' && selected.id !== hereId
                ? `${distanceLabel(measuredSelected.metres, measuredSelected.basis)} · ${openingOf(selected, hoursMinute).text}`
                : selected.id === hereId
                  ? t('map.here')
                  : openingOf(selected, hoursMinute).text}
          </p>
        </div>
        {selected.kind === 'district' || view === 'go' ? null : (
          <IconButton
            icon={savedIds.includes(selected.id) ? BookmarkCheck : Bookmark}
            label={savedIds.includes(selected.id) ? t('nav.unsave') : t('nav.save')}
            pressed={savedIds.includes(selected.id)}
            onClick={() => {
              toggleSaved(selected.id);
            }}
            testId="panel-save"
          />
        )}
      </div>
    );

  let sheetHead: React.ReactNode = view === 'list' ? browseHead : placeHead;
  if (view === 'person' && person !== null)
    sheetHead = <PersonHead person={person} onBack={stepBack} />;
  if (bare && selected !== null && arrival === null) sheetHead = <TripCard record={selected} />;
  if (bare && arrival !== null)
    sheetHead = (
      <ArrivalCard
        arrival={arrival}
        onWalkIn={() => {
          useTravel.getState().acknowledge();
          go('play');
        }}
        onStay={() => {
          useTravel.getState().acknowledge();
          toList();
        }}
      />
    );

  let foot: React.ReactNode;
  /* On his own street the way can be shown him on the ground, and he walks it. */
  const onFoot = canGo && walkBetween(player, pinPoint(selected)).basis === 'street';
  if (view === 'place' && canGo)
    foot = (
      <div className={styles.goKeys}>
        {onFoot ? (
          <Button
            variant="secondary"
            size="l"
            onClick={() => {
              showWay(selected.place);
              go('play');
            }}
            testId="panel-way"
          >
            {t('nav.show.way')}
          </Button>
        ) : null}
        <Button
          variant="primary"
          size="l"
          block
          {...(onFoot ? {} : { icon: Navigation })}
          onClick={() => {
            useTravel.getState().choose(selected.place);
            setView('go');
            setRest('half');
          }}
          testId="panel-go"
        >
          {t('map.go')}
        </Button>
      </div>
    );
  if (view === 'go' && !bare && selected !== null)
    foot = <SetOffKey record={selected} way={chosen} />;

  if (view === 'person' && person !== null && person.is !== 'homeward' && person.place !== hereId)
    foot = (
      <Button
        variant="primary"
        size="l"
        block
        icon={Navigation}
        onClick={() => {
          useTravel.getState().choose(person.place);
          setSelectedId(person.place);
          setPersonId(null);
          setView('go');
        }}
        testId="person-go"
      >
        {t('nav.person.go')}
      </Button>
    );

  const middle = (): void => {
    engineRef.current?.fly(viewAt(player, STREET_SPAN_M, frameRef.current));
  };

  return (
    <div
      ref={root}
      className={cx(styles.root, side && styles.rootSide)}
      style={{ background: palette.tokens.land }}
      {...ground}
      data-testid="map-screen"
      data-level={settled?.level ?? 'city'}
      data-night={isDark(palette.light) ? 'yes' : 'no'}
    >
      <div
        ref={stage}
        className={styles.stage}
        tabIndex={0}
        role="application"
        aria-label={t('tab.map')}
      >
        <canvas ref={still} className={styles.still} aria-hidden="true" />
        <canvas ref={shade} className={styles.live} aria-hidden="true" />
        <canvas ref={live} className={styles.live} aria-hidden="true" />
        <CloudCover palette={palette} />
        <MapPins
          engine={engine}
          areas={areas}
          pins={pins}
          chosen={selectedId}
          you={traveller ?? player}
          characterId={characterId}
          riding={riding}
          said={said}
          people={faces}
          followed={personId}
          onPerson={meet}
          car={settled?.level === 'city' ? null : car}
          onPick={pick}
          onGather={gather}
        />
      </div>

      <div className={styles.top} data-map-ui>
        <FloatKey icon={ArrowLeft} label={t('nav.back.game')} onClick={back} testId="map-back" />
        <SkyKey weather={weather} snowing={snowing} />
      </div>

      {opened.slice(0, 1).map((id) => {
        const district = cityDrawing().districts.find((entry) => entry.id === id);
        return district === undefined ? null : (
          <p key={id} className={styles.news} role="status" data-testid={`opened-${id}`}>
            {t('nav.opened', { name: district.name })}
          </p>
        );
      })}

      <div className={styles.posts} data-map-ui>
        {posts.map((post) => (
          <SignpostKey
            key={post.id}
            icon={markOf(post.mark)}
            name={post.name}
            label={t('nav.edge', { name: post.name })}
            turn={post.turn}
            onClick={() => {
              pick(post.id);
            }}
            testId={`edge-${post.id}`}
          />
        ))}
      </div>

      <div
        className={styles.keys}
        style={side ? undefined : { bottom: (rest === 'peek' ? sizes.peek : sizes.half) + 14 }}
        data-map-ui
      >
        <CompassKey
          onClick={() => {
            engineRef.current?.fly(cityView(frameRef.current));
          }}
        />
        <span className={styles.zoomKeys}>
          <FloatKey
            icon={Plus}
            label={t('nav.zoom.in')}
            onClick={() => {
              engineRef.current?.step(1.7);
            }}
            testId="map-zoom-in"
          />
          <FloatKey
            icon={Minus}
            label={t('nav.zoom.out')}
            onClick={() => {
              engineRef.current?.step(1 / 1.7);
            }}
            testId="map-zoom-out"
          />
        </span>
        <FloatKey icon={LocateFixed} label={t('nav.locate')} onClick={middle} testId="map-locate" />
      </div>

      <MapSheet
        rest={rest}
        onRest={setRest}
        side={side}
        sizes={sizes}
        onHead={setHead}
        onContent={setContent}
        head={sheetHead}
        foot={foot}
      >
        {view === 'list' ? (
          <BrowseList
            tab={tab}
            onTab={setTab}
            filter={filter}
            onFilter={setFilter}
            searching={searching}
            rows={rows}
            minuteOfDay={hoursMinute}
            hereId={hereId}
            onPick={pick}
          />
        ) : null}
        {view === 'person' && person !== null ? (
          <p className={styles.personLine} data-testid="person-line">
            {person.doing}
          </p>
        ) : null}
        {view === 'place' && selected !== null && measuredSelected !== null ? (
          <PlaceCard
            record={selected}
            measured={measuredSelected}
            near={near}
            minuteOfDay={hoursMinute}
            here={selected.id === hereId}
            who={whoIsIn(selected.place, place, agents)}
            palette={palette}
            onPick={pick}
          />
        ) : null}
        {view === 'go' && !bare ? (
          <WaysList ways={ways} chosen={chosen} onChoose={setPicked} />
        ) : null}
      </MapSheet>
    </div>
  );
}

/**
 * The minute the trains are read at. On the way somewhere it is the journey's
 * own; before his first day has begun nothing is spent, and they only show the
 * city going about its business.
 */
function minuteFor(seconds: number): number {
  const { clock } = useGameStore.getState();
  if (!dayBegun(clock)) return clock.day * 1440 + mapMinute(clock) + simMinutesFor(seconds);
  const journey = useTravel.getState().journey;
  return minuteNow() + (journey?.phase === 'travelling' ? journey.elapsedMinutes : 0);
}

/** The day goes on while he looks at the map, and stops with a hidden tab or a journey's own minutes. */
function useWatch(engine: React.RefObject<MapEngine | null>): void {
  useEffect(() => {
    let last = performance.now();
    let frame = requestAnimationFrame(function step(now: number) {
      frame = requestAnimationFrame(step);
      const elapsed = (now - last) / 1000;
      last = now;
      if (engine.current !== null && useTravel.getState().journey?.phase !== 'travelling')
        watchFrame(elapsed);
    });
    return () => {
      cancelAnimationFrame(frame);
      endWatch();
    };
  }, [engine]);
}

/**
 * One frame loop while a journey is in flight, stopped dead in a hidden tab.
 * Leaving the map does not cancel a paid journey: it settles on the way out,
 * and the arrival waits for the next time the map opens.
 */
function usePlayback(): void {
  const travelling = useTravel((s) => s.journey?.phase === 'travelling');
  const tick = useTravel((s) => s.tick);
  useEffect(
    () => () => {
      useTravel.getState().settle();
    },
    [],
  );
  useEffect(() => {
    if (!travelling) return undefined;
    let last = performance.now();
    let frame = requestAnimationFrame(function step(now: number) {
      tick(Math.min(0.25, (now - last) / 1000));
      last = now;
      frame = requestAnimationFrame(step);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [travelling, tick]);
}
