import { describe, expect, it } from 'vitest';
import { oursToMove } from './oursToMove.ts';

const send = (glass: EventTarget, type: string, cancelable = true): boolean => {
  const event = new Event(type, { cancelable });
  glass.dispatchEvent(event);
  return event.defaultPrevented;
};

describe('a slide on the glass', () => {
  it('is kept from the browser, and a tap is not', () => {
    const glass = new EventTarget();
    oursToMove(glass);
    expect(send(glass, 'touchmove')).toBe(true);
    expect(send(glass, 'touchstart')).toBe(false);
    expect(send(glass, 'touchend')).toBe(false);
  });

  it('is left alone once the browser has taken it, and after the end', () => {
    const glass = new EventTarget();
    const stop = oursToMove(glass);
    expect(send(glass, 'touchmove', false)).toBe(false);
    stop();
    expect(send(glass, 'touchmove')).toBe(false);
  });
});
