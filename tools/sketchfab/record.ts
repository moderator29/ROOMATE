/**
 * Every library model leaves a paper trail: a row in `ASSETS.csv`, a credit
 * in `CREDITS.md` when the licence asks for one, a `discovered` entry in the
 * gallery register, and a line in the library catalogue that
 * `docs/LIBRARY.md` is written from. Only the main coordinator approves.
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import type { AssetEntry } from '../../packages/shared/src/assetRegister.ts';
import { EMPTY_DECISION, sourceKey } from '../../packages/shared/src/assetRegister.ts';
import {
  readRegister,
  repoFile,
  today,
  writeJson,
  writeRegister,
} from '../assets/register-file.ts';
import { CATEGORIES, type CategoryId } from './categories.ts';
import { authorName, modelPage, type AcceptedLicence, type ModelRecord } from './licence.ts';
import type { OptimiseReport } from './optimise.ts';

export const LANE = 'agent-b-look';
export const CATALOGUE_PATH = 'tools/sketchfab/library.json';

export interface LibraryItem {
  readonly id: string;
  readonly uid: string;
  readonly name: string;
  readonly category: CategoryId;
  /** Served path, under `apps/client/public`. */
  readonly file: string;
  readonly lodFile: string | null;
  readonly triangles: number;
  readonly lodTriangles: number | null;
  readonly bytes: number;
  readonly sizeMetres: readonly [number, number, number];
  readonly licence: string;
  readonly author: string;
  readonly source: string;
  readonly thumbnail: string | null;
  readonly flatMaterials: readonly string[];
  readonly added: string;
}

export interface Catalogue {
  readonly items: LibraryItem[];
}

export function readCatalogue(): Catalogue {
  const path = repoFile(CATALOGUE_PATH);
  if (!existsSync(path)) return { items: [] };
  return JSON.parse(readFileSync(path, 'utf8')) as Catalogue;
}

export async function writeCatalogue(catalogue: Catalogue): Promise<void> {
  const items = [...catalogue.items].sort(
    (a, b) => a.category.localeCompare(b.category) || a.id.localeCompare(b.id),
  );
  await writeJson(CATALOGUE_PATH, { items });
}

export function upsertItem(catalogue: Catalogue, item: LibraryItem): Catalogue {
  return { items: [...catalogue.items.filter((each) => each.uid !== item.uid), item] };
}

/** One CSV field, quoted when it must be. */
export function csvField(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function assetsCsvRow(item: LibraryItem, report: OptimiseReport): string {
  const notes = [
    `Sketchfab uid ${item.uid}`,
    `${String(report.sourceTriangles)} -> ${String(item.triangles)} triangles`,
    item.lodFile === null ? 'no LOD' : `LOD1 ${String(item.lodTriangles)} triangles`,
    `${(item.bytes / 1024).toFixed(0)} KB`,
    `${item.sizeMetres.join(' x ')} m`,
    report.scaleReason,
    'meshopt, WebP textures',
    'library candidate: discovered, not in game until approved',
  ].join('; ');
  return [
    `apps/client/public${item.file}`,
    item.source,
    item.licence,
    item.author,
    'tools/sketchfab (glTF-Transform)',
    item.added,
    notes,
  ]
    .map(csvField)
    .join(',');
}

/** Replaces this file's row in ASSETS.csv, or appends it. */
export function writeAssetsRow(item: LibraryItem, report: OptimiseReport): void {
  const path = repoFile('ASSETS.csv');
  const lines = readFileSync(path, 'utf8').replace(/\n+$/, '').split('\n');
  const file = `apps/client/public${item.file}`;
  const kept = lines.filter((line) => !line.startsWith(`${file},`));
  kept.push(assetsCsvRow(item, report));
  writeFileSync(path, `${kept.join('\n')}\n`);
}

const CREDITS_HEADING = '## 3D models from Sketchfab (CC BY 4.0)';

/** Adds the credit line under the Sketchfab heading, once. */
export function writeCredit(credit: string, uid: string): void {
  const path = repoFile('CREDITS.md');
  let text = readFileSync(path, 'utf8');
  if (text.includes(modelPage(uid))) return;
  if (!text.includes(CREDITS_HEADING)) {
    text = `${text.replace(/\n+$/, '')}\n\n${CREDITS_HEADING}\n\nEach model below was downloaded through Sketchfab's API by \`tools/sketchfab/\`, its licence read on its own record, then optimised and rescaled. They are library candidates until the main coordinator approves them.\n`;
  }
  writeFileSync(path, `${text.replace(/\n+$/, '')}\n- ${credit}\n`);
}

/**
 * Adds the model to the register as Discovered, or, when the page is already
 * there, adds a note and leaves its status alone: only the coordinator moves it.
 */
export async function writeRegisterEntry(
  record: ModelRecord,
  licence: AcceptedLicence,
  credit: string | null,
  item: LibraryItem,
  report: OptimiseReport,
): Promise<string> {
  const register = readRegister();
  const page = modelPage(record.uid);
  const key = sourceKey(page);
  const date = today();
  const facts = `Library file ${item.file}: ${String(item.triangles)} triangles, ${(item.bytes / 1024).toFixed(0)} KB, ${item.sizeMetres.join(' x ')} m.`;
  const existing = register.assets.find((entry) => sourceKey(entry.source.url) === key);
  if (existing !== undefined) {
    const updated: AssetEntry = {
      ...existing,
      notes: [
        ...existing.notes,
        { by: LANE, on: date, text: `Refined into the library. ${facts}` },
      ],
    };
    await writeRegister(register.assets.map((entry) => (entry === existing ? updated : entry)));
    return existing.id;
  }
  const taken = new Set(register.assets.map((entry) => entry.id));
  let id = `sf-${item.id}`.slice(0, 80);
  for (let n = 2; taken.has(id); n += 1) id = `sf-${item.id}-${String(n)}`.slice(0, 80);
  const [category, subcategory] = CATEGORIES[item.category].register;
  const entry: AssetEntry = {
    id,
    name: record.name.trim(),
    category,
    subcategory,
    source: {
      site: 'Sketchfab',
      url: page,
      creator: authorName(record),
      needsAccount: true,
      paid: false,
      price: null,
    },
    licence: {
      name: licence.name,
      url: licence.url,
      commercialUse: true,
      modification: true,
      redistribution: true,
      attribution: credit,
    },
    technical: {
      formats: ['glb', 'gltf', 'usdz'],
      triangles: item.triangles,
      vertices: null,
      materials: report.materials,
      textures: `${String(report.textures)} WebP textures, longest side ${String(CATEGORIES[item.category].texturePx)} px`,
      textureFiles: [],
      scale: `real-world metres (${report.scaleReason})`,
      sizeMetres: [item.sizeMetres[0], item.sizeMetres[1], item.sizeMetres[2]],
      rigged: false,
      animated: false,
      animations: [],
      downloadBytes: null,
    },
    intendedUse: `${CATEGORIES[item.category].label}: realistic library model for the real-city sweep`,
    replaces: null,
    qualityNotes: `${facts}${report.flatMaterials.length > 0 ? ` Flat-colour materials to re-skin: ${report.flatMaterials.join(', ')}.` : ''} Thumbnail: ${item.thumbnail ?? 'none yet'}.`,
    previews: [],
    candidateFile: null,
    status: 'discovered',
    decision: { ...EMPTY_DECISION, licenceVerifiedBy: LANE },
    history: [
      {
        status: 'discovered',
        by: LANE,
        on: date,
        why: `Licence ${licence.name} read on the model's own API record; refined into the library by tools/sketchfab.`,
      },
    ],
    notes: [],
    productionFiles: [],
    addedBy: LANE,
    addedOn: date,
  };
  await writeRegister([...register.assets, entry]);
  return id;
}
