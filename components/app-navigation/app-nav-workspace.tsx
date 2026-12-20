"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { WorkspaceArtwork } from "../workspace-artwork";
import type { RoleName as RoleValue } from "../../modules/cm-work/cm-work-types";
import {
  getAppLinks,
  isMostSpecificActiveLink,
  type AppLink,
  type AppPermissionContext,
} from "./app-navigation-model";
import { getOpenSectionsForRoute } from "./app-navigation-route-state";

export function AppNavLinks({
  role,
  permissionContext,
  onNavigate,
  onExpand,
  collapsed = false,
}: {
  role: RoleValue;
  permissionContext?: AppPermissionContext;
  onNavigate?: () => void;
  onExpand?: (sectionId: string) => void;
  collapsed?: boolean;
}) {
  const pathname = usePathname() ?? "";
  const searchParams = useSearchParams();
  const links = getAppLinks(role, permissionContext);
  const activeLink = links.find((link) => isMostSpecificActiveLink(links, link, pathname, searchParams));
  const activeSections = collapsed ? getOpenSectionsForRoute(links, pathname, searchParams) : {};

  const overviewLinks = links.filter((item) => item.parentSectionId === "dashboard" || item.href === "/activities");
  const modules = links.filter((item) => item.kind === "section" && !item.parentSectionId && item.sectionId !== "dashboard");

  function renderLink(item: AppLink) {
    const label = item.label;
    const content = (
      <>
        <WorkspaceArtwork name={item.artwork ?? "work-order"} placement="sidebar" />
        {!collapsed ? <span className="sidebar-item-label">{label}</span> : null}
      </>
    );

    if (item.disabled || !item.href) {
      return (
        <span aria-disabled="true" className="sidebar-item" title="Coming soon">
          {content}
          {!collapsed ? <span className="sidebar-soon">Soon</span> : null}
        </span>
      );
    }

    return (
      <Link
        aria-current={activeLink === item ? "page" : undefined}
        aria-label={label}
        className="sidebar-item"
        href={item.href}
        onClick={onNavigate}
        title={collapsed ? label : undefined}
      >
        {content}
      </Link>
    );
  }

  function renderSection(item: AppLink): ReactNode {
    const sectionId = item.sectionId ?? item.label;
    const children = links.filter((child) => child.parentSectionId === sectionId);

    if (!children.length) return null;

    return (
      <NavGroup key={sectionId} label={item.label} sectionId={sectionId}>
        {children.map((child) => (
          <li key={`${child.href}:${child.label}`}>
            {child.kind === "section" ? renderSection(child) : renderLink(child)}
          </li>
        ))}
      </NavGroup>
    );
  }

  return (
    <>
      <NavGroup label="Overview">
        {overviewLinks.map((link) => <li key={link.href}>{renderLink(link)}</li>)}
      </NavGroup>
      {collapsed ? (
        <ul aria-label="หัวข้อเมนู" className="sidebar-nav-group sidebar-section-shortcuts">
          {modules.map((item) => {
            const sectionId = item.sectionId ?? item.label;
            return (
              <li key={sectionId}>
                <button
                  aria-label={item.label}
                  className="sidebar-item"
                  data-active-section={activeSections[sectionId] || undefined}
                  onClick={() => onExpand?.(sectionId)}
                  title={item.label}
                  type="button"
                >
                  <WorkspaceArtwork name={item.artwork ?? "work-order"} placement="sidebar" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : modules.map(renderSection)}
    </>
  );
}

function NavGroup({ label, sectionId, children }: { label: string; sectionId?: string; children: ReactNode[] }) {
  if (!children.length) return null;
  return (
    <div className="sidebar-nav-group" role="group" aria-label={label} data-sidebar-section={sectionId}>
      <h2 className="sidebar-group-label" tabIndex={sectionId ? -1 : undefined}>{label}</h2>
      <ul>{children}</ul>
    </div>
  );
}
