/**
 * The licence gate: what may come in from Sketchfab, decided from the
 * model's own API record and nothing else.
 *
 * `docs/REAL-CITY.md`, asset rules: CC0 and CC-BY only. NC, ND, SA, Editorial,
 * Standard and anything paid are refused. A model that is not downloadable,
 * is age-restricted, or reads like a brand, a landmark, a game rip or a
 * cartoon is refused too, before a byte is downloaded.
 */

/** The fields of `GET /v3/models/{uid}` the gate and the logs read. */
export interface ModelRecord {
  readonly uid: string;
  readonly name: string;
  readonly viewerUrl: string;
  readonly isDownloadable: boolean;
  readonly isAgeRestricted: boolean | null;
  readonly price: number | null;
  readonly faceCount: number | null;
  readonly license: { readonly slug: string; readonly label: string } | null;
  readonly user: {
    readonly username: string;
    readonly displayName: string | null;
    readonly profileUrl: string | null;
  };
  readonly tags: readonly { readonly name: string }[];
  /** The listing picture nearest 256 px wide, for contact sheets. */
  readonly thumbnail: string | null;
}

function thumbnailOf(raw: Json): string | null {
  const thumbnails = raw['thumbnails'];
  const images =
    isObject(thumbnails) && Array.isArray(thumbnails['images']) ? thumbnails['images'] : [];
  let best: { url: string; gap: number } | null = null;
  for (const image of images) {
    if (!isObject(image)) continue;
    const url = str(image['url']);
    const width = num(image['width']);
    if (url === null || width === null) continue;
    const gap = Math.abs(width - 256);
    if (best === null || gap < best.gap) best = { url, gap };
  }
  return best?.url ?? null;
}

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const str = (value: unknown): string | null => (typeof value === 'string' ? value : null);
const num = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

/**
 * Reads an API record into the shape above, or throws when a field the gate
 * needs is missing: an unreadable record is refused, never guessed at.
 */
export function readModelRecord(raw: unknown): ModelRecord {
  if (!isObject(raw)) throw new Error('the model record is not an object');
  const uid = str(raw['uid']);
  const name = str(raw['name']);
  const user = raw['user'];
  if (uid === null || !/^[0-9a-f]{32}$/.test(uid)) throw new Error('the record has no uid');
  if (name === null) throw new Error(`${uid}: the record has no name`);
  if (!isObject(user) || str(user['username']) === null) {
    throw new Error(`${uid}: the record has no author`);
  }
  if (typeof raw['isDownloadable'] !== 'boolean') {
    throw new Error(`${uid}: the record does not say whether it is downloadable`);
  }
  const licence = raw['license'];
  const tags = Array.isArray(raw['tags']) ? raw['tags'] : [];
  return {
    uid,
    name,
    viewerUrl: str(raw['viewerUrl']) ?? `https://sketchfab.com/3d-models/${uid}`,
    isDownloadable: raw['isDownloadable'],
    isAgeRestricted: typeof raw['isAgeRestricted'] === 'boolean' ? raw['isAgeRestricted'] : null,
    price: num(raw['price']),
    faceCount: num(raw['faceCount']),
    // A search listing carries only the label; the gate needs the slug, which
    // only the model's own record has, so a listing can never pass the gate.
    license: isObject(licence)
      ? { slug: str(licence['slug']) ?? '', label: str(licence['label']) ?? '' }
      : null,
    user: {
      username: String(user['username']),
      displayName: str(user['displayName']),
      profileUrl: str(user['profileUrl']),
    },
    tags: tags.flatMap((tag) => {
      const tagName = isObject(tag) ? str(tag['name']) : null;
      return tagName === null ? [] : [{ name: tagName }];
    }),
    thumbnail: thumbnailOf(raw),
  };
}

export interface AcceptedLicence {
  readonly slug: 'cc0' | 'by';
  /** As the register and ASSETS.csv write it. */
  readonly name: string;
  readonly url: string;
  readonly needsCredit: boolean;
}

export const ACCEPTED: Readonly<Record<'cc0' | 'by', AcceptedLicence>> = {
  cc0: {
    slug: 'cc0',
    name: 'CC0 1.0',
    url: 'https://creativecommons.org/publicdomain/zero/1.0/',
    needsCredit: false,
  },
  by: {
    slug: 'by',
    name: 'CC BY 4.0',
    url: 'https://creativecommons.org/licenses/by/4.0/',
    needsCredit: true,
  },
};

/** Why each refused licence is refused, in words for the log. */
const REFUSED_LICENCES: Readonly<Record<string, string>> = {
  ed: 'Editorial licence: not for use in a product',
  st: 'Sketchfab Standard licence: a store licence, not an open one',
  'by-nc': 'NonCommercial: ROOMATE is a commercial product',
  'by-nc-sa': 'NonCommercial: ROOMATE is a commercial product',
  'by-nc-nd': 'NonCommercial and NoDerivatives',
  'by-nd': 'NoDerivatives: every model is optimised, which is a derivative',
  'by-sa': 'ShareAlike: not cleared by a DECISIONS line',
};

/**
 * Words in a title, tag or description that mean the model may not come in.
 * Matched as whole words, case ignored. Brands are the ones a street model
 * most often carries; landmarks are the ones a skyline most often borrows.
 */
const BRAND_WORDS = [
  'audi',
  'bmw',
  'mercedes',
  'benz',
  'porsche',
  'ferrari',
  'lamborghini',
  'tesla',
  'toyota',
  'honda',
  'nissan',
  'ford',
  'chevrolet',
  'chevy',
  'volkswagen',
  'vw',
  'hyundai',
  'kia',
  'mazda',
  'subaru',
  'lexus',
  'jeep',
  'dodge',
  'bugatti',
  'mclaren',
  'bentley',
  'rolls royce',
  'volvo',
  'peugeot',
  'renault',
  'fiat',
  'skoda',
  'mitsubishi',
  'cadillac',
  'ikea',
  'starbucks',
  'mcdonalds',
  'coca cola',
  'pepsi',
  'nike',
  'adidas',
  'apple',
  'samsung',
  'dior',
  'hermes',
  'birkin',
  'gucci',
  'louis vuitton',
  'chanel',
  'prada',
  'rolex',
  'coke',
  'dhl',
  'fedex',
  'gls',
  'oldsmobile',
  'suzuki',
  'logo',
  'brand',
  'branded',
  'trademark',
  'licence plate',
  'license plate',
] as const;

const LANDMARK_WORDS = [
  'landmark',
  'empire state',
  'chrysler building',
  'burj',
  'eiffel',
  'big ben',
  'shard',
  'gherkin',
  'petronas',
  'taipei 101',
  'one world trade',
  'world trade center',
  'flatiron',
  'times square',
  'sydney opera',
  // A model named after a real city is usually a real building, and the
  // world is global: no country-specific places.
  'london',
  'paris',
  'new york',
  'nyc',
  'manhattan',
  'chicago',
  'miami',
  'atlanta',
  'singapore',
  'dubai',
  'tokyo',
  'shanghai',
  'hong kong',
  'seoul',
  'berlin',
  'moscow',
  'toronto',
  'sydney',
  'los angeles',
  'san francisco',
  'seattle',
  'boston',
  'lagos',
  'mumbai',
  'beijing',
  'tower of',
  'bank of',
] as const;

const RIP_WORDS = [
  'ripped',
  'rip',
  'game rip',
  'extracted',
  'fan art',
  'fanart',
  'from the game',
] as const;

const CARTOON_WORDS = [
  'low poly',
  'lowpoly',
  'low-poly',
  'cartoon',
  'toon',
  'stylized',
  'stylised',
  'voxel',
  'chibi',
  'cel shaded',
  'kawaii',
  'polygonal',
  'psx',
  'ps1',
  'hand painted',
  'handpainted',
  'painted style',
] as const;

function wordPattern(word: string): RegExp {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[\s-]+/g, '[\\s_-]*');
  return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`, 'i');
}

const SCREENS: readonly { readonly kind: string; readonly words: readonly string[] }[] = [
  { kind: 'a brand or logo', words: BRAND_WORDS },
  { kind: 'a real landmark', words: LANDMARK_WORDS },
  { kind: 'a possible game rip', words: RIP_WORDS },
  { kind: 'a cartoon or low-poly style', words: CARTOON_WORDS },
];

/** What the title and tags say about the model, or null when nothing is wrong. */
export function contentScreen(record: Pick<ModelRecord, 'name' | 'tags'>): string | null {
  const texts = [record.name, ...record.tags.map((tag) => tag.name)];
  for (const { kind, words } of SCREENS) {
    for (const word of words) {
      const pattern = wordPattern(word);
      const hit = texts.find((text) => pattern.test(text));
      if (hit !== undefined) return `reads as ${kind} ("${word}" in "${hit}")`;
    }
  }
  return null;
}

export type GateVerdict =
  | { readonly ok: true; readonly licence: AcceptedLicence; readonly credit: string | null }
  | { readonly ok: false; readonly reason: string };

/** The page a licence was read on: the model's own Sketchfab page. */
export function modelPage(uid: string): string {
  return `https://sketchfab.com/3d-models/${uid}`;
}

export function authorName(record: Pick<ModelRecord, 'user'>): string {
  const display = record.user.displayName?.trim();
  return display !== undefined && display !== '' ? display : record.user.username;
}

/** The credit line CC BY 4.0 asks for: title, source, author, licence. */
export function creditLine(record: ModelRecord): string {
  const profile = record.user.profileUrl ?? `https://sketchfab.com/${record.user.username}`;
  return `"${record.name.trim()}" (${modelPage(record.uid)}) by ${authorName(record)} (${profile}), licensed under CC BY 4.0 (${ACCEPTED.by.url}). Optimised and rescaled for ROOMATE.`;
}

/**
 * The gate. Reads only the record the API returned for this model, so a
 * search listing that is out of date can never let a model through.
 */
export function licenceGate(record: ModelRecord): GateVerdict {
  if (record.license === null) return { ok: false, reason: 'the record names no licence' };
  const { slug } = record.license;
  if (slug !== 'cc0' && slug !== 'by') {
    return {
      ok: false,
      reason: REFUSED_LICENCES[slug] ?? `licence "${slug}" is not CC0 or CC BY`,
    };
  }
  if (/editorial/i.test(record.license.label)) {
    return { ok: false, reason: 'Editorial licence: not for use in a product' };
  }
  if (record.price !== null && record.price > 0) {
    return { ok: false, reason: 'a paid model' };
  }
  if (!record.isDownloadable) return { ok: false, reason: 'the author does not allow downloads' };
  if (record.isAgeRestricted === true) return { ok: false, reason: 'an age-restricted model' };
  const screen = contentScreen(record);
  if (screen !== null) return { ok: false, reason: screen };
  const licence = ACCEPTED[slug];
  return { ok: true, licence, credit: licence.needsCredit ? creditLine(record) : null };
}
