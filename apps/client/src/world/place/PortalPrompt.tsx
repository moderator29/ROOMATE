/**
 * The ways out of wherever the player is standing.
 *
 * One pill per portal in reach, nearest first, in the same thumb column the
 * flat's action button uses. A portal that will not open gets a pill too —
 * quiet rather than gold — and tapping it says why in one line. The world
 * directive forbids the alternative by name: an unopenable door with no
 * explanation.
 */

import { DoorOpen, DoorClosed, MoveVertical, Footprints } from '../../ui/icons/index.ts';
import type { PortalKind } from '@roomate/content';
import { tap } from '../../ui/index.ts';
import { cx } from '../../ui/cx.ts';
import { usePlace } from './placeStore.ts';
import type { PortalInReach } from './usePortals.ts';
import styles from './portals.module.css';

const ICON: Readonly<Record<PortalKind, React.JSX.Element>> = {
  door: <DoorOpen size={20} strokeWidth={2.6} aria-hidden />,
  street: <DoorOpen size={20} strokeWidth={2.6} aria-hidden />,
  stair: <Footprints size={20} strokeWidth={2.6} aria-hidden />,
  lift: <MoveVertical size={20} strokeWidth={2.6} aria-hidden />,
};

const SHUT = <DoorClosed size={20} strokeWidth={2.6} aria-hidden />;

export interface PortalPromptProps {
  readonly portals: readonly PortalInReach[];
  /** True in the flat, where the action cluster already owns the bottom. */
  readonly raised?: boolean;
  /** Called when a portal is taken, for the sound and the camera. */
  readonly onTake: (portal: PortalInReach['portal']) => void;
}

/** At most this many pills at once: a lift and a stair together is three. */
const MOST = 3;

/**
 * Whether the small line under a pill is worth printing.
 *
 * The door home read `Into Number 14` over `Number 14` — the same name
 * twice, one of them in grey, which is how a label looks when nobody has
 * read it out loud. The note is there to add the thing the label leaves
 * out: which floor a lift stops at, which street a door opens onto. When it
 * only repeats the label it is dropped, the way `objectSubtitle` drops a
 * second line that says the same as the first.
 */
export function noteAdds(label: string, note: string): boolean {
  const plain = (text: string): string =>
    text
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, '')
      .replace(/^(into|out to|to|the|a|an)\s+/, '')
      .trim();
  const a = plain(label);
  const b = plain(note);
  return b !== '' && !a.includes(b) && !b.includes(a);
}

export function PortalPrompt({
  portals,
  raised = false,
  onTake,
}: PortalPromptProps): React.JSX.Element | null {
  const crossing = usePlace((s) => s.crossing);
  const refused = usePlace((s) => s.refused);
  const shown = portals.slice(0, MOST);

  if (shown.length === 0 && refused === null) return null;

  return (
    <>
      {refused === null ? null : (
        <p className={styles.refusal} data-testid="portal-refused" role="status">
          {refused.line}
        </p>
      )}
      <div
        className={cx(styles.portals, raised ? styles.raised : undefined)}
        data-testid="portal-prompt"
      >
        {shown.map(({ portal }, index) => (
          <button
            key={portal.id}
            type="button"
            className={cx(styles.portal, portal.to === null ? styles.shut : undefined)}
            style={{ animationDelay: `${String(index * 50)}ms` }}
            disabled={crossing !== null}
            data-testid={`portal-${portal.id}`}
            onClick={() => {
              tap();
              onTake(portal);
            }}
          >
            <span className={styles.icon}>{portal.to === null ? SHUT : ICON[portal.kind]}</span>
            <span className={styles.text}>
              <span>{portal.label}</span>
              {portal.note === undefined ||
              portal.to === null ||
              !noteAdds(portal.label, portal.note) ? null : (
                <span className={styles.note}>{portal.note}</span>
              )}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
