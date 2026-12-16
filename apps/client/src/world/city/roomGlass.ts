/**
 * Rooms behind the glass: interior mapping on the tower facades.
 *
 * A real glass tower is not a mirror with a picture of windows on it. Up
 * close, through every pane, there is a room: a ceiling with its light
 * panels, a floor, side walls, blinds half down, some rooms lit by day and
 * most of them lit at night. That depth, shifting as the camera moves, is
 * most of what makes a facade read as a building rather than a texture
 * (`docs/REAL-CITY.md`, "lit rooms behind the windows").
 *
 * Each pane's room is a box behind the wall, a bay (or a few bays) wide and
 * a storey tall. The fragment casts the view ray into it and shades
 * whichever face it hits. No geometry, no extra texture, no extra draw:
 * a few dozen instructions on the fragments the surface map marks as glass
 * (its alpha channel, written by `facadeMaps.ts`).
 *
 * The room's light comes from two places: a dim daylight share that keeps
 * the glass from being a flat mirror, and the facade's own lit-room map,
 * which by day picks out a few lit offices and at night lights most floors.
 * Above the shops, who is home decides it instead (`TOWER_ROOMS.occupancy`):
 * flats light as a whole, stretches of a floor go dark, most light is
 * warm, some cool, every flat at its own brightness, so no two towers light
 * the same grid.
 */

import { Color, type Material, type WebGLProgramParametersWithUniforms } from 'three';
import { TOWER_ROOMS, type TowerFacadeDef } from '@roomate/content';

export interface RoomUniforms {
  readonly uRoomCells: { value: [number, number] };
  readonly uRoomSize: { value: [number, number, number] };
  readonly uRoomDay: { value: number };
  readonly uReveal: { value: [number, number] };
  /** 1 where occupancy lights the rooms, 0 for the shops' own interiors. */
  readonly uOccOn: { value: number };
  /** Rooms to a flat, rooms to a stretch, dark stretch share, dark flat share. */
  readonly uOccShares: { value: [number, number, number, number] };
  readonly uOccCool: { value: number };
  readonly uOccWarm: { value: Color };
  readonly uOccCoolLight: { value: Color };
  readonly uOccLevel: { value: [number, number] };
}

/** The uniforms for one facade family; `day` is set each frame. */
export function roomUniforms(def: TowerFacadeDef, storey: number): RoomUniforms {
  const roomBays = def.bay < 2 ? TOWER_ROOMS.curtainBays : 1;
  const occ = TOWER_ROOMS.occupancy;
  return {
    uRoomCells: { value: [def.bays / roomBays, def.storeys] },
    uRoomSize: { value: [def.bay * roomBays, storey, TOWER_ROOMS.depthM] },
    uRoomDay: { value: TOWER_ROOMS.day },
    uReveal: { value: [TOWER_ROOMS.revealM, TOWER_ROOMS.revealShade] },
    uOccOn: { value: def.interior ? 0 : 1 },
    uOccShares: { value: [occ.flatRooms, occ.stretchRooms, occ.darkStretch, occ.darkFlat] },
    uOccCool: { value: occ.cool },
    uOccWarm: { value: new Color(occ.warm) },
    uOccCoolLight: { value: new Color(occ.coolLight) },
    uOccLevel: { value: [occ.level[0], occ.level[1]] },
  };
}

const DECLARE = /* glsl */ `
uniform vec2 uRoomCells;
uniform vec3 uRoomSize;
uniform float uRoomDay;
uniform vec2 uReveal;
uniform float uOccOn;
uniform vec4 uOccShares;
uniform float uOccCool;
uniform vec3 uOccWarm;
uniform vec3 uOccCoolLight;
uniform vec2 uOccLevel;
float roomHash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
`;

/*
 * After the emissive map: \`totalEmissiveRadiance\` already holds the lit-room
 * map's light for this pixel. On glass it becomes the room's light, shaded
 * by where the view ray lands, plus the dim daylight share.
 */
const ROOM = /* glsl */ `
#if defined( USE_METALNESSMAP ) && defined( USE_MAP )
{
  float roomGlass = texture2D( metalnessMap, vMetalnessMapUv ).a;
  if ( roomGlass > 0.5 ) {
    vec3 n = normalize( vNormal );
    vec3 upV = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
    vec3 t = cross( upV, n );
    float tl = length( t );
    if ( tl > 0.2 ) {
      t /= tl;
      vec3 b = cross( n, t );
      vec3 rd = normalize( -vViewPosition );
      vec3 r = vec3( dot( rd, t ), dot( rd, b ), -dot( rd, n ) ) / uRoomSize;
      /*
       * The reveal: the glass is set uReveal.x metres back in the wall. Walk
       * the view ray back out to the wall's face; where it comes out on the
       * wall rather than the opening, this pixel shows the side of the
       * hole (stone in shade, not glass, not a room).
       */
      vec2 back = -r.xy / max( r.z * uRoomSize.z, 0.05 ) * uReveal.x / uRoomCells;
      bool reveal = texture2D( metalnessMap, vMetalnessMapUv + back ).a < 0.5;
      if ( reveal ) {
        vec3 side = texture2D( map, vMapUv + back ).rgb;
        #ifdef USE_COLOR
        side *= vColor.rgb;
        #endif
        diffuseColor.rgb = side * uReveal.y;
        metalnessFactor = 0.0;
        roughnessFactor = 0.85;
        totalEmissiveRadiance = vec3( 0.0 );
      } else {
      vec2 cell = vMapUv * uRoomCells;
      vec2 id = floor( cell );
      vec2 p = fract( cell );
      float seed = roomHash( id );
      vec3 safe = sign( r ) * max( abs( r ), vec3( 1e-4 ) );
      float tx = ( r.x > 0.0 ? 1.0 - p.x : -p.x ) / safe.x;
      float ty = ( r.y > 0.0 ? 1.0 - p.y : -p.y ) / safe.y;
      float tz = 1.0 / max( r.z, 1e-4 );
      float th = min( tx, min( ty, tz ) );
      vec3 h = vec3( p, 0.0 ) + r * th;
      vec3 wall = mix( vec3( 0.62, 0.6, 0.57 ), vec3( 0.48, 0.52, 0.56 ), roomHash( id + 7.1 ) );
      vec3 room;
      if ( th == tz ) {
        /* The back wall: a door or a partition in some rooms. */
        float part = step( 0.55, roomHash( id + 3.3 ) ) * step( abs( h.x - 0.5 ), 0.18 ) * step( h.y, 0.75 );
        room = wall * mix( 0.8, 0.45, part );
      } else if ( th == ty && r.y > 0.0 ) {
        /* The ceiling, with a row of light panels down the room. */
        vec2 grid = fract( vec2( h.x * 2.0, h.z * 3.0 ) );
        float panel = step( 0.2, grid.x ) * step( grid.x, 0.8 ) * step( 0.3, grid.y ) * step( grid.y, 0.7 );
        room = vec3( 0.82 ) + panel * vec3( 1.6, 1.55, 1.45 );
      } else if ( th == ty ) {
        /* The floor: dark, a desk-height band of clutter near the glass. */
        room = mix( vec3( 0.22, 0.2, 0.18 ), vec3( 0.32, 0.3, 0.28 ), roomHash( id + 1.7 ) );
      } else {
        room = wall * 0.75;
      }
      /* Deeper is darker; a little contact shade into the corners. */
      room *= mix( 1.0, 0.45, clamp( h.z, 0.0, 1.0 ) );
      /*
       * Furnished (16 December, the founder's order: lit rooms with things
       * in them). Offices have a desk row with screens, and someone at a
       * desk; homes have a sofa facing a television, a lamp in the corner.
       * Each piece is a card standing at its own depth, so it slides
       * against the back wall as the camera moves, like the real thing.
       */
      float isHome = step( 0.5, roomHash( id + 5.3 ) );
      vec3 glowAdd = vec3( 0.0 );
      float cardD = mix( 0.42, 0.62, isHome );
      float tc = cardD / max( r.z, 1e-4 );
      vec2 q = p + r.xy * tc;
      bool onCard = false;
      if ( tc < th && q.x > 0.0 && q.x < 1.0 ) {
        if ( isHome < 0.5 ) {
          /* The desk: a lit top edge over a dark front panel. */
          if ( q.y < 0.3 && q.x > 0.08 && q.x < 0.92 ) {
            room = q.y > 0.26 ? vec3( 0.66, 0.6, 0.52 ) : vec3( 0.2, 0.21, 0.23 );
            onCard = true;
          }
          /* Two screens on it, glowing. */
          float sx = abs( fract( q.x * 2.0 ) - 0.5 );
          if ( q.y > 0.3 && q.y < 0.45 && sx < 0.14 ) {
            room = vec3( 0.08 );
            onCard = true;
            if ( q.y > 0.315 && q.y < 0.435 && sx < 0.125 ) {
              glowAdd = mix( vec3( 0.55, 0.8, 1.0 ), vec3( 0.95, 0.95, 1.0 ), roomHash( id + 2.9 ) );
            }
          }
          /* Someone at the first desk in some offices: a raccoon's head and shoulders. */
          vec2 who = q - vec2( 0.3, 0.38 );
          float sat = step( 0.55, roomHash( id + 12.7 ) );
          if ( sat > 0.5 && ( length( who * vec2( 1.0, 1.1 ) ) < 0.07
              || ( abs( who.x ) < 0.11 && who.y < -0.03 && who.y > -0.16 )
              || length( vec2( abs( who.x ) - 0.05, who.y - 0.065 ) ) < 0.025 ) ) {
            room = vec3( 0.32, 0.31, 0.3 );
            onCard = true;
          }
        } else {
          /* The sofa: arms, a back and a seat, in the flat's own fabric. */
          vec3 sofa = mix( vec3( 0.5, 0.36, 0.3 ), vec3( 0.32, 0.4, 0.5 ), roomHash( id + 21.4 ) );
          float arm = step( q.x, 0.24 ) + step( 0.76, q.x );
          if ( q.x > 0.16 && q.x < 0.84 && ( q.y < 0.17 || ( q.y < 0.28 && arm < 0.5 ) || ( q.y < 0.21 && arm > 0.5 ) ) ) {
            room = sofa * ( q.y < 0.17 ? 0.8 : 1.0 );
            onCard = true;
          }
        }
      }
      if ( !onCard && isHome > 0.5 && th == tz ) {
        /* The television on the back wall, on; a lamp's shade glowing in the corner. */
        if ( abs( h.x - 0.5 ) < 0.14 && h.y > 0.34 && h.y < 0.52 ) {
          room = vec3( 0.05 );
          if ( abs( h.x - 0.5 ) < 0.13 && h.y > 0.35 && h.y < 0.51 ) {
            glowAdd = mix( vec3( 0.35, 0.55, 1.0 ), vec3( 1.0, 0.55, 0.4 ), roomHash( id + 30.2 ) ) * 0.8;
          }
        }
        if ( length( ( h.xy - vec2( 0.12, 0.6 ) ) * vec2( 1.0, 1.6 ) ) < 0.07 ) glowAdd = vec3( 1.0, 0.8, 0.5 );
        /* A picture over the sofa. */
        if ( abs( h.x - 0.5 ) < 0.1 && h.y > 0.62 && h.y < 0.76 && roomHash( id + 33.3 ) > 0.4 ) {
          room = mix( vec3( 0.7, 0.5, 0.3 ), vec3( 0.3, 0.5, 0.6 ), roomHash( id + 34.1 ) );
        }
      }
      /* Blinds, drawn down by a share that differs room to room. */
      float blind = roomHash( id + 9.9 );
      float drawn = blind > 0.55 ? ( blind - 0.55 ) * 1.6 : 0.0;
      float slats = 0.85 + 0.15 * step( 0.5, fract( p.y * 40.0 ) );
      float behindBlind = step( 1.0 - drawn, p.y );
      vec3 lit = totalEmissiveRadiance;
      if ( uOccOn > 0.5 ) {
        /* Who is home: a stretch of the floor, then the flat, then its light. */
        float stretch = roomHash( vec2( floor( id.x / uOccShares.y ), id.y ) + 17.3 );
        vec2 flatId = vec2( floor( id.x / uOccShares.x ), id.y );
        float home = roomHash( flatId + 41.9 );
        float on = step( uOccShares.z, stretch ) * step( uOccShares.w, home );
        float tone = roomHash( flatId + 63.1 );
        vec3 light = tone < uOccCool ? uOccCoolLight : uOccWarm;
        float level = mix( uOccLevel.x, uOccLevel.y, roomHash( flatId + 88.4 ) );
        lit = emissive * light * level * on;
      }
      float day = uRoomDay * ( 0.55 + 0.9 * seed );
      /* Screens and shades give their own light, more of it when the room is lit. */
      float litLevel = dot( lit, vec3( 0.333 ) );
      vec3 inside = room * ( lit * 1.4 + vec3( day ) ) + glowAdd * ( 0.25 + litLevel * 1.6 ) * step( 0.02, litLevel + uRoomDay );
      vec3 blindLight = vec3( 0.7, 0.68, 0.64 ) * slats * ( dot( lit, vec3( 0.33 ) ) * 1.2 + uRoomDay * 1.3 );
      /* Grazing views see the sky in the glass, not the room. */
      float facing = clamp( dot( n, normalize( vViewPosition ) ), 0.0, 1.0 );
      float through = smoothstep( 0.05, 0.6, facing );
      vec3 seen = mix( inside, blindLight, behindBlind );
      /* Homes rather than offices in some rooms: curtains drawn to the sides, in a fabric of their own, lit through from behind. */
      float home = roomHash( id + 5.3 );
      if ( drawn == 0.0 && home > 0.5 ) {
        float open = 0.1 + 0.22 * roomHash( id + 6.1 );
        float edge = min( p.x, 1.0 - p.x );
        float curtain = 1.0 - step( open, edge );
        vec3 fabric = mix( vec3( 0.78, 0.62, 0.44 ), vec3( 0.55, 0.32, 0.28 ), roomHash( id + 4.4 ) );
        fabric = mix( fabric, vec3( 0.42, 0.5, 0.46 ), step( 0.8, roomHash( id + 8.2 ) ) );
        float folds = 0.78 + 0.22 * sin( p.x * 90.0 );
        vec3 cloth = fabric * folds * ( dot( lit, vec3( 0.33 ) ) * 1.5 + uRoomDay * 0.9 );
        seen = mix( seen, cloth, curtain );
        /* A pot plant on the sill in a few of them, dark against the room. */
        vec2 leaf = ( p - vec2( 0.5 + 0.25 * ( roomHash( id + 2.2 ) - 0.5 ), 0.12 ) ) * vec2( 1.0, 1.4 );
        float plant = step( 0.82, home ) * ( 1.0 - step( 0.1, length( leaf ) ) );
        seen = mix( seen, vec3( 0.04, 0.06, 0.04 ), plant );
      }
      totalEmissiveRadiance = seen * through;
      }
    }
  }
}
#endif
`;

/**
 * Patch a facade material's shader. Chains any patch already on it (the
 * haze), and keys the program by facade so each keeps its own uniforms.
 */
export function withRooms<M extends Material>(material: M, uniforms: RoomUniforms, key: string): M {
  const before = material.onBeforeCompile.bind(material);
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms, renderer) => {
    before(shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${DECLARE}\nvoid main() {`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${ROOM}`);
  };
  material.customProgramCacheKey = () => `rooms-${key}`;
  return material;
}
