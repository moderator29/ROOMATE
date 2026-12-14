/**
 * The clubs' music: four stems per venue and how a set is arranged from them
 * (SOUND.md §10, Lane 13's venues in `nightlife/venues.ts`).
 *
 * A set is a cycle of sections, each naming the stems that play in it. The
 * engine switches stems on the bar, so an eight-bar loop plays as a set
 * that builds, breaks and drops for minutes. Every club has its own tempo,
 * so two clubs on one street never lock into one beat. All stems are ours
 * (`tools/audio/club-stems.ts`), logged in `ASSETS.csv`.
 */

import type { AudioLevelName } from '../audio.js';
import { DEEP_END, THIN_AIR } from '../nightlife/venues.js';
import type { SoundZoneId } from './zones.js';

export type StemRole = 'drums' | 'bass' | 'chords' | 'top';

export interface SetSection {
  readonly bars: number;
  readonly stems: readonly StemRole[];
  /** The crowd cheers on the first bar: the drums coming back. */
  readonly cheer?: boolean;
}

export interface ClubSound {
  readonly venue: string;
  /** The zone inside the club, where the music is the full mix. */
  readonly zone: SoundZoneId;
  readonly tempo: number;
  /** Bars in one loop of every stem. */
  readonly loopBars: number;
  readonly stems: Readonly<Record<StemRole, AudioLevelName>>;
  /** One cycle of the set; it repeats. */
  readonly set: readonly SetSection[];
  readonly cheer: AudioLevelName;
  /**
   * How much of the music gets through the club's walls to the street: low,
   * and low-passed, so outside it is the bass through the walls.
   */
  readonly insulation: number;
}

export const CLUB_SOUNDS: readonly ClubSound[] = [
  {
    venue: DEEP_END,
    zone: 'deep-end',
    tempo: 124,
    loopBars: 8,
    stems: {
      drums: 'clubDeepDrums',
      bass: 'clubDeepBass',
      chords: 'clubDeepChords',
      top: 'clubDeepTop',
    },
    set: [
      { bars: 8, stems: ['drums', 'bass', 'chords'] },
      { bars: 8, stems: ['drums', 'bass', 'chords', 'top'] },
      { bars: 4, stems: ['chords', 'top'] },
      { bars: 4, stems: ['bass', 'chords', 'top'] },
      { bars: 8, stems: ['drums', 'bass', 'chords', 'top'], cheer: true },
    ],
    cheer: 'applause',
    insulation: 0.08,
  },
  {
    venue: THIN_AIR,
    zone: 'thin-air',
    tempo: 96,
    loopBars: 8,
    stems: {
      drums: 'clubAirDrums',
      bass: 'clubAirBass',
      chords: 'clubAirChords',
      top: 'clubAirTop',
    },
    set: [
      { bars: 8, stems: ['bass', 'chords'] },
      { bars: 8, stems: ['drums', 'bass', 'chords'] },
      { bars: 8, stems: ['drums', 'bass', 'chords', 'top'] },
      { bars: 4, stems: ['chords', 'top'] },
      { bars: 4, stems: ['drums', 'bass', 'chords', 'top'] },
    ],
    cheer: 'applause',
    // A rooftop: open to the sky, so the street hears more of it.
    insulation: 0.25,
  },
];
