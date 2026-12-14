/**
 * The thumb stick, drawn where the thumb lands (D-001, 14 December).
 *
 * The stick used to be a fixed 122 pixel disc in the corner, always drawn,
 * which on a phone held sideways is a third of the screen's height spent on
 * a control the player is not touching. Now the whole lower corner of the
 * thumb's side is the stick's zone: put a thumb down anywhere in it and the
 * pad appears under it, centred on the touch; lift it and the pad fades back
 * to a faint ghost in the corner that says a stick is there. Touch is the
 * main input, so this is a real control rather than a fallback, and nobody
 * has to look down to find it.
 *
 * It sits bottom left by default and can be mirrored to the right, which is
 * what the left-handed setting asks for. The zone keeps to the outer quarter
 * of the screen, so it never takes a touch meant for the room in the middle.
 */

import { useCallback, useRef, useState } from 'react';
import { MOVEMENT } from '@roomate/content';
import { cx } from '../ui/cx.ts';
import styles from './joystick.module.css';

/**
 * Travel of the knob from the centre, and the knob itself. The pad has to be
 * at least 2 * (RADIUS + KNOB / 2) across or the knob rides outside it at full
 * tilt. Both stay well above the 44 px minimum touch target.
 */
const RADIUS = 38;
const KNOB = 46;
const PAD = (RADIUS + KNOB / 2) * 2;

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

export function Joystick({ onChange, side = 'left' }: JoystickProps): React.JSX.Element {
  const zone = useRef<HTMLDivElement>(null);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const pointer = useRef<number | null>(null);
  const [held, setHeld] = useState<Held | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const update = useCallback(
    (clientX: number, clientY: number): void => {
      const from = origin.current;
      if (!from) return;
      const dx = clientX - from.x;
      const dy = clientY - from.y;
      const distance = Math.hypot(dx, dy);
      const clamped = Math.min(distance, RADIUS);
      const tilt = clamped / RADIUS;
      const nx = distance === 0 ? 0 : (dx / distance) * tilt;
      const ny = distance === 0 ? 0 : (dy / distance) * tilt;
      setKnob({ x: nx * RADIUS, y: ny * RADIUS });
      // Screen up is away from the camera, which is -z in camera-relative terms.
      onChange(nx, ny, tilt > MOVEMENT.runTilt);
    },
    [onChange],
  );

  const start = useCallback((e: React.PointerEvent<HTMLDivElement>): void => {
    const element = zone.current;
    if (element === null || pointer.current !== null) return;
    pointer.current = e.pointerId;
    element.setPointerCapture(e.pointerId);
    /*
     * The pad is centred on the thumb, but held wholly inside the zone: a
     * thumb that lands on the very edge of the glass still gets a pad it
     * can push in every direction.
     */
    const box = element.getBoundingClientRect();
    const half = PAD / 2;
    const x = Math.min(Math.max(e.clientX - box.left, half), box.width - half);
    const y = Math.min(Math.max(e.clientY - box.top, half), box.height - half);
    origin.current = { x: box.left + x, y: box.top + y };
    setHeld({ x, y });
    setKnob({ x: 0, y: 0 });
  }, []);

  const move = useCallback(
    (e: React.PointerEvent<HTMLDivElement>): void => {
      if (pointer.current !== e.pointerId) return;
      update(e.clientX, e.clientY);
    },
    [update],
  );

  const end = useCallback(
    (e: React.PointerEvent<HTMLDivElement>): void => {
      if (pointer.current !== e.pointerId) return;
      pointer.current = null;
      origin.current = null;
      setHeld(null);
      setKnob({ x: 0, y: 0 });
      onChange(0, 0, false);
    },
    [onChange],
  );

  return (
    <div
      ref={zone}
      className={cx(styles.zone, side === 'right' && styles.right)}
      data-testid="joystick"
      data-held={held === null ? undefined : ''}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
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
