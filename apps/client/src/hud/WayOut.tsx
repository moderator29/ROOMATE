/**
 * The right edge's middle rung: where you are, and every way out of it.
 *
 * The founder circled this corner on the flat at 844x390. It was three gold
 * pills of equal weight — the door, the block view and the thing in reach —
 * stacked under a wheel, each one its own island with its own outline, none
 * of them saying where it led. Three primaries is no primary, and a door
 * that only says "Out to the landing" never answers the question a player
 * actually has in that corner: where am I, and where can I go from here.
 *
 * So the ways out stop being pills and become one panel, read top to bottom:
 *
 *   YOU ARE IN        Flat 3B          <- where am I
 *   [door]  Out to the landing         <- where can I go, and what is through it
 *           The third-floor landing
 *   [block] The block                  <- the building, from the inside
 *           Number 14, Market Row
 *
 * and the one gold button below it stays the only gold on the screen,
 * because it is the only thing that acts on what is here.
 *
 * It knows no rules: the portals in reach are handed to it, taking one is
 * the caller's job, and a shut door is refused by the place store exactly as
 * it was before.
 */

import { useState } from 'react';
import { Building2, DoorClosed, DoorOpen, Footprints, MoveVertical } from 'lucide-react';
import { BLOCK_COPY, t, type InteriorObjectDef, type PortalDef } from '@roomate/content';
import { placeId } from '@roomate/world';
import { tap } from '../ui/index.ts';
import { cx } from '../ui/cx.ts';
import { BlockView } from '../world/building/BlockView.tsx';
import { WORLD } from '../world/place/arrive.ts';
import { noteAdds } from '../world/place/PortalPrompt.tsx';
import { usePlace } from '../world/place/placeStore.ts';
import type { PortalInReach } from '../world/place/usePortals.ts';
import styles from './wayOut.module.css';

const ICON = {
  door: <DoorOpen size={20} strokeWidth={2.6} aria-hidden />,
  street: <DoorOpen size={20} strokeWidth={2.6} aria-hidden />,
  stair: <Footprints size={20} strokeWidth={2.6} aria-hidden />,
  lift: <MoveVertical size={20} strokeWidth={2.6} aria-hidden />,
} as const;

/** At most this many ways out at once: a stair and a lift together is three. */
const MOST = 3;

export interface WayOutProps {
  /** Where the player is standing. */
  readonly place: string;
  /** The ways out within reach, nearest first. */
  readonly portals: readonly PortalInReach[];
  /** The hour of the game's day, 0 to 24. The block view reads it. */
  readonly hour: number;
  /** What the player bought and put down, for the block view's cutaway. */
  readonly extras?: readonly InteriorObjectDef[];
  /** True inside Number 14, where the whole building can be looked at. */
  readonly block?: boolean;
  /** True in the flat, where the action cluster already owns the bottom. */
  readonly raised?: boolean;
  readonly onTake: (portal: PortalDef) => void;
}

/** The name of a place, off the same world graph the map and the title read. */
function nameOf(place: string | null): string | null {
  if (place === null) return null;
  return WORLD.nodes.get(placeId(...place.split('/')))?.name ?? null;
}

/**
 * The second line of a row: what is on the other side.
 *
 * The portal's own note first, where it adds something the label does not
 * already say — "Three flights down", "Ground floor". Otherwise the name of
 * the place it opens onto, which is the whole point of the panel: a door
 * that names its destination is a route, and a door that does not is a door.
 */
function underOf(portal: PortalDef): string | null {
  if (portal.to === null) return null;
  if (portal.note !== undefined && noteAdds(portal.label, portal.note)) return portal.note;
  const name = nameOf(portal.to);
  return name === null || !noteAdds(portal.label, name) ? null : name;
}

export function WayOut({
  place,
  portals,
  hour,
  extras,
  block = false,
  raised = false,
  onTake,
}: WayOutProps): React.JSX.Element | null {
  const crossing = usePlace((s) => s.crossing);
  const refused = usePlace((s) => s.refused);
  const [blockOpen, setBlockOpen] = useState(false);
  const shown = portals.slice(0, MOST);
  const here = nameOf(place);

  if (shown.length === 0 && !block) return null;

  return (
    <>
      <nav
        className={cx(styles.rail, raised ? styles.raised : undefined)}
        data-testid="way-out"
        aria-label={t('wayout.aria')}
      >
        {here === null ? null : (
          <p className={styles.where}>
            <span className={styles.kicker}>{t('wayout.here')}</span>
            <span className={styles.here}>{here}</span>
          </p>
        )}

        {shown.map(({ portal }, index) => {
          const shut = portal.to === null;
          const under = underOf(portal);
          return (
            <button
              key={portal.id}
              type="button"
              className={cx(styles.row, shut ? styles.shut : undefined)}
              style={{ animationDelay: `${String(index * 50)}ms` }}
              disabled={crossing !== null}
              data-testid={`portal-${portal.id}`}
              onClick={() => {
                tap();
                onTake(portal);
              }}
            >
              <span className={cx(styles.tile, index === 0 && !shut ? styles.lead : undefined)}>
                {shut ? <DoorClosed size={20} strokeWidth={2.6} aria-hidden /> : ICON[portal.kind]}
              </span>
              <span className={styles.text}>
                <span className={styles.label}>{portal.label}</span>
                {under === null ? null : <span className={styles.under}>{under}</span>}
              </span>
            </button>
          );
        })}

        {/* A shut door answers inside the panel, under the row it belongs to,
            rather than as a line floating over the room. */}
        {refused === null ? null : (
          <p className={styles.refusal} data-testid="portal-refused" role="status">
            {refused.line}
          </p>
        )}

        {block ? (
          <button
            type="button"
            className={styles.row}
            data-testid="block-open"
            onClick={() => {
              tap();
              setBlockOpen(true);
            }}
          >
            <span className={styles.tile}>
              <Building2 size={20} strokeWidth={2.6} aria-hidden />
            </span>
            <span className={styles.text}>
              <span className={styles.label}>{BLOCK_COPY.title}</span>
              <span className={styles.under}>{BLOCK_COPY.subtitle}</span>
            </span>
          </button>
        ) : null}
      </nav>

      {blockOpen ? (
        <BlockView
          hour={hour}
          here={place}
          {...(extras === undefined ? {} : { extras })}
          onClose={() => {
            setBlockOpen(false);
          }}
        />
      ) : null}
    </>
  );
}
