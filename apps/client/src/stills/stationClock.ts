/**
 * The station's clock while the photographer has it: seconds of the shot
 * since the minute the page was asked for, or null for the station's own
 * time. Kept apart from the stage's code, so reading it pulls in nothing.
 */
export const STATION_CLOCK: { seconds: number | null } = { seconds: null };
