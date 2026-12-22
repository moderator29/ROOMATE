/**
 * The stick, to try where it is set (Settings, Controls).
 *
 * It is the game's own `Joystick` in a box, so what is felt here is what is
 * felt in the flat. A paw answers it, which is also how a stick that is not
 * drawn shows that it still works.
 */

import { useCallback, useRef, useState } from 'react';
import { t, type CopyId } from '@roomate/content';
import { Joystick } from '../../input/Joystick.tsx';
import { useProfile } from '../../state/profile.ts';
import { PawPrint } from '../../ui/icons/index.ts';
import styles from './StickTrial.module.css';

type Pace = 'still' | 'walk' | 'run';

const SAYS: Readonly<Record<Pace, CopyId>> = {
  still: 'settings.stick.try',
  walk: 'settings.stick.walking',
  run: 'settings.stick.running',
};

export function StickTrial(): React.JSX.Element {
  const side = useProfile((s) => s.settings.stickSide);
  const paw = useRef<HTMLSpanElement>(null);
  const [pace, setPace] = useState<Pace>('still');

  const push = useCallback((x: number, z: number, run: boolean): void => {
    setPace(x === 0 && z === 0 ? 'still' : run ? 'run' : 'walk');
    const mark = paw.current;
    if (mark === null) return;
    mark.style.setProperty('--x', String(x));
    mark.style.setProperty('--z', String(z));
    if (x !== 0 || z !== 0) {
      mark.style.setProperty('--turn', `${String(Math.atan2(x, -z))}rad`);
    }
  }, []);

  return (
    <div className={styles.box} data-side={side} data-pace={pace} data-testid="stick-trial">
      <div className={styles.answer}>
        <span className={styles.ground}>
          <span ref={paw} className={styles.paw}>
            <PawPrint size={26} aria-hidden="true" />
          </span>
        </span>
        <span className={styles.says} data-testid="stick-trial-says">
          {t(SAYS[pace])}
        </span>
      </div>
      <Joystick onChange={push} trial />
    </div>
  );
}
