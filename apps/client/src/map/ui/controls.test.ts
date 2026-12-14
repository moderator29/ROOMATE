/**
 * The map draws every control through the kit's family, and every icon
 * through one door (`docs/design/MAP.md`; Cloud C's identity rules).
 *
 * Cloud C's own guard (`tools/guards/identity.test.ts`) covers the whole
 * client once it lands; this one holds the map to the same two rules now.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const SOURCES = readdirSync(HERE).filter(
  (name) => /\.tsx?$/.test(name) && !name.endsWith('.test.ts'),
);

describe('the map draws only kit controls and family icons', () => {
  it('writes no raw <button>', () => {
    const raw = SOURCES.filter((name) => /<button\b/.test(readFileSync(join(HERE, name), 'utf8')));
    expect(raw).toEqual([]);
  });

  it('imports lucide-react in one place only, the icon seam', () => {
    const direct = SOURCES.filter(
      (name) =>
        name !== 'icons.ts' &&
        /from\s+['"]lucide-react['"]/.test(readFileSync(join(HERE, name), 'utf8')),
    );
    expect(direct).toEqual([]);
  });
});
