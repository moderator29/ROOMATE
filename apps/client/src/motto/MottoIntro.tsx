/**
 * The motto as the first-run intro's last beat, once a device.
 *
 * The calm half eases in while the tram goes by. A beat later the twist
 * lands, and a raccoon pops up from under it, knocks it askew and ducks
 * away: the raccoons answering the calm, before the player has pressed
 * anything. Skippable with the intro's own key; reduced motion shows both
 * halves and the raccoon, still.
 */

import { MOTTO, MOTTO_TIMING, type CharacterId } from '@roomate/content';
import { RaccoonMark, vars } from '../ui/index.ts';
import styles from './motto.module.css';

export function MottoIntro({
  characterId,
}: {
  readonly characterId: CharacterId;
}): React.JSX.Element {
  return (
    <div
      className={styles.intro}
      style={vars({ '--motto-beat': `${String(MOTTO_TIMING.titleChaosBeatMs)}ms` })}
      data-testid="motto-intro"
    >
      <p className={styles.introCalm}>{MOTTO.calm}</p>
      <div className={styles.introTwist}>
        <span className={styles.introTwistLine}>{MOTTO.chaos}</span>
        <span className={styles.introRaccoon} aria-hidden="true" data-testid="motto-intro-raccoon">
          <RaccoonMark characterId={characterId} variant="body" size={72} />
        </span>
      </div>
    </div>
  );
}
