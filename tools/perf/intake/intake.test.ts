import { describe, expect, it } from 'vitest';
import { Document } from '@gltf-transform/core';
import sharp from 'sharp';
import { ASSET_BUDGETS } from '../../../packages/content/src/perf/assetBudgets.ts';
import { parseArgs } from './args.ts';
import { checkProvenance, rowLine, withCredit, withRows, type AssetRow } from './ledger.ts';
import {
  compress,
  countTriangles,
  createIO,
  encodingFor,
  judgeLevel,
  measure,
  merge,
  simplifyTo,
  toKtx2,
} from './pipeline.ts';

/** A wavy grid of `cells` by `cells` quads: dense, and with a shape the simplifier must keep. */
function grid(cells: number): Document {
  const document = new Document();
  const buffer = document.createBuffer();
  const positions: number[] = [];
  const indices: number[] = [];
  for (let z = 0; z <= cells; z += 1) {
    for (let x = 0; x <= cells; x += 1) {
      positions.push(x / cells, Math.sin((x / cells) * Math.PI * 2) * 0.1, z / cells);
    }
  }
  for (let z = 0; z < cells; z += 1) {
    for (let x = 0; x < cells; x += 1) {
      const a = z * (cells + 1) + x;
      indices.push(a, a + cells + 1, a + 1, a + 1, a + cells + 1, a + cells + 2);
    }
  }
  const position = document
    .createAccessor()
    .setType('VEC3')
    .setArray(new Float32Array(positions))
    .setBuffer(buffer);
  const index = document
    .createAccessor()
    .setType('SCALAR')
    .setArray(new Uint32Array(indices))
    .setBuffer(buffer);
  const material = document.createMaterial('paint');
  const primitive = document
    .createPrimitive()
    .setAttribute('POSITION', position)
    .setIndices(index)
    .setMaterial(material);
  const mesh = document.createMesh('grid').addPrimitive(primitive);
  document.createScene().addChild(document.createNode('grid').setMesh(mesh));
  return document;
}

async function png(size: number): Promise<Uint8Array> {
  const data = await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: { r: 120, g: 80, b: 40, alpha: 1 },
    },
  })
    .png()
    .toBuffer();
  return new Uint8Array(data);
}

describe('simplifying to a budget', () => {
  it('reaches the triangle budget and never goes over it', async () => {
    await createIO();
    const document = grid(60);
    expect(countTriangles(document)).toBe(7_200);
    const simplified = await simplifyTo(document, 1_200);
    expect(simplified).not.toBeNull();
    const triangles = countTriangles(simplified ?? document);
    expect(triangles).toBeLessThanOrEqual(1_200);
    expect(triangles).toBeGreaterThan(200);
  });

  it('leaves a model already inside its budget alone', async () => {
    const document = grid(10);
    expect(await simplifyTo(document, 1_200)).toBe(document);
  });
});

describe('textures', () => {
  it('encodes colour as sRGB ETC1S and normals as UASTC, by slot', () => {
    expect(encodingFor(['baseColorTexture'])).toBe('colour');
    expect(encodingFor(['emissiveTexture'])).toBe('colour');
    expect(encodingFor(['normalTexture'])).toBe('normal');
    expect(encodingFor(['metallicRoughnessTexture', 'occlusionTexture'])).toBe('data');
  });

  it('writes a KTX2 texture the file declares, and the file reads back', async () => {
    const io = await createIO();
    const document = grid(4);
    const texture = document
      .createTexture('base')
      .setImage(await png(64))
      .setMimeType('image/png');
    document.getRoot().listMaterials()[0]?.setBaseColorTexture(texture);
    await toKtx2(document);
    await compress(document);
    expect(texture.getMimeType()).toBe('image/ktx2');
    const bytes = await io.writeBinary(document);
    const back = await io.readBinary(bytes);
    const used = back
      .getRoot()
      .listExtensionsUsed()
      .map((extension) => extension.extensionName);
    expect(used).toContain('KHR_texture_basisu');
    expect(used).toContain('EXT_meshopt_compression');
    expect(measure(back).textureSize).toBe(64);
  }, 30_000);
});

describe('the far level', () => {
  it('folds two plain-colour materials into one', async () => {
    const document = grid(4);
    const extra = document.createMaterial('trim').setBaseColorFactor([1, 0, 0, 1]);
    const primitive = document.getRoot().listMeshes()[0]?.listPrimitives()[0];
    if (primitive === undefined) throw new Error('grid has a primitive');
    const copy = primitive.clone().setMaterial(extra);
    document.getRoot().listMeshes()[0]?.addPrimitive(copy);
    expect(measure(document).materials).toBe(2);
    await merge(document, 'lod2');
    expect(measure(document).materials).toBe(1);
  });
});

describe('judging a level', () => {
  const budget = ASSET_BUDGETS['prop-small'].levels.lod0;
  const base = { materials: 1, meshes: 1, textures: 1, skinned: false, animations: 0 };

  it('passes inside the budget', () => {
    expect(
      judgeLevel('lod0', { ...base, triangles: 1_000, textureSize: 512 }, budget, 1).pass,
    ).toBe(true);
  });

  it('names both problems when triangles and texture are over', () => {
    const result = judgeLevel('lod0', { ...base, triangles: 5_000, textureSize: 2048 }, budget, 1);
    expect(result.pass).toBe(false);
    expect(result.problem).toContain('5000 triangles');
    expect(result.problem).toContain('2048 px');
  });
});

describe('the licence check', () => {
  const good = {
    licence: 'CC0-1.0',
    sourceUrl: 'https://example.org/models/lamp',
    author: 'Someone',
    title: 'Lamp',
    credit: undefined,
  };

  it('accepts a CC0 model with its download page', () => {
    expect(checkProvenance(good).ok).toBe(true);
  });

  it('refuses a model with no licence', () => {
    const result = checkProvenance({ ...good, licence: undefined });
    expect(result.ok).toBe(false);
  });

  it('refuses a licence that is not on the list', () => {
    const result = checkProvenance({ ...good, licence: 'CC-BY-NC-4.0' });
    expect(result.ok ? '' : result.reason).toContain('not accepted');
  });

  it('refuses a third-party model without an https download page', () => {
    expect(checkProvenance({ ...good, sourceUrl: 'somewhere' }).ok).toBe(false);
  });

  it('refuses CC-BY without a credit line, and keeps the credit with one', () => {
    expect(checkProvenance({ ...good, licence: 'CC-BY-4.0' }).ok).toBe(false);
    const result = checkProvenance({ ...good, licence: 'CC-BY-4.0', credit: 'Lamp by Someone' });
    expect(result.ok && result.provenance.credit).toBe('Lamp by Someone');
  });
});

describe('the licence log', () => {
  const row: AssetRow = {
    file: 'apps/client/public/assets/props/lamp.glb',
    source: 'https://example.org/lamp',
    licence: 'CC0-1.0',
    author: 'Someone',
    tool: 'intake',
    date: '2026-12-14',
    notes: 'LOD0, 1,000 triangles',
  };
  const csv = 'file,source,licence,author,tool,date,notes\nother.glb,x,CC0-1.0,a,b,2026-12-01,n\n';

  it('quotes a cell with a comma in it', () => {
    expect(rowLine(row)).toContain('"LOD0, 1,000 triangles"');
  });

  it('appends a new file and replaces the row of a file already logged', () => {
    const once = withRows(csv, [row]);
    expect(once.trim().split('\n')).toHaveLength(3);
    const again = withRows(once, [{ ...row, notes: 'LOD0, 900 triangles' }]);
    expect(again.trim().split('\n')).toHaveLength(3);
    expect(again).toContain('900 triangles');
    expect(again).toContain('other.glb');
  });

  it('adds a CC-BY credit under Models once', () => {
    const provenance = {
      licence: 'CC-BY-4.0' as const,
      sourceUrl: 'https://example.org/lamp',
      author: 'Someone',
      title: 'Lamp',
      credit: 'Lamp by Someone, CC BY 4.0',
    };
    const credits = withCredit('# Credits\n\n## Fonts\n\n- a font\n', provenance);
    expect(credits).toContain('## Models');
    expect(credits).toContain('https://example.org/lamp');
    expect(withCredit(credits, provenance)).toBe(credits);
  });
});

describe('the command line', () => {
  it('reads values, bare flags and the source', () => {
    const parsed = parseArgs(['lamp.glb', '--kind', 'prop-small', '--dry-run', '--name', 'lamp']);
    expect(parsed.positional).toEqual(['lamp.glb']);
    expect(parsed.values.get('kind')).toBe('prop-small');
    expect(parsed.flags.has('dry-run')).toBe(true);
  });

  it('refuses an option with no value', () => {
    expect(() => parseArgs(['--kind'])).toThrow('--kind needs a value');
  });
});
