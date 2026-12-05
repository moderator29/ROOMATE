/**
 * One labelled need bar: an icon, a name and a filled track.
 *
 * **Stand-in.** Agent A1 owns `apps/client/src/ui`; when a `NeedBar` lands
 * there with these props, delete this file and change the import. It already
 * leans on A1's `Meter` for the track itself, so only the row is local.
 */

import { Heart, Smile, Utensils } from 'lucide-react';
import type { HudMeterKey } from '@roomate/content';
import { Meter, type MeterTone } from '../ui/Meter.tsx';
import { cx } from '../ui/cx.ts';
import styles from './hud.module.css';

const ICON = {
  health: Heart,
  hunger: Utensils,
  sanity: Smile,
} as const satisfies Record<HudMeterKey, unknown>;

export interface NeedBarProps {
  readonly meter: HudMeterKey;
  readonly label: string;
  /** 0 to 100. */
  readonly value: number;
  readonly tone: MeterTone;
  /** Pulses the icon while the need is in trouble. */
  readonly critical?: boolean;
  /** Milliseconds of entrance delay, for a staggered panel. */
  readonly delayMs?: number;
}

export function NeedBar({
  meter,
  label,
  value,
  tone,
  critical = false,
  delayMs = 0,
}: NeedBarProps): React.JSX.Element {
  const Icon = ICON[meter];
  return (
    <div
      className={styles.needRow}
      style={{ animationDelay: `${delayMs}ms` }}
      data-testid={`need-${meter}`}
    >
      <span className={cx(styles.needIcon, styles[meter], critical && styles.critical)}>
        <Icon size={16} aria-hidden />
      </span>
      <Meter label={label} value={value / 100} tone={tone} slim />
    </div>
  );
}
