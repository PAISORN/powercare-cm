import type { WorkspaceArtworkName } from "../../components/workspace-artwork";
import { DashboardMetricBody } from "../../components/dashboard-workspace";
import { UnreadBadge } from "../../components/unread-badge";
import { formatThaiDateTime } from "../../lib/date-time/bangkok-time";
import { WorkStatus } from "../../modules/cm-work/cm-work-types";
import { describeDashboardMetricComparison, type DashboardMetricComparison } from "../../modules/dashboard/dashboard-metric-comparison";
import type { ChartRow } from "../../modules/dashboard/dashboard-chart-data";
import type { NotificationGroup } from "../../modules/notifications/notification-types";

const statusCountFormat = new Intl.NumberFormat("th-TH");
const statusPercentFormat = new Intl.NumberFormat("th-TH", { style: "percent", maximumFractionDigits: 1 });

export function KpiCard({
  href,
  group,
  unreadCount,
  readAction,
  label,
  value,
  note,
  artwork,
  comparison,
}: {
  href: string;
  group: NotificationGroup;
  unreadCount: number;
  readAction: (formData: FormData) => void | Promise<void>;
  label: string;
  value: string;
  note: string;
  artwork: WorkspaceArtworkName;
  comparison?: DashboardMetricComparison;
}) {
  return (
    <form action={readAction} className="relative h-full min-w-0">
      <input name="group" type="hidden" value={group} />
      <input name="href" type="hidden" value={href} />
      <button className="dashboard-workspace-metric" data-cm-kpi={group} type="submit" aria-label={"KPI " + label} aria-description={describeDashboardMetricComparison(comparison)}>
        <DashboardMetricBody label={note} value={value} artwork={artwork} comparison={comparison} />
      </button>
      <UnreadBadge count={unreadCount} position="cardEdge" />
    </form>
  );
}

type YesterdayDashboardReport = {
  date: string;
  rows: Array<{
    categoryId: string;
    categoryName: string;
    newCount: number;
    inProcessCount: number;
    closedCount: number;
  }>;
  totals: {
    newCount: number;
    inProcessCount: number;
    closedCount: number;
  };
};

const dashboardDateFormatter = new Intl.DateTimeFormat(
  "th-TH-u-ca-buddhist-nu-latn",
  {
    timeZone: "Asia/Bangkok",
    day: "2-digit",
    month: "short",
    year: "numeric",
  },
);

export function formatDashboardIsoDate(date: string) {
  return dashboardDateFormatter.format(new Date(`${date}T00:00:00+07:00`));
}

export function getPreviousDashboardDate(now = new Date()) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = Object.fromEntries(
    formatter.formatToParts(now).map((part) => [part.type, part.value]),
  );
  return new Date(
    Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day) - 1,
    ),
  )
    .toISOString()
    .slice(0, 10);
}

export function buildWorkHref(
  categoryParam: string,
  filters: { status?: WorkStatus; statusGroup?: string } = {},
) {
  const params = new URLSearchParams(categoryParam);
  if (filters.status) params.set("status", filters.status);
  if (filters.statusGroup) params.set("statusGroup", filters.statusGroup);
  const query = params.toString();
  return query ? `/work?${query}` : "/work";
}

export function StatusOverviewContent({
  rows,
  total,
  activeTotal,
}: {
  rows: { status: WorkStatus; label: string; value: number; color: string }[];
  total: number;
  activeTotal: number;
}) {
  let offset = 0;
  const segments = rows.filter(({ value }) => value > 0).map((row) => {
    const fraction = row.value / total;
    const start = offset;
    offset += fraction * 100;
    return { ...row, fraction, start };
  });

  return (
    <>
      <div className="cm-status-overview">
        <div className="cm-status-donut cm-donut-motion">
          <svg aria-hidden="true" className="cm-status-donut-ring" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="49" fill="none" stroke="var(--line)" strokeWidth="18" />
            {segments.map(({ status, color, fraction, start }) => (
              <circle
                key={status}
                cx="60"
                cy="60"
                r="49"
                fill="none"
                pathLength="100"
                stroke={color}
                strokeDasharray={`${fraction * 100} ${100 - fraction * 100}`}
                strokeDashoffset={-start}
                strokeWidth="18"
              />
            ))}
          </svg>
          <div className="cm-status-donut-total cm-donut-core">
            <strong>{statusCountFormat.format(total)}</strong>
            <span>งานทั้งหมด</span>
          </div>
        </div>
        {segments.length ? (
          <ul className="cm-status-donut-legend" aria-label="จำนวนงานแยกตามสถานะ">
            {segments.map(({ status, label, value, color, fraction }) => (
              <li key={status}>
                <span className="cm-status-donut-label"><i aria-hidden="true" style={{ backgroundColor: color }} />{label}</span>
                <strong>{statusCountFormat.format(value)}</strong>
                <span className="cm-status-donut-percent">{fraction < 0.001 ? "<0.1%" : statusPercentFormat.format(fraction)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="dashboard-workspace-empty">ยังไม่มีงานในช่วงที่เลือก</p>}
      </div>
      <p className="cm-status-overview-footer">อยู่ระหว่างดำเนินการ <strong>{statusCountFormat.format(activeTotal)} งาน</strong></p>
    </>
  );
}

export function YesterdayCategoryReport({
  report,
}: {
  report: YesterdayDashboardReport;
}) {
  const rows = report.rows
    .map((row) => ({
      ...row,
      total: row.newCount + row.inProcessCount + row.closedCount,
    }))
    .sort(
      (a, b) =>
        b.total - a.total || a.categoryName.localeCompare(b.categoryName),
    );
  const visibleRows = rows.filter((row) => row.total > 0);
  const hasData = visibleRows.length > 0;

  return (
    <div className="mt-5 grid gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <YesterdayMetric
          label="แจ้งใหม่"
          value={report.totals.newCount}
          color="#3b82f6"
        />
        <YesterdayMetric
          label="กำลังดำเนินการ"
          value={report.totals.inProcessCount}
          color="#14b8a6"
        />
        <YesterdayMetric
          label="ปิดงาน"
          value={report.totals.closedCount}
          color="#22c55e"
        />
      </div>
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--soft)] p-3">
        {hasData ? (
          <div className="grid gap-2">
            {visibleRows.map((row) => (
              <div
                key={row.categoryId}
                className="rounded-xl bg-[var(--surface)] px-3 py-2 shadow-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <strong className="truncate text-sm">
                    {row.categoryName}
                  </strong>
                  <span className="rounded-full bg-[var(--soft)] px-2.5 py-1 text-xs font-black">
                    {row.total} งาน
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2 text-xs font-semibold text-[var(--muted)]">
                  <span className="rounded-lg bg-blue-500/10 px-2 py-1 text-blue-600">
                    ใหม่ {row.newCount}
                  </span>
                  <span className="rounded-lg bg-teal-500/10 px-2 py-1 text-teal-600">
                    ดำเนินการ {row.inProcessCount}
                  </span>
                  <span className="rounded-lg bg-green-500/10 px-2 py-1 text-green-600">
                    ปิด {row.closedCount}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-xl bg-[var(--surface)] p-4 text-center text-sm font-semibold text-[var(--muted)]">
            ไม่มีงานในรายงานเมื่อวาน
          </p>
        )}
      </div>
    </div>
  );
}

function YesterdayMetric({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--soft)] p-3">
      <p className="text-xs font-bold text-[var(--muted)]">{label}</p>
      <strong className="mt-1 block text-3xl tabular-nums" style={{ color }}>
        {value}
      </strong>
    </div>
  );
}

type StatusDateInput = {
  status: string;
  createdAt: Date;
  claimedAt: Date | null;
  inProgressAt: Date | null;
  waitingToCloseAt: Date | null;
  closedAt: Date | null;
  canceledAt: Date | null;
  statusHistory: { changedAt: Date }[];
};

export function getStatusDate(work: StatusDateInput) {
  switch (work.status) {
    case WorkStatus.NEW:
      return work.createdAt;
    case WorkStatus.CLAIMED:
      return (
        work.claimedAt ?? work.statusHistory[0]?.changedAt ?? work.createdAt
      );
    case WorkStatus.IN_PROGRESS:
      return (
        work.inProgressAt ?? work.statusHistory[0]?.changedAt ?? work.createdAt
      );
    case WorkStatus.BACKLOG_SHUTDOWN:
      return (
        work.statusHistory[0]?.changedAt ?? work.inProgressAt ?? work.createdAt
      );
    case WorkStatus.WAITING_TO_CLOSE:
      return (
        work.waitingToCloseAt ??
        work.statusHistory[0]?.changedAt ??
        work.createdAt
      );
    case WorkStatus.CLOSED:
      return (
        work.closedAt ?? work.statusHistory[0]?.changedAt ?? work.createdAt
      );
    case WorkStatus.CANCELED:
      return (
        work.canceledAt ?? work.statusHistory[0]?.changedAt ?? work.createdAt
      );
    case WorkStatus.WAITING_TO_CLAIM:
    case WorkStatus.RETURNED_FOR_CORRECTION:
    default:
      return work.statusHistory[0]?.changedAt ?? work.createdAt;
  }
}

export function formatStatusDate(date: Date) {
  return formatThaiDateTime(date);
}

export function ZoneBar({ row, color }: { row: ChartRow; color: string }) {
  return (
    <div className="dashboard-workspace-bar">
      <span>{row.label}</span>
      <span aria-hidden="true" className="dashboard-workspace-bar-track">
        <span className="cm-zone-fill" style={{ width: row.percentage + "%", backgroundColor: color }} />
      </span>
      <strong>{row.count}</strong>
    </div>
  );
}
