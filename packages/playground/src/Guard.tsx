import { Component } from 'react';
import type { ReactNode } from 'react';

interface GuardProps {
  /** Told once. The app before this one can be shown instead. */
  onError: (error: Error) => void;
  children: ReactNode;
}

/** Around an app that may not be possible to draw. */
export class Guard extends Component<GuardProps, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    this.props.onError(error);
  }

  render() {
    const { error } = this.state;
    return error ? <p role="alert">Cannot be drawn: {error.message}</p> : this.props.children;
  }
}
