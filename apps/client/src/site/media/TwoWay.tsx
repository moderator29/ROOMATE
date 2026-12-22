/** One picture in its wide or its upright composition, by the shape of the screen. */

import type { TwoWays } from './landingPictures.ts';

/** The same test `@media` uses in the landing's sheets. */
export const UPRIGHT = '(max-aspect-ratio: 1/1)';

export interface TwoWayProps {
  readonly picture: TwoWays;
  readonly alt: string;
  readonly className?: string | undefined;
  /** The first thing on the page: fetched before anything else. */
  readonly first?: boolean | undefined;
  readonly onLoad?: (() => void) | undefined;
}

export function TwoWay({ picture, alt, className, first, onLoad }: TwoWayProps): React.JSX.Element {
  return (
    <picture>
      <source media={UPRIGHT} srcSet={picture.tall} />
      <img
        className={className}
        src={picture.wide}
        alt={alt}
        onLoad={onLoad}
        decoding="async"
        loading={first === true ? 'eager' : 'lazy'}
        fetchPriority={first === true ? 'high' : 'auto'}
      />
    </picture>
  );
}
