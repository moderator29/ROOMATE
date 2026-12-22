/**
 * What is left of your breakfast: the box on its side, the last of the
 * cereal, and the prints of whoever walked off. Page art, on the page's own
 * snow, under the photograph and never on it.
 */

import { cx } from '../../ui/cx.ts';
import { vars } from '../../ui/style.ts';
import { DAY } from '../copy/day.ts';
import { Paw } from '../sections/Paw.tsx';
import { useInView } from '../useInView.ts';
import styles from './spill.module.css';

/** Where each loop came to rest: thick at the mouth of the box, thin where it stopped. */
const LOOPS = Array.from({ length: 34 }, (_, index) => {
  const far = ((index + 0.5) / 34) ** 1.5;
  const side = ((index * 0.61803) % 1) - 0.5;
  return {
    x: 34 + far * 52,
    y: 66 + side * (26 + far * 18) + far * 10,
    size: 20 + ((index * 7) % 9),
    turn: (index * 47) % 180,
    flat: 0.62 + ((index * 3) % 4) * 0.1,
  };
});

/** Left, right, left: out of the milk and away to the flat below. */
const STEPS = Array.from({ length: 7 }, (_, index) => ({
  x: 52 + index * 7.2,
  y: 74 - Math.sin(index / 2.4) * 34 + (index % 2) * 12,
  turn: 62 + index * 6,
}));

export function Spill({ label = DAY.cereal }: { readonly label?: string }): React.JSX.Element {
  const [ref, seen] = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className={cx(styles.spill, seen && styles.on)} aria-hidden="true">
      <span className={styles.milk} />
      {STEPS.map((step, index) => (
        <span
          key={step.x}
          className={styles.step}
          style={vars({
            '--x': `${step.x.toFixed(1)}%`,
            '--y': `${step.y.toFixed(1)}%`,
            '--turn': `${String(step.turn)}deg`,
            '--i': String(index),
          })}
        >
          <Paw />
        </span>
      ))}
      <span className={styles.box}>
        <b>{label}</b>
        <i />
      </span>
      {LOOPS.map((loop, index) => (
        <i
          key={loop.x}
          className={styles.loop}
          style={vars({
            '--x': `${loop.x.toFixed(1)}%`,
            '--y': `${loop.y.toFixed(1)}%`,
            '--size': String(loop.size),
            '--turn': `${String(loop.turn)}deg`,
            '--flat': loop.flat.toFixed(2),
            '--i': String(index),
          })}
        />
      ))}
    </div>
  );
}
