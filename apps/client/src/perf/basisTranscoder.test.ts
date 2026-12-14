import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const at = (path: string): Buffer => readFileSync(fileURLToPath(new URL(path, import.meta.url)));

describe('the Basis transcoder the client serves', () => {
  it('is the one from the three release the client is built against', () => {
    for (const file of ['basis_transcoder.js', 'basis_transcoder.wasm']) {
      const served = at(`../../public/basis/${file}`);
      const shipped = at(`../../node_modules/three/examples/jsm/libs/basis/${file}`);
      expect(served.equals(shipped), `${file} differs: copy it again from three`).toBe(true);
    }
  });
});
