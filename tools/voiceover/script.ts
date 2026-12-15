/**
 * The pitch films' voice-over, as the ElevenLabs tool reads it
 * (`docs/pitch/VOICE-OVER-SCRIPT.md`): the 21 lines with their slots, the
 * extras, and the delivery of each take as Eleven v3 audio tags. The voices
 * themselves are `VOICEOVER_VOICES` in `packages/content`.
 *
 * The words said are the bubble's words. Only the tags around them change
 * between takes, and "3am" is spelled the way it is said.
 */

import type { VoiceoverCast } from '../../packages/content/src/index.ts';

export type FilmName = 'apartment' | 'city';

/** A take: the words with their tags, and its own speed when the slot is tight. */
export type Take = string | { readonly text: string; readonly speed: number };

export function takeOf(take: Take): { readonly text: string; readonly speed?: number } {
  return typeof take === 'string' ? { text: take } : take;
}

export interface ScriptLine {
  readonly id: string;
  readonly film: FilmName;
  readonly who: VoiceoverCast;
  /** The bubble's words, as on screen: how the film finds the bubble. */
  readonly bubble: string;
  /** The slot, seconds. */
  readonly maxSeconds: number;
  /** One text per take: the words with their delivery tags. */
  readonly takes: readonly Take[];
}

export const LINES: readonly ScriptLine[] = [
  {
    id: 'A01',
    film: 'apartment',
    who: 'freeloader',
    bubble: 'It says "do not touch". Not "do not eat".',
    maxSeconds: 4,
    takes: [
      '[whispers] It says "do not touch". Not "do not eat".',
      '[whispers] [mischievously] It says "do not touch"... Not "do not eat".',
      '[mischievously] It says "do not touch". [whispers] Not "do not eat".',
    ],
  },
  {
    id: 'A02',
    film: 'apartment',
    who: 'gymbro',
    bubble: 'That was mine. It had my name on it.',
    maxSeconds: 2.5,
    takes: [
      '[shouting] That was mine! It had my name on it!',
      '[outraged] That was MINE. It had my NAME on it!',
      '[angry] That was mine! It had my name on it!',
      '[shouting] [fast] That was mine! It had my name on it!',
      { text: '[outraged] That was mine! It had my name on it!', speed: 1.15 },
    ],
  },
  {
    id: 'A03',
    film: 'apartment',
    who: 'freeloader',
    bubble: 'I am only testing your food. Safety first.',
    maxSeconds: 2.5,
    takes: [
      '[chewing] I am only testing your food. Safety first.',
      '[calm] [mouth full] I am only testing your food. Safety first.',
      '[casually] I am only testing your food. Safety first.',
      '[mouth full] [quickly] I am only testing your food. Safety first.',
      { text: '[chewing] I am only testing your food. Safety first.', speed: 1 },
    ],
  },
  {
    id: 'A04',
    film: 'apartment',
    who: 'gymbro',
    bubble: 'At 3am?',
    maxSeconds: 2,
    takes: ['[incredulous] At three AM?', '[disbelief] At three AM?!', '[shocked] At three AM?'],
  },
  {
    id: 'A05',
    film: 'apartment',
    who: 'freeloader',
    bubble: "Food poisoning doesn't respect office hours.",
    maxSeconds: 2.5,
    takes: [
      "[deadpan] Food poisoning doesn't respect office hours.",
      "[seriously] Food poisoning doesn't respect office hours.",
      "[deadpan] [matter-of-fact] Food poisoning doesn't respect office hours.",
      "[deadpan] [quickly] Food poisoning doesn't respect office hours.",
      { text: "[deadpan] Food poisoning doesn't respect office hours.", speed: 1 },
    ],
  },
  {
    id: 'A06',
    film: 'apartment',
    who: 'gymbro',
    bubble: 'You have sauce all over your face.',
    maxSeconds: 1.6,
    takes: [
      '[accusing] You have sauce all over your face!',
      '[shouting] You have sauce all over your face!',
      '[fast] You have sauce all over your face!',
      '[shouting] [fast] You have sauce all over your face!',
      { text: '[accusing] You have sauce all over your face!', speed: 1.15 },
    ],
  },
  {
    id: 'A07',
    film: 'apartment',
    who: 'gymbro',
    bubble: 'You owe me forty grams of protein.',
    maxSeconds: 3,
    takes: [
      '[heartbroken] You owe me forty grams of protein.',
      '[crying] You owe me forty grams of protein.',
      '[sad] [sighs] You owe me forty grams of protein.',
    ],
  },
  {
    id: 'A08',
    film: 'apartment',
    who: 'freeloader',
    bubble: 'Sorry. I have to take this.',
    maxSeconds: 3,
    takes: [
      '[self-important] Sorry. I have to take this.',
      '[pompous] Sorry... I have to take this.',
      '[seriously] Sorry. I have to take this.',
    ],
  },
  {
    id: 'A09',
    film: 'apartment',
    who: 'freeloader',
    bubble: 'Yes. Urgent. Pizza related.',
    maxSeconds: 2.4,
    takes: [
      '[seriously] Yes. Urgent. Pizza related.',
      '[very serious] Yes. Urgent. Pizza related.',
      '[whispers] Yes. Urgent. Pizza related.',
    ],
  },
  {
    id: 'A10',
    film: 'apartment',
    who: 'gymbro',
    bubble: 'Your screen is off.',
    maxSeconds: 3,
    takes: [
      '[flatly] Your screen is off.',
      '[unimpressed] Your screen is off.',
      '[deadpan] Your screen... is off.',
    ],
  },
  {
    id: 'A11',
    film: 'apartment',
    who: 'billpayer',
    bubble: 'Fridge lock. Ordering it now.',
    maxSeconds: 4,
    takes: [
      '[tired] Fridge lock. Ordering it now.',
      '[sighs] Fridge lock. Ordering it now.',
      '[exhausted] Fridge lock... Ordering it now.',
    ],
  },
  {
    id: 'A12',
    film: 'apartment',
    who: 'billpayer',
    bubble: 'Safety first.',
    maxSeconds: 2.5,
    takes: ['[dry] Safety first.', '[smug] Safety first.', '[deadpan] Safety first.'],
  },
  {
    id: 'C01',
    film: 'city',
    who: 'nightowl',
    bubble: 'So I said, that is not my cereal.',
    maxSeconds: 2,
    takes: [
      '[excited] So I said, that is not my cereal!',
      '[animated] So I said, that is not my cereal.',
      '[fast] [excited] So I said, that is not my cereal!',
      '[rapid] [excited] So I said, that is not my cereal!',
      { text: '[excited] So I said, that is not my cereal!', speed: 1.15 },
    ],
  },
  {
    id: 'C02',
    film: 'city',
    who: 'billpayer',
    bubble: 'It was your cereal.',
    maxSeconds: 3,
    takes: [
      '[dry] It was your cereal.',
      '[deadpan] It was your cereal.',
      '[sarcastic] It was your cereal.',
    ],
  },
  {
    id: 'C03',
    film: 'city',
    who: 'billpayer',
    bubble: 'Mostly your cereal.',
    maxSeconds: 2,
    takes: [
      '[drier] Mostly your cereal.',
      '[deadpan] Mostly your cereal.',
      '[sighs] Mostly your cereal.',
    ],
  },
  {
    id: 'C04',
    film: 'city',
    who: 'boss',
    bubble: 'Snow day! Nobody is going to work.',
    maxSeconds: 3,
    takes: [
      '[joyful] Snow day! Nobody is going to work!',
      '[shouting] [excited] Snow day! Nobody is going to work!',
      '[laughs] Snow day! Nobody is going to work!',
    ],
  },
  {
    id: 'C05',
    film: 'city',
    who: 'freeloader',
    bubble: 'I never go to work. Every day is a snow day.',
    maxSeconds: 2,
    takes: [
      '[proudly] I never go to work. Every day is a snow day.',
      '[lazy] I never go to work. Every day is a snow day.',
      '[smug] I never go to work. Every day is a snow day.',
      '[smug] [quickly] I never go to work. Every day is a snow day.',
      { text: '[proudly] I never go to work. Every day is a snow day.', speed: 1 },
      { text: '[smug] I never go to work. Every day is a snow day.', speed: 1.1 },
    ],
  },
  {
    id: 'C06',
    film: 'city',
    who: 'gymbro',
    bubble: 'Winter is just cardio with a view.',
    maxSeconds: 3,
    takes: [
      '[pumped] Winter is just cardio with a view!',
      '[excited] Winter is just cardio with a view!',
      '[breathless] Winter is just cardio with a view!',
    ],
  },
  {
    id: 'C07',
    film: 'city',
    who: 'gymbro',
    bubble: 'Meant to do that. Snow angel. Advanced.',
    maxSeconds: 4,
    takes: [
      '[embarrassed] Meant to do that. [proudly] Snow angel. Advanced.',
      '[nervous laugh] Meant to do that. Snow angel. Advanced.',
      '[embarrassed] Meant to do that... Snow angel. [proudly] Advanced.',
    ],
  },
  {
    id: 'C08',
    film: 'city',
    who: 'billpayer',
    bubble: 'Ten out of ten. The landing needs work.',
    maxSeconds: 3,
    takes: [
      '[sarcastic] Ten out of ten. The landing needs work.',
      '[dry] Ten out of ten. [deadpan] The landing needs work.',
      '[judging] Ten out of ten. The landing needs work.',
    ],
  },
  {
    id: 'C09',
    film: 'city',
    who: 'boss',
    bubble: 'He has done that every day this week.',
    maxSeconds: 3,
    takes: [
      '[amused] He has done that every day this week.',
      '[chuckles] He has done that every day this week.',
      '[warmly] He has done that every day this week. [laughs]',
    ],
  },
];

export interface ScriptExtra {
  readonly id: string;
  readonly film: FilmName;
  readonly who: VoiceoverCast;
  /** Where it lands: seconds on the film's own clock. Set by the film tool's cue list. */
  readonly anchor: 'gymbro-lands' | 'caught' | 'munching' | 'slow-clap-ends';
  readonly maxSeconds: number;
  readonly takes: readonly Take[];
}

export const EXTRAS: readonly ScriptExtra[] = [
  {
    id: 'gymbro-oof',
    film: 'city',
    who: 'gymbro',
    anchor: 'gymbro-lands',
    maxSeconds: 1.2,
    takes: ['[grunts] Oof!', '[winded] Oof.', '[pained] Ooof!'],
  },
  {
    id: 'freeloader-gasp',
    film: 'apartment',
    who: 'freeloader',
    anchor: 'caught',
    maxSeconds: 1,
    takes: ['[gasps] Huh!', '[gasps] Oh!', '[sharp gasp] Ah!'],
  },
  {
    id: 'freeloader-munch',
    film: 'apartment',
    who: 'freeloader',
    anchor: 'munching',
    maxSeconds: 1.1,
    takes: [
      '[chewing] Mmm. [sighs happily]',
      '[munching] Mmmm... [content sigh]',
      '[chewing] Mm-hm.',
      '[chewing] [happy] Mmm!',
      '[contentedly] Mmm.',
    ],
  },
  {
    id: 'boss-laugh',
    film: 'city',
    who: 'boss',
    anchor: 'slow-clap-ends',
    maxSeconds: 2,
    takes: ['[laughs] Ha ha ha!', '[laughs heartily] Ho ho ho!', '[chuckles] Heh heh heh.'],
  },
];
