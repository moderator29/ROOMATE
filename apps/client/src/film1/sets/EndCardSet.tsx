/**
 * The end card, the family's signature: the wordmark settles, the motto's
 * last line comes up under it with its gold underline drawn in, and one
 * raccoon leans in from the edge — the Freeloader, with the fridge's last
 * yoghurt, caught one more time.
 */

import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { AgXToneMapping } from 'three';
import { MEET_FPS, MEET_MOTTO, meetSet } from '@roomate/content';
import { CharacterRig } from '../../scene/CharacterRig.tsx';
import { ModelBoundary, ShownAtOnce } from '../../scene/ModelBoundary.tsx';
import type { Motion } from '../../scene/motion.ts';
import { filmSeconds, smooth, useFilmFrame } from '../clock.ts';
import styles from './endCard.module.css';

const SET = meetSet('endcard');
const PEEK = { in: 2.2, caught: 3.5, out: 5.3 } as const;
const CARRY = ['yoghurt-pot'] as const;

/** He leans in from beyond the right edge, sees us, freezes, and slides back out. */
function Peeker(): React.JSX.Element {
  const motion = useRef<Motion>({ x: 1.9, z: 0, facing: -Math.PI / 2, speed: 0, action: null });
  useFrame(({ camera }) => {
    const s = filmSeconds() - SET.from;
    const lean = smooth(s, PEEK.in, PEEK.in + 0.7) * (1 - smooth(s, PEEK.out, PEEK.out + 0.5));
    const m = motion.current;
    m.x = 2.2 - lean * 0.62;
    m.z = 0;
    m.facing = s < PEEK.caught ? -Math.PI / 2 : -Math.PI / 2 + 1.0;
    m.clip = s < PEEK.caught ? 'sneak' : 'caught-freeze';
    m.action = null;
    m.expression = s < PEEK.caught ? 'happy' : 'guilty';
    camera.position.set(0, 0.86, 3.1);
    camera.lookAt(0, 0.8, 0);
  });
  return <CharacterRig characterId="freeloader" motion={motion} carrying={CARRY} />;
}

export function EndCardSet(): React.JSX.Element {
  const frame = useFilmFrame();
  const s = frame / MEET_FPS - SET.from;
  const settle = smooth(s, 0.2, 1.3);
  const turn = smooth(s, 1.0, 1.7);
  const underline = smooth(s, 1.6, 2.4);
  const sub = smooth(s, 2.0, 2.6);
  const last = MEET_MOTTO[MEET_MOTTO.length - 1] ?? '';
  const camera = useMemo(
    () => ({ fov: 30, near: 0.05, far: 40, position: [0, 0.6, 3.1] as const }),
    [],
  );
  return (
    <div className={styles.card}>
      <div className={styles.words}>
        <img
          className={styles.mark}
          src="/brand/wordmark.svg"
          alt="ROOMATE"
          style={{
            opacity: settle,
            transform: `translateY(${String((1 - settle) * -18)}px) scale(${String(1.06 - 0.06 * settle)})`,
          }}
        />
        <p className={styles.turn} style={{ opacity: turn }}>
          {last}
          <span
            className={styles.underline}
            style={{ transform: `scaleX(${String(underline)})` }}
          />
        </p>
        <p className={styles.sub} style={{ opacity: sub }}>
          Life in the Trenches
        </p>
      </div>
      <div className={styles.stage}>
        <Canvas
          dpr={typeof window === 'undefined' ? 1 : window.devicePixelRatio}
          gl={{
            antialias: true,
            alpha: true,
            preserveDrawingBuffer: true,
            toneMapping: AgXToneMapping,
          }}
          camera={{ ...camera, position: [...camera.position] }}
        >
          <ambientLight intensity={0.7} />
          <directionalLight position={[-2, 3, 4]} intensity={2.2} color="#ffe9cf" />
          <directionalLight position={[3, 1.5, -2]} intensity={1.2} color="#9fb8ff" />
          <ShownAtOnce value>
            <ModelBoundary name="end card raccoon">
              <Peeker />
            </ModelBoundary>
          </ShownAtOnce>
        </Canvas>
      </div>
    </div>
  );
}
