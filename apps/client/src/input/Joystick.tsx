/**
 * The thumb stick (D-001, 14 December; made to follow the thumb, 22 December).
 *
 * How it stands is the player's choice (`STICK_MODES`):
 * - Move: put a thumb down anywhere in the zone and the stick is under it.
 *   Go past the rim and it comes along. Lift, and it fades to a light ghost
 *   in the corner that says a stick is there.
 * - Fixed: it stays in its corner, and only the ground round it is the stick's.
 * - Off: it works as Move does and nothing is ever drawn.
 *
 * Its side, size, strength and feel come from the profile too, so every
 * screen with a stick obeys the same settings without being told.
 *
 * This file is only the drawing and the browser's events. What the stick
 * says is `stick.ts`, and it says "at rest" after every kind of ending: a
 * lift, a cancel, lost capture, a button going up somewhere the zone did not
 * see, the stick leaving the screen while held, and everything
 * `lifecycle.ts` calls a rest.
 *
 * A moving thumb never renders React: the knob is written straight to the
 * page in the same event, so it cannot lag behind the finger.
 */

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { STICK, STICK_SCALE, STICK_SHAPES, STICK_STRENGTH } from '@roomate/content';
import { useProfile } from '../state/profile.ts';
import { cx } from '../ui/cx.ts';
import { haptic } from '../ui/haptics.ts';
import { byAKey } from './keysOnGlass.ts';
import { thumbLifted } from './lift.ts';
import { inputSuspended, onFreed, onRest } from './lifecycle.ts';
import { oursToMove } from './oursToMove.ts';
import { clickForSecondThumb } from './secondThumb.ts';
import { heldToWalk } from './walking.ts';
import { StickMachine, type PointerKind, type Spot } from './stick.ts';
import styles from './joystick.module.css';

/** Which bottom corner the stick lives in. */
export type JoystickSide = 'left' | 'right';

interface JoystickProps {
  /** What the stick says, and how many pixels the thumb is from its middle. */
  readonly onChange: (x: number, z: number, run: boolean, outPx: number) => void;
  /** Which thumb drives. Left out, it is the side chosen in Settings. */
  readonly side?: JoystickSide | undefined;
  /** To try in Settings: the zone is the whole of the box it is put in. */
  readonly trial?: boolean | undefined;
}

function kindOf(pointerType: string): PointerKind {
  return pointerType === 'mouse' || pointerType === 'pen' ? pointerType : 'touch';
}

function middleOf(element: Element): Spot {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

export function Joystick({ onChange, side, trial = false }: JoystickProps): React.JSX.Element {
  const mode = useProfile((s) => s.settings.stickMode);
  const size = useProfile((s) => s.settings.stickSize);
  const look = useProfile((s) => s.settings.stickLook);
  const feel = useProfile((s) => s.settings.stickFeel);
  const chosenSide = useProfile((s) => s.settings.stickSide);

  const zone = useRef<HTMLDivElement>(null);
  const pad = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  /** The zone's own corner on the glass, read once at each press. */
  const origin = useRef<Spot>({ x: 0, y: 0 });
  const radius = STICK.radiusPx * STICK_SCALE[size];
  const knobPx = STICK.knobPx * STICK_SCALE[size];
  const machine = useMemo(
    () => new StickMachine({ radius, shape: STICK_SHAPES[feel] }),
    [radius, feel],
  );
  const changed = useRef(onChange);
  changed.current = onChange;

  /** Tell the game what the stick says now, and draw it. */
  const publish = useCallback((): void => {
    const { x, z, run } = machine.vector;
    changed.current(x, z, run, machine.outPx);
    if (!trial) heldToWalk('stick', machine.held && !inputSuspended());

    const ground = zone.current;
    if (ground === null) return;
    /* The moment he breaks into a run is felt once, under the thumb. */
    if (run && !('run' in ground.dataset)) haptic('edge');
    ground.toggleAttribute('data-held', machine.held);
    ground.toggleAttribute('data-push', x !== 0 || z !== 0);
    ground.toggleAttribute('data-run', run);

    if (knob.current !== null) {
      const at = machine.knob;
      knob.current.style.transform = `translate3d(${String(at.x)}px, ${String(at.y)}px, 0)`;
    }
    if (pad.current === null || !machine.held) return;
    if (x !== 0 || z !== 0) {
      pad.current.style.setProperty('--heading', `${String(Math.atan2(x, -z))}rad`);
    }
    if (mode === 'move') {
      const { x: cx, y: cy } = machine.centre;
      pad.current.style.transform = `translate3d(${String(cx - origin.current.x)}px, ${String(cy - origin.current.y)}px, 0)`;
    }
  }, [machine, mode, trial]);

  useEffect(() => {
    const stopRest = onRest((reason) => {
      /* The last finger off the glass ends a thumb's hold, never a mouse's. */
      if (reason === 'fingers-up' && machine.heldBy !== 'touch') return;
      if (reason === 'overlay' ? machine.setAside() : machine.reset()) publish();
    });
    const stopFreed = onFreed(() => {
      if (machine.takeUp()) publish();
    });
    return () => {
      stopRest();
      stopFreed();
      /* Taken off the screen while held (boarding, a scene starting) is a
         let-go. Without this the last push outlived the stick. */
      machine.reset();
      publish();
    };
  }, [machine, publish]);

  /* The other thumb's buttons, while this one walks. */
  useEffect(() => (zone.current === null ? undefined : oursToMove(zone.current)), []);

  useEffect(
    () => (trial ? undefined : clickForSecondThumb(() => machine.heldBy !== null)),
    [machine, trial],
  );

  const start = useCallback(
    (e: React.PointerEvent<HTMLDivElement>): void => {
      const element = zone.current;
      if (element === null) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (byAKey(e.clientX, e.clientY)) return;
      const took = machine.press({
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        kind: kindOf(e.pointerType),
        primary: e.isPrimary,
        ...(mode === 'fixed' && pad.current !== null
          ? { centre: middleOf(pad.current) }
          : {
              room: Math.min(
                e.clientX,
                window.innerWidth - e.clientX,
                window.innerHeight - e.clientY,
              ),
            }),
      });
      if (!took) return;
      element.setPointerCapture(e.pointerId);
      const box = element.getBoundingClientRect();
      origin.current = { x: box.left, y: box.top };
      publish();
    },
    [machine, mode, publish],
  );

  const move = useCallback(
    (e: React.PointerEvent<HTMLDivElement>): void => {
      /* A mouse whose button came up outside the window: the move says so. */
      if (e.pointerType === 'mouse' && e.buttons === 0) {
        if (machine.release(e.pointerId)) publish();
        return;
      }
      if (machine.move(e.pointerId, e.clientX, e.clientY)) publish();
    },
    [machine, publish],
  );

  const end = useCallback(
    (e: React.PointerEvent<HTMLDivElement>): void => {
      if (!machine.release(e.pointerId)) return;
      if (!trial) thumbLifted(e.timeStamp);
      publish();
    },
    [machine, publish, trial],
  );

  const strength = STICK_STRENGTH[look];

  return (
    <div
      ref={zone}
      className={cx(
        styles.zone,
        (side ?? chosenSide) === 'right' && styles.right,
        mode === 'fixed' && styles.fixed,
        trial && styles.trial,
      )}
      style={
        {
          '--pad': `${String(radius * 2 + knobPx)}px`,
          '--knob': `${String(knobPx)}px`,
          '--rest': strength.rest,
          '--held': strength.held,
        } as React.CSSProperties
      }
      data-testid={trial ? 'joystick-trial' : 'joystick'}
      data-mode={mode}
      data-hud-rest=""
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onContextMenu={(e) => {
        e.preventDefault();
      }}
    >
      {mode === 'move' ? (
        <div className={styles.ghost} data-testid="joystick-pad" aria-hidden="true">
          <span className={styles.ghostKnob} />
        </div>
      ) : null}
      {mode === 'off' ? null : (
        /* A new one for each mode: Move leaves its last place written on the pad. */
        <div
          key={mode}
          ref={pad}
          className={styles.pad}
          data-testid={mode === 'fixed' ? 'joystick-pad' : 'joystick-live'}
          aria-hidden="true"
        >
          <div className={styles.face}>
            <span className={styles.rim} />
            <span className={styles.heading} />
            <div ref={knob} className={styles.knob} />
          </div>
        </div>
      )}
    </div>
  );
}
