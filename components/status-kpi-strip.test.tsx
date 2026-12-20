import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { WorkStatus } from "../modules/cm-work/cm-work-types";
import { StatusKpiStrip } from "./status-kpi-strip";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

describe("StatusKpiStrip", () => {
  it("shows exact unread counts on their status cards", () => {
    render(
      <StatusKpiStrip
        statusCountByKey={new Map([[WorkStatus.NEW, 10]])}
        unreadCountByStatus={{ [WorkStatus.NEW]: 4 }}
        getHref={() => "/work?status=NEW"}
        readAction={vi.fn()}
      />,
    );

    expect(screen.getByLabelText("4 unread items")).toBeTruthy();
    const card = screen.getByRole("link", { name: `Status KPI ${WorkStatus.NEW}` });
    expect(card).toBeTruthy();
    expect(card.querySelector("img")?.getAttribute("src")).toBe("/brand/workspace-icons/work-order.webp");
    expect(card.querySelector("img")?.getAttribute("alt")).toBe("");
    expect(card.className).toContain("dashboard-workspace-metric");
    expect(card.closest("section")?.className).toContain("dashboard-workspace-metrics");
  });

  it("shows daily differences as signed job counts with all three trend directions", () => {
    render(<StatusKpiStrip
      getHref={() => "/work"}
      statusCountByKey={new Map([[WorkStatus.CLOSED, 9], [WorkStatus.IN_PROGRESS, 2]])}
      previousStatusCountByKey={new Map([[WorkStatus.CLOSED, 6], [WorkStatus.IN_PROGRESS, 3]])}
    />);
    for (const [status, difference, direction] of [[WorkStatus.CLOSED, "+3", "up"], [WorkStatus.IN_PROGRESS, "-1", "down"], [WorkStatus.CANCELED, "0", "flat"]]) {
      const card = screen.getByRole("link", { name: `Status KPI ${status}` });
      const comparison = card.querySelector<HTMLElement>(".dashboard-workspace-metric-comparison")!;
      expect(comparison.dataset.direction).toBe(direction);
      expect(within(comparison).getByText(difference)).toBeTruthy();
      expect(within(comparison).getByText("เทียบเมื่อวาน")).toBeTruthy();
    }
  });
});
