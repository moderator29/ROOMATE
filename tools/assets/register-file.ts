/**
 * Reading and writing `assets/gallery/register.json`.
 *
 * Every tool goes through here so the file has one shape on disk: entries
 * sorted by id and formatted by prettier, which keeps two lanes' ingests from
 * conflicting on anything but the lines they really both touched.
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { format, resolveConfig } from 'prettier';
import {
  registerSchema,
  type AssetEntry,
  type AssetRegister,
} from '../../packages/shared/src/assetRegister.ts';

export const REPO = fileURLToPath(new URL('../../', import.meta.url));
export const GALLERY_DIR = 'assets/gallery';
export const REGISTER_PATH = `${GALLERY_DIR}/register.json`;
export const INBOX_DIR = `${GALLERY_DIR}/inbox`;
export const CANDIDATES_DIR = `${GALLERY_DIR}/candidates`;

export function repoFile(relativePath: string): string {
  return `${REPO}${relativePath}`;
}

export function repoFileExists(relativePath: string): boolean {
  return existsSync(repoFile(relativePath));
}

export function readRegister(): AssetRegister {
  const raw: unknown = JSON.parse(readFileSync(repoFile(REGISTER_PATH), 'utf8'));
  return registerSchema.parse(raw);
}

export async function writeRegister(assets: readonly AssetEntry[]): Promise<void> {
  const register: AssetRegister = {
    version: 1,
    assets: [...assets].sort((a, b) => a.id.localeCompare(b.id)),
  };
  await writeJson(REGISTER_PATH, register);
}

/** Writes JSON the way `pnpm format` would leave it. */
export async function writeJson(relativePath: string, value: unknown): Promise<void> {
  const path = repoFile(relativePath);
  const config = await resolveConfig(path);
  const body = await format(JSON.stringify(value), { ...config, filepath: path });
  writeFileSync(path, body);
}

/** Today as YYYY-MM-DD, in UTC so every machine writes the same day. */
export function today(): string {
  return new Date().toISOString().slice(0, 10);
}
