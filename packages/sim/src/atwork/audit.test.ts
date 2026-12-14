/**
 * The rota audit, on the shipped tables and on rotas built to break it.
 *
 * The first test is the one that matters: every workplace in ROOMATE is
 * staffed the way `docs/design/CAST-AT-WORK.md` says, across a whole week,
 * with no hole in a cover post and nobody in two places. The rest prove the
 * audit would have caught each kind of mistake.
 */

import { describe, expect, it } from 'vitest';
import {
  EVERY_DAY,
  WORKERS,
  WORKPLACES,
  type RotaShift,
  type WorkerDef,
  type WorkplaceDef,
} from '@roomate/content';
import { auditRota } from './audit.js';

describe('the shipped rota', () => {
  it('passes every rule, across a whole week', () => {
    expect(auditRota(WORKERS, WORKPLACES)).toEqual([]);
  });
});

/** A small shop with one cover counter, open nine to five every day. */
const SHOP: WorkplaceDef = {
  id: 'test-shop',
  name: 'Test shop',
  kind: 'shop',
  placeId: 'test/shop',
  built: true,
  hours: [{ days: EVERY_DAY, from: 9, to: 17 }],
  breakPostId: 'back',
  posts: [
    {
      id: 'till',
      label: 'Till',
      posture: 'stand',
      anchor: { kind: 'planned', needs: 'a till' },
      duty: 'counter',
      cover: true,
    },
    {
      id: 'back',
      label: 'Back room',
      posture: 'sit',
      anchor: { kind: 'planned', needs: 'a chair' },
      duty: 'break',
    },
  ],
  props: [],
};

function line(from: number, to: number, extra: Partial<RotaShift> = {}): RotaShift {
  return {
    workplaceId: SHOP.id,
    postId: 'till',
    days: EVERY_DAY,
    from,
    to,
    costume: null,
    ...extra,
  };
}

function worker(id: string, rota: readonly RotaShift[], extra: Partial<WorkerDef> = {}): WorkerDef {
  return { id, name: id, role: 'Keeper', model: 'shopkeeper', rota, ...extra };
}

function kinds(workers: readonly WorkerDef[], places: readonly WorkplaceDef[] = [SHOP]): string[] {
  return auditRota(workers, places).map((issue) => issue.kind);
}

describe('the audit catches', () => {
  it('nothing in a sound one-person shop', () => {
    expect(kinds([worker('a', [line(9, 17)])])).toEqual([]);
  });

  it('a cover post left empty while open', () => {
    expect(kinds([worker('a', [line(9, 15)])])).toEqual(['uncovered']);
  });

  it('a cover post left empty for a break', () => {
    const rota = [line(9, 17, { breaks: [{ from: 12, to: 13 }] })];
    expect(kinds([worker('a', rota)])).toEqual(['uncovered']);
  });

  it('one worker on two shifts at once', () => {
    const issues = kinds([worker('a', [line(9, 17), line(12, 14)])]);
    expect(issues).toContain('worker-overlap');
  });

  it('a shift that runs past midnight into the next one', () => {
    const night = line(20, 2, { postId: 'till' });
    const issues = kinds([
      worker('a', [line(9, 17)]),
      worker('b', [night, line(1, 3)], { model: 'cook' }),
    ]);
    expect(issues).toContain('worker-overlap');
  });

  it('a worker at a post long after it shuts', () => {
    const issues = kinds([
      worker('a', [line(9, 17)]),
      worker('b', [line(18, 22)], { model: 'cook' }),
    ]);
    expect(issues).toEqual(['outside-hours']);
  });

  it('allows an hour to set up and an hour to close down', () => {
    expect(kinds([worker('a', [line(8, 18)])])).toEqual([]);
  });

  it('more people on a post than it has room for', () => {
    const issues = kinds([
      worker('a', [line(9, 17)]),
      worker('b', [line(9, 17)], { model: 'cook' }),
    ]);
    expect(issues).toEqual(['over-capacity']);
  });

  it('two of one model at one build in one place', () => {
    const back = line(9, 17, { postId: 'back' });
    const issues = kinds([worker('a', [line(9, 17)]), worker('b', [back])]);
    expect(issues).toEqual(['lookalike']);
  });

  it('but not two of one model at two builds', () => {
    const back = line(9, 17, { postId: 'back' });
    const b = worker('b', [back], { build: { height: 1.05, girth: 0.95 } });
    expect(kinds([worker('a', [line(9, 17)]), b])).toEqual([]);
  });

  it('a cast character who works as two people', () => {
    const one = worker('a', [line(9, 17)], { castId: 'shopkeeper' });
    const two = worker('b', [line(9, 17, { postId: 'back' })], {
      castId: 'shopkeeper',
      build: { height: 1.1, girth: 1 },
    });
    expect(kinds([one, two])).toContain('cast-twice');
  });

  it('a post or a workplace that does not exist', () => {
    expect(kinds([worker('a', [line(9, 17, { postId: 'nowhere' })])])).toContain('unknown-post');
    expect(kinds([worker('a', [line(9, 17, { workplaceId: 'nowhere' })])])).toEqual([
      'unknown-workplace',
    ]);
  });

  it('a break outside its shift, and an empty shift', () => {
    const late = line(9, 17, { breaks: [{ from: 16.5, to: 17.5 }] });
    expect(kinds([worker('a', [late])])).toContain('bad-break');
    expect(kinds([worker('a', [line(9, 9)])])).toContain('bad-span');
  });

  it('a break at a workplace with nowhere to take it', () => {
    const { breakPostId, ...noBackRoom } = SHOP;
    expect(breakPostId).toBe('back');
    const rota = [line(9, 17, { breaks: [{ from: 12, to: 12.5 }] })];
    expect(kinds([worker('a', rota)], [noBackRoom])).toContain('no-break-post');
  });
});
