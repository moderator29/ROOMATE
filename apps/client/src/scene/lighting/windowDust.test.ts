import { describe, expect, it } from 'vitest';
import { INTERIORS } from '@roomate/content';
import { beforeWindow } from './SceneLife.tsx';

describe('the dust in the window light', () => {
  it('hangs on the room’s side of every window, whichever wall it is in', () => {
    for (const { id, width, depth, objects } of Object.values(INTERIORS))
      for (const window of objects.filter(({ kind }) => kind === 'window' || kind === 'glazing')) {
        const [x, , z] = beforeWindow(window);
        expect(x > 0 && x < width && z > 0 && z < depth, `${id}: ${window.id}`).toBe(true);
      }
  });
});
