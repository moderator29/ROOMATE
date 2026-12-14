/**
 * The nightlife sign and light kit (`docs/IDEAS.md` R-45): a venue's front,
 * built from its own data.
 *
 * Each venue picks one sign form and one accent colour in content
 * (`NightVenue.sign`, `NightVenue.palette`), and this draws that form at
 * the venue's front on whatever face of whatever building it is on:
 *
 * - `neon-blade`: tube lettering over the door, a cove of two tubes along
 *   the frieze in the venue's two colours, and a blade sign standing out
 *   into the street, lettered on both sides.
 * - `marquee`: a canopy over the pavement with a lit soffit, a letter board
 *   on its face reading the programme, chaser bulbs round its edges, and a
 *   blade above.
 * - `halo`: halo-lit letters and the mark on the fascia, the light spilling
 *   on the wall behind.
 * - `awning`: a fabric awning lit from beneath, the name printed along it.
 *
 * Every venue added later, by Lane 11's brand bible or anyone else, gets
 * its front from this and nothing else. The pieces it is made of
 * (`SignPlane`, `BulbOutline`, `Searchlights`, the sign canvases) are the
 * kit's own and are used the same way inside.
 */

import { useEffect, useMemo } from 'react';
import { Color, DoubleSide, MeshBasicMaterial, MeshLambertMaterial } from 'three';
import type { NightVenue } from '@roomate/content';
import { BulbOutline, bulbsAlong } from './BulbOutline.tsx';
import { atFront, type FrontFrame } from './frontFrame.ts';
import { SignPlane } from './SignPlane.tsx';
import { bladeSign, boardSign, nameSign, type SignTexture } from './signs.ts';

interface VenueSignageProps {
  readonly venue: NightVenue;
  readonly frame: FrontFrame;
  /** 0 when shut or by day, 1 when open at night. */
  readonly lit: number;
  /** Three lines for a letter board, from the programme. */
  readonly board?: readonly [string, string, string] | undefined;
}

/** A tube of light: a thin box in the venue's colour, pushed past white when lit. */
function tubeMaterial(colour: string, lit: number): MeshBasicMaterial {
  return new MeshBasicMaterial({
    color: new Color(colour).multiplyScalar(lit > 0 ? 3 : 0.35),
    toneMapped: lit <= 0,
  });
}

function useTextures(venue: NightVenue, board?: readonly [string, string, string]) {
  const textures = useMemo(() => {
    const out: { name: SignTexture; blade?: SignTexture; board?: SignTexture } = {
      name: nameSign(venue, venue.sign.form !== 'awning'),
    };
    if (venue.sign.form === 'neon-blade' || venue.sign.form === 'marquee') {
      out.blade = bladeSign(venue);
    }
    if (venue.sign.form === 'marquee' && board !== undefined) {
      out.board = boardSign(
        [
          { text: board[0], colour: venue.palette.primary, size: 54, plain: true },
          { text: board[1], colour: '#141414', size: 110, plain: true },
          { text: board[2], colour: venue.palette.primary, size: 46, plain: true },
        ],
        1400,
        300,
        '#efe6d2',
        venue.palette.primary,
      );
    }
    return out;
  }, [venue, board]);
  useEffect(
    () => () => {
      textures.name.texture.dispose();
      textures.blade?.texture.dispose();
      textures.board?.texture.dispose();
    },
    [textures],
  );
  return textures;
}

/** A blade standing out from the wall, lettered both sides, on a dark backing. */
function Blade({
  sign,
  frame,
  along,
  up,
  lit,
  height,
  haloColour,
}: {
  readonly sign: SignTexture;
  readonly frame: FrontFrame;
  readonly along: number;
  readonly up: number;
  readonly lit: number;
  readonly height: number;
  readonly haloColour: string;
}): React.JSX.Element {
  const backing = useMemo(() => new MeshLambertMaterial({ color: '#0e0f13' }), []);
  const width = height * sign.aspect;
  const at = atFront(frame, along, up, 0.8);
  const across = frame.rotationY + Math.PI / 2;
  return (
    <group>
      <mesh material={backing} position={at} rotation={[0, across, 0]}>
        <boxGeometry args={[width + 0.1, height + 0.1, 0.14]} />
      </mesh>
      <SignPlane
        sign={sign}
        width={width}
        position={at}
        rotationY={across}
        lit={lit}
        halo
        haloColour={haloColour}
        offset={0.08}
      />
      <SignPlane
        sign={sign}
        width={width}
        position={at}
        rotationY={across + Math.PI}
        lit={lit}
        offset={0.08}
      />
    </group>
  );
}

export function VenueSignage({ venue, frame, lit, board }: VenueSignageProps): React.JSX.Element {
  const textures = useTextures(venue, board);
  const accent = venue.palette.secondary;
  const materials = useMemo(
    () => ({
      cove: tubeMaterial(accent, lit),
      coveLow: tubeMaterial(venue.palette.accent, lit),
      canopy: new MeshLambertMaterial({ color: '#111216' }),
      soffit: new MeshBasicMaterial({
        color: lit > 0 ? new Color('#ffe2b0').multiplyScalar(1.05) : new Color('#cfc8b8'),
        toneMapped: lit <= 0,
      }),
      awning: new MeshLambertMaterial({
        color: venue.palette.primary,
        emissive: new Color(venue.palette.primary),
        emissiveIntensity: lit > 0 ? 0.3 : 0,
        side: DoubleSide,
      }),
      awningUnder: new MeshBasicMaterial({
        color:
          lit > 0
            ? new Color('#ffb070').multiplyScalar(1.5)
            : new Color(accent).multiplyScalar(0.5),
        toneMapped: lit <= 0,
        side: DoubleSide,
      }),
    }),
    [accent, venue.palette.accent, venue.palette.primary, lit],
  );
  useEffect(
    () => () => {
      for (const material of Object.values(materials)) material.dispose();
    },
    [materials],
  );
  const w = frame.width;
  const marqueeBulbs = useMemo(() => {
    if (venue.sign.form !== 'marquee') return [];
    const out = [];
    for (const up of [3.85, 5.15]) {
      out.push(
        ...bulbsAlong(atFront(frame, -w / 2, up, 3.34), atFront(frame, w / 2, up, 3.34), 0.35),
      );
      for (const side of [-w / 2 - 0.05, w / 2 + 0.05]) {
        out.push(...bulbsAlong(atFront(frame, side, up, 0.1), atFront(frame, side, up, 3.3), 0.35));
      }
    }
    return out;
  }, [venue.sign.form, frame, w]);

  switch (venue.sign.form) {
    case 'neon-blade':
      return (
        <group>
          <mesh
            material={materials.cove}
            position={atFront(frame, 0, 4.05, 0.08)}
            rotation={[0, frame.rotationY, 0]}
          >
            <boxGeometry args={[w * 2.2, 0.07, 0.06]} />
          </mesh>
          <mesh
            material={materials.coveLow}
            position={atFront(frame, 0, 3.8, 0.08)}
            rotation={[0, frame.rotationY, 0]}
          >
            <boxGeometry args={[w * 2.2, 0.04, 0.06]} />
          </mesh>
          <SignPlane
            sign={textures.name}
            width={Math.min(w * 0.75, 8.4)}
            position={atFront(frame, 0, 6.0, 0.06)}
            rotationY={frame.rotationY}
            lit={lit}
            halo
            haloColour={venue.palette[venue.sign.letters]}
          />
          {textures.blade !== undefined && (
            <Blade
              sign={textures.blade}
              frame={frame}
              along={w / 2 + 1.2}
              up={7.4}
              lit={lit}
              height={6.4}
              haloColour={venue.palette[venue.sign.letters]}
            />
          )}
        </group>
      );
    case 'marquee':
      return (
        <group>
          <mesh
            material={materials.canopy}
            position={atFront(frame, 0, 4.5, 1.65)}
            rotation={[0, frame.rotationY, 0]}
          >
            <boxGeometry args={[w + 0.2, 1.3, 3.3]} />
          </mesh>
          <mesh
            material={materials.soffit}
            position={atFront(frame, 0, 3.84, 1.65)}
            rotation={[Math.PI / 2, 0, frame.rotationY]}
          >
            <planeGeometry args={[w, 3.2]} />
          </mesh>
          {textures.board !== undefined && (
            <SignPlane
              sign={textures.board}
              width={w - 0.6}
              position={atFront(frame, 0, 4.5, 3.32)}
              rotationY={frame.rotationY}
              lit={lit}
              glow={0.9}
            />
          )}
          <BulbOutline bulbs={marqueeBulbs} lit={lit > 0} chase />
          {textures.blade !== undefined && (
            <Blade
              sign={textures.blade}
              frame={frame}
              along={0}
              up={9.6}
              lit={lit}
              height={7.6}
              haloColour={venue.palette[venue.sign.letters]}
            />
          )}
        </group>
      );
    case 'halo':
      return (
        <SignPlane
          sign={textures.name}
          width={Math.min(w * 0.72, 5.6)}
          position={atFront(frame, 0, 3.98, 0.06)}
          rotationY={frame.rotationY}
          lit={lit}
          glow={1.8}
          halo
          haloColour={venue.palette[venue.sign.letters]}
        />
      );
    case 'awning':
      return (
        <group>
          <mesh
            material={materials.awning}
            position={atFront(frame, 0, 3.55, 0.8)}
            rotation={[0.42, frame.rotationY, 0, 'YXZ']}
          >
            <boxGeometry args={[w, 0.05, 1.9]} />
          </mesh>
          <mesh
            material={materials.awningUnder}
            position={atFront(frame, 0, 3.5, 0.8)}
            rotation={[0.42, frame.rotationY, 0, 'YXZ']}
          >
            <boxGeometry args={[w - 0.1, 0.01, 1.8]} />
          </mesh>
          <SignPlane
            sign={textures.name}
            width={Math.min(w * 0.55, 4.6)}
            position={atFront(frame, 0, 2.86, 1.7)}
            rotationY={frame.rotationY}
            lit={lit}
            glow={1.2}
          />
        </group>
      );
  }
}
