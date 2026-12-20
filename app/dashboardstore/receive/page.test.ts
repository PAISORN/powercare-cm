import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("Inventory receive page", () => {
  it("renders recent receipts beside the receive form", () => {
    const source = readFileSync("app/dashboardstore/receive/page.tsx", "utf8");

    expect(source).toContain("CompactReceiveRow");
    expect(source).toContain("inventory-two-columns");
    expect(source).toContain("<ReceiveStockForm");
    expect(source).toContain("truncate");
  });
});
