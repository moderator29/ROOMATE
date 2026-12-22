/**
 * It is snowing in the hero. A light canvas over the street: near flakes
 * fall faster and larger than far ones, so the still picture gets its depth
 * back. It draws only while the hero is on screen, and not at all for a
 * reader who asked for less motion.
 */

import { useEffect, useRef } from 'react';
import { lessMotion } from '../day/useScene.ts';
import styles from './hero.module.css';

const FLAKES = 64;
const FRAME_CAP_MS = 50;

interface Flake {
  /** Across and down, 0 to 1 of the canvas. */
  x: number;
  y: number;
  /** 0 is far, 1 is near. */
  readonly near: number;
  readonly sway: number;
}

export function Snowfall(): React.JSX.Element {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const pen = canvas?.getContext('2d') ?? null;
    if (canvas === null || pen === null || lessMotion()) return;
    const flakes: Flake[] = Array.from({ length: FLAKES }, () => ({
      x: Math.random(),
      y: Math.random(),
      near: Math.random() ** 2,
      sway: Math.random() * 6.28,
    }));
    const snow = getComputedStyle(canvas).color;
    let frame = 0;
    let before = 0;
    const size = (): void => {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
    };
    const draw = (now: number): void => {
      frame = window.requestAnimationFrame(draw);
      const step = Math.min(FRAME_CAP_MS, now - before) / 1000;
      before = now;
      pen.clearRect(0, 0, canvas.width, canvas.height);
      pen.fillStyle = snow;
      for (const flake of flakes) {
        flake.y += step * (0.035 + flake.near * 0.1);
        if (flake.y > 1.02) {
          flake.y = -0.02;
          flake.x = Math.random();
        }
        const drift = Math.sin(now / 1900 + flake.sway) * (6 + flake.near * 16);
        pen.globalAlpha = 0.55 + flake.near * 0.4;
        pen.beginPath();
        pen.arc(
          flake.x * canvas.width + drift,
          flake.y * canvas.height,
          1.2 + flake.near * 4.4,
          0,
          6.283,
        );
        pen.fill();
      }
    };
    const watcher = new IntersectionObserver(([entry]) => {
      window.cancelAnimationFrame(frame);
      if (entry?.isIntersecting === true) frame = window.requestAnimationFrame(draw);
    });
    size();
    watcher.observe(canvas);
    window.addEventListener('resize', size);
    return () => {
      watcher.disconnect();
      window.removeEventListener('resize', size);
      window.cancelAnimationFrame(frame);
    };
  }, []);
  return <canvas ref={ref} className={styles.snowfall} aria-hidden="true" />;
}
