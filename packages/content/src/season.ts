/**
 * The season the home city is dressed for, in one place.
 *
 * Lane A owns the city's seasons; until the calendar decides it, this build
 * is winter: snow on Market Row, so the flight home from the coast lands in
 * the cold (coordinator, 15 December 2026). Development builds can still
 * ask for the other with `?season=`. Gull Point stays a mild southern beach
 * whatever the city's season: it is somewhere else.
 */

export type Season = 'winter' | 'summer';

export const SEASON: Season = 'winter';
