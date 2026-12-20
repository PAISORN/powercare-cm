import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("dashboard default window wiring", () => {
  it("uses explicit date detection and query-limited priority rows", () => {
    const source = [
      readFileSync("app/dashboardcm/page.tsx", "utf8"),
      readFileSync("modules/dashboard/dashboard-page-data.ts", "utf8"),
      readFileSync("modules/dashboard/dashboard-page-model.ts", "utf8"),
    ].join("\n");
    expect(source).toContain("hasExplicitCmDateFilter");
    expect(source).toContain("getDashboardSummaryForDateFilter");
    expect(source).toContain("summary.monthlyTrend.slice(-6)");
    expect(source).toContain("latestStoreIssues");
  });

  it("exposes Store Dashboard through the shared Dashboard submenu", () => {
    const navigation = readFileSync("components/app-navigation/app-navigation-model.ts", "utf8");
    expect(navigation).toContain('label: "Dashboard Store"');
    expect(navigation).toContain('href: "/dashboardstore"');
    expect(navigation).toContain('parentSectionId: "dashboard"');
  });

  it("uses the dashboard workspace and preserves the CM metric actions", () => {
    const page = readFileSync("app/dashboardcm/page.tsx", "utf8");
    const visuals = readFileSync("app/dashboardcm/cm-dashboard-visuals.tsx", "utf8");
    const styles = readFileSync("app/dashboard-workspace.css", "utf8");
    expect(page).toContain('className="dashboard-workspace-metrics"');
    expect(page).toContain('title="งานที่ต้องติดตาม"');
    expect(page).toContain('className="dashboard-workspace-board"');
    expect(visuals).toContain("<DashboardMetricBody");
    expect(visuals).toContain("action={readAction}");
    expect(visuals).toContain('name="href"');
    expect(styles).toContain("repeat(5, minmax(0, 1fr))");
    expect(styles).toContain("[data-dashboard-priority]");
  });

  it("places the zone workload between the status overview and priority work list", () => {
    const page = readFileSync("app/dashboardcm/page.tsx", "utf8");
    const columns = [...page.matchAll(/<div className="dashboard-workspace-column">/g)];
    const statusStart = page.indexOf('<Panel title="สถานะงาน"');
    const zonesStart = page.indexOf('<Panel title="ภาระงานตามพื้นที่"');
    expect(columns).toHaveLength(2);
    expect(statusStart).toBeGreaterThan(columns[1].index);
    expect(statusStart).toBeLessThan(zonesStart);
    expect(zonesStart).toBeLessThan(page.indexOf('<Panel title="งานที่ต้องติดตาม"'));
  });

  it("shows the CM organization and site selector to Owner Admin only", () => {
    const page = readFileSync("app/dashboardcm/page.tsx", "utf8");
    const filter = readFileSync("components/dashboard-filter-bar.tsx", "utf8");
    expect(page).toContain("user.role === RoleName.ADMIN");
    expect(page).toContain("await resolveAdminSiteScope(user, params)");
    expect(page).toContain("{ownerAdminScope ? (");
    expect(page).toContain('<AdminSiteScopeSelector');
    expect(page).toContain('action="/dashboardcm"');
    expect(page).toContain('title="CM scope"');
    expect(page).not.toContain("scope.canSelectOrganization || scope.canSelectPlant");
    expect(filter).toContain("preservedParams");
  });
});
