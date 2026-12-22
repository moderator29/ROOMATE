/**
 * The map, as a navigation product: city, district, street and destination
 * levels of one real drawing, a side sheet that finds places (nearby first,
 * search, filters, saved), the place panel, and "Go here".
 *
 * Landscape phone first (844x390, 780x360): the sheet is a side sheet on the
 * left, the controls sit on the right edge inside the thumb's reach, and the
 * middle of the screen is the map. Every number on it comes from the
 * destination registry (`docs/design/MAP.md`). Back is on every view, and
 * Escape on a desktop walks back one step at a time.
 */

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowLeft,
  LocateFixed,
  Minus,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  X,
} from './icons.ts';
import { SEED_CITY, t, type PlaceCategory } from '@roomate/content';
import {
  discover,
  walkRoute,
  type CityPoint,
  type DestinationRecord,
  type Measured,
} from '@roomate/sim';
import { useGameStore } from '../../game/store.ts';
import { holdDismiss } from '../../ui/dismissStack.ts';
import { SheetHandle, cx, useReducedMotion } from '../../ui/index.ts';
import { useProfile } from '../../state/profile.ts';
import { useRouter } from '../../state/router.ts';
import { usePlace } from '../../world/place/placeStore.ts';
import { MARKET_ROW_LAYOUT } from '../../world/marketRowLayout.ts';
import {
  blendCamera,
  boundsAround,
  fitBounds,
  frameAt,
  levelOf,
  panBy,
  zoomAbout,
  type MapBounds,
  type MapCamera,
  type MapLevelId,
  type MapViewport,
} from '../camera.ts';
import { mapMinute } from '../format.ts';
import { REGISTRY, STREETS, WALK_KPH, cityOf, playerPoint, recordOf } from '../registry.ts';
import { useSavedPlaces } from '../saved.ts';
import { useTravel } from '../travelStore.ts';
import { pointAlong } from '../ways.ts';
import { MapChip, MapIconButton } from './controls.tsx';
import { GoPanel } from './GoPanel.tsx';
import { MapDrawing } from './MapDrawing.tsx';
import { MapMarkers } from './MapMarkers.tsx';
import { PlaceList, type ListTab } from './PlaceList.tsx';
import { PlacePanel } from './PlacePanel.tsx';
import { useMapGestures } from './useMapGestures.ts';
import styles from './CityMap.module.css';

type SheetView = 'list' | 'place' | 'go';
/** Where the sheet stands: pulled right up, showing its first rows, or just its head. */
type SheetRest = 'full' | 'low' | 'peek';

const CITY_DISTRICTS = REGISTRY.records.filter(
  (record) => record.kind === 'district' && record.city === SEED_CITY,
);

function districtCorners(record: DestinationRecord): readonly CityPoint[] {
  const size = REGISTRY.places.get(record.place)?.size ?? { width: 0, depth: 0 };
  return [
    { x: record.point.x - size.width / 2, z: record.point.z - size.depth / 2 },
    { x: record.point.x + size.width / 2, z: record.point.z + size.depth / 2 },
  ];
}

const CITY_BOUNDS: MapBounds = boundsAround(CITY_DISTRICTS.flatMap(districtCorners), 40);
const ROW_BOUNDS: MapBounds = MARKET_ROW_LAYOUT.bounds;
/** How far the camera may wander: the city, and a margin round it. */
const PAN_LIMIT: MapBounds = boundsAround(
  [
    { x: CITY_BOUNDS.minX, z: CITY_BOUNDS.minZ },
    { x: CITY_BOUNDS.maxX, z: CITY_BOUNDS.maxZ },
  ],
  300,
);
/** Room round the city for the controls along the top and the district names. */
const CITY_MARGIN_PX = 28;
const CITY_TOP_PX = 48;
const STREET_SPAN_M = 110;
const PLACE_SPAN_M = 46;
const FLY_MS = 420;
/** The sheet's heights, upright. The list rests with three places showing. */
const SHEET_PEEK_PX = 80;
const LIST_LOW_PX = 316;
const PANEL_LOW_SHARE = 0.54;
const SHEET_FULL_SHARE = 0.78;

function sheetHeight(rest: SheetRest, view: SheetView, screen: number): number {
  if (rest === 'peek') return SHEET_PEEK_PX;
  if (rest === 'full') return Math.round(screen * SHEET_FULL_SHARE);
  return view === 'list' ? LIST_LOW_PX : Math.round(screen * PANEL_LOW_SHARE);
}

/**
 * The part of the screen the map shows in. Upright the sheet stands on the
 * bottom edge and takes height; sideways it stands on the left and takes
 * width. Pulled right up it lies over the map, which stays where it was.
 */
function visibleMap(
  size: { readonly width: number; readonly height: number; readonly sheet: number },
  rest: SheetRest,
  view: SheetView,
): MapViewport {
  const { width, height } = size;
  if (height <= width) return { width, height, inset: rest === 'peek' ? 0 : size.sheet + 12 };
  const under = rest === 'full' ? 'low' : rest;
  return { width, height: height - sheetHeight(under, view, height), inset: 0 };
}

const LEVELS: readonly {
  readonly id: Exclude<MapLevelId, 'destination'>;
  readonly label: string;
}[] = [
  { id: 'city', label: t('nav.level.city') },
  { id: 'district', label: t('nav.level.district') },
  { id: 'local', label: t('nav.level.street') },
];

function districtBounds(id: string | null): MapBounds {
  const record = id === null ? null : recordOf(id);
  if (record === null || record.kind !== 'district') return ROW_BOUNDS;
  return record.status === 'open' && record.place === MARKET_ROW_LAYOUT.def.id
    ? ROW_BOUNDS
    : boundsAround(districtCorners(record), 20);
}

export function CityMap(): React.JSX.Element {
  const back = useRouter((s) => s.back);
  const go = useRouter((s) => s.go);
  const reduced = useReducedMotion();
  const place = usePlace((s) => s.place);
  const landing = usePlace((s) => s.landing);
  const characterId = useProfile((s) => s.characterId);
  const self = useGameStore((s) => s.agents.find((agent) => agent.id === characterId) ?? null);
  const clock = useGameStore((s) => s.clock);
  const savedIds = useSavedPlaces((s) => s.ids);
  const toggleSaved = useSavedPlaces((s) => s.toggle);
  const choose = useTravel((s) => s.choose);
  const clearDestination = useTravel((s) => s.clearDestination);
  const journey = useTravel((s) => s.journey);
  const arrival = useTravel((s) => s.arrival);

  const root = useRef<HTMLDivElement | null>(null);
  const sheet = useRef<HTMLElement | null>(null);
  const [size, setSize] = useState({ width: 844, height: 390, sheet: 300 });
  const [rest, setRest] = useState<SheetRest>('low');
  const sheetOpen = rest !== 'peek';
  const [view, setView] = useState<SheetView>(journey !== null || arrival !== null ? 'go' : 'list');
  const viewport = useMemo(() => visibleMap(size, rest, view), [size, rest, view]);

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

  const [camera, setCamera] = useState<MapCamera>(() =>
    place.startsWith(`${MARKET_ROW_LAYOUT.def.id}`)
      ? fitBounds(ROW_BOUNDS, viewport, 24, CITY_TOP_PX)
      : fitBounds(CITY_BOUNDS, viewport, CITY_MARGIN_PX, CITY_TOP_PX),
  );
  const level = levelOf(camera, viewport);

  const [selectedId, setSelectedId] = useState<string | null>(useTravel.getState().destination);
  const [tab, setTab] = useState<ListTab>('nearby');
  const [filter, setFilter] = useState<PlaceCategory | null>(null);
  const [search, setSearch] = useState('');
  const selected = selectedId === null ? null : recordOf(selectedId);

  /* Measure the screen and the sheet; refit on the first real measurement. */
  const fitted = useRef(false);
  const journeyOpen = useRef(view === 'go');
  useEffect(() => {
    const element = root.current;
    if (element === null) return;
    const measure = (): void => {
      const next = {
        width: element.clientWidth,
        height: element.clientHeight,
        sheet: sheet.current?.offsetWidth ?? 300,
      };
      setSize(next);
      if (!fitted.current && next.width > 0) {
        fitted.current = true;
        const vp = visibleMap(next, 'low', journeyOpen.current ? 'go' : 'list');
        setCamera(
          place.startsWith(MARKET_ROW_LAYOUT.def.id)
            ? fitBounds(ROW_BOUNDS, vp, 24, CITY_TOP_PX)
            : fitBounds(CITY_BOUNDS, vp, CITY_MARGIN_PX, CITY_TOP_PX),
        );
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [place]);

  /* Camera flights: eased, interrupted by any gesture, instant with reduced motion. */
  const flight = useRef<number | null>(null);
  const stopFlight = useCallback(() => {
    if (flight.current !== null) cancelAnimationFrame(flight.current);
    flight.current = null;
  }, []);
  const flyTo = useCallback(
    (target: MapCamera) => {
      stopFlight();
      if (reduced) {
        setCamera(target);
        return;
      }
      let from: MapCamera | null = null;
      const start = performance.now();
      const step = (now: number): void => {
        const k = Math.min(1, (now - start) / FLY_MS);
        setCamera((current) => {
          from ??= current;
          return blendCamera(from, target, k);
        });
        flight.current = k < 1 ? requestAnimationFrame(step) : null;
      };
      flight.current = requestAnimationFrame(step);
    },
    [reduced, stopFlight],
  );
  useEffect(() => stopFlight, [stopFlight]);

  /**
   * Move the sheet, or change what is on it. The map shows in more or less of
   * the screen afterwards, so the camera gives way by the same amount and
   * nothing drawn on it jumps. Returns the part it will show in, to fly by.
   */
  const show = useCallback(
    (nextRest: SheetRest, nextView: SheetView): MapViewport => {
      const next = visibleMap(size, nextRest, nextView);
      setRest(nextRest);
      setView(nextView);
      if (next.height !== viewport.height) {
        setCamera((current) => ({
          ...current,
          cz: current.cz + (next.height - viewport.height) / 2 / current.scale,
        }));
      }
      return next;
    },
    [size, viewport],
  );

  useMapGestures(root, {
    pan: (dx, dz) => {
      setCamera((current) => panBy(current, dx, dz, PAN_LIMIT));
    },
    zoom: (factor, at) => {
      setCamera((current) => zoomAbout(current, viewport, factor, at));
    },
    interrupt: stopFlight,
  });

  /* Journeys keep running while the map is open, and settle if it closes. */
  usePlayback();

  const minuteOfDay = mapMinute(clock);
  const city = cityOf(place) ?? SEED_CITY;
  const searching = search.trim().length > 0;

  const rows: readonly Measured[] = useMemo(() => {
    const all = discover(
      REGISTRY,
      { from: player, city: searching ? null : city, filter, search, limit: searching ? 20 : 40 },
      STREETS,
      WALK_KPH,
    );
    // Kerbs and stations are on the map and under Transport; the nearby list
    // leads with places to go, not with the kerb outside the door.
    if (searching) return all;
    if (tab === 'nearby') {
      return filter === 'transport' ? all : all.filter((entry) => entry.record.source === 'place');
    }
    return all.filter((entry) => savedIds.includes(entry.record.id));
  }, [player, city, filter, search, searching, tab, savedIds]);

  const measuredSelected: Measured | null = useMemo(() => {
    if (selected === null) return null;
    const found = discover(
      REGISTRY,
      { from: player, city: null, search: '' },
      STREETS,
      WALK_KPH,
    ).find((entry) => entry.record.id === selected.id);
    if (found !== undefined) return found;
    const route = walkRoute(STREETS, player, selected.door ?? selected.point);
    return {
      record: selected,
      metres: route.metres,
      walkMinutes: (route.metres / 1000 / WALK_KPH) * 60,
      basis: route.basis,
    };
  }, [selected, player]);

  const near: readonly Measured[] = useMemo(() => {
    if (selected === null || selected.kind === 'district') return [];
    return discover(
      REGISTRY,
      { from: selected.door ?? selected.point, city: selected.city, includeUnavailable: false },
      STREETS,
      WALK_KPH,
    )
      .filter((entry) => entry.record.id !== selected.id && entry.record.source === 'place')
      .slice(0, 3);
  }, [selected]);

  /* A journey under way is drawn on the map itself: its line, and the
     player moving along it at the journey's honest pace. */
  const journeyRoute = useTravel((s) => s.route);
  const progress = useTravel((s) =>
    s.journey === null
      ? null
      : s.journey.plan.minutes <= 0
        ? 1
        : s.journey.elapsedMinutes / s.journey.plan.minutes,
  );
  const travelMode = useTravel((s) =>
    s.journey?.phase === 'travelling' ? s.journey.plan.modeId : null,
  );
  const traveller =
    journeyRoute === null || progress === null ? null : pointAlong(journeyRoute, progress);
  const travellingKey = travelMode === null || journeyRoute === null ? null : journeyRoute.length;
  useEffect(() => {
    if (travellingKey === null || journeyRoute === null) return;
    flyTo(fitBounds(boundsAround(journeyRoute, 30), viewport, 24, CITY_TOP_PX));
    // A journey is framed once, when it starts; the player can pan freely after.
  }, [travellingKey]);

  const route = useMemo(() => {
    if (journeyRoute !== null && journey !== null) return journeyRoute;
    if (selected === null || selected.kind === 'district' || selected.id === hereId) return null;
    const way = walkRoute(STREETS, player, selected.door ?? selected.point);
    return way.basis === 'street' ? way.points : null;
  }, [selected, player, hereId, journeyRoute, journey]);

  const pick = useCallback(
    (id: string) => {
      const record = recordOf(id);
      if (record === null) return;
      setSelectedId(id);
      const seen = show('low', 'place');
      if (record.kind === 'district') {
        flyTo(fitBounds(districtBounds(id), seen, 24, CITY_TOP_PX));
      } else {
        flyTo(frameAt(record.door ?? record.point, PLACE_SPAN_M, seen));
      }
    },
    [flyTo, show],
  );

  const toList = useCallback(() => {
    show('low', 'list');
    setSelectedId(null);
    clearDestination();
  }, [clearDestination, show]);

  const stepBack = useCallback(() => {
    if (view === 'go') {
      if (useTravel.getState().journey !== null) return;
      clearDestination();
      show('low', 'place');
      return;
    }
    if (view === 'place') {
      toList();
      return;
    }
    back();
  }, [view, back, clearDestination, show, toList]);

  /* Escape belongs to the sheet while it is showing a place or a journey. */
  useEffect(() => {
    if (view === 'list') return;
    const release = holdDismiss();
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') stepBack();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      release();
      window.removeEventListener('keydown', onKey);
    };
  }, [view, stepBack]);

  const goLevel = (target: Exclude<MapLevelId, 'destination'>): void => {
    if (target === 'city') flyTo(fitBounds(CITY_BOUNDS, viewport, CITY_MARGIN_PX, CITY_TOP_PX));
    else if (target === 'district')
      flyTo(fitBounds(districtBounds(selected?.district ?? null), viewport, 24, CITY_TOP_PX));
    else flyTo(frameAt(selected?.door ?? player, STREET_SPAN_M, viewport));
  };

  const zoomButton = (factor: number): void => {
    const centre = {
      x: viewport.inset + (viewport.width - viewport.inset) / 2,
      z: viewport.height / 2,
    };
    flyTo(zoomAbout(camera, viewport, factor, centre));
  };

  const shownLevel: Exclude<MapLevelId, 'destination'> = level === 'destination' ? 'local' : level;

  return (
    <div
      ref={root}
      className={styles.root}
      style={{ '--sheet-h': `${String(sheetHeight(rest, view, size.height))}px` } as CSSProperties}
      data-testid="map-screen"
      data-level={level}
    >
      <MapDrawing
        camera={camera}
        viewport={viewport}
        level={level}
        selected={selected}
        route={route}
      />
      <MapMarkers
        camera={camera}
        viewport={viewport}
        level={level}
        selectedId={selectedId}
        player={traveller ?? player}
        travelMode={travelMode}
        onPick={pick}
        onGather={(at) => {
          flyTo(zoomAbout(camera, viewport, 2.4, at));
        }}
      />

      <aside
        ref={sheet}
        className={cx(styles.sheet, !sheetOpen && styles.sheetHidden)}
        aria-label={t('tab.map')}
        data-map-ui
        data-testid="map-sheet"
        data-rest={rest}
      >
        <SheetHandle
          onClose={() => {
            show(rest === 'full' ? 'low' : 'peek', view);
          }}
          onOpen={() => {
            show(rest === 'peek' ? 'low' : 'full', view);
          }}
        />
        {view === 'list' ? (
          <>
            <header className={styles.sheetHead}>
              <MapIconButton
                icon={<ArrowLeft size={18} strokeWidth={2.4} />}
                label={t('nav.back.game')}
                onClick={back}
                testId="map-back"
              />
              <label className={styles.search}>
                <Search size={18} strokeWidth={2.2} aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onFocus={() => {
                    show('full', view);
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
                  <span className={styles.searchClear}>
                    <MapIconButton
                      icon={<X size={16} strokeWidth={2.4} />}
                      label={t('nav.search.clear')}
                      onClick={() => {
                        setSearch('');
                      }}
                    />
                  </span>
                ) : null}
              </label>
            </header>
            <PlaceList
              tab={tab}
              onTab={setTab}
              filter={filter}
              onFilter={setFilter}
              searching={searching}
              rows={rows}
              minuteOfDay={minuteOfDay}
              hereId={hereId}
              onPick={pick}
            />
          </>
        ) : null}
        {view === 'place' && selected !== null && measuredSelected !== null ? (
          <PlacePanel
            record={selected}
            measured={measuredSelected}
            near={near}
            minuteOfDay={minuteOfDay}
            here={selected.id === hereId}
            saved={savedIds.includes(selected.id)}
            onBack={toList}
            onSave={() => {
              toggleSaved(selected.id);
            }}
            onPick={pick}
            onGo={() => {
              choose(selected.place);
              show('low', 'go');
            }}
            onOpenArea={() => {
              const seen = show('low', 'list');
              flyTo(fitBounds(districtBounds(selected.id), seen, 24, CITY_TOP_PX));
              setSelectedId(null);
            }}
          />
        ) : null}
        {view === 'go' && selected !== null ? (
          <GoPanel
            record={selected}
            fromName={recordOf(hereId)?.name ?? t('map.here')}
            from={player}
            onBack={stepBack}
            onWalkIn={() => {
              useTravel.getState().acknowledge();
              go('play');
            }}
          />
        ) : null}
      </aside>

      <div className={styles.topRight} data-map-ui>
        <MapIconButton
          icon={
            sheetOpen ? (
              <PanelLeftClose size={18} strokeWidth={2.2} />
            ) : (
              <PanelLeftOpen size={18} strokeWidth={2.2} />
            )
          }
          label={sheetOpen ? t('nav.sheet.hide') : t('nav.sheet.show')}
          onClick={() => {
            show(sheetOpen ? 'peek' : 'low', view);
          }}
          testId="map-sheet-toggle"
        />
        <div
          className={styles.levels}
          role="group"
          aria-label={t('map.level.label')}
          data-testid="map-levels"
        >
          {LEVELS.map((option) => (
            <MapChip
              key={option.id}
              on={shownLevel === option.id}
              onClick={() => {
                goLevel(option.id);
              }}
              testId={`map-level-${option.id}`}
            >
              {option.label}
            </MapChip>
          ))}
        </div>
      </div>

      <div className={styles.zoomStack} data-map-ui>
        <MapIconButton
          icon={<Plus size={18} strokeWidth={2.4} />}
          label={t('nav.zoom.in')}
          onClick={() => {
            zoomButton(1.6);
          }}
          testId="map-zoom-in"
        />
        <MapIconButton
          icon={<Minus size={18} strokeWidth={2.4} />}
          label={t('nav.zoom.out')}
          onClick={() => {
            zoomButton(1 / 1.6);
          }}
          testId="map-zoom-out"
        />
        <MapIconButton
          icon={<LocateFixed size={18} strokeWidth={2.4} />}
          label={t('nav.locate')}
          onClick={() => {
            flyTo(frameAt(player, STREET_SPAN_M, viewport));
          }}
          testId="map-locate"
        />
      </div>
    </div>
  );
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
    if (!travelling) return;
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
