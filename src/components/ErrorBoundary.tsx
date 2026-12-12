import React from 'react';

/**
 * Last-resort error boundary for the whole app.
 *
 * A render error (for example a bad article field while switching language)
 * used to unmount the entire React tree and leave the visitor on a blank
 * white page. The boundary instead shows a readable fallback and offers a
 * one-click return to English, which is the master language that never goes
 * through the localization path.
 */
type Props = { children: React.ReactNode };
type State = { hasError: boolean };

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: unknown): void {
    // Keep the error visible for debugging, but never blank the page.
    console.error('Briefzy caught a render error:', error);
  }

  private resetToEnglish = () => {
    try {
      localStorage.removeItem('briefzy_lang');
    } catch {
      // localStorage may be unavailable; a plain reload is still safe.
    }
    window.location.reload();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          background: '#f8fafc',
          color: '#0f172a',
          fontFamily: 'system-ui, sans-serif',
          textAlign: 'center',
        }}
      >
        <div style={{ maxWidth: 480 }}>
          <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 12 }}>
            Something went wrong
          </h1>
          <p style={{ fontSize: 15, lineHeight: 1.6, color: '#475569', marginBottom: 20 }}>
            This page could not be displayed in the selected language. The
            English version always works — switch back to it below.
          </p>
          <button
            onClick={this.resetToEnglish}
            style={{
              padding: '10px 20px',
              borderRadius: 999,
              border: 'none',
              background: '#4f46e5',
              color: '#fff',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Reload in English
          </button>
        </div>
      </div>
    );
  }
}
