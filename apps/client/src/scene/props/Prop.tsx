/**
 * One mesh per object kind in the apartment data.
 *
 * Every prop is drawn inside its own footprint from the data file, so moving
 * an object in `packages/content` moves the art and the collision together.
 * Shapes follow references 03 to 06: chunky, matte, rounded, no detail that
 * would not survive being 40 px tall on a phone.
 */

import { PALETTE, PROPS, WALL_MOUNT, type ObjectDef } from '@roomate/content';
import { RoundedBox, Slab, Leg } from './shapes.tsx';

interface PropProps {
  readonly object: ObjectDef;
}

function Fridge({ object: o }: PropProps): React.JSX.Element {
  const { width: w, depth: d, height: h } = o;
  return (
    <group>
      <RoundedBox position={[0, 0, 0]} size={[w, h, d]} colour={PROPS.applianceWhite} />
      {/* Freezer split and two handles, as on the rounded fridge in ref 04. */}
      <Slab
        position={[0, h * 0.62, d / 2 + 0.005]}
        size={[w * 0.96, 0.02, 0.01]}
        colour={PROPS.applianceShade}
      />
      {[h * 0.72, h * 0.45].map((y) => (
        <Slab
          key={y}
          position={[w * 0.32, y, d / 2 + 0.02]}
          size={[0.04, 0.22, 0.04]}
          colour={PROPS.steel}
        />
      ))}
    </group>
  );
}

function Cooker({ object: o }: PropProps): React.JSX.Element {
  const { width: w, depth: d, height: h } = o;
  return (
    <group>
      <RoundedBox position={[0, 0, 0]} size={[w, h, d]} colour={PROPS.applianceWhite} />
      <Slab position={[0, h + 0.01, 0]} size={[w * 0.94, 0.03, d * 0.9]} colour={PROPS.charcoal} />
      {/* Four rings. */}
      {[
        [-w * 0.22, -d * 0.2],
        [w * 0.22, -d * 0.2],
        [-w * 0.22, d * 0.2],
        [w * 0.22, d * 0.2],
      ].map(([x, z]) => (
        <mesh key={`${x},${z}`} position={[x ?? 0, h + 0.03, z ?? 0]} receiveShadow>
          <cylinderGeometry args={[0.07, 0.07, 0.01, 12]} />
          <meshLambertMaterial color={PROPS.steel} />
        </mesh>
      ))}
      <Slab
        position={[0, h * 0.55, d / 2 + 0.01]}
        size={[w * 0.8, 0.26, 0.02]}
        colour={PROPS.charcoal}
      />
    </group>
  );
}

function Counter({ object: o }: PropProps): React.JSX.Element {
  const { width: w, depth: d, height: h } = o;
  return (
    <group>
      <RoundedBox position={[0, 0, 0]} size={[w, h - 0.04, d]} colour={PROPS.applianceWhite} />
      <Slab position={[0, h - 0.02, 0]} size={[w + 0.04, 0.04, d + 0.04]} colour={PROPS.woodPale} />
    </group>
  );
}

function Sink({ object: o }: PropProps): React.JSX.Element {
  const { width: w, depth: d, height: h } = o;
  return (
    <group>
      <RoundedBox position={[0, 0, 0]} size={[w, h - 0.04, d]} colour={PROPS.applianceWhite} />
      <Slab position={[0, h - 0.02, 0]} size={[w + 0.04, 0.04, d + 0.04]} colour={PROPS.woodPale} />
      {/* Basin sunk into the worktop. */}
      <Slab
        position={[0, h - 0.03, 0]}
        size={[w * 0.6, 0.06, d * 0.55]}
        colour={PROPS.steel}
        castShadow={false}
      />
      <mesh position={[0, h + 0.12, -d * 0.28]} castShadow>
        <cylinderGeometry args={[0.018, 0.018, 0.24, 8]} />
        <meshLambertMaterial color={PROPS.steel} />
      </mesh>
    </group>
  );
}

function Cupboard({ object: o }: PropProps): React.JSX.Element {
  const { width: w, depth: d, height: h } = o;
  return (
    <group>
      <RoundedBox position={[0, 0, 0]} size={[w, h, d]} colour={PROPS.applianceWhite} />
      <Slab
        position={[0, h / 2, d / 2 + 0.005]}
        size={[0.02, h * 0.9, 0.01]}
        colour={PROPS.applianceShade}
      />
    </group>
  );
}

function Table({ object: o }: PropProps): React.JSX.Element {
  const { width: w, depth: d, height: h } = o;
  const inset = 0.1;
  return (
    <group>
      <Slab position={[0, h - 0.03, 0]} size={[w, 0.06, d]} colour={PROPS.applianceWhite} />
      {[
        [-w / 2 + inset, -d / 2 + inset],
        [w / 2 - inset, -d / 2 + inset],
        [-w / 2 + inset, d / 2 - inset],
        [w / 2 - inset, d / 2 - inset],
      ].map(([x, z]) => (
        <Leg
          key={`${x},${z}`}
          position={[x ?? 0, 0, z ?? 0]}
          height={h - 0.06}
          radius={0.03}
          colour={PROPS.applianceWhite}
        />
      ))}
    </group>
  );
}

function Chair({ object: o }: PropProps): React.JSX.Element {
  const { width: w, depth: d, height: h } = o;
  const seat = 0.42;
  return (
    <group>
      <Slab position={[0, seat, 0]} size={[w, 0.05, d]} colour={PROPS.applianceWhite} />
      {/* Back, with the open slat the white chairs in ref 04 have. */}
      <Slab
        position={[0, seat + 0.3, -d / 2 + 0.03]}
        size={[w, 0.1, 0.04]}
        colour={PROPS.applianceWhite}
      />
      <Slab
        position={[0, h - 0.05, -d / 2 + 0.03]}
        size={[w, 0.08, 0.04]}
        colour={PROPS.applianceWhite}
      />
      {[
        [-w / 2 + 0.05, -d / 2 + 0.05],
        [w / 2 - 0.05, -d / 2 + 0.05],
        [-w / 2 + 0.05, d / 2 - 0.05],
        [w / 2 - 0.05, d / 2 - 0.05],
      ].map(([x, z]) => (
        <Leg
          key={`${x},${z}`}
          position={[x ?? 0, 0, z ?? 0]}
          height={seat}
          radius={0.022}
          colour={PROPS.applianceWhite}
        />
      ))}
    </group>
  );
}

function Sofa({ object: o }: PropProps): React.JSX.Element {
  const { width: w, depth: d, height: h } = o;
  const seatH = 0.38;
  return (
    <group>
      <RoundedBox position={[0, 0, 0]} size={[w, seatH, d]} colour={PROPS.cushion} />
      {/* Back and two arms. */}
      <RoundedBox position={[0, 0, -d / 2 + 0.12]} size={[w, h, 0.24]} colour={PALETTE.fabric} />
      {[-w / 2 + 0.1, w / 2 - 0.1].map((x) => (
        <RoundedBox
          key={x}
          position={[x, 0, 0.04]}
          size={[0.2, seatH + 0.16, d - 0.1]}
          colour={PALETTE.fabric}
        />
      ))}
      {/* Seat cushions, slightly proud so the shape reads at a distance. */}
      {[-w * 0.22, w * 0.22].map((x) => (
        <RoundedBox
          key={x}
          position={[x, seatH - 0.02, 0.06]}
          size={[w * 0.38, 0.14, d - 0.34]}
          colour={PROPS.cushion}
        />
      ))}
    </group>
  );
}

function TvStand({ object: o }: PropProps): React.JSX.Element {
  const { width: w, depth: d, height: h } = o;
  const body = h - 0.16;
  return (
    <group>
      <RoundedBox position={[0, 0.16, 0]} size={[w, body, d]} colour={PALETTE.woodWarm} />
      <Slab
        position={[0, 0.16 + body / 2, d / 2 + 0.005]}
        size={[w * 0.9, 0.02, 0.01]}
        colour={PROPS.woodPale}
      />
      {/* Splayed mid-century legs, as on the sideboard in reference 04. */}
      {[
        [-w / 2 + 0.1, -d / 2 + 0.08, 0.12],
        [w / 2 - 0.1, -d / 2 + 0.08, -0.12],
        [-w / 2 + 0.1, d / 2 - 0.08, 0.12],
        [w / 2 - 0.1, d / 2 - 0.08, -0.12],
      ].map(([x, z, tilt]) => (
        <Leg
          key={`${x},${z}`}
          position={[x ?? 0, 0, z ?? 0]}
          height={0.18}
          radius={0.022}
          colour={PALETTE.woodWarm}
          tilt={[0, tilt ?? 0]}
        />
      ))}
    </group>
  );
}

function Sideboard({ object: o }: PropProps): React.JSX.Element {
  return <TvStand object={o} />;
}

function Tv({ object: o }: PropProps): React.JSX.Element {
  const { width: w, depth: d, height: h } = o;
  return (
    <group>
      <Slab position={[0, h / 2, 0]} size={[w, h, d]} colour={PROPS.charcoal} />
      <Slab
        position={[0, h / 2, d / 2 + 0.006]}
        size={[w - 0.06, h - 0.06, 0.01]}
        colour={PROPS.sky}
        castShadow={false}
      />
      <Slab position={[0, 0.03, 0]} size={[w * 0.3, 0.06, d + 0.08]} colour={PROPS.charcoal} />
    </group>
  );
}

function CoffeeTable({ object: o }: PropProps): React.JSX.Element {
  const { width: w, depth: d, height: h } = o;
  return (
    <group>
      <RoundedBox position={[0, h - 0.05, 0]} size={[w, 0.05, d]} colour={PALETTE.woodWarm} />
      {[
        [-w / 2 + 0.08, -d / 2 + 0.08],
        [w / 2 - 0.08, -d / 2 + 0.08],
        [-w / 2 + 0.08, d / 2 - 0.08],
        [w / 2 - 0.08, d / 2 - 0.08],
      ].map(([x, z]) => (
        <Leg
          key={`${x},${z}`}
          position={[x ?? 0, 0, z ?? 0]}
          height={h - 0.05}
          radius={0.02}
          colour={PALETTE.woodWarm}
        />
      ))}
    </group>
  );
}

function Rug({ object: o }: PropProps): React.JSX.Element {
  const { width: w, depth: d } = o;
  return (
    <group>
      {/* Flat on the floor; no shadow casting or it darkens its own edge. */}
      <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[w, d]} />
        <meshLambertMaterial color={PROPS.rug} />
      </mesh>
      <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[w * 0.8, d * 0.74]} />
        <meshLambertMaterial color={PROPS.rugStripe} />
      </mesh>
    </group>
  );
}

function Plant({ object: o }: PropProps): React.JSX.Element {
  const { width: w, height: h } = o;
  const potH = Math.min(0.3, h * 0.3);
  const leaves = [
    { tilt: 0.3, turn: 0, scale: 1 },
    { tilt: -0.25, turn: 1.9, scale: 0.86 },
    { tilt: 0.18, turn: 3.6, scale: 0.94 },
    { tilt: -0.3, turn: 5.1, scale: 0.78 },
  ];
  return (
    <group>
      {/* Tapered terracotta pot, as in references 04 and 05. */}
      <mesh position={[0, potH / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[w * 0.42, w * 0.32, potH, 8]} />
        <meshLambertMaterial color={PROPS.pot} />
      </mesh>
      <mesh position={[0, potH, 0]} castShadow>
        <cylinderGeometry args={[w * 0.45, w * 0.45, 0.04, 8]} />
        <meshLambertMaterial color={PROPS.potDark} />
      </mesh>
      {leaves.map((leaf, i) => (
        <mesh
          key={leaf.turn}
          position={[0, potH + (h - potH) * 0.45 * leaf.scale, 0]}
          rotation={[leaf.tilt, leaf.turn, 0]}
          castShadow
        >
          <coneGeometry args={[w * 0.34 * leaf.scale, (h - potH) * leaf.scale, 5]} />
          <meshLambertMaterial color={i % 2 === 0 ? PROPS.leaf : PROPS.leafDeep} />
        </mesh>
      ))}
    </group>
  );
}

function Lamp({ object: o }: PropProps): React.JSX.Element {
  const { width: w, height: h } = o;
  return (
    <group>
      <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[w * 0.4, w * 0.45, 0.04, 10]} />
        <meshLambertMaterial color={PALETTE.woodWarm} />
      </mesh>
      <mesh position={[0, h / 2, 0]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, h, 6]} />
        <meshLambertMaterial color={PALETTE.woodWarm} />
      </mesh>
      <mesh position={[0, h, 0]} castShadow>
        <cylinderGeometry args={[w * 0.46, w * 0.56, 0.26, 10]} />
        <meshLambertMaterial color={PROPS.lampShade} />
      </mesh>
    </group>
  );
}

function Picture({ object: o }: PropProps): React.JSX.Element {
  const { width: w, height: h } = o;
  return (
    <group>
      <Slab position={[0, 0, 0]} size={[w, h, 0.04]} colour={PALETTE.woodWarm} />
      <Slab
        position={[0, 0, 0.025]}
        size={[w - 0.08, h - 0.08, 0.01]}
        colour={PROPS.lampShade}
        castShadow={false}
      />
    </group>
  );
}

function Window({ object: o }: PropProps): React.JSX.Element {
  const { width: w, height: h } = o;
  const bar = 0.045;
  return (
    <group>
      {/* Frame behind, glass in front of it, then the glazing bars: without
          the bars a window this size reads as a blank panel on the wall. */}
      <Slab
        position={[0, 0, 0]}
        size={[w + 0.14, h + 0.14, 0.05]}
        colour={PALETTE.trimWhite}
        castShadow={false}
      />
      <Slab position={[0, 0, 0.03]} size={[w, h, 0.02]} colour={PROPS.sky} castShadow={false} />
      <Slab
        position={[0, 0, 0.05]}
        size={[bar, h, 0.03]}
        colour={PALETTE.trimWhite}
        castShadow={false}
      />
      {[-h / 4, h / 4].map((y) => (
        <Slab
          key={y}
          position={[0, y, 0.05]}
          size={[w, bar, 0.03]}
          colour={PALETTE.trimWhite}
          castShadow={false}
        />
      ))}
      {/* Sill. */}
      <Slab
        position={[0, -h / 2 - 0.09, 0.06]}
        size={[w + 0.26, 0.07, 0.16]}
        colour={PALETTE.trimWhite}
      />
    </group>
  );
}

function Door({ object: o }: PropProps): React.JSX.Element {
  const { width: w, height: h } = o;
  return (
    <group>
      <Slab position={[0, h / 2, 0]} size={[w, h, 0.08]} colour={PALETTE.woodWarm} />
      <mesh position={[w * 0.32, h * 0.5, 0.06]} castShadow={false}>
        <sphereGeometry args={[0.035, 8, 8]} />
        <meshLambertMaterial color={PALETTE.accent} />
      </mesh>
    </group>
  );
}

const BY_KIND: Record<ObjectDef['kind'], (props: PropProps) => React.JSX.Element> = {
  fridge: Fridge,
  cooker: Cooker,
  sink: Sink,
  counter: Counter,
  cupboard: Cupboard,
  table: Table,
  chair: Chair,
  sofa: Sofa,
  tv: Tv,
  'tv-stand': TvStand,
  'coffee-table': CoffeeTable,
  rug: Rug,
  plant: Plant,
  lamp: Lamp,
  picture: Picture,
  sideboard: Sideboard,
  window: Window,
  door: Door,
};

/** Places one object from the apartment data at its own position and rotation. */
export function Prop({ object }: PropProps): React.JSX.Element {
  const Mesh = BY_KIND[object.kind];
  // `height` in the data is an object's own size, not where it hangs. Floor
  // props stand at 0; the two wall-hung kinds take their centre from content.
  const y =
    object.kind === 'window'
      ? WALL_MOUNT.windowSill + object.height / 2
      : object.kind === 'picture'
        ? WALL_MOUNT.pictureCentre
        : 0;
  return (
    <group
      position={[object.x, y, object.z]}
      rotation={[0, (object.rotation * Math.PI) / 180, 0]}
      name={object.id}
    >
      <Mesh object={object} />
    </group>
  );
}
