import type * as three from 'three';
import { Texture } from 'three';
import { expect, it, vi } from 'vitest';
import { openingPacked } from './openingPicture.ts';

const loads = vi.hoisted((): { small: object | null } => ({ small: null }));

vi.mock('three', async (original) => ({
  ...(await original<typeof three>()),
  TextureLoader: class {
    loadAsync = (url: string): Promise<unknown> => {
      const texture = loads.small as Texture;
      texture.name = url;
      return Promise.resolve(texture);
    };
  },
}));
vi.mock('../perf/filesCame.ts', () => ({
  onceCame: (_: readonly string[], then: () => void) => {
    then();
    return () => undefined;
  },
}));

it('opens on the small copy, lying as the packed one does, and lets it go once the whole is worn', async () => {
  const small = new Texture();
  loads.small = small;
  const letGo = vi.fn();
  small.addEventListener('dispose', letGo);
  const whole = new Texture({ width: 512, height: 512 });
  const worn: Texture[] = [];
  let come = (_: Texture): void => undefined;
  const opened = await openingPacked(
    '/road/asphalt.ktx2',
    ['/road/asphalt.ktx2.first.webp'],
    () =>
      new Promise((resolve) => {
        come = resolve;
      }),
    (texture) => texture,
    (texture) => worn.push(texture),
  );
  expect(opened).toBe(small);
  expect(small.name).toBe('/road/asphalt.ktx2.first.webp');
  expect(small.flipY).toBe(false);
  expect(letGo).not.toHaveBeenCalled();
  /* No scene is sharpening: it goes on at once, so nothing is left soft. */
  come(whole);
  await Promise.resolve();
  await Promise.resolve();
  expect(worn).toEqual([whole]);
  expect(letGo).toHaveBeenCalledOnce();
});
