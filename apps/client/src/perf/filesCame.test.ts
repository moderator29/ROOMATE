import { afterEach, expect, it, vi } from 'vitest';
import { DefaultLoadingManager, FileLoader } from 'three';
import { allCame, files, onceCame } from './filesCame.ts';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('counts the pieces of a file, not only its end', async () => {
  let more: (piece: Uint8Array | null) => void = () => undefined;
  const body = new ReadableStream<Uint8Array>({
    start: (line) => {
      more = (piece) => {
        if (piece === null) line.close();
        else line.enqueue(piece);
      };
    },
  });
  vi.stubGlobal('fetch', () => Promise.resolve(new Response(body)));
  /* Node has no such event; the loader hands it on unread. */
  vi.stubGlobal(
    'ProgressEvent',
    class extends Event {
      readonly loaded: number;
      constructor(type: string, { loaded }: { readonly loaded: number }) {
        super(type);
        this.loaded = loaded;
      }
    },
  );
  const pieces: number[] = [];
  files.cameAt = 0;
  const whole = new FileLoader().loadAsync('http://here/a.glb', ({ loaded }) => {
    pieces.push(loaded);
  });
  more(new Uint8Array(10));
  await vi.waitFor(() => {
    expect(pieces).toEqual([10]);
  });
  expect(files.cameAt).toBeGreaterThan(0);
  expect(allCame(['http://here/a.glb'])).toBe(false);
  more(null);
  await whole;
  await vi.waitFor(() => {
    expect(allCame(['http://here/a.glb'])).toBe(true);
  });
});

it('answers for the files a place has asked for, and not before it has asked', () => {
  const set = ['one', 'two', 'only in summer'];
  const then = vi.fn();
  onceCame(set, then);
  expect(allCame(set)).toBe(false);
  DefaultLoadingManager.itemStart('one');
  DefaultLoadingManager.itemStart('two');
  DefaultLoadingManager.itemEnd('one');
  expect(then).not.toHaveBeenCalled();
  DefaultLoadingManager.itemEnd('two');
  expect(then).toHaveBeenCalledOnce();
});
