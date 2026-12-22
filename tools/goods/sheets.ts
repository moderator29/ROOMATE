/**
 * The whole shop as a list of shots for `shoot.ts`: every good a dozen to a
 * sheet, near or in its light model, and every named bay from the play camera
 * and the close one.
 */

import { GOODS_IDS, GOODS_PROPS, type GoodsId } from '../../packages/content/src/props/goods.ts';
import { GOODS_BAY_NAMES } from '../../packages/content/src/props/goodsBays.ts';
import { GOODS_WINDOW_NAMES } from '../../packages/content/src/props/goodsWindows.ts';

/** The main playing size, two pixels to one. */
const SIZE = '390x844x2';
/** Wider or taller than this stands on the floor, and is given more room. */
const FLOOR_M = 0.56;

const onFloor = (id: GoodsId): boolean => {
  const { width, depth, height } = GOODS_PROPS[id];
  return Math.max(width, depth, height) > FLOOR_M;
};

function pages(name: string, ids: readonly GoodsId[], each: number, layout: string): string[] {
  return Array.from({ length: Math.ceil(ids.length / each) }, (_, i) => {
    const page = ids.slice(i * each, (i + 1) * each).join(',');
    return `${name}-${String(i + 1).padStart(2, '0')}=view=sheet+${layout}+ids=${page}@${SIZE}`;
  });
}

const goods = (name: string, extra: string): string[] => {
  const shelved = GOODS_IDS.filter((id) => !onFloor(id)).sort((a, b) =>
    GOODS_PROPS[a].aisle.localeCompare(GOODS_PROPS[b].aisle),
  );
  return [
    ...pages(name, shelved, 12, `${extra}cols=3+cell=0.5`),
    ...pages(`${name}-floor`, GOODS_IDS.filter(onFloor), 4, `${extra}cols=2+cell=1.25`),
  ];
};

/** What `@near`, `@far`, `@bays` and `@windows` on the command line stand for. */
export const SHEETS: Readonly<Record<string, () => string[]>> = {
  near: () => goods('near', ''),
  far: () => goods('far', 'far=1+'),
  bays: () =>
    GOODS_BAY_NAMES.flatMap((bay) =>
      ['play', 'close', 'far'].map(
        (cam) => `bay-${bay}-${cam}=view=bay+bay=${bay}+cam=${cam}@${SIZE}`,
      ),
    ),
  windows: () =>
    GOODS_WINDOW_NAMES.flatMap((name) => [
      `window-${name}=view=window+name=${name}@${SIZE}`,
      `window-${name}-left=view=window+name=${name}+cam=near+side=left@${SIZE}`,
      `window-${name}-right=view=window+name=${name}+cam=near@${SIZE}`,
    ]),
};
