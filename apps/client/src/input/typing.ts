/**
 * True while a keystroke belongs to something the player is writing in.
 *
 * Every game key on a keyboard (W, A, S and D, space, the zoom keys, the
 * slash for Nosy, the HUD toggle, Escape) asks this first, so a name, a
 * chat line or a search never loses its letters to the flat (UI-330).
 *
 * Read by shape rather than by `instanceof`, so the rule is testable
 * without a browser and holds for elements from another frame.
 */
const FIELDS: ReadonlySet<string> = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

interface ElementLike {
  readonly tagName?: unknown;
  readonly isContentEditable?: unknown;
}

export function isTyping(target: EventTarget | ElementLike | null): boolean {
  if (target === null || typeof target !== 'object') return false;
  const element = target as ElementLike;
  if (element.isContentEditable === true) return true;
  return typeof element.tagName === 'string' && FIELDS.has(element.tagName.toUpperCase());
}
