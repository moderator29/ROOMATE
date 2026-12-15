/**
 * The kit's inbox batch: one gallery candidate per built prop, Shortlisted,
 * for the main coordinator to approve. `pnpm assets:ingest` folds it into the
 * register; `pnpm assets:diet` trims the pictures to the preview policy.
 *
 * Recipes are ROOMATE-owned: geometry written in code, worn in our palette and
 * in Poly Haven CC0 textures. A sourced prop that is one model, unchanged in
 * shape, points at that model's page and carries its licence. Recipes and
 * composites (several models, or models with our own parts) point at their own
 * LICENCE.md on GitHub, which names the recipe file and every source, so each
 * has a source page of its own. A composite is ROOMATE-owned when every piece
 * is CC0, and CC BY 4.0 with every credit line when any piece asks for one.
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import type { InboxBatch, InboxEntry } from '../../packages/shared/src/assetRegister.ts';
import { CANDIDATES_DIR, INBOX_DIR, repoFile, today, writeJson } from '../assets/register-file.ts';
import { isSurfaceId, SURFACES, surfaceLicence, surfacePage, type SurfaceId } from './surfaces.ts';
import type { PieceSource, SourcedRecord } from './sourced.ts';
import { KIT } from './kit/index.ts';
import { galleryId, type KitProp, type KitRecipe } from './kit/types.ts';

const LANE = 'lane-g';
const BATCH = `${INBOX_DIR}/lane-g-prop-kit.json`;
const REPO_URL = 'https://github.com/moderator29/ROOMATE/blob/main';
const VIEWS = ['three-quarter', 'front', 'side', 'top', 'close'];

interface Facts {
  readonly bytes: number;
  readonly triangles: number;
  readonly materials: number;
  readonly size: [number, number, number];
}

const folder = (id: string): string => `${CANDIDATES_DIR}/${id}`;

function readFacts(id: string): Facts | undefined {
  const path = repoFile(`${folder(id)}/facts.json`);
  return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as Facts) : undefined;
}

/** The recipe's own file, for the source link: `kit/<family>/<name>` lives in one of the kit files. */
function recipeFile(prop: KitProp): string {
  const files = ['flat-living', 'flat-living-small', 'flat-kitchen', 'flat-rooms', 'flat-sourced'];
  const quoted = `'${prop.id}'`;
  const file = files.find((name) => {
    const path = repoFile(`tools/props/kit/${name}.ts`);
    return existsSync(path) && readFileSync(path, 'utf8').includes(quoted);
  });
  return `tools/props/kit/${file ?? 'index'}.ts`;
}

/** The Poly Haven textures a recipe wears, from its parts' material keys. */
function surfacesOf(prop: KitRecipe): SurfaceId[] {
  const used = new Set<SurfaceId>();
  for (const part of prop.build()) {
    const [kind, name] = part.material.split(':');
    if (kind === 's' && name !== undefined && isSurfaceId(name)) used.add(name);
  }
  return [...used].sort();
}

function surfaceLines(surfaces: readonly SurfaceId[]): string[] {
  return surfaces.map((id) =>
    id === 'brushed' || id === 'nubby'
      ? `- ${id === 'brushed' ? 'Brushed metal' : 'Nubby boucle'}: drawn in code by EBEN STUDIO for ROOMATE (\`tools/props/surfaces.ts\`).`
      : `- "${SURFACES[id].slug}" by ${SURFACES[id].author}: ${surfacePage(id)}, CC0 1.0 (${surfaceLicence(id)}), read on the texture's own page on ${today()} by ${LANE}.`,
  );
}

function licenceNote(prop: KitProp, lines: readonly string[], owner: string): string {
  return [
    `# ${prop.name}`,
    '',
    `Kit id \`${prop.id}\`, Lane G (the prop kit), ${today()}. Real scale in metres, pivot at the floor centre, the kit's palette.`,
    '',
    `## Licence`,
    '',
    owner,
    '',
    '## Sources',
    '',
    ...(lines.length === 0 ? ['- None: palette colours only, no third-party file.'] : lines),
    '',
    'For review in the Asset Gallery only. Not in the game until the main coordinator approves it.',
    '',
  ].join('\n');
}

function technical(facts: Facts, textures: string, scale: string): InboxEntry['technical'] {
  return {
    formats: ['glb'],
    triangles: facts.triangles,
    vertices: null,
    materials: facts.materials,
    textures,
    textureFiles: [],
    scale,
    sizeMetres: facts.size,
    rigged: false,
    animated: false,
    animations: [],
    downloadBytes: facts.bytes,
  };
}

function previews(id: string): string[] {
  return VIEWS.map((view) => `${folder(id)}/preview/${view}.webp`).filter((path) =>
    existsSync(repoFile(path)),
  );
}

const OWN_LICENCE = (id: string): InboxEntry['licence'] => ({
  name: 'ROOMATE-owned',
  url: `${REPO_URL}/${folder(id)}/LICENCE.md`,
  commercialUse: true,
  modification: true,
  redistribution: true,
  attribution: null,
});

function base(
  prop: KitProp,
  id: string,
  facts: Facts,
): Omit<InboxEntry, 'source' | 'licence' | 'technical' | 'qualityNotes'> {
  return {
    id,
    name: prop.name,
    category: prop.register[0],
    subcategory: prop.register[1],
    intendedUse: prop.use,
    replaces: null,
    previews: previews(id),
    candidateFile: `${folder(id)}/${id}.glb`,
    status: 'shortlisted',
    note: `Lane G prop kit (${prop.group}, ${prop.kind}, ${prop.mount}); ${String(facts.triangles)} triangles before the intake's LODs.`,
  };
}

function recipeEntry(prop: KitRecipe, id: string, facts: Facts): InboxEntry {
  const surfaces = surfacesOf(prop);
  const file = recipeFile(prop);
  writeFileSync(
    repoFile(`${folder(id)}/LICENCE.md`),
    licenceNote(
      prop,
      [
        `- Geometry: written in code by EBEN STUDIO for ROOMATE, \`${file}\`.`,
        ...surfaceLines(surfaces),
      ],
      'ROOMATE-owned. The textures it wears are CC0 1.0; no credit is required.',
    ),
  );
  return {
    ...base(prop, id, facts),
    source: {
      site: 'ROOMATE prop kit',
      url: `${REPO_URL}/${folder(id)}/LICENCE.md`,
      creator: 'EBEN STUDIO for ROOMATE',
      needsAccount: false,
      paid: false,
      price: null,
    },
    licence: OWN_LICENCE(id),
    technical: technical(
      facts,
      surfaces.length === 0
        ? 'one 128 px palette atlas'
        : `a 128 px palette atlas and 512 px WebP sets: ${surfaces.join(', ')}`,
      'real-world metres, pivot at the floor centre',
    ),
    qualityNotes: `Built in code: bevelled edges, turned profiles, real product sizes. ${String(facts.materials)} materials.`,
  };
}

function sourcedEntry(prop: KitProp, id: string, facts: Facts, record: SourcedRecord): InboxEntry {
  const pieces = record.pieces;
  // One whole model, unchanged: its own page is the source. A variant cut from a set is our composite.
  const whole =
    prop.source === 'sourced' &&
    prop.pieces.every((piece) => piece.from !== 'polyhaven' || piece.part === undefined);
  const single = pieces.length === 1 && !record.ownParts && whole ? pieces[0] : undefined;
  const credits = [
    ...new Set(pieces.flatMap((piece) => (piece.credit === null ? [] : [piece.credit]))),
  ];
  const byPiece = pieces.find((piece: PieceSource) => piece.licence === 'CC BY 4.0');
  const licence: InboxEntry['licence'] =
    byPiece === undefined
      ? single === undefined
        ? OWN_LICENCE(id)
        : {
            name: 'CC0 1.0',
            url: single.licenceUrl,
            commercialUse: true,
            modification: true,
            redistribution: true,
            attribution: null,
          }
      : {
          name: 'CC BY 4.0',
          url: byPiece.licenceUrl,
          commercialUse: true,
          modification: true,
          redistribution: true,
          attribution: credits.join('; '),
        };
  const creators = [...new Set(pieces.map((piece) => piece.creator))].join(', ');
  return {
    ...base(prop, id, facts),
    source:
      single === undefined
        ? {
            site: 'ROOMATE prop kit',
            url: `${REPO_URL}/${folder(id)}/LICENCE.md`,
            creator: `EBEN STUDIO for ROOMATE, from models by ${creators}`,
            needsAccount: false,
            paid: false,
            price: null,
          }
        : {
            site: single.site,
            url: single.url,
            creator: single.creator,
            needsAccount: false,
            paid: false,
            price: null,
          },
    licence,
    technical: technical(
      facts,
      'the source PBR textures as 1024 px WebP, recoloured into the kit palette',
      'real-world metres, pivot at the floor centre',
    ),
    qualityNotes: `Sourced: ${pieces.map((piece) => `"${piece.title}" (${piece.site}, ${piece.licence})`).join(', ')}${record.ownParts ? ', with parts built in code' : ''}. Recoloured and rescaled.`,
  };
}

export async function registerKit(props: readonly KitProp[]): Promise<void> {
  const path = repoFile(BATCH);
  const existing: InboxEntry[] = existsSync(path)
    ? (JSON.parse(readFileSync(path, 'utf8')) as InboxBatch).assets
    : [];
  // Keep earlier entries for props not rebuilt this run, but drop any the kit no longer has.
  const kitIds = new Set(KIT.map((prop) => galleryId(prop)));
  const entries = new Map(
    existing.filter((entry) => kitIds.has(entry.id)).map((entry) => [entry.id, entry]),
  );
  for (const prop of props) {
    if (prop.source === 'existing') continue;
    const id = galleryId(prop);
    const facts = readFacts(id);
    if (facts === undefined) {
      console.error(`${prop.id}: not built yet (pnpm props build ${prop.id})`);
      process.exitCode = 1;
      continue;
    }
    if (prop.source === 'recipe') {
      entries.set(id, recipeEntry(prop, id, facts));
    } else {
      const record = JSON.parse(
        readFileSync(repoFile(`${folder(id)}/kit.json`), 'utf8'),
      ) as SourcedRecord;
      entries.set(id, sourcedEntry(prop, id, facts, record));
    }
  }
  const batch: InboxBatch = {
    lane: LANE,
    assets: [...entries.values()].sort((a, b) => a.id.localeCompare(b.id)),
  };
  await writeJson(BATCH, batch);
  console.log(`${BATCH}: ${String(batch.assets.length)} candidates`);
}
