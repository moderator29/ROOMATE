import { describe, expect, it } from 'vitest';
import {
  EMPTY_DECISION,
  MAIN_COORDINATOR,
  checkRegister,
  parseStatus,
  sourceKey,
  type AssetEntry,
  type InboxEntry,
} from '../../packages/shared/src/assetRegister.ts';
import { recipeFor } from './fetch.ts';
import { foldBatch } from './fold.ts';
import { intakeRefusal } from './intake-gate.ts';
import { intakeArguments, writtenFiles } from './intake.ts';
import { PipelineError, applyStatus } from './pipeline.ts';

const ON = '2026-12-14';
const present = (): boolean => true;

function candidate(overrides: Partial<InboxEntry> = {}): InboxEntry {
  return {
    id: 'park-bench',
    name: 'Park bench',
    category: 'streets and infrastructure',
    subcategory: 'street furniture',
    source: {
      site: 'Example Library',
      url: 'https://example.org/a/park-bench',
      creator: 'A. Maker',
      needsAccount: false,
      paid: false,
      price: null,
    },
    licence: {
      name: 'CC0 1.0',
      url: 'https://creativecommons.org/publicdomain/zero/1.0/',
      commercialUse: true,
      modification: true,
      redistribution: true,
      attribution: null,
    },
    technical: {
      formats: ['glb'],
      triangles: 1200,
      vertices: 800,
      materials: 1,
      textures: 'one 1K set',
      textureFiles: [],
      scale: 'metres',
      sizeMetres: [1.8, 0.9, 0.6],
      rigged: false,
      animated: false,
      animations: [],
      downloadBytes: 250_000,
    },
    intendedUse: 'Park and street seating',
    replaces: null,
    qualityNotes: '',
    previews: ['assets/gallery/candidates/park-bench/preview/front.webp'],
    candidateFile: null,
    ...overrides,
  };
}

function registered(overrides: Partial<InboxEntry> = {}): AssetEntry {
  const folded = foldBatch(
    [],
    { lane: 'lane-33', assets: [candidate(overrides)] },
    {
      on: ON,
      fileExists: present,
    },
  );
  const entry = folded.assets[0];
  if (entry === undefined) throw new Error(JSON.stringify(folded.refused));
  return entry;
}

describe('the ingest', () => {
  it('adds a candidate as Discovered with the lane on record', () => {
    const entry = registered();
    expect(entry.status).toBe('discovered');
    expect(entry.addedBy).toBe('lane-33');
    expect(entry.category).toBe('Streets and infrastructure');
    expect(entry.subcategory).toBe('Street furniture');
    expect(entry.history).toHaveLength(1);
  });

  it('is idempotent: a second run changes nothing', () => {
    const first = foldBatch(
      [],
      { lane: 'lane-33', assets: [candidate()] },
      {
        on: ON,
        fileExists: present,
      },
    );
    const second = foldBatch(
      first.assets,
      { lane: 'lane-33', assets: [candidate()] },
      {
        on: '2026-12-15',
        fileExists: present,
      },
    );
    expect(second.added).toEqual([]);
    expect(second.unchanged).toEqual(['park-bench']);
    expect(second.assets).toEqual(first.assets);
  });

  it('never moves a status the coordinator has set', () => {
    const approved = applyStatus(registered(), {
      status: 'approved',
      by: MAIN_COORDINATOR,
      why: 'Four angles, licence read',
      on: ON,
    });
    const again = foldBatch(
      [approved],
      { lane: 'lane-33', assets: [candidate()] },
      {
        on: ON,
        fileExists: present,
        refresh: 'all',
      },
    );
    expect(again.assets[0]?.status).toBe('approved');
    expect(again.refreshed).toEqual(['park-bench']);
  });

  it('refuses a second id for the same source page', () => {
    const copy = candidate({
      id: 'bench-again',
      source: { ...candidate().source, url: 'http://www.example.org/a/park-bench/?ref=x#top' },
    });
    const result = foldBatch(
      [registered()],
      { lane: 'lane-30', assets: [copy] },
      {
        on: ON,
        fileExists: present,
      },
    );
    expect(result.added).toEqual([]);
    expect(result.refused[0]?.reason).toContain('already registered as "park-bench"');
  });

  it('refuses an id that is taken by another source', () => {
    const other = candidate({
      source: { ...candidate().source, url: 'https://example.org/a/other-bench' },
    });
    const result = foldBatch(
      [registered()],
      { lane: 'lane-33', assets: [other] },
      {
        on: ON,
        fileExists: present,
      },
    );
    expect(result.refused).toHaveLength(1);
  });

  it('refuses a lane that submits an approval', () => {
    const result = foldBatch(
      [],
      { lane: 'lane-33', assets: [candidate({ status: 'approved' })] },
      {
        on: ON,
        fileExists: present,
      },
    );
    expect(result.added).toEqual([]);
    expect(result.refused[0]?.reason).toContain('only the main coordinator approves');
  });

  it('refuses a preview that is not in the repository', () => {
    const result = foldBatch(
      [],
      { lane: 'lane-33', assets: [candidate()] },
      {
        on: ON,
        fileExists: () => false,
      },
    );
    expect(result.refused[0]?.reason).toContain('not found');
  });
});

describe('the approval rule', () => {
  const request = { why: 'Looks right', on: ON } as const;

  it('refuses a lane that approves', () => {
    expect(() =>
      applyStatus(registered(), { ...request, status: 'approved', by: 'lane-33' }),
    ).toThrow(PipelineError);
  });

  it('lets a lane shortlist, reject and send back', () => {
    for (const status of ['shortlisted', 'rejected', 'needs-improvement'] as const) {
      expect(applyStatus(registered(), { ...request, status, by: 'lane-33' }).status).toBe(status);
    }
  });

  it('lets the main coordinator approve and records it', () => {
    const next = applyStatus(registered(), {
      ...request,
      status: 'approved',
      by: MAIN_COORDINATOR,
    });
    expect(next.decision.approvedBy).toBe(MAIN_COORDINATOR);
    expect(next.decision.approvedOn).toBe(ON);
    expect(next.history.at(-1)?.status).toBe('approved');
  });

  it('refuses an approval with nothing to look at', () => {
    expect(() =>
      applyStatus(registered({ previews: [] }), {
        ...request,
        status: 'approved',
        by: MAIN_COORDINATOR,
      }),
    ).toThrow(/Nothing to look at/);
  });

  it('refuses an approval the licence does not allow', () => {
    const personal = registered({ licence: { ...candidate().licence, commercialUse: false } });
    expect(() =>
      applyStatus(personal, { ...request, status: 'approved', by: MAIN_COORDINATOR }),
    ).toThrow(/commercial use/);
  });

  it('walks approved, assigned, integrated, verified in order', () => {
    const approved = applyStatus(registered(), {
      ...request,
      status: 'approved',
      by: MAIN_COORDINATOR,
    });
    expect(() =>
      applyStatus(approved, { ...request, status: 'integrated', by: 'lane-28' }),
    ).toThrow(PipelineError);
    expect(() =>
      applyStatus(approved, { ...request, status: 'assigned', by: 'lane-28', lane: 'lane-28' }),
    ).toThrow(/Only the main coordinator assigns/);
    const assigned = applyStatus(approved, {
      ...request,
      status: 'assigned',
      by: MAIN_COORDINATOR,
      lane: 'lane-28',
    });
    const integrated = applyStatus(assigned, { ...request, status: 'integrated', by: 'lane-28' });
    const verified = applyStatus(integrated, { ...request, status: 'verified', by: 'lane-6' });
    expect(verified.decision.integrationStatus).toBe('verified');
    expect(verified.decision.approvedBy).toBe(MAIN_COORDINATOR);
    expect(checkRegister({ version: 1, assets: [verified] }, present)).toEqual([]);
  });

  it('lets a lane send an approved asset back, and clears the approval', () => {
    const approved = applyStatus(registered(), {
      ...request,
      status: 'approved',
      by: MAIN_COORDINATOR,
    });
    expect(() =>
      applyStatus(approved, { ...request, status: 'shortlisted', by: 'lane-28' }),
    ).toThrow(PipelineError);
    const back = applyStatus(approved, { ...request, status: 'needs-improvement', by: 'lane-28' });
    expect(back.decision.approvedBy).toBeNull();
    expect(back.history).toHaveLength(3);
  });
});

describe('a conditional approval', () => {
  const request = {
    status: 'shortlisted',
    by: MAIN_COORDINATOR,
    why: 'CONDITIONAL APPROVE as a base, not as-is.',
    conditions: 'Rework the nose; the file is not fetched yet.',
    lane: 'lane-30',
    on: ON,
  } as const;

  it('is recorded at Shortlisted, by the main coordinator, with its conditions', () => {
    const next = applyStatus(registered({ status: 'shortlisted' }), request);
    expect(next.status).toBe('shortlisted');
    expect(next.decision.verdict).toBe('conditional-approve');
    expect(next.decision.conditions).toContain('Rework the nose');
    expect(next.decision.assignedLane).toBe('lane-30');
    expect(next.decision.approvedBy).toBeNull();
    expect(checkRegister({ version: 1, assets: [next] }, present)).toEqual([]);
  });

  it('cannot be given by a lane', () => {
    expect(() => applyStatus(registered(), { ...request, by: 'lane-30' })).toThrow(PipelineError);
  });

  it('is still refused by the intake', () => {
    const next = applyStatus(
      registered({ candidateFile: 'assets/gallery/candidates/park-bench/park-bench.glb' }),
      request,
    );
    expect(intakeRefusal(next, present)).toContain(
      'conditionally approved, which is not an approval',
    );
  });

  it('is cleared by the real approval', () => {
    const conditional = applyStatus(registered(), request);
    const approved = applyStatus(conditional, {
      status: 'approved',
      by: MAIN_COORDINATOR,
      why: 'Conditions met',
      on: ON,
    });
    expect(approved.decision.verdict).toBeNull();
    expect(approved.decision.conditions).toBeNull();
  });
});

describe('the guard', () => {
  it('fails a hand-edited approval that does not name the main coordinator', () => {
    const forged: AssetEntry = {
      ...registered(),
      status: 'approved',
      decision: { ...EMPTY_DECISION, by: 'lane-33', on: ON, why: 'It is good' },
      history: [{ status: 'approved', by: 'lane-33', on: ON, why: 'It is good' }],
    };
    const problems = checkRegister({ version: 1, assets: [forged] }, present);
    expect(problems.join('\n')).toContain('only the main coordinator approves');
  });

  it('fails every later status without the approval too', () => {
    for (const status of ['assigned', 'integrated', 'verified'] as const) {
      const forged: AssetEntry = {
        ...registered(),
        status,
        decision: {
          ...EMPTY_DECISION,
          by: 'lane-30',
          on: ON,
          why: 'x',
          assignedLane: 'lane-30',
          integrationStatus: 'verified',
        },
        history: [{ status, by: 'lane-30', on: ON, why: 'x' }],
      };
      expect(checkRegister({ version: 1, assets: [forged] }, present).join('\n')).toContain(
        'only the main coordinator approves',
      );
    }
  });

  it('fails duplicate ids, duplicate sources and missing files', () => {
    const one = registered();
    expect(checkRegister({ version: 1, assets: [one, one] }, present).join('\n')).toMatch(
      /used 2 times[\s\S]*|same source page/,
    );
    expect(checkRegister({ version: 1, assets: [one] }, () => false).join('\n')).toContain(
      'is not in the repository',
    );
  });

  it('fails a missing required field and "free" as a licence', () => {
    const { licence: _licence, ...withoutLicence } = registered();
    expect(checkRegister({ version: 1, assets: [withoutLicence] }, present)).not.toEqual([]);
    const free = registered({ licence: { ...candidate().licence, name: 'Free' } });
    expect(checkRegister({ version: 1, assets: [free] }, present).join('\n')).toContain(
      'not a licence',
    );
  });
});

describe('helpers', () => {
  it('reads a status from its label or its slug', () => {
    expect(parseStatus('Shortlisted')).toBe('shortlisted');
    expect(parseStatus('needs improvement')).toBe('needs-improvement');
    expect(parseStatus('Tested and verified')).toBe('verified');
    expect(parseStatus('done')).toBeUndefined();
  });

  it('treats two spellings of one page as one source', () => {
    expect(sourceKey('https://www.Example.org/a/x/?utm=1#top')).toBe(
      sourceKey('http://example.org/a/x'),
    );
  });
});

describe('a candidate file that is not in git', () => {
  const withFile = { candidateFile: 'assets/gallery/candidates/park-bench/park-bench.glb' };
  const recordOnly = (path: string): boolean => !path.endsWith('.glb');

  it('is accepted when its licence note and facts are in the repository', () => {
    const entry = registered(withFile);
    expect(checkRegister({ version: 1, assets: [entry] }, recordOnly)).toEqual([]);
  });

  it('is refused without its licence note or facts', () => {
    const result = foldBatch(
      [],
      { lane: 'lane-33', assets: [candidate(withFile)] },
      {
        on: ON,
        fileExists: (path) => !path.endsWith('.glb') && !path.endsWith('LICENCE.md'),
      },
    );
    expect(result.refused[0]?.reason).toContain('LICENCE.md is not in the repository');
  });

  it('must sit in the folder named after its id', () => {
    const elsewhere = { ...registered(), candidateFile: 'assets/gallery/candidates/other/x.glb' };
    expect(checkRegister({ version: 1, assets: [elsewhere] }, present).join('\n')).toContain(
      'must be under assets/gallery/candidates/park-bench/',
    );
  });

  it('is fetched only from open sources', () => {
    const open = registered(withFile);
    expect(recipeFor(open)).toMatchObject({ recipe: null });
    expect(
      recipeFor({ ...open, source: { ...open.source, url: 'https://polyhaven.com/a/park_bench' } }),
    ).toEqual({ recipe: 'polyhaven-model' });
    expect(
      recipeFor({
        ...open,
        source: { ...open.source, url: 'https://polyhaven.com/a/x', needsAccount: true },
      }),
    ).toMatchObject({
      recipe: null,
      refused: expect.stringContaining('needs an account') as string,
    });
  });
});

describe('the intake gate', () => {
  const withFile = { candidateFile: 'assets/gallery/candidates/park-bench/park-bench.glb' };

  it('refuses everything a lane can set', () => {
    for (const status of ['discovered', 'shortlisted', 'under-review'] as const) {
      expect(intakeRefusal(registered({ ...withFile, status }), present)).toContain(
        'Only an asset approved by the main coordinator',
      );
    }
  });

  it('lets an approved candidate with a file through', () => {
    const approved = applyStatus(registered(withFile), {
      status: 'approved',
      by: MAIN_COORDINATOR,
      why: 'Four angles, licence read',
      on: ON,
    });
    expect(intakeRefusal(approved, present)).toBeNull();
    expect(intakeRefusal(approved, () => false)).toContain('pnpm assets:fetch park-bench');
  });

  it('refuses a forged approval and a licence that forbids modification', () => {
    const forged: AssetEntry = { ...registered(withFile), status: 'approved' };
    expect(intakeRefusal(forged, present)).toContain('no approval by the main coordinator');
    const fixed = applyStatus(
      registered({ ...withFile, licence: { ...candidate().licence, modification: false } }),
      { status: 'approved', by: MAIN_COORDINATOR, why: 'ok', on: ON },
    );
    expect(intakeRefusal(fixed, present)).toContain('does not allow modification');
  });
});

describe('the hand-over to the intake', () => {
  const approved = (overrides: Partial<InboxEntry> = {}): AssetEntry =>
    applyStatus(
      registered({
        candidateFile: 'assets/gallery/candidates/park-bench/park-bench.glb',
        ...overrides,
      }),
      { status: 'approved', by: MAIN_COORDINATOR, why: 'Four angles, licence read', on: ON },
    );
  const options = {
    kind: 'prop-small',
    out: 'apps/client/public/assets/props',
    hero: false,
    dryRun: false,
  };

  it('passes the provenance from the register, so it is never typed twice', () => {
    expect(intakeArguments(approved(), options)).toEqual([
      'assets/gallery/candidates/park-bench/park-bench.glb',
      '--kind',
      'prop-small',
      '--name',
      'park-bench',
      '--out',
      'apps/client/public/assets/props',
      '--licence',
      'CC0-1.0',
      '--source-url',
      'https://example.org/a/park-bench',
      '--author',
      'A. Maker',
      '--title',
      'Park bench',
    ]);
  });

  it('carries the credit line for an attribution licence, and refuses one without it', () => {
    const credited = approved({
      licence: { ...candidate().licence, name: 'CC BY 4.0', attribution: 'Bench by A. Maker' },
    });
    const args = intakeArguments(credited, options);
    expect(args).toContain('CC-BY-4.0');
    expect(args).toContain('Bench by A. Maker');
    const bare = approved({ licence: { ...candidate().licence, name: 'CC BY 4.0' } });
    expect(intakeArguments(bare, options)).toContain('no credit line');
  });

  it('refuses a licence the intake does not accept', () => {
    const odd = approved({ licence: { ...candidate().licence, name: 'Standard marketplace' } });
    expect(intakeArguments(odd, options)).toContain('not a licence the intake accepts');
  });

  it('reads the written files from the intake report', () => {
    expect(
      writtenFiles({ levels: [{ file: 'a/b.glb' }, { file: 'a/b.lod1.glb' }], pass: true }),
    ).toEqual(['a/b.glb', 'a/b.lod1.glb']);
    expect(writtenFiles({ levels: [] })).toBeNull();
    expect(writtenFiles('nonsense')).toBeNull();
  });
});
