/**
 * Behind the bottom door: a lamp, a cold back wall, two sheets of glass, a
 * rack of bottles and the salad drawer. A narrow fridge shows fewer things;
 * `styles.wide` marks the ones that wait for a wider one.
 */

import { cx } from '../../ui/cx.ts';
import { FRIDGE, WRITERS } from '../copy/day.ts';
import {
  Bottle,
  Cake,
  Carton,
  Eggs,
  EyesJar,
  FridgePaints,
  Lemon,
  Lettuce,
  PizzaBox,
  Pot,
  Remote,
  Sauce,
  Swan,
  Tub,
} from './FridgeThings.tsx';
import { Paw } from './Paw.tsx';
import { ArmBehind, ArmFront } from './RaccoonArm.tsx';
import styles from './fridgeInside.module.css';

/** Hers. A narrow fridge shows the first four. */
const TUBS = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

const IN = FRIDGE.inside;

export function FridgeInside({
  open,
  taken,
}: {
  readonly open: boolean;
  readonly taken: boolean;
}): React.JSX.Element {
  return (
    <div className={styles.inside} role="group" aria-label={FRIDGE.insideLabel} inert={!open}>
      <FridgePaints />
      <span className={styles.wall} aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className={styles.lamp} aria-hidden="true" />

      <div className={styles.shelf}>
        <div className={styles.row}>
          {TUBS.map((tub) => (
            <Tub key={tub} label={FRIDGE.tub} className={tub > 3 ? styles.wide : undefined} />
          ))}
        </div>
        <p className={styles.glass}>
          <span>{WRITERS.bosslady}</span>
        </p>
      </div>

      <div className={styles.shelf}>
        <div className={styles.row}>
          <Tub label={FRIDGE.stolenTub} stolen className={styles.stolen} />
          <Lemon />
          <Swan label={IN.swan} className={styles.wide} />
          <Cake label={IN.cake} className={styles.wide} />
          <PizzaBox label={IN.pizza} className={cx(styles.wide, styles.pizza)} />
          <Eggs className={styles.wide} />
          <div className={styles.place}>
            {open && !taken ? (
              <span className={styles.grab}>
                <ArmBehind />
              </span>
            ) : null}
            {taken ? null : (
              <span className={styles.pot}>
                <Pot label={FRIDGE.yours} />
              </span>
            )}
            {open && !taken ? (
              <span className={styles.grab}>
                <ArmFront />
              </span>
            ) : null}
          </div>
        </div>
        <p className={styles.glass}>
          <span>{WRITERS.freeloader}</span>
          <span className={styles.you}>{FRIDGE.you}</span>
        </p>
      </div>

      <div className={styles.foot}>
        <div className={styles.rack}>
          <Carton label={IN.milk} />
          <EyesJar label={IN.jar} />
          <Sauce />
          <Bottle />
          <Carton className={styles.wide} label={IN.oldMilk} />
          <EyesJar className={styles.wide} label={IN.jarToo} />
          <span className={styles.rail} aria-hidden="true" />
        </div>
        <div className={styles.drawer}>
          <span className={styles.salad}>
            <Lettuce />
            <Remote />
            <Eggs />
          </span>
          <span className={styles.front}>
            <span>{IN.drawer}</span>
          </span>
        </div>
        <div className={styles.drawer}>
          <span className={styles.salad}>
            <Sauce />
            <Lemon />
            <Swan />
          </span>
          <span className={styles.front}>
            <span>{IN.drawerToo}</span>
          </span>
        </div>
      </div>

      <p className={styles.excuse} aria-live="polite">
        {taken ? (
          <span className={styles.slip}>
            {FRIDGE.excuse}
            <span className={styles.signed}>
              <Paw className={styles.paw} />
              {WRITERS[FRIDGE.excuseBy]}
            </span>
          </span>
        ) : null}
      </p>
      <span className={styles.mist} aria-hidden="true" />
    </div>
  );
}
