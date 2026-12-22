/**
 * The mini map: the street round the player, the way they are being shown,
 * and the next thing to do.
 *
 * `SlotMap` fills the HUD's `map` slot (on foot and in a room) and `DriveMap`
 * its `drive-map` slot. Neither takes a prop and neither chooses its size:
 * each fills the box it is put in, and the box draws the corners, the rim and
 * the shadow. Where the player is comes from `useGuidePose`. The contract is
 * `docs/team/t23/nav.md`.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { GUIDE_COPY, MINI_MAP, type MiniMapMode, type PlaceCategory } from '@roomate/content';
import { cityPointOf, nextStep, type GuideStep } from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { lightAt, paletteAt } from '../map/draw/colours.ts';
import { REGISTRY } from '../map/registry.ts';
import { useRouter } from '../state/router.ts';
import { cx } from '../ui/cx.ts';
import {
  ArrowUp,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  Footprints,
  Route,
  SquareParking,
  Undo2,
  type IconComponent,
} from '../ui/icons/index.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { weatherToday } from '../world/weatherNow.ts';
import { GUIDED_AREAS, guideArea } from './areas.ts';
import { useParkedVehicles, type ParkedVehicle } from './driveFeed.ts';
import { poseNow } from './guidePose.ts';
import { guideNow, useGuide, type GuideStatus } from './guideStore.ts';
import { paintMini, wayLeft } from './paintMini.ts';
import { paintSheet, type GroundSheet } from './sheet.ts';
import { useGuideFollower } from './useGuideFollower.ts';
import styles from './miniMap.module.css';

const ICONS: Readonly<Record<GuideStep['say'], IconComponent>> = {
  left: CornerUpLeft,
  right: CornerUpRight,
  back: Undo2,
  cross: Footprints,
  park: SquareParking,
  arrive: ArrowUp,
};

const NO_CARS: readonly ParkedVehicle[] = [];
const accentToken = (filter: PlaceCategory): string => `--m-accent-${filter}`;
const fill = (line: string, key: string, value: string): string => line.replace(`{${key}}`, value);

/** The next thing to do in words, and how far off it is. */
export function sayStep(step: GuideStep, inM: number): { far: string; words: string } {
  const copy = GUIDE_COPY.step[step.say];
  const near = Math.round(inM);
  const metres =
    near < 3
      ? 0
      : near < 20
        ? near
        : near < 100
          ? Math.round(near / 5) * 5
          : Math.round(near / 10) * 10;
  return {
    far: metres === 0 ? GUIDE_COPY.now : fill(GUIDE_COPY.metres, 'metres', String(metres)),
    words:
      step.onto !== null
        ? fill(fill(GUIDE_COPY.into, 'turn', copy.near), 'street', step.onto)
        : step.by === null
          ? copy.near
          : fill(copy.by, 'by', step.by),
  };
}

interface Said {
  readonly icon: IconComponent;
  readonly far: string;
  readonly words: string;
}

/** What the map says now. Null with nowhere to go. */
function said(status: GuideStatus, steps: readonly GuideStep[], note: string | null): Said | null {
  if (status === 'none') return null;
  if (status === 'arrived') return { icon: Flag, far: GUIDE_COPY.here, words: note ?? '' };
  if (status !== 'guiding') return { icon: Route, far: GUIDE_COPY.map, words: note ?? '' };
  const following = guideNow.following;
  const next = following === null ? null : nextStep(steps, following.along);
  if (next === null) return null;
  const { far, words } = sayStep(next.step, next.inM);
  return { icon: ICONS[next.step.say], far, words: note ?? words };
}

/** The map for the HUD's `map` slot: on foot in the street, and indoors. */
export function SlotMap(): React.JSX.Element | null {
  return <Face mode="foot" />;
}

/** The map for the HUD's `drive-map` slot: larger, and turned the way the car points. */
export function DriveMap(): React.JSX.Element | null {
  return <Face mode="drive" />;
}

function Face({ mode }: { readonly mode: MiniMapMode }): React.JSX.Element | null {
  const place = usePlace((s) => s.place);
  return guideArea(place) === null ? null : <Map key={place} mode={mode} place={place} />;
}

function Map({
  mode,
  place,
}: {
  readonly mode: MiniMapMode;
  readonly place: string;
}): React.JSX.Element {
  useGuideFollower(place);
  const go = useRouter((s) => s.go);
  const parked = useParkedVehicles();
  const target = useGuide((s) => s.target);
  const door = useGuide((s) => s.door);
  const route = useGuide((s) => s.route);
  const status = useGuide((s) => s.status);
  const steps = useGuide((s) => s.steps);
  const note = useGuide((s) => s.note);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sheet = useRef<GroundSheet | null>(null);
  const [size, setSize] = useState(0);
  const ratio = Math.min(2, Math.max(1, window.devicePixelRatio));
  const street = GUIDED_AREAS.includes(place);
  const reach = street ? MINI_MAP.reachM[mode] : MINI_MAP.roomReachM;

  /* As wide as the box it was put in, whatever that box is. */
  useEffect(() => {
    const face = canvas.current;
    if (face === null) return;
    const watch = new ResizeObserver(() => {
      setSize(Math.round(face.clientWidth));
    });
    watch.observe(face);
    return () => {
      watch.disconnect();
    };
  }, []);

  /* The light turns in quarter hours: the ground is painted again only then. */
  const light = useGameStore((s) => Math.floor(s.clock.minuteOfDay / 15) * 15);
  const day = useGameStore((s) => s.clock.day);
  const palette = useMemo(
    () => paletteAt(lightAt(light === 0 && day === 1 ? 14 * 60 : light, weatherToday(day).id)),
    [light, day],
  );
  useEffect(() => {
    if (size === 0) return;
    const paint = (): void => {
      const pxPerM = Math.min(
        street ? MINI_MAP.sheetPxPerM : MINI_MAP.sheetPxPerM * 4,
        (size / 2 / reach) * ratio,
      );
      sheet.current = paintSheet(place, palette, pxPerM);
    };
    /* The first picture is wanted now; a change of light can wait for a quiet moment. */
    if (sheet.current === null || typeof window.requestIdleCallback !== 'function') {
      paint();
      return;
    }
    const waiting = window.requestIdleCallback(paint, { timeout: 2000 });
    return () => {
      window.cancelIdleCallback(waiting);
    };
  }, [place, palette, size, reach, ratio, street]);

  const places = useMemo(() => {
    if (!street) return [];
    const origin = cityPointOf(REGISTRY.places, place);
    /* A canvas cannot read a custom property, so each accent is looked up once. */
    const tokens = getComputedStyle(document.documentElement);
    return REGISTRY.records.flatMap((record) =>
      record.source === 'place' &&
      record.stage === 'open' &&
      record.district === place &&
      record.door !== null
        ? [
            {
              x: record.door.x - origin.x,
              z: record.door.z - origin.z,
              colour: tokens.getPropertyValue(accentToken(record.filter)).trim(),
            },
          ]
        : [],
    );
  }, [place, street]);
  const cars = street ? parked : NO_CARS;

  useEffect(() => {
    const face = canvas.current;
    const ctx = face?.getContext('2d', { alpha: false }) ?? null;
    if (face === null || ctx === null || size === 0) return;
    face.width = size * ratio;
    face.height = size * ratio;
    const every = 1000 / MINI_MAP.fps[mode];
    const upFor = (facing: number): number => (mode === 'drive' ? facing - Math.PI : 0);
    const end = door ?? (target !== null && target.spot.area === place ? target.spot.at : null);
    let bearing: number | null = null;
    let drawnAt = 0;
    let seen = '';
    let painted: GroundSheet | null = null;
    let asked = 0;
    const tick = (now: number): void => {
      asked = requestAnimationFrame(tick);
      const at = poseNow();
      if (at === null || now - drawnAt < every - 2) return;
      const seconds = Math.min(0.2, (now - drawnAt) / 1000);
      drawnAt = now;
      const { x, z, facing } = at;
      const want = upFor(facing);
      bearing ??= want;
      /* Round the short way, eased, so a corner swings the map rather than flicking it. */
      const turn = Math.atan2(Math.sin(want - bearing), Math.cos(want - bearing));
      bearing += turn * (1 - Math.exp(-seconds * MINI_MAP.turnRate));
      const along = guideNow.following?.along ?? 0;
      const key = `${x.toFixed(2)},${z.toFixed(2)},${facing.toFixed(2)},${bearing.toFixed(3)},${along.toFixed(1)}`;
      if (key === seen && sheet.current === painted) return;
      seen = key;
      painted = sheet.current;
      paintMini(ctx, {
        size,
        ratio,
        at: { x, z },
        facing,
        bearing,
        pxPerM: size / 2 / reach,
        drop: size * MINI_MAP.aheadShare[mode],
        sheet: painted,
        tokens: palette.tokens,
        way: route === null ? [] : wayLeft(route.points, along),
        end,
        cars,
        places,
        driving: mode === 'drive',
      });
    };
    asked = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(asked);
    };
  }, [size, ratio, reach, mode, route, target, door, place, cars, places, palette]);

  /* The words change a few times a minute: four looks a second is plenty. */
  const [line, setLine] = useState<Said | null>(null);
  useEffect(() => {
    const look = (): void => {
      const next = said(status, steps, note);
      setLine((was) =>
        was?.far === next?.far && was?.words === next?.words && was?.icon === next?.icon
          ? was
          : next,
      );
    };
    look();
    const timer = window.setInterval(look, 250);
    return () => {
      window.clearInterval(timer);
    };
  }, [status, steps, note]);

  const Icon = line?.icon;
  return (
    <button
      type="button"
      className={cx(styles.map, mode === 'drive' ? styles.drive : styles.foot)}
      data-status={status}
      data-testid={mode === 'drive' ? 'drive-map' : 'mini-map'}
      aria-label={
        line === null ? GUIDE_COPY.openMap : `${GUIDE_COPY.openMap}. ${line.words}, ${line.far}`
      }
      onClick={() => {
        go('map');
      }}
    >
      <canvas ref={canvas} className={styles.face} aria-hidden />
      {line === null || Icon === undefined ? null : (
        <span className={styles.step} data-testid="mini-map-step">
          <span className={styles.lead}>
            <Icon size={mode === 'drive' ? 20 : 16} aria-hidden />
            <strong>{line.far}</strong>
          </span>
          {mode === 'drive' ? <span className={styles.words}>{line.words}</span> : null}
        </span>
      )}
    </button>
  );
}
