import { describe, expect, it } from 'vitest';
import { KeyMachine } from './keys.ts';
import { STICK_REST } from './stick.ts';

const D = { code: 'KeyD', key: 'd' };
const W = { code: 'KeyW', key: 'w' };

describe('the movement keys', () => {
  it('walk while held and stop on release', () => {
    const keys = new KeyMachine();
    expect(keys.press(D, false)).toBe(true);
    expect(keys.vector).toEqual({ x: 1, z: 0, run: false });
    keys.release(D);
    expect(keys.vector).toBe(STICK_REST);
  });

  it('are no faster on a diagonal', () => {
    const keys = new KeyMachine();
    keys.press(D, false);
    keys.press(W, false);
    expect(Math.hypot(keys.vector.x, keys.vector.z)).toBeCloseTo(1);
  });

  it('run with shift, and stop running when shift comes up', () => {
    const keys = new KeyMachine();
    keys.press(D, false);
    keys.press({ code: 'ShiftLeft', key: 'Shift' }, false);
    expect(keys.vector.run).toBe(true);
    keys.release({ code: 'ShiftLeft', key: 'Shift' });
    expect(keys.vector.run).toBe(false);
  });

  it('leave letters alone while a name or a chat line is being typed', () => {
    const keys = new KeyMachine();
    expect(keys.press(D, true)).toBe(false);
    expect(keys.vector).toBe(STICK_REST);
  });

  it('do not walk on a command, control or alt chord, whose release never arrives', () => {
    for (const chord of [{ metaKey: true }, { ctrlKey: true }, { altKey: true }]) {
      const keys = new KeyMachine();
      expect(keys.press({ ...D, ...chord }, false)).toBe(false);
      expect(keys.vector).toBe(STICK_REST);
    }
  });

  it('let go of everything when the command key goes down or comes up', () => {
    const keys = new KeyMachine();
    keys.press(D, false);
    keys.press({ code: 'MetaLeft', key: 'Meta' }, false);
    expect(keys.vector).toBe(STICK_REST);
    keys.press(W, false);
    keys.release({ code: 'MetaLeft', key: 'Meta' });
    expect(keys.vector).toBe(STICK_REST);
  });

  it('stay up after a clear even though the system keeps repeating the held key', () => {
    const keys = new KeyMachine();
    keys.press(D, false);
    keys.clear();
    expect(keys.press({ ...D, repeat: true }, false)).toBe(true);
    expect(keys.vector).toBe(STICK_REST);
    /* A fresh press is a decision, and walks. */
    keys.release(D);
    keys.press(D, false);
    expect(keys.vector.x).toBe(1);
  });

  it('clear a held shift too', () => {
    const keys = new KeyMachine();
    keys.press({ code: 'ShiftLeft', key: 'Shift' }, false);
    keys.clear();
    keys.press(D, false);
    expect(keys.vector.run).toBe(false);
  });
});
