/**
 * The thumb stick, inside the thumb zone and clear of the home bar. Touch is
 * the main input, so this is a real control rather than a fallback: it
 * appears wherever the thumb lands inside its pad, which is what stops a
 * player having to look down to find it.
 *
 * It sits bottom left by default and can be mirrored to the right, which is
 * what the left-handed setting asks for. Mirroring is a real swap of the
 * safe-area edge, not a transform: a flipped stick has to respect the
 * rounded corner on the side it has moved to.
 */

import { useCallback, useRef, useState } from 'react';
import { MOVEMENT } from '@roomate/content';

/**
 * Travel of the knob from the centre, and the knob itself. The pad has to be
 * at least 2 * (RADIUS + KNOB / 2) across or the knob rides outside it at full
 * tilt. Both stay well above the 44 px minimum touch target.
 */
const RADIUS = 44;
const KNOB = 54;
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

export function Joystick({ onChange, side = 'left' }: JoystickProps): React.JSX.Element {
  const pad = useRef<HTMLDivElement>(null);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const pointer = useRef<number | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number } | null>(null);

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
    pointer.current = e.pointerId;
    pad.current?.setPointerCapture(e.pointerId);
    origin.current = { x: e.clientX, y: e.clientY };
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
      setKnob(null);
      onChange(0, 0, false);
    },
    [onChange],
  );

  return (
    <div
      ref={pad}
      data-testid="joystick"
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      style={{
        position: 'absolute',
        ...(side === 'right'
          ? { right: 'calc(env(safe-area-inset-right, 0px) + var(--s-4))' }
          : { left: 'calc(env(safe-area-inset-left, 0px) + var(--s-4))' }),
        bottom: 'calc(env(safe-area-inset-bottom, 0px) + var(--s-4))',
        width: PAD,
        height: PAD,
        borderRadius: '50%',
        touchAction: 'none',
        display: 'grid',
        placeItems: 'center',
        /*
         * Readable over the floor, and in the HUD's own colours.
         *
         * It was 34% panel behind a 14% ink border, which over Flat 3B's
         * pale amber floor is almost nothing: in the five-size captures the
         * pad read as a smudge rather than a control, and a player who
         * cannot see the stick does not know the game has one. A review
         * called it clipped; it is not — it sits 16px from both edges at
         * every one of the five sizes. It was invisible, which is worse,
         * because nothing about it looks broken.
         *
         * Raising the cream panel to 55% fixed the contrast and made it
         * wrong in the other direction: a large pale disc over a pale floor,
         * which looked like spilled milk in the corner and belonged to no
         * part of the interface. Every other panel in the HUD is
         * `--c-night-lift` with a cream mark on it, so the pad is too. The
         * knob stays cream, which is now the brightest thing in the control
         * and reads as the part that moves.
         */
        background: 'color-mix(in srgb, var(--c-night-lift) 62%, transparent)',
        border: '2px solid color-mix(in srgb, var(--c-cream) 34%, transparent)',
        backdropFilter: 'blur(2px)',
      }}
    >
      <div
        style={{
          width: KNOB,
          height: KNOB,
          borderRadius: '50%',
          background: 'var(--c-panel)',
          border: '3px solid var(--c-ink)',
          transform: `translate(${knob?.x ?? 0}px, ${knob?.y ?? 0}px)`,
          transition: knob ? 'none' : 'transform 160ms cubic-bezier(0.2, 0.8, 0.3, 1)',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
}
