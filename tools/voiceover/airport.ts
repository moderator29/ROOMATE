/**
 * The airport's radio and announcements as the ElevenLabs tool reads them.
 * The words are `AIRPORT_RADIO` in `packages/content`; only the delivery
 * tags are added here. Routine calls get two takes and jokes three. Asking
 * the announcer to be "clear" made her clear her throat first, so she is not asked.
 */

import {
  AIRPORT_RADIO,
  STATION_PA,
  type AirportRadioLine,
} from '../../packages/content/src/index.ts';
import type { VoiceJob } from './film3.ts';

const DELIVERY: Readonly<Record<AirportRadioLine['who'], readonly string[]>> = {
  tower: ['[calm] [professional]', '[clipped] [matter-of-fact]', '[calm]'],
  pilot: ['[relaxed] [professional]', '[cool] [brief]', '[relaxed]'],
  announcer: ['[warm] [polished]', '[friendly]', '[warmly]'],
};

/** What a joke sounds like said straight: the tags that sell it. */
const JOKE: Readonly<Record<string, readonly string[]>> = {
  'ATC-14': ['[deadpan]', '[calm] [slightly puzzled]', '[professional] [trying to stay calm]'],
  'ATC-15': ['[puzzled]', '[pause] [confused]', '[disbelieving]'],
  'ATC-16': ['[deadpan]', '[amused]', '[calm] [then amused]'],
  'ATC-17': ['[calm] [deadpan]', '[professional]', '[slightly amused]'],
  'ATC-18': ['[relaxed] [dry]', '[deadpan]', '[wistful]'],
  'ATC-19': ['[calm] [deadpan]', '[dry]', '[puzzled]'],
};

export const AIRPORT_JOBS: readonly VoiceJob[] = [...AIRPORT_RADIO, ...STATION_PA].map((line) => {
  const tags = JOKE[line.id] ?? DELIVERY[line.who].slice(0, line.comedy ? 3 : 2);
  return {
    id: line.id,
    who: line.who,
    words: line.text,
    maxSeconds: 6,
    takes: tags.map((tag) => `${tag} ${line.text}`),
  };
});
