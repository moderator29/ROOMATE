/**
 * Pitch film 2's shot clock, in milliseconds from the shot's start: set by
 * the film (`FilmTwo`), read by anything on the stage whose own clock must
 * run with the shot rather than with the page (the station's timetable, so
 * the train is in at the platform when the door gag plays). Kept apart from
 * the film's code so reading it does not pull the film into a bundle.
 */
export const SHOT_CLOCK = { current: 0 };
