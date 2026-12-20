import { describe, expect, it } from "vitest";
import { bangkokDayWindow } from "../../lib/date-time/bangkok-time";
import { formatDashboardMetricComparison, previousDashboardWindow } from "./dashboard-metric-comparison";

describe("dashboard metric comparison", () => {
  const label = "เทียบช่วงก่อนหน้า";

  it("shows signed percentages for increases and decreases and a neutral value for no change", () => {
    expect(formatDashboardMetricComparison({ current: 112.4, previous: 100, label })).toEqual({
      direction: "up", value: "+12.4%", label,
    });
    expect(formatDashboardMetricComparison({ current: 75, previous: 100, label })).toEqual({
      direction: "down", value: "-25%", label,
    });
    expect(formatDashboardMetricComparison({ current: 0, previous: 0, label })).toEqual({
      direction: "flat", value: "0%", label,
    });
  });

  it("uses an absolute number when the baseline is zero and respects currency precision", () => {
    expect(formatDashboardMetricComparison({ current: 14, previous: 0, label })).toEqual({
      direction: "up", value: "+14", label: `${label} (จาก 0)`,
    });
    expect(formatDashboardMetricComparison({ current: 0.3, previous: 0.1 + 0.2, label, currency: "THB" })).toEqual({
      direction: "flat", value: "0%", label,
    });
  });

  it("can show a compact baht difference with the full value available", () => {
    expect(formatDashboardMetricComparison({ current: 900_000, previous: 1_050_450, label, currency: "THB", display: "amount" })).toEqual({
      direction: "down", value: "-฿150.45K", exactValue: "-฿150,450.00", label,
    });
  });

  it("uses complete Bangkok calendar months and equal-length custom ranges", () => {
    const start = bangkokDayWindow("2026-03-01").start;
    const endExclusive = bangkokDayWindow("2026-03-31").endExclusive;
    const range = { start, endExclusive };

    expect(previousDashboardWindow(range, "month")).toEqual({
      start: bangkokDayWindow("2026-02-01").start,
      endExclusive: start,
      label: "เทียบเดือนก่อน",
    });
    expect(previousDashboardWindow(range, "range")).toMatchObject({
      start: bangkokDayWindow("2026-01-29").start,
      endExclusive: start,
    });
    expect(previousDashboardWindow(range, "all")).toBeNull();
  });

  it("aligns a Bangkok leap-day year-to-date comparison to the previous year", () => {
    expect(previousDashboardWindow({
      start: bangkokDayWindow("2028-01-01").start,
      endExclusive: new Date("2028-02-29T03:45:00.000Z"),
    }, "year-to-date")).toMatchObject({
      start: bangkokDayWindow("2027-01-01").start,
      endExclusive: new Date("2027-02-28T03:45:00.000Z"),
    });
  });
});
