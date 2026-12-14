/**
 * The catalogue has to be true of the files on disk.
 *
 * `SOUND_CATALOGUE` says where every sound came from and under which
 * licence. A catalogue that drifts from the files is worse than none, so
 * this holds it to three things a reviewer cannot check by eye: every
 * sound the game can play has an entry, every file behind an entry exists
 * and has its own row in `ASSETS.csv`, and that row's licence is the one
 * the catalogue claims. A CC-BY source must also be credited.
 */

import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LOUDNESS_TARGET, SOUND_CATALOGUE, SOUND_SOURCES } from '@roomate/content';
import { SOUNDS, SOUND_IDS } from './sounds.ts';

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const PUBLIC = join(ROOT, 'apps/client/public');

/** `ASSETS.csv`, as file path to licence. Quoted fields may hold commas. */
function assetLicences(): ReadonlyMap<string, string> {
  const rows = new Map<string, string>();
  for (const line of readFileSync(join(ROOT, 'ASSETS.csv'), 'utf8').split('\n').slice(1)) {
    const fields = line
      .match(/("[^"]*"|[^,]*)(,|$)/g)
      ?.map((f) => f.replace(/,$/, '').replace(/"/g, ''));
    if (fields === undefined || fields.length < 3) continue;
    const [file, , licence] = fields;
    if (file !== undefined && licence !== undefined) rows.set(file, licence);
  }
  return rows;
}

describe('the sound catalogue', () => {
  const ids = Object.keys(SOUND_CATALOGUE);

  it('has one entry for every sound the game can play, and no more', () => {
    expect([...ids].sort()).toEqual([...SOUND_IDS].sort());
  });

  it('has a real file behind every take of every entry', () => {
    const missing = SOUND_IDS.flatMap((id) =>
      SOUNDS[id].takes
        .filter((src) => !existsSync(join(PUBLIC, src)))
        .map((src) => `${id}: ${src}`),
    );
    expect(missing, missing.join('\n')).toEqual([]);
  });

  it('logs every file in ASSETS.csv under the licence the catalogue names', () => {
    const rows = assetLicences();
    const wrong: string[] = [];
    for (const id of SOUND_IDS) {
      const licence = SOUND_SOURCES[SOUND_CATALOGUE[id].source].licence;
      for (const src of SOUNDS[id].takes) {
        const file = `apps/client/public${src}`;
        const row = rows.get(file);
        if (row === undefined) wrong.push(`${file}: no ASSETS.csv row`);
        else if (row !== licence)
          wrong.push(`${file}: ASSETS.csv says ${row}, catalogue ${licence}`);
      }
    }
    expect(wrong, wrong.join('\n')).toEqual([]);
  });

  it('credits every CC-BY source in CREDITS.md', () => {
    const credits = readFileSync(join(ROOT, 'CREDITS.md'), 'utf8');
    for (const source of Object.values(SOUND_SOURCES)) {
      if (source.licence !== 'CC-BY-4.0') continue;
      const firstName = source.author.split(' (')[0] ?? source.author;
      expect(credits, `${source.author} is not credited`).toContain(firstName);
    }
  });

  it('says when, where and how often for every sound, in words', () => {
    for (const id of ids) {
      const entry = SOUND_CATALOGUE[id as keyof typeof SOUND_CATALOGUE];
      expect(entry.when.length, `${id}: when`).toBeGreaterThan(5);
      expect(entry.where.length, `${id}: where`).toBeGreaterThan(3);
      expect(entry.often.length, `${id}: often`).toBeGreaterThan(3);
      expect(LOUDNESS_TARGET[entry.kind], `${id}: loudness`).toBeLessThan(0);
    }
  });

  it('loops exactly the beds, spot loops and music', () => {
    for (const id of SOUND_IDS) {
      const { kind } = SOUND_CATALOGUE[id];
      const looping = kind === 'bed' || kind === 'spot-loop' || kind === 'music';
      // The monitor's beep repeats as a one-shot on its own timer.
      if (id === 'monitorBeep') continue;
      expect(SOUNDS[id].loop === true, `${id} (${kind})`).toBe(looping);
    }
  });
});
