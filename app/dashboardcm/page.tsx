import {
  KpiCard,
  StatusOverviewContent,
  YesterdayCategoryReport,
  ZoneBar,
  buildWorkHref,
  formatDashboardIsoDate,
  formatStatusDate,
  getPreviousDashboardDate,
  getStatusDate,
} from "./cm-dashboard-visuals";
import Link from "next/link";
import { DashboardFilterBar } from "../../components/dashboard-filter-bar";
import { AdminSiteScopeSelector } from "../../components/admin-site-scope-selector";
import { StatusBadge } from "../../components/status-badge";
import { DashboardHeading, DashboardIcon, DashboardScopeControl, DashboardWorkspacePanel as Panel } from "../../components/dashboard-workspace";
import { WorkspaceArtwork } from "../../components/workspace-artwork";
import { formatThaiDateTime } from "../../lib/date-time/bangkok-time";
import { RoleName, WorkStatus } from "../../modules/cm-work/cm-work-types";
import { requireUser } from "../../lib/session";
import { buildUserOperationalScope } from "../../modules/organization/user-plant-scope";
import { resolveAdminSiteScope } from "../../modules/admin/admin-site-scope";
import { loadCmDashboardPageData } from "../../modules/dashboard/dashboard-page-data";
import {
  buildCmDashboardPageModel,
  resolveCmDashboardFilters,
  type DashboardSearchParams,
} from "../../modules/dashboard/dashboard-page-model";
import { markDashboardGroupReadAction } from "./actions";
import { CmMonthlyTrend } from "./cm-monthly-trend";

const zoneColors = [
  "#ef4444",
  "#f59e0b",
  "#3b82f6",
  "#14b8a6",
  "#8b5cf6",
  "#06b6d4",
];
export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<DashboardSearchParams>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const {
    activeCategoryFilter,
    activeDateFilterInput,
    hasExplicitDateFilter,
    activeDateFilter,
  } = resolveCmDashboardFilters(params);
  const ownerAdminScope =
    user.role === RoleName.ADMIN
      ? await resolveAdminSiteScope(user, params)
      : null;
  const scope = ownerAdminScope
    ? {
        organizationId: ownerAdminScope.organization.id,
        plantId: ownerAdminScope.plant.id,
      }
    : buildUserOperationalScope(user);
  const preservedScopeParams = ownerAdminScope
    ? {
        organizationId: ownerAdminScope.organization.id,
        plantId: ownerAdminScope.plant.id,
      }
    : undefined;
  const dashboardClearHref = ownerAdminScope
    ? `/dashboardcm?${new URLSearchParams(preservedScopeParams).toString()}`
    : "/dashboardcm";
  const data = await loadCmDashboardPageData({
    userId: user.id,
    scope,
    category: activeCategoryFilter,
    dateFilter: activeDateFilter,
    reportDate: params.reportDate,
  });
  const { summary, unreadSummary, dashboardCompanyName } = data;
  const {
    statusRows,
    statusTotal,
    newCount,
    closedCount,
    canceledCount,
    inProcessCount,
    metricComparisons,
    recentMonthlyTrend,
    latestActivities,
    zoneRows,
    workCategoryParam,
  } = buildCmDashboardPageModel(data);

  return (
    <div className="powercare-dashboard">
      <DashboardHeading
        artwork="cm"
        title="ภาพรวมงานซ่อมบำรุง CM"
        detail={dashboardCompanyName}
        scopeControl={ownerAdminScope ? (
          <DashboardScopeControl artwork="assets">
            <AdminSiteScopeSelector
              action="/dashboardcm"
              description="เลือก Organization และ Site สำหรับดู Dashboard CM"
              scope={ownerAdminScope}
              title="CM scope"
              unframed
            />
          </DashboardScopeControl>
        ) : undefined}
        actions={
          <>
            <DashboardFilterBar
              activeCategory={activeCategoryFilter}
              activeDateFilter={hasExplicitDateFilter ? activeDateFilterInput : undefined}
              clearHref={dashboardClearHref}
              preservedParams={preservedScopeParams}
            />
            <Link className="dashboard-workspace-control" href={buildWorkHref(workCategoryParam)}>
              <WorkspaceArtwork name="checklist" placement="icon" /> ดูรายการงาน
            </Link>
          </>
        }
      />

      <section aria-label="สรุป KPI Dashboard CM" className="dashboard-workspace-metrics">
        <KpiCard
          href={buildWorkHref(workCategoryParam)}
          group="ALL_CM"
          unreadCount={unreadSummary.total}
          readAction={markDashboardGroupReadAction}
          label="Total CM"
          value={String(summary.total)}
          note="งานซ่อมทั้งหมด"
          comparison={metricComparisons.total}
          artwork="cm"
        />
        <KpiCard
          href={buildWorkHref(workCategoryParam, { status: WorkStatus.NEW })}
          group="NEW"
          unreadCount={unreadSummary.newRequest}
          readAction={markDashboardGroupReadAction}
          label="New Request"
          value={String(newCount)}
          note="แจ้งซ่อมใหม่"
          comparison={metricComparisons.new}
          artwork="work-order"
        />
        <KpiCard
          href={buildWorkHref(workCategoryParam, { statusGroup: "IN_PROCESS" })}
          group="IN_PROCESS"
          unreadCount={unreadSummary.inProcess}
          readAction={markDashboardGroupReadAction}
          label="In Process"
          value={String(inProcessCount)}
          note="กำลังดำเนินการ"
          comparison={metricComparisons.inProcess}
          artwork="clock"
        />
        <KpiCard
          href={buildWorkHref(workCategoryParam, { status: WorkStatus.CLOSED })}
          group="CLOSED"
          unreadCount={unreadSummary.closed}
          readAction={markDashboardGroupReadAction}
          label="Closed"
          value={String(closedCount)}
          note="ปิดงานแล้ว"
          comparison={metricComparisons.closed}
          artwork="complete"
        />
        <KpiCard
          href={buildWorkHref(workCategoryParam, { status: WorkStatus.CANCELED })}
          group="CANCELED"
          unreadCount={unreadSummary.canceled}
          readAction={markDashboardGroupReadAction}
          label="Cancel"
          value={String(canceledCount)}
          note="ยกเลิก"
          comparison={metricComparisons.canceled}
          artwork="canceled"
        />
      </section>

      <div className="dashboard-workspace-board">
        <div className="dashboard-workspace-column">
          <CmMonthlyTrend
            key={`${recentMonthlyTrend[0]?.key}:${recentMonthlyTrend.at(-1)?.key}`}
            rows={recentMonthlyTrend}
          />

          <Panel title="ความเคลื่อนไหวล่าสุด" icon="clock" aside="CM และ Store">
            {latestActivities.length ? (
              <ul className="dashboard-workspace-record-list">
                {latestActivities.map((item) => (
                  <li key={item.kind + "-" + item.id}>
                    <Link className="dashboard-workspace-record" href={item.href}>
                      <DashboardIcon artwork={item.kind === "cm" ? "cm" : "issue"} />
                      <span className="min-w-0 flex-1">
                        <strong className="dashboard-workspace-record-name">{item.title}</strong>
                        <span className="dashboard-workspace-record-meta">{item.number} · {formatThaiDateTime(item.occurredAt)}</span>
                      </span>
                      <span className="max-w-[32%] text-right text-xs font-semibold text-[var(--muted)]">{item.status}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="dashboard-workspace-empty">ยังไม่มีความเคลื่อนไหวล่าสุด</p>}
          </Panel>
        </div>

        <div className="dashboard-workspace-column">
          <Panel title="สถานะงาน" icon="checklist" priority>
            <StatusOverviewContent rows={statusRows} total={statusTotal} activeTotal={inProcessCount} />
          </Panel>

          <Panel title="ภาระงานตามพื้นที่" icon="assets" aside={hasExplicitDateFilter ? undefined : "ปีปัจจุบัน"} priority>
            <div className="dashboard-workspace-bars">
              {zoneRows.map((row, index) => (
                <ZoneBar key={row.label + "-" + index} row={row} color={zoneColors[index % zoneColors.length]} />
              ))}
            </div>
          </Panel>

          <Panel title="งานที่ต้องติดตาม" icon="warning" aside={summary.priorityWorks.length + " งาน"} priority>
            {summary.priorityWorks.length ? (
              <ul className="dashboard-workspace-record-list">
                {summary.priorityWorks.map((work) => (
                  <li key={work.id}>
                    <Link className="dashboard-workspace-record" href={"/work/" + work.id}>
                      <DashboardIcon artwork="cm" />
                      <span className="min-w-0 flex-1">
                        <strong className="dashboard-workspace-record-name">{work.problemTitle}</strong>
                        <span className="dashboard-workspace-record-meta">{work.number} · {formatStatusDate(getStatusDate(work))}</span>
                        <span className="dashboard-workspace-record-meta">{work.category.name} · {work.zone.name} · {work.claimant?.fullName ?? "ยังไม่มอบหมาย"}</span>
                      </span>
                      <span className="max-w-[37%] shrink-0"><StatusBadge status={work.status} /></span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="dashboard-workspace-empty">ไม่มีงานเร่งด่วนในช่วงที่เลือก</p>}
          </Panel>
        </div>
      </div>

      <div className="dashboard-workspace-extra">
        <Panel title="รายการงาน Backlog Shutdown" icon="checklist" aside="ล่าสุด 5 งาน">
          {summary.backlogWorks.length ? (
            <ul className="dashboard-workspace-record-list">
              {summary.backlogWorks.map((work) => (
                <li key={work.id}>
                  <Link className="dashboard-workspace-record" href={"/work/" + work.id}>
                    <DashboardIcon artwork="work-order" />
                    <span className="min-w-0 flex-1">
                      <strong className="dashboard-workspace-record-name">{work.problemTitle}</strong>
                      <span className="dashboard-workspace-record-meta">{work.number} · {work.zone.name}</span>
                    </span>
                    <StatusBadge status={work.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="dashboard-workspace-empty">ไม่มีงาน Backlog Shutdown</p>}
        </Panel>

        <Panel title="Report รายวัน" icon="pm" aside={formatDashboardIsoDate(summary.yesterdayReport.date)}>
          <form action="/dashboardcm" className="flex flex-wrap items-end gap-2">
            {ownerAdminScope ? (
              <>
                <input name="organizationId" type="hidden" value={ownerAdminScope.organization.id} />
                <input name="plantId" type="hidden" value={ownerAdminScope.plant.id} />
              </>
            ) : null}
            {activeCategoryFilter ? <input name="category" type="hidden" value={activeCategoryFilter} /> : null}
            <label className="grid gap-1.5 text-sm font-semibold" data-form-field>
              <span data-field-caption>เลือกวันที่ย้อนหลัง</span>
              <input
                aria-label="วันที่รายงานย้อนหลัง"
                className="dashboard-workspace-control"
                defaultValue={summary.yesterdayReport.date}
                max={getPreviousDashboardDate()}
                name="reportDate"
                type="date" data-form-control
              />
            </label>
            <button className="dashboard-workspace-control dashboard-workspace-control-primary">ดูรายงาน</button>
          </form>
          <YesterdayCategoryReport report={summary.yesterdayReport} />
        </Panel>
      </div>
    </div>
  );
}
