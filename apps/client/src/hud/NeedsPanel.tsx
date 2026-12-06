/**
 * The Needs card, top right, as the HUD board draws it: three labelled bars
 * over a dark card — Health, Hunger, Sanity.
 *
 * The simulation runs five needs; these three are derived from them in
 * `packages/sim`, so the founder's panel and the deeper model stay in step.
 * Each bar counts towards its new value instead of snapping, and the shared
 * `NeedBar` changes colour, shows a warning mark and breathes on its own
 * once the need is in trouble.
 *
 * Crossing a line is also a moment, so the card says it once: a soft two-
 * note fall and a tick of haptic the first time a meter drops into the
 * complaint band, and the same figure a fifth lower when it drops into the
 * band that costs sanity every hour. Never on the way back up, and never
 * again while it stays down — a meter that alarms on a loop is a meter
 * players learn to ignore.
 */

import { useEffect, useRef } from 'react';
import { Heart, Smile, Soup } from 'lucide-react';
import { HUD_METERS, type HudMeterKey } from '@roomate/content';
import {
  haptic,
  NeedBar,
  needLevel,
  useCountUp,
  useFlashOnChange,
  useIsWide,
} from '../ui/index.ts';
import { playSound } from '../audio/bus.ts';
import { cx } from '../ui/cx.ts';
import { vars } from '../ui/index.ts';
import { useGameStore } from '../game/store.ts';
import styles from './hud.module.css';

const ICON = {
  health: Heart,
  hunger: Soup,
  sanity: Smile,
} as const satisfies Record<HudMeterKey, unknown>;

/** How much lower the critical crossing rings than the complaint one. */
const CRITICAL_RATE = 0.74;

function useCrossingSound(meterKey: HudMeterKey, value: number): void {
  const was = useRef<ReturnType<typeof needLevel> | null>(null);

  useEffect(() => {
    const level = needLevel(value / 100);
    const before = was.current;
    was.current = level;
    // Not on the first paint: arriving in a bad state is not falling into one.
    if (before === null || level === before) return;
    if (level === 'ok' || (before === 'empty' && level === 'low')) return;
    playSound('needLow', level === 'empty' ? { rate: CRITICAL_RATE } : {});
    haptic('tick');
  }, [meterKey, value]);
}

export function NeedsPanel(): React.JSX.Element {
  const meters = useGameStore((s) => s.meters);
  // On a phone the heading is three bars' worth of height for a word the
  // icons already say, so it goes. VISION section 7 asks for the same.
  const wide = useIsWide();

  return (
    <div className={cx(styles.card, styles.needs)} data-testid="needs-panel">
      {wide ? <h2 className={styles.needsTitle}>Needs</h2> : null}
      {HUD_METERS.map((meter, index) => (
        <CountedNeedBar
          key={meter.key}
          meterKey={meter.key}
          label={meter.label}
          value={meters[meter.key]}
          step={index}
        />
      ))}
    </div>
  );
}

interface CountedNeedBarProps {
  readonly meterKey: HudMeterKey;
  readonly label: string;
  /** 0 to 100. */
  readonly value: number;
  /** Which step of the staggered entrance this row is. */
  readonly step: number;
}

function CountedNeedBar({ meterKey, label, value, step }: CountedNeedBarProps): React.JSX.Element {
  const shown = useCountUp(Math.round(value), 420);
  useCrossingSound(meterKey, value);
  const moved = useFlashOnChange(Math.round(value), 520);
  const Icon = ICON[meterKey];

  return (
    <div
      className={cx(styles.needRow, moved === 'down' && styles.needFell)}
      style={vars({ '--i': String(step) })}
      data-testid={`need-${meterKey}`}
    >
      <NeedBar
        label={label}
        value={shown / 100}
        tone={meterKey}
        icon={<Icon size={16} aria-hidden />}
      />
    </div>
  );
}
