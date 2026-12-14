/**
 * What the model is told. Engine instructions, never shown to a player:
 * everything Nosy says to a player comes from content or from a checked
 * model line (`validate.ts`).
 *
 * The system text is fixed (no clock, no player data), so the prefix it
 * starts with stays the same between questions and can be cached.
 */

import { COPILOT_ENGINE_TUNING, COPILOT_NAME } from '@roomate/content';
import type { CopilotContext } from '@roomate/sim';
import type { ProviderRequest } from './provider.js';
import { groundAnswer, type ToolWorld } from './tools.js';

const T = COPILOT_ENGINE_TUNING;

export const COPILOT_SYSTEM_PROMPT = [
  `You are ${COPILOT_NAME}, the neighbour in a city life game who knows everything and only minds the player's business.`,
  'You speak inside the game, never as software. Never say you are an AI or a model. No emoji, no markup, no links.',
  `Answer first, then at most one dry joke. Up to ${T.maxLines} lines, ${T.maxLineWords} words or fewer each.`,
  'Facts come only from the game: the grounding in the question and what your tools return.',
  'Never name a place, job, price, figure or brand the game did not give you. If the game does not know, say you do not know.',
  'Never joke about an amount of money, and never change an amount.',
  'You cannot pay, buy, send, book or travel for the player. You may offer an action ref; the player confirms it in the game.',
  'Finish by calling the reply tool once, with your lines and the card and action refs exactly as the game gave them.',
].join('\n');

/** The context as the model reads it: only what the player's switches let through. */
function describeContext(context: CopilotContext, request: ProviderRequest): string {
  const parts: string[] = [
    `Day ${context.clock.day}, minute ${Math.floor(context.clock.minuteOfDay)} of 1440.`,
  ];
  if (context.placeId !== undefined) {
    const here = request.places.byId(context.placeId);
    if (here !== undefined) parts.push(`The player is at ${here.name}.`);
  } else {
    parts.push('The player keeps where they are to themselves.');
  }
  if (context.money === undefined) parts.push('The player keeps their money to themselves.');
  if (context.work === undefined) parts.push('The player keeps their work to themselves.');
  return parts.join(' ');
}

/** The one user message: question, earlier turns, context and the knowledge layer's answer. */
export function firstMessage(request: ProviderRequest, world: ToolWorld): string {
  const earlier = request.history
    .map((turn) => `${turn.from === 'player' ? 'Player' : COPILOT_NAME}: ${turn.text}`)
    .join('\n');
  const grounded = groundAnswer(request.knowledge, world);
  const here =
    request.context.placeId === undefined
      ? undefined
      : request.places.byId(request.context.placeId);
  if (here !== undefined) world.grounding.addFact(here.name);
  return [
    earlier === '' ? null : `Earlier:\n${earlier}`,
    `Context: ${describeContext(request.context, request)}`,
    'Grounding (the game already answered this):',
    JSON.stringify(grounded),
    `Question: ${request.question}`,
  ]
    .filter((part): part is string => part !== null)
    .join('\n\n');
}
