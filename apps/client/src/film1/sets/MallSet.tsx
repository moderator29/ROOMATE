/**
 * Quay Galleria, Glasswharf: the game's mall, busy at half past eleven.
 * The crew arrive to find the Freeloader already there, eating a sample.
 * In Nestwell, the home store, the Boss goes for the big purchase and the
 * till says no — the game's own refusal, out of the one wallet
 * (`buyInUnit`), with no money moving. Then the one lamp they came for,
 * and the purse counts it out.
 *
 * The shop sheet is the game's own, tapped by the player's thumb: every
 * tap is a click on its Buy buttons, and what the sheet then says is what
 * the sim returned.
 */

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  MALL_SHEET_OPENS,
  MEET_FPS,
  mallLevelY,
  mallTenantById,
  meetSet,
  type CharacterClip,
  type CharacterId,
  type Expression,
} from '@roomate/content';
import { emptyInventory, openWallet, type Holdings } from '@roomate/sim';
import { CharacterRig } from '../../scene/CharacterRig.tsx';
import type { Motion } from '../../scene/motion.ts';
import { FilmStage } from '../../film3/FilmStage.tsx';
import type { Shot, Vec3 } from '../../film3/ShotCamera.tsx';
import { LiftDesk } from '../../world/mall/Lifts.tsx';
import { Mall } from '../../world/mall/Mall.tsx';
import { MallLight } from '../../world/mall/MallLight.tsx';
import { MallLook } from '../../world/mall/MallLook.tsx';
import { MallOutside } from '../../world/mall/MallOutside.tsx';
import { ShopSheet } from '../../world/mall/ShopSheet.tsx';
import type { Sensed } from '../../world/mall/EntranceDoors.tsx';
import { ThumbMarks } from '../../dev/film/ThumbMarks.tsx';
import type { ThumbMark } from '../../dev/film/thumbs.ts';
import { filmSeconds, useFilmFrame } from '../clock.ts';
import { talkAt, useFilmLips } from '../lips.ts';
import '../../styles/global.css';

const SET = meetSet('mall');
const T = (s: number): number => SET.from + s;
const HOUR = 11.5;
const FLOOR = mallLevelY('l1');
const BRAND = mallTenantById('nestwell') ?? null;

/** The purse the Boss walks in with: four hundred coins, in minor units. */
const PURSE_MINOR = 40_000;
const CLOCK = { day: 3, minuteOfDay: HOUR * 60 };

/* ------------------------------------------------------------ the crew */

interface Mark {
  readonly x: number;
  readonly z: number;
  /** Degrees, 0 = +z. */
  readonly facing: number;
}

/**
 * A few steps inside Nestwell, on Level 1, turned to the shelves at the back:
 * the lens stands deeper in the shop looking out, so it never shoots through
 * the shop's glass front and the busy concourse is behind them. Clear of the
 * showroom's armchair, which stands at x 32.5, z 1.7.
 */
const AT: Readonly<Record<CharacterId, Mark>> = {
  nightowl: { x: 32.6, z: -2.3, facing: 72 },
  boss: { x: 33.0, z: -0.9, facing: 90 },
  billpayer: { x: 32.4, z: 0.35, facing: 108 },
  gymbro: { x: 33.4, z: 0.8, facing: 98 },
  freeloader: { x: 34.4, z: -1.9, facing: 60 },
} as Readonly<Record<CharacterId, Mark>>;
const CREW = ['nightowl', 'boss', 'billpayer', 'gymbro', 'freeloader'] as const;

interface Beat {
  readonly from: number;
  readonly clip: CharacterClip | null;
  readonly expression: Expression;
  readonly carry?: readonly string[];
}

/** Each raccoon's acting through the set, seconds into it. */
const ACTING: Readonly<Record<(typeof CREW)[number], readonly Beat[]>> = {
  nightowl: [
    { from: 0, clip: 'cheer', expression: 'happy' },
    { from: 6.2, clip: 'listen', expression: 'happy' },
    { from: 13.6, clip: 'facepalm', expression: 'embarrassed' },
    { from: 19.6, clip: 'cheer', expression: 'happy' },
  ],
  boss: [
    { from: 0, clip: 'listen', expression: 'happy' },
    { from: 10.2, clip: 'pose-flex', expression: 'smug' },
    { from: 13.6, clip: 'double-take', expression: 'surprised' },
    { from: 15.0, clip: 'listen', expression: 'embarrassed' },
    { from: 19.6, clip: 'hands-hips', expression: 'smug' },
  ],
  billpayer: [
    { from: 0, clip: 'listen', expression: 'neutral' },
    { from: 6.8, clip: 'pose-arms-folded', expression: 'side-eye' },
    { from: 13.6, clip: 'eye-roll', expression: 'neutral' },
    { from: 19.6, clip: 'pose-nod', expression: 'happy' },
  ],
  gymbro: [
    { from: 0, clip: 'listen', expression: 'happy' },
    { from: 5.2, clip: 'double-take', expression: 'surprised' },
    { from: 6.6, clip: 'listen', expression: 'neutral' },
    { from: 13.6, clip: 'laugh', expression: 'happy' },
    { from: 16.0, clip: 'listen', expression: 'happy' },
  ],
  freeloader: [
    { from: 0, clip: null, expression: 'happy', carry: ['sandwich-wrap'] },
    { from: 5.0, clip: 'wave', expression: 'smug', carry: ['sandwich-wrap'] },
    { from: 6.6, clip: null, expression: 'happy', carry: ['sandwich-wrap'] },
    { from: 14.2, clip: 'argue-point', expression: 'smug' },
    { from: 19.6, clip: 'shrug', expression: 'smug' },
  ],
};

function beatAt(beats: readonly Beat[], s: number): Beat | undefined {
  let found = beats[0];
  for (const beat of beats) if (s >= beat.from) found = beat;
  return found;
}

const RAD = Math.PI / 180;

function Raccoon({
  id,
  lips,
}: {
  readonly id: (typeof CREW)[number];
  readonly lips: ReturnType<typeof useFilmLips>;
}): React.JSX.Element {
  const mark = AT[id];
  const motion = useRef<Motion>({
    x: mark.x,
    z: mark.z,
    facing: mark.facing * RAD,
    speed: 0,
    action: null,
  });
  const [carrying, setCarrying] = useState<readonly string[]>([]);
  const carried = useRef('');
  useFrame(() => {
    const s = filmSeconds() - SET.from;
    const beat = beatAt(ACTING[id], s);
    const m = motion.current;
    m.clip = beat?.clip ?? null;
    m.action = beat?.clip === null && beat.carry !== undefined ? 'eat' : null;
    m.expression = beat?.expression ?? null;
    m.talk = talkAt(lips, id, filmSeconds());
    const key = (beat?.carry ?? []).join(',');
    if (key !== carried.current) {
      carried.current = key;
      setCarrying(beat?.carry ?? []);
    }
  });
  return <CharacterRig characterId={id} motion={motion} carrying={carrying} />;
}

/* ------------------------------------------------------------ the lens */

/** A close shot on one raccoon's face: from in front of him, a slow push. */
function close(id: (typeof CREW)[number], from: number, to: number, side: number, fov = 30): Shot {
  const mark = AT[id];
  const f = mark.facing * RAD;
  const face: Vec3 = [mark.x, FLOOR + 1.1, mark.z];
  const at = (d: number, h: number): Vec3 => [
    mark.x + Math.sin(f) * d + Math.cos(f) * side * d,
    FLOOR + h,
    mark.z + Math.cos(f) * d - Math.sin(f) * side * d,
  ];
  return {
    from: T(from),
    to: T(to),
    drift: 0.008,
    keys: [
      { t: T(from), pos: at(2.1, 1.2), look: face, fov },
      { t: T(to), pos: at(1.8, 1.17), look: face, fov: fov - 2 },
    ],
  };
}

/** Aimed to the right of the crew, so they sit in the left of the frame beside the sheet. */
const SHEET_LOOK: Vec3 = [32.4, FLOOR + 0.85, -1.4];

const SHOTS: readonly Shot[] = [
  /* The atrium from the top gallery: the whole busy mall, the crane down. */
  {
    from: T(0),
    to: T(3.4),
    drift: 0.03,
    keys: [
      { t: T(0), pos: [18, 15.2, -10.6], look: [-12, 6.6, 2.5], fov: 50 },
      { t: T(3.4), pos: [21, 10.6, -7.6], look: [-6, 7.2, 1.5], fov: 48 },
    ],
  },
  close('nightowl', 3.4, 5.2, 0.35),
  /* The reveal: he got here first. */
  close('freeloader', 5.2, 6.4, -0.3, 34),
  close('gymbro', 6.4, 7.0, 0.2),
  close('billpayer', 7.0, 10.2, 0.25),
  close('boss', 10.2, 12.8, 0.3, 32),
  /* The sheet comes in; the crew on the left of the frame, waiting on the till. */
  {
    from: T(12.8),
    to: T(14.4),
    drift: 0.01,
    keys: [
      { t: T(12.8), pos: [36.3, FLOOR + 1.45, -3.1], look: SHEET_LOOK, fov: 44 },
      { t: T(14.4), pos: [36.2, FLOOR + 1.4, -2.9], look: SHEET_LOOK, fov: 42 },
    ],
  },
  close('freeloader', 14.4, 18.4, -0.35),
  {
    from: T(18.4),
    to: T(99),
    drift: 0.012,
    keys: [
      { t: T(18.4), pos: [36.3, FLOOR + 1.45, -3.1], look: SHEET_LOOK, fov: 44 },
      { t: T(21.4), pos: [36.1, FLOOR + 1.4, -2.8], look: SHEET_LOOK, fov: 42 },
    ],
  },
];

/* ------------------------------------------------------------ the thumb on the sheet */

const OPEN_AT = MALL_SHEET_OPENS;
const TAP_BIG = { at: 13.5, line: 'chest-drawers' } as const;
const DRAG = { from: 18.5, to: 19.2 } as const;
const TAP_LAMP = { at: 19.6, line: 'paper-lantern' } as const;
const TAP_LEAD = 0.22;
const RING = 0.5;

function byTestId(id: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function centre(element: HTMLElement): { x: number; y: number } {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

/** The sheet's scrolling body: the nearest ancestor of a row that scrolls. */
function scrollerOf(element: HTMLElement): HTMLElement | null {
  let at: HTMLElement | null = element.parentElement;
  while (at !== null) {
    const style = getComputedStyle(at);
    if (/(auto|scroll)/.test(style.overflowY) && at.scrollHeight > at.clientHeight) return at;
    at = at.parentElement;
  }
  return null;
}

/** Scroll that puts a row a third of the way down its scroller. */
function scrollFor(row: HTMLElement, scroller: HTMLElement): number {
  const rowBox = row.getBoundingClientRect();
  const box = scroller.getBoundingClientRect();
  return scroller.scrollTop + (rowBox.top - box.top) - box.height * 0.35;
}

function useSheetThumb(s: number, open: boolean): readonly ThumbMark[] {
  const done = useRef(new Set<string>());
  const drag = useRef<{ start: number; end: number } | null>(null);
  const [marks, setMarks] = useState<readonly ThumbMark[]>([]);
  useLayoutEffect(() => {
    if (!open) return;
    const out: ThumbMark[] = [];
    for (const tap of [TAP_BIG, TAP_LAMP]) {
      const button = byTestId(`shop-buy-${tap.line}`);
      if (button === null) continue;
      if (s >= tap.at - TAP_LEAD && s < tap.at)
        out.push({ ...centre(button), ring: 0, down: false });
      if (s >= tap.at && !done.current.has(tap.line)) {
        done.current.add(tap.line);
        button.click();
      }
      if (s >= tap.at && s < tap.at + RING) {
        out.push({ ...centre(button), ring: (s - tap.at) / RING, down: true });
      }
    }
    /* The drag: the thumb pulls the list up to the lamps. */
    const lamp = byTestId(`shop-buy-${TAP_LAMP.line}`);
    const scroller = lamp === null ? null : scrollerOf(lamp);
    if (lamp !== null && scroller !== null && s >= DRAG.from - 0.2 && s < DRAG.to + 0.15) {
      if (drag.current === null) {
        drag.current = { start: scroller.scrollTop, end: scrollFor(lamp, scroller) };
      }
      const k = Math.min(1, Math.max(0, (s - DRAG.from) / (DRAG.to - DRAG.from)));
      const eased = k * k * (3 - 2 * k);
      scroller.scrollTop = drag.current.start + (drag.current.end - drag.current.start) * eased;
      const box = scroller.getBoundingClientRect();
      const y = box.top + box.height * (0.78 - 0.4 * eased);
      out.push({ x: box.left + box.width * 0.42, y, ring: 1, down: s >= DRAG.from && s < DRAG.to });
    }
    setMarks(out);
  }, [s, open]);
  return marks;
}

/* ------------------------------------------------------------ the set */

function Scene(): React.JSX.Element {
  const lips = useFilmLips();
  const desk = useMemo(() => new LiftDesk(), []);
  const seconds = useCallback(() => 40 + filmSeconds() - SET.from, []);
  const sensed = useRef<Sensed[]>([]);
  const readSensed = useCallback((): readonly Sensed[] => sensed.current, []);
  const viewer = useRef({ x: 30, z: 0, floorY: FLOOR });
  const focus = useRef<readonly [number, number, number]>([32, FLOOR + 0.6, 0]);
  useFrame(({ camera }) => {
    viewer.current.x = camera.position.x;
    viewer.current.z = camera.position.z;
    sensed.current[0] = { x: camera.position.x, z: camera.position.z };
  });
  return (
    <>
      <MallLight hour={HOUR} />
      <MallLook hour={HOUR} focusRef={focus} />
      <Mall
        desk={desk}
        seconds={seconds}
        sensed={readSensed}
        ambient
        night={false}
        hour={HOUR}
        viewerRef={viewer}
      />
      <MallOutside hour={HOUR} />
      <group position={[0, FLOOR, 0]}>
        {CREW.map((id) => (
          <Raccoon key={id} id={id} lips={lips} />
        ))}
      </group>
    </>
  );
}

export function MallSet(): React.JSX.Element {
  const frame = useFilmFrame();
  const s = frame / MEET_FPS - SET.from;
  const open = s >= OPEN_AT;
  const [holdings, setHoldings] = useState<Holdings>(() => ({
    wallet: openWallet('boss', PURSE_MINOR, CLOCK),
    inventory: emptyInventory(),
  }));
  const marks = useSheetThumb(s, open);
  /* The till is a two-hander: the faces behind the sheet are dimmed less than in the game. */
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--c-overlay', 'rgb(10 12 18 / 0.22)');
    return () => {
      root.style.removeProperty('--c-overlay');
    };
  }, []);
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <FilmStage shots={SHOTS} tone="neutral" exposure={1.0} far={600} seconds={filmSeconds}>
        <Scene />
      </FilmStage>
      <ShopSheet
        brand={open ? BRAND : null}
        holdings={holdings}
        at={CLOCK}
        onHoldings={setHoldings}
        onClose={() => undefined}
      />
      <ThumbMarks marks={marks} />
    </div>
  );
}
