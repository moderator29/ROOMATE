/**
 * Puts the walking guide in the game: the small map in the HUD's corner while
 * there is a way to follow, and at no other time.
 *
 * Drawn nowhere itself. It lends the maps the player's place, turns a dropped
 * pin into a way, and fills the HUD's `map` and `drive-map` slots for as long
 * as a way is set in a place the guide knows. The HUD owns where they stand.
 */

import { useEffect } from 'react';
import { registerHudSlot } from '../hud/hudSlots.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { guideArea } from './areas.ts';
import { DriveMap, SlotMap } from './MiniMap.tsx';
import { useGuidePose, type GuidePoseRef } from './guidePose.ts';
import { useGuide } from './guideStore.ts';
import { useGuidePin } from './useGuideFollower.ts';

export function GuideCorner({ motion }: { readonly motion: GuidePoseRef }): null {
  useGuidePose(motion);
  useGuidePin();
  const place = usePlace((s) => s.place);
  const asked = useGuide((s) => s.target !== null);
  const shown = asked && guideArea(place) !== null;
  useEffect(() => {
    if (!shown) return;
    const back = [registerHudSlot('map', SlotMap), registerHudSlot('drive-map', DriveMap)];
    return () => {
      for (const take of back) take();
    };
  }, [shown]);
  return null;
}
