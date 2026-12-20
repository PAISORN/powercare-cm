import type { ReactElement, ReactNode } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Building2, ChevronDown, Minus } from "lucide-react";
import { formatDashboardMetricComparison, type DashboardMetricComparison } from "../modules/dashboard/dashboard-metric-comparison";
import { WorkspaceArtwork, type WorkspaceArtworkName } from "./workspace-artwork";

export function DashboardHeading({ title, detail, scopeControl, actions, artwork }: { title: string; detail: ReactNode; scopeControl?: ReactNode; actions?: ReactNode; artwork: WorkspaceArtworkName }) {
  return (
    <header className="dashboard-workspace-heading">
      <div className="workspace-heading-content">
        <WorkspaceArtwork name={artwork} placement="title" />
        <div className="min-w-0">
          <h1>{title}</h1>
          <p className="dashboard-workspace-subtitle">{detail}</p>
        </div>
      </div>
      {scopeControl || actions ? <div className="dashboard-workspace-actions">{scopeControl}{actions}</div> : null}
    </header>
  );
}

export function DashboardScopeControl({ children, artwork }: { children: ReactNode; artwork?: WorkspaceArtworkName }) {
  return (
    <details className="dashboard-workspace-filter group" name="dashboard-controls">
      <summary className="dashboard-workspace-control cursor-pointer list-none">
        {artwork ? <WorkspaceArtwork name={artwork} placement="icon" /> : <Building2 aria-hidden="true" size={16} />} เลือกไซต์
        <ChevronDown aria-hidden="true" className="transition-transform group-open:rotate-180" size={15} />
      </summary>
      <div className="dashboard-workspace-filter-data dashboard-workspace-scope-data">{children}</div>
    </details>
  );
}

export function DashboardPanelLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link className="dashboard-workspace-text-link" href={href}>{children}<ArrowRight aria-hidden="true" size={14} /></Link>;
}

export function DashboardIcon({ children, artwork, tone }: { children?: ReactNode; artwork?: WorkspaceArtworkName; tone?: string }) {
  return (
    <span aria-hidden="true" className="dashboard-workspace-icon" data-tone={tone}>
      {artwork ? <WorkspaceArtwork name={artwork} placement="icon" /> : children}
    </span>
  );
}

export function DashboardMetricBody({ label, value, detail, artwork, comparison }: {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  artwork: WorkspaceArtworkName;
  comparison?: DashboardMetricComparison;
}) {
  const change = comparison ? formatDashboardMetricComparison(comparison) : null;
  const ChangeIcon = change?.direction === "up" ? ArrowUpRight : change?.direction === "down" ? ArrowDownRight : Minus;
  return (
    <span
      className="dashboard-workspace-metric-content"
      data-metric-artwork={artwork}
      data-wide-value={typeof value === "string" && value.length >= 10 ? true : undefined}
    >
      <span className="dashboard-workspace-metric-heading">
        <span className="dashboard-workspace-metric-label">{label}</span>
        <WorkspaceArtwork name={artwork} placement="metric" />
      </span>
      <strong className="dashboard-workspace-metric-value">{value}</strong>
      {change ? (
        <span className="dashboard-workspace-metric-comparison" data-direction={change.direction}>
          <span className="dashboard-workspace-metric-change" title={change.exactValue}>
            <ChangeIcon aria-hidden="true" size={14} />
            <strong>{change.value}</strong>
          </span>
          <span>{change.label}</span>
        </span>
      ) : null}
      {detail ? <span className="dashboard-workspace-metric-detail">{detail}</span> : null}
    </span>
  );
}

export function DashboardWorkspacePanel({ title, icon, aside, priority, children }: {
  title: string;
  icon: ReactElement | WorkspaceArtworkName;
  aside?: ReactNode;
  priority?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="dashboard-workspace-panel" data-dashboard-priority={priority || undefined}>
      <div className="dashboard-workspace-panel-heading">
        <h2>
          {typeof icon === "string" ? <DashboardIcon artwork={icon} /> : <DashboardIcon>{icon}</DashboardIcon>}
          {title}
        </h2>
        {aside ? <span className="dashboard-workspace-panel-aside">{aside}</span> : null}
      </div>
      {children}
    </section>
  );
}
