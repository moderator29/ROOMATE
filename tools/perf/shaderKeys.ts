/**
 * Reads three's own name for a shader, which is every setting it was built
 * with, joined by commas. Two uses that differ in one setting are two
 * shaders, and a phone builds both.
 */

/** three r18x, `getProgramCacheKeyParameters`: the settings in order, after the material's own part. */
const SETTINGS = [
  ...['precision', 'colour space', 'mirror kind', 'mirror blur', 'mirror levels', 'mirror size'],
  ...['map', 'alphaMap', 'lightMap', 'aoMap', 'bumpMap', 'normalMap', 'displacementMap'],
  ...['emissiveMap', 'metalnessMap', 'roughnessMap', 'anisotropyMap', 'clearcoatMap'],
  ...['clearcoatNormalMap', 'clearcoatRoughnessMap', 'diffuseRoughnessMap', 'iridescenceMap'],
  ...['iridescenceThicknessMap', 'sheenColorMap', 'sheenRoughnessMap', 'specularMap'],
  ...['specularColorMap', 'specularIntensityMap', 'transmissionMap', 'thicknessMap', 'combine'],
  ...['fogExp', 'sizeAttenuation', 'morphs', 'sun lights', 'directional lights', 'point lights'],
  ...['spot lights', 'spot maps', 'hemi lights', 'area lights', 'sun shadows'],
  ...['directional shadows', 'point shadows', 'spot shadows', 'spot shadow maps', 'probes'],
  ...['probe grids', 'shadow kind', 'tone mapping', 'planes', 'plane intersections'],
  ...['depth packing', 'switches', 'more switches', 'output'],
];

/** The bits of `switches`, by number. Only the ones the game uses are named. */
const SWITCHES: Readonly<Record<number, string>> = {
  0: 'instanced',
  1: 'instance colours',
  7: 'clearcoat',
  9: 'alpha test',
  10: 'vertex colours',
  11: 'vertex alphas',
  17: 'speckled',
  18: 'batched',
};
const MORE_SWITCHES: Readonly<Record<number, string>> = {
  2: 'flat',
  5: 'skinned',
  9: 'premultiplied',
  11: 'both sides',
  12: 'back only',
  17: 'solid',
};
/** Settings whose value is worth reading, not only whether there is one. */
const COUNTED = ['mirror size', 'directional lights', 'point lights', 'planes'] as const;

export interface ShaderKey {
  /** three's shader: `physical`, `basic`, `depth`, or a number for one written by hand. */
  readonly shader: string;
  /** What the material adds to it, as it names itself, on one line. */
  readonly added: string;
  readonly switches: readonly string[];
  readonly counts: Readonly<Partial<Record<(typeof COUNTED)[number], string>>>;
}

function bits(mask: string | undefined, names: Readonly<Record<number, string>>): string[] {
  const value = Number(mask ?? '0');
  return Object.entries(names)
    .filter(([bit]) => (value >> Number(bit)) & 1)
    .map(([, name]) => name);
}

export function readKey(key: string): ShaderKey {
  const parts = key.split(',');
  const from = parts.findIndex((part) => part === 'highp' || part === 'mediump');
  const shader = parts[0] ?? '';
  if (from < 0) return { shader, added: '', switches: [], counts: {} };
  const at = new Map(SETTINGS.map((name, i) => [name, parts[from + i] ?? '']));
  const on = (value: string | undefined): boolean =>
    value !== undefined && value !== '' && value !== 'false' && value !== '0';
  return {
    shader: shader.slice(0, 20),
    added: parts
      .slice(from + SETTINGS.length)
      .join(',')
      .replaceAll(/\s+/g, ' ')
      .slice(0, 80),
    switches: [
      ...SETTINGS.filter((name) => name.endsWith('Map') || name === 'map').filter((name) =>
        on(at.get(name)),
      ),
      ...bits(at.get('switches'), SWITCHES),
      ...bits(at.get('more switches'), MORE_SWITCHES),
    ],
    counts: Object.fromEntries(
      COUNTED.filter((name) => on(at.get(name))).map((name) => [name, at.get(name) ?? '']),
    ),
  };
}
