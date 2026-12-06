import { Component } from "react";
import { Link } from "react-router-dom";

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    const message = this.state.error instanceof Error
      ? this.state.error.message
      : String(this.state.error);

    return (
      <main className="grid min-h-screen place-items-center bg-ink px-5 py-12 text-cream">
        <section className="w-full max-w-xl rounded-3xl border border-terracotta/40 bg-inkSoft p-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-terracotta">
            Provider dashboard
          </p>
          <h1 className="mt-4 font-display text-3xl font-bold">The page could not be rendered</h1>
          <p role="alert" className="mt-4 break-words text-sm leading-7 text-cream/75">
            {message || "An unexpected rendering error occurred."}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-full bg-saffron px-5 py-3 text-sm font-bold text-ink"
            >
              Reload page
            </button>
            <Link to="/" className="rounded-full border border-lilac/30 px-5 py-3 text-sm font-bold text-cream">
              Go to home
            </Link>
          </div>
        </section>
      </main>
    );
  }
}
