import { Component, type ErrorInfo, type ReactNode } from 'react';

export interface ErrorBoundaryProps {
  readonly children: ReactNode;
  /** Drawn instead of the children once they have thrown. */
  readonly fallback: ReactNode;
  /** Changing this remounts the children, so a retry is possible. */
  readonly resetKey?: string;
}

interface ErrorBoundaryState {
  readonly failed: boolean;
}

/**
 * Keeps one broken piece from taking a screen down.
 *
 * Used for the 3D previews: a model that will not load leaves the raccoon's
 * flat mark on the pedestal instead of a blank screen.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = { failed: false };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true };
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
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
