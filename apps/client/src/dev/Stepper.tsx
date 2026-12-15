/**
 * Dev only: hands a `frameloop="never"` canvas's clock to
 * `window.roomateStep(seconds)`, which advances it in thirtieths of a
 * second. Only the last frame of a step is drawn, so a long step is cheap;
 * stepping one frame at a time draws every frame, for a capture.
 */

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';

const STEP = 1 / 30;

declare global {
  interface Window {
    roomateStep?: (seconds: number) => void;
  }
}

export function Stepper(): null {
  const advance = useThree((state) => state.advance);
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    let now = 0;
    const draw = gl.render.bind(gl);
    window.roomateStep = (seconds: number): void => {
      const frames = Math.max(1, Math.round(seconds / STEP));
      for (let i = 0; i < frames; i += 1) {
        now += STEP;
        gl.render = i === frames - 1 ? draw : (): void => undefined;
        advance(now, true);
      }
      gl.render = draw;
    };
    advance(0, true);
    return () => {
      gl.render = draw;
      delete window.roomateStep;
    };
  }, [advance, gl]);
  return null;
}
