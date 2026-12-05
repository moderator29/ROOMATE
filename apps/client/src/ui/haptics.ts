/**
 * A short buzz on confirm, where the browser offers one.
 *
 * iOS Safari has no vibrate, so this is a bonus on Android and never a
 * requirement. A player who asked for reduced motion gets no haptics either.
 */
export function tap(pattern: number | readonly number[] = 10): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const vibrate = navigator.vibrate?.bind(navigator);
  if (!vibrate) return;
  vibrate(pattern as number | number[]);
}
