/**
 * What he is carrying, one press from how he feels. Using a thing shuts the
 * sheet, so the player sees him do it. The kitchen's own shelves are the
 * larder's, and the way to them stands at the foot.
 */

import { larderText, t } from '@roomate/content';
import { Refrigerator } from '../../ui/icons/index.ts';
import { Sheet } from '../../ui/index.ts';
import { List, Row } from '../../kit/index.ts';
import { useRouter } from '../../state/router.ts';
import { Pockets } from '../../screens/parts/Pockets.tsx';
import styles from './pockets.module.css';

export interface PocketsSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

export function PocketsSheet({ open, onClose }: PocketsSheetProps): React.JSX.Element {
  const go = useRouter((s) => s.go);
  return (
    <Sheet open={open} title={t('flat.pockets.title')} onClose={onClose} testId="pockets-sheet">
      <Pockets onUsed={onClose} />
      <div className={styles.end}>
        <List>
          <Row
            icon={Refrigerator}
            title={larderText('larder.title')}
            detail={t('flat.pockets.larder')}
            onClick={() => {
              onClose();
              go('larder');
            }}
            testId="pockets-larder"
          />
        </List>
      </div>
    </Sheet>
  );
}
