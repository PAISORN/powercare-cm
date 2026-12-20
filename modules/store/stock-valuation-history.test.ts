import { describe, expect, it } from "vitest";
import { formatCompactBaht } from "../../lib/compact-baht";
import { estimateRecordedStockValue, previousYearStockCutoff } from "./stock-valuation-history";

describe("Store dashboard money formatting", () => {
  it("uses K for thousands and M for millions with two decimal places at most", () => {
    expect(formatCompactBaht(999.5)).toBe("฿999.5");
    expect(formatCompactBaht(1_000)).toBe("฿1K");
    expect(formatCompactBaht(-40_850)).toBe("-฿40.85K");
    expect(formatCompactBaht(6_956_175.52)).toBe("฿6.96M");
  });
});

describe("previous-year inventory valuation", () => {
  const cutoff = new Date("2025-12-14T17:00:00.000Z");
  const createdAt = new Date("2025-01-01T00:00:00.000Z");
  const stock = {
    quantity: 20,
    store: { id: "main", createdAt },
    sparePart: { id: "bearing", createdAt },
  };
  const entry = { storeId: "main", sparePartId: "bearing", balanceAfter: 12, unitPrice: 25 };

  it("uses the end of the same Bangkok date in the prior year", () => {
    expect(previousYearStockCutoff(new Date("2026-12-14T09:00:00.000Z"))).toEqual(cutoff);
    expect(previousYearStockCutoff(new Date("2028-02-29T03:00:00.000Z"))).toEqual(new Date("2027-02-28T17:00:00.000Z"));
  });

  it("uses the latest recorded balance per store and the last recorded price per item", () => {
    expect(estimateRecordedStockValue([stock], [
      { ...entry, balanceAfter: 10, unitPrice: null },
      { ...entry, storeId: "secondary", balanceAfter: 4 },
      entry,
    ], cutoff)).toBe(350);
  });

  it("distinguishes a genuine zero balance from missing records or pricing", () => {
    expect(estimateRecordedStockValue([stock], [], cutoff)).toBeNull();
    expect(estimateRecordedStockValue([stock], [{ ...entry, unitPrice: null }], cutoff)).toBeNull();
    expect(estimateRecordedStockValue([stock], [{ ...entry, balanceAfter: 0, unitPrice: null }], cutoff)).toBe(0);
    expect(estimateRecordedStockValue([stock], [{ ...entry, storeId: "secondary" }], cutoff)).toBeNull();
  });
});
