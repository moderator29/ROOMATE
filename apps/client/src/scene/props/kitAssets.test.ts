/**
 * Every prop-kit piece the flat names has its model on disk.
 *
 * The kit index lists pieces whose files are still being redone; naming one
 * of those in the flat fetched the page itself in place of a model and the
 * scene threw (15 December, the open paperback on the coffee table).
 */

import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { FLAT_3B, OWN_PICKS, PROP_KIT } from '@roomate/content';

const PUBLIC = fileURLToPath(new URL('../../../public', import.meta.url));

describe('the prop kit in the flat', () => {
  it('only names pieces whose model has landed', () => {
    for (const object of FLAT_3B.objects) {
      if (object.kit === undefined) continue;
      const asset =
        OWN_PICKS[object.kit]?.asset ?? PROP_KIT.find(({ id }) => id === object.kit)?.gallery;
      expect(asset, `${object.id} names ${object.kit}, which nobody has`).toBeDefined();
      const file = `${PUBLIC}/assets/gallery/${asset ?? ''}/${asset ?? ''}.glb`;
      expect(existsSync(file), `${object.id}: ${file} is missing`).toBe(true);
    }
  });
});
