import type { AdminSiteScope } from "../../modules/admin/admin-site-scope";
import { AdminSiteScopeSelector } from "../admin-site-scope-selector";
import { DashboardHeading, DashboardScopeControl } from "../dashboard-workspace";
import type { WorkspaceArtworkName } from "../workspace-artwork";
import type { ReactNode } from "react";

export type PmPage = "setup" | "check-sheets" | "calendar" | "groups" | "work";

type PmRouteShellProps = {
  title: string;
  description: string;
  scope: AdminSiteScope;
  currentPage: PmPage;
  canManageGroups: boolean;
  compact?: boolean;
  artwork?: WorkspaceArtworkName;
  actions?: ReactNode;
  scopeAction: "/dashboardpm/setup" | "/dashboardpm/check-sheets" | "/dashboardpm" | "/dashboardpm/calendar" | "/dashboardpm/groups" | "/dashboardpm/work";
};

export function PmRouteShell({
  title,
  description,
  scope,
  currentPage,
  scopeAction,
  artwork = "pm",
  actions,
}: PmRouteShellProps) {
  return (
    <div className="mx-auto w-full min-w-0 max-w-[1680px]">
      <DashboardHeading
        actions={actions}
        artwork={artwork}
        title={title}
        detail={<>{scope.plant.name}<br />{description}</>}
        scopeControl={scope.canSelectOrganization || scope.canSelectPlant ? (
          <DashboardScopeControl>
            <AdminSiteScopeSelector action={scopeAction} scope={scope} title="PM scope" description="เลือกองค์กรและไซต์สำหรับงาน PM" unframed />
          </DashboardScopeControl>
        ) : undefined}
      />
    </div>
  );
}
