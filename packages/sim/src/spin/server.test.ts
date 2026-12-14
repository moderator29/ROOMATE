/**
 * The server's draw and this package's draw are the same draw.
 *
 * The spin is decided in Postgres (`spin_reveal`), and a player checks it
 * with `drawFrom` here. If the pool, its order, its weights or the wait
 * written in the migration drift from `@roomate/content`, a player's proof
 * stops checking out, so this reads the migration and compares.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SPIN_ENTRANTS, SPIN_RULES } from '@roomate/content';
import { drawFrom, drawPreimage } from './draw.js';

const sql = readFileSync(
  new URL(
    '../../../../supabase/migrations/20261215020000_roomate_character_spin.sql',
    import.meta.url,
  ),
  'utf8',
);

function body(name: string): string {
  const start = sql.indexOf(`function public.${name}(`);
  return sql.slice(start, sql.indexOf('$$;', start));
}

const sha256 = (text: string): string => createHash('sha256').update(text).digest('hex');

describe('the server spin', () => {
  it('draws from the same pool, in the same order, with the same weights', () => {
    const rows = [...body('spin_pool').matchAll(/\((\d+), '([a-z]+)', (\d+)\)/g)].map((m) => ({
      ord: Number(m[1]),
      id: m[2],
      weight: Number(m[3]),
    }));
    expect(rows.map((row) => row.ord)).toEqual(rows.map((_, i) => i + 1));
    expect(rows.map(({ id, weight }) => ({ id, weight }))).toEqual(SPIN_ENTRANTS);
  });

  it('waits the same number of days before a re-spin', () => {
    expect(body('spin_respin_wait')).toContain(
      `interval '${String(SPIN_RULES.respinWaitDays)} days'`,
    );
  });

  it('accepts the same seed lengths', () => {
    const hex = `{${String(SPIN_RULES.seedHexMin)},${String(SPIN_RULES.seedHexMax)}}`;
    expect(body('spin_reveal')).toContain(`'^[0-9a-f]${hex}$'`);
  });

  it('lands where the database test says it lands (tools/db/spin.test.sql)', () => {
    const secret = '2b659a63befe9dd13d39b9b15ae6493ecfc7af9e79dd49443aac62207eeecc0a';
    const account = '10000000-0000-0000-0000-0000000005b1';
    const digest = sha256(drawPreimage(secret, '0x00112233445566778899AABBCCDDEEFF', account));
    expect(digest).toBe('07f8e4dfe26fd4e98a46fa3b465cd2811be587280ae57349f3a5a0012a715a80');
    expect(drawFrom(SPIN_ENTRANTS, digest)).toBe('nurse');
    expect(
      drawFrom(SPIN_ENTRANTS, '320bff3a3a116acfb65aa0dc3332bce027309f1bc3569e07c1df2423f771c372'),
    ).toBe('billpayer');
  });
});
