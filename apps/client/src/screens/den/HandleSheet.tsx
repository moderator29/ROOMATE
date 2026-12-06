/**
 * Changing your handle.
 *
 * The handle is how coins reach a player, so the rule for what one may be is
 * the wallet's rule and not this screen's: `isUsername` in `packages/sim`
 * decides, and the store refuses anything it would not accept. The sheet's
 * only job is to say so in one friendly line and let the player try again.
 */

import { useEffect, useState } from 'react';
import { isUsername, normaliseUsername } from '@roomate/sim';
import { t } from '@roomate/content';
import { Button, Field, Sheet } from '../../ui/index.ts';
import { useProfile } from '../../state/profile.ts';
import { useToasts } from '../../state/toasts.ts';
import styles from './DenScreen.module.css';

/** The wallet's own bounds, so the field cannot take what it would refuse. */
const HANDLE_MAX = 20;

export interface HandleSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

export function HandleSheet({ open, onClose }: HandleSheetProps): React.JSX.Element {
  const handle = useProfile((s) => s.handle);
  const setHandle = useProfile((s) => s.setHandle);
  const pushToast = useToasts((s) => s.push);
  const [draft, setDraft] = useState(handle);
  const [refusal, setRefusal] = useState<string | null>(null);

  // Opening the sheet starts from what the player has now, not from whatever
  // they typed and abandoned the last time.
  useEffect(() => {
    if (open) {
      setDraft(handle);
      setRefusal(null);
    }
  }, [open, handle]);

  const typed = normaliseUsername(draft);
  const unchanged = typed === handle && handle !== '';
  const acceptable = isUsername(draft);

  const keep = (): void => {
    if (unchanged) {
      setRefusal(t('den.handle.same'));
      return;
    }
    if (!acceptable) {
      setRefusal(t('den.handle.bad'));
      return;
    }
    if (!setHandle(draft)) {
      // The store and `isUsername` agree, so this is a save that did not
      // happen rather than a handle that was refused. Say which, and leave
      // what they typed where it is so one more press is all it costs.
      setRefusal(t('den.handle.failed'));
      return;
    }
    pushToast(t('den.handle.saved'));
    onClose();
  };

  return (
    <Sheet open={open} title={t('den.handle.title')} onClose={onClose} testId="den-handle-sheet">
      <div className={styles.sheet}>
        <Field
          label={t('den.handle.label')}
          value={draft}
          onChange={(value) => {
            setDraft(value);
            setRefusal(null);
          }}
          placeholder={t('den.handle.placeholder')}
          hint={t('den.handle.hint')}
          error={refusal}
          maxLength={HANDLE_MAX}
          showCount
          testId="den-handle-field"
        />
        <div className={styles.sheetActions}>
          <Button variant="secondary" block onClick={onClose} testId="den-handle-cancel">
            {t('den.handle.cancel')}
          </Button>
          <Button
            block
            disabled={draft.trim() === ''}
            onClick={keep}
            testId="den-handle-save"
          >
            {t('den.handle.save')}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
