import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MobileAppDrawer } from "./mobile-app-drawer";

describe("MobileAppDrawer", () => {
  it("opens from the menu button and closes from the overlay", () => {
    render(<MobileAppDrawer userName="Electrical Technician" role="TECHNICIAN" categoryName="งานไฟฟ้า" unreadCount={0} />);

    const trigger = screen.getByRole("button", { name: "Open menu" });
    fireEvent.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Application menu" });
    expect(dialog).toBeTruthy();
    expect(dialog.className).toContain("guardian-sidebar");
    expect(dialog.className).toContain("mobile-sidebar absolute inset-y-0 left-0");
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Close menu" }));
    const navigation = screen.getByTestId("mobile-drawer-nav");
    expect(navigation.className).toContain("min-h-0");
    expect(navigation.className).toContain("flex-1");
    expect(navigation.className).toContain("overflow-y-auto");
    expect(dialog.querySelector('a[href="/settings"] img')?.getAttribute("src")).toBe("/brand/workspace-icons/settings.webp");

    fireEvent.click(screen.getByTestId("drawer-overlay"));
    expect(screen.queryByRole("dialog", { name: "Application menu" })).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(document.body.style.overflow).toBe("");
  });

  it("shows the arrows for the current scroll position and restores it after following a menu link", () => {
    const height = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(300);
    const contentHeight = vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(900);
    const storageKey = "powercare.sidebar.scroll:scroll-test:mobile";
    vi.useFakeTimers();
    try {
      render(<MobileAppDrawer userName="Technician" userId="scroll-test" role="TECHNICIAN" unreadCount={0} />);
      const trigger = screen.getByRole("button", { name: "Open menu" });
      fireEvent.click(trigger);
      const navigation = screen.getByTestId("mobile-drawer-nav");
      expect(screen.queryByRole("button", { name: "เลื่อนเมนูขึ้น" })).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "เลื่อนเมนูลง" }));
      act(() => vi.advanceTimersByTime(180));
      expect(navigation.scrollTop).toBeGreaterThan(0);
      expect(navigation.scrollTop).toBeLessThan(135);
      act(() => vi.advanceTimersByTime(220));
      expect(navigation.scrollTop).toBe(135);

      navigation.scrollTop = 600;
      fireEvent.scroll(navigation);
      expect(screen.queryByRole("button", { name: "เลื่อนเมนูลง" })).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "เลื่อนเมนูขึ้น" }));
      act(() => vi.advanceTimersByTime(400));
      expect(navigation.scrollTop).toBe(465);

      const dashboard = screen.getByRole("link", { name: "Dashboard CM" });
      dashboard.addEventListener("click", (event) => event.preventDefault(), { once: true });
      fireEvent.click(dashboard);
      expect(screen.queryByRole("dialog", { name: "Application menu" })).toBeNull();
      fireEvent.click(trigger);
      expect(screen.getByTestId("mobile-drawer-nav").scrollTop).toBe(465);
      expect(screen.getByRole("button", { name: "เลื่อนเมนูขึ้น" })).toBeTruthy();
      fireEvent.click(screen.getByTestId("drawer-overlay"));
    } finally {
      window.sessionStorage.removeItem(storageKey);
      height.mockRestore();
      contentHeight.mockRestore();
      vi.useRealTimers();
    }
  });
});
