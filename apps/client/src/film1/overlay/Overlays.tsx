/**
 * Everything film 1 draws over the picture, worked out from the frame: the
 * fade in from black, the hook's freeze, the motto card, the line-up's
 * broadcast bug and stat cards, the location titles, the captions of every
 * voiced line, the time-lapse chip and the dips between places. Nothing
 * here runs on its own clock, so a frame is the same however it is reached.
 *
 * The family signatures the three films share (`docs/pitch/FILM-CREATIVE-NOTES.md`
 * §1): the motto card with its gold underline drawn in, the lower-left
 * location card with its gold rule, and the end card (`sets/EndCardSet.tsx`).
 */

import { createPortal } from 'react-dom';
import { Clock3 } from '../../ui/icons/index.ts';
import {
  CHARACTERS,
  MALL_SHEET_OPENS,
  MEET_LINES,
  MEET_MOTTO,
  MEET_ROSTER,
  MEET_STARS,
  MEET_TAKES,
  MEET_TITLES,
  MORNING_LAPSE,
  ROSTER_CUT,
  STAR_ARRIVES,
  TRIP_UP,
  getCharacter,
  meetSet,
  starStarts,
  type MeetLine,
  type VoicedRaccoon,
} from '@roomate/content';
import { smooth, useFilmFrame, window01 } from '../clock.ts';
import { MEET_FPS } from '@roomate/content';
import styles from './overlays.module.css';

const NAMES: Readonly<Record<VoicedRaccoon, string>> = {
  freeloader: 'Freeloader',
  gymbro: 'Gym Bro',
  billpayer: 'Bill-Payer',
  boss: 'Boss',
  nightowl: 'Night Owl',
};

function accent(who: VoicedRaccoon): string {
  return accentOf(who);
}

/** A raccoon's caption colour, by character id. */
export function accentOf(who: string): string {
  return CHARACTERS.find((c) => c.id === who)?.accentColour ?? '#f5b427';
}

/** The name a caption gives a raccoon, by character id. */
export function captionName(who: string): string {
  return (
    (NAMES as Readonly<Record<string, string>>)[who] ??
    CHARACTERS.find((c) => c.id === who)?.name ??
    ''
  );
}

/** Dark ink on a light accent, cream on a dark one. */
export function inkOn(hex: string): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const lum = 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
  return lum > 140 ? '#0f1012' : '#f2f0eb';
}

function span(t: number, from: number, to: number): boolean {
  return t >= from && t < to;
}

/* ------------------------------------------------------------ the hook */

const HOOK = meetSet('hook');
/** The film second the hook freezes on his face, mid-bite. */
export const HOOK_FREEZE_FILM = 4.05;

function Hook({ t }: { readonly t: number }): React.JSX.Element | null {
  if (t >= HOOK.to) return null;
  const black = 1 - smooth(t, 0.2, 1.4);
  const flash =
    t >= HOOK_FREEZE_FILM ? 1 - smooth(t, HOOK_FREEZE_FILM, HOOK_FREEZE_FILM + 0.22) : 0;
  const frozen = t >= HOOK_FREEZE_FILM;
  return (
    <>
      <div className={styles['black']} style={{ opacity: black }} />
      {frozen ? <div className={styles['freeze']} /> : null}
      <div className={styles['flash']} style={{ opacity: flash * 0.55 }} />
    </>
  );
}

/* ------------------------------------------------------------ the motto */

const MOTTO = meetSet('motto');
const MOTTO_AT = [0.5, 1.5, 2.6] as const;

function Motto({ t }: { readonly t: number }): React.JSX.Element | null {
  if (!span(t, MOTTO.from, MOTTO.to)) return null;
  const s = t - MOTTO.from;
  const out = 1 - smooth(s, MOTTO.to - MOTTO.from - 0.6, MOTTO.to - MOTTO.from);
  const underline = smooth(s, 3.3, 4.2);
  return (
    <div className={styles['motto']} style={{ opacity: out }}>
      {MEET_MOTTO.map((line, i) => {
        const k = smooth(s, MOTTO_AT[i] ?? 0, (MOTTO_AT[i] ?? 0) + 0.7);
        const turn = i === MEET_MOTTO.length - 1;
        return (
          <p
            key={line}
            className={turn ? styles['mottoTurn'] : styles['mottoLine']}
            style={{ opacity: k, transform: `translateY(${String((1 - k) * 14)}px)` }}
          >
            {line}
            {turn ? (
              <span
                className={styles['underline']}
                style={{ transform: `scaleX(${String(underline)})` }}
              />
            ) : null}
          </p>
        );
      })}
      <img
        className={styles['mottoMark']}
        src="/brand/wordmark.svg"
        alt="ROOMATE"
        style={{ opacity: smooth(s, 4.0, 4.7) }}
      />
    </div>
  );
}

/* ------------------------------------------------------------ the line-up */

const LINEUP = meetSet('lineup');
const STARTS = starStarts();

function Broadcast({ t }: { readonly t: number }): React.JSX.Element | null {
  if (!span(t, LINEUP.from, LINEUP.to)) return null;
  const k = window01(t, LINEUP.from, LINEUP.to, 0.5);
  return (
    <div className={styles['bug']} style={{ opacity: k }}>
      <span className={styles['live']}>
        <span className={styles['liveDot']} /> Live
      </span>
      <span className={styles['bugText']}>Flat 3B · Tonight's line-up</span>
    </div>
  );
}

function StarCard({ t }: { readonly t: number }): React.JSX.Element | null {
  const s = t - LINEUP.from;
  const i = MEET_STARS.findIndex(
    (star, n) => s >= (STARTS[n] ?? 0) && s < (STARTS[n] ?? 0) + star.seconds,
  );
  const star = MEET_STARS[i];
  if (star === undefined) return null;
  const from = (STARTS[i] ?? 0) + (star.trips === true ? TRIP_UP : STAR_ARRIVES) + 0.15;
  const to = (STARTS[i] ?? 0) + star.seconds - 0.25;
  if (!span(s, from, to)) return null;
  const k = window01(s, from, to, 0.35);
  const colour = accent(star.id);
  return (
    <div
      className={styles['star']}
      style={{ opacity: k, transform: `translateX(${String((1 - k) * -24)}px)` }}
    >
      <span className={styles['starNumber']} style={{ background: colour, color: inkOn(colour) }}>
        {star.number}
      </span>
      <div className={styles['starBody']}>
        <p className={styles['starName']}>{star.name}</p>
        <p className={styles['starRole']}>{star.role}</p>
        <dl className={styles['stats']}>
          {star.stats.map(([label, value], n) => (
            <div
              key={label}
              className={styles['stat']}
              style={{ opacity: smooth(s, from + 0.35 + n * 0.3, from + 0.65 + n * 0.3) }}
            >
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

const STARS_END =
  (STARTS[STARTS.length - 1] ?? 0) + (MEET_STARS[MEET_STARS.length - 1]?.seconds ?? 0);

function RosterTag({ t }: { readonly t: number }): React.JSX.Element | null {
  const s = t - LINEUP.from - STARS_END;
  const i = Math.floor(s / ROSTER_CUT);
  const id = MEET_ROSTER[i];
  if (s < 0 || id === undefined) return null;
  return (
    <div className={styles['rosterTag']}>
      <span className={styles['rosterBar']} />
      {getCharacter(id)?.name ?? ''}
    </div>
  );
}

/* ------------------------------------------------------------ titles */

function Titles({ t }: { readonly t: number }): React.JSX.Element | null {
  const title = MEET_TITLES.find((x) => span(t, x.at, x.at + x.seconds));
  if (title === undefined) return null;
  const k = window01(t, title.at, title.at + title.seconds, 0.45);
  const rule = smooth(t, title.at + 0.1, title.at + 0.6);
  return (
    <div
      className={styles['title']}
      style={{ opacity: k, transform: `translateY(${String((1 - k) * 10)}px)` }}
    >
      <span className={styles['titleRule']} style={{ transform: `scaleX(${String(rule)})` }} />
      <p className={styles['titlePlace']}>{title.place}</p>
      <p className={styles['titleDetail']}>{title.detail}</p>
    </div>
  );
}

/* ------------------------------------------------------------ captions */

export function lineSeconds(line: MeetLine): number {
  return MEET_TAKES[line.id] ?? 2.4;
}

const MALL = meetSet('mall');
/** From here the shop's sheet covers the right of the frame, and a caption sits beside it. */
const SHOP_OPEN = MALL.from + MALL_SHEET_OPENS;

function Caption({ t }: { readonly t: number }): React.JSX.Element | null {
  const line = MEET_LINES.find((l) => span(t, l.at, l.at + lineSeconds(l) + 0.25));
  if (line === undefined) return null;
  const end = line.at + lineSeconds(line) + 0.25;
  const k = window01(t, line.at, end, 0.12);
  const colour = accent(line.who);
  return (
    <div
      className={styles['caption']}
      data-beside={line.at >= SHOP_OPEN && line.at < MALL.to ? 'sheet' : undefined}
      style={{ opacity: k, transform: `translate(-50%, ${String((1 - k) * 8)}px)` }}
    >
      <span className={styles['captionName']} style={{ background: colour, color: inkOn(colour) }}>
        {NAMES[line.who]}
      </span>
      <span className={styles['captionText']}>{line.text}</span>
    </div>
  );
}

/* ------------------------------------------------------------ the time-lapse */

const MORNING = meetSet('morning');

function Lapse({ t }: { readonly t: number }): React.JSX.Element | null {
  const from = MORNING.from + MORNING_LAPSE.from;
  const to = MORNING.from + MORNING_LAPSE.to;
  if (!span(t, from, to)) return null;
  const k = window01(t, from, to, 0.25);
  return (
    <div className={styles['lapse']} style={{ opacity: k }}>
      <Clock3 size={18} strokeWidth={2.4} aria-hidden /> ×20
    </div>
  );
}

/* ------------------------------------------------------------ dips */

/** Dips to black between places: in, held, out, around a set's edge. */
const DIPS: readonly { readonly at: number; readonly half: number }[] = [
  { at: meetSet('motto').from, half: 0.12 },
  { at: meetSet('lineup').from, half: 0.35 },
  { at: meetSet('aerial').from, half: 0.3 },
  { at: meetSet('night').from, half: 0.4 },
  { at: meetSet('ride').from, half: 0.3 },
  { at: meetSet('evening').from, half: 0.35 },
  { at: meetSet('endcard').from, half: 0.3 },
];

function Dip({ t }: { readonly t: number }): React.JSX.Element | null {
  const dip = DIPS.find((d) => span(t, d.at - d.half, d.at + d.half));
  if (dip === undefined) return null;
  const k =
    t < dip.at ? smooth(t, dip.at - dip.half, dip.at) : 1 - smooth(t, dip.at, dip.at + dip.half);
  return <div className={styles['black']} style={{ opacity: k }} />;
}

export function Overlays(): React.JSX.Element {
  const t = useFilmFrame() / MEET_FPS;
  /* On the body, after everything: a game sheet is there too, and a caption or a dip goes over it. */
  return createPortal(
    <div className={styles['layer']}>
      <Hook t={t} />
      <Broadcast t={t} />
      <StarCard t={t} />
      <RosterTag t={t} />
      <Titles t={t} />
      <Lapse t={t} />
      <Caption t={t} />
      <Motto t={t} />
      <Dip t={t} />
    </div>,
    document.body,
  );
}
