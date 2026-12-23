/**
 * The key that puts the player behind his raccoon's own eyes, and back out
 * (`scene/camera/eyeLens.ts`). On the right edge under the top line, where a
 * thumb reaches it and nothing else stands. V does the same on a keyboard.
 * At the wheel the same key changes between the driver's seat and behind the car.
 */

import { useEffect } from 'react';
import { matchesControl, t } from '@roomate/content';
import { Eye } from '../ui/icons/index.ts';
import { IconButton } from '../kit/index.ts';
import { isTyping } from '../input/typing.ts';
import { useEyes } from '../scene/camera/eyeLens.ts';
import { hasDriverSeat, toggleDriveView } from '../scene/camera/driveLens.ts';
import { useDriving } from '../state/driving.ts';
import { useProfile } from '../state/profile.ts';
import { useLeaving } from '../ui/leaving.ts';
import styles from './hud.module.css';

export function EyesKey(): React.JSX.Element | null {
  const walking = useEyes((s) => s.on);
  const toggleEyes = useEyes((s) => s.toggle);
  const seat = useProfile((s) => s.settings.driveView === 'seat');
  const riding = useDriving((s) => s.riding);
  const leaving = useLeaving();
  const driving = riding !== null;
  /* On two wheels there is no seat to look out of. */
  const none = driving && !hasDriverSeat(riding.kindId);
  const toggle = driving ? toggleDriveView : toggleEyes;

  useEffect(() => {
    if (leaving || none) return;
    const onKey = (event: KeyboardEvent): void => {
      if (!matchesControl('eyes', event) || event.repeat || isTyping(event.target)) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [toggle, leaving, none]);

  if (none) return null;
  const on = driving ? seat : walking;
  const label = driving
    ? t(on ? 'hud.eyes.car' : 'hud.eyes.seat')
    : t(on ? 'hud.eyes.out' : 'hud.eyes.in');
  return (
    <div className={styles.eyes} data-driving={driving ? '' : undefined}>
      <IconButton
        icon={Eye}
        size={driving ? 'm' : 's'}
        label={label}
        pressed={on}
        onClick={toggle}
        testId="hud-eyes"
      />
    </div>
  );
}
