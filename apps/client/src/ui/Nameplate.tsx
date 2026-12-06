/**
 * The name pill that floats over a raccoon.
 *
 * Purely presentational: it knows a name, a line of what he is doing and his
 * accent colour. Where it sits and how far open it is belong to whatever
 * places it — in the flat that is the HUD's nameplate layer, which writes
 * `--plate-open` from the projected position every frame.
 */

import styles from './Nameplate.module.css';
import { vars } from './style.ts';

export interface NameplateProps {
  readonly name: string;
  /** What he is doing right now: "Tidying", "Working", "Asleep". */
  readonly doing?: string;
  /** The character's accent colour, for the dot beside the name. */
  readonly accent?: string;
  readonly testId?: string;
}

export function Nameplate({ name, doing, accent, testId }: NameplateProps): React.JSX.Element {
  return (
    <div className={styles.shift}>
      <div
        className={styles.plate}
        data-testid={testId}
        {...(accent === undefined ? {} : { style: vars({ '--accent': accent }) })}
      >
        <span className={styles.name}>
          <span className={styles.dot} aria-hidden="true" />
          {name}
        </span>
        {doing === undefined ? null : <span className={styles.doing}>{doing}</span>}
      </div>
    </div>
  );
}
