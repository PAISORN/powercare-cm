import type { WorkspaceArtworkName } from "../../../components/workspace-artwork";
import Link from "next/link";
import { DashboardMetricBody, DashboardWorkspacePanel } from "../../../components/dashboard-workspace";
import { paginationWindow } from "../../../lib/pagination-window";
import type { AdminSiteScope } from "../../../modules/admin/admin-site-scope";
import type { IssuePageData } from "../../../modules/store/issue-page-data";
import {
  buildIssueTrackingInspectHref,
  buildIssueTrackingPageHref,
  buildIssueTrackingStatusHref,
  type IssueTrackingQuery,
  type IssueTrackingStatus,
} from "../../../modules/store/issue-tracking-query";
import {
  IssueTrackingRow,
  type IssueRowPermissions,
  type IssueRowViewer,
} from "./issue-tracking-row";

export function IssueTrackingResults({
  currentPage,
  filteredIssueCount,
  issues,
  permissions,
  query,
  scope,
  statusCounts,
  storageKey,
  totalPages,
  viewer,
}: {
  currentPage: number;
  filteredIssueCount: number;
  issues: IssuePageData["pagedFilteredIssues"];
  permissions: IssueRowPermissions;
  query: IssueTrackingQuery;
  scope: AdminSiteScope;
  statusCounts: IssuePageData["statusCounts"];
  storageKey: string;
  totalPages: number;
  viewer: IssueRowViewer;
}) {
  const trackingScope = {
    organizationId: scope.organization.id,
    plantId: scope.plant.id,
  };
  const pageHref = (page: number) =>
    buildIssueTrackingPageHref(trackingScope, query, page);
  const statusHref = (status: IssueTrackingStatus) =>
    buildIssueTrackingStatusHref(trackingScope, query, status);
  const inspectHref = (inspectIssueId?: string) =>
    buildIssueTrackingInspectHref(trackingScope, query, inspectIssueId);
  const closeHref = inspectHref();

  return (
    <>
      <section
        aria-label="Issue status KPI strip"
        className="dashboard-workspace-metrics mt-4"
        id="issue-tracking"
      >
        <TrackingStat
          active={query.status === "ALL"}
          href={statusHref("ALL")}
          artwork="inventory"
          label="ทั้งหมด"
          value={statusCounts.all}
        />
        <TrackingStat
          active={query.status === "WAITING"}
          href={statusHref("WAITING")}
          artwork="clock"
          label="รออนุมัติ"
          value={statusCounts.waiting}
        />
        <TrackingStat
          active={query.status === "IN_PROGRESS"}
          href={statusHref("IN_PROGRESS")}
          artwork="work-order"
          label="ดำเนินการ"
          value={statusCounts.inProgress}
        />
        <TrackingStat
          active={query.status === "COMPLETED"}
          href={statusHref("COMPLETED")}
          artwork="complete"
          label="เสร็จสิ้น"
          value={statusCounts.completed}
        />
        <TrackingStat
          active={query.status === "CANCELED"}
          href={statusHref("CANCELED")}
          artwork="canceled"
          label="ยกเลิก"
          value={statusCounts.canceled}
        />
      </section>

      <DashboardWorkspacePanel
        title="ผลการค้นหาใบเบิก"
        icon="checklist"
        aside={`${filteredIssueCount} รายการ · หน้า ${currentPage}/${totalPages}`}
      >
        <div className="inventory-issue-queue">
          {issues.length ? (
            <div aria-hidden="true" className="inventory-issue-queue-columns">
              <span>เลขใบเบิก / วันที่</span><span>ผู้ขอ / หน่วยงาน</span><span>งานอ้างอิง</span><span>รายการ</span><span>สถานะ</span><span>ดำเนินการ</span>
            </div>
          ) : null}
          {issues.length ? (
            issues.map((issue) => (
              <IssueTrackingRow
                closeHref={closeHref}
                inspected={query.inspectIssueId === issue.id}
                issue={issue}
                key={issue.id}
                openHref={inspectHref(issue.id)}
                permissions={permissions}
                returnTo={`${closeHref}#issue-row-${issue.id}`}
                scope={scope}
                storageKey={storageKey}
                viewer={viewer}
              />
            ))
          ) : (
            <p className="p-6 text-center text-[var(--muted)]">
              ไม่พบใบเบิกตามเงื่อนไขที่เลือก
            </p>
          )}
        </div>

        {totalPages > 1 ? (
          <nav
            aria-label="Issue tracking pagination"
            className="mt-5 flex flex-wrap items-center justify-end gap-2"
          >
            <Link
              aria-disabled={currentPage === 1}
              className={trackingPaginationArrowClass(currentPage === 1)}
              href={pageHref(Math.max(1, currentPage - 1))}
              scroll={false}
            >
              ก่อนหน้า
            </Link>
            {paginationWindow(currentPage, totalPages).map((pageNumber) => (
              <Link
                aria-current={pageNumber === currentPage ? "page" : undefined}
                className={trackingPaginationPageClass(
                  pageNumber === currentPage,
                )}
                href={pageHref(pageNumber)}
                key={pageNumber}
                scroll={false}
              >
                {pageNumber}
              </Link>
            ))}
            <Link
              aria-disabled={currentPage === totalPages}
              className={trackingPaginationArrowClass(
                currentPage === totalPages,
              )}
              href={pageHref(Math.min(totalPages, currentPage + 1))}
              scroll={false}
            >
              ถัดไป
            </Link>
          </nav>
        ) : null}
      </DashboardWorkspacePanel>
    </>
  );
}

function TrackingStat({
  active,
  href,
  artwork,
  label,
  value,
}: {
  active: boolean;
  href: string;
  artwork: WorkspaceArtworkName;
  label: string;
  value: number;
}) {
  return (
    <Link
      aria-current={active ? "page" : undefined}
      className="dashboard-workspace-metric module-status-metric"
      href={href}
      scroll={false}
    >
      <DashboardMetricBody label={label} value={value} artwork={artwork} />
    </Link>
  );
}

function trackingPaginationPageClass(isActive: boolean) {
  return isActive
    ? "rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-bold text-white shadow-sm"
    : "rounded-full border border-[var(--line)] px-4 py-2 text-sm font-semibold hover:bg-[var(--soft)]";
}

function trackingPaginationArrowClass(isDisabled: boolean) {
  return isDisabled
    ? "pointer-events-none rounded-full border border-[var(--line)] px-4 py-2 text-sm font-semibold text-[var(--muted)] opacity-50"
    : "rounded-full border border-[var(--line)] px-4 py-2 text-sm font-semibold hover:bg-[var(--soft)]";
}
