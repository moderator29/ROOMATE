/**
 * The Asset Gallery's register: one record per third-party asset candidate.
 *
 * The file is `assets/gallery/register.json`. Research lanes add candidates
 * through `assets/gallery/inbox/*.json` and `tools/assets/ingest.ts`; the
 * gallery page reads it; `tools/assets/status.ts` moves a candidate along the
 * pipeline; `tools/assets/intake.ts` refuses anything that is not approved.
 *
 * The one rule this file exists to hold: **only the main coordinator
 * approves.** A candidate whose status is Approved, or anything after it,
 * must carry a decision record naming the main coordinator as approver.
 * `tools/guards/asset-register.test.ts` runs `checkRegister` on every test
 * run, so a lane that edits the JSON by hand to skip the queue turns the
 * build red.
 *
 * This module is deliberately not exported from the package index: it is a
 * developer tool's schema, and the game and the server never load it.
 */

import { z } from 'zod';

/** The name the decision record must carry for an approval to count. */
export const MAIN_COORDINATOR = 'main-coordinator';

export const ASSET_STATUSES = [
  'discovered',
  'awaiting-inspection',
  'under-review',
  'shortlisted',
  'approved',
  'assigned',
  'integrated',
  'verified',
  'rejected',
  'needs-improvement',
] as const;

export type AssetStatus = (typeof ASSET_STATUSES)[number];

/** The founder's own words for each status, as the gallery prints them. */
export const STATUS_LABELS: Readonly<Record<AssetStatus, string>> = {
  discovered: 'Discovered',
  'awaiting-inspection': 'Awaiting inspection',
  'under-review': 'Under review',
  shortlisted: 'Shortlisted',
  approved: 'Approved by the main coordinator',
  assigned: 'Assigned for implementation',
  integrated: 'Integrated',
  verified: 'Tested and verified',
  rejected: 'Rejected',
  'needs-improvement': 'Needs improvement',
};

/** The forward pipeline, in order. Rejected and Needs improvement sit beside it. */
export const PIPELINE: readonly AssetStatus[] = [
  'discovered',
  'awaiting-inspection',
  'under-review',
  'shortlisted',
  'approved',
  'assigned',
  'integrated',
  'verified',
];

/** What a research or implementation lane may set on its own. */
export const LANE_STATUSES: readonly AssetStatus[] = [
  'discovered',
  'awaiting-inspection',
  'under-review',
  'shortlisted',
  'rejected',
  'needs-improvement',
];

/** Approved and everything after it: these need the coordinator's approval on record. */
export const APPROVED_STATUSES: readonly AssetStatus[] = [
  'approved',
  'assigned',
  'integrated',
  'verified',
];

export function isApprovedStatus(status: AssetStatus): boolean {
  return APPROVED_STATUSES.includes(status);
}

/**
 * The category tree from §3 of the founder's gallery document. It is the
 * starting set: a candidate may name a category or subcategory that is not
 * here, and the gallery grows the tree from the data.
 */
export const CATEGORY_TREE: Readonly<Record<string, readonly string[]>> = {
  Vehicles: [
    'Supercars',
    'Hypercars',
    'Luxury cars',
    'Sports cars',
    'Sedans',
    'SUVs',
    'Off-road vehicles',
    'Motorcycles',
    'Superbikes',
    'Scooters',
    'Bicycles',
    'Commercial vehicles',
    'Boats and other transport',
  ],
  'Residential architecture': [
    'Bungalows',
    'Detached houses',
    'Semi-detached houses',
    'Duplexes',
    'Luxury homes',
    'Mansions',
    'Villas',
    'Gated estates',
    'Apartment buildings',
    'High-rise towers',
    'Penthouses',
    'Farmhouses',
    'Coastal homes',
  ],
  Interiors: [
    'Living rooms',
    'Bedrooms',
    'Kitchens',
    'Dining rooms',
    'Bathrooms',
    'Home offices',
    'Gaming rooms',
    'Garages',
    'Balconies',
    'Terraces',
    'Rooftops',
    'Hallways',
    'Laundry rooms',
  ],
  'Furniture and household objects': [
    'Sofas',
    'Beds',
    'Chairs',
    'Tables',
    'Cabinets',
    'Wardrobes',
    'Appliances',
    'Electronics',
    'Lighting',
    'Decorations',
    'Rugs',
    'Plants',
    'Wall art',
  ],
  'Streets and infrastructure': [
    'Roads',
    'Pavements',
    'Streetlights',
    'Traffic lights',
    'Road signs',
    'Bridges',
    'Parking',
    'Fences',
    'Gates',
    'Street furniture',
    'Public spaces',
  ],
  'Commercial environments': [
    'Restaurants',
    'Cafes',
    'Bakeries',
    'Supermarkets',
    'Shopping malls',
    'Hotels',
    'Salons',
    'Barbershops',
    'Gyms',
    'Offices',
    'Clubs',
    'Shops',
    'Market stalls',
  ],
  'Nature and destinations': [
    'Trees',
    'Flowers',
    'Grass',
    'Forests',
    'Farms',
    'Gardens',
    'Beaches',
    'Resorts',
    'Lakes',
    'Rivers',
    'Parks',
    'Mountains',
    'Wildlife',
  ],
  'Characters and animation': [
    'Human NPCs',
    'Animals',
    'Clothing',
    'Accessories',
    'Everyday animations',
    'Social animations',
    'Vehicle animations',
    'Work and household animations',
  ],
};

const text = z.string().trim().min(1);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'a date as YYYY-MM-DD');
const httpUrl = z.url({ protocol: /^https?$/ });
/** A path inside the repository, forward slashes, never climbing out. */
const repoPath = z
  .string()
  .regex(/^(?!\/)(?!.*\.\.)[\w@.+\-/ ]+$/, 'a path relative to the repository root');

export const assetIdSchema = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'lower-case words joined by hyphens')
  .max(80);

export const sourceSchema = z.strictObject({
  /** The marketplace or library, as it calls itself. */
  site: text,
  /** The asset's own page: the one the licence was read on. */
  url: httpUrl,
  creator: text,
  /** True when the download needs a login. No lane opens or uses an account. */
  needsAccount: z.boolean(),
  paid: z.boolean(),
  /** The price as the page shows it, with its currency. Null when free. */
  price: z.string().trim().min(1).nullable(),
});

export const licenceSchema = z.strictObject({
  /** For example "CC0 1.0" or "CC BY 4.0". Never just "free". */
  name: text,
  /** Where the licence text itself can be read. */
  url: httpUrl,
  commercialUse: z.boolean(),
  modification: z.boolean(),
  /** May the file be served to a player's browser? */
  redistribution: z.boolean(),
  /** The credit line the licence asks for. Null when none is needed. */
  attribution: z.string().trim().min(1).nullable(),
});

export const textureFactSchema = z.strictObject({
  name: z.string(),
  mimeType: z.string(),
  width: z.number().int().nonnegative(),
  height: z.number().int().nonnegative(),
  bytes: z.number().int().nonnegative(),
});

export const technicalSchema = z.strictObject({
  /** Every format the source offers, for example ["glb", "fbx", "blend"]. */
  formats: z.array(text).min(1),
  /** Null until somebody has counted them. `tools/assets/preview.ts` does. */
  triangles: z.number().int().nonnegative().nullable(),
  vertices: z.number().int().nonnegative().nullable(),
  materials: z.number().int().nonnegative().nullable(),
  /** In words: "four 2K PBR sets", "one 1024 px atlas", "vertex colours only". */
  textures: z.string(),
  /** Measured from the file. Empty until the preview tool has read it. */
  textureFiles: z.array(textureFactSchema),
  /** In words: "real-world metres", "about 100x too large". */
  scale: z.string(),
  /** Width, height, depth of the bounding box in metres. */
  sizeMetres: z.tuple([z.number(), z.number(), z.number()]).nullable(),
  rigged: z.boolean(),
  animated: z.boolean(),
  animations: z.array(z.string()),
  downloadBytes: z.number().int().nonnegative().nullable(),
});

export const integrationStatusSchema = z.enum([
  'not-started',
  'in-progress',
  'integrated',
  'verified',
]);

export const decisionSchema = z.strictObject({
  /** Who made the latest decision about this candidate. */
  by: z.string().trim().min(1).nullable(),
  on: isoDate.nullable(),
  /** Why it was selected, rejected or sent back. */
  why: z.string().trim().min(1).nullable(),
  /** Who read the licence on the asset's own page. */
  licenceVerifiedBy: z.string().trim().min(1).nullable(),
  /** Must be `main-coordinator` for Approved and every later status. */
  approvedBy: z.string().trim().min(1).nullable(),
  approvedOn: isoDate.nullable(),
  /**
   * A decision by the main coordinator that is not yet an approval: the
   * candidate is wanted, on conditions. The status stays Shortlisted, and the
   * intake still refuses it, until the conditions are met and the coordinator
   * approves.
   */
  verdict: z.enum(['conditional-approve']).nullable(),
  /** What must happen before a conditional approval becomes an approval. */
  conditions: z.string().trim().min(1).nullable(),
  /** The implementation lane the asset is assigned to, or intended for. */
  assignedLane: z.string().trim().min(1).nullable(),
  integrationStatus: integrationStatusSchema,
});

export const historyEntrySchema = z.strictObject({
  status: z.enum(ASSET_STATUSES),
  by: text,
  on: isoDate,
  why: text,
});

/** A remark on a candidate that is not a decision: a likely verdict, a thing to check. */
export const noteSchema = z.strictObject({
  by: text,
  on: isoDate,
  text,
});

/** What a lane writes about a candidate. Everything here is a fact or a note. */
const candidateShape = {
  id: assetIdSchema,
  name: text,
  category: text,
  subcategory: text,
  source: sourceSchema,
  licence: licenceSchema,
  technical: technicalSchema,
  /** Where in the game it would go. */
  intendedUse: text,
  /** The placeholder it would replace, as a path or a plain description. */
  replaces: z.string().trim().min(1).nullable(),
  qualityNotes: z.string(),
  /** Preview images in the repository, best first. */
  previews: z.array(repoPath),
  /** The downloaded candidate file in the repository, when there is one. */
  candidateFile: repoPath.nullable(),
} as const;

export const assetEntrySchema = z.strictObject({
  ...candidateShape,
  status: z.enum(ASSET_STATUSES),
  decision: decisionSchema,
  history: z.array(historyEntrySchema),
  /** Remarks that do not move the status. The newest is last. */
  notes: z.array(noteSchema),
  /** Where the intake wrote the game-ready files. Empty until it has run. */
  productionFiles: z.array(repoPath),
  addedBy: text,
  addedOn: isoDate,
});

export const registerSchema = z.strictObject({
  version: z.literal(1),
  assets: z.array(assetEntrySchema),
});

/**
 * One candidate in an inbox batch. The status is optional and limited to
 * what a lane may set; the decision record and history are the register's.
 */
export const inboxEntrySchema = z.strictObject({
  ...candidateShape,
  status: z.enum(ASSET_STATUSES).optional(),
  /** Why the lane rates it as it does. Goes into the history line. */
  note: z.string().trim().min(1).optional(),
  /** Who read the licence on the page, if not the batch's lane. */
  licenceVerifiedBy: z.string().trim().min(1).optional(),
});

export const inboxBatchSchema = z.strictObject({
  /** Who is submitting: "lane-33", "lane-30". */
  lane: text,
  assets: z.array(inboxEntrySchema),
});

export type AssetSource = z.infer<typeof sourceSchema>;
export type AssetLicence = z.infer<typeof licenceSchema>;
export type AssetTechnical = z.infer<typeof technicalSchema>;
export type TextureFact = z.infer<typeof textureFactSchema>;
export type AssetDecision = z.infer<typeof decisionSchema>;
export type AssetHistoryEntry = z.infer<typeof historyEntrySchema>;
export type AssetNote = z.infer<typeof noteSchema>;
export type AssetEntry = z.infer<typeof assetEntrySchema>;
export type AssetRegister = z.infer<typeof registerSchema>;
export type InboxEntry = z.infer<typeof inboxEntrySchema>;
export type InboxBatch = z.infer<typeof inboxBatchSchema>;

export const EMPTY_DECISION: AssetDecision = {
  by: null,
  on: null,
  why: null,
  licenceVerifiedBy: null,
  approvedBy: null,
  approvedOn: null,
  verdict: null,
  conditions: null,
  assignedLane: null,
  integrationStatus: 'not-started',
};

/**
 * Two links to the same page compare equal: the scheme, `www.`, a trailing
 * slash, the query and the fragment are all ways one page gets two spellings.
 */
export function sourceKey(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const path = parsed.pathname.replace(/\/+$/, '');
    return `${host}${path}`;
  } catch {
    return url.trim().toLowerCase();
  }
}

/** Accepts "Shortlisted", "needs improvement" or "awaiting-inspection". */
export function parseStatus(value: string): AssetStatus | undefined {
  const wanted = value.trim().toLowerCase().replace(/\s+/g, '-');
  const direct = ASSET_STATUSES.find((status) => status === wanted);
  if (direct !== undefined) return direct;
  return ASSET_STATUSES.find(
    (status) => STATUS_LABELS[status].toLowerCase().replace(/\s+/g, '-') === wanted,
  );
}

/** The rules one entry must keep, beyond its shape. Returns what is wrong. */
export function checkEntry(entry: AssetEntry): string[] {
  const problems: string[] = [];
  const say = (message: string): void => {
    problems.push(`${entry.id}: ${message}`);
  };
  const { decision, licence, source, status } = entry;

  if (isApprovedStatus(status)) {
    if (decision.approvedBy !== MAIN_COORDINATOR) {
      say(
        `status "${STATUS_LABELS[status]}" needs decision.approvedBy to be "${MAIN_COORDINATOR}"; only the main coordinator approves`,
      );
    }
    if (decision.approvedOn === null) say('an approval needs decision.approvedOn');
    if (decision.why === null) say('an approval needs decision.why');
    if (decision.licenceVerifiedBy === null) {
      say('an approved asset needs decision.licenceVerifiedBy: who read the licence');
    }
    if (!licence.commercialUse) say('approved, but the licence does not allow commercial use');
    if (!licence.redistribution) {
      say('approved, but the licence does not allow serving the file to a browser');
    }
  } else if (decision.approvedBy !== null || decision.approvedOn !== null) {
    say(`status "${STATUS_LABELS[status]}" must not carry an approval`);
  }

  if (decision.verdict === 'conditional-approve') {
    if (status !== 'shortlisted') {
      say('a conditional approval sits at "Shortlisted" until the main coordinator approves');
    }
    if (decision.by !== MAIN_COORDINATOR) {
      say('only the main coordinator gives a conditional approval');
    }
    if (decision.conditions === null) say('a conditional approval needs its conditions');
  } else if (decision.conditions !== null) {
    say('conditions are recorded only with a conditional approval');
  }

  const needsLane = status === 'assigned' || status === 'integrated' || status === 'verified';
  if (needsLane && decision.assignedLane === null) {
    say(`status "${STATUS_LABELS[status]}" needs decision.assignedLane`);
  }
  if (status === 'integrated' && decision.integrationStatus === 'not-started') {
    say('status "Integrated" but decision.integrationStatus says not started');
  }
  if (status === 'verified' && decision.integrationStatus !== 'verified') {
    say('status "Tested and verified" needs decision.integrationStatus "verified"');
  }
  if (!isApprovedStatus(status) && decision.integrationStatus !== 'not-started') {
    say('integration cannot have started before approval');
  }

  if (source.paid && source.price === null) say('a paid asset needs its price');
  if (!source.paid && source.price !== null) say('a free asset must not carry a price');
  if (/^free( download)?$/i.test(licence.name)) {
    say('"free" is not a licence; name the licence the page states');
  }
  if (entry.productionFiles.length > 0 && !isApprovedStatus(status)) {
    say('it has production files but is not approved; nothing unapproved goes into the game');
  }
  if (entry.history.length === 0) say('the history is empty');
  const last = entry.history[entry.history.length - 1];
  if (last !== undefined && last.status !== status) {
    say(`the last history line says "${last.status}" but the status is "${status}"`);
  }
  return problems;
}

/**
 * How many pictures a candidate keeps in git, and how heavy they may be.
 *
 * A candidate that has been shortlisted or decided keeps the pictures a
 * ruling needs: four studio views and a close view. One that is only
 * Discovered keeps a single three-quarter view, enough to recognise it in
 * the list; the rest are made again if a lane shortlists it.
 */
export interface PreviewPolicy {
  readonly maxPictures: number;
  readonly maxSide: number;
  readonly maxBytes: number;
}

export const PREVIEW_POLICY_FULL: PreviewPolicy = {
  maxPictures: 6,
  maxSide: 800,
  maxBytes: 90_000,
};
export const PREVIEW_POLICY_DISCOVERED: PreviewPolicy = {
  maxPictures: 1,
  maxSide: 480,
  maxBytes: 15_000,
};

export function previewPolicy(status: AssetStatus): PreviewPolicy {
  return status === 'discovered' ? PREVIEW_POLICY_DISCOVERED : PREVIEW_POLICY_FULL;
}

/** Where a candidate's own files live: `assets/gallery/candidates/<id>/`. */
export function candidateFolder(id: string): string {
  return `assets/gallery/candidates/${id}`;
}

/**
 * A candidate file is a local cache entry and is not in git, so it is not
 * required to exist. What must be in the repository for it is the record:
 * the licence note and the measured facts, in the candidate's own folder.
 */
export function candidateFileProblems(
  entry: Pick<AssetEntry, 'id' | 'candidateFile'>,
  fileExists: (repoRelativePath: string) => boolean,
): string[] {
  if (entry.candidateFile === null) return [];
  const folder = candidateFolder(entry.id);
  const problems: string[] = [];
  if (!entry.candidateFile.startsWith(`${folder}/`)) {
    problems.push(`the candidate file must be under ${folder}/`);
  }
  for (const record of ['LICENCE.md', 'facts.json']) {
    if (!fileExists(`${folder}/${record}`)) {
      problems.push(`${folder}/${record} is not in the repository`);
    }
  }
  return problems;
}

/**
 * The whole-register check the guard runs: shape, then the rules that span
 * entries. `fileExists` is passed in so this module stays free of `node:fs`.
 */
export function checkRegister(
  data: unknown,
  fileExists: (repoRelativePath: string) => boolean,
): string[] {
  const parsed = registerSchema.safeParse(data);
  if (!parsed.success) {
    return parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
  }
  const problems: string[] = [];
  const ids = new Map<string, number>();
  const sources = new Map<string, string>();
  for (const entry of parsed.data.assets) {
    ids.set(entry.id, (ids.get(entry.id) ?? 0) + 1);
    const key = sourceKey(entry.source.url);
    const first = sources.get(key);
    if (first !== undefined) {
      problems.push(`${entry.id}: same source page as ${first} (${entry.source.url})`);
    } else {
      sources.set(key, entry.id);
    }
    problems.push(...checkEntry(entry));
    for (const path of entry.previews) {
      if (!path.startsWith('assets/gallery/')) {
        problems.push(`${entry.id}: ${path} is outside assets/gallery/`);
      } else if (!fileExists(path)) {
        problems.push(`${entry.id}: ${path} is not in the repository`);
      }
    }
    problems.push(...candidateFileProblems(entry, fileExists).map((p) => `${entry.id}: ${p}`));
  }
  for (const [id, count] of ids) {
    if (count > 1) problems.push(`${id}: the id is used ${String(count)} times`);
  }
  return problems;
}
