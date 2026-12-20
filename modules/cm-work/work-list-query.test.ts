import { describe, expect, it } from "vitest";
import { WorkStatus } from "./cm-work-types";
import {
  buildPageHref,
  buildStatusFilterHref,
  buildWorkEditHref,
  buildWorkListHref,
  buildWorkScopeWhere,
  buildWorkWhere,
  getStatusDate,
  getWorkListDate,
  normalizePage,
  normalizeWorkFilters,
  orderWorkListRows,
  WORK_LIST_PAGE_SIZE,
  type WorkSearchParams,
} from "./work-list-query";

describe("work list query model", () => {
  it("preserves list filters and page while opening and closing the edit drawer", () => {
    const filters: WorkSearchParams = {
      search: "PUMP",
      status: WorkStatus.IN_PROGRESS,
      categoryId: "cat-1",
      mode: "month",
      month: "2026-09",
      page: "3",
      editWorkId: "ignored-old-drawer",
    };

    expect(buildWorkListHref(filters)).toBe(
      "/work?search=PUMP&categoryId=cat-1&mode=month&month=2026-09&status=IN_PROGRESS&page=3",
    );
    expect(buildWorkEditHref(filters, "work-9")).toBe(
      "/work?search=PUMP&categoryId=cat-1&mode=month&month=2026-09&status=IN_PROGRESS&page=3&editWorkId=work-9#edit-work-drawer",
    );
    expect(buildPageHref(filters, 2)).toContain("page=2");
    expect(buildStatusFilterHref(filters, WorkStatus.CLOSED)).toContain(
      "status=CLOSED",
    );
  });

  it("normalizes query input and constrains invalid pages", () => {
    expect(
      normalizeWorkFilters({ search: "  motor  ", zoneId: "  " }),
    ).toEqual({ search: "motor" });
    expect(normalizePage("0")).toBe(1);
    expect(normalizePage("2")).toBe(2);
    expect(normalizePage("1.5")).toBe(1);
  });

  it("builds date, operational scope, search, and in-process filters", () => {
    const start = new Date("2026-09-01T00:00:00.000Z");
    const endExclusive = new Date("2026-10-01T00:00:00.000Z");
    const where = buildWorkWhere(
      { search: "PUMP", statusGroup: "IN_PROCESS", claimantId: "user-1" },
      {
        mode: "month",
        bucket: "day",
        includeTerminal: false,
        start,
        endExclusive,
      },
      { organizationId: "org-1", plantId: "plant-1" },
    );

    expect(where).toMatchObject({
      organizationId: "org-1",
      plantId: "plant-1",
      claimantId: "user-1",
      createdAt: { gte: start, lt: endExclusive },
      status: { in: expect.arrayContaining([WorkStatus.IN_PROGRESS]) },
      OR: expect.arrayContaining([{ number: { contains: "PUMP" } }]),
    });
    expect(buildWorkScopeWhere({ organizationId: "org-1" })).toEqual({
      organizationId: "org-1",
    });
    expect(
      buildWorkScopeWhere({ organizationId: "org-1", plantId: "plant-1" }),
    ).toEqual({ plantId: "plant-1" });
  });

  it("uses the status-specific timestamp with history as fallback", () => {
    const createdAt = new Date("2026-09-01T01:00:00.000Z");
    const changedAt = new Date("2026-09-02T01:00:00.000Z");
    expect(
      getStatusDate({
        status: WorkStatus.WAITING_TO_CLOSE,
        createdAt,
        claimedAt: null,
        inProgressAt: null,
        waitingToCloseAt: null,
        closedAt: null,
        canceledAt: null,
        statusHistory: [{ changedAt }],
      }),
    ).toEqual(changedAt);
  });

  it("uses progress and edit dates for open work and the closing date for closed work", () => {
    const createdAt = new Date("2026-09-01T00:00:00Z");
    const closedAt = new Date("2026-09-03T00:00:00Z");
    const progress = new Date("2026-09-04T00:00:00Z");
    const edited = new Date("2026-09-05T00:00:00Z");
    const work = {
      status: WorkStatus.IN_PROGRESS,
      createdAt,
      claimedAt: null,
      inProgressAt: createdAt,
      waitingToCloseAt: null,
      closedAt: null,
      canceledAt: null,
      statusHistory: [{ changedAt: progress }],
      auditEvents: [],
    };

    expect(getWorkListDate(work)).toEqual(progress);
    expect(getWorkListDate({ ...work, auditEvents: [{ createdAt: edited }] })).toEqual(edited);
    const closed = { ...work, status: WorkStatus.CLOSED, closedAt, auditEvents: [{ createdAt: edited }] };
    expect(getWorkListDate(closed)).toEqual(closedAt);
    expect(getWorkListDate({ ...closed, closedAt: null })).toEqual(progress);
    expect(getWorkListDate({ ...work, status: WorkStatus.CANCELED, canceledAt: closedAt })).toEqual(closedAt);
  });

  it("brings older work with fresh activity into the first page", () => {
    const createdAt = new Date("2026-09-02T00:00:00Z");
    const newerRows = Array.from({ length: WORK_LIST_PAGE_SIZE }, (_, index) => ({
      id: `new-${index.toString().padStart(2, "0")}`,
      status: WorkStatus.NEW,
      createdAt,
      claimedAt: null,
      inProgressAt: null,
      waitingToCloseAt: null,
      closedAt: null,
      canceledAt: null,
      statusHistory: [],
      auditEvents: [],
    }));
    const existing = {
      ...newerRows[0],
      id: "old-work",
      status: WorkStatus.CLAIMED,
      createdAt: new Date("2026-09-01T00:00:00Z"),
      statusHistory: [{ changedAt: new Date("2026-09-03T00:00:00Z") }],
    };

    const ordered = orderWorkListRows([...newerRows.reverse(), existing]);
    expect(ordered.slice(0, 2).map(({ id }) => id)).toEqual(["old-work", "new-00"]);
    expect(ordered[WORK_LIST_PAGE_SIZE].id).toBe("new-49");
  });
});
