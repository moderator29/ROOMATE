/**
 * What the model may say, collected from what the game told it.
 *
 * Every card and every action the model can pick is put here by the
 * knowledge layer or by a tool reading the registry, under a short reference
 * (`place:<id>`, `shift:<id>`, `show-on-map>place:<id>`). The model answers
 * with references; a reference that is not here was invented, and the whole
 * model answer is thrown away (`validate.ts`).
 *
 * Every figure and every name the game said is kept too, so a line from the
 * model can be checked word by word against what it was told.
 */

import { copilotActionById, type CopilotActionId } from '@roomate/content';
import type { Citation, CopilotAnswer, CopilotCard, CopilotProposal } from '@roomate/sim';

export interface GroundedCard {
  readonly card: CopilotCard;
  readonly citations: readonly Citation[];
}

/** The short name a card goes by in the model's reply. */
export function cardRef(card: CopilotCard): string {
  switch (card.kind) {
    case 'place':
      return `place:${card.placeId}`;
    case 'job':
      return `${card.job}:${card.jobId}`;
    case 'money':
      return 'money';
    case 'control':
      return `control:${card.controlId}`;
  }
}

/** The short name an action goes by in the model's reply. */
export function proposalRef(proposal: CopilotProposal): string {
  return `${proposal.action}>${proposal.target.source}:${proposal.target.id}`;
}

/** A proposal exactly as the knowledge layer builds one: the kind decides the confirm. */
export function proposalOf(action: CopilotActionId, target: Citation): CopilotProposal {
  return copilotActionById(action).consequential
    ? { action, target, consequential: true, confirm: 'required' }
    : { action, target, consequential: false, confirm: 'none' };
}

/** Figures as a line spells them, without grouping or leading zeros: "1,200" and "09" become "1200" and "9". */
export function numbersIn(text: string): readonly string[] {
  return (text.match(/\d[\d,.]*/g) ?? []).map((raw) =>
    raw
      .replace(/[,.]+$/, '')
      .replace(/,/g, '')
      .replace(/^0+(?=\d)/, ''),
  );
}

/** Words as they are compared: lower case letters and digits only. */
export function wordsIn(text: string): readonly string[] {
  return text
    .toLowerCase()
    .replace(/['’]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((word) => word !== '');
}

/** Which card citations go with a card, read off the answer that held it. */
function citationsFor(card: CopilotCard, answer: CopilotAnswer): readonly Citation[] {
  const wanted: Citation[] = [];
  const add = (source: Citation['source'], id: string): void => {
    const found = answer.citations.find((c) => c.source === source && c.id === id);
    if (found !== undefined) wanted.push(found);
  };
  switch (card.kind) {
    case 'place':
      add('place', card.placeId);
      break;
    case 'job':
      add(card.job, card.jobId);
      add('place', card.placeId);
      break;
    case 'money':
      for (const c of answer.citations) {
        if (c.source === 'wallet' || c.source === 'economy') wanted.push(c);
      }
      break;
    case 'control':
      add('control', card.controlId);
      break;
  }
  return wanted;
}

export class Grounding {
  private readonly cards = new Map<string, GroundedCard>();
  private readonly proposals = new Map<string, CopilotProposal>();
  private readonly numbers = new Set<string>();
  private readonly words = new Set<string>();

  /** Everything a knowledge-layer answer holds: its cards, actions, words and figures. */
  addAnswer(answer: CopilotAnswer): void {
    for (const card of answer.cards) this.addCard(card, citationsFor(card, answer));
    for (const proposal of answer.proposals) this.addProposal(proposal);
    for (const line of answer.lines) this.addFact(line);
  }

  addCard(card: CopilotCard, citations: readonly Citation[]): string {
    const ref = cardRef(card);
    if (!this.cards.has(ref)) this.cards.set(ref, { card, citations });
    if (card.kind === 'money') {
      for (const amount of [card.balanceMinor, card.rentMinor, card.rentDay, card.shortMinor]) {
        if (amount !== undefined) this.numbers.add(String(amount));
      }
    }
    return ref;
  }

  addProposal(proposal: CopilotProposal): string {
    const ref = proposalRef(proposal);
    if (!this.proposals.has(ref)) this.proposals.set(ref, proposal);
    return ref;
  }

  /** A sentence or a name the game said, whose words and figures the model may repeat. */
  addFact(text: string): void {
    for (const n of numbersIn(text)) this.numbers.add(n);
    for (const w of wordsIn(text)) this.words.add(w);
  }

  card(ref: string): GroundedCard | undefined {
    return this.cards.get(ref);
  }

  proposal(ref: string): CopilotProposal | undefined {
    return this.proposals.get(ref);
  }

  hasNumber(figure: string): boolean {
    return this.numbers.has(figure);
  }

  hasWord(word: string): boolean {
    return this.words.has(word);
  }
}
