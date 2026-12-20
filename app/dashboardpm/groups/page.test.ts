import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import PmGroupsPage from "./page";

vi.mock("../../../lib/session", () => ({ requireUser: async () => ({ id: "manager" }) }));
vi.mock("../../../modules/auth/permission", () => ({ canManagePmGroups: () => true }));
vi.mock("../../../modules/pm/pm-page-scope", () => ({
  resolvePmPageScope: async () => ({
    organization: { id: "org", name: "Org", slug: "org" },
    plant: { id: "site", name: "Site", code: "SITE" },
    canSelectOrganization: false,
    canSelectPlant: false,
  }),
}));
vi.mock("../../../modules/pm/pm-group-service", () => ({
  listEligiblePmGroupAssets: async () => [],
  listPmGroups: async () => [
    { id: "pumps", code: "PUMP", name: "Site Pumps", active: true, assets: [], _count: { snapshots: 0 } },
    { id: "fans", code: "FAN", name: "Tower Fans", active: false, assets: [], _count: { snapshots: 1 } },
  ],
}));

const source = readFileSync("app/dashboardpm/groups/page.tsx", "utf8");

describe("PM Groups page", () => {
  it("authorizes the route and every mutation before resolving Site scope", () => {
    expect(source).toContain("canManagePmGroups(user)");
    expect(source).toContain("resolveAction(formData)");
    expect(source).toContain("resolvePmPageScope(user");
  });

  it("uses scoped PM Group service commands rather than direct database writes", () => {
    expect(source).toContain("createPmGroup(user");
    expect(source).toContain("updatePmGroup(user");
    expect(source).not.toContain("updatePmGroupIdentity(user");
    expect(source).not.toContain("replacePmGroupMembership(user");
    expect(source).toContain("setPmGroupActive(user");
    expect(source).toContain("deleteUnusedPmGroup(user");
    expect(source).not.toContain("db.pmGroup");
  });

  it("renders the searchable picker for create and edit flows with empty-group feedback", () => {
    expect(source.match(/<PmGroupAssetPicker/g)).toHaveLength(2);
    expect(source).toContain("Empty group");
    expect(source).toContain("Code locked after use");
    expect(source).toContain("staleAssets={group.assets");
    expect(source).toContain("!eligibleAssetIds.has(membership.assetId)");
  });

  it("renders one editor for the selected group and keeps create mode separate", async () => {
    const edit = renderToStaticMarkup(await PmGroupsPage({ searchParams: Promise.resolve({ groupId: "fans" }) }));
    const details = new DOMParser().parseFromString(edit, "text/html");
    expect(details.querySelector(".pm-group-directory [aria-current]")?.textContent).toContain("Tower Fans");
    expect(details.querySelectorAll("#pm-group-edit-form")).toHaveLength(1);
    expect(details.querySelector<HTMLInputElement>('#pm-group-edit-form input[name="groupId"]')?.value).toBe("fans");

    const create = renderToStaticMarkup(await PmGroupsPage({ searchParams: Promise.resolve({ create: "1" }) }));
    const creation = new DOMParser().parseFromString(create, "text/html");
    expect(creation.querySelector("#pm-group-editor h2")?.textContent).toContain("Create PM Group");
    expect(creation.querySelector("#pm-group-edit-form")).toBeNull();
  });
});
