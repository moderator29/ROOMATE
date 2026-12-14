/**
 * Nosy's knowledge layer: a question in, an answer built from real records
 * out (`docs/design/COPILOT.md` §4 and §9).
 *
 * Three promises, each held by a test in `copilot.test.ts`:
 *
 * 1. **Every card and proposal cites a real record.** Places come from the
 *    `PlaceSource`, jobs from `content/work`, controls from
 *    `content/copilot/controls.ts`, money from the context the player chose
 *    to share. Nothing here makes up a name or a figure.
 * 2. **Never a place outside the registry.** A place asked for that is not
 *    in the source is answered "no such place", and its name is not echoed.
 * 3. **Nothing happens.** The layer only reads. An action it offers is a
 *    proposal, and a consequential one carries `confirm: 'required'`.
 *
 * Pure and deterministic: no clock, randomness or storage of its own.
 */

import {
  COPILOT_CONTROLS,
  COPILOT_TUNING,
  COPILOT_VOICE,
  ECONOMY,
  ODD_JOBS,
  OPEN_NOW_WORDS,
  clockLabel,
  SHIFTS,
  TRAVEL_MODES,
  copilotActionById,
  formatCoinsFull,
  type CopilotActionId,
  type CopilotControlId,
  type CopilotTopicId,
  type OddJobDef,
  type PlacePurposeId,
  type ShiftDef,
} from '@roomate/content';
import { nextRentDay } from '../economy/household.js';
import { isOpenAt } from '../navigation/hours.js';
import { canTakeShift, shiftStanding } from '../work/shifts.js';
import { placeWithin, type CopilotPlace, type PlaceSource } from './places.js';
import {
  askedPlaceName,
  cleanQuestion,
  closestPlace,
  hasPhrase,
  namedPlace,
  placeByKeyword,
  topicOf,
} from './question.js';
import type {
  Citation,
  CopilotAnswer,
  CopilotCard,
  CopilotContext,
  CopilotProposal,
  JobAvailability,
} from './types.js';

/** The fixed ids `economy` and `wallet` citations use. */
export const ECONOMY_RENT_ID = 'rent';
export const ECONOMY_LATE_FEE_ID = 'late-fee';
export const WALLET_BALANCE_ID = 'balance';

/** Places that take Coins at a counter. */
const TRADING: readonly PlacePurposeId[] = [
  'food',
  'goods',
  'clothes',
  'tools',
  'homeware',
  'wheels',
];

/* ------------------------------------------------------------ building */

/** Collects an answer, keeping one citation per record. */
class AnswerBuilder {
  private readonly lines: string[] = [];
  private readonly cards: CopilotCard[] = [];
  private readonly citations: Citation[] = [];
  private readonly proposals: CopilotProposal[] = [];

  say(line: string): void {
    this.lines.push(line);
  }

  cite(citation: Citation): Citation {
    if (!this.citations.some((c) => c.source === citation.source && c.id === citation.id)) {
      this.citations.push(citation);
    }
    return citation;
  }

  card(card: CopilotCard, ...sources: readonly Citation[]): void {
    for (const source of sources) this.cite(source);
    this.cards.push(card);
  }

  propose(action: CopilotActionId, target: Citation): void {
    this.cite(target);
    const def = copilotActionById(action);
    this.proposals.push(
      def.consequential
        ? { action, target, consequential: true, confirm: 'required' }
        : { action, target, consequential: false, confirm: 'none' },
    );
  }

  build(kind: CopilotAnswer['kind'], topic: CopilotTopicId | null): CopilotAnswer {
    return {
      kind,
      topic,
      lines: this.lines,
      cards: this.cards,
      citations: this.citations,
      proposals: this.proposals,
    };
  }
}

const placeCitation = (id: string): Citation => ({ source: 'place', id });

/** True when the player stands in this place or somewhere inside it. */
function isHere(place: CopilotPlace, context: CopilotContext): boolean {
  const at = context.placeId;
  return at !== undefined && (at === place.id || at.startsWith(`${place.id}/`));
}

/** How many leading path segments two place ids share: nearness without distances. */
function sharedDepth(a: string, b: string): number {
  const left = a.split('/');
  const right = b.split('/');
  let depth = 0;
  while (depth < left.length && depth < right.length && left[depth] === right[depth]) depth += 1;
  return depth;
}

/** Offers a place: its card, the map, and a journey if it is open and elsewhere. */
function offerPlace(out: AnswerBuilder, place: CopilotPlace, context: CopilotContext): void {
  const here = isHere(place, context);
  out.card({ kind: 'place', placeId: place.id, here }, placeCitation(place.id));
  /* The brand trading there is a record of its own, and is cited as one. */
  if (place.brandId !== undefined) out.cite({ source: 'brand', id: place.brandId });
  out.propose('show-on-map', placeCitation(place.id));
  if (place.status === 'open' && !here) out.propose('go-here', placeCitation(place.id));
}

/* -------------------------------------------------------------- places */

/**
 * Places worth naming for a list: real destinations, not areas, and not
 * somebody else's locked front door. Nearest first, by shared address.
 */
function listablePlaces(
  source: PlaceSource,
  context: CopilotContext,
  purposes: readonly PlacePurposeId[] | null,
): readonly CopilotPlace[] {
  const at = context.placeId;
  return source
    .all()
    .filter(
      (place) =>
        place.purpose !== 'area' &&
        place.status !== 'closed' &&
        (purposes === null || purposes.includes(place.purpose)),
    )
    .map((place, order) => ({ place, order }))
    .sort((a, b) => {
      const near = at === undefined ? 0 : sharedDepth(b.place.id, at) - sharedDepth(a.place.id, at);
      if (near !== 0) return near;
      const open = Number(b.place.status === 'open') - Number(a.place.status === 'open');
      return open !== 0 ? open : a.order - b.order;
    })
    .map(({ place }) => place);
}

/** Whether a place trades at this minute. No hours means it never shuts. */
export function openAt(place: CopilotPlace, minuteOfDay: number): boolean {
  return place.status === 'open' && isOpenAt(place.hours ?? null, minuteOfDay);
}

function answerPlaceList(
  source: PlaceSource,
  context: CopilotContext,
  topic: CopilotTopicId,
  purposes: readonly PlacePurposeId[] | null,
  openNow: boolean,
): CopilotAnswer {
  const out = new AnswerBuilder();
  const listed = listablePlaces(source, context, purposes).filter(
    (place) => !openNow || openAt(place, context.clock.minuteOfDay),
  );
  const found = listed.slice(0, COPILOT_TUNING.maxPlaceCards);
  if (found.length === 0) {
    out.say(openNow ? COPILOT_VOICE.placesNoneOpen : COPILOT_VOICE.placesNone);
    return out.build('answer', topic);
  }
  out.say(
    openNow
      ? COPILOT_VOICE.placesOpenNow(found.length)
      : purposes === null
        ? COPILOT_VOICE.placesIntro
        : COPILOT_VOICE.placesOfKind(found.length),
  );
  for (const place of found) offerPlace(out, place, context);
  return out.build('answer', topic);
}

function answerNamedPlace(
  place: CopilotPlace,
  context: CopilotContext,
  topic: CopilotTopicId | null,
): CopilotAnswer {
  const out = new AnswerBuilder();
  if (place.status === 'listed') {
    out.say(COPILOT_VOICE.notOpenYet(place.name));
  } else {
    out.say(COPILOT_VOICE.placeFound(place.name));
    out.say(place.line);
    if (place.hours !== undefined) {
      out.say(
        openAt(place, context.clock.minuteOfDay)
          ? COPILOT_VOICE.openUntil(clockLabel(place.hours.closes))
          : COPILOT_VOICE.shutNow(clockLabel(place.hours.opens)),
      );
    }
    if (isHere(place, context)) out.say(COPILOT_VOICE.placeYouAreHere);
  }
  offerPlace(out, place, context);
  return out.build('answer', topic);
}

function answerNotFound(
  asked: string,
  source: PlaceSource,
  context: CopilotContext,
): CopilotAnswer {
  const out = new AnswerBuilder();
  out.say(COPILOT_VOICE.noSuchPlace);
  const close = closestPlace(asked, source);
  if (close !== undefined) {
    out.say(COPILOT_VOICE.didYouMean(close.name));
    offerPlace(out, close, context);
  } else {
    out.say(COPILOT_VOICE.dunnoTry);
  }
  return out.build('not-found', 'places');
}

/* --------------------------------------------------------------- money */

interface RentPicture {
  readonly day: number;
  readonly shortMinor: number;
}

function rentPicture(context: CopilotContext): RentPicture | undefined {
  if (context.money === undefined) return undefined;
  const from = Math.max(context.clock.day, context.money.rentPaidThroughDay + 1);
  const day = nextRentDay(from);
  return { day, shortMinor: Math.max(0, ECONOMY.rentAmount - context.money.balanceMinor) };
}

function sayMoney(out: AnswerBuilder, context: CopilotContext): RentPicture | undefined {
  const rent = formatCoinsFull(ECONOMY.rentAmount);
  const rentCite: Citation = { source: 'economy', id: ECONOMY_RENT_ID };
  const picture = rentPicture(context);
  if (context.money === undefined || picture === undefined) {
    out.say(COPILOT_VOICE.moneyPrivate);
    out.say(COPILOT_VOICE.moneyGeneral(rent, ECONOMY.rentEveryDays));
    out.card({ kind: 'money', rentMinor: ECONOMY.rentAmount }, rentCite);
    return undefined;
  }
  const walletCite: Citation = { source: 'wallet', id: WALLET_BALANCE_ID };
  out.say(COPILOT_VOICE.balance(formatCoinsFull(context.money.balanceMinor)));
  out.say(
    picture.day === context.clock.day
      ? COPILOT_VOICE.rentToday(rent)
      : COPILOT_VOICE.rentNext(rent, picture.day),
  );
  out.say(
    picture.shortMinor > 0
      ? COPILOT_VOICE.rentShort(formatCoinsFull(picture.shortMinor))
      : COPILOT_VOICE.rentCovered,
  );
  out.card(
    {
      kind: 'money',
      balanceMinor: context.money.balanceMinor,
      rentMinor: ECONOMY.rentAmount,
      rentDay: picture.day,
      shortMinor: picture.shortMinor,
    },
    walletCite,
    rentCite,
  );
  out.propose('open-wallet', walletCite);
  return picture;
}

function answerMoney(context: CopilotContext): CopilotAnswer {
  const out = new AnswerBuilder();
  sayMoney(out, context);
  return out.build('answer', 'money');
}

function answerRent(source: PlaceSource, context: CopilotContext): CopilotAnswer {
  const out = new AnswerBuilder();
  const picture = sayMoney(out, context);
  out.cite({ source: 'economy', id: ECONOMY_LATE_FEE_ID });
  out.say(COPILOT_VOICE.rentLate(formatCoinsFull(ECONOMY.lateFee)));
  if (picture === undefined || picture.shortMinor > 0) {
    out.say(COPILOT_VOICE.rentHow);
    offerJobs(out, source, context, undefined, false);
  }
  return out.build('answer', 'rent');
}

/* ---------------------------------------------------------------- work */

function availabilityOf(shift: ShiftDef, context: CopilotContext): JobAvailability {
  const standing = shiftStanding(shift, context.clock);
  if (standing === 'open' || standing === 'late') return 'now';
  return standing === 'shut' ? 'shut' : 'later';
}

/**
 * Whether the player may work this shift, apart from where they stand and
 * the hour: papers, level, and what they have already done today.
 */
function eligibleFor(shift: ShiftDef, context: CopilotContext): boolean | undefined {
  const work = context.work;
  if (work === undefined) return undefined;
  const offer = canTakeShift(shift, { ...work, clock: context.clock, place: shift.placeId });
  return offer.ok || offer.refusal === 'not-open' || offer.refusal === 'gone';
}

const AVAILABILITY_ORDER: Readonly<Record<JobAvailability, number>> = {
  now: 0,
  later: 1,
  unknown: 2,
  shut: 3,
};

function oddJobOpen(job: OddJobDef, context: CopilotContext): boolean {
  return context.work === undefined || !context.work.doneToday.includes(job.id);
}

/**
 * Adds job cards. Shifts are sorted by when they can be worked, then by pay;
 * with `focus`, only jobs at that place. An odd job is added when the player
 * cannot work a shift, because a broke raccoon always has a way to eat.
 */
function offerJobs(
  out: AnswerBuilder,
  source: PlaceSource,
  context: CopilotContext,
  focus: string | undefined,
  speak: boolean,
): Citation | undefined {
  const shifts = SHIFTS.flatMap((shift) => {
    const site = placeWithin(source, shift.placeId);
    if (site === undefined || (focus !== undefined && site.id !== focus)) return [];
    return [{ shift, site, when: availabilityOf(shift, context), ok: eligibleFor(shift, context) }];
  })
    .sort(
      (a, b) =>
        Number(b.ok !== false) - Number(a.ok !== false) ||
        AVAILABILITY_ORDER[a.when] - AVAILABILITY_ORDER[b.when] ||
        b.shift.payMinor - a.shift.payMinor,
    )
    .slice(0, COPILOT_TUNING.maxJobCards);

  if (speak) {
    out.say(COPILOT_VOICE.jobsIntro);
    out.say(
      shifts.some((s) => s.when === 'now') ? COPILOT_VOICE.jobsNow : COPILOT_VOICE.jobsNoneNow,
    );
    if (context.work === undefined) out.say(COPILOT_VOICE.jobsPrivate);
  }
  for (const { shift, site, when, ok } of shifts) {
    out.card(
      {
        kind: 'job',
        job: 'shift',
        jobId: shift.id,
        placeId: site.id,
        availability: when,
        ...(ok === undefined ? {} : { eligible: ok }),
      },
      { source: 'shift', id: shift.id },
      placeCitation(site.id),
    );
  }

  const first = shifts[0];
  const firstCite: Citation | undefined =
    first === undefined ? undefined : { source: 'shift', id: first.shift.id };
  const noShiftToWork = shifts.every((s) => s.ok === false || s.when === 'shut');
  if (!noShiftToWork) return firstCite;
  const oddSite = (job: OddJobDef): CopilotPlace | undefined => placeWithin(source, job.placeId);
  const odd = ODD_JOBS.find((job) => {
    const site = oddSite(job);
    return (
      site !== undefined && (focus === undefined || site.id === focus) && oddJobOpen(job, context)
    );
  });
  const oddAt = odd === undefined ? undefined : oddSite(odd);
  if (odd === undefined || oddAt === undefined) return firstCite;
  if (speak) out.say(COPILOT_VOICE.jobsOdd);
  out.card(
    { kind: 'job', job: 'odd-job', jobId: odd.id, placeId: oddAt.id, availability: 'now' },
    { source: 'odd-job', id: odd.id },
    placeCitation(oddAt.id),
  );
  return firstCite ?? { source: 'odd-job', id: odd.id };
}

function answerJobs(
  source: PlaceSource,
  context: CopilotContext,
  focus: string | undefined,
): CopilotAnswer {
  const out = new AnswerBuilder();
  const first = offerJobs(out, source, context, focus, true);
  if (first !== undefined) out.propose('open-job-board', first);
  else out.say(COPILOT_VOICE.placesNone);
  return out.build('answer', 'jobs');
}

/* --------------------------------------------------- paying, controls, travel */

function answerPay(
  source: PlaceSource,
  context: CopilotContext,
  focus: CopilotPlace | undefined,
): CopilotAnswer {
  const out = new AnswerBuilder();
  const here = context.placeId === undefined ? undefined : source.byId(context.placeId);
  const shop = focus ?? here;
  if (shop !== undefined && TRADING.includes(shop.purpose)) {
    out.say(COPILOT_VOICE.payWhere(shop.name));
    out.card(
      { kind: 'place', placeId: shop.id, here: isHere(shop, context) },
      placeCitation(shop.id),
    );
  }
  out.say(COPILOT_VOICE.payHow);
  out.say(COPILOT_VOICE.payConfirm);
  out.card({ kind: 'control', controlId: 'act' }, { source: 'control', id: 'act' });
  return out.build('answer', 'pay');
}

const CONTROLS_FOR: Partial<Record<CopilotTopicId, readonly CopilotControlId[]>> = {
  'controls-move': ['move', 'run'],
  'controls-run': ['run'],
  'controls-act': ['act'],
  'controls-zoom': ['zoom'],
  'controls-back': ['back'],
};

function answerControls(topic: CopilotTopicId, ids: readonly CopilotControlId[]): CopilotAnswer {
  const out = new AnswerBuilder();
  out.say(COPILOT_VOICE.controlsIntro);
  for (const id of ids) {
    const control = COPILOT_CONTROLS.find((c) => c.id === id);
    if (control === undefined) continue;
    out.card({ kind: 'control', controlId: control.id }, { source: 'control', id: control.id });
  }
  return out.build('answer', topic);
}

function answerTravel(): CopilotAnswer {
  const out = new AnswerBuilder();
  out.say(COPILOT_VOICE.travelHow);
  out.say(COPILOT_VOICE.travelCost);
  for (const mode of TRAVEL_MODES) out.cite({ source: 'travel', id: mode.id });
  return out.build('answer', 'travel');
}

function answerDunno(): CopilotAnswer {
  const out = new AnswerBuilder();
  out.say(COPILOT_VOICE.dunno);
  out.say(COPILOT_VOICE.dunnoTry);
  return out.build('dunno', null);
}

/* ---------------------------------------------------------------- entry */

/**
 * Answers one question from real game data.
 *
 * @param question what the player typed or the chip they tapped.
 * @param context  only the parts the player's privacy switches allow.
 * @param source   the destination registry, through its one interface.
 */
export function answerQuestion(
  question: string,
  context: CopilotContext,
  source: PlaceSource,
): CopilotAnswer {
  const clean = cleanQuestion(question);
  const named = namedPlace(clean, source);

  if (named !== undefined) {
    const about = topicOf(clean)?.id ?? null;
    if (about === 'jobs') return answerJobs(source, context, named.id);
    if (about === 'pay') return answerPay(source, context, named);
    return answerNamedPlace(named, context, about);
  }

  /*
   * "Where is the airport": a place asked for by name. If the name is not a
   * place and not a topic either, it does not exist, and Nosy says so. If it
   * is a topic ("find work", "go to the park"), that topic is the question.
   */
  const asked = askedPlaceName(clean);
  const askedTopic = asked === undefined ? null : topicOf(asked);
  if (asked !== undefined && askedTopic === null) {
    /* "Where is the airport": a word the registry keeps for a real place. */
    const meant = placeByKeyword(asked, source);
    if (meant !== undefined) return answerNamedPlace(meant, context, 'places');
    return answerNotFound(asked, source, context);
  }
  const topic = askedTopic ?? topicOf(clean);

  if (topic === null) return answerDunno();
  const controls = CONTROLS_FOR[topic.id];
  if (controls !== undefined) return answerControls(topic.id, controls);
  switch (topic.id) {
    case 'money':
      return answerMoney(context);
    case 'rent':
      return answerRent(source, context);
    case 'jobs':
      return answerJobs(source, context, undefined);
    case 'pay':
      return answerPay(source, context, undefined);
    case 'travel':
      return answerTravel();
    default:
      return answerPlaceList(
        source,
        context,
        topic.id,
        topic.purposes ?? null,
        topic.id === 'places-open' || OPEN_NOW_WORDS.some((word) => hasPhrase(clean, word)),
      );
  }
}
