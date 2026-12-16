/**
 * Pitch film 3, "Take Off" (`docs/pitch/VO-film3.md`, Lane E): the 39
 * lines and seven extras as the ElevenLabs tool reads them. The film's own
 * copy of the lines and their times is `TAKE_OFF_LINES` in
 * `packages/content/src/film/takeOff.ts`; the words here are the same
 * words, and only the delivery tags around them change between takes.
 */

import type { VoiceoverVoiceName } from '../../packages/content/src/index.ts';
import type { Take } from './script.ts';

export interface VoiceJob {
  readonly id: string;
  readonly who: VoiceoverVoiceName;
  /** The words, as written in the script. */
  readonly words: string;
  /** The longest the take may run, seconds. */
  readonly maxSeconds: number;
  readonly takes: readonly Take[];
}

/** One line: three deliveries of the same words, and quicker ones where the first three ran long. */
function line(
  id: string,
  who: VoiceoverVoiceName,
  words: string,
  maxSeconds: number,
  tags: readonly string[],
  say: string = words,
): VoiceJob {
  return { id, who, words, maxSeconds, takes: tags.map((tag) => `${tag} ${say}`) };
}

export const FILM3_LINES: readonly VoiceJob[] = [
  line('F3-01', 'billpayer', 'It is a four-day trip. Pack light.', 2.4, [
    '[tired]',
    '[sighs] [reading]',
    '[deadpan]',
  ]),
  line('F3-02', 'freeloader', 'I am packing light. I left the fridge.', 2.6, [
    '[proudly]',
    '[smug]',
    '[proudly] [quickly]',
  ]),
  line('F3-03', 'gymbro', 'Step aside. This is a job for legs.', 2.4, [
    '[heroic]',
    '[confidently]',
    '[dramatically]',
  ]),
  line('F3-04', 'gymbro', 'Leg day. Finally useful.', 2, [
    '[straining]',
    '[grunting] [triumphant]',
    '[strained] [then triumphant]',
    '[strained] [quickly]',
    '[triumphant] [fast]',
  ]),
  line('F3-05', 'nightowl', 'Is that the toaster?', 1.6, [
    '[suspicious]',
    '[squinting] [suspicious]',
    '[curious]',
  ]),
  line('F3-06', 'freeloader', 'Holiday toast is a human right.', 2, [
    '[deadpan]',
    '[solemnly]',
    '[deadpan] [quickly]',
  ]),
  line('F3-07', 'boss', 'Everybody in! The plane will not wait.', 2.4, [
    '[cheerfully]',
    '[booming]',
    '[excited]',
  ]),
  line('F3-08', 'billpayer', 'Three seats. Five raccoons. Great maths.', 2.4, [
    '[squashed]',
    '[deadpan]',
    '[sarcastic]',
  ]),
  line('F3-09', 'freeloader', 'Tail. Tail! Tail in the door!', 2, [
    '[panicking]',
    '[rising panic] [fast]',
    '[shouting] [panicked]',
  ]),
  line('F3-10', 'boss', 'Nobody panic. Tails grow back.', 1.8, [
    '[calmly]',
    '[confidently]',
    '[reassuring] [quickly]',
  ]),
  line('F3-11', 'billpayer', 'They do not.', 0.8, ['[flatly]', '[deadpan]', '[flat] [quickly]']),
  line('F3-12', 'nightowl', 'Turn left. No, my other left.', 2.2, [
    '[chatty]',
    '[quickly]',
    '[pointing] [excited]',
  ]),
  line('F3-13', 'boss', 'I do not need the map. I am the map.', 2.4, [
    '[pompous]',
    '[proudly]',
    '[grandly]',
    '[pompous] [quickly]',
    '[fast] [proudly]',
  ]),
  line('F3-14', 'billpayer', 'We have passed that bakery three times.', 2.4, [
    '[dryly]',
    '[deadpan]',
    '[tired]',
  ]),
  line('F3-15', 'gymbro', 'Faster! I can carry the car from here!', 2.2, [
    '[pumped]',
    '[shouting] [excited]',
    '[energetic]',
  ]),
  line('F3-16', 'boss', 'Passports, everybody! Up in the air!', 2, [
    '[tour guide voice]',
    '[cheerfully]',
    '[booming]',
  ]),
  line('F3-17', 'freeloader', 'Define passport.', 1.4, ['[slowly]', '[confused]', '[deadpan]']),
  line('F3-18', 'billpayer', 'Thirty-two kilos. For four days.', 2, [
    '[staring] [deadpan]',
    '[disbelieving]',
    '[flatly]',
  ]),
  line('F3-19', 'freeloader', 'The toaster gets anxious alone.', 2, [
    '[tenderly]',
    '[sincerely]',
    '[worried]',
  ]),
  line('F3-20', 'gymbro', 'Is that my protein bar?', 1.8, ['[betrayed]', '[shocked]', '[hurt]']),
  line('F3-21', 'freeloader', 'It was a security risk. I handled it.', 2.4, [
    '[mouth full] [officially]',
    '[chewing] [serious]',
    '[officially] [quickly]',
  ]),
  line(
    'F3-22',
    'nightowl',
    'And then the pigeon said… five more minutes…',
    2.6,
    ['[sleepy mumbling]', '[talking in sleep]', '[mumbling] [drowsy]'],
    'And then the pigeon said... five more minutes...',
  ),
  line('F3-23', 'boss', 'He stayed up all night planning this nap.', 2.4, [
    '[proudly]',
    '[warmly]',
    '[admiring]',
  ]),
  line('F3-24', 'gymbro', 'Window seat. I called it in March.', 2.2, [
    '[smug]',
    '[confidently]',
    '[smug] [quickly]',
  ]),
  line('F3-25', 'freeloader', 'The armrest is mine. I sat on it first.', 2.4, [
    '[unbothered]',
    '[smug]',
    '[lazily] [quickly]',
  ]),
  line('F3-26', 'gymbro', 'Armrests belong to the shoulders. Science.', 2.4, [
    '[confidently]',
    '[very sure]',
    '[proudly]',
  ]),
  line('F3-27', 'billpayer', 'Blind down. I am sleeping.', 1.8, [
    '[tired]',
    '[grumpy]',
    '[firmly]',
  ]),
  line('F3-28', 'nightowl', 'Blind up. I am narrating.', 1.8, [
    '[brightly]',
    '[cheerfully]',
    '[excited]',
  ]),
  line('F3-29', 'boss', 'Ladies and gentleraccoons, we have lift-off!', 2.6, [
    '[captain voice]',
    '[announcing]',
    '[excited] [booming]',
    '[excited] [fast]',
    '[announcing] [quickly]',
  ]),
  line('F3-30', 'billpayer', 'That is my towel zone. There are borders.', 2.4, [
    '[dryly]',
    '[firmly]',
    '[deadpan]',
  ]),
  line('F3-31', 'gymbro', 'This towel has been here since six.', 2, [
    '[defensive]',
    '[firmly]',
    '[proudly]',
  ]),
  line('F3-32', 'nightowl', 'Photo four hundred and twelve. The sand. Again.', 2.8, [
    '[whispers]',
    '[whispering like a nature documentary]',
    '[whispers] [quickly]',
    '[whispers] [fast]',
    '[whispering] [hurried]',
  ]),
  line('F3-33', 'boss', 'Sea air. No chores. This is the life.', 2.4, [
    '[blissful]',
    '[relaxed] [happy]',
    '[content sigh]',
    '[happy] [quickly]',
    '[blissful] [fast]',
  ]),
  line('F3-34', 'gymbro', 'Bro. You are a tomato.', 1.8, [
    '[trying not to laugh]',
    '[amused]',
    '[stifling laughter]',
  ]),
  line('F3-35', 'freeloader', 'It is a tan. A very keen tan.', 2, [
    '[wincing]',
    '[defensive]',
    '[in pain] [quickly]',
    '[defensive] [fast]',
    '[wincing] [quickly]',
  ]),
  line('F3-36', 'freeloader', 'Do not touch the arm. Or the face. Or me.', 2.4, [
    '[hissing]',
    '[through gritted teeth]',
    '[tense] [quickly]',
  ]),
  line(
    'F3-37',
    'freeloader',
    'Snow. Nature’s after-sun.',
    1.8,
    ['[blissful]', '[relieved sigh]', '[happily]'],
    "Snow. Nature's after-sun.",
  ),
  line('F3-38', 'billpayer', 'Same time next year?', 1.4, [
    '[softly]',
    '[warmly]',
    '[almost smiling]',
  ]),
  line('F3-39', 'boss', 'Next year, we pack the toaster first.', 2.4, [
    '[warmly]',
    '[cheerfully]',
    '[laughing]',
  ]),
];

/** The extras: sounds with a word or two in them, as a tag alone is refused. */
export const FILM3_EXTRAS: readonly VoiceJob[] = [
  {
    id: 'freeloader-ow',
    who: 'freeloader',
    words: 'Ow!',
    maxSeconds: 0.8,
    takes: ['[yelps] Ow!', '[pained] Ow-ow!', '[shouting] Ow!'],
  },
  {
    id: 'gymbro-strain',
    who: 'gymbro',
    words: 'Hnnngh!',
    maxSeconds: 1.4,
    takes: ['[straining] Hnnngh!', '[grunting] Nnngh... hup!', '[effort] Hrrrgh!'],
  },
  {
    id: 'freeloader-munch',
    who: 'freeloader',
    words: 'Mmm.',
    maxSeconds: 1.1,
    takes: ['[chewing] Mmm.', '[contentedly] Mmm.', '[chewing] [happy] Mm-hm.'],
  },
  {
    id: 'nightowl-snore',
    who: 'nightowl',
    words: 'Hhh... mm.',
    maxSeconds: 2,
    takes: ['[snoring] Hhh... mm.', '[snores softly] Hnnn... mm.', '[sleepy sigh] Mmm... hhh.'],
  },
  {
    id: 'billpayer-sigh',
    who: 'billpayer',
    words: 'Hhh.',
    maxSeconds: 1.2,
    takes: ['[sighs] Hhh.', '[long sigh] Haaah.', '[tired sigh] Hmm.'],
  },
  {
    id: 'boss-whoo',
    who: 'boss',
    words: 'Whoo!',
    maxSeconds: 1.2,
    takes: ['[excited] Whoo!', '[shouting] Whoo-hoo!', '[cheering] Wahoo!'],
  },
  {
    id: 'freeloader-hiss',
    who: 'freeloader',
    words: 'Ssss!',
    maxSeconds: 1,
    takes: ['[hissing in pain] Ssss!', '[sharp intake of breath] Sss-ah!', '[wincing] Tsss!'],
  },
  /*
   * The film's own announcer, through the tannoy: the gate calling Flight 3B
   * (the film's flight, so not one of the game's hall calls), and the
   * cabin crew before the take-off, in the gaps between the raccoons' lines.
   */
  {
    id: 'F3-PA-gate',
    who: 'announcer',
    words: 'ROOMATE flight three-B to Gull Point is now boarding at gate two.',
    maxSeconds: 4.4,
    takes: [
      '[warm] [polished] ROOMATE flight three-B to Gull Point is now boarding at gate two.',
      '[friendly] ROOMATE flight three-B to Gull Point is now boarding at gate two.',
    ],
  },
  {
    id: 'F3-PA-crew',
    who: 'announcer',
    words: 'Cabin crew, seats for take-off. Armrests are shared.',
    maxSeconds: 3.2,
    takes: [
      '[warm] [polished] Cabin crew, seats for take-off. Armrests are shared.',
      '[friendly] [dry] Cabin crew, seats for take-off. Armrests are shared.',
    ],
  },
];
