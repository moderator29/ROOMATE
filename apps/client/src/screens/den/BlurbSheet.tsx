/**
 * The one line about you that everybody in the block sees.
 *
 * Twelve words is the house limit for a line a player reads in game, so the
 * field holds a little over that and counts down. There is nothing to refuse
 * here: an empty line is a player who would rather say nothing, which the
 * Den draws as its own quiet sentence.
 */

import { useEffect, useState } from 'react';
import { t } from '@roomate/content';
import { Button, Field, Sheet } from '../../ui/index.ts';
import { BLURB_MAX, useProfile } from '../../state/profile.ts';
import { useToasts } from '../../state/toasts.ts';
import styles from './DenScreen.module.css';

export interface BlurbSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

export function BlurbSheet({ open, onClose }: BlurbSheetProps): React.JSX.Element {
  const blurb = useProfile((s) => s.blurb);
  const setBlurb = useProfile((s) => s.setBlurb);
  const pushToast = useToasts((s) => s.push);
  const [draft, setDraft] = useState(blurb);

  useEffect(() => {
    if (open) setDraft(blurb);
  }, [open, blurb]);

  return (
    <Sheet open={open} title={t('den.blurb.title')} onClose={onClose} testId="den-blurb-sheet">
      <div className={styles.sheet}>
        <Field
          label={t('den.blurb.label')}
          value={draft}
          onChange={setDraft}
          placeholder={t('den.blurb.placeholder')}
          hint={t('den.blurb.hint')}
          maxLength={BLURB_MAX}
          showCount
          testId="den-blurb-field"
        />
        <div className={styles.sheetActions}>
          <Button variant="secondary" block onClick={onClose} testId="den-blurb-cancel">
            {t('den.handle.cancel')}
          </Button>
          <Button
            block
            onClick={() => {
              setBlurb(draft);
              pushToast(t('den.blurb.saved'));
              onClose();
            }}
            testId="den-blurb-save"
          >
            {t('den.blurb.save')}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
