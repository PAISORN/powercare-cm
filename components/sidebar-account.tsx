"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ellipsis } from "lucide-react";
import type { RoleName } from "../modules/cm-work/cm-work-types";
import { formatRoleName } from "../modules/users/role-labels";
import { LogoutMenuItem } from "./logout-menu-item";
import { UserAvatar } from "./user-avatar";
import { WorkspaceArtwork } from "./workspace-artwork";

export function SidebarAccount({
  categoryName,
  fullName,
  hasPhoto,
  onNavigate,
  role,
  userId,
  version,
}: {
  categoryName?: string | null;
  fullName: string;
  hasPhoto: boolean;
  onNavigate?: () => void;
  role: RoleName;
  userId?: string;
  version?: number;
}) {
  const pathname = usePathname();

  return (
    <div className="sidebar-footer">
      <Link
        aria-current={pathname === "/settings" ? "page" : undefined}
        aria-label="Settings"
        className="sidebar-item"
        href="/settings"
        onClick={onNavigate}
        title="Settings"
      >
        <WorkspaceArtwork name="settings" placement="sidebar" />
        <span className="sidebar-item-label sidebar-footer-label">Settings</span>
      </Link>
      <details
        className="sidebar-account"
        onBlur={(event) => {
          const nextFocus = event.relatedTarget;
          if (nextFocus instanceof Element && nextFocus.closest("[data-logout-dialog]")) return;
          if (!event.currentTarget.contains(nextFocus)) event.currentTarget.open = false;
        }}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || !event.currentTarget.open || !event.currentTarget.contains(event.target as Node)) return;
          event.stopPropagation();
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }}
      >
        <summary aria-label="Account menu" className="sidebar-item sidebar-account-trigger" data-active-section={pathname === "/profile" || undefined} title="Account menu">
          <span className="sidebar-avatar" data-testid="sidebar-user-avatar">
            <UserAvatar fullName={fullName} hasPhoto={hasPhoto} size="sm" userId={userId} version={version} />
          </span>
          <span className="sidebar-item-label sidebar-footer-label">
            <strong className="block truncate">{fullName}</strong>
            <span className="sidebar-account-role" title={[formatRoleName(role), categoryName].filter(Boolean).join(" · ")}>
              {formatRoleName(role)}{categoryName ? ` · ${categoryName}` : ""}
            </span>
          </span>
          <Ellipsis aria-hidden="true" className="sidebar-footer-label" size={17} />
        </summary>
        <div className="sidebar-account-menu">
          <Link
            aria-current={pathname === "/profile" ? "page" : undefined}
            className="sidebar-item"
            href="/profile"
            onClick={(event) => {
              const account = event.currentTarget.closest("details");
              if (account) account.open = false;
              onNavigate?.();
            }}
          >
            <WorkspaceArtwork name="team" placement="sidebar" />
            <span>Profile</span>
          </Link>
          <LogoutMenuItem />
        </div>
      </details>
    </div>
  );
}
