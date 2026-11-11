import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  storeStock: { findMany: vi.fn() },
  stockMovement: { findMany: vi.fn() },
  sparePartIssue: { findMany: vi.fn() },
  sparePart: { findMany: vi.fn() },
}));

vi.mock("../../lib/db", () => ({ db: mocks }));

describe("Store report export query", () => {
  const range = {
    start: new Date("2026-09-01T00:00:00.000Z"),
    end: new Date("2026-09-30T23:59:59.999Z"),
  };
  const input = {
    plantId: "site-1",
    reportType: "STOCK_BALANCE" as const,
    itemKind: "SPARE_PART" as const,
    movementType: "ALL",
    issueStatus: "ALL",
    itemIds: [],
    search: "seal",
    storeId: "store-1",
    typeId: "type-1",
    categoryId: "category-1",
    materialGroupId: "group-1",
    unit: "PCS",
    stockStatus: "all" as const,
    range,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.sparePart.findMany.mockResolvedValue([]);
    mocks.storeStock.findMany.mockResolvedValue([
      {
        id: "stock-1",
        storeId: "store-1",
        sparePartId: "part-1",
        quantity: 2,
        store: {
          id: "store-1",
          code: "MAIN",
          name: "Main Store",
          location: null,
          category: null,
        },
        sparePart: {
          id: "part-1",
          code: "SP-001",
          itemCode: "ITEM-001",
          itemKind: "SPARE_PART",
          name: "Seal",
          description: null,
          unit: "PCS",
          minStock: 3,
          maxStock: 10,
          latestUnitPrice: 50,
          reorderPoint: 4,
          categoryId: "category-1",
          materialGroupId: "group-1",
          typeId: "type-1",
          defaultStoreId: "store-1",
          active: true,
          category: { name: "Mechanical" },
          materialGroup: { name: "Seals" },
          type: { code: "EXP", name: "Expense" },
        },
      },
    ]);
    mocks.stockMovement.findMany.mockResolvedValue([
      {
        movementType: "RECEIVE",
        quantityChange: 4,
        store: { id: "store-1" },
        sparePart: { id: "part-1" },
      },
      {
        movementType: "ISSUE",
        quantityChange: -2,
        store: { id: "store-1" },
        sparePart: { id: "part-1" },
      },
    ]);
  });

  it("applies the selected Site and Stock filters to balance exports", async () => {
    const { loadStoreReportExportRows } =
      await import("./store-report-export-prisma");

    const rows = await loadStoreReportExportRows(input);

    expect(mocks.storeStock.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          plantId: "site-1",
          storeId: "store-1",
          store: { plantId: "site-1", active: true },
          sparePart: expect.objectContaining({
            plantId: "site-1",
            active: true,
            itemKind: "SPARE_PART",
            typeId: "type-1",
            categoryId: "category-1",
            materialGroupId: "group-1",
            unit: "PCS",
          }),
        }),
      }),
    );
    expect(mocks.stockMovement.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          plantId: "site-1",
          storeId: "store-1",
          occurredAt: { gte: range.start, lte: range.end },
        }),
      }),
    );
    expect(rows).toEqual([
      expect.objectContaining({
        "Store Code": "MAIN",
        "Item Code": "SP-001",
        "Received Quantity": 4,
        "Issued Quantity": 2,
        Quantity: 2,
        "Unit Price": 50,
        "Total Value": 100,
      }),
    ]);
  });

  it("exports a selected item with no period movements instead of dropping it", async () => {
    const { loadStoreReportExportRows } = await import("./store-report-export-prisma");
    mocks.stockMovement.findMany.mockResolvedValue([]);
    const rows = await loadStoreReportExportRows({ ...input, reportType: "ISSUE_BY_DATE", itemIds: ["part-1"] });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ "Item Code": "ITEM-001", Quantity: 2, "Received Quantity": 0, "Issued Quantity": 0 });
    expect(mocks.sparePart.findMany).not.toHaveBeenCalled();
  });

  it("includes master items without Stock and retains Site/selection constraints", async () => {
    const { loadStoreReportExportRows } = await import("./store-report-export-prisma");
    const stock = (await mocks.storeStock.findMany())[0];
    mocks.sparePart.findMany.mockResolvedValue([{ ...stock.sparePart, id: "unstocked", itemCode: "UNSTOCKED" }]);
    mocks.stockMovement.findMany.mockResolvedValue([]);
    const rows = await loadStoreReportExportRows({ ...input, reportType: "ISSUE_BY_DATE", storeId: "", itemIds: ["part-1", "unstocked"] });
    expect(rows).toHaveLength(2);
    expect(rows.find(row => row["Item Code"] === "UNSTOCKED")).toMatchObject({ "Store Code": "-", Quantity: 0, "Issued Quantity": 0 });
    expect(mocks.sparePart.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ plantId: "site-1", active: true, id: { in: ["part-1", "unstocked"] } }) }));
  });

  it("does not include unselected stock rows", async () => {
    const { loadStoreReportExportRows } = await import("./store-report-export-prisma");
    mocks.stockMovement.findMany.mockResolvedValue([]);
    expect(await loadStoreReportExportRows({ ...input, reportType: "ISSUE_BY_DATE", itemIds: ["other-part"] })).toEqual([]);
  });

  it("exports all matching balances beyond the usual page limit", async () => {
    const { loadStoreReportExportRows } = await import("./store-report-export-prisma");
    const stock = (await mocks.storeStock.findMany())[0];
    mocks.storeStock.findMany.mockResolvedValue(Array.from({ length: 1001 }, (_, index) => ({ ...stock, id: `stock-${index}`, sparePartId: `part-${index}`, sparePart: { ...stock.sparePart, id: `part-${index}`, code: `P-${index}`, itemCode: `P-${index}` } })));
    mocks.stockMovement.findMany.mockResolvedValue([]);
    const rows = await loadStoreReportExportRows({ ...input, reportType: "ISSUE_BY_DATE", search: "" });
    expect(rows).toHaveLength(1001);
    expect(rows.some(row => row["Item Code"] === "P-1000")).toBe(true);
    for (const [query] of mocks.storeStock.findMany.mock.calls.slice(1)) {
      expect(query).not.toHaveProperty("take");
      expect(query).not.toHaveProperty("skip");
    }
  });
});
