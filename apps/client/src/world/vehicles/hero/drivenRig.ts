/**
 * Whether the car being driven is on the street yet. Written by the car
 * itself (`StreetHeroCars`) and read by the drive, so that nobody climbs
 * into a car that has not come: he waits at the door. A plain record, read
 * and written inside `useFrame`.
 */
export const drivenRig = { shown: false };
