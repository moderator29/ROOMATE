/** Every numbered door reads the right way from whichever side it is seen. */
import { describe, expect, it } from 'vitest';
import { DOOR_PLATES, PROPS, type InteriorObjectDef } from '@roomate/content';
import { door } from './kinds/walls.ts';

const leaf = (id: string): InteriorObjectDef => ({
  id,
  room: 'landing',
  kind: 'door',
  x: 0,
  z: 0,
  width: 0.05,
  depth: 0.9,
  height: 2,
  rotation: 0,
  solid: true,
});

/** The gold on one face as rows of ink, left to right as somebody facing it sees them. */
function read(id: string, face: 1 | -1): string[] {
  const gold = door(leaf(id)).flatMap(({ colour, at, shape }) =>
    colour === PROPS.gold && Math.sign(at[0]) === face && shape.form === 'box'
      ? [{ y: at[1].toFixed(4), from: -face * at[2] - shape.size[2] / 2, length: shape.size[2] }]
      : [],
  );
  const cell = Math.min(...gold.map((part) => part.length));
  const rows = [...new Set(gold.map((part) => part.y))].sort((a, b) => +b - +a);
  const left = Math.min(...gold.map((part) => part.from));
  return rows.map((y) => {
    const ink: string[] = [];
    for (const part of gold) {
      if (part.y !== y) continue;
      const start = Math.round((part.from - left) / cell);
      const length = Math.round(part.length / cell);
      for (let i = 0; i < length; i += 1) ink[start + i] = '#';
    }
    return Array.from({ length: 5 }, (_, i) => ink[i] ?? '.').join('');
  });
}

const THREE = ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'];

describe('door plates', () => {
  it.each(Object.keys(DOOR_PLATES).filter((id) => DOOR_PLATES[id]?.startsWith('3')))(
    '%s starts with a 3 from both sides, and it is not a backwards E',
    (id) => {
      expect(read(id, 1)).toEqual(THREE);
      expect(read(id, -1)).toEqual(THREE);
    },
  );
});
