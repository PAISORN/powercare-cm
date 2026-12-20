import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StoreIssueTrend, type StoreTrendRow } from "./store-dashboard-charts";

const current: StoreTrendRow[] = [
  { label: "1 พ.ย.", tooltipLabel: "1 พฤศจิกายน", issued: 1_000, previous: 800, quantity: 2 },
  { label: "2 พ.ย.", tooltipLabel: "2 พฤศจิกายน", issued: 200, previous: 600, quantity: 1 },
];
const other: StoreTrendRow[] = [
  { label: "จ.", tooltipLabel: "วันจันทร์", issued: 3_000, previous: 2_000, quantity: 4 },
];

describe("StoreIssueTrend", () => {
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", class {
      observe() {}
      disconnect() {}
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows real totals and resets the selected data point when the period changes", () => {
    const { container } = render(<StoreIssueTrend
      initialBucket="month"
      series={{ threeMonths: [], day: [], week: other, month: current, year: [] }}
      showValue
    />);

    expect(screen.getByText("฿1.2K")).toBeTruthy();
    expect(screen.getByText("-14.3%")).toBeTruthy();
    const plot = screen.getByRole("group", { name: "สำรวจกราฟการเบิกจ่าย" });
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    expect(within(plot).getByText("฿1,000.00")).toBeTruthy();
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    expect(within(plot).getByText("฿200.00")).toBeTruthy();
    expect(container.querySelectorAll(".store-issue-trend-bar")).toHaveLength(2);

    fireEvent.change(screen.getByRole("combobox", { name: "รูปแบบการแสดงกราฟ" }), { target: { value: "week" } });
    expect(screen.getByTitle("฿3,000.00").textContent).toBe("฿3K");
    expect(screen.getByText("+50%")).toBeTruthy();
    expect(container.querySelector(".store-issue-trend-tooltip")).toBeNull();
  });

  it("shows an empty period without inventing a comparison", () => {
    render(<StoreIssueTrend
      initialBucket="month"
      series={{ threeMonths: [], day: [], week: [], month: [], year: [] }}
      showValue
    />);
    expect(screen.getByText("ยังไม่มีข้อมูลการเบิกจ่ายในช่วงที่เลือก")).toBeTruthy();
    expect(screen.queryByText("0%")).toBeNull();
  });

  it("identifies estimated amounts and leaves future data points without a percentage", () => {
    const pending: StoreTrendRow = {
      label: "3 พ.ย.", tooltipLabel: "3 พฤศจิกายน", issued: 0, previous: 400, quantity: 0, pending: true,
    };
    const { container } = render(<StoreIssueTrend
      initialBucket="month"
      series={{ threeMonths: [], day: [], week: [], month: [{ ...current[0], estimated: true }, pending], year: [] }}
      showValue
    />);
    expect(screen.getByText("รวมมูลค่าประมาณการ")).toBeTruthy();
    fireEvent.keyDown(screen.getByRole("group", { name: "สำรวจกราฟการเบิกจ่าย" }), { key: "End" });
    const tooltip = container.querySelector(".store-issue-trend-tooltip");
    expect(tooltip?.textContent).toContain("ยังไม่ถึงช่วงนี้");
    expect(tooltip?.querySelector(".store-issue-trend-comparison")).toBeNull();
  });
});
