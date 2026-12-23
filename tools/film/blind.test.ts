import { beforeEach, describe, expect, it } from 'vitest';
import { blindDraws } from './blind.ts';

const FRAMEBUFFER = 0x8d40;
const READ_FRAMEBUFFER = 0x8ca8;

/** Just enough of a context: it counts what is painted. */
class Fake {
  drawingBufferWidth = 320;
  drawingBufferHeight = 180;
  painted = 0;
  bindFramebuffer(_target: number, _buffer: object | null): void {
    /* The real one binds; only the wrapper is under test. */
  }
  viewport(_x: number, _y: number, _w: number, _h: number): void {
    /* As above. */
  }
  blitFramebuffer(..._box: number[]): void {
    this.painted += 1;
  }
  drawElements(): void {
    this.painted += 1;
  }
}
type Page = { WebGL2RenderingContext?: unknown; __filmBlind?: boolean };
const page = globalThis as unknown as Page;

describe('frames nobody sees', () => {
  let gl: Fake;
  beforeEach(() => {
    class Context extends Fake {}
    for (const name of ['bindFramebuffer', 'viewport', 'drawElements', 'blitFramebuffer'] as const)
      Object.defineProperty(Context.prototype, name, {
        value: (Fake.prototype as unknown as Record<string, unknown>)[name],
        writable: true,
      });
    page.WebGL2RenderingContext = Context;
    blindDraws();
    page.__filmBlind = true;
    gl = new Context();
  });
  const into = (buffer: object | null, width: number, height: number): number => {
    gl.bindFramebuffer(FRAMEBUFFER, buffer);
    gl.viewport(0, 0, width, height);
    const before = gl.painted;
    gl.drawElements();
    return gl.painted - before;
  };

  it('do not paint the screen or the post effects', () => {
    expect(into(null, 320, 180)).toBe(0);
    expect(into({}, 320, 180)).toBe(0);
    expect(into({}, 40, 22)).toBe(0);
  });
  it('still paint what the game paints once and keeps', () => {
    expect(into({}, 2048, 2048)).toBe(1);
    expect(into({}, 256, 256)).toBe(1);
    expect(into({}, 48, 32)).toBe(1);
  });
  it('copy the kept shadows, not the smoothed picture', () => {
    gl.bindFramebuffer(FRAMEBUFFER, {});
    const copied = (width: number, height: number): number => {
      const before = gl.painted;
      gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height);
      return gl.painted - before;
    };
    expect(copied(320, 180)).toBe(0);
    expect(copied(2048, 2048)).toBe(1);
  });
  it('are not fooled by a buffer bound only to be read', () => {
    into({}, 2048, 2048);
    gl.bindFramebuffer(READ_FRAMEBUFFER, null);
    const before = gl.painted;
    gl.drawElements();
    expect(gl.painted - before).toBe(1);
  });
  it('paint everything once they are seen', () => {
    page.__filmBlind = false;
    expect(into(null, 320, 180)).toBe(1);
  });
});
