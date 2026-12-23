/**
 * The key that gets the phone out, in the top strip.
 *
 * The one key to everywhere else. Its count is unread messages and unseen
 * notices together: something arrives while you are doing something else,
 * and the corner of your eye tells you so.
 */

import { Smartphone } from '../../ui/icons/index.ts';
import { t } from '@roomate/content';
import { IconButton } from '../../kit/index.ts';
import { useFlatCoachStep } from '../../state/welcome.ts';
import { openPlaces, usePlacesBadge } from './placesHome.ts';

export function PhoneKey(): React.JSX.Element {
  const badge = usePlacesBadge();
  /* While he is shown round, one thing asks for him at a time. */
  const shownRound = useFlatCoachStep() !== null;

  return (
    <IconButton
      icon={Smartphone}
      size="s"
      label={t('phone.open')}
      count={shownRound ? 0 : badge}
      onClick={() => {
        openPlaces();
      }}
      feedback="open"
      testId="phone-key"
    />
  );
}
