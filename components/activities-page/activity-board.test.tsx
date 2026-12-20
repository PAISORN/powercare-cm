import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { WorkStatus } from "../../modules/cm-work/cm-work-types";
import { StoreIssueStatus } from "../../modules/store/store-types";
import type { ActivityBoardFilter, ActivityFeedItem, ActivityScope } from "../../modules/activities/activity-types";
import { ActivityBoardView } from "./activity-board";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const scope = { organization: { id: "org" }, plant: { id: "plant" } } as ActivityScope;
const filters: ActivityBoardFilter = { page: 1, search: "", sort: "latest", status: "all", type: "all" };
const date = new Date("2026-12-14T01:30:00Z");
const items: ActivityFeedItem[] = [
  {
    kind: "work", key: "owned-work", title: "CM-01", subtitle: "ปั๊มน้ำ · งานเครื่องกล", status: WorkStatus.IN_PROGRESS,
    occurredAt: date, highlight: true,
    work: {
      id: "work", number: "CM-01", categoryId: "category", claimantId: "actor", plantId: "plant", machineName: "ปั๊มน้ำ",
      problemTitle: "ตรวจปั๊มน้ำ", category: { name: "งานเครื่องกล" }, zone: { name: "Boiler" }, status: WorkStatus.IN_PROGRESS,
      claimedAt: date, inProgressAt: date, waitingToCloseAt: null, createdAt: date, claimant: null,
    },
  },
  {
    kind: "store", key: "store-approve-issue", title: "SI-01", subtitle: "รออนุมัติ · ผู้ขอทดสอบ", status: StoreIssueStatus.WAITING_ENGINEER_APPROVAL,
    occurredAt: date, sectionKey: "approve",
    issue: {
      id: "issue", number: "SI-01", status: StoreIssueStatus.WAITING_ENGINEER_APPROVAL, requesterName: "ผู้ขอทดสอบ",
      requestedAt: date, items: [
        { id: "part", requestedQty: 2, approvedQty: null, issuedQty: null, sparePart: { code: "P01", name: "ไส้กรอง", unit: "ชิ้น" } },
        { id: "part-2", requestedQty: 1, approvedQty: null, issuedQty: null, sparePart: { code: "P02", name: "ซีล", unit: "ชิ้น" } },
        { id: "part-3", requestedQty: 0.5, approvedQty: null, issuedQty: null, sparePart: { code: "P03", name: "น้ำมัน", unit: "ลิตร" } },
      ],
    },
  },
];

describe("My Activities board", () => {
  it("shows work and Store statuses and opens items in the selected view", () => {
    const { rerender } = render(<ActivityBoardView allItems={items} items={items} filters={filters} scope={scope} view="visual" />);
    const feed = screen.getByRole("list", { name: "กิจกรรมที่ต้องดำเนินการ" });
    expect(feed.getAttribute("data-view")).toBe("visual");
    expect(within(feed).getByText("ควรอัปเดต")).toBeTruthy();
    expect(within(feed).getByText("รออนุมัติ")).toBeTruthy();
    expect(within(feed).getByText("ไส้กรอง").closest("a")?.getAttribute("aria-haspopup")).toBe("dialog");
    expect(within(feed).getByText("ขอเบิก 3 ชิ้น · 0.5 ลิตร")).toBeTruthy();

    rerender(<ActivityBoardView allItems={items} items={items.slice(1)} filters={{ ...filters, search: "ไส้กรอง", type: "store" }} scope={scope} view="current" />);
    expect(feed.getAttribute("data-view")).toBe("current");
    expect(within(feed).getAllByRole("listitem")).toHaveLength(1);
    expect(within(feed).getByText("ขอเบิก 3 ชิ้น · 0.5 ลิตร")).toBeTruthy();
    const url = new URL(within(feed).getByRole("link").getAttribute("href")!, "http://localhost");
    expect(url.searchParams.get("activitySearch")).toBe("ไส้กรอง");
    expect(url.searchParams.get("activityType")).toBe("store");
    expect(url.searchParams.get("activityView")).toBe("current");
  });

  it("submits filters in place without changing the selected site or list view", () => {
    render(<ActivityBoardView allItems={items} items={items} filters={filters} scope={scope} view="current" />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "  ไส้กรอง " } });
    fireEvent.submit(screen.getByRole("search"));
    const [destination, options] = push.mock.lastCall!;
    expect(options).toEqual({ scroll: false });
    const url = new URL(destination, "http://localhost");
    expect(url.searchParams.get("plantId")).toBe("plant");
    expect(url.searchParams.get("activityView")).toBe("current");
    expect(url.searchParams.get("activitySearch")).toBe("ไส้กรอง");
  });
});
