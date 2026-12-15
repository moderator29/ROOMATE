import {
  Briefcase,
  Footprints,
  Hand,
  MapPin,
  Search,
  Undo2,
  Wallet,
  Zap,
  type IconComponent as LucideIcon,
} from '../ui/icons/index.ts';
import {
  COPILOT_ACTIONS,
  COPILOT_AVAILABILITY,
  COPILOT_UI,
  PLACE_PURPOSES,
  brandById,
  clockLabel,
  copilotControlById,
  formatCoinsFull,
  oddJobById,
  shiftById,
  type CopilotActionId,
  type CopilotControlId,
} from '@roomate/content';
import {
  openAt,
  registryPlaceSource,
  type CopilotCard,
  type CopilotPlace,
  type CopilotProposal,
} from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { cx } from '../ui/cx.ts';
import styles from './nosy.module.css';

const ICON = { size: 18, strokeWidth: 2.4, 'aria-hidden': true } as const;

const CONTROL_ICON: Readonly<Record<CopilotControlId, LucideIcon>> = {
  move: Footprints,
  run: Zap,
  act: Hand,
  zoom: Search,
  back: Undo2,
};

const ACTION_ICON: Readonly<Record<CopilotActionId, LucideIcon>> = {
  'show-on-map': MapPin,
  'open-wallet': Wallet,
  'open-job-board': Briefcase,
  'go-here': Footprints,
};

/**
 * One card, drawn from the record it cites and nothing else. A card has no
 * free text of its own: a place card is an id, looked up here in the same
 * registry Nosy read, so the interface cannot show a place Nosy invented.
 */
export function NosyCard({
  card,
  proposals,
  onAction,
}: {
  readonly card: CopilotCard;
  readonly proposals: readonly CopilotProposal[];
  readonly onAction: (proposal: CopilotProposal) => void;
}): React.JSX.Element | null {
  switch (card.kind) {
    case 'place': {
      const place = registryPlaceSource.byId(card.placeId);
      if (place === undefined) return null;
      const mine = proposals.filter(
        (p) => p.target.source === 'place' && p.target.id === card.placeId,
      );
      return (
        <article
          className={cx(styles.card, styles[`purpose-${place.purpose}`])}
          data-testid="nosy-card-place"
        >
          <header className={styles.cardHead}>
            <MapPin {...ICON} />
            <h3 className={styles.cardTitle}>{place.name}</h3>
            <PlaceTag place={place} here={card.here} />
          </header>
          <p className={styles.cardLine}>{place.line}</p>
          <BrandLine brandId={place.brandId} placeLine={place.line} />
          <ActionRow proposals={mine} onAction={onAction} />
        </article>
      );
    }
    case 'job': {
      const shift = card.job === 'shift' ? shiftById(card.jobId) : undefined;
      const odd = card.job === 'odd-job' ? oddJobById(card.jobId) : undefined;
      const job = shift ?? odd;
      if (job === undefined) return null;
      const hours =
        shift === undefined
          ? COPILOT_UI.anyTime
          : COPILOT_UI.hours(clockLabel(shift.opensHour * 60), clockLabel(shift.closesHour * 60));
      return (
        <article className={styles.card} data-testid="nosy-card-job">
          <header className={styles.cardHead}>
            <Briefcase {...ICON} />
            <h3 className={styles.cardTitle}>{job.name}</h3>
            <span className={cx(styles.tag, card.availability === 'now' && styles.tagLive)}>
              {COPILOT_AVAILABILITY[card.availability]}
            </span>
          </header>
          <p className={styles.cardLine}>{job.placeName}</p>
          <p className={styles.facts}>
            <span>{hours}</span>
            <span className={cx(styles.figure, styles.coin)}>
              {COPILOT_UI.pays(formatCoinsFull(job.payMinor))}
            </span>
          </p>
          {card.eligible === false ? (
            <p className={styles.cardNote}>{COPILOT_UI.notForYou}</p>
          ) : null}
        </article>
      );
    }
    case 'money':
      return (
        <article className={styles.card} data-testid="nosy-card-money">
          <dl className={styles.money}>
            {card.balanceMinor === undefined ? null : (
              <div>
                <dt>{COPILOT_UI.balance}</dt>
                <dd className={cx(styles.figure, styles.coin)}>
                  {formatCoinsFull(card.balanceMinor)}
                </dd>
              </div>
            )}
            <div>
              <dt>{COPILOT_UI.rent}</dt>
              <dd className={cx(styles.figure, styles.coin)}>{formatCoinsFull(card.rentMinor)}</dd>
            </div>
            {card.rentDay === undefined ? null : (
              <div>
                <dt>{COPILOT_UI.rentDay(card.rentDay)}</dt>
                <dd
                  className={cx(
                    styles.figure,
                    (card.shortMinor ?? 0) > 0 ? styles.short : styles.covered,
                  )}
                >
                  {(card.shortMinor ?? 0) > 0
                    ? `${COPILOT_UI.short} ${formatCoinsFull(card.shortMinor ?? 0)}`
                    : COPILOT_UI.covered}
                </dd>
              </div>
            )}
          </dl>
          <ActionRow
            proposals={proposals.filter((p) => p.target.source === 'wallet')}
            onAction={onAction}
          />
        </article>
      );
    case 'control': {
      const control = copilotControlById(card.controlId);
      if (control === undefined) return null;
      const Icon = CONTROL_ICON[control.id];
      return (
        <article className={styles.card} data-testid="nosy-card-control">
          <header className={styles.cardHead}>
            <Icon {...ICON} />
            <h3 className={styles.cardTitle}>{control.name}</h3>
          </header>
          <dl className={styles.controlRows}>
            <div>
              <dt>{COPILOT_UI.touch}</dt>
              <dd>{control.touch}</dd>
            </div>
            <div>
              <dt>{COPILOT_UI.keys}</dt>
              <dd>{control.keys}</dd>
            </div>
          </dl>
        </article>
      );
    }
  }
}

/** The brand's own tagline, when one trades here and it says something new. */
function BrandLine({
  brandId,
  placeLine,
}: {
  readonly brandId: string | undefined;
  readonly placeLine: string;
}): React.JSX.Element | null {
  const tagline = brandId === undefined ? undefined : brandById(brandId)?.tagline;
  if (tagline === undefined || tagline === placeLine) return null;
  return <p className={styles.brandLine}>{tagline}</p>;
}

/**
 * The one tag on a place card, most useful first: you are here, not open
 * yet, open or shut by its own hours at the game's hour, else what it is for.
 */
function PlaceTag({
  place,
  here,
}: {
  readonly place: CopilotPlace;
  readonly here: boolean;
}): React.JSX.Element {
  const minute = useGameStore((s) => Math.floor(s.clock.minuteOfDay / 15) * 15);
  if (here) return <span className={styles.tag}>{COPILOT_UI.youAreHere}</span>;
  if (place.status === 'listed') return <span className={styles.tag}>{COPILOT_UI.notOpenYet}</span>;
  if (place.hours !== undefined) {
    const open = openAt(place, minute);
    return (
      <span className={cx(styles.tag, open && styles.tagLive)} data-testid="nosy-place-hours">
        {open
          ? COPILOT_UI.openTill(clockLabel(place.hours.closes))
          : COPILOT_UI.opensAt(clockLabel(place.hours.opens))}
      </span>
    );
  }
  return <span className={styles.tag}>{PLACE_PURPOSES[place.purpose].label}</span>;
}

/** The keys under a card: looking ones plain, a consequential one marked as such. */
export function ActionRow({
  proposals,
  onAction,
}: {
  readonly proposals: readonly CopilotProposal[];
  readonly onAction: (proposal: CopilotProposal) => void;
}): React.JSX.Element | null {
  if (proposals.length === 0) return null;
  return (
    <div className={styles.actionRow}>
      {proposals.map((proposal) => {
        const def = COPILOT_ACTIONS.find((a) => a.id === proposal.action);
        if (def === undefined) return null;
        const Icon = ACTION_ICON[proposal.action];
        return (
          <button
            key={`${proposal.action}-${proposal.target.id}`}
            type="button"
            className={cx(styles.action, proposal.consequential && styles.actionWeighty)}
            onClick={() => {
              onAction(proposal);
            }}
            data-testid={`nosy-action-${proposal.action}`}
            data-confirm={proposal.confirm}
          >
            <Icon {...ICON} />
            <span>{def.label}</span>
          </button>
        );
      })}
    </div>
  );
}
