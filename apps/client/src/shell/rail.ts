/**
 * Where the shell's rail is drawn: from 1180 px wide only (critique A-5).
 * On a phone or a tablet the back key, the phone and Home's hotbar are the
 * navigation. `ScreenSheet.module.css` writes the same width, because a
 * media query cannot read a constant.
 */
export const RAIL_QUERY = '(min-width: 1180px)';
