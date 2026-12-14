/**
 * The model's answer, checked against what the game told it.
 *
 * The model may only rephrase and choose (`docs/design/COPILOT.md` §9). So:
 *
 * - every card and action it names must be a reference the game gave
 *   (`Grounding`); one that is not was invented, and the whole answer is
 *   thrown away for the knowledge layer's;
 * - every figure in a line must be one the game said;
 * - every capitalised word inside a line (a name) must be a word the game
 *   said, so a place it made up cannot ride in the text either;
 * - lines are short, plain and in Nosy's voice: no markup, no links, no
 *   emoji, twelve words or fewer.
 *
 * Cards and actions are rebuilt from the grounding, never from the model's
 * words, so a consequential action keeps the `confirm: 'required'` the
 * knowledge layer gave it.
 */

import { COPILOT_ENGINE_TUNING, COPILOT_NAME } from '@roomate/content';
import type { Citation, CopilotAnswer, CopilotCard, CopilotProposal } from '@roomate/sim';
import { z } from 'zod';
import { cardRef, numbersIn, proposalRef, wordsIn, type Grounding } from './grounding.js';

const T = COPILOT_ENGINE_TUNING;

const replySchema = z
  .object({
    lines: z.array(z.string()).min(1).max(T.maxLines),
    cards: z.array(z.string().max(200)).max(T.maxReplyCards),
    actions: z.array(z.string().max(240)).max(T.maxReplyActions),
  })
  .strict();

export type ReplyRejection =
  | 'shape'
  | 'invented-card'
  | 'invented-action'
  | 'line-length'
  | 'line-markup'
  | 'invented-figure'
  | 'invented-name';

export type CheckedReply =
  | { readonly ok: true; readonly answer: CopilotAnswer }
  | { readonly ok: false; readonly reason: ReplyRejection };

/** Words that may be capitalised mid-line without the game having said them. */
const ALWAYS_ALLOWED = new Set([
  'i',
  'im',
  'ill',
  'ive',
  'id',
  wordsIn(COPILOT_NAME)[0] ?? 'nosy',
  'coins',
  'coin',
]);

const MARKUP = /[<>[\]{}*_#`|\\]|https?:|www\./i;
const PICTOGRAPH = /\p{Extended_Pictographic}/u;

/** The reason a line may not be said, or null when it may. */
function lineProblem(line: string, grounding: Grounding): ReplyRejection | null {
  if (line.length === 0 || line.length > T.maxLineChars) return 'line-length';
  if (line.split(/\s+/).filter((w) => w !== '').length > T.maxLineWords) return 'line-length';
  if (MARKUP.test(line) || PICTOGRAPH.test(line)) return 'line-markup';
  if (numbersIn(line).some((figure) => !grounding.hasNumber(figure))) return 'invented-figure';

  /* A capitalised word that does not start a sentence is a name. */
  const tokens = line.split(/\s+/);
  let sentenceStart = true;
  for (const token of tokens) {
    const bare = token.replace(/^[^A-Za-z0-9]+/, '');
    if (!sentenceStart && /^[A-Z]/.test(bare)) {
      for (const word of wordsIn(bare)) {
        if (!ALWAYS_ALLOWED.has(word) && !grounding.hasWord(word)) return 'invented-name';
      }
    }
    sentenceStart = /[.!?:]["')]*$/.test(token);
  }
  return null;
}

function addCitation(list: Citation[], citation: Citation): void {
  if (!list.some((c) => c.source === citation.source && c.id === citation.id)) list.push(citation);
}

/**
 * Checks a `reply` tool input, or plain text the model ended on, and builds
 * the answer the player sees.
 *
 * @param raw   the model's reply input, untrusted.
 * @param base  the knowledge layer's own answer, for the topic and kind.
 */
export function checkReply(raw: unknown, grounding: Grounding, base: CopilotAnswer): CheckedReply {
  const parsed = replySchema.safeParse(raw);
  if (!parsed.success) return { ok: false, reason: 'shape' };
  const reply = parsed.data;

  const cards: CopilotCard[] = [];
  const citations: Citation[] = [];
  for (const ref of reply.cards) {
    const grounded = grounding.card(ref);
    if (grounded === undefined) return { ok: false, reason: 'invented-card' };
    if (cards.includes(grounded.card)) continue;
    cards.push(grounded.card);
    for (const c of grounded.citations) addCitation(citations, c);
  }

  const proposals: CopilotProposal[] = [];
  for (const ref of reply.actions) {
    const proposal = grounding.proposal(ref);
    if (proposal === undefined) return { ok: false, reason: 'invented-action' };
    if (proposals.includes(proposal)) continue;
    proposals.push(proposal);
    addCitation(citations, proposal.target);
  }

  const lines = reply.lines.map((line) => line.trim().replace(/\s+/g, ' '));
  for (const line of lines) {
    const problem = lineProblem(line, grounding);
    if (problem !== null) return { ok: false, reason: problem };
  }

  /*
   * Citations that back the knowledge answer's lines rather than a card or an
   * action (the travel modes, the late fee) stay: the lines are a rephrasing
   * of the same facts.
   */
  const attached = new Set<string>();
  for (const card of base.cards) {
    for (const c of grounding.card(cardRef(card))?.citations ?? [])
      attached.add(`${c.source}:${c.id}`);
  }
  for (const p of base.proposals) attached.add(`${p.target.source}:${p.target.id}`);
  for (const c of base.citations) {
    if (!attached.has(`${c.source}:${c.id}`)) addCitation(citations, c);
  }

  return {
    ok: true,
    answer: {
      kind: cards.length > 0 ? 'answer' : base.kind,
      topic: base.topic,
      lines,
      cards,
      citations,
      proposals,
    },
  };
}

/**
 * Plain text the model ended a turn on, instead of calling `reply`: read as
 * lines over the knowledge layer's own cards and actions.
 */
export function checkPlainText(
  text: string,
  grounding: Grounding,
  base: CopilotAnswer,
): CheckedReply {
  const lines = text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter((line) => line !== '');
  return checkReply(
    { lines, cards: base.cards.map(cardRef), actions: base.proposals.map(proposalRef) },
    grounding,
    base,
  );
}
