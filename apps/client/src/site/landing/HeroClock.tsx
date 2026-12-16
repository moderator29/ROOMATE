/**
 * The readout in the hero's corner: the visitor's own time and what that
 * hour is in the city. A small instrument, not a claim: it reads the
 * device clock and nothing else.
 */

import { useEffect, useState } from 'react';
import { HERO } from '../copy/landing.ts';
import styles from './hero.module.css';

type Hour = keyof typeof HERO.hours;

export function hourOf(date: Date): Hour {
  const h = date.getHours();
  if (h >= 6 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'day';
  if (h >= 17 && h < 21) return 'dusk';
  return 'night';
}

export function HeroClock({ className }: { readonly className?: string | undefined }): React.JSX.Element {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 15_000);
    return () => {
      window.clearInterval(timer);
    };
  }, []);
  const time = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  return (
    <div className={className} aria-hidden="true">
      <span className={styles.clockTime}>{time}</span>
      <span className={styles.clockLine}>{HERO.hours[hourOf(now)]}</span>
    </div>
  );
}
