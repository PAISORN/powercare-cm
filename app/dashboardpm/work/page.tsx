import { ChevronRight, Download } from "lucide-react";
import { DashboardWorkspacePanel } from "../../../components/dashboard-workspace";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PmRouteShell } from "../../../components/pm/pm-route-shell";
import { PmFilterBar } from "../../../components/pm/pm-filter-bar";
import { PmSummaryStrip } from "../../../components/pm/pm-summary-strip";
import { UserAvatar } from "../../../components/user-avatar";
import { WorkspaceArtwork } from "../../../components/workspace-artwork";
import { bangkokDayWindow, formatThaiDate } from "../../../lib/date-time/bangkok-time";
import { db } from "../../../lib/db";
import { requireUser } from "../../../lib/session";
import { canExecutePmWork, canManagePmGroups, canViewPm } from "../../../modules/auth/permission";
import { resolvePmPageScope } from "../../../modules/pm/pm-page-scope";
import { parsePmWorkFilter, serializePmWorkFilter } from "../../../modules/pm/pm-filter";
import { isPmWorkOverdue, queryPmWorkPage } from "../../../modules/pm/pm-query";
import { PmAssigneeRole, PmResult, PmWorkStatus } from "../../../modules/pm/pm-types";
import "../pm-workspaces.css";

type Query = { organizationId?: string; plantId?: string; startDate?: string; endDate?: string; groupId?: string; assetId?: string; assigneeId?: string; lifecycle?: string; overdue?: string; result?: string };
const statusLabels = {
  [PmWorkStatus.PLANNED]: "ตามแผน",
  [PmWorkStatus.IN_PROGRESS]: "กำลังดำเนินการ",
  [PmWorkStatus.COMPLETED]: "เสร็จสิ้น",
  [PmWorkStatus.CANCELED]: "ยกเลิก",
};
export default async function PmWorkPage({ searchParams }: { searchParams: Promise<Query> }) {
  const user = await requireUser(); if (!canViewPm(user)) redirect("/dashboardcm");
  const raw = await searchParams; const scope = await resolvePmPageScope(user, raw); const serviceScope = { organizationId: scope.organization.id, plantId: scope.plant.id };
  const filterParams = new URLSearchParams(); Object.entries(raw).forEach(([key, value]) => { if (value) filterParams.set(key, value); });
  const filter = parsePmWorkFilter(filterParams); const [{ rows: works, total, summary }, groups, assets, assignees] = await Promise.all([
    queryPmWorkPage(filter, serviceScope),
    db.pmGroup.findMany({ where: { ...serviceScope }, select: { id: true, code: true, name: true }, orderBy: { code: "asc" } }),
    db.asset.findMany({ where: { plantId: scope.plant.id, pmWorks: { some: { pmPlan: { organizationId: scope.organization.id } } } }, select: { id: true, code: true, nameTh: true }, orderBy: { code: "asc" } }),
    db.user.findMany({ where: { active: true, pmWorkAssignments: { some: { pmWork: { plantId: scope.plant.id, pmPlan: { organizationId: scope.organization.id } } } } }, select: { id: true, fullName: true }, orderBy: { fullName: "asc" } }),
  ]);
  const query = new URLSearchParams(serviceScope).toString(); const exportParams = new URLSearchParams(serviceScope); new URLSearchParams(serializePmWorkFilter(filter)).forEach((v, k) => exportParams.set(k, v));
  return (
    <div className="module-workspace pm-work-page">
      <PmRouteShell
        title="PM Work"
        description={canExecutePmWork(user) ? "ติดตามและดำเนินงานบำรุงรักษาเชิงป้องกัน" : "ติดตามสถานะงานบำรุงรักษาเชิงป้องกัน"}
        artwork="work-order"
        scope={scope}
        currentPage="work"
        canManageGroups={canManagePmGroups(user)}
        scopeAction="/dashboardpm/work"
        actions={<a className="dashboard-workspace-control" href={`/dashboardpm/export?${exportParams}`}><Download aria-hidden="true" size={16} /> Export CSV</a>}
      />
      <PmSummaryStrip summary={summary} />
      <PmFilterBar
        key={exportParams.toString()}
        assets={assets.map((asset) => ({ id: asset.id, label: `${asset.code} · ${asset.nameTh}` }))}
        assignees={assignees.map((assignee) => ({ id: assignee.id, label: assignee.fullName }))}
        filter={filter}
        groups={groups.map((group) => ({ id: group.id, label: `${group.code} · ${group.name}` }))}
        scope={serviceScope}
      />
      <DashboardWorkspacePanel
        title="รายการงาน PM"
        icon="checklist"
        aside={`พบ ${total} รายการ${works.length < total ? ` · แสดง ${works.length} รายการแรก` : ""}`}
      >
        {works.length ? (
          <table className="pm-work-table" aria-label="รายการงาน PM">
            <thead><tr>
              <th scope="col">เลขใบงาน / เครื่องจักร</th>
              <th scope="col">กำหนดงาน</th>
              <th scope="col">ผู้รับงาน</th>
              <th scope="col">สถานะ</th>
              <th scope="col">ผลตรวจ</th>
            </tr></thead>
            <tbody>
            {works.map((work) => {
              const overdue = isPmWorkOverdue(work.status, work.pmPlan.plannedDateKey, filter.todayDateKey);
              const lead = work.assignees.find((assignee) => assignee.role === PmAssigneeRole.LEAD) ?? work.assignees[0];
              const extraNames = work.assignees.filter((assignee) => assignee !== lead).map(({ user }) => user.fullName);
              const result = work.result === PmResult.NORMAL ? "ปกติ" : work.result === PmResult.ABNORMAL ? "ผิดปกติ" : null;
              return (
                <tr key={work.id}>
                  <td>
                    <Link className="pm-work-entry" href={`/dashboardpm/work/${work.id}?${query}`}>
                      <WorkspaceArtwork name="checklist" placement="icon" />
                      <span>
                        <strong>{work.number}</strong>
                        <span className="pm-work-secondary">{work.assetNameSnapshot}</span>
                        <span className="pm-work-secondary">{work.assetCodeSnapshot ?? "—"} · {work.annualSources.length ? "ANNUAL" : "LEGACY"}{work.asset.registrationStatus !== "ACTIVE" ? " · Asset registration inactive" : ""}</span>
                      </span>
                    </Link>
                  </td>
                  <td><span className="pm-work-mobile-label">กำหนดงาน</span><time dateTime={work.pmPlan.plannedDateKey}>{formatThaiDate(bangkokDayWindow(work.pmPlan.plannedDateKey).start)}</time></td>
                  <td>
                    <span className="pm-work-mobile-label">ผู้รับงาน</span>
                    {lead ? <span className="flex min-w-0 items-center gap-2">
                      <UserAvatar fullName={lead.user.fullName} hasPhoto={Boolean(lead.user.profilePhoto)} size="sm" userId={lead.user.id} version={lead.user.profilePhoto?.updatedAt.getTime()} />
                      <span>{lead.user.fullName}{extraNames.length ? <span className="pm-work-secondary" title={extraNames.join(", ")}>+{extraNames.length} คน</span> : null}</span>
                    </span> : "—"}
                  </td>
                  <td>
                    <span className="pm-work-mobile-label">สถานะ</span>
                    <span className="pm-ui-badge" data-tone={overdue ? "amber" : work.status === PmWorkStatus.COMPLETED ? "green" : work.status === PmWorkStatus.CANCELED ? "muted" : "blue"}>{statusLabels[work.status as PmWorkStatus] ?? work.status}</span>
                    {overdue ? <span className="pm-work-secondary">เกินกำหนด</span> : null}
                  </td>
                  <td>
                    <span className="pm-work-mobile-label">ผลตรวจ</span>
                    <span className="flex items-center justify-between gap-1.5">
                      {result ? <span className="pm-ui-badge" data-tone={work.result === PmResult.NORMAL ? "green" : "red"}>{result}</span> : "—"}
                      <ChevronRight aria-hidden="true" className="shrink-0 text-[var(--muted)]" size={16} />
                    </span>
                  </td>
                </tr>
              );
            })}
            </tbody>
          </table>
        ) : <p className="dashboard-workspace-empty">ไม่พบงาน PM ตามตัวกรองที่เลือก</p>}
      </DashboardWorkspacePanel>
    </div>
  );
}
