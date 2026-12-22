/** The section a reader asked for on another page, waiting for that page to open. */

let wanted: string | null = null;

export function askFor(section: string): void {
  wanted = section;
}

/** What was asked for: a found answer, or the address's own `#section`. Read once. */
export function takeArrival(): string {
  const section = wanted ?? window.location.hash.slice(1);
  wanted = null;
  return section;
}

export function jumpTo(id: string): void {
  const node = document.getElementById(id);
  if (node === null) return;
  if (node instanceof HTMLDetailsElement) node.open = true;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  node.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  node.focus({ preventScroll: true });
}
