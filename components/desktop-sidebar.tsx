"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { AppBrand } from "./app-brand";
import { AppNavLinks } from "./app-nav-links";
import { SidebarAccount } from "./sidebar-account";
import { SidebarScrollButtons, useSidebarScroll } from "./sidebar-scroll";
import type { RoleName } from "../modules/cm-work/cm-work-types";
import type { RolePermissionOverrideRecord, SiteAdminPermissionRecord, UserPermissionOverrideRecord } from "../modules/auth/site-admin-permissions";

const SIDEBAR_STORAGE_KEY = "powercare.sidebar.collapsed";

export function DesktopSidebar({
  categoryName,
  fullName,
  hasPhoto,
  plantCode,
  plantId,
  organizationId,
  role,
  rolePermissionOverrides,
  siteAdminPermissions,
  userPermissionOverrides,
  userId,
  version,
}: {
  categoryName?: string | null;
  fullName: string;
  hasPhoto: boolean;
  plantCode?: string | null;
  plantId?: string | null;
  organizationId?: string | null;
  role: RoleName;
  rolePermissionOverrides?: RolePermissionOverrideRecord[];
  siteAdminPermissions?: SiteAdminPermissionRecord[];
  userPermissionOverrides?: UserPermissionOverrideRecord[];
  userId: string;
  version?: number;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const navigationId = "desktop-sidebar-navigation";
  const { navRef, directions, handleScroll, rememberPosition, scrollMenu } = useSidebarScroll(`powercare.sidebar.scroll:${userId}:${collapsed ? "compact" : "desktop"}`);
  const sectionToReveal = useRef<string | null>(null);

  useEffect(() => {
    const stored = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
    if (stored === "1") setCollapsed(true);
  }, []);

  useEffect(() => {
    const width = collapsed ? "4.5rem" : "15.5rem";
    const styles = document.documentElement.style;
    styles.setProperty("--app-desktop-sidebar-width", width);
    return () => {
      styles.removeProperty("--app-desktop-sidebar-width");
    };
  }, [collapsed]);

  useEffect(() => {
    if (collapsed || !sectionToReveal.current) return;

    const sectionId = sectionToReveal.current;
    sectionToReveal.current = null;
    const section = Array.from(navRef.current?.querySelectorAll<HTMLElement>("[data-sidebar-section]") ?? [])
      .find((group) => group.dataset.sidebarSection === sectionId);
    const nav = navRef.current;
    if (nav && section) nav.scrollTop += section.getBoundingClientRect().top - nav.getBoundingClientRect().top;
    section?.querySelector("h2")?.focus({ preventScroll: true });
  }, [collapsed]);

  function changeCollapsed(value: boolean) {
    rememberPosition();
    setCollapsed(value);
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, value ? "1" : "0");
  }

  return (
    <aside
      className="guardian-sidebar desktop-sidebar fixed inset-y-0 left-0 hidden flex-col xl:flex"
      data-collapsed={collapsed ? "true" : "false"}
    >
      <div className="sidebar-brand-row">
        {collapsed ? (
          <button
            aria-label="Expand sidebar"
            className="sidebar-icon-button"
            onClick={() => changeCollapsed(false)}
            title="Expand sidebar"
            type="button"
          >
            <img alt="" aria-hidden="true" className="size-7 object-contain" src="/brand/powercare-mark.png" />
          </button>
        ) : (
          <>
            <AppBrand className="sidebar-brand" versionClassName="hidden" />
            <button
              aria-label="Collapse sidebar"
              className="sidebar-icon-button"
              onClick={() => changeCollapsed(true)}
              title="Collapse sidebar"
              type="button"
            >
              <ChevronLeft aria-hidden="true" size={17} />
            </button>
          </>
        )}
      </div>

      <nav
        ref={navRef}
        aria-label="เมนูหลัก"
        className="sidebar-navigation min-h-0 flex-1 overflow-y-auto overscroll-contain"
        data-testid="desktop-sidebar-nav"
        id={navigationId}
        onScroll={handleScroll}
      >
        <div>
          <AppNavLinks
            collapsed={collapsed}
            onNavigate={rememberPosition}
            onExpand={(sectionId) => {
              sectionToReveal.current = sectionId;
              changeCollapsed(false);
            }}
            role={role}
            permissionContext={{
              id: userId,
              organizationId,
              plantCode,
              plantId,
              rolePermissionOverrides,
              siteAdminPermissions,
              userPermissionOverrides,
            }}
          />
        </div>
      </nav>
      <SidebarScrollButtons navigationId={navigationId} {...directions} onScroll={scrollMenu} />
      <SidebarAccount
        categoryName={categoryName}
        fullName={fullName}
        hasPhoto={hasPhoto}
        onNavigate={rememberPosition}
        role={role}
        userId={userId}
        version={version}
      />
    </aside>
  );
}
