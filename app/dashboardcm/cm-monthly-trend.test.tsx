import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { WorkStatus } from "../../modules/cm-work/cm-work-types";
import { buildMonthlyTrend } from "../../modules/dashboard/dashboard-chart-data";
import { CmMonthlyTrend } from "./cm-monthly-trend";

const october = new Date("2026-10-10T12:00:00Z");
const december = new Date("2026-12-14T12:00:00Z");

describe("CM monthly repair trend", () => {
  it("draws each month's follow-up status in proportion and shows matching details", () => {
    const counts = [
      { status: WorkStatus.CLOSED, count: 41 },
      { status: WorkStatus.CLAIMED, count: 4 },
      { status: WorkStatus.BACKLOG_SHUTDOWN, count: 2 },
      { status: WorkStatus.CANCELED, count: 3 },
    ];
    const rows = buildMonthlyTrend([
      ...counts.flatMap(({ status, count }) => Array.from({ length: count }, () => ({ createdAt: october, status }))),
      { createdAt: december, status: WorkStatus.NEW },
    ], december);
    const { container } = render(<CmMonthlyTrend rows={rows} />);

    const columns = Array.from(container.querySelectorAll('[data-month-stack="2026-10"] rect[data-status]'));
    expect(columns).toHaveLength(4);
    const heights = columns.map((rect) => Number(rect.getAttribute("height")));
    const barHeight = heights.reduce((sum, height) => sum + height, 0);
    for (const [index, { status, count }] of counts.entries()) {
      expect(columns[index].getAttribute("data-status")).toBe(status);
      expect(heights[index] / barHeight).toBeCloseTo(count / 50);
    }
    expect(container.querySelectorAll('[data-month-stack="2026-12"] rect[data-status]')).toHaveLength(0);
    expect(container.querySelector(".cm-monthly-dot:last-child")?.getAttribute("cy")).not.toBe("200");

    const octoberButton = screen.getByRole("button", { name: "ตุลาคม 2569 รวม 50 งาน" });
    fireEvent.click(octoberButton);
    const details = within(screen.getByRole("status"));
    expect(details.getByText("50")).toBeTruthy();
    const closeRow = details.getByText("ปิดงานแล้ว").closest("div");
    expect(closeRow?.textContent).toBe("ปิดงานแล้ว41");
    expect(closeRow?.querySelector("i")?.style.backgroundColor).toBe("rgb(49, 151, 119)");

    fireEvent.keyDown(octoberButton, { key: "Escape" });
    expect(screen.queryByRole("status")).toBeNull();
    fireEvent.click(octoberButton);
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "1" } });
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByRole("button", { name: "ธันวาคม 2569 รวม 1 งาน" })).toBeTruthy();
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("keeps historical unmapped statuses in the total and handles an empty period", () => {
    const rows = buildMonthlyTrend([{ createdAt: october, status: "HISTORICAL" }], october, 1);
    const { rerender } = render(<CmMonthlyTrend rows={rows} />);
    fireEvent.click(screen.getByRole("button", { name: "ตุลาคม 2569 รวม 1 งาน" }));
    expect(within(screen.getByRole("status")).getByText("สถานะอื่น").closest("div")?.textContent).toBe("สถานะอื่น1");

    rerender(<CmMonthlyTrend rows={buildMonthlyTrend([], october, 1)} />);
    expect(screen.getByText("ยังไม่มีงานซ่อมในช่วงที่เลือก")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
