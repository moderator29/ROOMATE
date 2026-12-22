/**
 * The jump on screen: its own scene over the game, the phase caption and the
 * altimeter along the top, the one button the moment asks for in the right
 * thumb's corner, steering under the left thumb, and the certificate at the
 * end.
 *
 * The jump is the sim's (`stepJump`); this steps it with the real frame time
 * and the player's presses, and hands the landing back to the desk, which
 * settles the session through the store. Nothing here touches money.
 */

import { useEffect, useRef, useState } from 'react';
import { ModelBoundary } from '../../scene/ModelBoundary.tsx';
import { Canvas, useFrame } from '@react-three/fiber';
import { NeutralToneMapping } from 'three';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  ChevronsDown,
  PersonStanding,
  Wind,
} from '../../ui/icons/index.ts';
import { ACTIVITY_COPY, LIGHTING, type CharacterId } from '@roomate/content';
import {
  NO_INPUT,
  jumpPrompt,
  stepJump,
  tandemAssist,
  type JumpInput,
  type JumpLanding,
  type JumpState,
} from '@roomate/sim';
import { Button, tap } from '../../ui/index.ts';
import { useActivityTheme } from '../../theme/contextTheme.ts';
import { useJump } from './jumpStore.ts';
import { JumpScene } from './JumpScene.tsx';
import styles from './jump.module.css';
import { useCoversWorld } from '../../perf/worldCovered.ts';
import { isTyping } from '../../input/typing.ts';
import { WorldLens } from '../../film4/WorldLens.tsx';

const COPY = ACTIVITY_COPY.jump;

/** The caption along the top for each phase. */
const CAPTION: Readonly<Record<JumpState['phase'], string>> = {
  briefing: COPY.briefing,
  'kit-up': COPY.kitUp,
  board: COPY.board,
  climb: COPY.climb,
  door: COPY.door,
  freefall: COPY.freefall,
  canopy: COPY.canopy,
  landed: '',
};

/**
 * How fast the jump runs against the wall clock: 1 in play. The screenshot
 * pass (`?debug=1&jumppace=4`) runs it faster, because software rendering
 * draws a few frames a second and the whole jump would take many minutes.
 */
const PACE = ((): number => {
  if (typeof window === 'undefined') return 1;
  const query = new URLSearchParams(window.location.search);
  const pace = Number(query.get('jumppace'));
  return query.get('debug') === '1' && pace > 0 && pace <= 10 ? pace : 1;
})();

/** Seconds on the grass before the landing is handed back. */
const SETTLE_SECONDS = 2.2;

interface Held {
  steer: number;
  press: Partial<Record<'jump' | 'pull' | 'flare', boolean>>;
}

/** Steps the jump every frame inside the canvas, and reports it a few times a second. */
function Stepper({
  jumpRef,
  held,
  onFrame,
}: {
  readonly jumpRef: { current: JumpState };
  readonly held: { readonly current: Held };
  readonly onFrame: (jump: JumpState) => void;
}): null {
  const since = useRef(0);
  useFrame((_, delta) => {
    const press = held.current.press;
    const input: JumpInput = {
      ...NO_INPUT,
      steer: held.current.steer,
      jump: press.jump === true,
      pull: press.pull === true,
      flare: press.flare === true,
    };
    held.current.press = {};
    const assisted = tandemAssist(jumpRef.current, input);
    jumpRef.current = stepJump(jumpRef.current, assisted, Math.min(delta, 0.1) * PACE);
    since.current += delta;
    if (since.current > 0.15) {
      since.current = 0;
      onFrame(jumpRef.current);
    }
  });
  return null;
}

export interface JumpExperienceProps {
  readonly characterId: CharacterId;
  /** Called once, a moment after touchdown, with how the landing went. */
  readonly onLanded: (landing: JumpLanding) => void;
  /** The certificate to show once the session is collected; null while it is not. */
  readonly certificate: {
    readonly line: string;
    readonly distance: number;
    readonly practice: number;
  } | null;
  readonly onDone: () => void;
}

export function JumpExperience({
  characterId,
  onLanded,
  certificate,
  onDone,
}: JumpExperienceProps): React.JSX.Element | null {
  const start = useJump((s) => s.jump);
  const publish = useJump((s) => s.set);
  const live = useRef<JumpState | null>(start);
  const held = useRef<Held>({ steer: 0, press: {} });
  const [view, setView] = useState<JumpState | null>(start);
  const handed = useRef(false);
  useActivityTheme('airport', true);
  useCoversWorld(start !== null);

  /*
   * Touchdown: let the moment land, then hand the landing back once. The
   * callback is read through a ref, so the desk re-rendering on the clock
   * never restarts the wait.
   */
  const landedWith = useRef(onLanded);
  landedWith.current = onLanded;
  const landing = view?.phase === 'landed' ? view.landing : null;
  useEffect(() => {
    if (landing === null || handed.current) return;
    const timer = window.setTimeout(() => {
      handed.current = true;
      landedWith.current(landing);
    }, SETTLE_SECONDS * 1000);
    return () => {
      window.clearTimeout(timer);
    };
  }, [landing]);

  /* Keyboard on desktop: arrows steer, space or enter is the button. */
  useEffect(() => {
    const down = (event: KeyboardEvent): void => {
      if (isTyping(event.target)) return;
      if (event.key === 'ArrowLeft') held.current.steer = -1;
      else if (event.key === 'ArrowRight') held.current.steer = 1;
      else if (event.key === ' ' || event.key === 'Enter') {
        held.current.press = { jump: true, pull: true, flare: true };
      } else return;
      event.preventDefault();
    };
    const up = (event: KeyboardEvent): void => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') held.current.steer = 0;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  const current = live.current;
  if (current === null || view === null) return null;
  /* Checked just above: the ref holds a jump for as long as this is on screen. */
  const jumpRef = live as { current: JumpState };
  const prompt = jumpPrompt(view);
  const steering = view.phase === 'canopy' || view.phase === 'freefall';
  const caption =
    view.phase === 'door' && view.kind === 'tandem' ? COPY.tandemCount : CAPTION[view.phase];

  return (
    <div className={styles.experience} data-testid="jump-experience" data-phase={view.phase}>
      <Canvas
        resize={{ offsetSize: true }}
        className={styles.canvas}
        dpr={[1, 2]}
        gl={{
          antialias: true,
          toneMapping: NeutralToneMapping,
          toneMappingExposure: LIGHTING.exposure,
          /* From two kilometres up, a field and a lake a few centimetres apart must not flicker. */
          logarithmicDepthBuffer: true,
        }}
        camera={{ fov: 55, near: 0.3, far: 9000, position: [-40, 4, 50] }}
      >
        <ModelBoundary name="jump scene" fade={false}>
          <JumpScene jumpRef={jumpRef} characterId={characterId} />
        </ModelBoundary>
        <Stepper
          jumpRef={jumpRef}
          held={held}
          onFrame={(jump) => {
            setView(jump);
            publish(jump);
          }}
        />
        <WorldLens />
      </Canvas>

      {caption === '' ? null : (
        <div className={styles.caption} role="status" data-testid="jump-caption">
          <span className={styles.captionIcon} aria-hidden>
            <Wind size={18} strokeWidth={2.4} />
          </span>
          <span>{caption}</span>
          {view.altitude > 1 ? (
            <span className={styles.altimeter} data-testid="jump-altitude">
              {Math.round(view.altitude)} m
            </span>
          ) : null}
        </div>
      )}

      {steering ? (
        <div className={styles.steer}>
          {([-1, 1] as const).map((side) => (
            <button
              key={side}
              type="button"
              className={styles.steerKey}
              aria-label={side < 0 ? COPY.steerLeft : COPY.steerRight}
              onPointerDown={() => {
                held.current.steer = side;
              }}
              onPointerUp={() => {
                held.current.steer = 0;
              }}
              onPointerLeave={() => {
                held.current.steer = 0;
              }}
            >
              {side < 0 ? (
                <ArrowLeft size={20} strokeWidth={2.6} />
              ) : (
                <ArrowRight size={20} strokeWidth={2.6} />
              )}
            </button>
          ))}
        </div>
      ) : null}

      {prompt !== null ? (
        <button
          type="button"
          className={styles.action}
          data-testid={`jump-${prompt}`}
          onClick={() => {
            tap();
            held.current.press = { [prompt]: true };
          }}
        >
          {prompt === 'jump' ? (
            <PersonStanding size={20} strokeWidth={2.6} aria-hidden />
          ) : (
            <ChevronsDown size={20} strokeWidth={2.6} aria-hidden />
          )}
          <span>
            {prompt === 'jump' ? COPY.jump : prompt === 'pull' ? COPY.pullButton : COPY.flareButton}
          </span>
        </button>
      ) : null}

      {view.phase === 'landed' && view.landing !== null && certificate === null ? (
        <div className={styles.landed} role="status">
          {view.landing.soft ? COPY.soft : COPY.roll}
        </div>
      ) : null}

      {certificate !== null ? (
        <div className={styles.certificate} data-testid="jump-certificate">
          <span className={styles.seal} aria-hidden>
            <Award size={24} strokeWidth={2.4} />
          </span>
          <p className={styles.certTitle}>{COPY.certificate}</p>
          <p className={styles.certLine}>{certificate.line}</p>
          <dl className={styles.certStats}>
            <div>
              <dt>{COPY.distance}</dt>
              <dd>{certificate.distance.toFixed(1)} m</dd>
            </div>
            <div>
              <dt>{ACTIVITY_COPY.card.practice}</dt>
              <dd>+{certificate.practice}</dd>
            </div>
          </dl>
          <Button variant="primary" size="m" block onClick={onDone} testId="jump-done">
            {ACTIVITY_COPY.card.collect}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
