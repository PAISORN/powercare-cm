import { ClipboardList, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { InventoryHeading } from "../inventory-heading";
import type { AdminSiteScope } from "../../../modules/admin/admin-site-scope";
import type { IssueTrackingQuery } from "../../../modules/store/issue-tracking-query";
import { IssueTrackingFilterPanel } from "./issue-tracking-filter-panel";

export function IssuePageHeader({
  activeFilterCount,
  query,
  scope,
  showCreateLink,
  showTrackingLink,
  storageKey,
  trackingOnly,
}: {
  activeFilterCount: number;
  query: IssueTrackingQuery;
  scope: AdminSiteScope;
  showCreateLink: boolean;
  showTrackingLink: boolean;
  storageKey: string;
  trackingOnly: boolean;
}) {
  return (
    <>
      <InventoryHeading
        artwork={trackingOnly ? "work-order" : "issue"}
        title={trackingOnly ? "Stock Issue" : "Issue"}
        description={trackingOnly ? "จัดการใบเบิกและติดตามสถานะ" : "สร้างใบเบิกอะไหล่ สารเคมี หรือน้ำมัน"}
        scope={scope}
        route="/dashboardstore/issue"
        scopeFields={trackingOnly ? { view: "tracking" } : { view: "create" }}
        actions={
          <nav aria-label="Stock Issue views" className="module-view-switch">
            {showCreateLink ? (
              <Link
                aria-current={!trackingOnly ? "page" : undefined}
                className="dashboard-workspace-control"
                href={`/dashboardstore/issue?organizationId=${scope.organization.id}&plantId=${scope.plant.id}`}
                scroll={false}
              >
                <ShoppingCart aria-hidden="true" size={16} /> สร้างใบเบิก
              </Link>
            ) : null}
            {showTrackingLink ? (
              <Link
                aria-current={trackingOnly ? "page" : undefined}
                className="dashboard-workspace-control"
                href={`/dashboardstore/issue?organizationId=${scope.organization.id}&plantId=${scope.plant.id}&view=tracking&itemKind=${query.itemKind}`}
                scroll={false}
              >
                <ClipboardList aria-hidden="true" size={16} /> ติดตามใบเบิก
              </Link>
            ) : null}
          </nav>
        }
      />

      {trackingOnly ? (
        <IssueTrackingFilterPanel
          activeFilterCount={activeFilterCount}
          query={query}
          scope={scope}
          storageKey={storageKey}
        />
      ) : null}
    </>
  );
}
