import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FilterBar } from "./filter-bar";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

describe("FilterBar date range", () => {
  it("uses the shared date range picker instead of a native month input", () => {
    const { container } = render(
      <FilterBar
        categories={[]}
        claimants={[]}
        values={{ mode: "range", startDate: "2026-01-01", endDate: "2026-01-31" }}
        zones={[]}
      />,
    );

    expect(container.querySelector('input[name="mode"]')?.getAttribute("value")).toBe("range");
    expect(container.querySelector('input[name="startDate"]')?.getAttribute("value")).toBe("2026-01-01");
    expect(container.querySelector('input[name="endDate"]')?.getAttribute("value")).toBe("2026-01-31");
    expect(container.querySelector('input[type="month"]')).toBeNull();
  });

  it("supports the same unset default period shown on the dashboard", () => {
    const { container } = render(
      <FilterBar
        categories={[]}
        claimants={[]}
        initiallyUnset
        values={{}}
        zones={[]}
      />,
    );

    expect(screen.getByRole("button", { name: /Default dashboard periods/i, hidden: true })).toBeTruthy();
    expect(container.querySelector<HTMLInputElement>('input[name="startDate"]')?.disabled).toBe(true);
  });

  it("shows search outside the advanced filters and submits them together", () => {
    const { container } = render(
      <FilterBar categories={[]} claimants={[]} values={{}} zones={[]} />,
    );

    const search = screen.getByRole("textbox", { name: "ค้นหางาน CM" });
    const status = container.querySelector('select[name="status"]');
    expect(search.closest("details")).toBeNull();
    expect(status?.closest("details")).toBe(screen.getByTestId("work-filter-bar"));
    expect(search.closest("form")).toBe(status?.closest("form"));
  });

  it("applies a search in place and retains the selected work group", () => {
    render(<FilterBar categories={[]} claimants={[]} initiallyUnset values={{ statusGroup: "IN_PROCESS" }} zones={[]} />);
    const search = screen.getByRole("textbox", { name: "ค้นหางาน CM" });
    fireEvent.change(search, { target: { value: " Pump " } });
    fireEvent.submit(search.closest("form")!);
    expect(push).toHaveBeenLastCalledWith("/work?statusGroup=IN_PROCESS&search=Pump", { scroll: false });
  });
});
