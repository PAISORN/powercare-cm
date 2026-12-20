import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("Inventory movements page", () => {
  it("adds a dedicated stock movement page under Inventory", () => {
    expect(existsSync("app/dashboardstore/movements/page.tsx")).toBe(true);
    const source = readFileSync("app/dashboardstore/movements/page.tsx", "utf8");

    expect(source).toContain('title="Stock Movement"');
    expect(source).toContain("ความเคลื่อนไหวของสต็อก");
    expect(source).toContain('name="movementType"');
    expect(source).toContain("db.stockMovement.findMany");
    expect(source).toContain("VIEW_STORE_STOCK");
    expect(source).toContain('StockHeaderReplacementController regionId="stock-movement-table-region"');
    expect(source).toContain("data-stock-table-header");
    expect(source).toContain("data-stock-replacement-header");
    expect(source).toContain("const pageSize = 50");
    expect(source).toContain("Stock movement pagination");
    expect(source).toContain("skip: (currentPage - 1) * pageSize");
    expect(source).toContain('<th className="px-4 py-4">Tracking</th>');
    expect(source).toContain('movement.movementType === StockMovementType.ISSUE');
    expect(source).toContain('movement.refType === "SparePartIssue"');
    expect(source).toContain("storeTrackingHref");
    expect(source).toContain("PreserveListPositionLink");
  });
});
