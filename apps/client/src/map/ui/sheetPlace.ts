/**
 * Where a sheet's words are scrolled to when it turns to another page: the
 * list comes back where he left it, and everything else opens at its top.
 */

export interface SheetPlace {
  /** The page on show has been scrolled to here. */
  readonly scrolled: (page: string, top: number) => void;
  /** How far down a page opens. */
  readonly opensAt: (page: string) => number;
}

/** `keeps` is the one page whose place is kept. */
export function sheetPlace(keeps: string): SheetPlace {
  let kept = 0;
  return {
    scrolled: (page, top) => {
      if (page === keeps) kept = top;
    },
    opensAt: (page) => (page === keeps ? kept : 0),
  };
}
