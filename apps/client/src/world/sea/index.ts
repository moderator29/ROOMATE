/**
 * The sea, the sky and the shore (Lane 38). What a coastal place mounts:
 * `SeaSky` for the whole seaside in one element, or the pieces alone.
 * See `docs/design/coast/SEA-SKY.md`.
 */

export { SeaSky, type SeaSkyProps } from './SeaSky.tsx';
export { SkyDome, type SkyDomeProps } from './SkyDome.tsx';
export { Ocean, type OceanProps } from './Ocean.tsx';
export { Beach, type BeachProps } from './Beach.tsx';
export { Horizon, type HorizonProps } from './Horizon.tsx';
export { CoastLight, type CoastLightProps } from './CoastLight.tsx';
export { SeaEnvironment, type SeaEnvironmentProps } from './SeaEnvironment.tsx';
export { Seawall, type SeawallProps } from './Seawall.tsx';
export { seaSkyAt, swashPhase, swashReachAt, type SeaSkyState } from './seaSkyState.ts';
export { shoreDistance, sandHeight, type Shore } from './shoreGlsl.ts';
