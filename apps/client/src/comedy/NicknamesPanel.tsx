/**
 * What the flat calls you: the nicknames bits have given the player, on his
 * profile (`docs/design/COMEDY.md` §3.4). Earned, never assigned.
 */

import { t } from '@roomate/content';
import { Panel } from '../ui/index.ts';
import { Tag } from '../ui/icons/index.ts';
import { isSelf } from './names.ts';
import { useComedyView } from './useComedyView.ts';
import styles from './comedy.module.css';

export function NicknamesPanel(): React.JSX.Element {
  const all = useComedyView((s) => s.nicknames);
  const mine = all.filter((one) => isSelf(one.who));
  return (
    <Panel title={t('profile.nicknames.heading')}>
      {mine.length === 0 ? (
        <p className={styles.quiet}>{t('profile.nicknames.empty')}</p>
      ) : (
        <ul className={styles.nicknames} data-testid="profile-nicknames">
          {mine.map((one) => (
            <li key={one.name} className={styles.nickname}>
              <Tag size={16} aria-hidden />
              {one.name}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
