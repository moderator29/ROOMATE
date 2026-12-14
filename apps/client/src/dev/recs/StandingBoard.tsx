/**
 * W-13 on one page: the plan, the key, the list and the place panel.
 *
 * A review page, not a screen a player reaches: `?recs=w13`. It draws the
 * real registry with the real rule, so what it shows is what the map will
 * show once the owner of the map adopts the parts. `&lock=mend` puts a
 * sample lock on the Mend so the locked state can be seen; `&pick=<name>`
 * opens a place; `&zoom=row` starts on the district.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Car,
  Hammer,
  HeartPulse,
  House,
  Map as MapGlyph,
  MapPinned,
  Music,
  Navigation,
  Shirt,
  ShoppingBasket,
  Sofa,
  Store,
  Trees,
} from 'lucide-react';
import {
  DESTINATION_LOCKS,
  SEED_PLACES,
  type DestinationLock,
  type DestinationStanding,
} from '@roomate/content';
import { standingCounts, standingOf, type StandingView } from '@roomate/sim';
import { mapDestinations, useUnlockState } from '../../map/standing.ts';
import {
  StandingChip,
  StandingLegend,
  StandingNote,
  StandingPin,
} from '../../screens/map/standing/index.ts';
import { Button, EmptyState, IconButton, cx } from '../../ui/index.ts';
import styles from './recs.module.css';

interface BoardPlace {
  readonly id: string;
  readonly name: string;
  readonly line: string;
  readonly mark: string;
  readonly level: 'city' | 'row';
  readonly x: number;
  readonly z: number;
  readonly activities: readonly string[];
  readonly view: StandingView;
}

const GLYPH: Readonly<Record<string, React.JSX.Element>> = {
  home: <House />,
  food: <ShoppingBasket />,
  market: <ShoppingBasket />,
  goods: <Store />,
  clothes: <Shirt />,
  tools: <Hammer />,
  homeware: <Sofa />,
  wheels: <Car />,
  care: <HeartPulse />,
  night: <Music />,
  green: <Trees />,
  district: <MapPinned />,
  city: <MapGlyph />,
  flat: <Building2 />,
};

function useBoardPlaces(sampleLock: boolean): readonly BoardPlace[] {
  const state = useUnlockState();
  return useMemo(() => {
    const records = mapDestinations();
    const mend = records.find((r) => r.name === 'The Mend');
    const locks: readonly DestinationLock[] =
      sampleLock && mend !== undefined
        ? [
            ...DESTINATION_LOCKS,
            {
              place: mend.place,
              need: { kind: 'paper', paper: 'health-card' },
              how: 'Get a health card at the front desk.',
            },
          ]
        : DESTINATION_LOCKS;
    const fromRegistry = records.map((record): BoardPlace => ({
      id: record.id,
      name: record.name,
      line: record.line,
      mark: record.mark,
      level: record.kind === 'district' || record.kind === 'city' ? 'city' : 'row',
      x: record.point.x,
      z: record.point.z,
      activities: record.activities,
      view: standingOf(record, locks, state),
    }));
    /* The neighbours' doors: real, drawn and shut. In the world, not the registry. */
    const shut = SEED_PLACES.filter((place) => place.status === 'closed').map(
      (place, index): BoardPlace => ({
        id: place.id,
        name: place.name,
        line: place.line,
        mark: 'flat',
        level: 'row',
        x: -24 + (index - 1) * 9,
        z: 26,
        activities: [],
        view: standingOf({ place: place.id, status: 'closed', reachedBy: [] }, locks, state),
      }),
    );
    return [...fromRegistry, ...shut];
  }, [sampleLock, state]);
}

/** The least two pins may be apart, in pixels: a key, its name and air. */
const PIN_GAP = { x: 132, y: 74 };

/**
 * Where each place sits on the plan, in pixels.
 *
 * True to the ground first, then eased apart: a street's doors are metres
 * from each other and a pin is forty pixels wide, so neighbours are pushed
 * until each can be read and pressed. A place in another city sits at the
 * edge it lies beyond.
 */
function placed(
  places: readonly BoardPlace[],
  width: number,
  height: number,
): ReadonlyMap<string, { left: number; top: number }> {
  const near = places.filter((p) => Math.abs(p.x) < 2000 && Math.abs(p.z) < 2000);
  const xs = near.map((p) => p.x);
  const zs = near.map((p) => p.z);
  const minX = Math.min(...xs);
  const spanX = Math.max(1, Math.max(...xs) - minX);
  const minZ = Math.min(...zs);
  const spanZ = Math.max(1, Math.max(...zs) - minZ);
  const pad = { left: 72, right: 72, top: 100, bottom: 88 };
  const innerW = Math.max(1, width - pad.left - pad.right);
  const innerH = Math.max(1, height - pad.top - pad.bottom);
  const at = places.map((p) =>
    near.includes(p)
      ? {
          x: pad.left + ((p.x - minX) / spanX) * innerW,
          y: pad.top + ((p.z - minZ) / spanZ) * innerH,
          fixed: false,
        }
      : { x: width - pad.right, y: height - pad.bottom, fixed: true },
  );
  for (let pass = 0; pass < 80; pass += 1) {
    for (let i = 0; i < at.length; i += 1) {
      for (let j = i + 1; j < at.length; j += 1) {
        const a = at[i];
        const b = at[j];
        if (a === undefined || b === undefined) continue;
        const dx = (b.x - a.x) / PIN_GAP.x;
        const dy = (b.y - a.y) / PIN_GAP.y;
        const far = Math.hypot(dx, dy);
        if (far >= 1) continue;
        /* Two on the same spot part along the street, by their order. */
        const ux = far < 0.01 ? 1 : dx / far;
        const uy = far < 0.01 ? 0 : dy / far;
        const push = (1 - far) / 2;
        if (!a.fixed) {
          a.x -= ux * push * PIN_GAP.x;
          a.y -= uy * push * PIN_GAP.y;
        }
        if (!b.fixed) {
          b.x += ux * push * PIN_GAP.x;
          b.y += uy * push * PIN_GAP.y;
        }
      }
    }
    for (const spot of at) {
      spot.x = Math.min(width - pad.right, Math.max(pad.left, spot.x));
      spot.y = Math.min(height - pad.bottom, Math.max(pad.top, spot.y));
    }
  }
  return new Map(places.map((p, i) => [p.id, { left: at[i]?.x ?? 0, top: at[i]?.y ?? 0 }]));
}

export function StandingBoard({ query }: { readonly query: URLSearchParams }): React.JSX.Element {
  const places = useBoardPlaces(query.get('lock') === 'mend');
  const [zoom, setZoom] = useState<'city' | 'row'>(query.get('zoom') === 'row' ? 'row' : 'city');
  const [only, setOnly] = useState<DestinationStanding | null>(null);
  const [pickedId, setPickedId] = useState<string | null>(
    () => places.find((p) => p.name === query.get('pick'))?.id ?? null,
  );
  const [going, setGoing] = useState(false);

  const counts = useMemo(
    () =>
      standingCounts(
        places.map((p) => ({ place: p.id, status: 'open' as const, reachedBy: [] })),
        [],
        { papers: [], day: 1 },
      ).map(({ standing }) => ({
        standing,
        count: places.filter((p) => p.view.standing === standing).length,
      })),
    [places],
  );
  /* The city is the plan itself, so it is not also a pin on it. */
  const onPlan = useMemo(
    () =>
      places.filter(
        (p) =>
          (p.level === zoom && p.mark !== 'city') || (zoom === 'city' && p.name === 'Saltmere'),
      ),
    [places, zoom],
  );
  const planRef = useRef<HTMLElement>(null);
  const [planSize, setPlanSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const plan = planRef.current;
    if (plan === null) return;
    const read = (): void => {
      setPlanSize({ width: plan.clientWidth, height: plan.clientHeight });
    };
    read();
    const watcher = new ResizeObserver(read);
    watcher.observe(plan);
    return () => {
      watcher.disconnect();
    };
  }, []);
  const spots = useMemo(() => placed(onPlan, planSize.width, planSize.height), [onPlan, planSize]);
  const listed = places.filter((p) => only === null || p.view.standing === only);
  const picked = places.find((p) => p.id === pickedId) ?? null;

  return (
    <main className={styles.page} data-theme-scope="brand" data-testid="standing-board">
      <section ref={planRef} className={styles.plan} aria-label="Plan">
        <div className={styles.planGrid} aria-hidden="true" />
        <div className={styles.zoom} role="group" aria-label="Zoom">
          {(['city', 'row'] as const).map((level) => (
            <button
              key={level}
              type="button"
              className={cx(styles.zoomKey, zoom === level && styles.zoomKeyOn)}
              aria-pressed={zoom === level}
              onClick={() => {
                setZoom(level);
              }}
              data-testid={`zoom-${level}`}
            >
              {level === 'city' ? 'Riverside' : 'Market Row'}
            </button>
          ))}
        </div>
        <p className={styles.planCaption}>
          {zoom === 'city' ? 'Riverside, the whole city' : 'Market Row, street by street'}
        </p>
        {(planSize.width === 0 ? [] : onPlan).map((place) => {
          const at = spots.get(place.id) ?? { left: 0, top: 0 };
          const quiet = only !== null && place.view.standing !== only;
          return (
            <div
              key={place.id}
              className={cx(
                styles.spot,
                zoom === 'city' && styles.spotArea,
                zoom === 'city' && place.view.standing === 'planned' && styles.spotAreaPlanned,
                quiet && styles.spotQuiet,
              )}
              style={{ left: `${at.left.toString()}px`, top: `${at.top.toString()}px` }}
            >
              <StandingPin
                standing={place.view.standing}
                glyph={GLYPH[place.mark] ?? GLYPH['district']}
                name={place.name}
                picked={place.id === pickedId}
                onPick={() => {
                  setPickedId(place.id);
                  setGoing(false);
                }}
                testId={`pin-${place.name}`}
              />
              <span className={styles.spotName}>{place.name}</span>
            </div>
          );
        })}
      </section>

      <aside className={styles.sheet} aria-label="Places">
        {picked === null ? (
          <>
            <header className={styles.sheetHead}>
              <h1 className={styles.sheetTitle}>Places</h1>
              <span className={styles.sheetCount}>{listed.length}</span>
            </header>
            <StandingLegend counts={counts} only={only} onOnly={setOnly} />
            {listed.length === 0 ? (
              <EmptyState
                icon={<MapPinned size={36} className="art" />}
                title="Nothing stands that way"
                line="Pick another key above."
              />
            ) : (
              <ul className={styles.rows}>
                {listed.map((place) => (
                  <li key={place.id}>
                    <button
                      type="button"
                      className={styles.placeRow}
                      onClick={() => {
                        setPickedId(place.id);
                        setZoom(place.level);
                        setGoing(false);
                      }}
                      data-testid={`row-${place.name}`}
                    >
                      <span className={styles.placeName}>{place.name}</span>
                      <StandingChip standing={place.view.standing} />
                      <span className={styles.placeLine}>{place.line}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <div className={styles.detail} data-testid="place-detail">
            <header className={styles.sheetHead}>
              <IconButton
                icon={<ArrowLeft />}
                label="Back to places"
                onClick={() => {
                  setPickedId(null);
                }}
                testId="standing-back"
              />
              <h1 className={styles.sheetTitle}>{picked.name}</h1>
            </header>
            <p className={styles.detailLine}>{picked.line}</p>
            {picked.view.offersJourney ? (
              <>
                <div className={styles.detailTags}>
                  <StandingChip standing="open" />
                  {picked.activities.slice(0, 2).map((activity) => (
                    <span key={activity} className={styles.activity}>
                      {activity}
                    </span>
                  ))}
                </div>
                <Button
                  variant="primary"
                  block
                  loading={going}
                  loadingLabel="Finding the way"
                  icon={<Navigation />}
                  onClick={() => {
                    setGoing(true);
                  }}
                  testId="standing-go"
                >
                  Go here
                </Button>
              </>
            ) : (
              <StandingNote view={picked.view} />
            )}
          </div>
        )}
      </aside>
    </main>
  );
}
