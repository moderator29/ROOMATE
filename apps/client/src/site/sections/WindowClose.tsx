/**
 * One window of the house, closer: its own photograph, grown out of the
 * window that was tapped and lying exactly over it when it starts. Where
 * somebody is in, the sash goes up and they are at it.
 */

import { useLayoutEffect, useRef, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import type { CharacterId } from '@roomate/content';
import { NIGHT, type NightWindow } from '../copy/night.ts';
import { lessMotion } from '../day/useScene.ts';
import styles from './windowClose.module.css';

export interface WindowCloseProps {
  readonly picture: NonNullable<NightWindow['close']>;
  /** The window in the house, to grow out of and go back into. */
  readonly from: Element | null;
  readonly plate: string | undefined;
  readonly line: string;
  readonly who: CharacterId | undefined;
  readonly cut: string | undefined;
  readonly onLeave: () => void;
}

export function WindowClose({
  picture,
  from,
  plate,
  line,
  who,
  cut,
  onLeave,
}: WindowCloseProps): React.JSX.Element {
  const frame = useRef<HTMLSpanElement>(null);
  const key = useRef<HTMLButtonElement>(null);
  const [going, setGoing] = useState(false);

  /* Measured before it is first drawn, so it starts as the window itself. */
  useLayoutEffect(() => {
    const node = frame.current;
    key.current?.focus({ preventScroll: true });
    if (node === null || from === null) return;
    const small = from.getBoundingClientRect();
    const width = node.offsetWidth;
    const box = node.offsetParent?.getBoundingClientRect();
    if (box === undefined || width === 0) return;
    node.style.setProperty('--from-x', `${String(small.left - box.left - node.offsetLeft)}px`);
    node.style.setProperty('--from-y', `${String(small.top - box.top - node.offsetTop)}px`);
    node.style.setProperty('--from-scale', String(small.width / width));
  }, [from]);

  const leave = (): void => {
    if (lessMotion()) onLeave();
    else setGoing(true);
  };
  const src = `/media/landing/night/${picture}-494`;
  const photo = (
    <picture>
      <source srcSet={`${src}.avif`} type="image/avif" />
      <img src={`${src}.webp`} alt="" />
    </picture>
  );

  return (
    <div className={cx(styles.near, going && styles.going)}>
      <button
        ref={key}
        type="button"
        className={styles.key}
        aria-label={NIGHT.leave}
        onClick={leave}
        data-testid="site-night-close"
      >
        <span
          ref={frame}
          className={cx(styles.frame, styles[`of-${picture}`])}
          onAnimationEnd={(event) => {
            if (going && event.target === event.currentTarget) onLeave();
          }}
        >
          {photo}
          <span className={styles.glass}>
            {cut === undefined ? null : (
              <span className={styles.open}>
                {photo}
                <img src={cut} alt="" className={styles.who} data-who={who} />
              </span>
            )}
            {picture === '3a' ? <span className={styles.shadow} /> : null}
            {picture === '5c' ? <span className={styles.dog} /> : null}
          </span>
          {cut === undefined ? null : <span className={styles.sash} />}
          {picture === 'cat' ? <span className={styles.eyes} /> : null}
        </span>
        <span className={styles.words} aria-hidden="true">
          {plate === undefined ? null : <small>{plate}</small>}
          {line}
        </span>
      </button>
    </div>
  );
}
