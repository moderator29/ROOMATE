/** How long each need lasts, worked out from the numbers the game itself runs on. */

import { NEED_DISPLAY, NEED_KEYS, NEEDS } from '@roomate/content';
import { vars } from '../../../ui/style.ts';
import { HELP } from '../../copy/help.ts';
import styles from './figures.module.css';

const HOURS = 48;
const until = (key: (typeof NEED_KEYS)[number], level: number): number =>
  (NEEDS.max - level) / NEEDS.decayPerHour[key];

export function NeedsChart(): React.JSX.Element {
  return (
    <figure className={styles.figure}>
      <table className={styles.needs}>
        <caption>{HELP.needs.title}</caption>
        <thead>
          <tr>
            <th scope="col">{HELP.needs.need}</th>
            <th scope="col">{HELP.needs.lasts}</th>
          </tr>
        </thead>
        <tbody>
          {NEED_KEYS.map((key) => {
            const low = until(key, NEEDS.complainBelow);
            const critical = until(key, NEEDS.criticalBelow);
            return (
              <tr key={key}>
                <th scope="row">{NEED_DISPLAY[key].label}</th>
                <td>
                  <span
                    className={styles.span}
                    style={vars({
                      '--low': String(Math.min(1, low / HOURS)),
                      '--critical': String(Math.min(1, critical / HOURS)),
                    })}
                    aria-hidden="true"
                  />
                  <span className={styles.hours}>{HELP.needs.hours(Math.round(low))}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <figcaption>{HELP.needs.caption}</figcaption>
    </figure>
  );
}
