/**
 * The key that puts the player behind his raccoon's own eyes, and back out
 * (`scene/camera/eyeLens.ts`). On the right edge under the top line, where a
 * thumb reaches it and nothing else stands. V does the same on a keyboard.
 */

import { useEffect } from 'react';
import { matchesControl, t } from '@roomate/content';
import { Eye } from '../ui/icons/index.ts';
import { IconButton } from '../kit/index.ts';
import { isTyping } from '../input/typing.ts';
import { useEyes } from '../scene/camera/eyeLens.ts';
import { useLeaving } from '../ui/leaving.ts';
import styles from './hud.module.css';

export function EyesKey(): React.JSX.Element {
  const on = useEyes((s) => s.on);
  const toggle = useEyes((s) => s.toggle);
  const leaving = useLeaving();

  useEffect(() => {
    if (leaving) return;
    const onKey = (event: KeyboardEvent): void => {
      if (!matchesControl('eyes', event) || event.repeat || isTyping(event.target)) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [toggle, leaving]);

  return (
    <div className={styles.eyes}>
      <IconButton
        icon={Eye}
        size="s"
        label={on ? t('hud.eyes.out') : t('hud.eyes.in')}
        pressed={on}
        onClick={toggle}
        testId="hud-eyes"
      />
    </div>
  );
}
