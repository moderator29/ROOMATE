import { Component, type ErrorInfo, type ReactNode } from 'react';

export interface ErrorBoundaryProps {
  readonly children: ReactNode;
  /** Drawn instead of the children once they have thrown; a function is told what. */
  readonly fallback: ReactNode | ((error: unknown) => ReactNode);
  /** Changing this remounts the children, so a retry is possible. */
  readonly resetKey?: string;
}

interface ErrorBoundaryState {
  readonly failed: boolean;
  readonly error?: unknown;
}

/**
 * Keeps one broken piece from taking a screen down.
 *
 * Used for the 3D previews: a model that will not load leaves the raccoon's
 * flat mark on the pedestal instead of a blank screen.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = { failed: false };

  public static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { failed: true, error };
  }

  public override componentDidUpdate(previous: ErrorBoundaryProps): void {
    if (previous.resetKey !== this.props.resetKey && this.state.failed) {
      this.setState({ failed: false });
    }
  }

  public override componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Swallowed on purpose: the fallback is the player-facing answer, and the
    // shell has no logger yet. Sentry lands in a later stage.
  }

  public override render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    const { fallback } = this.props;
    return typeof fallback === 'function' ? fallback(this.state.error) : fallback;
  }
}
