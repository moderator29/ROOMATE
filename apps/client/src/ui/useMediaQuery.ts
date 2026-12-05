import { useEffect, useState } from 'react';

/** Subscribe to a media query. Re-renders when it starts or stops matching. */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);

  useEffect(() => {
    const list = window.matchMedia(query);
    const update = (): void => {
      setMatches(list.matches);
    };
    update();
    list.addEventListener('change', update);
    return () => {
      list.removeEventListener('change', update);
    };
  }, [query]);

  return matches;
}

/** The one breakpoint the shell switches layout on: phone below, room above. */
export const WIDE_QUERY = '(min-width: 768px)';

export function useIsWide(): boolean {
  return useMediaQuery(WIDE_QUERY);
}
