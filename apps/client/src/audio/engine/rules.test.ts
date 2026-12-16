/**
 * The sound engine's rules: zones, beds, occlusion, distance and voices.
 *
 * Each block is one of SOUND.md's acceptance lines, or a mistake that has
 * already happened once: a timetable naming a sound the set does not have
 * (silence that typechecks), a bird at three in the morning, the street bed
 * missing from Fairlight Square, a phone asked to play two hundred voices.
 */

import { describe, expect, it } from 'vitest';
import {
  CROWD_DENSITY_BY_HOUR,
  BUILDING_SOUND,
  CLUB_SOUNDS,
  RAIL_ENGINES,
  RAIL_SOUND,
  EMITTER_CLASSES,
  HOME_BLOCK,
  HOME_FLOOR,
  HOME_UNIT,
  HOSPITAL,
  OCCLUSION,
  SEED_DISTRICT,
  SOUND_ZONE_IDS,
  SOUND_ZONES,
  SQUARE_PLACE,
  DEEP_END_PLACE,
  STREET_QUIET,
  VENUES,
  VEHICLE_KINDS,
  VEHICLE_SOUND,
  VOICE_CAPS,
  WEATHER_AUDIO,
} from '@roomate/content';
import { SOUND_IDS } from '../sounds.ts';
import {
  allocateVoices,
  bandLevel,
  bedGain,
  bedTargets,
  crowdShareAt,
  distanceGain,
  engineVoice,
  driveLevel,
  emitterScore,
  inScoringRange,
  loopOffset,
  openingWait,
  peopleShare,
  resolveZone,
  scattersNow,
  setAtBar,
  shapeScatterIn,
  stealFor,
  throughWalls,
  tierOf,
  weatherFromSky,
  windLevel,
  windowLevel,
  zoneLevels,
  zoneOf,
  type MixContext,
  type Vec3,
  type WeatherAudio,
} from './rules.ts';

const DRY: WeatherAudio = weatherFromSky('bright', 1);
const WET: WeatherAudio = weatherFromSky('rain', 0.44);

function at(
  hour: number,
  weather: WeatherAudio = DRY,
  inputs = new Map<string, number>(),
): MixContext {
  return { hour, weather, inputs };
}

function fixed(value: number): () => number {
  return () => value;
}

const ear = (x: number, z: number): Vec3 => ({ x, y: 0.85, z });

describe('the zone registry', () => {
  it('names only sounds the set can play', () => {
    const named = SOUND_ZONE_IDS.flatMap((id) => {
      const zone = SOUND_ZONES[id];
      return [
        ...zone.beds.map((bed) => bed.sound),
        ...zone.scatters.map((scatter) => scatter.sound),
        ...(zone.emitters ?? []).map((emitter) => emitter.sound),
        ...(zone.chime === undefined ? [] : [zone.chime]),
      ];
    });
    const unknown = named.filter((sound) => !(SOUND_IDS as readonly string[]).includes(sound));
    expect(unknown, `these are not sounds: ${unknown.join(', ')}`).toEqual([]);
  });

  it('keeps every scattered sound under the game, and never silent', () => {
    for (const id of SOUND_ZONE_IDS) {
      for (const scatter of SOUND_ZONES[id].scatters) {
        expect(scatter.gain[1], `${id}: ${scatter.sound} is loud`).toBeLessThanOrEqual(0.6);
        expect(scatter.gain[0], `${id}: ${scatter.sound} is silent`).toBeGreaterThan(0);
        expect(scatter.gap[0], `${id}: ${scatter.sound} machine-guns`).toBeGreaterThanOrEqual(5);
      }
    }
  });

  it('gives every zone a bed and some life, at any hour', () => {
    for (const id of SOUND_ZONE_IDS) {
      for (const hour of [0, 3, 6, 9, 12, 15, 18, 21, 23]) {
        const beds = [...bedTargets(SOUND_ZONES[id], at(hour)).values()].filter((g) => g > 0);
        expect(beds.length, `${id} has no bed at ${String(hour)}:00`).toBeGreaterThan(0);
        expect(
          scattersNow(SOUND_ZONES[id], at(hour)).length,
          `${id} is lifeless at ${String(hour)}:00`,
        ).toBeGreaterThan(0);
      }
    }
  });

  it('stands every interior in a district, with walls that let some of it in', () => {
    for (const id of SOUND_ZONE_IDS) {
      const zone = SOUND_ZONES[id];
      if (zone.kind !== 'interior') continue;
      expect(zone.outside, `${id} stands nowhere`).toBeDefined();
      expect(zone.insulation ?? -1).toBeGreaterThanOrEqual(0);
      expect(zone.insulation ?? 2).toBeLessThanOrEqual(1);
    }
  });
});

describe('music in play (D-S1)', () => {
  it('plays the calm bed from the radio at home, and nowhere else', () => {
    const radios = SOUND_ZONE_IDS.flatMap((id) =>
      (SOUND_ZONES[id].emitters ?? [])
        .filter((emitter) => emitter.sound === 'musicPlay')
        .map((emitter) => ({ id, emitter })),
    );
    expect(radios.map((radio) => radio.id)).toEqual(['flat-3b']);
    expect(radios[0]?.emitter.bus).toBe('music');
    expect(radios[0]?.emitter.loop).toBe(true);
  });
});

describe('which zone the ear is in', () => {
  it('knows the flat, the stairwell, the Row, the square, the Mend and a shop', () => {
    expect(zoneOf(HOME_UNIT)).toBe('flat-3b');
    expect(zoneOf(HOME_FLOOR)).toBe('number-14');
    expect(zoneOf(SEED_DISTRICT)).toBe('market-row');
    expect(zoneOf(SQUARE_PLACE)).toBe('market-row-side');
    expect(zoneOf(HOME_BLOCK)).toBe('market-row-side');
    expect(zoneOf(HOSPITAL)).toBe('the-mend');
    const venue = VENUES.find((entry) => entry.place !== HOSPITAL);
    if (venue) expect(zoneOf(venue.place)).toBe('venue');
  });

  it('puts the ear in the club inside the Deep End, where its set is the full mix', () => {
    expect(zoneOf(DEEP_END_PLACE)).toBe('deep-end');
  });

  it('lets a running story move the ear, and a scene name a sub-zone over both', () => {
    expect(resolveZone(HOME_UNIT, null, null)).toBe('flat-3b');
    expect(resolveZone(HOME_UNIT, 'market', null)).toBe('market-row');
    expect(resolveZone(HOME_UNIT, 'market', 'the-mend')).toBe('the-mend');
  });
});

describe('the street bed', () => {
  it('plays in Fairlight Square, not only on the Row itself', () => {
    // It used to play only when the place id was exactly Market Row. By day
    // the square has the street bed; at night it has the night's own.
    const square = SOUND_ZONES[zoneOf(SQUARE_PLACE)];
    expect(bedTargets(square, at(12)).get('toneStreet') ?? 0).toBeGreaterThan(0);
    expect(bedTargets(square, at(3)).get('toneNightCity') ?? 0).toBeGreaterThan(0);
  });

  it('reads the same curve the crowd is drawn from, across the turn of the hour', () => {
    for (let hour = 0; hour < 24; hour += 1) {
      expect(crowdShareAt(hour)).toBeCloseTo(CROWD_DENSITY_BY_HOUR[hour] ?? 0, 6);
    }
    expect(Math.abs(crowdShareAt(11.999) - crowdShareAt(12))).toBeLessThan(0.01);
    expect(crowdShareAt(-1)).toBeCloseTo(crowdShareAt(23), 6);
  });

  it('never goes silent and never clips, and is quieter in the rain', () => {
    for (let hour = 0; hour < 24; hour += 0.5) {
      const dry = driveLevel('crowd', at(hour));
      expect(dry).toBeGreaterThanOrEqual(STREET_QUIET);
      expect(dry).toBeLessThanOrEqual(1);
      expect(driveLevel('crowd', at(hour, WET))).toBeLessThanOrEqual(dry);
    }
    expect(driveLevel('crowd', at(13))).toBeGreaterThan(driveLevel('crowd', at(4)));
  });

  it('lets the stalls fall away harder than the traffic', () => {
    expect(driveLevel('stalls', at(3))).toBeLessThan(0.05);
    expect(driveLevel('stalls', at(12))).toBeGreaterThan(0.5);
    const share = crowdShareAt(12);
    expect(driveLevel('stalls', at(12))).toBeCloseTo(share * share, 6);
  });
});

describe('time and weather layers', () => {
  const row = SOUND_ZONES['market-row'];

  it('gives Market Row four different mixes: noon and 3 a.m., dry and wet', () => {
    const mixes = [at(12), at(3), at(12, WET), at(3, WET)].map((context) =>
      [...bedTargets(row, context).entries()].map(([s, g]) => `${s}:${g.toFixed(3)}`).join(','),
    );
    expect(new Set(mixes).size).toBe(4);
  });

  it('puts birds in the morning and crickets at night, never the reverse', () => {
    expect(bedTargets(row, at(7)).get('toneBirdsong') ?? 0).toBeGreaterThan(0);
    expect(bedTargets(row, at(2)).get('toneBirdsong') ?? 0).toBe(0);
    expect(bedTargets(row, at(2)).get('toneCrickets') ?? 0).toBeGreaterThan(0);
    expect(bedTargets(row, at(12)).get('toneCrickets') ?? 0).toBe(0);
    const side = SOUND_ZONES['market-row-side'];
    expect(scattersNow(side, at(7)).map((s) => s.sound)).toContain('bird1');
    expect(scattersNow(side, at(2)).map((s) => s.sound)).not.toContain('bird1');
  });

  it('plays rain only when it rains, and on the glass indoors', () => {
    expect(bedTargets(row, at(12)).get('toneRain') ?? 0).toBe(0);
    expect(bedTargets(row, at(12, WET)).get('toneRain') ?? 0).toBeGreaterThan(0.5);
    expect(driveLevel('rain', at(3, WET))).toBeLessThan(driveLevel('rain', at(12, WET)));
    const flat = SOUND_ZONES['flat-3b'];
    expect(bedTargets(flat, at(22, WET)).get('toneRainGlass') ?? 0).toBeGreaterThan(0);
    expect(bedTargets(flat, at(22)).get('toneRainGlass') ?? 0).toBe(0);
  });

  it('hears sleet as rain softened by the hush of snow, on the street and on the glass', () => {
    const sleet = weatherFromSky('sleet', 0.5);
    const out = bedTargets(row, at(12, sleet));
    expect(out.get('toneSnowHush') ?? 0).toBeGreaterThan(0);
    expect(out.get('toneRain') ?? 0).toBeGreaterThan(0);
    expect(out.get('toneRain') ?? 0).toBeLessThan(
      bedTargets(row, at(12, WET)).get('toneRain') ?? 0,
    );
    expect(bedTargets(row, at(12, WET)).get('toneSnowHush') ?? 0).toBe(0);
    expect(bedTargets(row, at(12)).get('toneSnowHush') ?? 0).toBe(0);
    const flat = SOUND_ZONES['flat-3b'];
    expect(bedTargets(flat, at(22, sleet)).get('toneRainGlass') ?? 0).toBeGreaterThan(0);
  });

  it('does not call the stalls while the market is shut', () => {
    expect(scattersNow(row, at(3)).map((s) => s.sound)).not.toContain('stallCall1');
  });

  it('turns wind into a level, still to gale', () => {
    expect(windLevel({ ...DRY, windMps: WEATHER_AUDIO.windCalmMps })).toBe(0);
    expect(windLevel({ ...DRY, windMps: 40 })).toBe(1);
    expect(windLevel({ ...DRY, windMps: 7 })).toBeGreaterThan(0);
  });
});

describe('the flat, room by room', () => {
  const flat = SOUND_ZONES['flat-3b'];

  it('plays the room tone until a scene says where the raccoon is', () => {
    const beds = bedTargets(flat, at(12));
    expect(beds.get('toneRoom')).toBe(1);
    expect(beds.get('toneKitchen')).toBe(0);
  });

  it('follows the weights it is handed', () => {
    const inputs = new Map([
      ['room.toneRoom', 0.25],
      ['room.toneKitchen', 0.75],
    ]);
    const beds = bedTargets(flat, at(12, DRY, inputs));
    expect(beds.get('toneRoom')).toBeCloseTo(0.25, 6);
    expect(beds.get('toneKitchen')).toBeCloseTo(0.75, 6);
  });
});

describe('occlusion', () => {
  it('lets the street into Flat 3B through the walls, low-passed', () => {
    const levels = zoneLevels('flat-3b', ear(1, 1));
    expect(levels.map((level) => level.zone)).toEqual(['flat-3b', 'market-row']);
    const street = levels[1];
    expect(street?.gain).toBeCloseTo(SOUND_ZONES['flat-3b'].insulation ?? 0, 6);
    expect(street?.lowpassHz).toBe(OCCLUSION.wall.lowpassHz);
  });

  it('opens the street on the balcony', () => {
    const street = zoneLevels('flat-3b', ear(8.2, 7.5))[1];
    expect(street?.gain).toBeCloseTo(OCCLUSION.openDoor.gain, 6);
    expect(street?.lowpassHz).toBeCloseTo(OCCLUSION.openDoor.lowpassHz, 0);
  });

  it('opens gradually toward a portal, never past it, never louder than open', () => {
    const portal = {
      to: 'market-row' as const,
      kind: 'window' as const,
      open: true,
      x: [0, 1] as const,
      z: [0, 1] as const,
    };
    let last = 0;
    for (const distance of [6, 4, 3, 2, 1, 0]) {
      const heard = throughWalls(0.1, 'market-row', ear(1 + distance, 0.5), [portal]);
      expect(heard.gain).toBeGreaterThanOrEqual(last);
      expect(heard.gain).toBeLessThanOrEqual(OCCLUSION.window.gain);
      last = heard.gain;
    }
    expect(last).toBeCloseTo(OCCLUSION.window.gain, 6);
  });

  it('treats a shut door as a closed door', () => {
    const portal = {
      to: 'market-row' as const,
      kind: 'openDoor' as const,
      open: false,
      x: [0, 1] as const,
      z: [0, 1] as const,
    };
    const heard = throughWalls(0.1, 'market-row', ear(0.5, 0.5), [portal]);
    expect(heard.gain).toBeCloseTo(OCCLUSION.closedDoor.gain, 6);
  });

  it('plays only one zone out of doors', () => {
    expect(zoneLevels('market-row', ear(0, 0))).toHaveLength(1);
  });
});

describe('distance', () => {
  it('is full inside the reference distance and silent past the class maximum', () => {
    for (const cls of ['tiny', 'small', 'medium', 'large', 'huge', 'area'] as const) {
      const { ref, max } = EMITTER_CLASSES[cls];
      expect(distanceGain(cls, 0)).toBe(1);
      expect(distanceGain(cls, ref)).toBe(1);
      expect(distanceGain(cls, max + 0.01)).toBe(0);
      expect(distanceGain(cls, ref * 2)).toBeLessThan(1);
    }
  });

  it('falls off as the Web Audio inverse model does, so the score is what is heard', () => {
    const { ref, rolloff } = EMITTER_CLASSES.medium;
    expect(distanceGain('medium', 10)).toBeCloseTo(ref / (ref + rolloff * (10 - ref)), 9);
  });

  it('scores a huge emitter from further than a tiny one', () => {
    expect(inScoringRange('tiny', 40)).toBe(false);
    expect(inScoringRange('huge', 400)).toBe(true);
  });
});

describe('the voice cap', () => {
  it('keeps two hundred emitters on a street inside the phone cap', () => {
    const candidates = Array.from({ length: 200 }, (_, id) => ({
      id,
      score: emitterScore('medium', (id % 40) + 1, 0.5),
      voiced: false,
    }));
    const cap = VOICE_CAPS.world;
    const voiced = allocateVoices(candidates, Math.min(cap, VOICE_CAPS.total.phone));
    expect(voiced.size).toBeLessThanOrEqual(VOICE_CAPS.total.phone);
    // The nearest win: every voiced emitter beats every virtual one.
    const voicedScores = candidates.filter((c) => voiced.has(c.id)).map((c) => c.score);
    const virtualScores = candidates.filter((c) => !voiced.has(c.id)).map((c) => c.score);
    expect(Math.min(...voicedScores)).toBeGreaterThanOrEqual(Math.max(...virtualScores));
  });

  it('never gives a voice to an emitter nobody can hear', () => {
    expect(allocateVoices([{ id: 1, score: 0, voiced: false }], 10).size).toBe(0);
  });

  it('lets a playing voice keep its place against a near tie, so voices do not flap', () => {
    const voiced = allocateVoices(
      [
        { id: 1, score: 1, voiced: true },
        { id: 2, score: 1.05, voiced: false },
      ],
      1,
    );
    expect([...voiced]).toEqual([1]);
    const beaten = allocateVoices(
      [
        { id: 1, score: 1, voiced: true },
        { id: 2, score: 2, voiced: false },
      ],
      1,
    );
    expect([...beaten]).toEqual([2]);
  });

  it('takes a free voice, steals the weakest, or drops a quiet one-shot', () => {
    expect(stealFor(1, [{ id: 1, score: 5 }], 2)).toEqual({ kind: 'free' });
    const playing = [
      { id: 1, score: 5 },
      { id: 2, score: 0.2 },
    ];
    expect(stealFor(1, playing, 2)).toEqual({ kind: 'steal', victim: 2 });
    expect(stealFor(0.1, playing, 2)).toEqual({ kind: 'drop' });
  });

  it('resumes a loop in phase after it was virtual', () => {
    expect(loopOffset(10, 25, 4)).toBeCloseTo(3, 9);
    expect(loopOffset(10, 5, 4)).toBe(0);
    expect(loopOffset(0, 10, 0)).toBe(0);
  });

  it('picks a tier from the screen and the pointer', () => {
    expect(tierOf(844, 390, true)).toBe('phone');
    expect(tierOf(1180, 820, true)).toBe('tablet');
    expect(tierOf(1440, 900, false)).toBe('desktop');
  });
});

describe('one scattered event', () => {
  const scatter = SOUND_ZONES['market-row-side'].scatters[0];

  it('lands inside its own ranges, at either end of the draw', () => {
    expect(scatter).toBeDefined();
    if (!scatter) return;
    for (const draw of [0, 0.5, 1]) {
      const shape = shapeScatterIn(scatter, DRY, fixed(draw));
      expect(shape.gain).toBeGreaterThanOrEqual(scatter.gain[0]);
      expect(shape.gain).toBeLessThanOrEqual(scatter.gain[1]);
      expect(shape.rate).toBeGreaterThanOrEqual(scatter.rate[0]);
      expect(shape.rate).toBeLessThanOrEqual(scatter.rate[1]);
      expect(shape.wait).toBeGreaterThanOrEqual(scatter.gap[0]);
      expect(shape.wait).toBeLessThanOrEqual(scatter.gap[1]);
      expect(Math.abs(shape.pan)).toBeLessThanOrEqual(0.6);
    }
  });

  it('comes sooner the first time, so arriving somewhere is not silent', () => {
    if (!scatter) return;
    expect(openingWait(scatter.gap, fixed(1))).toBeLessThan(scatter.gap[1]);
  });

  it('gusts louder and more often as the wind rises', () => {
    const gust = SOUND_ZONES['market-row-side'].scatters.find((s) => s.sound === 'windGust');
    expect(gust?.drive).toBe('wind');
    if (!gust) return;
    const still = shapeScatterIn(gust, { ...DRY, windMps: 0 }, fixed(0.5));
    const gale = shapeScatterIn(gust, { ...DRY, windMps: 20 }, fixed(0.5));
    expect(gale.gain).toBeGreaterThan(still.gain);
    expect(gale.wait).toBeLessThan(still.wait);
  });
});

describe('the night has its own beds', () => {
  it('hands the street from the day bed to the night bed, not the same bed turned down', () => {
    for (const id of ['market-row', 'market-row-side', 'lampside'] as const) {
      const zone = SOUND_ZONES[id];
      const night = bedTargets(zone, at(2));
      const day = bedTargets(zone, at(13));
      expect(night.get('toneStreet') ?? 0, `${id} plays the day bed at 2:00`).toBe(0);
      expect(night.get('toneNightCity') ?? 0, `${id} has no night bed`).toBeGreaterThan(0);
      expect(day.get('toneNightCity') ?? 0, `${id} plays the night bed at 13:00`).toBe(0);
    }
  });

  it('gives each district a night of its own', () => {
    const nights = (['market-row', 'market-row-side', 'lampside'] as const).map((id) =>
      [...bedTargets(SOUND_ZONES[id], at(1)).entries()]
        .filter(([, gain]) => gain > 0)
        .map(([sound, gain]) => `${sound}:${gain.toFixed(2)}`)
        .join(','),
    );
    expect(new Set(nights).size).toBe(3);
  });

  it('cross-fades a time layer across its edges instead of switching on the hour', () => {
    expect(windowLevel([21, 6], 21, 0.5)).toBe(0);
    expect(windowLevel([21, 6], 21.25, 0.5)).toBeCloseTo(0.5, 6);
    expect(windowLevel([21, 6], 23, 0.5)).toBe(1);
    expect(windowLevel([21, 6], 5.75, 0.5)).toBeCloseTo(0.5, 6);
    expect(windowLevel([21, 6], 12, 0.5)).toBe(0);
    expect(windowLevel([0, 24], 12, 0.5)).toBe(1);
  });

  it('never leaves a district without a bed through the small hours and the dawn', () => {
    for (const id of ['market-row', 'market-row-side', 'lampside'] as const) {
      for (let hour = 0; hour < 24; hour += 0.25) {
        const loudest = Math.max(...bedTargets(SOUND_ZONES[id], at(hour)).values());
        expect(loudest, `${id} is silent at ${String(hour)}`).toBeGreaterThan(0.2);
      }
    }
  });
});

describe('club music', () => {
  it('plays every stem the set names, from files the set has', () => {
    for (const club of CLUB_SOUNDS) {
      for (const sound of Object.values(club.stems)) {
        expect((SOUND_IDS as readonly string[]).includes(sound), sound).toBe(true);
      }
      expect((SOUND_IDS as readonly string[]).includes(club.cheer)).toBe(true);
    }
  });

  it('gives two clubs two tempos, so they never play in time', () => {
    const tempos = CLUB_SOUNDS.map((club) => club.tempo);
    expect(new Set(tempos).size).toBe(tempos.length);
  });

  it('switches stems on the bar, cycles the set, and cheers when the drums come back', () => {
    const deep = CLUB_SOUNDS.find((club) => club.zone === 'deep-end');
    expect(deep).toBeDefined();
    if (!deep) return;
    const total = deep.set.reduce((sum, section) => sum + section.bars, 0);
    expect(setAtBar(deep.set, 0).stems.has('top')).toBe(false);
    expect(setAtBar(deep.set, 8).stems.has('top')).toBe(true);
    expect(setAtBar(deep.set, 16).stems.has('drums')).toBe(false);
    expect(setAtBar(deep.set, 24).cheer).toBe(true);
    expect(setAtBar(deep.set, 25).cheer).toBe(false);
    expect(setAtBar(deep.set, 24 + total).cheer).toBe(true);
  });

  it('is the bass through the walls on the street, and opens at the door', () => {
    for (const club of CLUB_SOUNDS) {
      const door = {
        to: club.zone,
        kind: 'openDoor' as const,
        open: true,
        x: [0, 2] as const,
        z: [0, 0.3] as const,
      };
      const far = throughWalls(club.insulation, club.zone, ear(1, 20), [door]);
      const at = throughWalls(club.insulation, club.zone, ear(1, 0.1), [door]);
      expect(far.lowpassHz).toBe(OCCLUSION.wall.lowpassHz);
      expect(far.gain).toBeCloseTo(club.insulation, 6);
      expect(at.lowpassHz).toBeGreaterThan(5_000);
      expect(at.gain).toBeGreaterThan(far.gain);
    }
  });
});

describe('buildings that go up', () => {
  it('gives every multi-storey place an atrium bed and some life, day and night', () => {
    for (const id of ['mall-atrium', 'tower-lobby', 'hotel-lobby'] as const) {
      for (const hour of [3, 13, 23]) {
        expect(bedTargets(SOUND_ZONES[id], at(hour)).get('toneAtrium') ?? 0).toBeGreaterThan(0);
      }
      expect(SOUND_ZONES[id].scatters.map((s) => s.sound)).toContain('liftDing');
    }
  });

  it('is quieter in a mall at night than by day', () => {
    const mall = SOUND_ZONES['mall-atrium'];
    expect(bedTargets(mall, at(3)).get('toneAtrium') ?? 0).toBeLessThan(
      bedTargets(mall, at(13)).get('toneAtrium') ?? 0,
    );
  });

  it('names real sounds for escalators and lifts', () => {
    for (const part of Object.values(BUILDING_SOUND)) {
      expect((SOUND_IDS as readonly string[]).includes(part.sound), part.sound).toBe(true);
    }
  });
});

describe('a neat street sounds calm', () => {
  const row = SOUND_ZONES['market-row'];
  const withPeople = (count: number) => ({ ...at(12), people: peopleShare(count) });

  it('drives the walla from the people near the ear, not a fixed busy bed', () => {
    const few = bedTargets(row, withPeople(3)).get('toneMarket') ?? 0;
    const full = bedTargets(row, withPeople(20)).get('toneMarket') ?? 0;
    expect(few).toBeLessThan(0.05);
    expect(full).toBeCloseTo(0.6, 6);
    expect(few).toBeLessThan(bedTargets(row, at(12)).get('toneMarket') ?? 0);
  });

  it('stops other feet and stall calls when nobody is about', () => {
    const empty = scattersNow(row, withPeople(0)).map((s) => s.sound);
    expect(empty).not.toContain('stallCall1');
    expect(scattersNow(row, withPeople(8)).map((s) => s.sound)).toContain('stallCall1');
  });

  it('spaces voices out and quietens them on a quiet street', () => {
    const call = row.scatters.find((s) => s.sound === 'stallCall1');
    expect(call?.drive).toBe('people');
    if (!call) return;
    const quiet = shapeScatterIn(call, DRY, fixed(0.5), peopleShare(2));
    const busy = shapeScatterIn(call, DRY, fixed(0.5), peopleShare(20));
    expect(quiet.gain).toBeLessThan(busy.gain);
    expect(quiet.wait).toBeGreaterThan(busy.wait);
  });
});

describe('vehicle engines', () => {
  it('gives every kind of vehicle an engine the set can play', () => {
    for (const kind of VEHICLE_KINDS) {
      const engine = VEHICLE_SOUND[kind.id];
      expect((SOUND_IDS as readonly string[]).includes(engine.sound), kind.id).toBe(true);
      expect(engine.topRate).toBeGreaterThan(engine.idleRate);
    }
  });

  it('revs with speed, and harder pulling away than coasting', () => {
    const car = VEHICLE_SOUND.sedan;
    const idle = engineVoice(car, 0, 0);
    const cruise = engineVoice(car, 10, 0.2);
    const pulling = engineVoice(car, 10, 1);
    expect(idle.rate).toBeCloseTo(car.idleRate, 6);
    expect(cruise.rate).toBeGreaterThan(idle.rate);
    expect(pulling.rate).toBeGreaterThan(cruise.rate);
    expect(pulling.gain).toBeGreaterThan(cruise.gain);
    expect(engineVoice(car, 40, 1).rate).toBeLessThanOrEqual(car.topRate);
  });

  it('keeps a parked bicycle silent and a diesel ticking over', () => {
    expect(engineVoice(VEHICLE_SOUND.bicycle, 0, 0).gain).toBe(0);
    expect(engineVoice(VEHICLE_SOUND.coach, 0, 0).gain).toBeGreaterThan(0);
  });

  it('sounds a van lower than a scooter at the same speed', () => {
    expect(VEHICLE_SOUND.van.sound).not.toBe(VEHICLE_SOUND.scooter.sound);
    expect(VEHICLE_SOUND.van.idleRate * 22).toBeLessThan(VEHICLE_SOUND.scooter.idleRate * 45);
  });
});

describe('wind and walla', () => {
  it('blows only when there is wind, and hands a breeze over to a gale', () => {
    const row = SOUND_ZONES['market-row'];
    const still = bedTargets(row, at(13, { ...DRY, windMps: 1 }));
    expect(still.get('windLight') ?? 0).toBe(0);
    const breeze = bedTargets(row, at(13, { ...DRY, windMps: 6 }));
    const gale = bedTargets(row, at(13, { ...DRY, windMps: 16 }));
    expect(breeze.get('windLight') ?? 0).toBeGreaterThan(0);
    expect(breeze.get('windStrong') ?? 0).toBe(0);
    expect(gale.get('windStrong') ?? 0).toBeGreaterThan(0);
    expect(gale.get('windLight') ?? 0).toBe(0);
  });

  it('picks the walla density from the people near the ear, silent with nobody', () => {
    const row = SOUND_ZONES['market-row'];
    const loudest = (count: number): string => {
      const beds = [...bedTargets(row, { ...at(13), people: peopleShare(count) }).entries()]
        .filter(([sound, gain]) => sound.startsWith('wallaOut') && gain > 0)
        .sort((a, b) => b[1] - a[1]);
      return beds[0]?.[0] ?? 'none';
    };
    expect(loudest(0)).toBe('none');
    expect(loudest(3)).toBe('wallaOutSparse');
    expect(loudest(10)).toBe('wallaOutBusy');
    expect(loudest(20)).toBe('wallaOutPacked');
  });

  it('uses the indoor recordings indoors and the outdoor ones out of doors', () => {
    const sounds = (id: 'mall-atrium' | 'market-row') => SOUND_ZONES[id].beds.map((b) => b.sound);
    expect(sounds('mall-atrium')).toContain('wallaInBusy');
    expect(sounds('mall-atrium')).not.toContain('wallaOutBusy');
    expect(sounds('market-row')).toContain('wallaOutBusy');
  });
});

describe('stations', () => {
  it('gives the hall and the platform their own beds and life, with a PA chime', () => {
    for (const id of ['station-concourse', 'station-platform'] as const) {
      const zone = SOUND_ZONES[id];
      expect(zone.chime).toBeDefined();
      for (const hour of [3, 8, 13, 22]) {
        expect([...bedTargets(zone, at(hour)).values()].some((gain) => gain > 0)).toBe(true);
      }
    }
    const hall = bedTargets(SOUND_ZONES['station-concourse'], at(13));
    const platform = bedTargets(SOUND_ZONES['station-platform'], at(13));
    expect(hall.get('toneAtrium') ?? 0).toBeGreaterThan(0);
    expect(platform.get('windLight') ?? 0).toBeGreaterThan(0);
  });
});

describe('the Tailway', () => {
  it('names only sounds the set has, for every train moment and engine', () => {
    for (const sound of [
      ...Object.values(RAIL_SOUND),
      ...Object.values(RAIL_ENGINES).map((e) => e.sound),
    ]) {
      expect((SOUND_IDS as readonly string[]).includes(sound), sound).toBe(true);
    }
  });

  it('rolls faster with speed, and the Glide never sounds like wheels', () => {
    const slow = engineVoice(RAIL_ENGINES.train, 5, 0.3);
    const fast = engineVoice(RAIL_ENGINES.train, 22, 0.3);
    expect(fast.rate).toBeGreaterThan(slow.rate);
    expect(RAIL_ENGINES.glide.sound).not.toBe(RAIL_ENGINES.train.sound);
  });

  it('follows the speed of the train inside the carriage', () => {
    const cabin = SOUND_ZONES['train-cabin'];
    const still = bedTargets(cabin, { ...at(12), inputs: new Map([['train.speed', 0]]) });
    const moving = bedTargets(cabin, { ...at(12), inputs: new Map([['train.speed', 1]]) });
    expect(still.get('trainRun') ?? 0).toBe(0);
    expect(moving.get('trainRun') ?? 0).toBeGreaterThan(0);
    expect(still.get('trainCabin') ?? 0).toBeGreaterThan(0);
  });
});

describe('wind bands', () => {
  it('cross-fades a light-wind bed into a strong-wind bed as the wind rises', () => {
    const light = {
      sound: 'windLight' as const,
      gain: 1,
      drive: 'wind' as const,
      windBand: [0, 9] as const,
    };
    const strong = {
      sound: 'windLight' as const,
      gain: 1,
      drive: 'wind' as const,
      windBand: [7, 40] as const,
    };
    const breeze = at(13, { ...DRY, windMps: 5 });
    const gale = at(13, { ...DRY, windMps: 15 });
    expect(bedGain(light, breeze)).toBeGreaterThan(0);
    expect(bedGain(strong, breeze)).toBe(0);
    expect(bedGain(light, gale)).toBe(0);
    expect(bedGain(strong, gale)).toBeGreaterThan(0);
    const between = at(13, { ...DRY, windMps: 8 });
    expect(bedGain(light, between)).toBeGreaterThan(0);
    expect(bedGain(strong, between)).toBeGreaterThan(0);
  });

  it('is full inside the band and fades at its edges', () => {
    expect(bandLevel(5, [2, 9], 2)).toBe(1);
    expect(bandLevel(3, [2, 9], 2)).toBeCloseTo(0.5, 6);
    expect(bandLevel(1, [0, 9], 2)).toBe(1);
    expect(bandLevel(10, [2, 9], 2)).toBe(0);
  });
});
