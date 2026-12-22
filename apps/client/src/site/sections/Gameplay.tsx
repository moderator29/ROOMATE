/**
 * The game, running: a reel of loops captured from it, edge to edge. The
 * frame in the middle plays, the ones beside it hold still. Each clip is
 * asked for only when its frame reaches the middle, and with reduced motion
 * nothing plays until the key is pressed.
 */

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { ChevronLeft, ChevronRight, Pause, Play } from '../../ui/icons/site.ts';
import { vars } from '../../ui/style.ts';
import { GAMEPLAY } from '../copy/sections.ts';
import { lessMotion } from '../day/useScene.ts';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import screen from './screen.module.css';
import styles from './gameplay.module.css';

const REEL = '/media/reel';
/** The frame in the middle to begin with, so the strip runs off both sides. */
const START = 1;

export function Gameplay(): React.JSX.Element {
  const strip = useRef<HTMLOListElement>(null);
  const [middle, setMiddle] = useState(START);
  const [onScreen, setOnScreen] = useState(false);
  const [wanted, setWanted] = useState(() => !lessMotion());
  const running = wanted && onScreen;
  const now = GAMEPLAY.clips[middle];

  useLayoutEffect(() => {
    const node = strip.current;
    const one = node?.children[START];
    if (node !== null && one instanceof HTMLElement)
      node.scrollLeft = one.offsetLeft - (node.clientWidth - one.offsetWidth) / 2;
  }, []);

  useEffect(() => {
    const node = strip.current;
    if (node === null) return;
    const watch = new IntersectionObserver(
      ([entry]) => {
        setOnScreen(entry?.isIntersecting === true);
      },
      { threshold: 0.35 },
    );
    watch.observe(node);
    return () => {
      watch.disconnect();
    };
  }, []);

  useEffect(() => {
    strip.current?.querySelectorAll('video').forEach((video, index) => {
      if (running && index === middle) {
        /* A browser that will not play it leaves the first frame up. */
        void video.play().catch(() => undefined);
      } else video.pause();
    });
  }, [running, middle]);

  const read = (): void => {
    const node = strip.current;
    const one = node?.children[0];
    if (node === null || !(one instanceof HTMLElement)) return;
    const second = node.children[1];
    const stride = second instanceof HTMLElement ? second.offsetLeft - one.offsetLeft : 1;
    setMiddle(
      Math.min(GAMEPLAY.clips.length - 1, Math.max(0, Math.round(node.scrollLeft / stride))),
    );
  };

  const show = (index: number): void => {
    const node = strip.current;
    const one = node?.children[index];
    if (node === null || !(one instanceof HTMLElement)) return;
    node.scrollTo({
      left: one.offsetLeft - (node.clientWidth - one.offsetWidth) / 2,
      behavior: lessMotion() ? 'auto' : 'smooth',
    });
  };

  return (
    <section
      id="s-gameplay"
      className={cx(shared.section, shared.plaster, styles.reel)}
      aria-labelledby="gameplay-title"
    >
      <div className={screen.screen} data-scene="">
        <div className={styles.across}>
          <SectionHead
            id="gameplay-title"
            title={GAMEPLAY.title}
            lede={GAMEPLAY.lede}
            className={screen.head}
          />
        </div>
        <ol ref={strip} className={styles.strip} onScroll={read} aria-label={GAMEPLAY.reel}>
          {GAMEPLAY.clips.map((clip, index) => (
            <li key={clip.id} className={cx(styles.frame, index === middle && styles.middle)}>
              <video
                src={onScreen && index === middle ? `${REEL}/${clip.id}.mp4` : undefined}
                poster={onScreen || index === START ? `${REEL}/${clip.id}.webp` : undefined}
                style={vars({ '--at': clip.at })}
                muted
                loop
                playsInline
                preload="none"
                aria-label={clip.title}
              />
              <div className={styles.words}>
                <h3>{clip.title}</h3>
                <p>{clip.line}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className={cx(styles.across, styles.plate)}>
          <div key={now?.id} className={styles.words} aria-live="polite">
            <h3>{now?.title}</h3>
            <p>{now?.line}</p>
          </div>
          <div className={styles.keys}>
            <button
              type="button"
              className={styles.step}
              aria-label={GAMEPLAY.previous}
              disabled={middle === 0}
              onClick={() => {
                show(middle - 1);
              }}
            >
              <ChevronLeft size={22} />
            </button>
            <button
              type="button"
              className={styles.step}
              aria-label={wanted ? GAMEPLAY.pause : GAMEPLAY.play}
              data-testid="site-clip-toggle"
              onClick={() => {
                setWanted(!wanted);
              }}
            >
              {wanted ? <Pause size={20} /> : <Play size={20} />}
            </button>
            <button
              type="button"
              className={styles.step}
              aria-label={GAMEPLAY.next}
              disabled={middle === GAMEPLAY.clips.length - 1}
              onClick={() => {
                show(middle + 1);
              }}
            >
              <ChevronRight size={22} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
