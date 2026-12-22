/**
 * The thumb stick, drawn where the thumb lands (D-001, 14 December).
 *
 * The whole lower corner of the thumb's side is the stick's zone: put a
 * thumb down anywhere in it and the pad appears under it; lift it and the
 * pad fades back to a faint ghost in the corner that says a stick is there.
 * Touch is the main input, so this is a real control rather than a
 * fallback, and nobody has to look down to find it.
 *
 * It sits bottom left by default and can be mirrored to the right, which is
 * what the left-handed setting asks for.
 *
 * This file is only the drawing and the browser's events. What the stick
 * says is `stick.ts`, and it says "at rest" after every kind of ending:
 * a lift, a cancel, lost capture, a button going up somewhere the zone did
 * not see, the stick leaving the screen while held, and everything
 * `lifecycle.ts` calls a rest.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { STICK } from '@roomate/content';
import { cx } from '../ui/cx.ts';
import { thumbLifted } from './lift.ts';
import { onRest } from './lifecycle.ts';
import { padCentre, StickMachine, type PointerKind } from './stick.ts';
import styles from './joystick.module.css';

/**
 * The knob, and the pad it rides in. The pad has to be at least
 * 2 * (radius + KNOB / 2) across or the knob rides outside it at full tilt.
 * Both stay well above the 44 px minimum touch target.
 */
const KNOB = 46;
const PAD = (STICK.radiusPx + KNOB / 2) * 2;

/** Which bottom corner the stick lives in. */
export type JoystickSide = 'left' | 'right';

interface JoystickProps {
  readonly onChange: (x: number, z: number, run: boolean) => void;
  /**
   * Which thumb drives. Defaults to the left, so a caller that says nothing
   * gets exactly what it got before the setting existed.
   */
  readonly side?: JoystickSide;
}

interface Held {
  /** Where the pad's centre stands, in the zone's own pixels. */
  readonly x: number;
  readonly y: number;
}

function kindOf(pointerType: string): PointerKind {
  return pointerType === 'mouse' || pointerType === 'pen' ? pointerType : 'touch';
}

export function Joystick({ onChange, side = 'left' }: JoystickProps): React.JSX.Element {
  const zone = useRef<HTMLDivElement>(null);
  const machine = useMemo(() => new StickMachine(), []);
  const [held, setHeld] = useState<Held | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const changed = useRef(onChange);
  changed.current = onChange;

  /** Tell the game what the stick says now, and draw it. */
  const publish = useCallback((): void => {
    const { x, z, run } = machine.vector;
    changed.current(x, z, run);
    setKnob({ ...machine.knob });
    if (!machine.held) setHeld(null);
  }, [machine]);

  useEffect(() => {
    const stopRest = onRest((reason) => {
      /* The last finger off the glass ends a thumb's hold, never a mouse's. */
      if (reason === 'fingers-up' && machine.heldBy !== 'touch') return;
      if (machine.reset()) publish();
    });
    return () => {
      stopRest();
      /* Taken off the screen while held — boarding, a scene starting — is a
         let-go. Without this the last push outlived the stick. */
      machine.reset();
      changed.current(0, 0, false);
    };
  }, [machine, publish]);

  const start = useCallback(
    (e: React.PointerEvent<HTMLDivElement>): void => {
      const element = zone.current;
      if (element === null) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const took = machine.press({
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        kind: kindOf(e.pointerType),
        primary: e.isPrimary,
      });
      if (!took) return;
      element.setPointerCapture(e.pointerId);
      /* The pad is drawn wholly inside the zone; the stick's centre is the thumb. */
      const box = element.getBoundingClientRect();
      setHeld({
        x: padCentre(e.clientX - box.left, box.width, PAD),
        y: padCentre(e.clientY - box.top, box.height, PAD),
      });
      publish();
    },
    [machine, publish],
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
      thumbLifted(e.timeStamp);
      publish();
    },
    [machine, publish],
  );

  return (
    <div
      ref={zone}
      className={cx(styles.zone, side === 'right' && styles.right)}
      data-testid="joystick"
      data-hud-rest=""
      data-held={held === null ? undefined : ''}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onContextMenu={(e) => {
        e.preventDefault();
      }}
    >
      <div
        className={cx(styles.pad, held === null && styles.resting)}
        style={{
          width: PAD,
          height: PAD,
          ...(held === null
            ? {}
            : { left: held.x - PAD / 2, top: held.y - PAD / 2, right: 'auto', bottom: 'auto' }),
        }}
        data-testid="joystick-pad"
      >
        <div
          className={cx(styles.knob, held !== null && styles.knobHeld)}
          style={{
            width: KNOB,
            height: KNOB,
            transform: `translate(${String(knob.x)}px, ${String(knob.y)}px)`,
          }}
        />
      </div>
    </div>
  );
}
