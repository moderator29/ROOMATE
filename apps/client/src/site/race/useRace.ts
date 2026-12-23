/**
 * Runs the race on a canvas while it is on screen, and only then. React
 * hears about the few moments that change what is said; every frame in
 * between is drawn straight onto the canvas. With less motion nothing
 * glides: the same race is shown as a flip-book, one still at a time.
 */

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { lessMotion } from '../day/useScene.ts';
import { type Art, LANDS, loadArt, STRIDE } from './raceArt.ts';
import { paint, viewOf } from './racePaint.ts';
import { clock, type Phase, RACE, type Race, READY, start, step } from './raceRules.ts';

const STEP_S = 1 / 60;
/** The last few steps he left in the snow. */
const PRINTS = 14;
/** A print can be seen once he is this far past it, metres. */
const PAST = 0.12;
/** Things hit the ground this long after he slips. */
const LANDS_S = 0.62;
/** From here up a screen shows the larger street's detail, upright too. */
const DENSE = 2.5;
/** A frame that took longer than this is a tab coming back, not a race. */
const LONGEST_S = 0.1;
/** How long each still of the flip-book is held. */
const FLIP_S = 0.7;

export interface RaceNow {
  readonly phase: Phase;
  readonly time: number;
  readonly spills: number;
  readonly hurried: boolean;
}

export interface Racing {
  readonly canvas: RefObject<HTMLCanvasElement | null>;
  /** Two clocks, written straight to the page: his and hers. */
  readonly his: RefObject<HTMLSpanElement | null>;
  readonly hers: RefObject<HTMLSpanElement | null>;
  /** One screen away: the still under it may be asked for. */
  readonly near: boolean;
  /** The street is drawn: the still underneath can go. */
  readonly drawn: boolean;
  readonly now: RaceNow;
  readonly hurry: (on: boolean) => void;
  readonly again: () => void;
}

const said = ({ phase, time, spills, hurried }: Race): RaceNow => ({
  phase,
  time,
  spills,
  hurried,
});

export function useRace(): Racing {
  const canvas = useRef<HTMLCanvasElement>(null);
  const his = useRef<HTMLSpanElement>(null);
  const hers = useRef<HTMLSpanElement>(null);
  const race = useRef<Race>(READY);
  const thumb = useRef(false);
  const [now, setNow] = useState<RaceNow>(() => said(READY));
  const [drawn, setDrawn] = useState(false);
  const [close, setClose] = useState(false);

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
    const style = getComputedStyle(node);
    const [ink, snow, yolk] = [
      style.getPropertyValue('--site-ink').trim(),
      style.getPropertyValue('--site-snow').trim(),
      style.getPropertyValue('--site-gold').trim(),
    ];
    const feel = {
      clock: 0,
      fall: 0,
      camera: 0,
      home: 0,
      rush: 0,
      landed: 9,
      prints: [] as number[],
      ink,
      snow,
      yolk,
    };
    /** How the picture follows what happened: the rules know nothing of it. */
    const follow = (dt: number): void => {
      const { phase, since, x, time } = race.current;
      if (time === 0) Object.assign(feel, { camera: x, prints: [], landed: 9 });
      feel.clock += dt;
      feel.rush += ((phase === 'run' ? 1 : 0) - feel.rush) * (1 - Math.exp(-dt * 7));
      feel.fall += dt * (0.7 + feel.rush * 1.6);
      feel.landed = phase === 'fall' && since >= LANDS_S ? since - LANDS_S : 9;
      /* It gives him a little room when he hurries, and catches up with an ease. */
      feel.home = phase === 'home' ? feel.home + dt : 0;
      const ahead = x + (phase === 'home' ? 0.36 : phase === 'run' ? 0.42 : 0.06);
      feel.camera +=
        (ahead - feel.camera) *
        (1 - Math.exp(-dt * (phase === 'home' ? 2.4 : phase === 'run' ? 5.5 : 5)));
      if (phase === 'walk' || phase === 'run')
        for (const lands of LANDS[phase]) {
          const stride = STRIDE[phase];
          const print = Math.floor((x - PAST - lands) / stride) * stride + lands;
          if (print > (feel.prints.at(-1) ?? -1) + 0.05)
            feel.prints = [...feel.prints, print].slice(-PRINTS);
        }
    };
    const tell = (): void => {
      const { time } = race.current;
      if (his.current !== null) his.current.textContent = clock(time);
      if (hers.current !== null)
        hers.current.textContent = clock(
          Math.min(time, (RACE.course - RACE.ladyStart) / RACE.lady),
        );
    };

    const draw = (): void => {
      if (art === null) return;
      const [width, height] = [node.clientWidth, node.clientHeight];
      const dense = Math.min(2, window.devicePixelRatio);
      const [w, h] = [Math.round(width * dense), Math.round(height * dense)];
      if (node.width !== w || node.height !== h) [node.width, node.height] = [w, h];
      ctx.setTransform(dense, 0, 0, dense, 0, 0);
      paint(ctx, art, viewOf(width, height), race.current, feel);
      tell();
    };
    const tick = (at: number): void => {
      frame = 0;
      if (!shown || art === null) return;
      const passed = last === 0 ? 0 : Math.min(LONGEST_S, (at - last) / 1000);
      last = at;
      const was = race.current;
      for (spare += passed; spare >= STEP_S; spare -= STEP_S) {
        race.current = step(race.current, STEP_S, thumb.current);
        follow(STEP_S);
      }
      const is = race.current;
      if (is.phase !== was.phase) {
        /* The key he was held by is gone: a thumb still down is not the next race's. */
        if (is.phase === 'home') thumb.current = false;
        setNow(said(is));
      }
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
        setClose(true);
        void loadArt(node.clientHeight > node.clientWidth && window.devicePixelRatio < DENSE).then(
          (made) => {
            if (gone) return;
            art = made;
            draw();
            setDrawn(true);
            go();
          },
        );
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
  return { canvas, his, hers, near: close, drawn, now, hurry, again };
}
