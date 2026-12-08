/**
 * The crowd, drawn.
 *
 * Five instanced meshes for a whole street of people: a body, a head, the
 * band across the eyes, a tail and the patch of shade under the feet.
 * Colour comes from the instance, so no two raccoons on the pavement have
 * to be the same raccoon and the cost is still five draw calls however many
 * of them there are.
 *
 * The shade is not decoration. The street draws with no shadow map at all,
 * and without something darker under them every figure on it floats a
 * finger's width over the paving — which is the founder's "flat sticker"
 * reading of the street, applied to the crowd rather than to the player.
 *
 * What the art is matching: reference 04's flat matte Lambert surfaces and
 * soft daylight, so a passer-by is made of the same material as the flat's
 * props; reference 07's density, where figures are small against the
 * buildings and gather in knots at a shopfront rather than spacing
 * themselves evenly along the kerb.
 *
 * The buffers are allocated once, at the district's whole population, and
 * only the count changes as people come and go — a resized `InstancedMesh`
 * is a new mesh, and a new mesh every time somebody steps indoors is a
 * stutter.
 */

import { useLayoutEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  type InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { CROWD_KINDS, CROWD_LOOKS, GROUND_SHADOW, type CrowdHeadShape } from '@roomate/content';
import type { CrowdActivity, CrowdPerson } from '@roomate/sim';
import { shadowGeometry, shadowMaterial } from './GroundShadow.tsx';
import {
  CROWD_COMPACTED,
  CROWD_MESHES,
  FIGURE,
  crowdArmGeometry,
  crowdHairGeometry,
  crowdHeadGeometry,
  crowdLegGeometry,
  crowdTailGeometry,
  crowdTorsoGeometry,
  crowdWorkGeometry,
  seatSettle,
  type CrowdMeshName,
} from './body.ts';

/**
 * The shared body, at the size reference 07 puts a figure against a
 * shopfront. Every kind of townsperson is this body: `docs/DECISIONS.md`
 * of 8 December says the city fills with other kinds of character built
 * from our own proportions and our own shader, never imported at another
 * fidelity, so a kind is a head and a set of parts rather than a model.
 *
 * It was `CapsuleGeometry(0.21, 0.46)` until 8 December, which is the
 * crowd's share of `docs/world/WHY-EVERYTHING-IS-A-BOX.md`: a pill with a
 * ball on top. `body.ts` builds a figure instead — feet, legs that part, a
 * torso with shoulders narrower than the hips, arms, a neck — for the same
 * one draw call, because the whole crowd shares the one geometry.
 */
const TORSO = crowdTorsoGeometry();
/**
 * The limbs, each built about its own joint.
 *
 * Four more instanced meshes and therefore four more draw calls for the
 * whole district, which is what a walk costs: a rigid merged figure can
 * bob and sway and nothing more, and ninety-seven people crossing a road
 * with their feet welded together is worse the better the figure gets.
 * The street measures 28 of a budget of 40.
 */
const LEGS = { left: crowdLegGeometry(-1), right: crowdLegGeometry(1) } as const;
const ARMS = { left: crowdArmGeometry(-1), right: crowdArmGeometry(1) } as const;
/**
 * The head shapes a kind can wear. A new kind adds a row, not a branch.
 *
 * Both were a bare ball until 8 December. `docs/GRAPHICS.md` §2 says every
 * character holds the standard the playable raccoons set, and a sphere
 * standing beside a furred raccoon in the same frame did not — so a head
 * is a skull, ears and eyes now, and a muzzle for the kinds with one. It
 * is merged into the shape's own geometry, so a face costs no draw call.
 */
const HEADS: Readonly<Record<CrowdHeadShape, BufferGeometry>> = {
  blob: crowdHeadGeometry('blob'),
  human: crowdHeadGeometry('human'),
  dog: crowdHeadGeometry('dog'),
};
/** The band across the eyes, for the kinds that have one. */
const MASK = new BoxGeometry(0.33, 0.085, 0.06);
/**
 * Hair, for the human-headed kinds.
 *
 * Its own mesh, which is one draw call for the whole city, and the reason
 * is colour rather than shape: merged into the head it could only be a
 * darker shade of that person's skin, so nobody could be fair-haired or
 * grey. Scaled away on any head that is not human, the way the mask band
 * is on any kind that does not wear one.
 */
const HAIR = crowdHairGeometry();
/**
 * The work garment, for whoever is on duty.
 *
 * One more instanced mesh and therefore one more draw call for the whole
 * district — priced before it was built, which is the rule — and nothing at
 * all at an hour when nobody on screen is working, because only the people
 * wearing one are written into it.
 *
 * `docs/FEEL.md` §6: a street you cannot read is a model, not a place. The
 * crowd's wardrobe was one coat colour per person, so the trader behind a
 * counter and the shopper in front of it were dressed the same.
 */
const WORK = crowdWorkGeometry();
/**
 * The tail. Without it a raccoon at twenty metres is a bollard.
 *
 * It was a box hanging beside the hip, which is what the first close-up of
 * a tailed kind showed. `body.ts` tapers and rings it instead.
 */
const TAIL = crowdTailGeometry();

/*
 * `vertexColors` is how the figure has two tones for one colour per person:
 * the body carries a shade per part and three multiplies it by the
 * instance's own coat colour, so trousers come out darker than the coat for
 * no second material and no second draw call.
 */
const COAT = new MeshLambertMaterial({ flatShading: true, vertexColors: true });
/* Vertex-coloured for the same reason the coat is: an eye, an ear and a
   muzzle are shades of the one fur colour a person is drawn in. */
const FUR = new MeshLambertMaterial({ flatShading: true, vertexColors: true });
const BAND = new MeshLambertMaterial({ flatShading: true, color: CROWD_LOOKS.mask });
/* Two shades of the one hair colour a person is drawn in. */
const HAIR_MAT = new MeshLambertMaterial({ flatShading: true, vertexColors: true });
/* And of the one garment colour: a hem band lighter than the cloth. */
const WORK_MAT = new MeshLambertMaterial({ flatShading: true, vertexColors: true });
/* Ringed, by the same vertex colours the coat and the face use. */
const TAIL_FUR = new MeshLambertMaterial({ flatShading: true, vertexColors: true });

/*
 * The figure's own proportions, read from the file that builds it.
 *
 * They were declared here and again there, which is how a head ends up
 * sunk into a pair of shoulders that were moved in the other file.
 */
const BODY_Y = FIGURE.bodyY;
const HEAD_Y = FIGURE.headY;
const TAIL_Y = FIGURE.tailY;

/**
 * How far a limb swings, in radians, and how fast the stride runs.
 *
 * The amplitude is taken from the person's own speed rather than fixed, so
 * somebody ambling does not march, and it is capped so nobody goose-steps.
 * The phase is the one the renderer already carried for the bob, and it
 * advances with speed — which is what keeps a planted foot from sliding
 * along the pavement, the founder's directive on walking in one line.
 */
const STRIDE = { perMetreSecond: 0.46, most: 0.55, armShare: 0.72 } as const;

/**
 * What each thing a person can be doing looks like.
 *
 * `docs/refs/city/03-garden-scene-people-doing-things.png` is the whole
 * argument: nobody in that frame is standing to attention, and you can read
 * what each of them is up to from the pose alone. The simulation has
 * decided between these five for a while — somebody really is sitting on
 * that bench and really is fourth in that queue — and the renderer drew all
 * five identically, so a street of people doing things looked like a street
 * of people waiting for a bus.
 *
 * `drop` is how far the whole figure settles, in metres at scale 1; `lean`
 * is a tilt about the walking axis, in radians.
 */
const POSE: Readonly<Record<CrowdActivity, { drop: number; lean: number }>> = {
  /* Carried by the walk cycle itself. */
  walking: { drop: 0, lean: 0 },
  standing: { drop: 0, lean: 0 },
  /* Shoulders forward, the way somebody waiting their turn stands. */
  queuing: { drop: 0.03, lean: 0.07 },
  /* Weight on one hip, turned a little towards whoever they are talking to. */
  talking: { drop: 0.02, lean: -0.1 },
  /*
   * Sat down. The height is not a number here any more: a sitting figure
   * is placed on the seat it is sitting on, which travels with the person
   * as `seatY`. It used to settle by a flat 0.3 m, which put the soles a
   * third of a metre *under* the paving and ran the bench's own seat slab
   * through the sitter's waist — on a bench whose seat, measured against
   * the crowd's own constants, stood above the hip of the shortest person
   * in the city and so could not be sat on at all.
   */
  sitting: { drop: 0, lean: 0.16 },
};

interface CrowdProps {
  /** Rewritten in place every frame by the simulation. Never a React prop. */
  readonly peopleRef: { readonly current: readonly CrowdPerson[] };
  /** The most people this district can ever put on the street at once. */
  readonly capacity: number;
}

/**
 * The head shapes actually in use, in a fixed order.
 *
 * One instanced mesh each, and only for shapes some kind wears — with the
 * raccoon alone that is one mesh and one draw call, exactly as before.
 * Adding the townsfolk adds at most one more, and only if they need a head
 * the city has not already got.
 */
const SHAPES: readonly CrowdHeadShape[] = [...new Set(CROWD_KINDS.map((kind) => kind.head))];

export function Crowd({ peopleRef, capacity }: CrowdProps): React.JSX.Element {
  const body = useRef<InstancedMesh>(null);
  const legLeft = useRef<InstancedMesh>(null);
  const legRight = useRef<InstancedMesh>(null);
  const armLeft = useRef<InstancedMesh>(null);
  const armRight = useRef<InstancedMesh>(null);
  const heads = useRef<(InstancedMesh | null)[]>([]);
  const mask = useRef<InstancedMesh>(null);
  const hair = useRef<InstancedMesh>(null);
  const work = useRef<InstancedMesh>(null);
  const tail = useRef<InstancedMesh>(null);
  const shade = useRef<InstancedMesh>(null);
  const phases = useRef(new Map<string, number>());

  /*
   * One place the per-person meshes are named.
   *
   * `satisfies` is doing real work here: the keys have to be exactly
   * `CROWD_MESHES`, so a mesh added to the component and forgotten by the
   * loop that publishes instance counts is a type error rather than a
   * feature that renders nothing. That is not hypothetical — it is what
   * happened to the crowd's hair.
   */
  const meshRefs = {
    body,
    legLeft,
    legRight,
    armLeft,
    armRight,
    mask,
    hair,
    work,
    tail,
    shade,
  } satisfies Record<CrowdMeshName, React.RefObject<InstancedMesh | null>>;

  useLayoutEffect(() => {
    for (const name of CROWD_MESHES) {
      const mesh = meshRefs[name].current;
      if (mesh !== null) mesh.count = 0;
    }
    for (const mesh of heads.current) {
      if (mesh !== null && mesh !== undefined) mesh.count = 0;
    }
    /* The refs are stable for the life of the component; the object around
       them is rebuilt each render and is not a dependency. */
  }, []);

  useFrame((_, delta) => {
    if (CROWD_MESHES.some((name) => meshRefs[name].current === null)) return;
    /* How many of each head shape have been written this frame. */
    const written = SHAPES.map(() => 0);
    /* And how many garments and heads of hair: both are written compactly. */
    let hairWritten = 0;
    let workWritten = 0;
    const people = peopleRef.current;
    const matrix = new Matrix4();
    const limbMatrix = new Matrix4();
    const joint = new Matrix4();
    const turnAbout = new Matrix4();
    const position = new Vector3();
    const scale = new Vector3();
    const rotation = new Quaternion();
    const bend = new Quaternion();
    const up = new Vector3(0, 1, 0);
    const tilt = new Vector3(1, 0, 0);
    const colour = new Color();

    const seen = new Set<string>();
    people.forEach((person, index) => {
      if (index >= capacity) return;
      seen.add(person.id);

      /*
       * The walk cycle is carried by the person rather than by the clock, so
       * somebody who stops to talk does not resume mid-stride. It is
       * cosmetic: nothing the simulation decides reads it.
       */
      const phase = (phases.current.get(person.id) ?? person.index) + person.speed * delta * 5.4;
      phases.current.set(person.id, phase);
      const bob = person.speed > 0.05 ? Math.abs(Math.sin(phase)) * 0.045 : 0;
      const sway = person.speed > 0.05 ? Math.sin(phase * 2) * 0.03 : 0;
      const pose = POSE[person.activity];

      // Each person's own build, within the narrow range the cast uses: a
      // street of one height reads as one model repeated.
      const tall = person.look.height;
      const wide = person.look.girth;
      /*
       * How far the figure settles. For somebody queuing or leaning it is
       * the pose's own small sag; for somebody sitting it is whatever puts
       * their hip on the seat, which is the bench's own height rather than
       * a number the renderer made up.
       */
      const drop = person.seatY === null ? pose.drop * tall : seatSettle(person.seatY, tall);
      /* The tilt is about the axis they are facing along, so a sitting
         raccoon folds forward rather than sideways into the bench. */
      tilt.set(Math.cos(person.facing), 0, -Math.sin(person.facing));
      rotation.setFromAxisAngle(up, person.facing + sway);
      if (pose.lean !== 0) rotation.multiply(bend.setFromAxisAngle(tilt, pose.lean));
      scale.set(wide, tall, wide);

      position.set(person.x, BODY_Y * tall + bob - drop, person.z);
      matrix.compose(position, rotation, scale);
      body.current?.setMatrixAt(index, matrix);
      body.current?.setColorAt(index, colour.set(person.look.coat));

      /*
       * The limbs, each turned about its own joint.
       *
       * A leg and the arm on the other side swing together, which is how
       * walking works and why two swings serve four limbs. The whole
       * matrix is the body's own, then out to the joint, then the turn —
       * so a hip stays where a hip is while the leg below it moves.
       */
      const swing =
        person.speed > 0.05
          ? Math.sin(phase) * Math.min(STRIDE.most, person.speed * STRIDE.perMetreSecond)
          : 0;
      for (const [mesh, geometryX, jointY, turn] of [
        [legLeft.current, -FIGURE.hipX, FIGURE.hipY, swing],
        [legRight.current, FIGURE.hipX, FIGURE.hipY, -swing],
        [armLeft.current, -FIGURE.shoulderX, FIGURE.shoulderY, -swing * STRIDE.armShare],
        [armRight.current, FIGURE.shoulderX, FIGURE.shoulderY, swing * STRIDE.armShare],
      ] as const) {
        if (mesh === null) continue;
        joint.makeTranslation(geometryX, jointY, 0);
        turnAbout.makeRotationX(turn);
        limbMatrix.copy(matrix).multiply(joint).multiply(turnAbout);
        mesh.setMatrixAt(index, limbMatrix);
        mesh.setColorAt(index, colour.set(person.look.coat));
      }

      /* The head this kind wears, in that shape's own mesh. */
      const kind = person.look.kind;
      const shape = SHAPES.indexOf(kind.head);
      const headMesh = heads.current[shape] ?? null;
      if (headMesh !== null) {
        const at = written[shape] ?? 0;
        written[shape] = at + 1;
        position.set(person.x, HEAD_Y * tall + bob - drop, person.z);
        /*
         * A head is scaled evenly, never by the body's own height: taking
         * `tall` on the y axis stretched it into an egg on anybody the
         * build roll made lanky, which the first close-up showed at once.
         */
        const skull = ((wide + tall) / 2) * kind.headScale;
        scale.set(skull, skull, skull);
        matrix.compose(position, rotation, scale);
        headMesh.setMatrixAt(at, matrix);
        headMesh.setColorAt(at, colour.set(person.look.fur));
      }
      scale.set(wide, tall, wide);

      /*
       * Hair, at the head's own transform, and only on the kinds that have
       * any. Written compactly — the nth head of hair at instance n rather
       * than at that person's own index — so a street of raccoons leaves
       * the mesh at a count of zero and pays no draw call for it at all.
       * Because it is its own mesh it carries its own colour, which is the
       * whole reason it was taken out of the head.
       */
      if (kind.head === 'human') {
        position.set(person.x, HEAD_Y * tall + bob - drop, person.z);
        const skull = ((wide + tall) / 2) * kind.headScale;
        scale.set(skull, skull, skull);
        matrix.compose(position, rotation, scale);
        hair.current?.setMatrixAt(hairWritten, matrix);
        hair.current?.setColorAt(hairWritten, colour.set(person.look.hair));
        hairWritten += 1;
        scale.set(wide, tall, wide);
      }

      /*
       * The work garment, on the torso's own transform, for whoever is on
       * duty. Written compactly for the same reason as the hair: at three
       * in the morning the street is two people and one of them is in a
       * vest, and at an hour when nobody on screen is working the mesh
       * costs nothing.
       *
       * The simulation decides who is wearing one — it is a property of
       * the hour and the role, not of the person (`workwearFor` in
       * `packages/sim`) — so the renderer only has to put the cloth where
       * the body is.
       */
      if (person.workwear !== null) {
        position.set(person.x, BODY_Y * tall + bob - drop, person.z);
        matrix.compose(position, rotation, scale);
        work.current?.setMatrixAt(workWritten, matrix);
        work.current?.setColorAt(workWritten, colour.set(person.workwear));
        workWritten += 1;
      }

      /*
       * The band across the eyes, on the front of the face. A kind without
       * one is scaled away rather than branched around, so the mask mesh
       * stays one draw call however many kinds the street holds.
       */
      position.set(
        person.x + Math.sin(person.facing) * FIGURE.maskForward * wide,
        HEAD_Y * tall + bob - drop,
        person.z + Math.cos(person.facing) * FIGURE.maskForward * wide,
      );
      if (!kind.mask) scale.set(0, 0, 0);
      matrix.compose(position, rotation, scale);
      mask.current?.setMatrixAt(index, matrix);
      scale.set(wide, tall, wide);

      // And the tail behind, swinging a little with the walk.
      position.set(
        person.x - Math.sin(person.facing) * FIGURE.tailBack * wide,
        TAIL_Y * tall + bob * 0.5 - drop,
        person.z - Math.cos(person.facing) * FIGURE.tailBack * wide,
      );
      rotation.setFromAxisAngle(up, person.facing + sway * 2);
      if (pose.lean !== 0) rotation.multiply(bend.setFromAxisAngle(tilt, pose.lean));
      if (!kind.tail) scale.set(0, 0, 0);
      matrix.compose(position, rotation, scale);
      tail.current?.setMatrixAt(index, matrix);
      tail.current?.setColorAt(index, colour.set(person.look.fur));
      scale.set(wide, tall, wide);

      // The shade stays flat on the ground and square to the world: a
      // shadow does not turn with the person standing in it.
      position.set(
        person.x - GROUND_SHADOW.offsetMetres,
        GROUND_SHADOW.heightMetres,
        person.z - GROUND_SHADOW.offsetMetres,
      );
      rotation.set(0, 0, 0, 1);
      const patch = GROUND_SHADOW.radiusMetres * wide;
      scale.set(patch, 1, patch);
      matrix.compose(position, rotation, scale);
      shade.current?.setMatrixAt(index, matrix);
    });

    if (phases.current.size > capacity * 2) {
      for (const id of [...phases.current.keys()]) {
        if (!seen.has(id)) phases.current.delete(id);
      }
    }

    const count = Math.min(people.length, capacity);
    const compacted: Readonly<Partial<Record<CrowdMeshName, number>>> = {
      hair: hairWritten,
      work: workWritten,
    };
    for (const name of CROWD_MESHES) {
      const mesh = meshRefs[name].current;
      if (mesh === null) continue;
      mesh.count = CROWD_COMPACTED.includes(name) ? (compacted[name] ?? 0) : count;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
    }
    SHAPES.forEach((_shape, at) => {
      const mesh = heads.current[at];
      if (mesh === null || mesh === undefined) return;
      mesh.count = written[at] ?? 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
    });
  });

  return (
    <group>
      <instancedMesh ref={body} args={[TORSO, COAT, capacity]} frustumCulled={false} />
      <instancedMesh ref={legLeft} args={[LEGS.left, COAT, capacity]} frustumCulled={false} />
      <instancedMesh ref={legRight} args={[LEGS.right, COAT, capacity]} frustumCulled={false} />
      <instancedMesh ref={armLeft} args={[ARMS.left, COAT, capacity]} frustumCulled={false} />
      <instancedMesh ref={armRight} args={[ARMS.right, COAT, capacity]} frustumCulled={false} />
      {SHAPES.map((shape, at) => (
        <instancedMesh
          key={shape}
          ref={(mesh) => {
            heads.current[at] = mesh;
          }}
          args={[HEADS[shape], FUR, capacity]}
          frustumCulled={false}
        />
      ))}
      <instancedMesh ref={mask} args={[MASK, BAND, capacity]} frustumCulled={false} />
      <instancedMesh ref={hair} args={[HAIR, HAIR_MAT, capacity]} frustumCulled={false} />
      <instancedMesh ref={work} args={[WORK, WORK_MAT, capacity]} frustumCulled={false} />
      <instancedMesh ref={tail} args={[TAIL, TAIL_FUR, capacity]} frustumCulled={false} />
      <instancedMesh
        ref={shade}
        args={[shadowGeometry(), shadowMaterial(), capacity]}
        renderOrder={1}
        frustumCulled={false}
      />
    </group>
  );
}
