/**
 * The outfits drawer in the wardrobe.
 *
 * The directive asks for saved outfits, and the one thing a short screen
 * cannot spare is height: a phone held sideways gives the wardrobe about 330
 * px, which the preview and the slot rows already fill. So the outfits are
 * not a new band across the screen — they are one more drawer in the row of
 * drawers that is already there, and cost nothing at all in height.
 *
 * It owns no rule. `useOutfits` keeps the notes and `planOutfit` works out
 * the moves; this draws them and says what happened. When a note names
 * something the player has since sold, the words say which piece is gone
 * rather than the card quietly showing one fewer mark — the founder's rule
 * is that a screen never pretends.
 */

import { useState } from 'react';
import { Check, Pencil, Shirt, Trash2 } from 'lucide-react';
import {
  OUTFIT_TUNING,
  buyable,
  formatList,
  formatNumber,
  outfitText,
} from '@roomate/content';
import { outfitFit } from '@roomate/sim';
import {
  Badge,
  Button,
  EmptyState,
  Field,
  IconButton,
  Modal,
  cx,
  feedback,
} from '../../ui/index.ts';
import { playSound } from '../../audio/index.ts';
import { useThings } from '../../state/things.ts';
import { useToasts } from '../../state/toasts.ts';
import { isOn, slotsOf, useOutfits, type SavedOutfit } from '../../state/outfits.ts';
import { ThingIcon } from '../parts/itemIcons.tsx';
import styles from './outfits.module.css';

/** The shop's own name for a piece, so two lists cannot print two names. */
function pieceName(itemId: string): string {
  return buyable(itemId)?.name ?? itemId;
}

/** What one card says about itself, under the name. */
function cardLine(fit: { wearable: number; named: number }): string {
  if (fit.named === 0) return outfitText('outfit.bare');
  if (fit.wearable < fit.named) {
    return outfitText('outfit.part', {
      wearable: formatNumber(fit.wearable),
      named: formatNumber(fit.named),
    });
  }
  if (fit.named === 1) return outfitText('outfit.slot');
  return outfitText('outfit.slots', { count: formatNumber(fit.named) });
}

export function OutfitRail(): React.JSX.Element {
  const inventory = useThings((s) => s.inventory);
  const outfits = useOutfits((s) => s.outfits);
  const keep = useOutfits((s) => s.keep);
  const wear = useOutfits((s) => s.wear);
  const rename = useOutfits((s) => s.rename);
  const forget = useOutfits((s) => s.forget);
  const toast = useToasts((s) => s.push);

  const [naming, setNaming] = useState<SavedOutfit | null>(null);
  const [draft, setDraft] = useState('');
  const [forgetting, setForgetting] = useState<SavedOutfit | null>(null);

  const full = outfits.length >= OUTFIT_TUNING.most;

  const onKeep = (): void => {
    const kept = keep();
    if (kept.ok) {
      toast(outfitText('outfit.saved', { name: kept.outfit.name }), 'success');
      feedback('confirm');
      return;
    }
    toast(
      kept.reason === 'full' ? outfitText('outfit.save.full') : outfitText('outfit.nothing'),
      'warning',
    );
    feedback('warning');
  };

  const onWear = (saved: SavedOutfit): void => {
    const put = wear(saved.id);
    if (!put.ok) {
      toast(outfitText('outfit.gone.all'), 'warning');
      feedback('warning');
      return;
    }
    if (put.missing.length > 0) {
      toast(
        outfitText('outfit.gone', {
          names: formatList(put.missing.map((gap) => pieceName(gap.itemId))),
        }),
        'warning',
      );
    } else if (put.moved) {
      toast(outfitText('outfit.worn', { name: saved.name }), 'success');
    }
    /*
     * The sound is the clothes, not the button: it plays only when something
     * actually moved. A tap that changes nothing is silent, and the game's
     * own voice for changing clothes is already `cloth`.
     */
    if (put.moved) playSound('cloth');
    feedback(put.moved ? 'confirm' : 'tap');
  };

  const onRenamed = (): void => {
    if (naming === null) return;
    const named = rename(naming.id, draft);
    if (!named.ok) {
      feedback('error');
      return;
    }
    setNaming(null);
    feedback('confirm');
  };

  const onForgot = (): void => {
    if (forgetting === null) return;
    forget(forgetting.id);
    toast(outfitText('outfit.forgot', { name: forgetting.name }), 'info');
    setForgetting(null);
    feedback('cancel');
  };

  return (
    <>
      <div className={styles.top}>
        <p className={styles.note}>{outfitText('outfit.note')}</p>
        <Button size="s" variant="primary" disabled={full} onClick={onKeep} testId="outfit-keep">
          {outfitText('outfit.save')}
        </Button>
      </div>

      {outfits.length === 0 ? (
        <EmptyState
          icon={<Shirt size={36} strokeWidth={2} />}
          title={outfitText('outfit.empty.title')}
          line={outfitText('outfit.empty.line')}
          testId="outfit-empty"
        />
      ) : (
        <ul className={styles.rail}>
          {outfits.map((saved) => {
            const fit = outfitFit(inventory, saved.outfit);
            const on = isOn(saved.outfit, inventory);
            return (
              <li
                key={saved.id}
                className={cx(styles.card, on && styles.cardOn)}
                data-testid={`outfit-card-${saved.id}`}
              >
                <div className={styles.head}>
                  <span className={styles.name}>{saved.name}</span>
                  {on ? (
                    <Badge tone="jade" label={outfitText('outfit.heading')}>
                      {outfitText('outfit.wearing')}
                    </Badge>
                  ) : null}
                </div>

                <ul className={styles.marks} aria-hidden="true">
                  {slotsOf(saved.outfit).map((piece) => (
                    <li key={piece.slot} className={styles.mark}>
                      <ThingIcon itemId={piece.itemId} />
                    </li>
                  ))}
                </ul>

                <span className={cx(styles.line, fit.wearable < fit.named && styles.lineShort)}>
                  {cardLine(fit)}
                </span>

                <div className={styles.keys}>
                  <Button
                    size="s"
                    variant={on ? 'secondary' : 'primary'}
                    icon={on ? <Check size={16} strokeWidth={2.6} /> : undefined}
                    onClick={() => {
                      onWear(saved);
                    }}
                    testId={`outfit-wear-${saved.id}`}
                  >
                    {on ? outfitText('outfit.wearing') : outfitText('outfit.wear')}
                  </Button>
                  <IconButton
                    label={outfitText('outfit.rename')}
                    icon={<Pencil size={16} strokeWidth={2.6} />}
                    onClick={() => {
                      setDraft(saved.name);
                      setNaming(saved);
                    }}
                    testId={`outfit-rename-${saved.id}`}
                  />
                  <IconButton
                    tone="danger"
                    label={outfitText('outfit.forget')}
                    icon={<Trash2 size={16} strokeWidth={2.6} />}
                    onClick={() => {
                      setForgetting(saved);
                    }}
                    testId={`outfit-forget-${saved.id}`}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        open={naming !== null}
        title={outfitText('outfit.rename.title')}
        onClose={() => {
          setNaming(null);
        }}
        testId="outfit-rename-modal"
        actions={
          <Button variant="primary" onClick={onRenamed} testId="outfit-rename-save">
            {outfitText('outfit.rename.save')}
          </Button>
        }
      >
        <Field
          label={outfitText('outfit.rename.title')}
          value={draft}
          onChange={setDraft}
          maxLength={OUTFIT_TUNING.longestName}
          showCount
          testId="outfit-name"
        />
      </Modal>

      <Modal
        open={forgetting !== null}
        title={outfitText('outfit.forget.title', { name: forgetting?.name ?? '' })}
        onClose={() => {
          setForgetting(null);
        }}
        testId="outfit-forget-modal"
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setForgetting(null);
              }}
              testId="outfit-forget-no"
            >
              {outfitText('outfit.forget.no')}
            </Button>
            <Button variant="danger" onClick={onForgot} testId="outfit-forget-yes">
              {outfitText('outfit.forget.yes')}
            </Button>
          </>
        }
      >
        <p className={styles.note}>{outfitText('outfit.forget.line')}</p>
      </Modal>
    </>
  );
}
