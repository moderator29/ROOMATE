import { describe, expect, it } from 'vitest';
import { GAMEPAD } from '@roomate/content';
import { PAD_REST, PadMachine, watchPads, type PadSnapshot } from './gamepad.ts';

function pad(axes: readonly number[], triggers: readonly [number, number] = [0, 0]): PadSnapshot {
  const buttons = Array.from({ length: 16 }, () => ({ value: 0 }));
  buttons[6] = { value: triggers[0] };
  buttons[7] = { value: triggers[1] };
  return { connected: true, mapping: 'standard', axes, buttons };
}

const REST = pad([0, 0, 0, 0]);

/** A machine that has seen the pad at rest, so it is allowed to drive. */
function armed(): PadMachine {
  const machine = new PadMachine();
  machine.read([REST]);
  return machine;
}

describe('a gamepad', () => {
  it('is rest when there is no pad at all', () => {
    expect(new PadMachine().read([])).toBe(PAD_REST);
    expect(new PadMachine().read([null, null])).toBe(PAD_REST);
  });

  it('walks him with the left stick', () => {
    const read = armed().read([pad([0, -1, 0, 0])]);
    expect(read.move.z).toBeCloseTo(-1);
    expect(read.move.run).toBe(true);
  });

  it('is rest for a worn stick that sits off centre', () => {
    const drift = GAMEPAD.deadZone * 0.9;
    const read = armed().read([pad([drift * Math.SQRT1_2, drift * Math.SQRT1_2, 0, 0])]);
    expect(read.move).toEqual(PAD_REST.move);
  });

  it('does not drive from a stick already over when the pad connects', () => {
    const machine = new PadMachine();
    for (let frame = 0; frame < 120; frame += 1) {
      expect(machine.read([pad([1, 0, 0, 0])])).toBe(PAD_REST);
    }
    /* Back to the middle, and the next push counts. */
    machine.read([REST]);
    expect(machine.read([pad([1, 0, 0, 0])]).move.x).toBeCloseTo(1);
  });

  it('stops him the frame the pad disconnects, and waits for rest when it returns', () => {
    const machine = armed();
    expect(machine.read([pad([1, 0, 0, 0])]).move.x).toBeCloseTo(1);
    expect(machine.read([null])).toBe(PAD_REST);
    expect(machine.read([{ ...pad([1, 0, 0, 0]), connected: false }])).toBe(PAD_REST);
    expect(machine.read([pad([1, 0, 0, 0])])).toBe(PAD_REST);
  });

  it('needs the stick back at rest after a reset: a sheet, another window', () => {
    const machine = armed();
    machine.reset();
    expect(machine.read([pad([0, 1, 0, 0])])).toBe(PAD_REST);
    machine.read([REST]);
    expect(machine.read([pad([0, 1, 0, 0])]).move.z).toBeCloseTo(1);
  });

  it('never reads a pad that is not the standard layout, whose axes rest at minus one', () => {
    const odd = { ...pad([-1, -1, -1, -1]), mapping: '' };
    const machine = new PadMachine();
    expect(machine.read([odd])).toBe(PAD_REST);
    expect(machine.read([odd])).toBe(PAD_REST);
  });

  it('turns the camera with the right stick and zooms with the triggers', () => {
    const read = armed().read([pad([0, 0, 1, 0], [0, 1])]);
    expect(read.look.x).toBeCloseTo(1);
    expect(read.move).toEqual(PAD_REST.move);
    expect(read.zoom).toBe(1);
    expect(armed().read([pad([0, 0, 0, 0], [0.05, 0])]).zoom).toBe(0);
  });

  it('skips a dead slot and reads the first live pad', () => {
    expect(armed().read([null, pad([0, 1, 0, 0])]).move.z).toBeCloseTo(1);
  });
});

describe('asking the browser for pads', () => {
  function host(plugged: readonly (PadSnapshot | null)[] = []): {
    asked: number;
    fire: (type: string) => void;
    addEventListener: (type: string, listener: () => void) => void;
    getGamepads: () => readonly (PadSnapshot | null)[];
  } {
    const listeners = new Map<string, () => void>();
    let here = plugged;
    const made = {
      asked: 0,
      fire: (type: string) => {
        here = type === 'gamepadconnected' ? [REST] : [];
        listeners.get(type)?.();
      },
      addEventListener: (type: string, listener: () => void) => {
        listeners.set(type, listener);
      },
      getGamepads: () => {
        made.asked += 1;
        return here;
      },
    };
    return made;
  }

  it('never asks while no pad is plugged in: most players have none, and the game asks every frame', () => {
    const h = host();
    const read = watchPads(h);
    for (let frame = 0; frame < 600; frame += 1) expect(read()).toHaveLength(0);
    expect(h.asked, 'once, as the game opens').toBe(1);
  });

  it('knows a pad that already spoke on the page before the game', () => {
    expect(watchPads(host([null, REST]))()).toEqual([null, REST]);
  });

  it('asks once a pad arrives and stops when the last one leaves', () => {
    const h = host();
    const read = watchPads(h);
    h.fire('gamepadconnected');
    expect(read()).toEqual([REST]);
    h.fire('gamepaddisconnected');
    const before = h.asked;
    expect(read()).toHaveLength(0);
    expect(h.asked).toBe(before);
  });
});
