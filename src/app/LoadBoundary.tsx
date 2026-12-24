import { Component, type ReactNode } from "react";

const RELOADED_AT = "jc-reloaded-at";

/** True if a reload is worth trying, which it isn't when one has just happened. */
function mayReload() {
  try {
    const recent = Date.now() - Number(sessionStorage.getItem(RELOADED_AT)) < 15_000;
    sessionStorage.setItem(RELOADED_AT, String(Date.now()));
    return !recent;
  } catch {
    return false;
  }
}

/**
 * Catches pages whose code is gone, as happens in a tab left open across a deploy. A full
 * reload fetches the new version; if that doesn't help either, it says so.
 */
export class LoadBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false, explain: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    if (mayReload()) window.location.reload();
    else this.setState({ explain: true });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    if (!this.state.explain) return <div className="min-h-screen" />;
    return (
      <div className="page py-section">
        <h1 className="text-h1">This page didn&rsquo;t load</h1>
        <p className="mt-5 max-w-prose text-lead text-soft">
          Check your connection, then{" "}
          <button type="button" className="link" onClick={() => window.location.reload()}>
            try again
          </button>
          .
        </p>
      </div>
    );
  }
}
