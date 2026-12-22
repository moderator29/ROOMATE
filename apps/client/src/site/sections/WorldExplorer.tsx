/**
 * The city as a snowed-over model you can push about. Colour is where a
 * player can go today; everything else is still under the snow. Under it
 * runs a strip of photographs taken in the game, one a place: the strip and
 * the map are one control, so swiping to a photograph flies the map there,
 * and pressing a pin brings its photograph up.
 *
 * The map is painted once (`world/mapPaint.ts`) and only ever moved, so
 * dragging it costs a phone nothing but a composite.
 */

import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { cx } from '../../ui/cx.ts';
import { CameraOff, ChevronLeft, ChevronRight } from '../../ui/icons/site.ts';
import { vars } from '../../ui/style.ts';
import { WORLD } from '../copy/sections.ts';
import { Still, taken } from '../media/Still.tsx';
import { PlayKey } from '../PlayKey.tsx';
import { lessMotion } from '../day/useScene.ts';
import { useInView } from '../useInView.ts';
import { paintCity } from '../world/mapPaint.ts';
import { SHEET, pinAt } from '../world/mapPlan.ts';
import { SectionHead } from './SectionHead.tsx';
import { StatusBadge } from './StatusBadge.tsx';
import shared from './sections.module.css';
import screen from './screen.module.css';
import styles from './world.module.css';

/** The most pixels the painted city may take, so a phone's memory is safe. */
const MAX_PIXELS = 9_000_000;
/** How far a flick carries the map, in seconds of its speed. */
const GLIDE_S = 0.22;
/** Neighbours in the middle of town stand on longer poles, clear of each other. */
const POLES: Readonly<Record<string, { readonly pole: string; readonly hang: string }>> = {
  'market-row': { pole: '74px', hang: '26%' },
  flat: { pole: '58px', hang: '90%' },
};

interface Drag {
  readonly id: number;
  readonly fromX: number;
  readonly fromY: number;
  readonly x: number;
  readonly y: number;
  lastX: number;
  lastAt: number;
  speed: number;
}

export function WorldExplorer(): React.JSX.Element {
  const [chosen, setChosen] = useState(0);
  const [near, seen] = useInView<HTMLDivElement>('60% 0px 60% 0px');
  const view = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const rail = useRef<HTMLOListElement>(null);
  const offset = useRef({ x: 0, y: 0 });
  const drag = useRef<Drag | null>(null);
  const place = WORLD.places[chosen] ?? WORLD.places[0];

  /** Moves the sheet, never past its own edges. */
  const move = useCallback((x: number, y: number) => {
    const [frame, paper] = [view.current, sheet.current];
    if (frame === null || paper === null) return;
    const clamp = (value: number, room: number): number =>
      room >= 0 ? room / 2 : Math.min(0, Math.max(room, value));
    offset.current = {
      x: clamp(x, frame.clientWidth - paper.offsetWidth),
      y: clamp(y, frame.clientHeight - paper.offsetHeight),
    };
    paper.style.transform = `translate3d(${String(offset.current.x)}px, ${String(offset.current.y)}px, 0)`;
  }, []);

  const flyTo = useCallback(
    (id: string) => {
      const [frame, paper] = [view.current, sheet.current];
      if (frame === null || paper === null) return;
      const pin = pinAt(id);
      move(
        frame.clientWidth / 2 - pin.x * paper.offsetWidth,
        frame.clientHeight * 0.52 - pin.y * paper.offsetHeight,
      );
    },
    [move],
  );

  useEffect(() => {
    if (!seen || canvas.current === null || sheet.current === null) return;
    const ratio = Math.min(2, window.devicePixelRatio);
    const wanted = (sheet.current.offsetWidth / SHEET.width) * ratio;
    const most = Math.sqrt(MAX_PIXELS / (SHEET.width * SHEET.height));
    paintCity(canvas.current, Math.min(wanted, most));
  }, [seen]);

  useEffect(() => {
    if (place === undefined) return;
    flyTo(place.plot);
    const again = (): void => {
      flyTo(place.plot);
    };
    window.addEventListener('resize', again);
    return () => {
      window.removeEventListener('resize', again);
    };
  }, [place, flyTo]);

  /** The photograph nearest the strip's reading edge is the chosen place. */
  const read = (): void => {
    const strip = rail.current;
    if (strip === null) return;
    const edge = strip.getBoundingClientRect().left + strip.clientWidth / 2;
    let best = 0;
    let gap = Infinity;
    [...strip.children].forEach((child, index) => {
      const box = child.getBoundingClientRect();
      const away = Math.abs(box.left + box.width / 2 - edge);
      if (away < gap) {
        gap = away;
        best = index;
      }
    });
    setChosen(best);
  };

  const show = (index: number): void => {
    const strip = rail.current;
    const child = strip?.children[index];
    if (strip === null || !(child instanceof HTMLElement)) return;
    strip.scrollTo({
      left: child.offsetLeft - (strip.clientWidth - child.offsetWidth) / 2,
      behavior: lessMotion() ? 'auto' : 'smooth',
    });
  };

  const down = (event: PointerEvent<HTMLDivElement>): void => {
    if (event.target instanceof Element && event.target.closest('button') !== null) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      id: event.pointerId,
      fromX: event.clientX,
      fromY: event.clientY,
      ...offset.current,
      lastX: event.clientX,
      lastAt: event.timeStamp,
      speed: 0,
    };
    sheet.current?.classList.add(styles.held ?? '');
  };
  const drift = (event: PointerEvent<HTMLDivElement>): void => {
    const held = drag.current;
    if (held?.id !== event.pointerId) return;
    const dt = Math.max(1, event.timeStamp - held.lastAt) / 1000;
    held.speed = held.speed * 0.6 + ((event.clientX - held.lastX) / dt) * 0.4;
    held.lastX = event.clientX;
    held.lastAt = event.timeStamp;
    move(held.x + event.clientX - held.fromX, held.y + event.clientY - held.fromY);
  };
  const up = (event: PointerEvent<HTMLDivElement>): void => {
    const held = drag.current;
    if (held?.id !== event.pointerId) return;
    drag.current = null;
    sheet.current?.classList.remove(styles.held ?? '');
    move(offset.current.x + held.speed * GLIDE_S, offset.current.y);
  };

  return (
    <section
      id="s-world"
      className={cx(shared.section, shared.noon, styles.world)}
      aria-labelledby="world-title"
    >
      <div className={cx(screen.screen, styles.first)} data-scene="">
        <div className={styles.across}>
          <SectionHead
            id="world-title"
            title={WORLD.title}
            lede={WORLD.lede}
            className={screen.head}
          />
        </div>

        <div ref={near} className={styles.stage}>
          <div
            ref={view}
            className={styles.view}
            role="group"
            aria-label={WORLD.mapLabel}
            onPointerDown={down}
            onPointerMove={drift}
            onPointerUp={up}
            onPointerCancel={up}
          >
            <div ref={sheet} className={styles.sheet}>
              <canvas
                ref={canvas}
                className={cx(styles.city, seen && styles.cityOn)}
                aria-hidden="true"
              />
              <ul className={styles.pins}>
                {WORLD.places.map((spot, index) => {
                  const pin = pinAt(spot.plot);
                  const pole = POLES[spot.id];
                  return (
                    <li
                      key={spot.id}
                      className={cx(styles.pin, index === chosen && styles.pinOn)}
                      style={vars({
                        '--x': `${String(pin.x * 100)}%`,
                        '--y': `${String(pin.y * 100)}%`,
                        ...(pole === undefined
                          ? {}
                          : { '--pole-wide': pole.pole, '--hang-wide': pole.hang }),
                      })}
                    >
                      <button
                        type="button"
                        className={styles.name}
                        aria-pressed={index === chosen}
                        onClick={() => {
                          show(index);
                        }}
                      >
                        <StatusBadge status={spot.status} label={spot.name} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </div>
      <p className={styles.key}>{WORLD.key}</p>

      <div className={styles.strip}>
        <ol ref={rail} className={styles.rail} onScroll={read} aria-label={WORLD.pick}>
          {WORLD.places.map((spot, index) => (
            <li key={spot.id} className={cx(styles.place, index === chosen && styles.placeOn)}>
              {taken(spot.picture) ? (
                <div className={styles.print}>
                  <Still
                    id={spot.picture}
                    tall={spot.tall}
                    alt={spot.alt}
                    sizes="(max-width: 700px) 86vw, (max-width: 1200px) 74vw, 1080px"
                    className={styles.photo}
                  />
                </div>
              ) : (
                <div className={styles.unshot}>
                  <p className={styles.sign} aria-hidden="true">
                    {spot.name}
                  </p>
                  <p className={styles.note}>
                    <CameraOff size={20} />
                    {WORLD.unshot}
                  </p>
                </div>
              )}
              <div className={styles.words}>
                <h3>{spot.name}</h3>
                <p>{spot.line}</p>
                <p className={styles.things}>{spot.things.join('. ')}.</p>
                {spot.status === 'available' ? (
                  <PlayKey label={WORLD.explore} size="compact" tone="ink" />
                ) : (
                  <p className={styles.building}>{WORLD.building}</p>
                )}
              </div>
            </li>
          ))}
        </ol>
        <div className={styles.steps}>
          <button
            type="button"
            className={styles.step}
            aria-label={WORLD.previous}
            disabled={chosen === 0}
            onClick={() => {
              show(chosen - 1);
            }}
          >
            <ChevronLeft size={22} />
          </button>
          <button
            type="button"
            className={styles.step}
            aria-label={WORLD.next}
            disabled={chosen === WORLD.places.length - 1}
            onClick={() => {
              show(chosen + 1);
            }}
          >
            <ChevronRight size={22} />
          </button>
        </div>
      </div>
    </section>
  );
}
