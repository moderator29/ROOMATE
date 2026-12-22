/**
 * Runs the race on a canvas while it is on screen, and only then. React
 * hears about the few moments that change what is said; every frame in
 * between is drawn straight onto the canvas. With less motion nothing
 * glides: the same race is shown as a flip-book, one still at a time.
 */

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { lessMotion } from '../day/useScene.ts';
import { loadArt } from './raceArt.ts';
import { paint, viewOf, type Art } from './racePaint.ts';
import { READY, start, step, type Phase, type Race } from './raceRules.ts';

const STEP_S = 1 / 60;
/** A frame that took longer than this is a tab coming back, not a race. */
const LONGEST_S = 0.1;
/** How long each still of the flip-book is held. */
const FLIP_S = 0.7;

export interface RaceNow {
  readonly phase: Phase;
  readonly time: number;
  readonly spills: number;
}

export interface Racing {
  readonly canvas: RefObject<HTMLCanvasElement | null>;
  /** The street is drawn: the still underneath can go. */
  readonly drawn: boolean;
  readonly now: RaceNow;
  readonly hurry: (on: boolean) => void;
  readonly again: () => void;
}

const said = ({ phase, time, spills }: Race): RaceNow => ({ phase, time, spills });

export function useRace(): Racing {
  const canvas = useRef<HTMLCanvasElement>(null);
  const race = useRef<Race>(READY);
  const thumb = useRef(false);
  const [now, setNow] = useState<RaceNow>(() => said(READY));
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const node = canvas.current;
    const ctx = node?.getContext('2d') ?? null;
    if (node === null || ctx === null) return undefined;
    let art: Art | null = null;
    let asked = false;
    let gone = false;
    let frame = 0;
    let last = 0;
    let spare = 0;
    let held = 0;
    let shown = false;
    const flip = lessMotion();

    const draw = (): void => {
      if (art === null) return;
      const [width, height] = [node.clientWidth, node.clientHeight];
      const dense = Math.min(2, window.devicePixelRatio);
      const [w, h] = [Math.round(width * dense), Math.round(height * dense)];
      if (node.width !== w || node.height !== h) [node.width, node.height] = [w, h];
      ctx.setTransform(dense, 0, 0, dense, 0, 0);
      paint(ctx, art, viewOf(width, height), race.current);
    };
    const tick = (at: number): void => {
      frame = 0;
      if (!shown || art === null) return;
      const passed = last === 0 ? 0 : Math.min(LONGEST_S, (at - last) / 1000);
      last = at;
      const was = race.current;
      for (spare += passed; spare >= STEP_S; spare -= STEP_S)
        race.current = step(race.current, STEP_S, thumb.current);
      const is = race.current;
      if (is.phase !== was.phase) setNow(said(is));
      held += passed;
      if (!flip || held >= FLIP_S || is.phase !== was.phase) {
        held = 0;
        draw();
      }
      frame = window.requestAnimationFrame(tick);
    };
    const go = (): void => {
      last = 0;
      if (shown && art !== null && frame === 0) frame = window.requestAnimationFrame(tick);
    };

    /* Its pictures are asked for one screen before it, and let go two after. */
    const near = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting !== true || asked) return;
        asked = true;
        void loadArt().then((made) => {
          if (gone) return;
          art = made;
          draw();
          setDrawn(true);
          go();
        });
      },
      { rootMargin: '100% 0px' },
    );
    /* He sets off when most of the street can be seen, and waits when it cannot. */
    const seen = new IntersectionObserver(
      ([entry]) => {
        shown = (entry?.intersectionRatio ?? 0) > 0.55;
        if (!shown) {
          thumb.current = false;
          return;
        }
        race.current = start(race.current);
        setNow(said(race.current));
        go();
      },
      { threshold: [0, 0.55, 0.6] },
    );
    const size = new ResizeObserver(draw);
    near.observe(node);
    seen.observe(node);
    size.observe(node);
    return () => {
      gone = true;
      near.disconnect();
      seen.disconnect();
      size.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, []);

  const hurry = useCallback((on: boolean) => {
    thumb.current = on;
  }, []);
  const again = useCallback(() => {
    race.current = start(READY);
    setNow(said(race.current));
  }, []);
  return { canvas, drawn, now, hurry, again };
}
