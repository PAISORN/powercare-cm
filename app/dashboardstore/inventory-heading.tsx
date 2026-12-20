import type { ReactNode } from "react";
import { AdminSiteScopeSelector } from "../../components/admin-site-scope-selector";
import { DashboardHeading, DashboardScopeControl } from "../../components/dashboard-workspace";
import type { WorkspaceArtworkName } from "../../components/workspace-artwork";
import type { AdminSiteScope } from "../../modules/admin/admin-site-scope";

export function InventoryHeading({ artwork, title, description, scope, route, actions, scopeFields }: {
  artwork: WorkspaceArtworkName;
  title: string;
  description: string;
  scope: AdminSiteScope;
  route: string;
  actions?: ReactNode;
  scopeFields?: Record<string, string>;
}) {
  return (
    <DashboardHeading
      actions={actions}
      artwork={artwork}
      title={title}
      detail={`${scope.plant.name} · ${description}`}
      scopeControl={scope.canSelectOrganization || scope.canSelectPlant ? (
        <DashboardScopeControl artwork="building">
          <AdminSiteScopeSelector action={route} hiddenFields={scopeFields} scope={scope} title="เลือกไซต์คลังอะไหล่" unframed />
        </DashboardScopeControl>
      ) : undefined}
    />
  );
}
