/** The photographer's stage was asked for: `&film=still`. */
export function stillAsked(): boolean {
  if (typeof window === 'undefined' || !import.meta.env.DEV) return false;
  return new URLSearchParams(window.location.search).get('film') === 'still';
}
