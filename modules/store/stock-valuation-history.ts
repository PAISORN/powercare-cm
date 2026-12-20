import { bangkokDayWindow, getBangkokDateString } from "../../lib/date-time/bangkok-time";

type StockIdentity = { id: string; createdAt: Date };
type CurrentStock = {
  quantity: unknown;
  store: StockIdentity;
  sparePart: StockIdentity;
};
type RecordedBalance = {
  storeId: string;
  sparePartId: string;
  balanceAfter: unknown;
  unitPrice: unknown;
};

export function previousYearStockCutoff(now: Date) {
  const [year, month, day] = getBangkokDateString(now).split("-").map(Number);
  const priorMonthLength = new Date(Date.UTC(year - 1, month, 0)).getUTCDate();
  const priorDate = new Date(Date.UTC(year - 1, month - 1, Math.min(day, priorMonthLength)));
  return bangkokDayWindow(priorDate.toISOString().slice(0, 10)).endExclusive;
}

export function estimateRecordedStockValue(
  stocks: CurrentStock[],
  newestFirst: RecordedBalance[],
  cutoff: Date,
) {
  if (!newestFirst.length) return null;

  const stockKey = (storeId: string, sparePartId: string) => `${storeId}:${sparePartId}`;
  const balances = new Map<string, RecordedBalance>();
  const prices = new Map<string, number>();
  for (const movement of newestFirst) {
    const key = stockKey(movement.storeId, movement.sparePartId);
    if (!balances.has(key)) balances.set(key, movement);
    if (movement.unitPrice != null && !prices.has(movement.sparePartId)) {
      prices.set(movement.sparePartId, Number(movement.unitPrice));
    }
  }

  for (const stock of stocks) {
    const existedAtCutoff = stock.store.createdAt < cutoff && stock.sparePart.createdAt < cutoff;
    if (existedAtCutoff && Number(stock.quantity) !== 0 && !balances.has(stockKey(stock.store.id, stock.sparePart.id))) {
      return null;
    }
  }

  let value = 0;
  for (const balance of balances.values()) {
    if (balance.balanceAfter == null) return null;
    const quantity = Number(balance.balanceAfter);
    if (!Number.isFinite(quantity) || quantity < 0) return null;
    if (quantity === 0) continue;
    const price = prices.get(balance.sparePartId);
    if (price === undefined || !Number.isFinite(price) || price < 0) return null;
    value += quantity * price;
  }
  return value;
}
