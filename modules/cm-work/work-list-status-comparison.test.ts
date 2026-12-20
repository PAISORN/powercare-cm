import { describe, expect, it } from "vitest";
import { bangkokDayWindow } from "../../lib/date-time/bangkok-time";
import { WorkStatus } from "./cm-work-types";
import { previousWorkStatusCounts } from "./work-list-status-comparison";

const { start: todayStart } = bangkokDayWindow("2026-12-15");
const yesterday = new Date(todayStart.getTime() - 1);

describe("previousWorkStatusCounts", () => {
  it("uses the status before the first change and excludes work created at or after Bangkok midnight", () => {
    const current = new Map([[WorkStatus.CLOSED, 3], [WorkStatus.NEW, 1], [WorkStatus.IN_PROGRESS, 4]]);
    const previous = previousWorkStatusCounts(current, [
      { status: WorkStatus.CLOSED, createdAt: yesterday, statusHistory: [{ fromStatus: WorkStatus.IN_PROGRESS }, { fromStatus: WorkStatus.WAITING_TO_CLOSE }] },
      { status: WorkStatus.NEW, createdAt: todayStart, statusHistory: [{ fromStatus: null }] },
    ], todayStart);
    expect(previous).toEqual(new Map([[WorkStatus.CLOSED, 2], [WorkStatus.NEW, 0], [WorkStatus.IN_PROGRESS, 5]]));
    expect(current.get(WorkStatus.CLOSED)).toBe(3);
  });

  it("withholds comparisons if a legacy change gives no prior status", () => {
    expect(previousWorkStatusCounts(new Map([[WorkStatus.CLOSED, 1]]), [
      { status: WorkStatus.CLOSED, createdAt: yesterday, statusHistory: [{ fromStatus: null }] },
    ], todayStart)).toBeNull();
  });
});
