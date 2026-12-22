/**
 * Serves a frozen film build (`freeze.sh`) on this machine only:
 *
 *   npx tsx tools/film/serve.ts <folder> <port>
 */

import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';

const TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
};

const [folder, port] = process.argv.slice(2);
if (folder === undefined || port === undefined) throw new Error('Usage: serve.ts <folder> <port>');
const root = resolve(folder);

createServer((request, response) => {
  const path = decodeURIComponent((request.url ?? '/').split('?')[0] ?? '/');
  const file = resolve(root, `.${path === '/' ? '/index.html' : path}`);
  const found = file.startsWith(root + sep) ? statSync(file, { throwIfNoEntry: false }) : undefined;
  if (found?.isFile() !== true) {
    response.writeHead(404).end('not found');
    return;
  }
  response.writeHead(200, {
    'Content-Type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'Content-Length': found.size,
  });
  createReadStream(file).pipe(response);
}).listen(Number(port), '127.0.0.1', () => {
  console.log(`serving ${root} on ${port}`);
});
