/**
 * Who is home and how you are, folded into one chip (D-001, 14 December).
 *
 * The founder: "the bigger buttons should be smaller, many spaces free to
 * see the entire looks of the game". The household and the three meters
 * were a card a quarter of the screen wide and a third of it tall. Now they
 * are one key-high chip: the faces, and the three needs as three short
 * bars in their own colours, which turn amber and coral exactly as the full
 * bars do. A tap opens the full card under the chip; another folds it.
 *
 * The chip is always drawn, so the warning a need gives when it crosses a
 * line (a soft fall and a tick of haptic, once) lives here rather than in
 * the card, which is only mounted while it is open.
 */

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Route } from '../ui/icons/index.ts';
import { HUD_METERS, NEED_ALERT, formatList, j, t, type HudMeterKey } from '@roomate/content';
import { Avatar, haptic, needLevel, useFlashOnChange, useIsUpright, vars } from '../ui/index.ts';
import { cx } from '../ui/cx.ts';
import { playSound } from '../audio/bus.ts';
import { useGameStore } from '../game/store.ts';
import { NeedsPanel } from './NeedsPanel.tsx';
import { RoommatePanel } from './RoommatePanel.tsx';
import { StreakChip } from './streak/StreakChip.tsx';
import styles from './hud.module.css';

/** How many faces the chip shows. The rest are a tap away. */
const FACES = 3;

function useCrossingSound(value: number): void {
  const was = useRef<ReturnType<typeof needLevel> | null>(null);
  useEffect(() => {
    const level = needLevel(value / 100);
    const before = was.current;
    was.current = level;
    // Not on the first paint: arriving in a bad state is not falling into one.
    if (before === null || level === before) return;
    if (level === 'ok' || (before === 'empty' && level === 'low')) return;
    playSound('needLow', level === 'empty' ? { rate: NEED_ALERT.criticalRate } : {});
    haptic('tick');
  }, [value]);
}

interface MiniMeterProps {
  readonly meterKey: HudMeterKey;
  /** 0 to 100. */
  readonly value: number;
}

/** One need as a short bar: its colour, its level, and a flinch when it falls. */
function MiniMeter({ meterKey, value }: MiniMeterProps): React.JSX.Element {
  useCrossingSound(value);
  const moved = useFlashOnChange(Math.round(value), 520);
  const level = needLevel(value / 100);
  return (
    <span
      className={cx(styles.mini, moved === 'down' && styles.needFell)}
      data-level={level}
      style={vars({
        '--fill': String(Math.max(0, Math.min(100, Math.round(value))) / 100),
      })}
      data-testid={`mini-${meterKey}`}
    >
      <span className={styles.miniFill} />
    </span>
  );
}

export interface StatusChipProps {
  /**
   * Opens the Your Journey card. It lives in the open status card rather
   * than as a key of its own on the top line: how you are and how far you
   * have come are one question, and the line is a key shorter for it.
   */
  readonly onJourney?: () => void;
}

export function StatusChip({ onJourney }: StatusChipProps): React.JSX.Element {
  const roommates = useGameStore((s) => s.roommates);
  const meters = useGameStore((s) => s.meters);
  const [open, setOpen] = useState(false);
  const upright = useIsUpright();
  const shown = roommates.slice(0, FACES);
  const spoken = formatList(
    HUD_METERS.map((meter) => `${meter.label} ${String(Math.round(meters[meter.key]))}`),
  );

  return (
    <div className={styles.status} data-testid="hud-strip">
      <button
        type="button"
        className={cx(styles.statusChip, open && styles.statusChipOpen)}
        aria-expanded={open}
        aria-label={`${open ? t('hud.status.close') : t('hud.status.open')}: ${spoken}`}
        onClick={() => {
          setOpen((was) => !was);
        }}
        data-testid="hud-status-toggle"
      >
        <span className={styles.faces} aria-hidden>
          {shown.map((mate) => (
            <Avatar key={mate.id} characterId={mate.id} size={22} />
          ))}
        </span>
        <span className={styles.minis} aria-hidden>
          {HUD_METERS.map((meter) => (
            <MiniMeter key={meter.key} meterKey={meter.key} value={meters[meter.key]} />
          ))}
        </span>
        <ChevronDown className={styles.statusCaret} size={14} aria-hidden />
      </button>
      {open ? (
        <div className={cx(styles.card, styles.statusCard)} data-testid="hud-status-card">
          <RoommatePanel />
          <NeedsPanel />
          {/* Upright the top row has no room for it; it is read here. */}
          {upright ? <StreakChip /> : null}
          {onJourney === undefined ? null : (
            <button
              type="button"
              className={styles.statusRow}
              onClick={() => {
                setOpen(false);
                onJourney();
              }}
              data-testid="journey-open"
            >
              <Route size={16} aria-hidden />
              {j('journey.open')}
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}
