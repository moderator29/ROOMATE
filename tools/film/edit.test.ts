import { describe, expect, it } from 'vitest';
import { onFilm, pieces, type Cut, type FilmEdit, shareOver } from './edit.ts';
import type { FilmShot } from './shot.ts';

const shot = (id: string, seconds: number): FilmShot => ({
  id,
  stage: 'empty',
  page: 'index.html',
  query: '',
  seconds,
});
const film = (cuts: readonly Cut[]): FilmEdit => ({
  name: 'test',
  shots: [shot('a', 4), shot('b', 3)],
  cuts,
  music: [],
  end: { seconds: 5, line: '' },
});

describe('a film laid on whole frames', () => {
  it('puts hard cuts end to end, with no frame lost or shown twice', () => {
    const { list, end } = pieces(film([{ shot: 'a', from: 1, to: 3.02 }, { shot: 'b' }]));
    expect(list.map((p) => [p.at, p.length])).toEqual([
      [0, 48],
      [48, 72],
    ]);
    expect(end).toBe(120);
  });
  it('shares the frames of a melt', () => {
    const { list, end } = pieces(film([{ shot: 'a' }, { shot: 'b', melt: 0.5 }]));
    expect(list[1]).toMatchObject({ at: 84, melt: 12 });
    expect(end).toBe(156);
  });
  it('holds a print for as long as asked', () => {
    const { list } = pieces(film([{ shot: 'a', print: { at: 4, seconds: 2 } }]));
    expect(list[0]).toMatchObject({ from: 95, to: 96, length: 48 });
  });
  it('refuses a stretch the take does not have, and a shot nobody listed', () => {
    expect(() => pieces(film([{ shot: 'b', to: 3.5 }]))).toThrow('not that stretch');
    expect(() => pieces(film([{ shot: 'c' }]))).toThrow('no shot');
  });
  it('moves a caption with its take and cuts it off at the join', () => {
    const { list } = pieces(film([{ shot: 'b' }, { shot: 'a', from: 1, to: 3 }]));
    const second = list[1];
    if (second === undefined) throw new Error('two pieces were laid');
    const said = onFilm(second, [
      { t: 0.2, until: 0.9 },
      { t: 1.5, until: 3.5 },
    ]);
    expect(said.map((s) => [s.t, s.until])).toEqual([[3.5, 5]]);
  });
});

describe('a share over a piece', () => {
  it('stays, or goes from one to the other by the last frame and no further', () => {
    expect(shareOver(1.6, 25)).toBe('1.6000');
    expect(shareOver([0.8, 0.3], 25)).toBe(
      '(0.8000+(-0.5000)*min(1,n/24)*min(1,n/24)*(3-2*min(1,n/24)))',
    );
  });
});
