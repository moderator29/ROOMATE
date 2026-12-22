/** three's own program has this and its types do not say so. */
interface Buildable {
  readonly isReady?: () => boolean;
}

/** Whether the driver has finished building a shader, asked without waiting for it. */
export function isBuilt(program: object): boolean {
  return (program as Buildable).isReady?.() ?? true;
}
