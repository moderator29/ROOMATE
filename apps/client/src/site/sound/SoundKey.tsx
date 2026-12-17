/**
 * The sound key in the site's top bar: a speaker that is struck through
 * until it is pressed. Pressing it is the only way the city starts.
 */

import { cx } from '../../ui/cx.ts';
import { Volume2, VolumeX } from '../../ui/icons/site.ts';
import { NAV } from '../copy/landing.ts';
import { useCitySound } from './citySound.ts';
import styles from './soundKey.module.css';

interface SoundKeyProps {
  readonly className?: string | undefined;
}

export function SoundKey({ className }: SoundKeyProps): React.JSX.Element {
  const on = useCitySound((s) => s.on);
  const toggle = useCitySound((s) => s.toggle);
  return (
    <button
      type="button"
      className={cx(styles.key, on && styles.keyOn, className)}
      aria-pressed={on}
      aria-label={NAV.sound}
      title={on ? NAV.soundOn : NAV.soundOff}
      onClick={toggle}
      data-testid="site-sound"
    >
      {on ? <Volume2 size={20} /> : <VolumeX size={20} />}
    </button>
  );
}
