import { describe, expect, it } from "vitest";
import {
  activityBoardRedirect,
  activityBoardType,
  activityCloseHref,
  activitySelectionHref,
  filterActivityBoardItems,
  resolveActivityBoardFilters,
  storeFeedItem,
} from "./activity-page-model";
import type { ActivityFeedItem, ActivityScope } from "./activity-types";

const scope = {
  organization: { id: "org-1" },
  plant: { id: "site-1" },
} as ActivityScope;

const work = (status: string, title: string, occurredAt: string) =>
  ({
    kind: "work",
    key: title,
    title,
    subtitle: "Pump · Mechanical",
    status,
    occurredAt: new Date(occurredAt),
    work: { machineName: "Pump A" },
  }) as ActivityFeedItem;

describe("activity page model", () => {
  it("normalizes invalid filters and preserves them in board URLs", () => {
    const filters = resolveActivityBoardFilters({
      activityPage: "-2",
      activitySearch: " Pump ",
      activitySort: "oldest",
      activityType: "unknown",
    });
    expect(filters).toEqual({
      page: 1,
      search: "Pump",
      sort: "oldest",
      status: "all",
      type: "all",
    });
    expect(activityBoardRedirect(scope, filters)).toContain(
      "organizationId=org-1&plantId=site-1",
    );
    const selection = new URL(activitySelectionHref(scope, filters, "CM-2", "current"), "http://localhost");
    const close = new URL(activityCloseHref(scope, filters, "current"), "http://localhost");
    expect(selection.searchParams.get("selectedActivity")).toBe("CM-2");
    expect(selection.searchParams.get("activityView")).toBe("current");
    expect(close.searchParams.get("activityView")).toBe("current");
    expect(close.searchParams.get("activitySearch")).toBe("Pump");
    expect(close.searchParams.get("activitySort")).toBe("oldest");
    expect(close.searchParams.has("selectedActivity")).toBe(false);
  });

  it("filters, classifies, and orders combined activities", () => {
    const items = [
      work("IN_PROGRESS", "CM-2", "2026-01-02"),
      work("WAITING_TO_CLOSE", "CM-1", "2026-01-01"),
    ];
    expect(activityBoardType(items[1])).toBe("review");
    expect(
      filterActivityBoardItems(items, {
        page: 1,
        search: "pump",
        sort: "oldest",
        status: "all",
        type: "all",
      }).map((item) => item.title),
    ).toEqual(["CM-1", "CM-2"]);
  });

  it("finds Store activities by the part name displayed on the card", () => {
    const issue = storeFeedItem({
      id: "issue-1", number: "SI-1", status: "WAITING_STORE_ISSUE", requesterName: "Requester", requestedAt: new Date("2026-01-02T00:00:00Z"),
      items: [{ id: "line-1", requestedQty: 1, approvedQty: null, issuedQty: null, sparePart: { code: "P-1", name: "ไส้กรอง", unit: "ชิ้น" } }],
    }, "issue");
    expect(filterActivityBoardItems([issue], resolveActivityBoardFilters({ activitySearch: "ไส้กรอง" }))).toEqual([issue]);
  });
});
