import { ArrowUpRight, Search, X } from "lucide-react";
import type { ReactNode } from "react";

export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <section className={`panel ${className}`}>{children}</section>;
}

export function MetricCard({
  icon,
  label,
  value,
  delta,
  tone,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  delta: string;
  tone: "violet" | "mint" | "amber" | "blue" | "rose";
  onClick?: () => void;
}) {
  if (onClick) {
    return (
      <button type="button" className="metric-card metric-clickable" onClick={onClick}>
        <span className={`metric-icon metric-${tone}`}>{icon}</span>
        <span className="metric-label">{label}</span>
        <b className="metric-value">{value}</b>
        <span className="metric-delta">{delta}</span>
        <ArrowUpRight className="metric-arrow" size={15} />
      </button>
    );
  }
  return (
    <div className="metric-card">
      <span className={`metric-icon metric-${tone}`}>{icon}</span>
      <span className="metric-label">{label}</span>
      <b className="metric-value">{value}</b>
      <span className="metric-delta">{delta}</span>
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const key = status.toLowerCase();
  const tone =
    key.includes("paid") ||
    key.includes("present") ||
    key.includes("available") ||
    key.includes("published") ||
    key.includes("on route") ||
    key.includes("graded") ||
    key.includes("submitted") ||
    key.includes("returned") ||
    key.includes("active") ||
    key.includes("completed") ||
    key.includes("up to date") ||
    key === "in class"
      ? "pill-success"
      : key.includes("late") ||
          key.includes("pending") ||
          key.includes("review") ||
          key.includes("upcoming") ||
          key.includes("due soon") ||
          key.includes("grading") ||
          key.includes("issued") ||
          key.includes("booked") ||
          key.includes("invited")
        ? "pill-warm"
        : key.includes("absent") ||
            key.includes("overdue") ||
            key.includes("draft") ||
            key.includes("leave") ||
            key.includes("cancelled") ||
            key.includes("suspended") ||
            key.includes("maintenance")
          ? "pill-danger"
          : "pill-neutral";
  return <span className={`status-pill ${tone}`}>{status}</span>;
}

export function Avatar({
  initials,
  tone = "",
  size = "default",
}: {
  initials: string;
  tone?: "" | "violet" | "mint" | "amber" | "blue" | "user";
  size?: "default" | "large";
}) {
  const sizeClass = size === "large" ? "avatar avatar-large" : "avatar";
  const toneClass =
    tone === "user" ? "avatar-user" : tone ? tone : "";
  return <span className={`${sizeClass} ${toneClass}`}>{initials}</span>;
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span>
        <Search size={19} />
      </span>
      <b>{title}</b>
      <p>{description}</p>
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

export function ModalShell({
  eyebrow = "ASTER ACADEMY",
  title,
  onClose,
  children,
  wide = false,
}: {
  eyebrow?: string;
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className="modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className={`modal-card ${wide ? "modal-card-wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="modal-header">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h2>{title}</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel = "Delete",
  onConfirm,
  onCancel,
}: {
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <ModalShell eyebrow="CONFIRM ACTION" title={title} onClose={onCancel}>
      <p className="text-sm text-muted-foreground leading-relaxed">{message}</p>
      <div className="modal-footer">
        <span />
        <div>
          <button type="button" className="button button-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="button button-danger" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
