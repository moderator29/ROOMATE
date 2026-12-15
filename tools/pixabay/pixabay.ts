/**
 * Search Pixabay and download picks into a staging folder.
 *
 *   pnpm pixabay search images "<query>" [--orientation horizontal|vertical] [--per 30] [--colors brown]
 *   pnpm pixabay search videos "<query>" [--per 30]
 *   pnpm pixabay get image <id> <out-file>
 *   pnpm pixabay get video <id> <out-file> [--size tiny|small|medium|large]
 *
 * The key comes from the environment variable PIXABAY_API_KEY and is sent
 * as the `key` query parameter, so a request URL is never printed: every line
 * this script writes, error messages included, goes through `redact()`.
 *
 * Pixabay asks that API results are cached for 24 hours and that files are
 * downloaded once rather than hotlinked. Every API answer is kept in
 * `tools/pixabay/.cache/` (gitignored) and reused for a day, and requests are
 * spaced well inside the limit of 100 a minute.
 *
 * The official API covers images and videos only. It has no endpoint for
 * music or sound effects, and the website is not scraped for them.
 */

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CACHE = join(dirname(fileURLToPath(import.meta.url)), '.cache');
const DAY_MS = 24 * 60 * 60 * 1000;
const GAP_MS = 800;
const API = 'https://pixabay.com/api/';

interface ImageHit {
  id: number;
  pageURL: string;
  tags: string;
  user: string;
  imageWidth: number;
  imageHeight: number;
  largeImageURL: string;
  webformatURL: string;
}

interface VideoFile {
  url: string;
  width: number;
  height: number;
  size: number;
}

interface VideoHit {
  id: number;
  pageURL: string;
  tags: string;
  user: string;
  duration: number;
  videos: Record<'large' | 'medium' | 'small' | 'tiny', VideoFile>;
}

interface Answer<T> {
  total: number;
  totalHits: number;
  hits: T[];
}

function apiKey(): string {
  const key = process.env.PIXABAY_API_KEY;
  if (key === undefined || key === '') throw new Error('PIXABAY_API_KEY is not set');
  return key;
}

/** Removes the key from any text before it is shown. */
function redact(text: string): string {
  const key = process.env.PIXABAY_API_KEY;
  const plain = key === undefined || key === '' ? text : text.split(key).join('[key]');
  return plain.replace(/([?&]key=)[^&\s"']+/g, '$1[key]');
}

function say(line: string): void {
  process.stdout.write(`${redact(line)}\n`);
}

let lastCall = 0;
async function pace(): Promise<void> {
  const wait = lastCall + GAP_MS - Date.now();
  if (wait > 0) await new Promise((done) => setTimeout(done, wait));
  lastCall = Date.now();
}

async function askApi<T>(path: string, params: Record<string, string>): Promise<Answer<T>> {
  const cacheKey = createHash('sha1')
    .update(path + JSON.stringify(params))
    .digest('hex');
  const cacheFile = join(CACHE, `${cacheKey}.json`);
  if (existsSync(cacheFile) && Date.now() - statSync(cacheFile).mtimeMs < DAY_MS) {
    return JSON.parse(readFileSync(cacheFile, 'utf8')) as Answer<T>;
  }
  const query = new URLSearchParams({ ...params, key: apiKey() });
  await pace();
  const response = await fetch(`${API}${path}?${query.toString()}`);
  if (!response.ok) {
    throw new Error(`Pixabay answered ${String(response.status)} for a ${path || 'image'} search`);
  }
  const body = (await response.json()) as Answer<T>;
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(cacheFile, JSON.stringify(body));
  return body;
}

function option(args: string[], name: string): string | undefined {
  const at = args.indexOf(`--${name}`);
  return at === -1 ? undefined : args[at + 1];
}

async function download(url: string, out: string): Promise<void> {
  await pace();
  const response = await fetch(url);
  if (!response.ok) throw new Error(`download failed with ${String(response.status)}`);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, Buffer.from(await response.arrayBuffer()));
}

async function searchImages(q: string, args: string[]): Promise<void> {
  const params: Record<string, string> = {
    q,
    image_type: 'photo',
    safesearch: 'true',
    per_page: option(args, 'per') ?? '30',
    order: 'popular',
  };
  const orientation = option(args, 'orientation');
  if (orientation !== undefined) params.orientation = orientation;
  const colors = option(args, 'colors');
  if (colors !== undefined) params.colors = colors;
  const answer = await askApi<ImageHit>('', params);
  say(`${String(answer.totalHits)} hits for "${q}"`);
  for (const hit of answer.hits) {
    say(
      `${String(hit.id)}\t${String(hit.imageWidth)}x${String(hit.imageHeight)}\t${hit.user}\t${hit.tags}`,
    );
  }
}

async function searchVideos(q: string, args: string[]): Promise<void> {
  const answer = await askApi<VideoHit>('videos/', {
    q,
    safesearch: 'true',
    per_page: option(args, 'per') ?? '30',
  });
  say(`${String(answer.totalHits)} hits for "${q}"`);
  for (const hit of answer.hits) {
    const small = hit.videos.small;
    say(
      `${String(hit.id)}\t${String(hit.duration)}s\t${String(small.width)}x${String(small.height)} ${String(Math.round(small.size / 1024))}kB\t${hit.user}\t${hit.tags}`,
    );
  }
}

async function getImage(id: string, out: string): Promise<void> {
  const [hit] = (await askApi<ImageHit>('', { id })).hits;
  if (hit === undefined) throw new Error(`no image ${id}`);
  await download(hit.largeImageURL, out);
  writeFileSync(`${out}.source.json`, JSON.stringify(sourceFacts(hit), null, 2) + '\n');
  say(`saved ${out} (${hit.pageURL}, by ${hit.user})`);
}

async function getVideo(id: string, out: string, size: string): Promise<void> {
  const [hit] = (await askApi<VideoHit>('videos/', { id })).hits;
  if (hit === undefined) throw new Error(`no video ${id}`);
  const file = hit.videos[size as keyof VideoHit['videos']];
  if (file.url === '') throw new Error(`video ${id} has no ${size} rendition`);
  await download(file.url, out);
  writeFileSync(`${out}.source.json`, JSON.stringify(sourceFacts(hit), null, 2) + '\n');
  say(`saved ${out} (${hit.pageURL}, by ${hit.user})`);
}

function sourceFacts(hit: ImageHit | VideoHit): Record<string, string | number> {
  return { id: hit.id, pageURL: hit.pageURL, user: hit.user, tags: hit.tags };
}

async function main(args: string[]): Promise<void> {
  const [verb, kind, first, second] = args;
  if (verb === 'search' && kind === 'images' && first !== undefined) {
    return searchImages(first, args);
  }
  if (verb === 'search' && kind === 'videos' && first !== undefined) {
    return searchVideos(first, args);
  }
  if (verb === 'get' && kind === 'image' && first !== undefined && second !== undefined) {
    return getImage(first, second);
  }
  if (verb === 'get' && kind === 'video' && first !== undefined && second !== undefined) {
    return getVideo(first, second, option(args, 'size') ?? 'small');
  }
  say('usage: search images|videos "<query>" | get image|video <id> <out-file>');
  process.exitCode = 1;
}

main(process.argv.slice(2)).catch((error: unknown) => {
  process.stderr.write(`${redact(error instanceof Error ? error.message : String(error))}\n`);
  process.exitCode = 1;
});
