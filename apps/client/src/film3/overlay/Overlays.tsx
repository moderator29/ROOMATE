/**
 * Everything the film draws over the picture, worked out from the frame:
 * the motto, the location titles, the voiced lines' captions, the route
 * maps, the inserts, the gameplay HUD with the player's thumbs, the dips
 * between places and the end card. Nothing here runs on its own clock, so
 * a frame is the same however it is reached.
 */

import { Camera, Hand, Luggage, Plane, PlaneTakeoff, ScanLine } from '../../ui/icons/index.ts';
import {
  CHARACTERS,
  TAKE_OFF_FPS,
  TAKE_OFF_LINES,
  TAKE_OFF_SETS,
  TAKE_OFF_TITLES,
  takeOffLineSeconds,
  type VoicedRaccoon,
} from '@roomate/content';
import { RaccoonMark } from '../../ui/index.ts';
import { smooth, useFilmFrame, window01 } from '../clock.ts';
import {
  DIPS,
  INSERTS,
  PLAY_MOMENTS,
  PRESS_SECONDS,
  ROUTE_MAPS,
  type Insert,
  type PlayMoment,
  type RouteMap,
} from './overlayScript.ts';
import styles from './overlays.module.css';

const NAMES: Readonly<Record<VoicedRaccoon, string>> = {
  freeloader: 'Freeloader',
  gymbro: 'Gym Bro',
  billpayer: 'Bill-Payer',
  boss: 'Boss',
  nightowl: 'Night Owl',
};

function accent(who: VoicedRaccoon): string {
  return CHARACTERS.find((c) => c.id === who)?.accentColour ?? '#f5b427';
}

/** Dark ink on a light accent, cream on a dark one. */
function inkOn(hex: string): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const lum = 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
  return lum > 140 ? '#0f1012' : '#f2f0eb';
}

function span(t: number, from: number, to: number): boolean {
  return t >= from && t < to;
}

/* ------------------------------------------------------------ the motto */

/** After the hook (0 to 2.9 s): the motto lands over the calm. */
const MOTTO_FROM = 2.9;
const MOTTO = [
  { text: 'Slow is smooth.', at: 3.1 },
  { text: 'Smooth is fast.', at: 3.9 },
  { text: 'But living with these raccoons is never smooth.', at: 4.6 },
] as const;

function Motto({ t }: { readonly t: number }): React.JSX.Element | null {
  const set = TAKE_OFF_SETS[0];
  if (set === undefined || t >= set.to) return null;
  if (t < MOTTO_FROM) return null;
  const out = Math.min(
    smooth(t, MOTTO_FROM, MOTTO_FROM + 0.3),
    1 - smooth(t, set.to - 0.5, set.to),
  );
  return (
    <div className={styles['motto']} style={{ opacity: out }}>
      {MOTTO.map((line, i) => {
        const k = smooth(t, line.at, line.at + 0.7);
        return (
          <p
            key={line.text}
            className={i === 2 ? styles['mottoTurn'] : styles['mottoLine']}
            style={{ opacity: k, transform: `translateY(${String((1 - k) * 14)}px)` }}
          >
            {line.text}
          </p>
        );
      })}
      <span
        className={styles['mottoRule']}
        style={{ transform: `scaleX(${String(smooth(t, 5.1, 5.9))})` }}
      />
      <img
        className={styles['mottoMark']}
        src="/brand/wordmark.svg"
        alt="ROOMATE"
        style={{ opacity: smooth(t, 5.0, 5.5) }}
      />
    </div>
  );
}

/* -------------------------------------------------------------- titles */

function Titles({ t }: { readonly t: number }): React.JSX.Element | null {
  const title = TAKE_OFF_TITLES.find((x) => span(t, x.at, x.at + x.seconds));
  if (title === undefined) return null;
  const k = window01(t, title.at, title.at + title.seconds, 0.45);
  return (
    <div
      className={styles['title']}
      style={{ opacity: k, transform: `translateY(${String((1 - k) * 10)}px)` }}
    >
      <span className={styles['titleRule']} style={{ transform: `scaleX(${String(k)})` }} />
      <p className={styles['titlePlace']}>{title.place}</p>
      <p className={styles['titleDetail']}>{title.detail}</p>
    </div>
  );
}

/* ------------------------------------------------------------ captions */

function Caption({ t }: { readonly t: number }): React.JSX.Element | null {
  const line = TAKE_OFF_LINES.find((l) => span(t, l.at, l.at + takeOffLineSeconds(l)));
  if (line === undefined) return null;
  const end = line.at + takeOffLineSeconds(line);
  const k = window01(t, line.at, end, 0.14);
  return (
    <div
      className={styles['caption']}
      style={{ opacity: k, transform: `translate(-50%, ${String((1 - k) * 8)}px)` }}
    >
      <span
        className={styles['captionName']}
        style={{ background: accent(line.who), color: inkOn(accent(line.who)) }}
      >
        {NAMES[line.who]}
      </span>
      <span className={styles['captionText']}>{line.text}</span>
    </div>
  );
}

/* ---------------------------------------------------------- route maps */

function Route({ t, map }: { readonly t: number; readonly map: RouteMap }): React.JSX.Element {
  const k = window01(t, map.from, map.to, 0.4);
  const draw = smooth(t, map.from + 0.4, map.to - 0.6);
  const path =
    map.kind === 'road'
      ? 'M70 250 C 150 250, 160 170, 240 170 S 330 90, 430 80'
      : 'M70 240 Q 250 20 430 110';
  const length = map.kind === 'road' ? 480 : 470;
  return (
    <div className={styles['map']} style={{ opacity: k }}>
      <svg className={styles['mapArt']} viewBox="0 0 500 300" aria-hidden="true">
        <defs>
          <pattern id="mapGrid" width="25" height="25" patternUnits="userSpaceOnUse">
            <path d="M25 0H0V25" fill="none" stroke="rgb(255 255 255 / 6%)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="500" height="300" fill="url(#mapGrid)" />
        {map.kind === 'air' ? (
          <path d="M300 300 C 330 230, 420 210, 500 160 V300Z" fill="rgb(73 182 240 / 22%)" />
        ) : (
          <path
            d="M0 210 C 120 190, 200 230, 320 200 S 450 150, 500 160"
            fill="none"
            stroke="rgb(255 255 255 / 10%)"
            strokeWidth="14"
          />
        )}
        <path
          d={path}
          fill="none"
          stroke="rgb(255 255 255 / 18%)"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d={path}
          fill="none"
          stroke="#f5b427"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={map.kind === 'air' ? '2 10' : `${String(length)}`}
          strokeDashoffset={map.kind === 'air' ? 0 : length * (1 - draw)}
          style={
            map.kind === 'air' ? { clipPath: `inset(0 ${String((1 - draw) * 100)}% 0 0)` } : {}
          }
        />
        <circle cx="70" cy={map.kind === 'road' ? 250 : 240} r="9" fill="#f2f0eb" />
        <circle
          cx="430"
          cy={map.kind === 'road' ? 80 : 110}
          r="9"
          fill="#f5b427"
          opacity={smooth(draw, 0.85, 1)}
        />
      </svg>
      <div className={styles['mapEnds']}>
        <span>{map.start}</span>
        <span className={styles['mapArrow']}>
          {map.kind === 'air' ? <PlaneTakeoff /> : <Plane />}
        </span>
        <span>{map.end}</span>
      </div>
      <p className={styles['mapDetail']}>{map.detail}</p>
    </div>
  );
}

/* ------------------------------------------------------------- inserts */

function SatNav({ t, insert }: { readonly t: number; readonly insert: Insert }): React.JSX.Element {
  const spin = (t - insert.from) * 300;
  return (
    <div className={styles['insert']}>
      <div className={styles['satnav']}>
        <div className={styles['satnavMap']}>
          <svg viewBox="0 0 400 220" aria-hidden="true">
            <path
              d="M40 200 L120 120 L200 160 L280 60 L360 120"
              fill="none"
              stroke="#5a5a58"
              strokeWidth="18"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle
              cx="200"
              cy="110"
              r="46"
              fill="none"
              stroke="#49b6f0"
              strokeWidth="8"
              strokeDasharray="20 10"
              transform={`rotate(${String(spin)} 200 110)`}
            />
            <path
              d="M200 92 L214 126 L200 118 L186 126 Z"
              fill="#f5b427"
              transform={`rotate(${String(-spin * 0.5)} 200 110)`}
            />
          </svg>
        </div>
        <p className={styles['satnavText']}>Recalculating…</p>
        <p className={styles['satnavSub']}>Recalculating… again</p>
      </div>
    </div>
  );
}

function XRay({ t, insert }: { readonly t: number; readonly insert: Insert }): React.JSX.Element {
  const found = smooth(t, insert.from + 0.6, insert.from + 1.0);
  return (
    <div className={styles['insert']}>
      <div className={styles['xray']}>
        <svg viewBox="0 0 400 240" aria-hidden="true" className={styles['xrayArt']}>
          <rect
            x="30"
            y="30"
            width="340"
            height="180"
            rx="18"
            fill="rgb(73 182 240 / 18%)"
            stroke="#49b6f0"
            strokeWidth="4"
          />
          <rect x="60" y="70" width="120" height="90" rx="14" fill="rgb(242 130 26 / 55%)" />
          <rect x="74" y="60" width="26" height="14" rx="4" fill="rgb(242 130 26 / 70%)" />
          <rect x="140" y="60" width="26" height="14" rx="4" fill="rgb(242 130 26 / 70%)" />
          <path d="M200 60 q30 -20 60 0 v110 q-30 20 -60 0 z" fill="rgb(47 158 106 / 45%)" />
          <rect x="285" y="120" width="60" height="22" rx="6" fill="rgb(224 83 63 / 80%)" />
          <rect
            x="278"
            y="113"
            width="74"
            height="36"
            rx="8"
            fill="none"
            stroke="#f5b427"
            strokeWidth="4"
            opacity={found}
          />
        </svg>
        <p className={styles['xrayTag']} style={{ opacity: found }}>
          <ScanLine /> Snack detected
        </p>
      </div>
    </div>
  );
}

/** The cabin wall round a window, the picture seen through it. */
function CabinWindow(): React.JSX.Element {
  return (
    <div className={styles['cabinWall']}>
      <div className={styles['porthole']} />
    </div>
  );
}

/* -------------------------------------------------------- gameplay HUD */

const ICONS = { luggage: Luggage, camera: Camera, plane: Plane, hand: Hand } as const;

function pressAt(t: number, presses: readonly number[]): number {
  let k = 0;
  for (const p of presses) {
    if (t >= p - 0.2 && t < p + PRESS_SECONDS) {
      k = Math.max(k, t < p ? smooth(t, p - 0.2, p) : 1 - smooth(t, p + 0.08, p + PRESS_SECONDS));
    }
  }
  return k;
}

function Thumb({
  side,
  k,
  lift,
}: {
  readonly side: 'left' | 'right';
  readonly k: number;
  readonly lift: number;
}): React.JSX.Element {
  return (
    <svg
      className={side === 'left' ? styles['thumbLeft'] : styles['thumbRight']}
      viewBox="0 0 120 220"
      aria-hidden="true"
      style={{
        transform: `translate(${String(side === 'left' ? -lift * 10 : lift * 10)}px, ${String(lift * 26 - k * 10)}px) rotate(${side === 'left' ? 22 : -22}deg) scale(${String(1 - k * 0.04)})`,
      }}
    >
      <defs>
        <linearGradient id={`skin-${side}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c98e6c" />
          <stop offset="0.55" stopColor="#e2ad8c" />
          <stop offset="1" stopColor="#b97c5c" />
        </linearGradient>
      </defs>
      <path
        d="M22 220 L24 70 Q26 14 60 12 Q94 14 96 70 L98 220 Z"
        fill={`url(#skin-${side})`}
        opacity="0.94"
      />
      <path
        d="M40 60 Q42 30 60 28 Q78 30 80 60 Q78 78 60 80 Q42 78 40 60 Z"
        fill="#f3d3c0"
        opacity="0.75"
      />
      <path d="M30 120 Q60 112 90 120" stroke="#a86d50" strokeWidth="2" fill="none" opacity="0.5" />
    </svg>
  );
}

function Hud({
  t,
  moment,
}: {
  readonly t: number;
  readonly moment: PlayMoment;
}): React.JSX.Element {
  const k = window01(t, moment.from, moment.to, 0.35);
  const press = pressAt(t, moment.presses);
  const Icon = ICONS[moment.icon];
  const pushing = moment.stick !== undefined && span(t, moment.stick.from, moment.stick.to);
  const push =
    moment.stick === undefined ? 0 : window01(t, moment.stick.from, moment.stick.to, 0.15);
  const angle = moment.stick?.angle ?? 0;
  const count =
    moment.counter === undefined
      ? 0
      : moment.counter.from + moment.presses.filter((p) => t >= p).length * moment.counter.perPress;
  const flash = moment.viewfinder ? pressAt(t, moment.presses) : 0;
  return (
    <div className={styles['hud']} style={{ opacity: k }}>
      {moment.viewfinder ? (
        <div className={styles['viewfinder']}>
          <span className={styles['vfCornerTl']} />
          <span className={styles['vfCornerTr']} />
          <span className={styles['vfCornerBl']} />
          <span className={styles['vfCornerBr']} />
          <div className={styles['flash']} style={{ opacity: flash * 0.55 }} />
        </div>
      ) : null}
      <div className={styles['hudTop']}>
        <span className={styles['pill']}>{moment.clock}</span>
        <span className={styles['pill']}>{moment.place}</span>
      </div>
      <div className={styles['stick']}>
        <span
          className={styles['stickKnob']}
          style={{
            transform: `translate(${String(Math.sin(angle) * push * 22)}px, ${String(-Math.cos(angle) * push * 22)}px)`,
          }}
        />
      </div>
      <Thumb side="left" k={pushing ? push : 0} lift={1 - Math.max(push, 0.0)} />
      <div className={styles['actions']}>
        {moment.counter === undefined ? null : (
          <span className={styles['counter']}>
            {moment.counter.label} {count}
          </span>
        )}
        <button
          type="button"
          className={styles['action']}
          style={{
            transform: `scale(${String(1 - press * 0.08)})`,
            filter: `brightness(${String(1 - press * 0.12)})`,
          }}
          tabIndex={-1}
        >
          <Icon style={{ width: '1.25em', height: '1.25em' }} />
          <span>{moment.action}</span>
        </button>
      </div>
      <Thumb
        side="right"
        k={press}
        lift={1 - Math.max(press, smooth(t, moment.from, moment.from + 0.6) * 0.75)}
      />
    </div>
  );
}

/* ------------------------------------------------------------ end card */

function EndCard({ t }: { readonly t: number }): React.JSX.Element | null {
  const set = TAKE_OFF_SETS[TAKE_OFF_SETS.length - 1];
  if (set === undefined || t < set.from) return null;
  const k = smooth(t, set.from, set.from + 0.9);
  /* The wordmark settles: a touch large, easing down to its size. */
  const settle = 1.06 - smooth(t, set.from, set.from + 1.4) * 0.06;
  const peek =
    smooth(t, set.from + 2.6, set.from + 3.3) - smooth(t, set.from + 4.6, set.from + 5.2);
  return (
    <div className={styles['end']} style={{ opacity: k }}>
      <img
        className={styles['endMark']}
        src="/brand/wordmark.svg"
        alt="ROOMATE"
        style={{ transform: `scale(${String(settle)})` }}
      />
      <p
        className={styles['endLine']}
        style={{ opacity: smooth(t, set.from + 1.0, set.from + 1.7) }}
      >
        Slow is smooth. Smooth is fast.
      </p>
      <p
        className={styles['endTurn']}
        style={{ opacity: smooth(t, set.from + 1.6, set.from + 2.3) }}
      >
        But living with these raccoons is never smooth.
      </p>
      <span
        className={styles['endRule']}
        style={{ transform: `scaleX(${String(smooth(t, set.from + 2.0, set.from + 2.8))})` }}
      />
      <p
        className={styles['endSub']}
        style={{ opacity: smooth(t, set.from + 2.4, set.from + 3.0) }}
      >
        Play it on your phone, sideways.
      </p>
      <span
        className={styles['endPeek']}
        style={{ transform: `translateX(${String((1 - peek) * 105)}%) rotate(-8deg)` }}
      >
        <RaccoonMark characterId="boss" variant="body" size={230} />
      </span>
    </div>
  );
}

/* ----------------------------------------------------------------- dips */

function Dips({ t }: { readonly t: number }): React.JSX.Element | null {
  const dip = DIPS.find((d) => span(t, d.at - d.half, d.at + d.half));
  if (dip === undefined) return null;
  const k =
    t < dip.at ? smooth(t, dip.at - dip.half, dip.at) : 1 - smooth(t, dip.at, dip.at + dip.half);
  return <div className={styles['dip']} style={{ background: dip.colour, opacity: k }} />;
}

/** All of it, for the frame the film is on. */
export function Overlays(): React.JSX.Element {
  const frame = useFilmFrame();
  const t = frame / TAKE_OFF_FPS;
  const insert = INSERTS.find((i) => span(t, i.from, i.to));
  const map = ROUTE_MAPS.find((m) => span(t, m.from, m.to));
  const moment = PLAY_MOMENTS.find((m) => span(t, m.from, m.to));
  return (
    <div className={styles['layer']}>
      {insert?.kind === 'satnav' ? <SatNav t={t} insert={insert} /> : null}
      {insert?.kind === 'xray' ? <XRay t={t} insert={insert} /> : null}
      {insert?.kind === 'window' ? <CabinWindow /> : null}
      {map === undefined ? null : <Route t={t} map={map} />}
      {moment === undefined ? null : <Hud t={t} moment={moment} />}
      <Titles t={t} />
      <Caption t={t} />
      <Motto t={t} />
      <EndCard t={t} />
      <Dips t={t} />
    </div>
  );
}
