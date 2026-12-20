import { StockMovementType } from "../../modules/store/store-types";

const number = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 });

export function InventoryMovementBadge({ movementType }: { movementType: string }) {
  const label = movementType === StockMovementType.RECEIVE ? "รับเข้า"
    : movementType === StockMovementType.ISSUE ? "เบิกจ่าย"
    : movementType === StockMovementType.ADJUSTMENT ? "ปรับยอด" : movementType;
  return <span className="inventory-pill" data-tone={movementType === StockMovementType.RECEIVE ? "green" : movementType === StockMovementType.ISSUE ? "red" : "amber"}>{label}</span>;
}

export function InventoryQuantityChange({ quantity, unit }: { quantity: number; unit?: string }) {
  return <span className="inventory-change font-bold tabular-nums" data-tone={quantity > 0 ? "green" : quantity < 0 ? "red" : undefined}>{quantity > 0 ? "+" : ""}{number.format(quantity)}{unit ? " " + unit : ""}</span>;
}
