/**
 * The site's pictures are staged: dressed, lit and posed with the game's own
 * characters and street (`media/pictureRecord.json`). So nothing a visitor,
 * a screen reader or a link preview can read may call one a screenshot or
 * footage of play. Where a picture is credited, the words are "Staged with
 * the game's own characters and street."
 */

import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { expect, it } from 'vitest';

const SITE = fileURLToPath(new URL('../', import.meta.url));
const CLIENT = fileURLToPath(new URL('../../../', import.meta.url));

const FALSE_CLAIM =
  /screen ?shots?|\bin[- ]game\b|\bgame ?play\b|\bfootage\b|\breal (game|play)\b|captured (from|in) the game|straight from the game/i;

/** What a source file says to people: page text, spoken labels, and any string with a space in it. */
function prose(path: string): string[] {
  const source = ts.createSourceFile(
    path,
    readFileSync(path, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    path.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const found: string[] = [];
  const read = (node: ts.Node): void => {
    if (ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node) || ts.isJsxText(node)) {
      const text = node.text.trim();
      const spoken =
        ts.isJsxAttribute(node.parent) &&
        /^(alt|title|aria-label|ariaLabel|label|placeholder)$/.test(node.parent.name.getText());
      if (text.includes(' ') || ts.isJsxText(node) || spoken) found.push(text);
    }
    ts.forEachChild(node, read);
  };
  read(source);
  return found;
}

const files = readdirSync(SITE, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
  .map((file) => `${SITE}${file}`);

it('never calls a staged picture a screenshot or footage', () => {
  const wrong = files.flatMap((file) =>
    prose(file)
      .filter((text) => FALSE_CLAIM.test(text))
      .map((text) => `${file.slice(SITE.length)}: ${text}`),
  );
  expect(wrong).toEqual([]);
});

it('nor does the page a link preview reads', () => {
  const page = readFileSync(`${CLIENT}index.html`, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  expect(FALSE_CLAIM.exec(page)?.[0]).toBeUndefined();
  const manifest = readFileSync(`${CLIENT}public/manifest.webmanifest`, 'utf8');
  expect(FALSE_CLAIM.exec(manifest.replace(/"screenshots"/, ''))?.[0]).toBeUndefined();
});

it('would catch one', () => {
  for (const claim of ['A screenshot of the flat', 'In-game picture', 'Real game footage'])
    expect(FALSE_CLAIM.test(claim)).toBe(true);
  expect(FALSE_CLAIM.test('Lights on means it is in the game.')).toBe(false);
});
