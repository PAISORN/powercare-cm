import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { statusLabels, WorkStatus } from "../../modules/cm-work/cm-work-types";
import { dashboardStatusColors } from "../../modules/dashboard/dashboard-chart-data";
import { StatusOverviewContent } from "./cm-dashboard-visuals";

function statusRow(status: WorkStatus, value: number) {
  return { status, value, label: statusLabels[status], color: dashboardStatusColors[status] };
}

describe("CM status overview", () => {
  it("uses the status shares for the donut arcs and shows the same counts in the legend", () => {
    const rows = [statusRow(WorkStatus.CLAIMED, 3), statusRow(WorkStatus.CLOSED, 9), statusRow(WorkStatus.NEW, 0)];
    const { container } = render(<StatusOverviewContent rows={rows} total={12} activeTotal={3} />);
    const arcs = [...container.querySelectorAll("circle[pathLength]")];
    expect(arcs.map((arc) => arc.getAttribute("stroke-dasharray"))).toEqual(["25 75", "75 25"]);
    expect(arcs.map((arc) => arc.getAttribute("stroke-dashoffset"))).toEqual(["0", "-25"]);
    expect(arcs.map((arc) => arc.getAttribute("stroke"))).toEqual([dashboardStatusColors.CLAIMED, dashboardStatusColors.CLOSED]);

    const legend = within(screen.getByRole("list", { name: "จำนวนงานแยกตามสถานะ" }));
    expect(legend.getAllByRole("listitem")).toHaveLength(2);
    expect(legend.getByText("25%")).toBeTruthy();
    const closed = within(legend.getByText("ปิดงานแล้ว").closest("li")!);
    expect(closed.getByText("9")).toBeTruthy();
    expect(closed.getByText("75%")).toBeTruthy();
    expect(screen.getByText("12")).toBeTruthy();
    expect(screen.getByText("3 งาน")).toBeTruthy();
  });

  it("shows an empty ring for a period without work", () => {
    const { container } = render(<StatusOverviewContent rows={[statusRow(WorkStatus.NEW, 0)]} total={0} activeTotal={0} />);
    expect(container.querySelectorAll("circle")).toHaveLength(1);
    expect(screen.getByText("ยังไม่มีงานในช่วงที่เลือก")).toBeTruthy();
    expect(screen.queryByRole("list")).toBeNull();
  });
});
