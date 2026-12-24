import { Component } from 'react';
import type { ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }

  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="loading"><p role="alert">Down Bad could not load this page.</p>
      <button className="button secondary" onClick={() => location.reload()}>Reload</button></main>;
  }
}
