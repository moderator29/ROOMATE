/**
 * Flat 3B, or with `home=` one of the friends' homes (`HOMES`), dressed and lit by the
 * game for an hour of the day, with a director's camera and nobody in it
 * until the still asks for them. `clear=mug-coffee` puts things away first,
 * so a picture is taken without them and never touched up after.
 */

import { useEffect, useMemo } from 'react';
import {
  DAY_HOME,
  DEAD_OF_NIGHT_HOME,
  DUPLEX_GROUND,
  FLAT_3B,
  GLASSHOUSE,
  GLASSHOUSE_PLACE,
  type InteriorDef,
  LANDLORD_HOME,
  NIGHT_HOME,
  NUMBER_4_GROUND,
  TERN_12A,
  TERN_HOUSE_12A,
} from '@roomate/content';
import { setDoorOpen } from '../game/doorSwing.ts';
import { HouseScene } from '../scene/HouseScene.tsx';
import { lampsOn } from '../world/visits/lampsOn.ts';
import { ContainerContents } from '../scene/things/ContainerContents.tsx';

const STOCK = ['yoghurt-pot', 'fresh-milk', 'eggs-dozen', 'block-cheese', 'orange-fizz'];

interface FriendsHome {
  readonly place: string;
  readonly interior: InteriorDef;
}

const HOMES: Readonly<Record<string, FriendsHome>> = {
  glasshouse: { place: GLASSHOUSE_PLACE, interior: GLASSHOUSE },
  'number-4': { place: NUMBER_4_GROUND, interior: DUPLEX_GROUND },
  'number-9': {
    place: 'mainland/riverside/larkhill/fern-close/number-9',
    interior: LANDLORD_HOME,
  },
  '12a': { place: TERN_12A, interior: TERN_HOUSE_12A },
};

export function FlatSet({ query }: { readonly query: URLSearchParams }): React.JSX.Element {
  const hour = Number(query.get('hour') ?? '20');
  const friends = HOMES[query.get('home') ?? ''];
  const asked = friends?.interior ?? FLAT_3B;
  const cleared = query.get('clear') ?? '';
  const home = useMemo(() => {
    const away = cleared.split(',');
    return { ...asked, objects: asked.objects.filter((one) => !away.includes(one.id)) };
  }, [asked, cleared]);
  const open = query.get('fridge') === '1';
  useEffect(() => {
    setDoorOpen('fridge', open ? 1 : 0);
  }, [open]);
  const night = hour < 6 || hour >= 18;
  const flat = hour >= 1 && hour < 5 ? DEAD_OF_NIGHT_HOME : night ? NIGHT_HOME : DAY_HOME;
  /* A friend's home has its own lamps, the same ones the game lights. */
  const look =
    friends === undefined
      ? flat
      : (lampsOn(friends.place, friends.interior, hour).homeLight ?? DAY_HOME);
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <HouseScene
        director
        hours={hour}
        interior={home}
        extras={[]}
        homeLight={look}
        outside={query.get('outside') === 'winter' ? 'winter' : 'street'}
      >
        <ContainerContents objects={home.objects} chillerStock={STOCK} />
      </HouseScene>
    </div>
  );
}
