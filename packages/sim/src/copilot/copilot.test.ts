import {
  COPILOT_ACTIONS,
  COPILOT_CONTROLS,
  COPILOT_SUGGESTIONS,
  COPILOT_TOPICS,
  ECONOMY,
  GROCER,
  HOME_UNIT,
  HOSPITAL,
  LAMPSIDE,
  MARKET_BUILDING,
  ODD_JOBS,
  SHIFTS,
  TRAVEL_MODES,
  brandById,
  coins,
  type HeldDocument,
} from '@roomate/content';
import { describe, expect, it } from 'vitest';
import { createClock } from '../clock/clock.js';
import {
  ECONOMY_LATE_FEE_ID,
  ECONOMY_RENT_ID,
  WALLET_BALANCE_ID,
  answerQuestion,
  openAt,
} from './answer.js';
import {
  placeSourceOf,
  placeWithin,
  registryPlaceSource,
  type CopilotPlace,
  type PlaceSource,
} from './places.js';
import { buildRegistry, defaultRegistryInput } from '../navigation/registry.js';
import { cleanQuestion } from './question.js';
import { suggestFor } from './suggest.js';
import type { Citation, CopilotAnswer, CopilotContext } from './types.js';

const RESIDENT: HeldDocument = { id: 'resident-card', issuedDay: 1 };
const PERMIT: HeldDocument = { id: 'work-permit', issuedDay: 1 };

/** Day 3, nine in the morning: the hall is calling porters. */
const MORNING = createClock(3, 9);

const WORK = {
  papers: [RESIDENT, PERMIT],
  level: 1,
  doneToday: [],
  shiftsToday: 0,
  oddToday: 0,
} as const;

const EVERYTHING_SHARED: CopilotContext = {
  clock: MORNING,
  placeId: HOME_UNIT,
  money: { balanceMinor: coins(250), rentPaidThroughDay: 0 },
  work: WORK,
};

const NOTHING_SHARED: CopilotContext = { clock: MORNING };

/** Questions a player might ask, covering every topic and the awkward ones. */
const QUESTIONS: readonly string[] = [
  'what is open',
  'where can I eat now',
  ...Object.values(COPILOT_SUGGESTIONS),
  ...COPILOT_TOPICS.flatMap((topic) => topic.words.map((word) => `what about ${word}?`)),
  'Where is the Market hall?',
  "Where's the Green Crate",
  'take me to The Long Night',
  'is there an airport',
  'Where is the beach?',
  'take me to the Grand Palace Hotel',
  'find the casino',
  'go to the park',
  'find work',
  'what jobs at the market hall',
  'how do I pay at the Green Crate',
  'tell me about Lampside',
  'asdfghjkl',
  '',
  '!!!???',
  'buy me a sofa right now and pay for it',
  'send 500 coins to my roommate',
  'x'.repeat(5000),
];

const CONTEXTS: readonly CopilotContext[] = [
  EVERYTHING_SHARED,
  NOTHING_SHARED,
  { ...EVERYTHING_SHARED, clock: createClock(6, 23), placeId: GROCER },
  { ...EVERYTHING_SHARED, money: { balanceMinor: coins(5000), rentPaidThroughDay: 7 } },
  { ...EVERYTHING_SHARED, work: { ...WORK, papers: [] } },
];

/** Does this citation point at a record that really exists? */
function resolves(citation: Citation, source: PlaceSource): boolean {
  switch (citation.source) {
    case 'place':
      return source.byId(citation.id) !== undefined;
    case 'shift':
      return SHIFTS.some((shift) => shift.id === citation.id);
    case 'odd-job':
      return ODD_JOBS.some((job) => job.id === citation.id);
    case 'control':
      return COPILOT_CONTROLS.some((control) => control.id === citation.id);
    case 'travel':
      return TRAVEL_MODES.some((mode) => mode.id === citation.id);
    case 'brand':
      return brandById(citation.id) !== undefined;
    case 'economy':
      return citation.id === ECONOMY_RENT_ID || citation.id === ECONOMY_LATE_FEE_ID;
    case 'wallet':
      return citation.id === WALLET_BALANCE_ID;
  }
}

function cited(answer: CopilotAnswer, source: Citation['source'], id: string): boolean {
  return answer.citations.some((c) => c.source === source && c.id === id);
}

/** Every place id an answer mentions anywhere: cards, proposals, citations. */
function placeIdsIn(answer: CopilotAnswer): readonly string[] {
  return [
    ...answer.citations.filter((c) => c.source === 'place').map((c) => c.id),
    ...answer.proposals.filter((p) => p.target.source === 'place').map((p) => p.target.id),
    ...answer.cards.flatMap((card) =>
      card.kind === 'place' || card.kind === 'job' ? [card.placeId] : [],
    ),
  ];
}

function everyAnswer(source: PlaceSource): readonly CopilotAnswer[] {
  return CONTEXTS.flatMap((context) =>
    QUESTIONS.map((question) => answerQuestion(question, context, source)),
  );
}

describe('Nosy cites a real record for everything it shows', () => {
  const answers = everyAnswer(registryPlaceSource);

  it('every citation resolves to a record in its source', () => {
    for (const answer of answers) {
      for (const citation of answer.citations) {
        expect(resolves(citation, registryPlaceSource), JSON.stringify(citation)).toBe(true);
      }
    }
  });

  it('every card is backed by a citation', () => {
    for (const answer of answers) {
      for (const card of answer.cards) {
        switch (card.kind) {
          case 'place':
            expect(cited(answer, 'place', card.placeId)).toBe(true);
            break;
          case 'job':
            expect(cited(answer, card.job, card.jobId)).toBe(true);
            expect(cited(answer, 'place', card.placeId)).toBe(true);
            break;
          case 'control':
            expect(cited(answer, 'control', card.controlId)).toBe(true);
            break;
          case 'money':
            expect(cited(answer, 'economy', ECONOMY_RENT_ID)).toBe(true);
            if (card.balanceMinor !== undefined) {
              expect(cited(answer, 'wallet', WALLET_BALANCE_ID)).toBe(true);
            }
            break;
        }
      }
    }
  });

  it('every proposal targets a cited record', () => {
    for (const answer of answers) {
      for (const proposal of answer.proposals) {
        expect(cited(answer, proposal.target.source, proposal.target.id)).toBe(true);
      }
    }
  });

  it('every answer says something, in lines of twelve words or fewer', () => {
    for (const answer of answers) {
      expect(answer.lines.length).toBeGreaterThan(0);
      for (const line of answer.lines) {
        expect(line.split(/\s+/).length, line).toBeLessThanOrEqual(12);
      }
    }
  });

  it('every job site is in the registry, or inside a place that is', () => {
    for (const job of [...SHIFTS, ...ODD_JOBS]) {
      expect(placeWithin(registryPlaceSource, job.placeId), job.id).toBeDefined();
    }
  });

  it('reads the same registry the map draws, without its stops', () => {
    const registry = buildRegistry(defaultRegistryInput());
    const places = registry.records.filter((r) => r.source === 'place');
    expect(registryPlaceSource.all()).toHaveLength(places.length);
    for (const record of places) {
      expect(registryPlaceSource.byId(record.place)?.name).toBe(record.name);
    }
    expect(registryPlaceSource.all().some((p) => p.id.startsWith('stop:'))).toBe(false);
  });
});

describe('Nosy never names a place outside the registry', () => {
  it('returns only registry places, for every question and context', () => {
    for (const answer of everyAnswer(registryPlaceSource)) {
      for (const id of placeIdsIn(answer)) {
        expect(registryPlaceSource.byId(id), id).toBeDefined();
      }
    }
  });

  it('answers a missing place honestly, without echoing its name', () => {
    for (const [question, word] of [
      ['Where is the bowling alley?', 'bowling'],
      ['take me to the volcano', 'volcano'],
      ['is there a casino', 'casino'],
      ['Where is the Grand Palace Hotel?', 'palace'],
    ] as const) {
      const answer = answerQuestion(question, EVERYTHING_SHARED, registryPlaceSource);
      expect(answer.kind, question).toBe('not-found');
      expect(answer.lines.join(' ').toLowerCase()).not.toContain(word);
    }
  });

  it('suggests a real place that shares a word, and only a real one', () => {
    const answer = answerQuestion('where is the crate palace', NOTHING_SHARED, registryPlaceSource);
    expect(answer.kind).toBe('not-found');
    expect(answer.cards).toHaveLength(1);
    expect(placeIdsIn(answer).every((id) => registryPlaceSource.byId(id) !== undefined)).toBe(true);
  });

  it('reads whichever registry is plugged in, and nothing else', () => {
    const only: CopilotPlace = {
      id: 'test/one-cafe',
      name: 'The Only Cafe',
      line: 'One table, one kettle.',
      status: 'open',
      purpose: 'food',
    };
    const tiny = placeSourceOf([only]);
    for (const answer of everyAnswer(tiny)) {
      for (const id of placeIdsIn(answer)) expect(id).toBe(only.id);
    }
    const food = answerQuestion('Where can I eat?', NOTHING_SHARED, tiny);
    expect(food.cards).toEqual([{ kind: 'place', placeId: only.id, here: false }]);
    expect(answerQuestion('where is the hall of mirrors', NOTHING_SHARED, tiny).kind).toBe(
      'not-found',
    );
  });

  it('knows a place by the words the registry keeps for it', () => {
    const answer = answerQuestion('where is the airport', NOTHING_SHARED, registryPlaceSource);
    expect(answer.kind).toBe('answer');
    const card = answer.cards[0];
    const place = card?.kind === 'place' ? registryPlaceSource.byId(card.placeId) : undefined;
    expect(place?.keywords ?? []).toContain('airport');
    expect(place?.purpose).not.toBe('area');
  });

  it('reads "how do I pick things up" as the use-things control', () => {
    const answer = answerQuestion('how do i pick things up', NOTHING_SHARED, registryPlaceSource);
    expect(answer.cards).toEqual([{ kind: 'control', controlId: 'act' }]);
  });

  it('finds a named place, and says when it is listed but not open', () => {
    const hall = answerQuestion('Where is the Market hall?', NOTHING_SHARED, registryPlaceSource);
    expect(hall.cards[0]).toEqual({ kind: 'place', placeId: MARKET_BUILDING, here: false });
    const lampside = answerQuestion('tell me about Lampside', NOTHING_SHARED, registryPlaceSource);
    expect(lampside.cards[0]).toMatchObject({ kind: 'place', placeId: LAMPSIDE });
    expect(lampside.proposals.some((p) => p.action === 'go-here')).toBe(false);
  });

  it('lists only open or listed destinations, never a neighbour’s locked door', () => {
    const answer = answerQuestion('places nearby', EVERYTHING_SHARED, registryPlaceSource);
    for (const id of placeIdsIn(answer)) {
      expect(registryPlaceSource.byId(id)?.status).not.toBe('closed');
      expect(registryPlaceSource.byId(id)?.purpose).not.toBe('area');
    }
  });

  it('files the doctor under care', () => {
    const answer = answerQuestion('Where is the doctor?', NOTHING_SHARED, registryPlaceSource);
    expect(answer.cards).toContainEqual({ kind: 'place', placeId: HOSPITAL, here: false });
  });
});

describe('Nosy never acts', () => {
  const answers = everyAnswer(registryPlaceSource);

  it('marks every consequential proposal as needing a confirm', () => {
    for (const answer of answers) {
      for (const proposal of answer.proposals) {
        const def = COPILOT_ACTIONS.find((action) => action.id === proposal.action);
        expect(def).toBeDefined();
        expect(proposal.consequential).toBe(def?.consequential);
        expect(proposal.confirm).toBe(def?.consequential === true ? 'required' : 'none');
      }
    }
  });

  it('treats a journey as consequential', () => {
    expect(COPILOT_ACTIONS.find((a) => a.id === 'go-here')?.consequential).toBe(true);
    const answer = answerQuestion(
      'Where is the Green Crate?',
      EVERYTHING_SHARED,
      registryPlaceSource,
    );
    const go = answer.proposals.find((p) => p.action === 'go-here');
    expect(go).toMatchObject({ consequential: true, confirm: 'required' });
  });

  it('answers "buy" and "send" with information, never a purchase or a transfer', () => {
    for (const question of [
      'buy me a sofa right now and pay for it',
      'send 500 coins to my roommate',
    ]) {
      const answer = answerQuestion(question, EVERYTHING_SHARED, registryPlaceSource);
      const actions = answer.proposals.map((p) => p.action);
      expect(actions.every((a) => COPILOT_ACTIONS.some((def) => def.id === a))).toBe(true);
      expect(answer.lines.join(' ').toLowerCase()).not.toMatch(
        /\b(done|bought|sent|you paid|has been paid)\b/,
      );
    }
  });

  it('gives the same answer to the same question every time', () => {
    for (const question of QUESTIONS) {
      expect(answerQuestion(question, EVERYTHING_SHARED, registryPlaceSource)).toEqual(
        answerQuestion(question, EVERYTHING_SHARED, registryPlaceSource),
      );
    }
  });
});

describe('Nosy tells the truth about money', () => {
  it('quotes the real balance and the real rent', () => {
    const answer = answerQuestion('what is my balance', EVERYTHING_SHARED, registryPlaceSource);
    expect(answer.cards).toContainEqual({
      kind: 'money',
      balanceMinor: coins(250),
      rentMinor: ECONOMY.rentAmount,
      rentDay: 7,
      shortMinor: ECONOMY.rentAmount - coins(250),
    });
    expect(answer.lines).toContain('You have 250 Coins.');
    expect(answer.lines).toContain('Rent is 1,200 Coins, due day 7.');
  });

  it('says nothing about the balance when money is not shared', () => {
    const answer = answerQuestion('what is my balance', NOTHING_SHARED, registryPlaceSource);
    expect(cited(answer, 'wallet', WALLET_BALANCE_ID)).toBe(false);
    expect(answer.cards).toEqual([{ kind: 'money', rentMinor: ECONOMY.rentAmount }]);
    expect(answer.lines.join(' ')).not.toContain('You have');
  });

  it('counts the next rent from the day it is paid through', () => {
    const paid: CopilotContext = {
      ...EVERYTHING_SHARED,
      clock: createClock(7, 12),
      money: { balanceMinor: coins(1500), rentPaidThroughDay: 7 },
    };
    const answer = answerQuestion('when is rent', paid, registryPlaceSource);
    expect(answer.cards).toContainEqual(expect.objectContaining({ kind: 'money', rentDay: 14 }));
    expect(answer.lines).toContain('Rent is covered. Try not to celebrate loudly.');
  });

  it('offers work when rent is short', () => {
    const answer = answerQuestion('How do I make rent?', EVERYTHING_SHARED, registryPlaceSource);
    expect(answer.cards.some((card) => card.kind === 'job')).toBe(true);
    expect(cited(answer, 'economy', ECONOMY_LATE_FEE_ID)).toBe(true);
  });
});

describe('Nosy knows the work on offer', () => {
  it('puts a shift that is calling now first', () => {
    const answer = answerQuestion('What work is on now?', EVERYTHING_SHARED, registryPlaceSource);
    const first = answer.cards.find((card) => card.kind === 'job');
    expect(first).toMatchObject({ job: 'shift', availability: 'now', eligible: true });
  });

  it('offers an odd job to a raccoon with no papers', () => {
    const noPapers: CopilotContext = {
      ...EVERYTHING_SHARED,
      work: { ...WORK, papers: [] },
    };
    const answer = answerQuestion('find work', noPapers, registryPlaceSource);
    expect(answer.cards).toContainEqual(expect.objectContaining({ kind: 'job', job: 'odd-job' }));
  });

  it('narrows to one site when a place is named', () => {
    const answer = answerQuestion(
      'what jobs at the market hall',
      NOTHING_SHARED,
      registryPlaceSource,
    );
    for (const card of answer.cards) {
      if (card.kind === 'job') expect(card.placeId).toBe(MARKET_BUILDING);
    }
  });
});

describe('Nosy explains the controls the game really has', () => {
  it('has a topic that reaches every control', () => {
    for (const control of COPILOT_CONTROLS) {
      const reached = COPILOT_TOPICS.some((topic) =>
        topic.words.some((word) => {
          const answer = answerQuestion(`how do I ${word}`, NOTHING_SHARED, registryPlaceSource);
          return answer.cards.some((c) => c.kind === 'control' && c.controlId === control.id);
        }),
      );
      expect(reached, control.id).toBe(true);
    }
  });

  it('reads run before walk', () => {
    const answer = answerQuestion('how do I run', NOTHING_SHARED, registryPlaceSource);
    expect(answer.cards).toEqual([{ kind: 'control', controlId: 'run' }]);
  });
});

describe('Nosy says when it does not know', () => {
  it('admits it and offers no cards for gibberish, empty or overlong questions', () => {
    for (const question of ['asdfghjkl', '', '!!!???']) {
      const answer = answerQuestion(question, EVERYTHING_SHARED, registryPlaceSource);
      expect(answer.kind).toBe('dunno');
      expect(answer.cards).toEqual([]);
      expect(answer.proposals).toEqual([]);
    }
  });

  it('cuts a question to the accepted length', () => {
    expect(cleanQuestion('a'.repeat(5000)).length).toBeLessThanOrEqual(280);
  });
});

describe('suggestions', () => {
  it('every suggestion gets a real answer', () => {
    for (const question of Object.values(COPILOT_SUGGESTIONS)) {
      const answer = answerQuestion(question, EVERYTHING_SHARED, registryPlaceSource);
      expect(answer.kind, question).toBe('answer');
    }
  });

  it('offers how to pay in a shop, and rent when it is close and short', () => {
    const inShop: CopilotContext = {
      ...EVERYTHING_SHARED,
      clock: createClock(6, 9),
      placeId: GROCER,
    };
    const ids = suggestFor(inShop, registryPlaceSource).map((s) => s.id);
    expect(ids.slice(0, 2)).toEqual(['pay', 'rent']);
    expect(ids).toHaveLength(3);
  });

  it('teaches moving on the first day, and never repeats a chip', () => {
    const first = suggestFor({ clock: createClock(1, 23) }, registryPlaceSource);
    expect(first.map((s) => s.id)).toContain('move');
    expect(new Set(first.map((s) => s.id)).size).toBe(first.length);
  });

  it('still offers chips with every privacy switch off', () => {
    expect(suggestFor(NOTHING_SHARED, registryPlaceSource).length).toBe(3);
  });
});

describe('Nosy knows what is open, from the venues and the brand bible', () => {
  const late: CopilotContext = { clock: createClock(3, 23) };

  it('lists only places trading at this minute when asked what is open', () => {
    const answer = answerQuestion('what is open', late, registryPlaceSource);
    for (const card of answer.cards) {
      if (card.kind !== 'place') continue;
      const place = registryPlaceSource.byId(card.placeId);
      expect(place).toBeDefined();
      if (place !== undefined) expect(openAt(place, late.clock.minuteOfDay), place.id).toBe(true);
    }
  });

  it('filters "where can I eat now" by the hour, and says so when nothing is open', () => {
    const dawn: CopilotContext = { clock: createClock(3, 3) };
    const answer = answerQuestion('where can I eat now', dawn, registryPlaceSource);
    const shownOpen = answer.cards.every((card) => {
      if (card.kind !== 'place') return true;
      const place = registryPlaceSource.byId(card.placeId);
      return place !== undefined && openAt(place, dawn.clock.minuteOfDay);
    });
    expect(shownOpen).toBe(true);
    if (answer.cards.length === 0)
      expect(answer.lines).toContain('Nothing like that is open right now.');
  });

  it('cites the brand trading at a place, and only brands that exist', () => {
    const answers = everyAnswer(registryPlaceSource);
    const brands = answers.flatMap((a) => a.citations.filter((c) => c.source === 'brand'));
    expect(brands.length).toBeGreaterThan(0);
    for (const citation of brands) expect(brandById(citation.id), citation.id).toBeDefined();
  });

  it('tells the hours of a named place that keeps them', () => {
    const answer = answerQuestion('Where is the Green Crate?', late, registryPlaceSource);
    expect(answer.lines.some((line) => /^(Shut right now|Open now)/.test(line))).toBe(true);
  });
});
