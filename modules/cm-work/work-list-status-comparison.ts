import type { WorkStatus } from "./cm-work-types";

type DailyWorkChange = {
  status: string;
  createdAt: Date;
  statusHistory: { fromStatus: string | null }[];
};

export function previousWorkStatusCounts(
  current: ReadonlyMap<WorkStatus, number>,
  dailyChanges: DailyWorkChange[],
  todayStart: Date,
) {
  const previous = new Map(current);
  for (const work of dailyChanges) {
    const firstChange = work.statusHistory[0];
    const currentStatus = work.status as WorkStatus;

    if (work.createdAt >= todayStart) {
      previous.set(currentStatus, (previous.get(currentStatus) ?? 0) - 1);
    } else if (firstChange) {
      // A legacy record imported directly into a status may have no recorded prior status.
      if (firstChange.fromStatus === null) return null;
      const priorStatus = firstChange.fromStatus as WorkStatus;
      previous.set(currentStatus, (previous.get(currentStatus) ?? 0) - 1);
      previous.set(priorStatus, (previous.get(priorStatus) ?? 0) + 1);
    }
  }
  return previous;
}
