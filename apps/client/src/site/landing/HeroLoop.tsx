/**
 * The film loop behind the hero, when there is one (`heroLoop.ts`). It sits
 * over the still, fades in once its first frame is decoded, plays muted and
 * inline, and pauses while the hero is off screen or the tab is hidden so a
 * phone is not decoding video nobody sees.
 */

import { useEffect, useRef, useState } from 'react';
import type { HeroLoopClip } from './heroLoop.ts';
import styles from './hero.module.css';

interface HeroLoopProps {
  readonly clip: HeroLoopClip;
}

export function HeroLoop({ clip }: HeroLoopProps): React.JSX.Element {
  const video = useRef<HTMLVideoElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const element = video.current;
    if (element === null) return;
    let onScreen = true;
    const sync = (): void => {
      if (onScreen && document.visibilityState === 'visible') {
        /* Autoplay can still be refused (low power mode): the still stays. */
        element.play().catch(() => undefined);
      } else {
        element.pause();
      }
    };
    const watcher = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true;
      sync();
    });
    watcher.observe(element);
    document.addEventListener('visibilitychange', sync);
    return () => {
      watcher.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  const tall = window.matchMedia('(orientation: portrait)').matches;

  return (
    <video
      ref={video}
      className={shown ? styles.loopOn : styles.loop}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      disablePictureInPicture
      aria-hidden="true"
      onLoadedData={() => {
        setShown(true);
      }}
      data-testid="site-hero-loop"
    >
      {tall ? (
        <source src={clip.tall} type="video/mp4" />
      ) : (
        <>
          <source src={clip.webm} type="video/webm" />
          <source src={clip.mp4} type="video/mp4" />
        </>
      )}
    </video>
  );
}
