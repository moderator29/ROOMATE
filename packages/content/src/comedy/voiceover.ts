/**
 * The raccoons' real voices: designed with ElevenLabs Voice Design on
 * 15 December 2026 and saved in ROOMATE's ElevenLabs account. They are the
 * five raccoons' permanent voices, for the pitch films now and for story
 * mode later. `docs/pitch/VOICES.md` says how to make new lines in them.
 *
 * Each entry keeps everything needed to use the voice or design it again:
 * the account's voice id (an id, not a secret), the design model, prompt,
 * preview text, seed and which preview was chosen, and the text to speech
 * model and settings the lines are made with. A seed brings a design back
 * close to, not exactly, the same voice; the voice id is the voice.
 *
 * The game itself does not play these. It keeps its babble (`voices.ts`).
 */

import type { CharacterId } from '../characters.js';

export type VoiceoverCast = Extract<
  CharacterId,
  'freeloader' | 'gymbro' | 'billpayer' | 'boss' | 'nightowl' | 'bosslady'
>;

/** The airport's own voices: the radio and the terminal (`docs/pitch/VO-airport.md`). */
export type AirportVoice = 'tower' | 'pilot' | 'announcer';

/** Every voice ROOMATE has in the account. */
export type VoiceoverVoiceName = VoiceoverCast | AirportVoice;

/** Text to speech settings, in the API's own names. */
export interface VoiceoverSettings {
  /** 0.35 to 0.45 for comic lines: lower is more expressive and less steady. */
  readonly stability: number;
  readonly similarity_boost: number;
  /** 0.3 to 0.5. */
  readonly style: number;
  readonly use_speaker_boost: boolean;
  readonly speed: number;
}

export interface VoiceoverVoice {
  /** The voice's name in the account. */
  readonly name: string;
  /** The account's id for the voice. */
  readonly voiceId: string;
  readonly design: {
    readonly model: 'eleven_ttv_v3';
    readonly description: string;
    /** What the previews said, in character. */
    readonly previewText: string;
    readonly seed: number;
    readonly guidanceScale: number;
    /** Which of the design's previews became the voice, 1 to 3. */
    readonly chosenPreview: number;
    /** Why it was chosen. */
    readonly why: string;
  };
  /** The model every line is made with; its audio tags carry the delivery. */
  readonly ttsModel: 'eleven_v3';
  /** The settings a line starts from. Takes vary stability and style inside the ranges. */
  readonly settings: VoiceoverSettings;
}

const ACCENT = 'Neutral international English accent, no regional accent.';

const BASE = { similarity_boost: 0.75, use_speaker_boost: true } as const;

export const VOICEOVER_VOICES: Readonly<Record<VoiceoverVoiceName, VoiceoverVoice>> = {
  freeloader: {
    name: 'ROOMATE Freeloader',
    voiceId: 'sqGO4IKaS9rX0IRSHoZf',
    design: {
      model: 'eleven_ttv_v3',
      description: `Young adult male, lazy, slow, smug drawl, slightly nasal, unbothered, comedic animated character. ${ACCENT}`,
      previewText:
        "Relax. I didn't eat it, I tested it. Somebody has to keep this flat safe, and honestly, it might as well be me. You're welcome.",
      seed: 303,
      guidanceScale: 4,
      chosenPreview: 3,
      why: 'The most nasal of nine (highest brightness), a narrow unbothered pitch range, an easy pace.',
    },
    ttsModel: 'eleven_v3',
    settings: { ...BASE, stability: 0.4, style: 0.4, speed: 0.9 },
  },
  gymbro: {
    name: 'ROOMATE Gym Bro',
    voiceId: 'fwgj5hzNjxmtNkzQaONp',
    design: {
      model: 'eleven_ttv_v3',
      description: `Adult male, deep bass voice, low pitch, heavy chesty tone, punchy and dramatic delivery, slightly breathless, a comedic gym lover. ${ACCENT}`,
      previewText:
        "Bro. Listen to me. That was my post-workout meal. Forty grams of protein, gone. Do you know how many squats that is? I'm not angry. I'm just... disappointed.",
      seed: 909,
      guidanceScale: 4,
      chosenPreview: 1,
      why: 'Deep (about 120 Hz) yet the quickest and punchiest of the low designs, with audible breath between phrases. Asking for "loud" made every design shout high, so loudness comes from the line tags.',
    },
    ttsModel: 'eleven_v3',
    settings: { ...BASE, stability: 0.4, style: 0.4, speed: 1.05 },
  },
  billpayer: {
    name: 'ROOMATE Bill-Payer',
    voiceId: 'fCbUYbCCXGC9N2kec3sh',
    design: {
      model: 'eleven_ttv_v3',
      description: `Adult male, tired, dry, deadpan, clipped, weary, sarcastic, comedic animated character. ${ACCENT}`,
      previewText:
        'Rent is due on Friday. The fridge is empty again. Nobody knows why. I know why. I always know why. Ordering a lock.',
      seed: 303,
      guidanceScale: 4,
      chosenPreview: 3,
      why: 'The lowest and flattest (about 104 Hz, the narrowest range) and the most clipped, with clean silences.',
    },
    ttsModel: 'eleven_v3',
    settings: { ...BASE, stability: 0.4, style: 0.4, speed: 1 },
  },
  boss: {
    name: 'ROOMATE Boss',
    voiceId: 'idLosapJpxAc13XaNErc',
    design: {
      model: 'eleven_ttv_v3',
      description: `Middle-aged male, deep booming bass-baritone, low pitch, rich and resonant, warm, grand, a little pompous, a comedic boss. ${ACCENT}`,
      previewText:
        'Good morning, everybody. What a marvellous day. I have decided, as your leader, that today is officially a holiday. Splendid. Simply splendid.',
      seed: 909,
      guidanceScale: 4,
      chosenPreview: 1,
      why: 'Warm and booming (the darkest tone of the set) with a wide, grand pitch swing and strong clean harmonics.',
    },
    ttsModel: 'eleven_v3',
    settings: { ...BASE, stability: 0.4, style: 0.4, speed: 1 },
  },
  bosslady: {
    name: 'ROOMATE Boss Lady',
    voiceId: 'Gd4y99Emzp7bndZwwnzd',
    design: {
      model: 'eleven_ttv_v3',
      description: `Adult woman in her forties, commanding, crisp and clipped, mid-low pitch, a self-appointed office manager with a clipboard, brisk and organised, dry and a little superior, comedic. ${ACCENT}`,
      previewText:
        'Right. Everybody in the kitchen, now. This is an emergency house meeting. Somebody ate my yoghurt, and I have a list, and I have a whistle. Who appointed me? I did.',
      seed: 909,
      guidanceScale: 4,
      chosenPreview: 1,
      why: 'The lowest of the three previews (205 Hz, against 232 and 250): commanding rather than bright, clipped at 4.1 syllables a second, and nothing like the booming bass of the Boss.',
    },
    ttsModel: 'eleven_v3',
    settings: { ...BASE, stability: 0.42, style: 0.4, speed: 1.05 },
  },
  nightowl: {
    name: 'ROOMATE Night Owl',
    voiceId: 'nCQOeJCuA3udAxWL6nh0',
    design: {
      model: 'eleven_ttv_v3',
      description: `Young adult, quick, chatty, bright storyteller, slightly raspy, comedic animated character. ${ACCENT}`,
      previewText:
        'Okay so listen, listen, this is the best part. I walk in, right, and there it is, on the counter, and I just look at him and say...',
      seed: 303,
      guidanceScale: 4,
      chosenPreview: 2,
      why: 'By far the quickest storyteller of nine (6 s for the sample against 7 to 10), bright, a little breathy.',
    },
    ttsModel: 'eleven_v3',
    settings: { ...BASE, stability: 0.4, style: 0.4, speed: 1 },
  },
  /* ---- The airport. Designed dry: the radio band and the hall are added in our mix. */
  tower: {
    name: 'ROOMATE Tower',
    voiceId: 'NyH5khLerlQjOLVVauJZ',
    design: {
      model: 'eleven_ttv_v3',
      description: `Adult female air traffic controller, calm, clipped, precise, unhurried, low-mid pitch, professional radio cadence, dry close microphone. ${ACCENT}`,
      previewText:
        'Bandit two-one-four, Riverside Ground, taxi to holding point runway two-seven via Alpha. Hopscotch five-zero-two, line up and wait. Lumen eight-one-six, cleared to land.',
      seed: 909,
      guidanceScale: 4,
      chosenPreview: 1,
      why: 'The calmest of six: the narrowest pitch range (2.7 semitones about 176 Hz), level and unhurried, the cleanest floor (-75 dB).',
    },
    ttsModel: 'eleven_v3',
    settings: { ...BASE, stability: 0.45, style: 0.3, speed: 1 },
  },
  pilot: {
    name: 'ROOMATE Pilot',
    voiceId: 'h608lsUiTPBhpGOVtKB2',
    design: {
      model: 'eleven_ttv_v3',
      description: `Adult male airline captain, cool, relaxed, brief, low baritone, calm confidence, slightly amused, dry close microphone. ${ACCENT}`,
      previewText:
        'Riverside Ground, Bandit two-one-four, ready to taxi. Folks, this is your captain speaking. We are number two for departure, so sit back, and please, stop fighting over the armrest.',
      seed: 909,
      guidanceScale: 4,
      chosenPreview: 1,
      why: 'The coolest and briefest of six: the same sample 2 to 3 s quicker than the rest, low (about 107 Hz) and relaxed.',
    },
    ttsModel: 'eleven_v3',
    settings: { ...BASE, stability: 0.45, style: 0.3, speed: 1 },
  },
  announcer: {
    name: 'ROOMATE Gate Announcer',
    voiceId: '6GvNjv0PuqO9Ga2Te77O',
    design: {
      model: 'eleven_ttv_v3',
      description: `Adult female airport announcer, warm, polished, smooth, friendly and clear, measured pace, a gentle smile in the voice. ${ACCENT}`,
      previewText:
        'Good evening, and welcome to Riverside International. Bandit Air flight two-one-four to Saltmere Coast is now boarding at gate one. Please have your boarding pass ready. Thank you.',
      seed: 909,
      guidanceScale: 4,
      chosenPreview: 1,
      why: 'Warm (a dark, rounded tone) yet brisk enough for a busy hall, with a gentle lift at phrase ends and a clean floor.',
    },
    ttsModel: 'eleven_v3',
    settings: { ...BASE, stability: 0.45, style: 0.3, speed: 1 },
  },
};
