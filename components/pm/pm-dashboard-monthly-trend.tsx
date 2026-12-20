import { DashboardPanelLink, DashboardWorkspacePanel } from "../dashboard-workspace";
import { DashboardTrend } from "../dashboard-workspace-trend";
import type { PmDashboardSummary } from "../../modules/pm/pm-dashboard-query";

type TrendRow = PmDashboardSummary["monthlyTrend"][number];

export function PmDashboardMonthlyTrend({ calendarHref, rows }: { calendarHref: string; rows: TrendRow[] }) {
  const points = rows.map((row) => ({
    key: row.key,
    label: row.label,
    first: row.total,
    second: row.completed,
    details: [
      { label: "งานทั้งหมด", value: row.total },
      { label: "เสร็จสิ้น", value: row.completed },
      { label: "กำลังดำเนินการ", value: row.inProgress },
      { label: "เกินกำหนด", value: row.overdue },
    ],
  }));
  return (
    <DashboardWorkspacePanel
      title="แนวโน้มงาน PM รายเดือน"
      icon="chart"
      aside={<DashboardPanelLink href={calendarHref}>PM Calendar</DashboardPanelLink>}
    >
      <DashboardTrend points={points} firstLabel="งานทั้งหมด" secondLabel="เสร็จสิ้น" />
    </DashboardWorkspacePanel>
  );
}
