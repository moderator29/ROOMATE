/**
 * Sketchfab's Data API v3, politely.
 *
 * The API key is injected by the network proxy for `api.sketchfab.com`: no
 * variable here holds it and nothing here prints it. Calls are spaced at least
 * 1.5 s apart, and a 429 waits for Retry-After before one more try. The
 * signed download link is never printed either: it is a credential for five
 * minutes.
 */

import { readModelRecord, type ModelRecord } from './licence.ts';

const API = 'https://api.sketchfab.com/v3';
const MIN_GAP_MS = 1500;
const MAX_TRIES = 4;

let lastCall = 0;

const pause = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

async function politeFetch(url: string): Promise<Response> {
  for (let attempt = 1; ; attempt += 1) {
    const wait = lastCall + MIN_GAP_MS - Date.now();
    if (wait > 0) await pause(wait);
    lastCall = Date.now();
    const response = await fetch(url, { headers: { accept: 'application/json' } });
    if (response.status !== 429 && response.status < 500) return response;
    if (attempt >= MAX_TRIES) return response;
    const retryAfter = Number(response.headers.get('retry-after'));
    await pause(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 5000 * attempt);
  }
}

async function getJson(path: string): Promise<unknown> {
  const response = await politeFetch(`${API}${path}`);
  if (!response.ok) {
    throw new Error(`Sketchfab ${path.split('?')[0] ?? path}: HTTP ${String(response.status)}`);
  }
  return response.json();
}

export interface SearchOptions {
  readonly query: string;
  readonly licence: 'cc0' | 'by';
  readonly count: number;
  readonly maxFaces?: number;
  readonly sort: 'relevance' | 'likes' | 'views' | 'recent';
  /** A Sketchfab category slug, for example `architecture` or `furniture-home`. */
  readonly category?: string;
}

const SORTS: Readonly<Record<SearchOptions['sort'], string | null>> = {
  relevance: null,
  likes: '-likeCount',
  views: '-viewCount',
  recent: '-publishedAt',
};

export async function searchModels(options: SearchOptions): Promise<ModelRecord[]> {
  const params = new URLSearchParams({
    type: 'models',
    q: options.query,
    downloadable: 'true',
    license: options.licence,
    count: String(options.count),
  });
  const sort = SORTS[options.sort];
  if (sort !== null) params.set('sort_by', sort);
  if (options.maxFaces !== undefined) params.set('max_face_count', String(options.maxFaces));
  if (options.category !== undefined) params.set('categories', options.category);
  const body = await getJson(`/search?${params.toString()}`);
  const results =
    typeof body === 'object' && body !== null && 'results' in body && Array.isArray(body.results)
      ? (body.results as unknown[])
      : [];
  return results.flatMap((result) => {
    try {
      return [readModelRecord(result)];
    } catch {
      return [];
    }
  });
}

/** The model's own record: the only thing the licence gate reads. */
export async function getModel(uid: string): Promise<ModelRecord> {
  if (!/^[0-9a-f]{32}$/.test(uid)) throw new Error(`"${uid}" is not a Sketchfab uid`);
  return readModelRecord(await getJson(`/models/${uid}`));
}

/** Downloads the model's GLB archive into memory. */
export async function downloadGlb(uid: string): Promise<Uint8Array> {
  const body = await getJson(`/models/${uid}/download`);
  const glb = typeof body === 'object' && body !== null && 'glb' in body ? body.glb : null;
  const url =
    typeof glb === 'object' && glb !== null && 'url' in glb && typeof glb.url === 'string'
      ? glb.url
      : null;
  if (url === null) throw new Error(`${uid}: Sketchfab offers no GLB archive for this model`);
  const response = await fetch(url);
  if (!response.ok)
    throw new Error(`${uid}: the archive download failed (${String(response.status)})`);
  return new Uint8Array(await response.arrayBuffer());
}
