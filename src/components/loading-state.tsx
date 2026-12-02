import type { CSSProperties } from "react";

export default function LoadingState({ label = "Loading", variant = "page" }: { label?: string; variant?: "page" | "card" | "inline" }) {
  if (variant === "inline") return <span className="loading-inline" role="status" aria-live="polite"><span className="loading-spinner" aria-hidden="true"/>{label}</span>;
  return <main className={variant === "card" ? "loading-card-shell" : "loading-page-shell"} role="status" aria-live="polite" aria-label={label}>
    <div className="loading-heading"><span className="loading-skeleton loading-eyebrow"/><span className="loading-skeleton loading-title"/><span className="loading-skeleton loading-subtitle"/></div>
    <div className="loading-grid">
      <section className="loading-skeleton-card"><span className="loading-skeleton loading-block"/><span className="loading-skeleton loading-line"/><span className="loading-skeleton loading-line short"/></section>
      <section className="loading-skeleton-card"><span className="loading-skeleton loading-block"/><span className="loading-skeleton loading-line"/><span className="loading-skeleton loading-line short"/></section>
    </div>
    <span className="loading-status"><span className="loading-spinner" aria-hidden="true"/>{label}…</span>
  </main>;
}
