/**
 * The Needs card, top right, exactly as the HUD board draws it: three
 * labelled bars — Health, Hunger, Sanity — over a dark card.
 *
 * The simulation runs five needs; these three are derived from them in
 * `packages/sim`, so the founder's panel and the deeper model stay in step.
 */

import { HUD_METERS, NEEDS } from '@roomate/content';
import { useCountUp } from '../ui/useCountUp.ts';
import { cx } from '../ui/cx.ts';
import { NeedBar } from './NeedBar.tsx';
import { useGameStore } from '../game/store.ts';
import styles from './hud.module.css';

export function NeedsPanel(): React.JSX.Element {
  const meters = useGameStore((s) => s.meters);

  return (
    <div className={cx(styles.card, styles.needs)} data-testid="needs-panel">
      <h2 className={styles.needsTitle}>Needs</h2>
      {HUD_METERS.map((meter, index) => (
        <CountedNeedBar
          key={meter.key}
          meterKey={meter.key}
          label={meter.label}
          tone={meter.tone}
          value={meters[meter.key]}
          delayMs={index * 60}
        />
      ))}
    </div>
  );
}

interface CountedNeedBarProps {
  readonly meterKey: (typeof HUD_METERS)[number]['key'];
  readonly label: string;
  readonly tone: (typeof HUD_METERS)[number]['tone'];
  readonly value: number;
  readonly delayMs: number;
}

/** Bars count towards their new value rather than snapping to it. */
function CountedNeedBar({
  meterKey,
  label,
  tone,
  value,
  delayMs,
}: CountedNeedBarProps): React.JSX.Element {
  const shown = useCountUp(Math.round(value), 420);
  return (
    <NeedBar
      meter={meterKey}
      label={label}
      tone={tone}
      value={shown}
      critical={value < NEEDS.criticalBelow}
      delayMs={delayMs}
    />
  );
}
