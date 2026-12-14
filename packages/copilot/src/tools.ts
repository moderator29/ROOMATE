/**
 * The only tools the model may call, each a read of the real game data.
 *
 * Every tool answers through the knowledge layer (`answerQuestion`) or the
 * destination registry, and puts what it found in the `Grounding`, so the
 * model can only pick what the game said. None of them changes anything:
 * there is no tool that pays, buys, sends or travels, and a call to any name
 * not in `COPILOT_TOOL_NAMES` is answered with an error and never run.
 */

import type Anthropic from '@anthropic-ai/sdk';
import {
  COPILOT_CONTROLS,
  JOURNEY_TUNING,
  VENUES,
  brandForVenue,
  brandShelfStock,
  venueStock,
  type VenueDef,
  ODD_JOBS,
  PLACE_CATEGORY_LABEL,
  SHIFTS,
  formatCoinsFull,
  type Brand,
  type CopilotControlId,
  type PlaceCategory,
} from '@roomate/content';
import {
  answerQuestion,
  cityPointOf,
  isOpenAt,
  measure,
  searchScore,
  type CopilotAnswer,
  type CopilotCard,
  type CopilotContext,
  type DestinationRecord,
  type PlaceSource,
  type Registry,
} from '@roomate/sim';
import { z } from 'zod';
import { cardRef, proposalOf, type Grounding } from './grounding.js';

/** The tool that ends a turn with Nosy's answer. Read by `validate.ts`, never run. */
export const REPLY_TOOL = 'reply';

export const COPILOT_TOOL_NAMES = [
  'find_place',
  'wallet_balance',
  'rent_status',
  'jobs_available',
  'controls_help',
  REPLY_TOOL,
] as const;

export type CopilotToolName = (typeof COPILOT_TOOL_NAMES)[number];

export function isCopilotTool(name: string): name is CopilotToolName {
  return (COPILOT_TOOL_NAMES as readonly string[]).includes(name);
}

const CATEGORIES = Object.keys(PLACE_CATEGORY_LABEL).filter(
  (c): c is Exclude<PlaceCategory, 'area'> => c !== 'area',
);
const CONTROL_IDS = COPILOT_CONTROLS.map((c) => c.id);

const PLACE_LIMIT = 5;
/** Priced lines quoted per place, so a result stays short. */
const MENU_LINES = 3;

interface BrandAt {
  readonly brand: Brand;
  readonly venue: VenueDef;
}

/** The brand trading at a place, from the brand bible, when one does. */
function brandAt(placeId: string): BrandAt | undefined {
  const venue = VENUES.find((v) => v.place === placeId);
  const brand = venue === undefined ? undefined : brandForVenue(venue.id);
  return venue === undefined || brand === undefined ? undefined : { brand, venue };
}

/**
 * What a brand sells. A menu line carries the price the counter charges, so
 * it is quoted. Shelf and venue stock carry a base price that the till's own
 * pricing rules may change, so only the name is given: Nosy never quotes a
 * figure the till would not charge.
 */
function brandGoods(
  at: BrandAt,
): readonly { readonly name: string; readonly priceMinor?: number }[] {
  const menu = (at.brand.menu ?? []).map((m) => ({ name: m.name, priceMinor: m.priceMinor }));
  if (menu.length > 0) return menu;
  const shelves = brandShelfStock(at.brand);
  return (shelves.length > 0 ? shelves : venueStock(at.venue)).map((item) => ({ name: item.name }));
}

/** Whether every word searched for is in the brand's own words. */
function brandMatches(at: BrandAt | undefined, query: string): boolean {
  if (at === undefined) return false;
  const words = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w !== '');
  if (words.length === 0) return false;
  const text = [at.brand.name, at.brand.tagline, ...brandGoods(at).map((m) => m.name)]
    .join(' ')
    .toLowerCase();
  return words.every((word) => text.includes(word));
}

/* --------------------------------------------------------------- inputs */

const findPlaceInput = z
  .object({
    query: z.string().max(60).optional(),
    category: z.enum(CATEGORIES as [string, ...string[]]).optional(),
    open_now: z.boolean().optional(),
  })
  .strict();

const noInput = z.object({}).strict();

const jobsInput = z.object({ place_ref: z.string().max(200).optional() }).strict();

const controlsInput = z
  .object({ control: z.enum(CONTROL_IDS as [CopilotControlId, ...CopilotControlId[]]) })
  .strict();

/* ---------------------------------------------------------- definitions */

/** The tool list sent with every model turn. Fixed order: a stable prompt prefix caches. */
export const COPILOT_TOOLS: readonly Anthropic.Tool[] = [
  {
    name: 'find_place',
    description:
      'Look up real places in the city by words, by category, or open right now. ' +
      'Returns name, line, category, district, hours, open now, walking minutes and the brand ' +
      'trading there (tagline, a few things it sells, with the price where the counter fixes one), ' +
      'each with a ref to use in the reply. The only source of places.',
    input_schema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Words to search for, e.g. "late food".' },
        category: { type: 'string', enum: CATEGORIES },
        open_now: { type: 'boolean', description: 'Only places open at this minute.' },
      },
      additionalProperties: false,
    },
    eager_input_streaming: true,
  },
  {
    name: 'wallet_balance',
    description:
      "The player's Coin balance, when they share money. Returns lines and the money card ref.",
    input_schema: { type: 'object', properties: {}, additionalProperties: false },
    eager_input_streaming: true,
  },
  {
    name: 'rent_status',
    description: 'Rent amount, due day, how much is short and the late fee, with card refs.',
    input_schema: { type: 'object', properties: {}, additionalProperties: false },
    eager_input_streaming: true,
  },
  {
    name: 'jobs_available',
    description:
      'Shifts and odd jobs on offer, whether each is on now and whether the player may take it. ' +
      'Optionally only at one place, by its place ref.',
    input_schema: {
      type: 'object',
      properties: { place_ref: { type: 'string', description: 'A place ref, e.g. place:...' } },
      additionalProperties: false,
    },
    eager_input_streaming: true,
  },
  {
    name: 'controls_help',
    description: 'How a control works on touch and on keys, with its card ref.',
    input_schema: {
      type: 'object',
      properties: { control: { type: 'string', enum: CONTROL_IDS } },
      required: ['control'],
      additionalProperties: false,
    },
    eager_input_streaming: true,
  },
  {
    name: REPLY_TOOL,
    description:
      "Nosy's answer. Call it once, last. Lines are what Nosy says; cards and actions are refs " +
      'exactly as the game gave them. Never a ref, name or figure the game did not give.',
    input_schema: {
      type: 'object',
      properties: {
        lines: {
          type: 'array',
          items: { type: 'string' },
          description: 'One to three lines, twelve words or fewer each.',
        },
        cards: { type: 'array', items: { type: 'string' } },
        actions: { type: 'array', items: { type: 'string' } },
      },
      required: ['lines', 'cards', 'actions'],
      additionalProperties: false,
    },
    eager_input_streaming: true,
  },
];

/* ------------------------------------------------------------ execution */

export interface ToolWorld {
  readonly context: CopilotContext;
  readonly places: PlaceSource;
  readonly registry: Registry;
  readonly grounding: Grounding;
}

export interface ToolOutcome {
  readonly ok: boolean;
  /** JSON for the model. Game data only. */
  readonly content: string;
}

const failed = (message: string): ToolOutcome => ({
  ok: false,
  content: JSON.stringify({ error: message }),
});

function hoursText(record: DestinationRecord): string {
  if (record.hours === null) return 'always open';
  const at = (minute: number): string => {
    const h = Math.floor(minute / 60) % 24;
    const m = minute % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };
  return `${at(record.hours.opens)} to ${at(record.hours.closes)}`;
}

function findPlace(input: z.infer<typeof findPlaceInput>, world: ToolWorld): ToolOutcome {
  const { context, registry, places, grounding } = world;
  const minute = context.clock.minuteOfDay;
  const from =
    context.placeId !== undefined && registry.places.has(context.placeId)
      ? cityPointOf(registry.places, context.placeId)
      : undefined;
  const query = input.query ?? '';

  const found = registry.records
    .filter((record) => record.source === 'place' && places.byId(record.id) !== undefined)
    .filter((record) => record.filter !== 'area' && record.status !== 'listed')
    .filter((record) => input.category === undefined || record.filter === input.category)
    .map((record) => ({ record, brand: brandAt(record.id) }))
    .map(({ record, brand }) => ({
      record,
      brand,
      score: Math.max(searchScore(record, query, registry), brandMatches(brand, query) ? 1 : 0),
      openNow: record.status === 'open' && isOpenAt(record.hours, minute),
      walk: from === undefined ? undefined : measure(record, from, null, JOURNEY_TUNING.walkKph),
    }))
    .filter((hit) => hit.score > 0 && (input.open_now !== true || hit.openNow))
    .sort(
      (a, b) =>
        b.score - a.score ||
        Number(b.openNow) - Number(a.openNow) ||
        (a.walk?.metres ?? 0) - (b.walk?.metres ?? 0) ||
        a.record.name.localeCompare(b.record.name),
    )
    .slice(0, PLACE_LIMIT);

  const results = found.map(({ record, brand, openNow, walk }) => {
    const place = { source: 'place', id: record.id } as const;
    const here =
      context.placeId !== undefined &&
      (context.placeId === record.id || context.placeId.startsWith(`${record.id}/`));
    const ref = grounding.addCard({ kind: 'place', placeId: record.id, here }, [place]);
    const actions = [grounding.addProposal(proposalOf('show-on-map', place))];
    if (record.status === 'open' && !here) {
      actions.push(grounding.addProposal(proposalOf('go-here', place)));
    }
    const district =
      record.district === null ? null : (registry.places.get(record.district)?.name ?? null);
    const entry = {
      ref,
      name: record.name,
      line: record.line,
      category: PLACE_CATEGORY_LABEL[record.filter],
      district,
      hours: hoursText(record),
      open_now: openNow,
      here,
      walk_minutes: walk === undefined ? null : Math.max(1, Math.round(walk.walkMinutes)),
      brand:
        brand === undefined
          ? null
          : {
              name: brand.brand.name,
              tagline: brand.brand.tagline,
              sells: brandGoods(brand)
                .slice(0, MENU_LINES)
                .map((m) => ({
                  name: m.name,
                  price_coins: m.priceMinor === undefined ? null : formatCoinsFull(m.priceMinor),
                })),
            },
      actions,
    };
    for (const text of [record.name, record.line, entry.category, district ?? '', entry.hours]) {
      grounding.addFact(text);
    }
    if (entry.brand !== null) {
      grounding.addFact(entry.brand.name);
      grounding.addFact(entry.brand.tagline);
      for (const m of entry.brand.sells) grounding.addFact(`${m.name} ${m.price_coins ?? ''}`);
    }
    if (entry.walk_minutes !== null) grounding.addFact(String(entry.walk_minutes));
    return entry;
  });
  return {
    ok: true,
    content: JSON.stringify(
      results.length === 0 ? { places: [], note: 'no such place' } : { places: results },
    ),
  };
}

/**
 * Puts a knowledge-layer answer in the grounding, names and figures on its
 * cards included, and returns it as the model reads it: lines, the cards
 * with their facts, and the action refs.
 */
export function groundAnswer(answer: CopilotAnswer, world: ToolWorld): object {
  world.grounding.addAnswer(answer);
  return {
    lines: answer.lines,
    cards: answer.cards.map((card) => describeCard(card, world)),
    actions: answer.proposals.map((p) => world.grounding.addProposal(p)),
  };
}

/** Runs a knowledge-layer question and hands the model its lines and refs. */
function knowledge(question: string, world: ToolWorld): ToolOutcome {
  const answer = answerQuestion(question, world.context, world.places);
  return { ok: true, content: JSON.stringify(groundAnswer(answer, world)) };
}

/** A card as the model reads it: its ref and the facts on it, from content. */
function describeCard(card: CopilotCard, world: ToolWorld): object {
  const ref = cardRef(card);
  switch (card.kind) {
    case 'job': {
      const def =
        card.job === 'shift'
          ? SHIFTS.find((s) => s.id === card.jobId)
          : ODD_JOBS.find((j) => j.id === card.jobId);
      if (def === undefined) return { ref };
      const pay = formatCoinsFull(def.payMinor);
      for (const text of [def.name, def.line, def.placeName, pay]) world.grounding.addFact(text);
      return {
        ref,
        name: def.name,
        place: def.placeName,
        pay_coins: pay,
        availability: card.availability,
        may_take: card.eligible ?? null,
      };
    }
    case 'control': {
      const def = COPILOT_CONTROLS.find((c) => c.id === card.controlId);
      if (def === undefined) return { ref };
      for (const text of [def.name, def.touch, def.keys]) world.grounding.addFact(text);
      return { ref, name: def.name, touch: def.touch, keys: def.keys };
    }
    case 'place': {
      const place = world.places.byId(card.placeId);
      if (place !== undefined) {
        world.grounding.addFact(place.name);
        world.grounding.addFact(place.line);
      }
      return { ref, name: place?.name ?? null, here: card.here };
    }
    case 'money': {
      const figures = {
        balance_coins: card.balanceMinor === undefined ? null : formatCoinsFull(card.balanceMinor),
        rent_coins: formatCoinsFull(card.rentMinor),
        rent_day: card.rentDay ?? null,
        short_coins: card.shortMinor === undefined ? null : formatCoinsFull(card.shortMinor),
      };
      for (const value of Object.values(figures)) {
        if (value !== null) world.grounding.addFact(String(value));
      }
      return { ref, ...figures };
    }
  }
}

/**
 * Runs one tool call. The input is checked against the tool's own schema
 * first: the model's input is untrusted output, and a streamed input may
 * arrive cut short.
 */
export function runCopilotTool(name: string, input: unknown, world: ToolWorld): ToolOutcome {
  switch (name) {
    case 'find_place': {
      const parsed = findPlaceInput.safeParse(input);
      return parsed.success ? findPlace(parsed.data, world) : failed('bad input');
    }
    case 'wallet_balance':
      return noInput.safeParse(input).success
        ? knowledge('what is my balance', world)
        : failed('bad input');
    case 'rent_status':
      return noInput.safeParse(input).success
        ? knowledge('how do i make rent', world)
        : failed('bad input');
    case 'jobs_available': {
      const parsed = jobsInput.safeParse(input);
      if (!parsed.success) return failed('bad input');
      const ref = parsed.data.place_ref;
      if (ref === undefined) return knowledge('what work is on', world);
      const place = ref.startsWith('place:') ? world.places.byId(ref.slice(6)) : undefined;
      if (place === undefined) return failed('unknown place ref');
      return knowledge(`what work is on at ${place.name}`, world);
    }
    case 'controls_help': {
      const parsed = controlsInput.safeParse(input);
      if (!parsed.success) return failed('bad input');
      const topic: Record<CopilotControlId, string> = {
        move: 'how do i move',
        run: 'how do i run',
        act: 'how do i interact',
        zoom: 'how do i zoom',
        back: 'how do i go back',
      };
      return knowledge(topic[parsed.data.control], world);
    }
    default:
      return failed('no such tool');
  }
}
