/**
 * The licence log: `ASSETS.csv` rows and `CREDITS.md` lines for what the
 * intake writes. Same columns and conventions as Lane 16's sound intake
 * (`docs/design/SOUND.md` §13): the exact download page as the source, the
 * licence, the author, the tool, the date, and the bytes in the notes.
 */

import {
  INTAKE_LICENCES,
  isIntakeLicence,
  type IntakeLicence,
} from '../../../packages/content/src/perf/assetBudgets.ts';

export const ASSET_COLUMNS = [
  'file',
  'source',
  'licence',
  'author',
  'tool',
  'date',
  'notes',
] as const;

export type AssetRow = Readonly<Record<(typeof ASSET_COLUMNS)[number], string>>;

function cell(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function rowLine(row: AssetRow): string {
  return ASSET_COLUMNS.map((column) => cell(row[column])).join(',');
}

/** The file column of a CSV line, honouring a quoted first cell. */
function fileOf(line: string): string {
  if (!line.startsWith('"')) return line.split(',')[0] ?? '';
  const end = line.indexOf('",');
  return end === -1 ? line : line.slice(1, end).replace(/""/g, '"');
}

/**
 * The log with these rows in it: a file already logged has its row replaced
 * (a re-intake rewrote the file), a new one is appended. Other rows are
 * never touched.
 */
export function withRows(csv: string, rows: readonly AssetRow[]): string {
  const lines = csv.replace(/\n+$/, '').split('\n');
  for (const row of rows) {
    const at = lines.findIndex((line, index) => index > 0 && fileOf(line) === row.file);
    if (at === -1) lines.push(rowLine(row));
    else lines[at] = rowLine(row);
  }
  return `${lines.join('\n')}\n`;
}

export interface Provenance {
  readonly licence: IntakeLicence;
  readonly sourceUrl: string;
  readonly author: string;
  readonly title: string;
  /** The credit line, required when the licence asks for one. */
  readonly credit: string | null;
}

/**
 * Checks what the intake was told about where a model came from, and says
 * what is wrong in words. No licence, an unknown licence, a third-party
 * model without its download page, or a CC-BY model without a credit line
 * is refused (CLAUDE.md §12).
 */
export function checkProvenance(args: {
  readonly licence: string | undefined;
  readonly sourceUrl: string | undefined;
  readonly author: string | undefined;
  readonly title: string;
  readonly credit: string | undefined;
}):
  | { readonly ok: true; readonly provenance: Provenance }
  | { readonly ok: false; readonly reason: string } {
  const { licence, sourceUrl, author, title, credit } = args;
  if (licence === undefined || licence === '') {
    return { ok: false, reason: 'No licence given (--licence). No licence, no import.' };
  }
  if (!isIntakeLicence(licence)) {
    return {
      ok: false,
      reason: `Licence "${licence}" is not accepted. Accepted: ${Object.keys(INTAKE_LICENCES).join(', ')}.`,
    };
  }
  if (author === undefined || author === '')
    return { ok: false, reason: 'No author given (--author).' };
  if (sourceUrl === undefined || sourceUrl === '') {
    return {
      ok: false,
      reason: 'No source given (--source-url): the exact page the licence was read on.',
    };
  }
  if (licence !== 'ROOMATE-owned' && !/^https:\/\/\S+$/.test(sourceUrl)) {
    return {
      ok: false,
      reason: 'A third-party model needs the https download page it came from (--source-url).',
    };
  }
  const needsCredit = INTAKE_LICENCES[licence].credit;
  if (needsCredit && (credit === undefined || credit.trim() === '')) {
    return {
      ok: false,
      reason: `${licence} needs a credit line (--credit), which goes in CREDITS.md.`,
    };
  }
  return {
    ok: true,
    provenance: {
      licence,
      sourceUrl,
      author,
      title,
      credit: needsCredit ? (credit ?? '').trim() : null,
    },
  };
}

const MODELS_HEADING = '## Models';

/** CREDITS.md with a line for this model under "Models", once per source page. */
export function withCredit(credits: string, provenance: Provenance): string {
  if (provenance.credit === null || credits.includes(provenance.sourceUrl)) return credits;
  const line = `- **${provenance.title}** by ${provenance.author} — ${provenance.licence.replace(/-/g, ' ')}, credit required — ${provenance.sourceUrl}\n  ${provenance.credit}\n`;
  const body = credits.replace(/\n+$/, '\n');
  if (!body.includes(MODELS_HEADING)) return `${body}\n${MODELS_HEADING}\n\n${line}`;
  const start = body.indexOf(MODELS_HEADING) + MODELS_HEADING.length;
  const next = body.indexOf('\n## ', start);
  const end = next === -1 ? body.length : next + 1;
  const section = body.slice(0, end).replace(/\n+$/, '\n');
  return `${section}${line}${next === -1 ? '' : `\n${body.slice(end)}`}`;
}
