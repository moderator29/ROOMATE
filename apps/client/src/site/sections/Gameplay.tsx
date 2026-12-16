/**
 * Gameplay: short loops captured from the running game (no trailer cuts),
 * one large with its title and a strip of the others to pick from. The
 * clips are muted, load only once the section is reached and play only
 * while it is on screen; reduced motion shows the posters until asked.
 */

import { useEffect, useRef, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { Maximize2, Pause, Play } from '../../ui/icons/site.ts';
import { GAMEPLAY } from '../copy/sections.ts';
import { useInView } from '../useInView.ts';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import styles from './gameplay.module.css';

const CLIPS = '/assets/site/clips';

function stillWanted(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function Gameplay(): React.JSX.Element {
  const [ref, seen] = useInView<HTMLDivElement>('200px 0px 200px 0px');
  const [chosen, setChosen] = useState<string>(GAMEPLAY.clips[0]?.id ?? '');
  const [playing, setPlaying] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const clip = GAMEPLAY.clips.find((c) => c.id === chosen) ?? GAMEPLAY.clips[0];

  /* Plays while on screen, unless the visitor asked for stillness. */
  useEffect(() => {
    const node = video.current;
    if (node === null || !seen) return;
    if (stillWanted()) return;
    const watch = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting === true) {
        void node.play().then(
          () => {
            setPlaying(true);
          },
          () => {
            setPlaying(false);
          },
        );
      } else {
        node.pause();
        setPlaying(false);
      }
    });
    watch.observe(node);
    return () => {
      watch.disconnect();
    };
  }, [seen, chosen]);

  const toggle = (): void => {
    const node = video.current;
    if (node === null) return;
    if (node.paused) {
      void node.play().then(() => {
        setPlaying(true);
      });
    } else {
      node.pause();
      setPlaying(false);
    }
  };

  const full = (): void => {
    void video.current?.requestFullscreen?.();
  };

  if (clip === undefined) return <></>;
  return (
    <section id="s-gameplay" className={shared.section} aria-labelledby="gameplay-title">
      <div className={shared.inner}>
        <SectionHead
          id="gameplay-title"
          number={GAMEPLAY.number}
          kicker={GAMEPLAY.kicker}
          title={GAMEPLAY.title}
          lede={GAMEPLAY.lede}
        />
        <div ref={ref} className={styles.player}>
          <div className={styles.screen}>
            <video
              key={clip.id}
              ref={video}
              className={styles.video}
              poster={`${CLIPS}/${clip.id}.webp`}
              src={seen ? `${CLIPS}/${clip.id}.mp4` : undefined}
              muted
              loop
              playsInline
              preload="none"
              aria-label={clip.title}
            />
            <span className={styles.scan} aria-hidden="true" />
            <div className={styles.caption} key={`caption-${clip.id}`}>
              <span className={styles.tag}>{clip.tag}</span>
              <h3 className={styles.clipTitle}>{clip.title}</h3>
              <p className={styles.clipLine}>{clip.line}</p>
            </div>
            <div className={styles.controls}>
              <button
                type="button"
                className={styles.control}
                onClick={toggle}
                aria-label={playing ? GAMEPLAY.pause : GAMEPLAY.play}
                data-testid="site-clip-toggle"
              >
                {playing ? <Pause size={18} /> : <Play size={18} />}
              </button>
              <button
                type="button"
                className={styles.control}
                onClick={full}
                aria-label={GAMEPLAY.full}
              >
                <Maximize2 size={18} />
              </button>
            </div>
          </div>

          <ul className={styles.strip}>
            {GAMEPLAY.clips.map((item, index) => (
              <li key={item.id} style={{ '--i': index } as React.CSSProperties}>
                <button
                  type="button"
                  className={cx(styles.thumb, item.id === chosen && styles.thumbOn)}
                  aria-pressed={item.id === chosen}
                  onClick={() => {
                    setChosen(item.id);
                  }}
                  data-testid={`site-clip-${item.id}`}
                >
                  <img src={`${CLIPS}/${item.id}.webp`} alt="" loading="lazy" />
                  <span className={styles.thumbText}>
                    <span className={styles.thumbTag}>{item.tag}</span>
                    {item.title}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
