"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { UnreadBadge } from "./unread-badge";
import { Menu, X } from "lucide-react";
import { AppNavLinks } from "./app-nav-links";
import { AppBrand } from "./app-brand";
import { SidebarAccount } from "./sidebar-account";
import { SidebarScrollButtons, useSidebarScroll } from "./sidebar-scroll";
import type { RoleName } from "../modules/cm-work/cm-work-types";
import type { RolePermissionOverrideRecord, SiteAdminPermissionRecord, UserPermissionOverrideRecord } from "../modules/auth/site-admin-permissions";

export function MobileAppDrawer({
  userName,
  role,
  categoryName,
  userId,
  organizationId,
  plantId,
  plantCode,
  siteAdminPermissions,
  rolePermissionOverrides,
  userPermissionOverrides,
  hasPhoto = false,
  version,
  unreadCount,
}: {
  userName: string;
  role: RoleName;
  categoryName?: string | null;
  userId?: string;
  organizationId?: string | null;
  plantId?: string | null;
  plantCode?: string | null;
  siteAdminPermissions?: SiteAdminPermissionRecord[];
  rolePermissionOverrides?: RolePermissionOverrideRecord[];
  userPermissionOverrides?: UserPermissionOverrideRecord[];
  hasPhoto?: boolean;
  version?: number;
  unreadCount: number;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const drawerId = useId();
  const navigationId = `${drawerId}-navigation`;
  const { navRef, directions, handleScroll, rememberPosition, scrollMenu } = useSidebarScroll(`powercare.sidebar.scroll:${userId ?? "current"}:mobile`, mounted && open);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const desktop = window.matchMedia?.("(min-width: 1280px)");
    function dismissOnDesktop(event: MediaQueryListEvent) {
      if (event.matches) setOpen(false);
    }

    desktop?.addEventListener("change", dismissOnDesktop);
    return () => {
      desktop?.removeEventListener("change", dismissOnDesktop);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  function closeMenu() {
    rememberPosition();
    setOpen(false);
    buttonRef.current?.focus({ preventScroll: true });
  }

  function handleDrawerKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const drawer = event.currentTarget;
    if (!drawer.contains(event.target as Node) || event.defaultPrevented) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu();
      return;
    }
    if (event.key !== "Tab") return;

    const focusable = Array.from(drawer.querySelectorAll<HTMLElement>("a[href], button:not(:disabled), summary"))
      .filter((element) => element.getClientRects().length > 0);
    const first = focusable.at(0);
    const last = focusable.at(-1);
    if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  }

  const drawer = open ? (
    <div className="fixed inset-0 z-50 xl:hidden" data-body-scroll-lock="true">
      <button
        aria-label="Close menu overlay"
        className="absolute inset-0 bg-slate-950/50"
        data-testid="drawer-overlay"
        tabIndex={-1}
        type="button"
        onClick={closeMenu}
      />
      <div
        aria-label="Application menu"
        aria-modal="true"
        className="guardian-sidebar mobile-sidebar absolute inset-y-0 left-0 flex flex-col"
        id={drawerId}
        onKeyDown={handleDrawerKeyDown}
        role="dialog"
      >
        <div className="sidebar-brand-row">
          <AppBrand className="sidebar-brand" versionClassName="hidden" />
          <button
            ref={closeRef}
            aria-label="Close menu"
            className="sidebar-icon-button"
            type="button"
            onClick={closeMenu}
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>

        <nav
          ref={navRef}
          aria-label="เมนูหลัก"
          className="sidebar-navigation min-h-0 flex-1 overflow-y-auto overscroll-contain"
          data-testid="mobile-drawer-nav"
          id={navigationId}
          onScroll={handleScroll}
        >
          <div>
            <AppNavLinks
              role={role}
              permissionContext={{ id: userId, organizationId, plantCode, plantId, rolePermissionOverrides, siteAdminPermissions, userPermissionOverrides }}
              onNavigate={closeMenu}
            />
          </div>
        </nav>
        <SidebarScrollButtons navigationId={navigationId} {...directions} onScroll={scrollMenu} />
        <SidebarAccount
          categoryName={categoryName}
          fullName={userName}
          hasPhoto={hasPhoto}
          onNavigate={closeMenu}
          role={role}
          userId={userId}
          version={version}
        />
      </div>
    </div>
  ) : null;

  return (
    <>
      <button
        ref={buttonRef}
        aria-controls={open ? drawerId : undefined}
        aria-expanded={open}
        aria-label="Open menu"
        className="relative grid size-11 place-items-center rounded-xl border border-[var(--line)] bg-[var(--surface)] shadow-sm transition hover:bg-[var(--soft)] xl:hidden"
        type="button"
        onClick={() => setOpen(true)}
      >
        <Menu aria-hidden="true" size={19} />
        <UnreadBadge count={unreadCount} position="cardEdge" />
      </button>

      {mounted && drawer ? createPortal(drawer, document.body) : null}
    </>
  );
}
