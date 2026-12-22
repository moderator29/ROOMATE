/**
 * Everything around him: what is best to do now, with the reason, then each
 * thing in reach and each a few steps away, shown as itself.
 *
 * One tap does it. A far one walks him there first and does it when he
 * arrives, so a row says how far that is and never needs a second tap.
 */

import {
  ACTION_COPY,
  FLAT_3B,
  NEED_DISPLAY,
  formatNumber,
  interiorAt,
  objectHeading,
  objectLabel,
  t,
  type InteractionDef,
  type InteractionVerb,
} from '@roomate/content';
import type { Interactable } from '@roomate/sim';
import { ArrowRight } from '../../ui/icons/index.ts';
import { Sheet, vars } from '../../ui/index.ts';
import { useGameStore } from '../../game/store.ts';
import { usePlace } from '../../world/place/placeStore.ts';
import { markFor } from '../verbIcon.ts';
import { bestNow, type Why } from './bestNow.ts';
import { pictureOf } from './pictures.ts';
import styles from './around.module.css';

export interface AroundSheetProps {
  readonly open: boolean;
  readonly near: readonly Interactable[];
  readonly far: readonly Interactable[];
  readonly onClose: () => void;
  readonly onPick: (objectId: string, verb: InteractionVerb) => void;
}

/** The thing itself, with the mark of what he would do to it on its corner. */
function Thing({
  item,
  def,
}: {
  readonly item: Interactable;
  readonly def: InteractionDef;
}): React.JSX.Element {
  const Mark = markFor(def.id, def.verb);
  const interior = usePlace((s) => interiorAt(s.place)?.id ?? FLAT_3B.id);
  const picture = pictureOf(interior, item.objectId);
  return (
    <span className={styles.thing} aria-hidden>
      {picture === null ? (
        <Mark size={24} />
      ) : (
        <>
          <img src={picture} alt="" width={48} height={48} decoding="async" draggable={false} />
          <span className={styles.mark}>
            <Mark size={14} />
          </span>
        </>
      )}
    </span>
  );
}

function whyLine(why: Why): string {
  if (why.kind === 'mess') return t('around.why.mess');
  return t(`around.why.${why.kind}`, { need: NEED_DISPLAY[why.need].label });
}

function away(metres: number, near: boolean): string {
  return near
    ? t('around.here')
    : t('around.metres', { metres: formatNumber(Math.max(1, Math.round(metres))) });
}

export function AroundSheet({
  open,
  near,
  far,
  onClose,
  onPick,
}: AroundSheetProps): React.JSX.Element {
  const needs = useGameStore((s) => s.needs);
  const cleanliness = useGameStore((s) => s.household.cleanliness);
  const around = [...near, ...far];
  const first = around[0];
  const reach = new Set(near.map((item) => item.objectId));
  const best = open ? bestNow(around, needs, cleanliness) : null;
  /* One thing to do with each thing first, so the top of the list is a room and
     not five verbs of one cooker; what else each is good for comes after. */
  const left = around.map((item) => ({
    item,
    defs: item.interactions.filter((def) => item !== best?.item || def !== best.def),
    /* The best thing has had its turn at the top already. */
    lead: item === best?.item ? 0 : 1,
  }));
  const each = left.flatMap(({ item, defs, lead }) =>
    defs.slice(0, lead).map((def) => ({ item, def })),
  );
  const more = left.flatMap(({ item, defs, lead }) =>
    defs.slice(lead).map((def) => ({ item, def })),
  );

  const pick = (item: Interactable, def: InteractionDef) => (): void => {
    onClose();
    onPick(item.objectId, def.verb);
  };

  const rowOf = (
    { item, def }: { readonly item: Interactable; readonly def: InteractionDef },
    index: number,
  ): React.JSX.Element => {
    const inReach = reach.has(item.objectId);
    return (
      <li key={`${item.objectId}-${def.id}`} style={vars({ '--i': String(Math.min(index, 5)) })}>
        <button
          type="button"
          className={styles.row}
          data-testid={inReach ? 'choice-near' : 'choice-far'}
          aria-label={[def.tag, objectLabel(item.kind), away(item.distance, inReach)]
            .filter((part) => part !== undefined)
            .join(', ')}
          onClick={pick(item, def)}
        >
          <Thing item={item} def={def} />
          <span className={styles.text}>
            <span className={styles.name}>{def.tag}</span>
            <span className={styles.line}>{def.label}</span>
          </span>
          <span className={styles.away}>{away(item.distance, inReach)}</span>
        </button>
      </li>
    );
  };

  return (
    <Sheet
      open={open}
      title={
        around.length === 1 && first !== undefined
          ? (objectHeading(first.kind) ?? ACTION_COPY.aroundYou)
          : ACTION_COPY.aroundYou
      }
      onClose={onClose}
      testId="verb-sheet"
      half
    >
      {best === null ? null : (
        <button
          type="button"
          className={styles.best}
          onClick={pick(best.item, best.def)}
          data-testid="choice-best"
        >
          <Thing item={best.item} def={best.def} />
          <span className={styles.text}>
            <span className={styles.why}>
              {whyLine(best.why)}
              {reach.has(best.item.objectId) ? null : ` · ${away(best.item.distance, false)}`}
            </span>
            <span className={styles.bestName}>{best.def.tag}</span>
            <span className={styles.line}>{best.def.label}</span>
          </span>
          <span className={styles.do} aria-hidden>
            <ArrowRight size={22} />
          </span>
        </button>
      )}
      <ul className={styles.list}>{each.map(rowOf)}</ul>
      {more.length === 0 || (each.length === 0 && best === null) ? null : (
        <h3 className={styles.more}>{t('around.more')}</h3>
      )}
      <ul className={styles.list}>{more.map(rowOf)}</ul>
    </Sheet>
  );
}
