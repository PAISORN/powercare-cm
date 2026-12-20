import { describe, expect, it, vi } from "vitest";
import React from "react";
import { RoleName } from "../modules/cm-work/cm-work-types";
import { getAppLinks, isActivePath, isMostSpecificActiveLink } from "./app-nav-links";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { AppNavLinks } from "./app-nav-links";
import {
  PermissionKey,
  type SiteAdminPermissionRecord,
} from "../modules/auth/site-admin-permissions";

const plantAdminContext = (...permissionKeys: string[]) => ({
  id: "plant-admin-1",
  plantId: "plant-1",
  plantCode: "RTB",
  siteAdminPermissions: permissionKeys.map(
    (permissionKey): SiteAdminPermissionRecord => ({
      userId: "plant-admin-1",
      plantId: "plant-1",
      permissionKey,
      enabled: true,
    }),
  ),
});

describe("getAppLinks", () => {
  it("separates active state for Issue and Issue Tracking query views", () => {
    const createView = new URLSearchParams("view=create");
    const trackingView = new URLSearchParams("view=tracking");

    expect(
      isActivePath(
        "/dashboardstore/issue",
        "/dashboardstore/issue?view=create",
        createView,
      ),
    ).toBe(true);
    expect(
      isActivePath(
        "/dashboardstore/issue",
        "/dashboardstore/issue?view=tracking",
        createView,
      ),
    ).toBe(false);
    expect(
      isActivePath(
        "/dashboardstore/issue",
        "/dashboardstore/issue?view=create",
        trackingView,
      ),
    ).toBe(false);
    expect(
      isActivePath(
        "/dashboardstore/issue",
        "/dashboardstore/issue?view=tracking",
        trackingView,
      ),
    ).toBe(true);
  });

  it("keeps Dashboard PM and PM Calendar active only on their exact routes", () => {
    expect(isActivePath("/dashboardpm", "/dashboardpm")).toBe(true);
    expect(isActivePath("/dashboardpm/groups", "/dashboardpm")).toBe(false);
    expect(isActivePath("/dashboardpm/work", "/dashboardpm")).toBe(false);
    expect(isActivePath("/dashboardpm/calendar", "/dashboardpm")).toBe(false);
    expect(isActivePath("/dashboardpm/calendar", "/dashboardpm/calendar")).toBe(true);
    expect(isActivePath("/dashboardpm/calendar/day", "/dashboardpm/calendar")).toBe(false);
    expect(isActivePath("/dashboardpm/groups", "/dashboardpm/groups")).toBe(
      true,
    );
    expect(isActivePath("/dashboardpm/work", "/dashboardpm/work")).toBe(true);
  });

  it("highlights only Asset Master Data when its route is open", () => {
    const links = getAppLinks(RoleName.ADMIN);
    const assets = links.find((link) => link.href === "/assets")!;
    const masterData = links.find((link) => link.href === "/assets/master-data")!;

    expect(isMostSpecificActiveLink(links, assets, "/assets/master-data")).toBe(false);
    expect(isMostSpecificActiveLink(links, masterData, "/assets/master-data")).toBe(true);
    expect(isMostSpecificActiveLink(links, assets, "/assets/asset-1")).toBe(true);
  });

  it("orders and names the primary sidebar navigation as requested", () => {
    const primaryLabels = getAppLinks(RoleName.ADMIN)
      .filter((link) => !link.nested)
      .map((link) => link.label);

    expect(primaryLabels.slice(0, 7)).toEqual([
      "Dashboard",
      "My Activities",
      "Corrective Maintenance",
      "Preventive Maintenance",
      "Inventory",
      "Assets",
      "Organization",
    ]);
  });

  it("groups authorized CM, PM, and Store dashboards under Dashboard", () => {
    const links = getAppLinks(RoleName.ADMIN);

    expect(links.find((link) => link.label === "Dashboard")).toMatchObject({
      kind: "section",
      sectionId: "dashboard",
    });
    expect(
      links
        .filter((link) => link.parentSectionId === "dashboard")
        .map((link) => [link.label, link.href]),
    ).toEqual([
      ["Dashboard CM", "/dashboardcm"],
      ["Dashboard PM", "/dashboardpm"],
      ["Dashboard Store", "/dashboardstore"],
    ]);
  });

  it("uses the signed-in user's Site request URL and disables it for Owner Admin", () => {
    const siteLinks = getAppLinks(RoleName.ENGINEER, {
      plantId: "plant-rayong",
      plantCode: "RYG",
    });
    const ownerLinks = getAppLinks(RoleName.ADMIN, {
      plantId: "plant-rtb",
      plantCode: "RTB",
    });

    expect(siteLinks.some((link) => link.href === "/p/ryg/request")).toBe(true);
    expect(siteLinks.some((link) => link.href === "/p/ryg/tracking")).toBe(
      true,
    );
    expect(ownerLinks.some((link) => link.label === "Create Request")).toBe(
      false,
    );
    expect(ownerLinks.some((link) => link.label === "Track Work")).toBe(false);
  });

  it.each([
    RoleName.ADMIN,
    RoleName.ORGANIZATION_ADMIN,
    RoleName.SITE_ADMIN,
    RoleName.ENGINEER,
    RoleName.TECHNICIAN,
    RoleName.VISITOR,
  ])("shows Members to %s", (role) => {
    expect(getAppLinks(role).some((link) => link.href === "/members")).toBe(
      true,
    );
  });

  it.each(Object.values(RoleName))("shows personal Settings to %s", (role) => {
    expect(
      getAppLinks(role).some(
        (link) => link.href === "/settings" && link.label === "Settings",
      ),
    ).toBe(true);
  });

  it.each([
    RoleName.ADMIN,
    RoleName.ORGANIZATION_ADMIN,
    RoleName.SITE_ADMIN,
    RoleName.ENGINEER,
    RoleName.TECHNICIAN,
  ])("shows Notifications to %s", (role) => {
    expect(
      getAppLinks(role).some((link) => link.href === "/notifications"),
    ).toBe(true);
  });

  it("shows System Settings to admin and Site Admin for engineer assignment mode", () => {
    expect(
      getAppLinks(RoleName.ADMIN).some(
        (link) => link.href === "/admin/settings",
      ),
    ).toBe(true);
    expect(
      getAppLinks(RoleName.SITE_ADMIN).some(
        (link) => link.href === "/admin/settings",
      ),
    ).toBe(false);
    expect(
      getAppLinks(
        RoleName.SITE_ADMIN,
        plantAdminContext(PermissionKey.MANAGE_ENGINEER_ASSIGNMENT),
      ).some((link) => link.href === "/admin/settings"),
    ).toBe(true);
    expect(
      getAppLinks(RoleName.ENGINEER).some(
        (link) => link.href === "/admin/settings",
      ),
    ).toBe(false);
    expect(
      getAppLinks(RoleName.TECHNICIAN).some(
        (link) => link.href === "/admin/settings",
      ),
    ).toBe(false);
  });

  it("shows Admin Settings tools to admins and permitted Site Admins", () => {
    expect(
      getAppLinks(RoleName.ADMIN).some((link) => link.href === "/admin/line"),
    ).toBe(true);
    expect(
      getAppLinks(RoleName.SITE_ADMIN).some(
        (link) => link.href === "/admin/line",
      ),
    ).toBe(false);
    expect(
      getAppLinks(
        RoleName.SITE_ADMIN,
        plantAdminContext(PermissionKey.MANAGE_LINE_SETTINGS),
      ).some((link) => link.href === "/admin/line"),
    ).toBe(true);
    expect(
      getAppLinks(RoleName.ENGINEER).some(
        (link) => link.href === "/admin/line",
      ),
    ).toBe(false);
    expect(
      getAppLinks(RoleName.TECHNICIAN).some(
        (link) => link.href === "/admin/line",
      ),
    ).toBe(false);
  });

  it("shows Organization to admins and Site Admins", () => {
    expect(
      getAppLinks(RoleName.ADMIN).some(
        (link) => link.href === "/admin/organization",
      ),
    ).toBe(true);
    expect(
      getAppLinks(RoleName.SITE_ADMIN).some(
        (link) => link.href === "/admin/organization",
      ),
    ).toBe(true);
    expect(
      getAppLinks(
        RoleName.SITE_ADMIN,
        plantAdminContext(PermissionKey.MANAGE_PLANT_PROFILE),
      ).some((link) => link.href === "/admin/organization"),
    ).toBe(true);
    expect(
      getAppLinks(RoleName.ENGINEER).some(
        (link) => link.href === "/admin/organization",
      ),
    ).toBe(false);
    expect(
      getAppLinks(RoleName.TECHNICIAN).some(
        (link) => link.href === "/admin/organization",
      ),
    ).toBe(false);
  });

  it("shows Admin Users to owner admins and Site Admins", () => {
    expect(
      getAppLinks(RoleName.ADMIN).some((link) => link.href === "/admin/users"),
    ).toBe(true);
    expect(
      getAppLinks(RoleName.ORGANIZATION_ADMIN).some(
        (link) => link.href === "/admin/users",
      ),
    ).toBe(true);
    expect(
      getAppLinks(RoleName.SITE_ADMIN).some(
        (link) => link.href === "/admin/users",
      ),
    ).toBe(false);
    expect(
      getAppLinks(
        RoleName.SITE_ADMIN,
        plantAdminContext(PermissionKey.MANAGE_USERS_PLANT),
      ).some((link) => link.href === "/admin/users"),
    ).toBe(true);
    expect(
      getAppLinks(RoleName.ENGINEER).some(
        (link) => link.href === "/admin/users",
      ),
    ).toBe(false);
  });

  it("places Admin Users inside the Administration submenu", () => {
    const links = getAppLinks(RoleName.ADMIN);
    const adminUsersLink = links.find((link) => link.href === "/admin/users");

    expect(adminUsersLink).toMatchObject({
      nested: true,
      parentSectionId: "administration",
    });
  });

  it("groups platform setup pages under the new sidebar sections", () => {
    const links = getAppLinks(RoleName.ADMIN);

    expect(
      links.some(
        (link) => link.kind === "section" && link.label === "Organization",
      ),
    ).toBe(true);
    expect(
      links.some(
        (link) => link.kind === "section" && link.label === "Master Data",
      ),
    ).toBe(true);
    expect(
      links.some(
        (link) => link.kind === "section" && link.label === "Communication",
      ),
    ).toBe(true);
    expect(
      links.some(
        (link) => link.kind === "section" && link.label === "Administration",
      ),
    ).toBe(true);
    expect(
      links.some(
        (link) =>
          link.label === "Permissions" &&
          link.href === "/admin/permissions" &&
          link.parentSectionId === "organization",
      ),
    ).toBe(true);
    expect(links.some((link) => link.label === "Plant Admin Permissions")).toBe(
      false,
    );
    for (const href of [
      "/admin/settings",
      "/admin/line",
      "/admin/history",
      "/admin/users",
    ]) {
      expect(
        links.some(
          (link) =>
            link.href === href &&
            link.nested &&
            link.parentSectionId === "administration",
        ),
      ).toBe(true);
    }
    for (const href of [
      "/admin/categories",
      "/admin/zones",
      "/admin/qr-code",
      "/admin/sla",
    ]) {
      expect(
        links.some(
          (link) =>
            link.href === href &&
            link.nested &&
            link.parentSectionId === "master-data",
        ),
      ).toBe(true);
    }
    for (const href of [
      "/admin/organization",
      "/admin/sites",
      "/admin/permissions",
    ]) {
      expect(
        links.some(
          (link) =>
            link.href === href &&
            link.nested &&
            link.parentSectionId === "organization",
        ),
      ).toBe(true);
    }
    for (const href of ["/admin/announcements", "/admin/feedback"]) {
      expect(links.some((link) => link.href === href && link.nested)).toBe(
        true,
      );
    }
  });

  it("shows organization admin tools without platform-only announcement and feedback tools", () => {
    const links = getAppLinks(RoleName.ORGANIZATION_ADMIN);

    expect(
      links.some(
        (link) => link.kind === "section" && link.label === "Administration",
      ),
    ).toBe(true);
    expect(
      links.some(
        (link) => link.kind === "section" && link.label === "Organization",
      ),
    ).toBe(true);
    expect(links.some((link) => link.href === "/admin/users")).toBe(true);
    expect(links.some((link) => link.href === "/admin/sites")).toBe(true);
    expect(
      links.some((link) => link.href === "/admin/site-admin-permissions"),
    ).toBe(false);
    expect(links.some((link) => link.href === "/admin/announcements")).toBe(
      false,
    );
    expect(links.some((link) => link.href === "/admin/feedback")).toBe(false);
  });

  it("shows SLA Settings to admins and Site Admins with SLA permission", () => {
    expect(
      getAppLinks(RoleName.ADMIN).some((link) => link.href === "/admin/sla"),
    ).toBe(true);
    expect(
      getAppLinks(RoleName.SITE_ADMIN).some(
        (link) => link.href === "/admin/sla",
      ),
    ).toBe(false);
    expect(
      getAppLinks(
        RoleName.SITE_ADMIN,
        plantAdminContext(PermissionKey.MANAGE_SLA_DUE_DATE),
      ).some((link) => link.href === "/admin/sla"),
    ).toBe(true);
    expect(
      getAppLinks(RoleName.ENGINEER).some((link) => link.href === "/admin/sla"),
    ).toBe(false);
  });

  it("shows Site Admin tools without super admin announcement and feedback tools", () => {
    const links = getAppLinks(
      RoleName.SITE_ADMIN,
      plantAdminContext(
        PermissionKey.MANAGE_USERS_PLANT,
        PermissionKey.MANAGE_PLANT_PROFILE,
      ),
    );

    expect(
      links.some(
        (link) => link.kind === "section" && link.label === "Administration",
      ),
    ).toBe(true);
    expect(
      links.some(
        (link) => link.kind === "section" && link.label === "Organization",
      ),
    ).toBe(true);
    expect(links.some((link) => link.href === "/admin/settings")).toBe(false);
    expect(
      links.some((link) => link.href === "/admin/site-admin-permissions"),
    ).toBe(false);
    expect(links.some((link) => link.href === "/admin/sites")).toBe(false);
    expect(links.some((link) => link.href === "/admin/announcements")).toBe(
      false,
    );
    expect(links.some((link) => link.href === "/admin/feedback")).toBe(false);
    expect(links.some((link) => link.href === "/admin/users")).toBe(true);
    expect(
      links.some(
        (link) =>
          link.href === "/admin/organization" &&
          link.nested &&
          link.parentSectionId === "organization",
      ),
    ).toBe(true);
  });

  it("shows one Report link under Maintenance instead of separate daily and CM report pages", () => {
    const links = getAppLinks(RoleName.ENGINEER);

    expect(
      links.some((link) => link.kind === "section" && link.label === "Corrective Maintenance"),
    ).toBe(true);
    expect(
      links.some(
        (link) =>
          link.label === "Report" &&
          link.href === "/reports" &&
          link.nested &&
          link.parentSectionId === "maintenance",
      ),
    ).toBe(true);
    expect(
      links.some((link) => link.kind === "section" && link.label === "Reports"),
    ).toBe(false);
    expect(links.some((link) => link.href === "/reports/daily")).toBe(false);
    expect(links.some((link) => link.href === "/reports/cm")).toBe(false);
  });

  it("keeps Assets placeholders disabled while Inventory links follow Store permissions", () => {
    const links = getAppLinks(RoleName.ADMIN);
    const visitorLinks = getAppLinks(RoleName.VISITOR);

    expect(
      links.some((link) => link.kind === "section" && link.label === "Assets"),
    ).toBe(true);
    expect(
      links.some(
        (link) => link.kind === "section" && link.label === "Inventory",
      ),
    ).toBe(true);
    expect(
      links.some((link) => link.label === "Equipment" && link.disabled),
    ).toBe(true);
    expect(
      links.some(
        (link) =>
          link.label === "Spare Parts" &&
          link.href === "/dashboardstore/spare-parts" &&
          !link.disabled,
      ),
    ).toBe(true);
    expect(
      visitorLinks.some(
        (link) => link.label === "Spare Parts" && !link.disabled,
      ),
    ).toBe(true);
  });

  it("shows real Inventory links to Store Officer", () => {
    const links = getAppLinks(RoleName.STORE_OFFICER);

    expect(
      links.some(
        (link) => link.href === "/dashboardstore/spare-parts" && !link.disabled,
      ),
    ).toBe(true);
    expect(
      links.some(
        (link) => link.href === "/dashboardstore/stock" && !link.disabled,
      ),
    ).toBe(true);
    expect(
      links.some(
        (link) =>
          link.href === "/dashboardstore/stock" && link.label === "Stock",
      ),
    ).toBe(true);
    expect(
      links.some(
        (link) =>
          link.href === "/dashboardstore/issue?view=tracking" &&
          link.label === "Stock Issue" &&
          !link.disabled,
      ),
    ).toBe(true);
    expect(
      links.some(
        (link) =>
          link.href === "/dashboardstore/issue?view=create" && !link.disabled,
      ),
    ).toBe(true);
    expect(
      links.some(
        (link) =>
          link.href === "/dashboardstore/public-issue" && !link.disabled,
      ),
    ).toBe(true);
    expect(
      links.some(
        (link) => link.href === "/dashboardstore/receive" && !link.disabled,
      ),
    ).toBe(true);
    expect(
      links.some(
        (link) =>
          link.href === "/dashboardstore/tracking" &&
          link.label === "Issue Tracking" &&
          !link.disabled,
      ),
    ).toBe(true);
    expect(links.findIndex((link) => link.label === "Stock Issue")).toBe(
      links.findIndex((link) => link.label === "Stock") + 1,
    );
    expect(links.findIndex((link) => link.label === "Issue Tracking")).toBe(
      links.findIndex((link) => link.label === "Receive") + 1,
    );
    expect(
      links.some(
        (link) =>
          link.href === "/dashboardstore/movements" &&
          link.label === "Stock Movement",
      ),
    ).toBe(true);
    expect(
      links.some(
        (link) => link.href === "/dashboardstore/movements" && !link.disabled,
      ),
    ).toBe(true);
    expect(
      links.some(
        (link) => link.href === "/dashboardstore/reports" && !link.disabled,
      ),
    ).toBe(true);
    expect(links.some((link) => link.href === "/dashboardcm")).toBe(false);
    expect(links.some((link) => link.href === "/work")).toBe(false);
    expect(links.some((link) => link.href === "/admin/users")).toBe(false);
  });

  it("keeps PM Setup for plan managers while technicians enter through Calendar and Work", () => {
    const technicianLinks = getAppLinks(RoleName.TECHNICIAN);
    const adminLinks = getAppLinks(RoleName.ADMIN);
    const deniedViewerLinks = getAppLinks(RoleName.TECHNICIAN, {
      id: "tech-denied",
      userPermissionOverrides: [
        {
          userId: "tech-denied",
          permissionKey: PermissionKey.VIEW_PM,
          decision: "DENY",
        },
      ],
    });

    expect(
      technicianLinks.some((link) => link.href === "/dashboardpm/setup"),
    ).toBe(false);
    expect(
      technicianLinks.some((link) => link.href === "/dashboardpm/check-sheets"),
    ).toBe(false);
    expect(technicianLinks.some((link) => link.href === "/dashboardpm")).toBe(
      true,
    );
    expect(
      technicianLinks.some((link) => link.href === "/dashboardpm/work"),
    ).toBe(true);
    expect(
      technicianLinks.some((link) => link.href === "/dashboardpm/groups"),
    ).toBe(false);
    expect(
      adminLinks
        .filter((link) => link.parentSectionId === "pm")
        .map((link) => link.href),
    ).toEqual([
      "/dashboardpm/setup",
      "/dashboardpm/check-sheets",
      "/dashboardpm/calendar",
      "/dashboardpm/groups",
      "/dashboardpm/work",
    ]);
    expect(
      deniedViewerLinks.some((link) => link.parentSectionId === "pm"),
    ).toBe(false);
    render(React.createElement(AppNavLinks, { role: RoleName.TECHNICIAN }));
    expect(screen.getByRole("heading", { name: "Preventive Maintenance" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "PM Setup" })).toBeNull();
    expect(
      screen.getByRole("link", { name: "PM Calendar" }).getAttribute("href"),
    ).toBe("/dashboardpm/calendar");
  });

  it("shows the Assets section without turning future items into links", () => {
    render(React.createElement(AppNavLinks, { role: RoleName.ADMIN }));

    const assets = within(screen.getByRole("group", { name: "Assets" }));
    expect(assets.getByRole("link", { name: "Assets" })).toBeTruthy();
    expect(assets.getByText("Equipment")).toBeTruthy();
    expect(assets.queryByRole("link", { name: /Equipment/i })).toBeNull();
    expect(assets.getAllByText("Soon").length).toBeGreaterThanOrEqual(3);
  });

  it("renders dashboard links in Overview and keeps work modules in their own group", () => {
    render(React.createElement(AppNavLinks, { role: RoleName.ADMIN }));

    const overview = within(screen.getByRole("group", { name: "Overview" }));
    const dashboardCm = overview.getByRole("link", { name: "Dashboard CM" });
    expect(dashboardCm.getAttribute("href")).toBe("/dashboardcm");
    expect(dashboardCm.querySelector("img")?.getAttribute("src")).toBe("/brand/workspace-icons/cm.webp");
    expect(dashboardCm.querySelector("img")?.getAttribute("alt")).toBe("");
    expect(overview.getByRole("link", { name: "Dashboard PM" }).getAttribute("href")).toBe("/dashboardpm");
    expect(overview.getByRole("link", { name: "Dashboard Store" }).getAttribute("href")).toBe("/dashboardstore");
    expect(overview.queryByRole("button", { name: "Dashboard" })).toBeNull();
    expect(screen.queryByRole("group", { name: "โมดูล" })).toBeNull();
    expect(within(screen.getByRole("group", { name: "Corrective Maintenance" })).getByRole("link", { name: "All Work" })).toBeTruthy();
  });

  it("can render the sidebar as icon-only collapsed navigation", () => {
    const onExpand = vi.fn();
    render(
      React.createElement(AppNavLinks, {
        role: RoleName.ADMIN,
        collapsed: true,
        onExpand,
      }),
    );

    expect(screen.getByRole("link", { name: "Dashboard CM" })).toBeTruthy();
    expect(screen.queryByText("Dashboard CM")).toBeNull();
    const shortcut = screen.getByRole("button", { name: /^Corrective Maintenance$/ });
    expect(shortcut.querySelector("img")?.getAttribute("src")).toBe("/brand/workspace-icons/cm.webp");
    expect(shortcut.hasAttribute("aria-expanded")).toBe(false);
    fireEvent.click(shortcut);
    expect(onExpand).toHaveBeenCalledExactlyOnceWith("maintenance");
  });

  it("shows My Activities to logged-in working roles", () => {
    const adminLinks = getAppLinks(RoleName.ADMIN);
    const adminActivitiesLink = adminLinks.find(
      (link) => link.href === "/activities",
    );
    expect(adminActivitiesLink).toBeTruthy();
    expect(adminActivitiesLink?.nested).toBeUndefined();
    expect(
      adminLinks.findIndex((link) => link.href === "/activities"),
    ).toBeGreaterThan(
      adminLinks.findIndex((link) => link.href === "/dashboardcm"),
    );
    expect(
      getAppLinks(RoleName.ORGANIZATION_ADMIN).some(
        (link) => link.href === "/activities",
      ),
    ).toBe(true);
    expect(
      getAppLinks(RoleName.SITE_ADMIN).some(
        (link) => link.href === "/activities",
      ),
    ).toBe(true);
    expect(
      getAppLinks(RoleName.ENGINEER).some(
        (link) => link.href === "/activities",
      ),
    ).toBe(true);
    expect(
      getAppLinks(RoleName.TECHNICIAN).some(
        (link) => link.href === "/activities",
      ),
    ).toBe(true);
    expect(
      getAppLinks(RoleName.STORE_OFFICER).some(
        (link) => link.href === "/activities",
      ),
    ).toBe(true);
    expect(
      getAppLinks(RoleName.VISITOR).some((link) => link.href === "/activities"),
    ).toBe(false);
  });

  it("keeps My Activities visible when a working role has narrowly denied permissions", () => {
    const deniedPermissions = [
      PermissionKey.VIEW_ALL_WORK,
      PermissionKey.APPROVE_STORE_ISSUE,
      PermissionKey.ISSUE_STOCK,
      PermissionKey.CREATE_STORE_ISSUE,
    ].map((permissionKey) => ({
      userId: "engineer-limited",
      permissionKey,
      decision: "DENY",
    }));

    const links = getAppLinks(RoleName.ENGINEER, {
      id: "engineer-limited",
      userPermissionOverrides: deniedPermissions,
    });

    expect(
      links.some(
        (link) => link.href === "/activities" && link.label === "My Activities",
      ),
    ).toBe(true);
  });

  it("hides My Activities when its dedicated permission is denied", () => {
    const links = getAppLinks(RoleName.ENGINEER, {
      id: "engineer-without-activities",
      userPermissionOverrides: [
        {
          userId: "engineer-without-activities",
          permissionKey: PermissionKey.VIEW_MY_ACTIVITIES,
          decision: "DENY",
        },
      ],
    });

    expect(links.some((link) => link.href === "/activities")).toBe(false);
  });

  it("shows permitted administration links under their own heading", () => {
    render(React.createElement(AppNavLinks, { role: RoleName.ADMIN }));

    const administration = within(screen.getByRole("group", { name: "Administration" }));
    expect(administration.getByRole("link", { name: /System Settings/i })).toBeTruthy();
    expect(administration.getByRole("link", { name: /Admin Users/i })).toBeTruthy();
    expect(administration.getByRole("link", { name: /LINE Settings/i })).toBeTruthy();
  });

  it("shows an icon on each work link without a disclosure button", () => {
    render(React.createElement(AppNavLinks, { role: RoleName.ADMIN }));
    const cm = within(screen.getByRole("group", { name: "Corrective Maintenance" }));

    expect(cm.queryByRole("button")).toBeNull();
    expect(cm.getAllByRole("link").every((link) => link.querySelector('img.workspace-artwork-sidebar[aria-hidden="true"]'))).toBe(true);
  });

  it("shows organization links under the Organization heading", () => {
    render(React.createElement(AppNavLinks, { role: RoleName.ADMIN }));
    const organization = within(screen.getByRole("group", { name: "Organization" }));
    expect(organization.getByRole("link", { name: /^Organizations$/i })).toBeTruthy();
    expect(
      organization.queryByRole("link", { name: /Organization Structure/i }),
    ).toBeNull();
    expect(organization.getByRole("link", { name: /Sites/i })).toBeTruthy();
    expect(organization.getByRole("link", { name: /Members/i })).toBeTruthy();
  });

  it("shows communication links under the Communication heading", () => {
    render(React.createElement(AppNavLinks, { role: RoleName.ADMIN }));
    const communication = within(screen.getByRole("group", { name: "Communication" }));
    expect(communication.getByRole("link", { name: /Announcements/i })).toBeTruthy();
    expect(communication.getByRole("link", { name: /Feedback/i })).toBeTruthy();
  });

  it("keeps the Report link visible in CM without exposing extra report routes", () => {
    render(React.createElement(AppNavLinks, { role: RoleName.ENGINEER }));

    expect(screen.getByRole("link", { name: /^Report$/i })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Daily Report/i })).toBeNull();
    expect(screen.queryByRole("link", { name: /CM Reports/i })).toBeNull();
  });

  it("keeps Visitor role read-only in the sidebar", () => {
    const links = getAppLinks(RoleName.VISITOR);

    expect(links.some((link) => link.href === "/dashboardcm")).toBe(true);
    expect(links.some((link) => link.href === "/work")).toBe(true);
    expect(links.some((link) => link.href === "/members")).toBe(true);
    expect(links.some((link) => link.href === "/profile")).toBe(true);
    expect(links.some((link) => link.href === "/request")).toBe(false);
    expect(links.some((link) => link.href === "/tracking")).toBe(false);
    expect(links.some((link) => link.href?.startsWith("/reports"))).toBe(false);
    expect(links.some((link) => link.href === "/notifications")).toBe(false);
  });
});
