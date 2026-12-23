/**
 * The face of somebody who works a counter: the raccoon who stands there.
 *
 * A keeper is cast once (`CROWD_CASTING_KEEPERS`) and the street draws that
 * raccoon behind the counter, so the sheet shows the same one's portrait.
 * It is one small picture, asked for when the sheet opens; until it lands,
 * or if it never does, the frame round it stays quietly empty.
 */

import type { KeeperDef } from '@roomate/content';
import { Portrait } from '../../kit/Portrait.tsx';
import { keeperModel } from '../life/crowdCasting.ts';

export function KeeperFace({ keeper }: { readonly keeper: KeeperDef }): React.JSX.Element {
  return <Portrait characterId={keeperModel(keeper.id)} size="fill" label={keeper.name} />;
}
