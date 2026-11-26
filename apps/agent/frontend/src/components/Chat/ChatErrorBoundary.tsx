import { Component, type ErrorInfo, type ReactNode } from 'react';

import styles from './Chat.module.css';

export interface ChatErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
}

interface ChatErrorBoundaryState {
  error: Error | null;
}

export class ChatErrorBoundary extends Component<
  ChatErrorBoundaryProps,
  ChatErrorBoundaryState
> {
  state: ChatErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ChatErrorBoundaryState {
    return { error };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error is rendered in the fallback UI for the user.
  }

  private handleReset = () => {
    this.setState({ error: null });
    this.props.onReset?.();
  };

  render() {
    if (this.state.error) {
      return (
        <section className={styles.errorBoundary} role="alert">
          <h2 className={styles.headerTitle}>
            {this.props.fallbackTitle ?? 'Unable to initialize agent session'}
          </h2>
          <p className={styles.headerSubtitle}>{this.state.error.message}</p>
          <button
            type="button"
            className={styles.bannerButton}
            onClick={this.handleReset}
          >
            Retry session
          </button>
        </section>
      );
    }

    return this.props.children;
  }
}

export default ChatErrorBoundary;
