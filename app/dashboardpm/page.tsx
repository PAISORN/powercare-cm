import { WorkspaceArtwork, type WorkspaceArtworkName } from "../../components/workspace-artwork";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DashboardHeading, DashboardIcon, DashboardMetricBody, DashboardPanelLink as PanelLink, DashboardScopeControl, DashboardWorkspacePanel as Panel } from "../../components/dashboard-workspace";
import { AdminSiteScopeSelector } from "../../components/admin-site-scope-selector";
import { PmDashboardMonthlyTrend } from "../../components/pm/pm-dashboard-monthly-trend";
import { PmDashboardStatusOverview } from "../../components/pm/pm-dashboard-status-overview";
import { PmMetricCarousel } from "../../components/pm/pm-metric-carousel";
import { getBangkokDateString } from "../../lib/date-time/bangkok-time";
import { requireUser } from "../../lib/session";
import { canViewPm } from "../../modules/auth/permission";
import { describeDashboardMetricComparison, type DashboardMetricComparison } from "../../modules/dashboard/dashboard-metric-comparison";
import {
  formatPmDashboardMonth as formatMonth,
  formatPmDashboardShortDate as formatShortDate,
  getPmDashboardSummary,
} from "../../modules/pm/pm-dashboard-query";
import { resolvePmPageScope } from "../../modules/pm/pm-page-scope";

type DashboardQuery = {
  organizationId?: string;
  plantId?: string;
};

export default async function PmDashboardPage({
  searchParams,
}: {
  searchParams: Promise<DashboardQuery>;
}) {
  const user = await requireUser();
  if (!canViewPm(user)) redirect("/dashboardcm");
  const query = await searchParams;
  const scope = await resolvePmPageScope(user, query);
  const today = getBangkokDateString();
  const serviceScope = {
    organizationId: scope.organization.id,
    plantId: scope.plant.id,
  };
  const dashboard = await getPmDashboardSummary(serviceScope, today);
  const compare = (metric: keyof typeof dashboard.previousMetrics, label: string): DashboardMetricComparison => ({
    current: dashboard.metrics[metric],
    previous: dashboard.previousMetrics[metric],
    label,
  });
  const scopeQuery = new URLSearchParams(serviceScope).toString();
  const calendarHref = `/dashboardpm/calendar?${scopeQuery}&view=month&month=${dashboard.monthKey}&date=${today}`;
  const workHref = (values: Record<string, string | undefined> = {}) => {
    const params = new URLSearchParams(serviceScope);
    for (const [key, value] of Object.entries(values)) {
      if (value) params.set(key, value);
    }
    return `/dashboardpm/work?${params}`;
  };

  return (
    <div className="powercare-dashboard">
      <DashboardHeading
        artwork="pm"
        title="Dashboard PM"
        detail={scope.plant.name + " · " + formatMonth(dashboard.monthKey)}
        scopeControl={scope.canSelectOrganization || scope.canSelectPlant ? (
          <DashboardScopeControl artwork="assets">
            <AdminSiteScopeSelector
              action="/dashboardpm"
              description="เลือก Organization และ Site สำหรับดูภาพรวมงานบำรุงรักษาเชิงป้องกัน"
              scope={scope}
              title="PM scope"
              unframed
            />
          </DashboardScopeControl>
        ) : undefined}
        actions={
          <>
            <Link className="dashboard-workspace-control dashboard-workspace-control-primary" href={calendarHref}>
              <WorkspaceArtwork name="pm" placement="icon" /> เปิด PM Calendar
            </Link>
            <Link className="dashboard-workspace-control" href={"/dashboardpm/setup?" + scopeQuery + "&year=" + today.slice(0, 4)}>
              <WorkspaceArtwork name="settings" placement="icon" /> PM Setup
            </Link>
          </>
        }
      />

      <PmMetricCarousel>
        <MetricLink
          href={workHref({ startDate: dashboard.yearStart, endDate: dashboard.yearEnd })}
          artwork="pm"
          label="งานทั้งปี"
          value={dashboard.metrics.annualTotal}
          comparison={compare("annualTotal", "เทียบปีก่อน")}
          note="ฐานงานตามแผนปีนี้"
        />
        <MetricLink
          href={workHref({ lifecycle: "COMPLETED", startDate: dashboard.yearStart, endDate: dashboard.yearEnd })}
          artwork="complete"
          label="ดำเนินการแล้วตลอดปี"
          value={dashboard.metrics.annualCompleted}
          comparison={compare("annualCompleted", "เทียบปีก่อน")}
          note={dashboard.metrics.annualCompletionPercent + "% ของงานทั้งปี"}
        />
        <MetricLink
          href={workHref({ startDate: dashboard.monthStart, endDate: dashboard.monthEnd })}
          artwork="checklist"
          label="งานในเดือนนี้"
          value={dashboard.metrics.monthTotal}
          comparison={compare("monthTotal", "เทียบเดือนก่อน")}
          note={"ดำเนินการแล้ว " + dashboard.metrics.monthCompleted + " งาน · " + dashboard.metrics.monthCompletionPercent + "%"}
          initialOnMobile
        />
        <MetricLink
          href={workHref({ startDate: today, endDate: today })}
          artwork="clock"
          label="งานวันนี้"
          value={dashboard.metrics.todayTotal}
          comparison={compare("todayTotal", "เทียบเมื่อวาน")}
          note={"ดำเนินการแล้ว " + dashboard.metrics.todayCompleted + " งาน · " + dashboard.metrics.todayCompletionPercent + "%"}
        />
        <MetricLink
          href={workHref({ lifecycle: "CANCELED", startDate: dashboard.yearStart, endDate: dashboard.yearEnd })}
          artwork="canceled"
          label="วันที่ยกเลิก PM"
          value={dashboard.metrics.canceledDays}
          comparison={compare("canceledDays", "เทียบปีก่อน")}
          note={dashboard.metrics.canceledWorks + " งาน · " + dashboard.metrics.cancellationPercent + "% ของงานทั้งปี"}
        />
      </PmMetricCarousel>

      <div className="dashboard-workspace-board">
        <PmDashboardMonthlyTrend calendarHref={calendarHref} rows={dashboard.monthlyTrend} />

        <div className="dashboard-workspace-column">
          <Panel aside={<PanelLink href={workHref({ overdue: "1" })}>ดูทั้งหมด</PanelLink>} icon="warning" title="งานที่ต้องติดตาม" priority>
            {dashboard.attentionWorks.length ? (
              <ul className="dashboard-workspace-record-list">
                {dashboard.attentionWorks.map((work) => (
                  <li key={work.id}>
                    <Link className="dashboard-workspace-record" href={"/dashboardpm/work/" + work.id + "?" + scopeQuery}>
                      <DashboardIcon artwork={work.overdue ? "warning" : "clock"} />
                      <span className="min-w-0 flex-1">
                        <strong className="dashboard-workspace-record-name">{work.assetNameSnapshot}</strong>
                        <span className="dashboard-workspace-record-meta">{work.number} · {work.assetCodeSnapshot ?? "—"} · {formatShortDate(work.pmPlan.plannedDateKey)}</span>
                        <span className="dashboard-workspace-record-meta">{work.assignees[0]?.user.fullName ?? "ยังไม่มอบหมาย"}</span>
                      </span>
                      <span className={work.overdue ? "max-w-[38%] text-right text-xs font-semibold text-rose-700" : "max-w-[38%] text-right text-xs font-semibold text-amber-800"}>
                        {work.overdue ? "เกินกำหนด" : "กำลังดำเนินการ"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="dashboard-workspace-empty">ไม่มีงานเกินกำหนดหรืองานที่กำลังดำเนินการ</p>}
          </Panel>

          <PmDashboardStatusOverview overview={dashboard.statusOverview} />
        </div>
      </div>

      <div className="dashboard-workspace-extra">
        <Panel aside={<PanelLink href={workHref({ lifecycle: "COMPLETED" })}>ดูทั้งหมด</PanelLink>} icon="work-order" title="Comments PM">
          {dashboard.pmComments.length ? (
            <ul className="dashboard-workspace-record-list">
              {dashboard.pmComments.map((comment) => (
                <li key={comment.id}>
                  <Link className="dashboard-workspace-record" href={"/dashboardpm/work/" + comment.id + "?" + scopeQuery}>
                    <DashboardIcon artwork={comment.result === "ABNORMAL" ? "warning" : "work-order"} />
                    <span className="min-w-0 flex-1">
                      <strong className="dashboard-workspace-record-name">{comment.number} · {comment.assetNameSnapshot}</strong>
                      <span className="dashboard-workspace-record-meta">{comment.resultNote}</span>
                      <span className="dashboard-workspace-record-meta">
                        {comment.assetCodeSnapshot ?? "—"} · {comment.completedAt ? formatShortDate(comment.completedAt.toISOString().slice(0, 10)) : "ล่าสุด"} · {comment.completedBy?.fullName ?? "ผู้บันทึก PM"}
                      </span>
                    </span>
                    <span className={comment.result === "ABNORMAL" ? "text-xs font-semibold text-rose-700" : "text-xs font-semibold text-emerald-700"}>
                      {comment.result === "ABNORMAL" ? "ผิดปกติ" : "ปกติ"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="dashboard-workspace-empty">ยังไม่มี Comments PM</p>}
        </Panel>

        <Panel aside={<PanelLink href={workHref()}>ดูทั้งหมด</PanelLink>} icon="team" title="ภาระงานผู้รับผิดชอบ">
          {dashboard.workload.length ? (
            <ul className="dashboard-workspace-record-list">
              {dashboard.workload.map((owner) => {
                const percent = owner.total ? Math.round((owner.completed / owner.total) * 100) : 0;
                return (
                  <li key={owner.id}>
                    <Link
                      className="dashboard-workspace-record flex-wrap"
                      href={workHref({ assigneeId: owner.id === "unassigned" ? undefined : owner.id })}
                    >
                      <DashboardIcon artwork="team" />
                      <span className="min-w-0 flex-1">
                        <strong className="dashboard-workspace-record-name">{owner.name}</strong>
                        <span className="dashboard-workspace-record-meta">{owner.total} งาน</span>
                      </span>
                      <span className="dashboard-workspace-bar-track w-24 sm:w-40" aria-hidden="true">
                        <span style={{ width: percent + "%" }} />
                      </span>
                      <span className="text-right text-xs text-[var(--muted)]">
                        เสร็จ {owner.completed} · กำลังทำ {owner.inProgress} · เกิน {owner.overdue}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : <p className="dashboard-workspace-empty">ยังไม่มีภาระงาน PM ในเดือนนี้</p>}
        </Panel>
      </div>
    </div>
  );
}
function MetricLink({ href, artwork, initialOnMobile = false, label, note, value, comparison }: {
  href: string;
  artwork: WorkspaceArtworkName;
  initialOnMobile?: boolean;
  label: string;
  note: string;
  value: number;
  comparison: DashboardMetricComparison;
}) {
  return (
    <Link
      aria-label={label + " " + value + " — " + note}
      aria-description={describeDashboardMetricComparison(comparison)}
      className="dashboard-workspace-metric"
      data-pm-metric-initial={initialOnMobile ? "true" : undefined}
      href={href}
    >
      <DashboardMetricBody label={label} value={value} detail={note} artwork={artwork} comparison={comparison} />
    </Link>
  );
}
