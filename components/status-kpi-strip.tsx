import type { WorkspaceArtworkName } from "./workspace-artwork";
import { DashboardMetricBody } from "./dashboard-workspace";
import { WorkStatus, statusLabels } from "../modules/cm-work/cm-work-types";
import { describeDashboardMetricComparison, type DashboardMetricComparison } from "../modules/dashboard/dashboard-metric-comparison";
import { UnreadBadge } from "./unread-badge";
import { StatusKpiNavigation } from "./status-kpi-navigation";

type StatusKpiStripProps = {
  statusCountByKey: Map<WorkStatus, number>;
  previousStatusCountByKey?: ReadonlyMap<WorkStatus, number> | null;
  activeStatus?: string;
  getHref?: (status: WorkStatus) => string;
  unreadCountByStatus?: Partial<Record<WorkStatus, number>>;
  readAction?: (formData: FormData) => void | Promise<void>;
};

export function StatusKpiStrip({ statusCountByKey, previousStatusCountByKey, activeStatus, getHref, unreadCountByStatus = {}, readAction }: StatusKpiStripProps) {
  const artwork: Record<WorkStatus, WorkspaceArtworkName> = {
    [WorkStatus.NEW]: "work-order",
    [WorkStatus.WAITING_TO_CLAIM]: "clock",
    [WorkStatus.CLAIMED]: "cm",
    [WorkStatus.IN_PROGRESS]: "cm",
    [WorkStatus.BACKLOG_SHUTDOWN]: "settings",
    [WorkStatus.WAITING_TO_CLOSE]: "checklist",
    [WorkStatus.RETURNED_FOR_CORRECTION]: "warning",
    [WorkStatus.CLOSED]: "complete",
    [WorkStatus.CANCELED]: "canceled",
  };

  return (
    <section className="dashboard-workspace-metrics module-metric-grid" aria-label="Status KPI strip">
      {Object.values(WorkStatus).map((status) => (
        <MetricCard
          key={status}
          active={activeStatus === status}
          ariaLabel={`Status KPI ${status}`}
          href={getHref?.(status)}
          unreadCount={unreadCountByStatus[status] ?? 0}
          readAction={readAction}
          status={status}
          label={statusLabels[status]}
          value={statusCountByKey.get(status) ?? 0}
          artwork={artwork[status]}
          previousValue={previousStatusCountByKey ? previousStatusCountByKey.get(status) ?? 0 : previousStatusCountByKey}
        />
      ))}
    </section>
  );
}

function MetricCard({
  active,
  ariaLabel,
  href,
  unreadCount,
  readAction,
  status,
  label,
  value,
  artwork,
  previousValue,
}: {
  active: boolean;
  ariaLabel: string;
  href?: string;
  unreadCount: number;
  readAction?: (formData: FormData) => void | Promise<void>;
  status: WorkStatus;
  label: string;
  value: number;
  artwork: WorkspaceArtworkName;
  previousValue?: number | null;
}) {
  const className = "dashboard-workspace-metric module-status-metric";
  const comparison: DashboardMetricComparison | undefined = typeof previousValue === "number"
    ? { current: value, previous: previousValue, label: "เทียบเมื่อวาน", display: "amount" }
    : undefined;
  const detail = previousValue === null ? "ข้อมูลเทียบเมื่อวานไม่ครบ" : undefined;
  const ariaDescription = [`${value} งาน`, describeDashboardMetricComparison(comparison) ?? detail].filter(Boolean).join(" · ");
  const content = <DashboardMetricBody label={label} value={value} artwork={artwork} comparison={comparison} detail={detail} />;

  if (href) {
    return (
      <div
        className="relative min-w-0" data-active={active || undefined} data-work-kpi-status={status}
      >
        <StatusKpiNavigation
          ariaLabel={ariaLabel}
          ariaDescription={ariaDescription}
          className={className}
          href={href}
          readAction={readAction}
          status={status}
          unreadCount={unreadCount}
        >
          {content}
        </StatusKpiNavigation>
        <UnreadBadge count={unreadCount} position="cardEdge" />
      </div>
    );
  }

  return (
    <div
      className="relative min-w-0" data-active={active || undefined} data-work-kpi-status={status}
    >
      <div className={className} aria-label={ariaLabel} aria-description={ariaDescription}>
        {content}
      </div>
      <UnreadBadge count={unreadCount} position="cardEdge" />
    </div>
  );
}
