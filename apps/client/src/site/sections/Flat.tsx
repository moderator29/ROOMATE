/**
 * Half past seven: through the window.
 *
 * The section's title is painted on the front of the building. Scrolling
 * walks the reader up to the lit window, through the glass and into the
 * flat, where four things can be asked about. The wall has the window cut
 * out of it and the room stands behind, so the whole move is two
 * transforms. With less motion asked for, the reader is simply inside.
 */

import { useRef, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { vars } from '../../ui/style.ts';
import { FLAT } from '../copy/story.ts';
import { span, useScene } from '../day/useScene.ts';
import {
  FACADE,
  FACADE_GLASS,
  FLAT_FIRST,
  FLAT_ROOM,
  FLAT_SPOTS,
} from '../media/landingPictures.ts';
import { placed } from '../media/place.ts';
import place from '../media/place.module.css';
import scene from '../media/scene.module.css';
import { TwoWay } from '../media/TwoWay.tsx';
import styles from './flat.module.css';

export function Flat(): React.JSX.Element {
  const [open, setOpen] = useState<string | null>(null);
  const [inside, setInside] = useState(false);
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const wall = useRef<HTMLDivElement>(null);
  const glass = useRef<HTMLSpanElement>(null);
  const room = useRef<HTMLDivElement>(null);

  useScene(section, (p) => {
    const [view, front, pane, back] = [stage.current, wall.current, glass.current, room.current];
    if (view === null || front === null || pane === null || back === null) return;
    const walk = span(p, 0.04, 0.72);
    /* Layout boxes, not rects: they do not move with the transform. */
    const x = pane.offsetLeft + pane.offsetWidth / 2;
    const y = pane.offsetTop + pane.offsetHeight / 2;
    const through =
      Math.max(view.clientWidth / pane.offsetWidth, view.clientHeight / pane.offsetHeight) * 1.12;
    /* Even steps in size read as an even walk. */
    const size = through ** walk;
    const centred = (size - 1) / (through - 1);
    const dx = (view.clientWidth / 2 - front.offsetLeft - x) * centred;
    const dy = (view.clientHeight / 2 - front.offsetTop - y) * centred;
    front.style.transformOrigin = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    front.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${size.toFixed(4)})`;
    front.style.visibility = walk >= 1 ? 'hidden' : 'visible';
    /* Whoever is at the window stays in it, and the room slides to its place as it opens. */
    const [fx, fy] = FLAT_FIRST[view.clientWidth > view.clientHeight ? 'wide' : 'tall'];
    const slide = 1 - walk;
    const sx = (front.offsetLeft + x - back.offsetLeft - (fx / 100) * back.offsetWidth) * slide;
    const sy = (front.offsetTop + y - back.offsetTop - (fy / 100) * back.offsetHeight) * slide;
    back.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
    setInside(p > 0.7);
  });

  const line = FLAT.spots.find((spot) => spot.id === open);
  return (
    <section ref={section} id="s-flat" className={styles.flat} aria-labelledby="flat-title">
      <div ref={stage} className={cx(scene.stage, styles.stage)} data-scene="">
        <div ref={room} className={cx(scene.box, styles.room)}>
          <TwoWay picture={FLAT_ROOM} alt={FLAT.sceneLabel} className={scene.picture} />
          <ul className={cx(styles.spots, inside && styles.on)} aria-label={FLAT.spotsLabel}>
            {FLAT.spots.map((spot, index) => {
              const at = FLAT_SPOTS[spot.id];
              if (at === undefined) return null;
              return (
                <li
                  key={spot.id}
                  className={cx(place.point, styles.spot)}
                  style={{ ...placed(at), ...vars({ '--i': String(index) }) }}
                >
                  <button
                    type="button"
                    className={styles.tag}
                    aria-pressed={open === spot.id}
                    onClick={() => {
                      setOpen(open === spot.id ? null : spot.id);
                    }}
                    data-testid={`site-flat-${spot.id}`}
                  >
                    {spot.name}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div ref={wall} className={cx(scene.box, styles.wall)} style={placed(FACADE_GLASS)}>
          <TwoWay picture={FACADE} alt="" className={cx(scene.picture, styles.brick)} />
          <span ref={glass} className={cx(place.rect, styles.glass)} aria-hidden="true" />
          <div className={styles.paint}>
            <h2 id="flat-title" className={styles.title}>
              {FLAT.title}
            </h2>
            <p className={styles.lede}>{FLAT.lede}</p>
          </div>
        </div>

        <p className={cx(styles.line, inside && styles.on)} role="status">
          <span key={line?.id ?? 'hint'}>{line?.line ?? FLAT.hint}</span>
        </p>
      </div>
    </section>
  );
}
