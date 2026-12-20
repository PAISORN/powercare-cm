import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("work detail compact layout", () => {
  it("keeps the work detail page using compact grouped panels", () => {
    const source = readFileSync("components/work-detail-page/work-detail-workspace.tsx", "utf8");

    expect(source).toContain("work-detail-grid");
    expect(source).toContain("work-action-panel");
    expect(source).toContain("work-compact-form");
    expect(source).toContain("{hasQuickActions ?");
    expect(source).toContain('className="dashboard-workspace-control work-cancel-button"');
    expect(source).toContain("min-w-0 flex-1 rounded-md border p-3 text-black sm:min-w-72");
    expect(source).toContain("w-full rounded-md border border-[var(--line)] px-4 py-2 sm:w-auto");
    expect(source).toContain("dark:bg-amber-50 dark:text-slate-900");
  });

  it("uses the modern work detail command-center layout", () => {
    const source = [
      "components/work-detail-page/work-detail-workspace.tsx",
      "components/work-detail-page/work-detail-support.tsx",
    ].map((file) => readFileSync(file, "utf8")).join("\n");

    expect(source).toContain("work-detail-hero");
    expect(source).toContain("work-meta-strip");
    expect(source).toContain("work-operations-grid");
    expect(source).toContain('title="การดำเนินงาน" icon="settings"');
    expect(source).toContain("work-audit-timeline");
    expect(source).toContain("ประวัติสถานะ");
    expect(source).toContain("WorkStatusTimelineRow");
    expect(source).toContain("work.statusHistory.toReversed().map");
    expect(source).toContain("active={index === 0}");
    expect(source).toContain("event.toStatus === WorkStatus.NEW");
    expect(source).toContain("? work.requesterName");
    expect(source).toContain("technicianCompletionTimelineNote");
    expect(source).toContain("whitespace-pre-wrap");
    expect(source).not.toContain("work.auditEvents.map");
  });

  it("uses the shared workspace surface for the work header", () => {
    const source = readFileSync("components/work-detail-page/work-detail-workspace.tsx", "utf8");

    expect(source).toContain('className="dashboard-workspace-panel work-detail-hero"');
    expect(source).not.toContain("work-detail-hero mx-auto w-full max-w-3xl rounded-3xl border border-cyan");
    expect(source).not.toContain("bg-gradient-to-br");
    expect(source).not.toContain("from-slate-950");
  });

  it("keeps the tabs above the work details and history, followed by a full-width action area", () => {
    const source = readFileSync("components/work-detail-page/work-detail-workspace.tsx", "utf8");

    const tabs = source.indexOf('data-testid="work-workspace-tabs"');
    const overview = source.indexOf('title="ข้อมูลใบแจ้งซ่อม"');
    const auditHistory = source.indexOf('title="ประวัติสถานะ"');
    const operationsGrid = source.indexOf("work-operations-grid");
    const operationsPanel = source.indexOf('title="การดำเนินงาน"', operationsGrid);
    const claimButton = source.indexOf("รับงาน", operationsPanel);
    const assignmentPanel = source.indexOf("มอบหมายงานให้ช่าง", operationsPanel);
    const storeColumn = source.indexOf('hidden={workspaceTab !== "issue"}', operationsGrid);
    const storeRequest = source.indexOf("IssueRequestForm", storeColumn);

    expect(operationsGrid).toBeGreaterThan(-1);
    expect(source).toContain('data-testid="work-workspace-tabs"');
    expect(source).toContain("?workspaceTab=operations");
    expect(source).toContain("?workspaceTab=issue");
    expect(source.match(/scroll=\{false\}/g)).toHaveLength(2);
    expect(tabs).toBeGreaterThan(-1);
    expect(overview).toBeGreaterThan(tabs);
    expect(auditHistory).toBeGreaterThan(overview);
    expect(operationsGrid).toBeGreaterThan(auditHistory);
    expect(storeColumn).toBeGreaterThan(operationsGrid);
    expect(operationsPanel).toBeGreaterThan(operationsGrid);
    expect(claimButton).toBeGreaterThan(operationsPanel);
    expect(assignmentPanel).toBeGreaterThan(operationsPanel);
    expect(storeRequest).toBeGreaterThan(storeColumn);
    expect(operationsPanel).toBeGreaterThan(storeRequest);
  });

  it("hides the old operation tab labels and supports canceling a pending store issue request", () => {
    const source = [
      "modules/cm-work/work-detail-page-data.ts",
      "app/work/[id]/actions.ts",
      "components/work-detail-page/work-detail-workspace.tsx",
      "components/work-detail-page/work-detail-support.tsx",
    ].map((file) => readFileSync(file, "utf8")).join("\n");

    expect(source).toContain("cancelOwnPendingStoreIssueAction");
    expect(source).toContain("requesterUserId: true");
    expect(source).toContain("issue.status === StoreIssueStatus.WAITING_ENGINEER_APPROVAL");
    expect(source).toContain("issue.requesterUserId === currentUserId");
    expect(source).not.toContain("grid grid-cols-2 overflow-hidden rounded-xl border border-[var(--line)] text-sm font-bold sm:grid-cols-4");
    expect(source).not.toContain("RotateCcw");
    expect(source).not.toContain("Archive");
    expect(source).not.toContain("Ban");
  });
});
