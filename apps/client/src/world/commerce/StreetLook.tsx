/**
 * Market Row's own light on a place that is walked as a room: the same sun
 * and its shadow, sky, sky light, air and grade, by the same clock and the
 * same weather, so stone and snow are the white they are on the Row. A room's
 * light is a warm one, bounced off a floor and four walls, and it turned the
 * snow here to cream. For places whose setting says `streetLit`.
 */

import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';
import { STREET_GLOW } from '@roomate/content';
import { useGameStore } from '../../game/store.ts';
import { RenderFoundation } from '../../render/foundation/RenderFoundation.tsx';
import { useGraphicsTier } from '../../render/graphicsTier.ts';
import { coldOfAir } from '../../scene/lighting/outdoorSun.ts';
import { skyAt } from '../../scene/lighting/timeOfDay.ts';
import { setPoolStrength } from '../../scene/props/materials.ts';
import { CityPost } from '../city/CityPost.tsx';
import { weatherToday } from '../weatherNow.ts';
import { lightHour } from '../winter/light.ts';
import { winterAsked } from '../winter/season.ts';
import { Winter } from '../winter/Winter.tsx';

/** How far ahead of the lens the shadows are kept sharp: about where he walks, metres. */
const AHEAD_M = 4.5;
const LOOKING = new Vector3();

export function StreetLook({ clock }: { readonly clock: number }): React.JSX.Element {
  const { tier, settings } = useGraphicsTier();
  const winter = winterAsked();
  const hour = lightHour(clock, winter);
  /* The day he arrives on, as the street takes it. */
  const [weather] = useState(() => weatherToday(useGameStore.getState().clock.day).id);
  const clear = weather === 'bright';
  const focusRef = useRef<[number, number, number]>([0, 0, 0]);
  useFrame(({ camera }) => {
    camera.getWorldDirection(LOOKING);
    const flat = Math.hypot(LOOKING.x, LOOKING.z) || 1;
    focusRef.current[0] = camera.position.x + (LOOKING.x / flat) * AHEAD_M;
    focusRef.current[2] = camera.position.z + (LOOKING.z / flat) * AHEAD_M;
  });
  /* The props' painted light is dimmed by the same sun. */
  const { sunIntensity } = skyAt(hour, [0, 0]);
  useEffect(() => setPoolStrength(sunIntensity), [sunIntensity]);
  return (
    <>
      <RenderFoundation
        district="downtown"
        hour={hour}
        cloud={clear ? 0 : 1}
        focusRef={focusRef}
        lampsGivenBack={winter ? 1 : STREET_GLOW.bare}
      />
      <CityPost settings={settings} hour={hour} tier={tier} winter={winter} clear={clear} />
      {winter ? <Winter sleet={weather === 'sleet'} clear={clear} cold={coldOfAir(hour)} /> : null}
    </>
  );
}
