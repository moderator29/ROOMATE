/**
 * Lights Out: the card at the end of a sim day.
 *
 * The sim writes the card — `wrapDay` picks the lines and the mood — and
 * content says them, through `lightsOutLine`. This draws them, once per sim
 * day, and remembers the day it last drew so a reload cannot bring it back.
 *
 * It is also where a day is closed on the profile: the night is counted,
 * the day's score is paid as experience, and what the day earned is added to
 * the counters the Mileposts read. That happens whether or not the card is
 * switched on, because a player who turned the card off still lived the day.
 *
 * The flat's own recap card goes first where there is one: two cards at once
 * on a 390px screen is one card too many, so this waits for that one to be
 * dismissed and then lands.
 */

import { useEffect, useRef, useState } from 'react';
import { useWalking } from '../../input/walking.ts';
import { useInputHold } from '../../input/useInputHold.ts';
import {
  Brush,
  Coins,
  Flame,
  HandCoins,
  Moon,
  MoonStar,
  Sparkles,
  Star,
  Tag,
  TrendingDown,
  Users,
} from '../../ui/icons/index.ts';
import {
  LIGHTS_OUT_NOTE,
  LIGHTS_OUT_TITLE,
  formatNumber,
  lightsOutLine,
  t,
  type LightsOutFacts,
  type LightsOutKind,
} from '@roomate/content';
import type { DayMood, DayWrap, WrapLine } from '@roomate/sim';
import { Button, vars } from '../../ui/index.ts';
import { MottoSignOff } from '../../motto/MottoSignOff.tsx';
import { dayXp, useDayRecap } from '../../state/dayRecap.ts';
import { wrapFor } from '../../state/lightsOut.ts';
import { useProfile } from '../../state/profile.ts';
import { useToasts } from '../../state/toasts.ts';
import styles from './LightsOut.module.css';

/** The mood's colour, and the mark that carries it. */
const MOOD_COLOUR: Readonly<Record<DayMood, string>> = {
  good: 'var(--c-jade)',
  steady: 'var(--c-gold)',
  tight: 'var(--c-coral-text)',
};

const MOOD_MARK: Readonly<Record<DayMood, React.JSX.Element>> = {
  good: <MoonStar size={22} strokeWidth={2.4} />,
  steady: <Moon size={22} strokeWidth={2.4} />,
  tight: <Moon size={22} strokeWidth={2.4} />,
};

/**
 * A glyph per kind of line. Partial on purpose: a kind the sim grows later
 * draws the neutral mark rather than failing to draw at all.
 */
const LINE_MARK: Partial<Readonly<Record<LightsOutKind, React.JSX.Element>>> = {
  chores: <Brush size={18} strokeWidth={2.4} />,
  friends: <Users size={18} strokeWidth={2.4} />,
  earned: <Coins size={18} strokeWidth={2.4} />,
  spent: <TrendingDown size={18} strokeWidth={2.4} />,
  saved: <Sparkles size={18} strokeWidth={2.4} />,
  overspent: <TrendingDown size={18} strokeWidth={2.4} />,
  biggest: <Tag size={18} strokeWidth={2.4} />,
  nights: <Flame size={18} strokeWidth={2.4} />,
  level: <Star size={18} strokeWidth={2.4} />,
  'rent-near': <HandCoins size={18} strokeWidth={2.4} />,
  'rent-today': <HandCoins size={18} strokeWidth={2.4} />,
  'rent-short': <HandCoins size={18} strokeWidth={2.4} />,
};

/**
 * The numbers a line carries, whichever kind it is.
 *
 * Read by what the line has rather than by a switch, so a new kind of line
 * in the sim reaches the card with its numbers intact instead of needing
 * this file changed before it can be read.
 */
function factsOf(line: WrapLine): LightsOutFacts {
  return {
    ...('amountMinor' in line ? { amountMinor: line.amountMinor } : {}),
    ...('count' in line ? { count: line.count } : {}),
    ...('days' in line ? { days: line.days } : {}),
    ...('level' in line ? { level: line.level } : {}),
    ...('note' in line ? { note: line.note } : {}),
  };
}

export function LightsOut(): React.JSX.Element | null {
  const newest = useDayRecap((s) => s.history[0] ?? null);
  const pending = useDayRecap((s) => s.pending);
  const showCard = useProfile((s) => s.settings.lightsOut);
  const lastShown = useProfile((s) => s.lightsOutDay);
  const pushToast = useToasts((s) => s.push);
  const [wrap, setWrap] = useState<DayWrap | null>(null);
  /** The day this mount has already closed, so a re-render cannot close it twice. */
  const closed = useRef(0);

  useEffect(() => {
    if (newest === null || newest.day <= lastShown || newest.day <= closed.current) return;
    closed.current = newest.day;

    const profile = useProfile.getState();
    /* The day's experience, not the day's score: the score counts the rent
       jar, and paying levels out of a balance makes money and progression
       the same thing. `dayXp` counts what was done. */
    const earned = dayXp(newest);
    const levelled = profile.addXp(earned);
    profile.touchDay(newest.day);
    if (newest.purseEarned > 0) profile.addCounters({ coinsEarned: newest.purseEarned });
    profile.markLightsOut(newest.day);

    // Read the profile again: the three calls above have moved it, and the
    // card has to show the day the player just finished, not the one they
    // started it with.
    setWrap(wrapFor(newest, useProfile.getState(), earned, levelled));
  }, [newest, lastShown]);

  /* The card covers the flat: nobody walks under it, and it stops nobody in mid-step. */
  const walking = useWalking((s) => s.walking);
  useInputHold(wrap !== null && showCard && pending === null && !walking);
  if (wrap === null || !showCard || pending !== null || walking) return null;

  const dismiss = (): void => {
    setWrap(null);
  };

  return (
    <div className={styles.scrim} data-testid="lights-out">
      <div
        className={styles.card}
        role="dialog"
        aria-modal="true"
        aria-label={LIGHTS_OUT_TITLE[wrap.mood]}
        style={vars({ '--mood': MOOD_COLOUR[wrap.mood] })}
      >
        <div className={styles.head}>
          <span className={styles.mark} aria-hidden="true">
            {MOOD_MARK[wrap.mood]}
          </span>
          <span className={styles.headText}>
            <span className={styles.day}>
              {t('lightsout.day', { day: formatNumber(wrap.day) })}
            </span>
            <span className={styles.title}>{LIGHTS_OUT_TITLE[wrap.mood]}</span>
          </span>
        </div>
        <p className={styles.note}>{LIGHTS_OUT_NOTE[wrap.mood]}</p>

        {wrap.lines.length === 0 ? (
          <p className={styles.note}>{t('lightsout.quiet')}</p>
        ) : (
          <ul className={styles.lines}>
            {wrap.lines.map((line, index) => (
              <li
                key={line.kind}
                className={styles.line}
                style={vars({ '--i': String(index) })}
                data-testid={`lights-out-${line.kind}`}
              >
                <span className={styles.lineMark} aria-hidden="true">
                  {LINE_MARK[line.kind] ?? <Sparkles size={18} strokeWidth={2.4} />}
                </span>
                {lightsOutLine(line.kind, factsOf(line))}
              </li>
            ))}
          </ul>
        )}

        <div className={styles.actions}>
          <Button block onClick={dismiss} testId="lights-out-close">
            {t('lightsout.close')}
          </Button>
          <Button
            variant="secondary"
            size="s"
            block
            onClick={() => {
              useProfile.getState().setSetting('lightsOut', false);
              pushToast(t('lightsout.off.done'));
              dismiss();
            }}
            testId="lights-out-off"
          >
            {t('lightsout.off')}
          </Button>
        </div>
        {/* The day signs off on the motto: the calm, and the raccoons. */}
        <MottoSignOff />
      </div>
    </div>
  );
}
