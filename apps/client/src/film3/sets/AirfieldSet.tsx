/** Placeholder while the set is built. */

import { FilmStage } from '../FilmStage.tsx';

export function AirfieldSet(): React.JSX.Element {
  return (
    <FilmStage shots={[{ from: 0, to: 999, keys: [{ t: 0, pos: [0, 2, 6], look: [0, 1, 0] }] }]}>
      <color attach="background" args={['#9fc4e8']} />
    </FilmStage>
  );
}
