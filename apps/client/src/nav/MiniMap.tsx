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
import { GUIDE_COPY, MINI_MAP, type MiniMapMode } from '@roomate/content';
import { nextStep, turnCall, type CrossingSays, type GuideStep } from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { lightAt, paletteAt } from '../map/draw/colours.ts';
import { useRouter } from '../state/router.ts';
import { cameraView } from '../scene/cameraView.ts';
import {
  ArrowUp,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  Hand,
  PawPrint,
  Route,
  SquareParking,
  Undo2,
  type IconComponent,
} from '../ui/icons/index.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { useGround } from '../kit/index.ts';
import { weatherToday } from '../world/weatherNow.ts';
import { GUIDED_AREAS, guideArea } from './areas.ts';
import { crossingAhead } from './crossingAhead.ts';
import { driveNow, useParkedVehicles, type ParkedVehicle } from './driveFeed.ts';
import { poseNow } from './guidePose.ts';
import { guideNow, useGuide, type GuideStatus } from './guideStore.ts';
import { paintMini, wayFrom } from './paintMini.ts';
import { paintSheet, type GroundSheet } from './sheet.ts';
import { useGuideFollower } from './useGuideFollower.ts';
import styles from './miniMap.module.css';

const ICONS: Readonly<Record<GuideStep['say'], IconComponent>> = {
  left: CornerUpLeft,
  right: CornerUpRight,
  back: Undo2,
  cross: PawPrint,
  park: SquareParking,
  arrive: PawPrint,
};

const NO_CARS: readonly ParkedVehicle[] = [];
const fill = (line: string, key: string, value: string): string => line.replace(`{${key}}`, value);

/**
 * The next thing to do: how far off, the few words that fit beside the arrow,
 * and the whole of it for a screen reader.
 */
export function sayStep(
  step: GuideStep,
  inM: number,
): { far: string; words: string; aloud: string } {
  const copy = GUIDE_COPY.step[step.say];
  const near = Math.round(inM);
  const tens = near < 100 ? 5 : 10;
  const metres = near < 3 ? 0 : near < 20 ? near : Math.round(near / tens) * tens;
  const by = step.by === null ? copy.near : fill(copy.by, 'by', step.by);
  const into =
    step.onto === null ? null : fill(fill(GUIDE_COPY.into, 'turn', copy.near), 'street', step.onto);
  return {
    far: metres === 0 ? GUIDE_COPY.now : fill(GUIDE_COPY.metres, 'metres', String(metres)),
    /* The letter P beside it says what to do there; the name alone fits the strip. */
    words: step.onto ?? (step.say === 'park' ? step.by : null) ?? by,
    aloud: into ?? by,
  };
}

interface Said {
  readonly icon: IconComponent;
  readonly far: string;
  readonly words: string;
  /** The whole of it, where `words` leaves some to the picture. */
  readonly aloud?: string;
  readonly wait?: boolean;
}

const CROSSING_ICON: Readonly<Record<CrossingSays, IconComponent>> = {
  go: PawPrint,
  wait: Hand,
  look: PawPrint,
};

/**
 * What the map says now, or null with nowhere to go. A number is always a
 * distance to one of two things and the picture beside it says which: an
 * arrow for the next turn, his paw for the place itself. A crossing has no
 * number: it is said at the kerb, and says cross or wait.
 */
function said(
  status: GuideStatus,
  steps: readonly GuideStep[],
  note: string | null,
  driving: boolean,
): Said | null {
  if (status === 'none') return null;
  if (status === 'arrived') return { icon: Flag, far: GUIDE_COPY.there, words: note ?? '' };
  if (status === 'parked') return { icon: SquareParking, far: GUIDE_COPY.there, words: note ?? '' };
  if (status !== 'guiding') return { icon: Route, far: GUIDE_COPY.map, words: note ?? '' };
  const crossing = crossingAhead();
  if (crossing !== null) {
    return {
      icon: CROSSING_ICON[crossing.says],
      far: GUIDE_COPY.crossing[crossing.says],
      words: GUIDE_COPY.crossingWords[crossing.says],
      wait: crossing.says === 'wait',
    };
  }
  const following = guideNow.following;
  const turns = steps.filter((step) => step.say !== 'cross');
  const next = following === null ? null : nextStep(turns, following.along);
  if (next === null) return null;
  /* To the end it is what is left, so a car past its bay is told how far back the bay is. */
  const last = next.step === turns[turns.length - 1];
  const inM = last && following !== null ? following.leftM : next.inM;
  const { far, words, aloud } = sayStep(next.step, inM);
  if (driving) {
    const { say } = next.step;
    const call = turnCall(inM, driveNow().speedMps);
    if (call === 'later') return { icon: ArrowUp, far, words: note ?? GUIDE_COPY.ahead };
    if (call === 'here' && note === null) {
      const { here } = GUIDE_COPY;
      return {
        icon: ICONS[say],
        far: say === 'park' || say === 'back' ? here[say] : here.turn,
        words,
        aloud,
      };
    }
  }
  /* On foot the last of it is the place itself, and that has one word from the doorstep on. */
  const there = last && far === GUIDE_COPY.now;
  return {
    icon: ICONS[next.step.say],
    far: there ? GUIDE_COPY.there : far,
    words: note ?? words,
    aloud: note ?? aloud,
  };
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

/** Where the next turn is written: over the foot of a square, under the map, or beside it. */
type Layout = 'over' | 'under' | 'beside';

interface Fit {
  /** The map itself is square, this many pixels a side. */
  readonly size: number;
  readonly layout: Layout;
}

/** How the map and its words share a box. Pure, so it is tested. */
export function fitOf(width: number, height: number): Fit {
  const { tall, wide } = MINI_MAP.shape;
  if (height >= width * tall) return { size: Math.round(width), layout: 'under' };
  if (width >= height * wide) return { size: Math.round(height), layout: 'beside' };
  return { size: Math.round(Math.max(width, height)), layout: 'over' };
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
  /* The picture turns with the hour, so the strip that lies on it does too. */
  const ground = useGround('clock-live');
  const parked = useParkedVehicles();
  const target = useGuide((s) => s.target);
  const door = useGuide((s) => s.door);
  const route = useGuide((s) => s.route);
  const status = useGuide((s) => s.status);
  const steps = useGuide((s) => s.steps);
  const note = useGuide((s) => s.note);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sheet = useRef<GroundSheet | null>(null);
  const box = useRef<HTMLButtonElement>(null);
  const [{ size, layout }, setFit] = useState<Fit>({ size: 0, layout: 'over' });
  const onward = useGuide((s) => s.onward);
  const ratio = Math.min(2, Math.max(1, window.devicePixelRatio));
  const street = GUIDED_AREAS.includes(place);
  const foot = layout === 'over' && status !== 'none' ? MINI_MAP.stripPx : 0;
  const reach = street ? MINI_MAP.reachM[mode] : MINI_MAP.roomReachM;

  /* It fits the box it was put in, whatever that box is. */
  useEffect(() => {
    const slot = box.current;
    if (slot === null) return;
    const watch = new ResizeObserver(() => {
      const next = fitOf(slot.clientWidth, slot.clientHeight);
      setFit((was) => (was.size === next.size && was.layout === next.layout ? was : next));
    });
    watch.observe(slot);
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
        size / 2 / reach,
      );
      sheet.current = paintSheet(place, palette, pxPerM, ratio);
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

  const cars = street ? parked : NO_CARS;

  useEffect(() => {
    const face = canvas.current;
    const ctx = face?.getContext('2d', { alpha: false }) ?? null;
    if (face === null || ctx === null || size === 0) return;
    face.width = size * ratio;
    face.height = size * ratio;
    const every = 1000 / MINI_MAP.fps[mode];
    /*
     * Up on the map is up on the screen: the way the camera looks on foot, so
     * a trail that runs off to the right does so on both, and the way the car
     * points at the wheel.
     */
    const upFor = (facing: number): number =>
      mode === 'drive' ? facing - Math.PI : (cameraView.yaw * Math.PI) / 180;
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
        /* Written over at the foot, the map is centred in what is left of it. */
        drop: size * MINI_MAP.aheadShare[mode] - foot / 2,
        foot,
        sheet: painted,
        tokens: palette.tokens,
        way: route === null ? [] : wayFrom(at, route.points, along),
        onward,
        end,
        cars,
        driving: mode === 'drive',
      });
    };
    asked = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(asked);
    };
  }, [size, ratio, reach, mode, route, onward, target, door, place, cars, palette, foot]);

  /* The words change a few times a minute: four looks a second is plenty. */
  const [line, setLine] = useState<Said | null>(null);
  const [outer, setOuter] = useState<'left' | 'right'>('right');
  useEffect(() => {
    const look = (): void => {
      const next = said(status, steps, note, mode === 'drive');
      /* The slot changes sides with the stick: the map stays on the edge of the screen. */
      const place = box.current?.getBoundingClientRect();
      if (place !== undefined)
        setOuter(place.left + place.width / 2 < window.innerWidth / 2 ? 'left' : 'right');
      setLine((was) =>
        was?.far === next?.far &&
        was?.words === next?.words &&
        was?.icon === next?.icon &&
        was?.wait === next?.wait
          ? was
          : next,
      );
    };
    look();
    const timer = window.setInterval(look, 250);
    return () => {
      window.clearInterval(timer);
    };
  }, [status, steps, note, mode]);

  const Icon = line?.icon;
  return (
    <button
      {...ground}
      ref={box}
      type="button"
      className={styles.map}
      data-layout={layout}
      data-outer={outer}
      data-status={status}
      data-testid={mode === 'drive' ? 'drive-map' : 'mini-map'}
      aria-label={
        line === null
          ? GUIDE_COPY.openMap
          : `${GUIDE_COPY.openMap}. ${line.aloud ?? line.words}, ${line.far}`
      }
      onClick={() => {
        go('map');
      }}
    >
      <canvas
        ref={canvas}
        className={styles.face}
        style={{ width: size, height: size }}
        aria-hidden
      />
      {line === null || Icon === undefined ? null : (
        <span className={styles.step} data-testid="mini-map-step">
          <span className={styles.lead} data-wait={line.wait === true}>
            <Icon size={layout === 'over' ? 16 : 20} aria-hidden />
            <strong>{line.far}</strong>
          </span>
          {layout !== 'over' ? <span className={styles.words}>{line.words}</span> : null}
        </span>
      )}
    </button>
  );
}
