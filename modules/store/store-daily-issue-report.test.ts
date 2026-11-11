import { describe, expect, it } from "vitest";
import { buildDailyIssueReportRows, enumerateBangkokDateKeys } from "./store-daily-issue-report";

const basePart = {
  id: "part-1",
  itemKind: "SPARE_PART",
  code: "SP-001",
  itemCode: "BRG-001",
  name: "Bearing",
  unit: "ชิ้น",
  minStock: 2,
  latestUnitPrice: 100,
  categoryName: "Mechanical",
  materialGroupName: "Bearing Group",
};
const store = { id: "store-1", code: "RTB-ST", name: "Main Store" };

describe("daily issue report", () => {
  it("includes every stock row, including receive-only, zero stock and no movements", () => {
    const range = { start: new Date("2026-09-01T00:00:00+07:00"), end: new Date("2026-09-01T23:59:59+07:00") };
    const stocks = [0, 1, 2].map(index => ({ store, sparePart: { ...basePart, id: `part-${index}`, itemCode: `P-${index}` }, stockQuantity: index, unitPrice: 100 }));
    const rows = buildDailyIssueReportRows([{ ...stocks[1], movementType: "RECEIVE", quantityChange: 8, occurredAt: range.start }], range, stocks);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({ "Item Code": "P-0", Quantity: 0, "Issued Quantity": 0, "วันที่ 01/09/2026": 0 });
    expect(rows[1]).toMatchObject({ "Received Quantity": 8, "Issued Quantity": 0 });
    expect(rows[2]).toMatchObject({ Quantity: 2, "Received Quantity": 0, "Issued Quantity": 0 });
  });

  it("does not truncate exports at 1000 rows and keeps each store separate", () => {
    const stocks = Array.from({ length: 1001 }, (_, index) => ({ store: { ...store, id: `store-${index}`, code: `S-${String(index).padStart(4, "0")}` }, sparePart: basePart, stockQuantity: index, unitPrice: 100 }));
    const rows = buildDailyIssueReportRows([], { start: new Date("2026-09-01"), end: new Date("2026-09-02") }, stocks);
    expect(rows).toHaveLength(1001);
    expect(rows[1000]).toMatchObject({ "Store Code": "S-1000", Quantity: 1000 });
  });
  it("creates one ordered Excel column for every selected Bangkok date", () => {
    expect(enumerateBangkokDateKeys(
      new Date("2026-09-14T17:00:00.000Z"),
      new Date("2026-09-16T16:59:59.999Z"),
    )).toEqual(["2026-09-15", "2026-09-16"]);
  });

  it("aggregates actual issued quantities by item, store, and day", () => {
    const rows = buildDailyIssueReportRows([
      { occurredAt: new Date("2026-09-14T01:00:00.000Z"), movementType: "RECEIVE", quantityChange: 99, stockQuantity: 42, unitPrice: 80, store, sparePart: basePart },
      { occurredAt: new Date("2026-09-15T01:00:00.000Z"), movementType: "RECEIVE", quantityChange: 10, stockQuantity: 42, unitPrice: 80, store, sparePart: basePart },
      { occurredAt: new Date("2026-09-15T02:00:00.000Z"), movementType: "ISSUE", quantityChange: -2, stockQuantity: 42, unitPrice: 90, store, sparePart: basePart },
      { occurredAt: new Date("2026-09-15T10:00:00.000Z"), movementType: "ISSUE", quantityChange: -1, stockQuantity: 42, unitPrice: 100, store, sparePart: basePart },
      { occurredAt: new Date("2026-09-16T03:00:00.000Z"), movementType: "ISSUE", quantityChange: -4, stockQuantity: 42, unitPrice: null, store, sparePart: basePart },
    ], {
      start: new Date("2026-09-14T17:00:00.000Z"),
      end: new Date("2026-09-16T16:59:59.999Z"),
    });

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      "Store Code": "RTB-ST",
      "Store Name": "Main Store",
      "Item Type": "SPARE_PART",
      "Item Code": "BRG-001",
      "Item Name": "Bearing",
      Category: "Mechanical",
      "Material Group": "Bearing Group",
      "Received Quantity": 10,
      "Issued Quantity": 7,
      Quantity: 42,
      Minimum: 2,
      Unit: "ชิ้น",
      "Unit Price": 100,
      "Total Value": 4200,
      "วันที่ 15/09/2026": 3,
      "วันที่ 16/09/2026": 4,
    });
    expect(Object.keys(rows[0]).slice(-2)).toEqual(["วันที่ 15/09/2026", "วันที่ 16/09/2026"]);
  });
});
