/**
 * The quick answer on every reading page: the guide, the questions and the
 * legal pages, searched as you type. Words are matched from their start, so
 * "ren" finds rent; a hit in a title counts for more than one in the text.
 */

import { DOCS, type DocBlock } from '../copy/docs.ts';
import { FAQ } from '../copy/faq.ts';
import type { SitePage } from '../siteRoute.ts';

export interface Answer {
  readonly page: SitePage;
  /** The element to go to on that page. */
  readonly id: string;
  readonly title: string;
  /** The first line that answers. */
  readonly line: string;
}

interface Entry extends Answer {
  readonly titleWords: readonly string[];
  readonly lines: readonly { readonly text: string; readonly words: readonly string[] }[];
}

const words = (text: string): string[] =>
  text
    .toLowerCase()
    .replace(/[’']/g, '')
    .split(/[^a-z0-9]+/)
    .filter((word) => word !== '');

/** Words that say nothing about what is being asked. */
const EMPTY = new Set(
  'a an the i my me do does is are to of in on it can how what where when why and or for you your'.split(
    ' ',
  ),
);

function entry(page: SitePage, id: string, title: string, texts: readonly string[]): Entry {
  return {
    page,
    id,
    title,
    line: texts[0] ?? '',
    titleWords: words(title),
    lines: texts.map((text) => ({ text, words: words(text) })),
  };
}

function linesOf(block: DocBlock): readonly string[] {
  switch (block.kind) {
    case 'list':
      return block.items;
    case 'steps':
      return block.items.map((step) => `${step.do}. ${step.why}`);
    case 'p':
    case 'review':
      return [block.text];
    /* Each fault is an answer of its own, below; the figures have no lines. */
    default:
      return [];
  }
}

const INDEX: readonly Entry[] = [
  ...(['guide', 'rules', 'privacy', 'terms'] as const).flatMap((page) =>
    DOCS[page].sections.map((section) =>
      entry(page, section.id, section.title, section.blocks.flatMap(linesOf)),
    ),
  ),
  ...DOCS.guide.sections.flatMap((section) =>
    section.blocks.flatMap((block) =>
      block.kind === 'fix' ? [entry('guide', block.id, block.problem, block.tries)] : [],
    ),
  ),
  ...FAQ.flatMap((group) =>
    group.items.map((item) => entry('faq', item.id, item.question, item.answer)),
  ),
];

/** The best answers to `asked`, best first. */
export function findAnswers(asked: string, most = 5): readonly Answer[] {
  const wanted = words(asked).filter((word) => word.length > 1 && !EMPTY.has(word));
  if (wanted.length === 0) return [];
  const hits = (list: readonly string[], word: string): boolean =>
    list.some((one) => one.startsWith(word));
  return INDEX.flatMap((one) => {
    let score = 0;
    for (const word of wanted) {
      const inTitle = hits(one.titleWords, word);
      const inText = one.lines.some((line) => hits(line.words, word));
      if (!inTitle && !inText) return [];
      score += inTitle ? 5 : 1;
    }
    const best = one.lines.find((line) => wanted.some((word) => hits(line.words, word)));
    return [{ score, answer: { ...one, line: best?.text ?? one.line } }];
  })
    .sort((a, b) => b.score - a.score)
    .slice(0, most)
    .map(({ answer: { page, id, title, line } }) => ({ page, id, title, line }));
}
