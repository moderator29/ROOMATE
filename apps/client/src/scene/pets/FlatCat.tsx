/**
 * Tuesday, living in Flat 3B (`docs/design/PET.md`).
 *
 * The pet sim in `packages/sim` decides where she is and what she is doing,
 * stepped on the flat's own clock from her own seed, so the same flat has
 * the same cat. This pass draws her presence: the spot and the clip. Her
 * costs (the drain, the mess, the raids on the larder) are not charged
 * here; they belong in the game loop with the rest of the household, and
 * this view reads the larder as empty so it never shows a raid nobody pays
 * for.
 *
 * She is never seen walking between spots, nor appearing in one: she takes a
 * new one while the player is not looking, the way a cat is simply there.
 * Her model is asked for only after the player is in (`LATE_DRESSING`).
 */

import { lazy, useCallback, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Camera, Group } from 'three';
import {
  CAT_LOOK,
  CAT_WARM_SPOTS,
  FLAT_3B,
  LATE_DRESSING,
  catSpot,
  type CatClip,
  type InteriorObjectDef,
} from '@roomate/content';
import {
  createCat,
  createCatLedger,
  hoursBetween,
  seedFromString,
  stepCat,
  type CatLedger,
  type CatState,
  type SimClock,
} from '@roomate/sim';
import { useGameStore } from '../../game/store.ts';
import { worldPending } from '../../perf/worldLoad.ts';
import { bodyAt, inHisSight } from '../inHisSight.ts';
import { ModelBoundary } from '../ModelBoundary.tsx';
import { catPlace, type CatPlace } from './catPlace.ts';
import { useDressingHere } from '../../perf/arriveLate.ts';

/* Tuesday's rig and its skeleton tools are their own chunk, fetched when she turns up. */
const CatRig = lazy(() => import('../CatRig.tsx').then((m) => ({ default: m.CatRig })));

/** The longest step taken at once: a resumed tab catches up without one giant leap. */
const MAX_STEP_HOURS = 2;

interface FlatCatProps {
  readonly objects: readonly InteriorObjectDef[];
  /** The flat's seed, so the same flat has the same cat. */
  readonly seed: string;
}

export function FlatCat({ objects, seed }: FlatCatProps): React.JSX.Element | null {
  const clock = useGameStore((state) => state.clock);
  const agents = useGameStore((state) => state.agents);
  const sim = useRef<{ cat: CatState; ledger: CatLedger; clock: SimClock } | null>(null);
  if (sim.current === null) {
    sim.current = {
      cat: createCat(seedFromString(`${seed}-cat`)),
      ledger: createCatLedger(),
      clock,
    };
  }
  const held = sim.current;
  const hours = Math.min(MAX_STEP_HOURS, Math.max(0, hoursBetween(held.clock, clock)));
  if (hours > 0) {
    const step = stepCat(held.cat, held.ledger, hours, {
      clock,
      occupantsHome: 1 + agents.length,
      sleepersHome: agents.filter((agent) => agent.anim === 'lie').length,
      larderPortions: 0,
    });
    held.cat = step.cat;
    held.ledger = step.ledger;
  }
  held.clock = clock;

  const { spot, doing } = held.cat;
  const mine = useGameStore((state) => state.action?.rest?.origin ?? null);
  /* Changes only when somebody sits down or gets up, not as they breathe. */
  const seated = [mine, ...agents.map((agent) => agent.rest?.origin ?? null)]
    .flatMap((at) => (at === null ? [] : [`${at.x.toFixed(1)},${at.z.toFixed(1)}`]))
    .join(' ');
  /* The spot she wants, or, taken, the first of her warm ones with room for her. */
  const place = useMemo(() => {
    const sitters =
      seated === ''
        ? []
        : seated.split(' ').map((pair) => {
            const [x = 0, z = 0] = pair.split(',').map(Number);
            return { x, z };
          });
    for (const id of [spot, ...CAT_WARM_SPOTS]) {
      const object = objects.find((one) => one.id === catSpot(id).objectId);
      if (object === undefined) continue;
      const free = catPlace(object, CAT_LOOK.perch[id], objects, sitters);
      if (free !== null) return free;
    }
    return null;
  }, [objects, spot, seated]);

  /* Her model is not first load: she is home once the player is in. */
  const home = useDressingHere(LATE_DRESSING.afterSeconds);
  if (place === null || !home) return null;
  return <Settled wants={place} because={`${spot} ${doing}`} clip={CAT_LOOK.clip[doing]} />;
}

interface SettledProps {
  /** Where she would lie now. */
  readonly wants: CatPlace;
  /** Her own reason for it. The place changing without it means somebody sat down in hers. */
  readonly because: string;
  readonly clip: CatClip;
}

/**
 * Her, where the player last saw her. She takes a new spot while he is not
 * looking at either; put out of hers by somebody sitting down, she goes at once.
 */
function Settled({ wants, because, clip }: SettledProps): React.JSX.Element {
  const [at, setAt] = useState({ place: wants, because, pushed: false });
  const lies = useRef(at.place);
  lies.current = at.place;
  const moved = Math.hypot(wants.x - at.place.x, wants.y - at.place.y, wants.z - at.place.z) > 0.01;
  useFrame(({ camera }) => {
    if (!moved) return;
    const pushed = because === at.because;
    const watched = (one: CatPlace): boolean => inHisSight(FLAT_3B, bodyAt(one), camera);
    if (pushed || (!watched(at.place) && !watched(wants))) setAt({ place: wants, because, pushed });
  });
  const inSight = useCallback(
    (camera: Camera) => inHisSight(FLAT_3B, bodyAt(lies.current), camera),
    [],
  );
  const [after] = useState(() => !worldPending());
  const { x, y, z, facing } = at.place;
  return (
    <ModelBoundary name="tuesday" late={after} unseen={after} inSight={inSight} fade="once open">
      <group position={[x, y, z]}>
        <Appear key={`${x.toFixed(1)} ${z.toFixed(1)}`} grows={at.pushed}>
          <CatRig clip={clip} position={[0, 0, 0]} facing={facing} />
        </Appear>
      </group>
    </ModelBoundary>
  );
}

/** Grows from nothing to full size about its own feet, eased, once per mount, or is simply there. */
function Appear({
  grows,
  children,
}: {
  readonly grows: boolean;
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const group = useRef<Group>(null);
  const age = useRef(grows ? 0 : CAT_LOOK.appearSeconds);
  useFrame((_, delta) => {
    const g = group.current;
    if (g === null || age.current >= CAT_LOOK.appearSeconds) return;
    age.current = Math.min(CAT_LOOK.appearSeconds, age.current + delta);
    const k = age.current / CAT_LOOK.appearSeconds;
    g.scale.setScalar(k * k * (3 - 2 * k));
  });
  return (
    <group ref={group} scale={grows ? 0 : 1}>
      {children}
    </group>
  );
}
