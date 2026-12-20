"use client";

import { Beaker, Droplets, FilterX, Minus, Package, PackagePlus, Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { WorkspaceArtwork } from "../workspace-artwork";

type StoreOption = { id: string; name: string; code: string; categoryName?: string };
type SparePartOption = {
  id: string;
  name: string;
  code: string;
  itemCode?: string | null;
  itemKind?: string;
  unit: string;
  minStock: number;
  categoryName?: string;
  materialGroupName?: string;
  typeName?: string;
  stocks: Array<{ storeId: string; quantity: number }>;
};
type ReceiveLine = { id: number; storeId: string; sparePartId: string; sparePartSearch: string; quantity: string; unitPrice: string };
const emptyLine = { storeId: "", sparePartId: "", sparePartSearch: "", quantity: "", unitPrice: "" };
const baht = new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" });
type StockStatus = "ALL" | "ENOUGH" | "LOW" | "OUT";
type ReceiveFilters = {
  search: string;
  storeId: string;
  type: string;
  category: string;
  materialGroup: string;
  unit: string;
  stockStatus: StockStatus;
};

const initialFilters: ReceiveFilters = {
  search: "",
  storeId: "ALL",
  type: "ALL",
  category: "ALL",
  materialGroup: "ALL",
  unit: "ALL",
  stockStatus: "ALL",
};

type ReceiveStockFormProps = {
  action: (formData: FormData) => void | Promise<void>;
  organizationId: string;
  plantId: string;
  stores: StoreOption[];
  spareParts: SparePartOption[];
};

export function ReceiveStockForm({
  action,
  organizationId,
  plantId,
  stores,
  spareParts,
}: ReceiveStockFormProps) {
  const [lines, setLines] = useState<ReceiveLine[]>([{ ...emptyLine, id: 1 }]);
  const [filters, setFilters] = useState<ReceiveFilters>(initialFilters);
  const [itemKind, setItemKind] = useState<"SPARE_PART" | "CHEMICAL" | "OIL">("SPARE_PART");
  const canSubmit = stores.length > 0 && spareParts.length > 0;
  const kindParts = useMemo(
    () => spareParts.filter((part) => (part.itemKind ?? "SPARE_PART") === itemKind),
    [itemKind, spareParts],
  );
  const filterOptions = useMemo(() => ({
    types: uniqueSorted(kindParts.map((part) => part.typeName ?? "")),
    categories: uniqueSorted(kindParts.map((part) => part.categoryName ?? "")),
    materialGroups: uniqueSorted(kindParts.filter((part) => filters.category === "ALL" || part.categoryName === filters.category).map((part) => part.materialGroupName ?? "")),
    units: uniqueSorted(kindParts.map((part) => part.unit)),
  }), [filters.category, kindParts]);
  const filteredSpareParts = useMemo(
    () => kindParts.filter((part) => matchesReceiveFilters(part, filters)),
    [filters, kindParts],
  );
  const filteredStores = filters.storeId === "ALL"
    ? stores
    : stores.filter((store) => store.id === filters.storeId);
  const selectedLines = lines.filter((line) => line.sparePartId);
  const totalValue = selectedLines.reduce((sum, line) => sum + Number(line.quantity) * Number(line.unitPrice), 0);

  function updateLine(id: number, inputs: Partial<Omit<ReceiveLine, "id">>) {
    setLines((current) => current.map((line) => line.id === id ? { ...line, ...inputs } : line));
  }

  function addLine() {
    setLines((current) => [...current, {
      ...emptyLine,
      id: Math.max(...current.map((line) => line.id)) + 1,
      storeId: filters.storeId === "ALL" ? "" : filters.storeId,
    }]);
  }

  function removeLine(id: number) {
    setLines((current) => (current.length === 1 ? current : current.filter((line) => line.id !== id)));
  }

  return (
    <form action={action} className="inventory-receive-form space-y-4">
      <input name="organizationId" type="hidden" value={organizationId} />
      <input name="plantId" type="hidden" value={plantId} />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <label className={labelClass} data-form-field>
          <span data-field-caption>วันที่รับเข้า</span>
          <input
            className={inputClass}
            defaultValue={toLocalDateTimeInput(new Date())}
            name="receivedAt"
            required
            type="datetime-local" data-form-control
          />
        </label>
        <label className={labelClass} data-form-field>
          <span data-field-caption>เลขที่เอกสารอ้างอิง</span>
          <input className={inputClass} name="referenceNo" data-form-control placeholder=" " />
        </label>
        <label className={labelClass} data-form-field>
          <span data-field-caption>ผู้ขาย / Supplier</span>
          <input className={inputClass} name="supplierName" data-form-control placeholder=" " />
        </label>
        <label className={labelClass} data-form-field>
          <span data-field-caption>หมายเหตุ</span>
          <input className={inputClass} name="note" data-form-control placeholder=" " />
        </label>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="inventory-section-title"><WorkspaceArtwork name="receive" placement="icon" />รายการรับเข้า</h2>
            <p className="text-sm text-[var(--muted)]">เพิ่มหลายรายการได้ในเอกสารเดียว</p>
          </div>
          <button className={secondaryButtonClass} onClick={addLine} type="button">
            <Plus size={17} />
            เพิ่มรายการ
          </button>
        </div>

        <div className="flex gap-1 overflow-x-auto border-b border-[var(--line)]" role="tablist" aria-label="ประเภทสิ่งของที่รับเข้า">
          {([
            ["SPARE_PART", "อะไหล่", Package],
            ["CHEMICAL", "สารเคมี", Beaker],
            ["OIL", "น้ำมัน", Droplets],
          ] as const).map(([value, label, Icon]) => (
            <button
              aria-selected={itemKind === value}
              className={`relative flex min-h-12 min-w-28 items-center justify-center gap-2 px-4 text-sm font-extrabold ${
                itemKind === value ? "text-[var(--primary)]" : "text-[var(--muted)]"
              }`}
              key={value}
              onClick={() => {
                setItemKind(value);
                setFilters(initialFilters);
                setLines([{ ...emptyLine, id: 1 }]);
              }}
              role="tab"
              type="button"
            >
              <Icon size={18} /> {label}
              {itemKind === value ? <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-[var(--primary)]" /> : null}
            </button>
          ))}
        </div>

        <div className="grid gap-3 rounded-2xl border border-[var(--line)] bg-[var(--soft)] p-4 sm:grid-cols-2 xl:grid-cols-3">
          <label className={labelClass} data-form-field>
            <span data-field-caption>ค้นหาอะไหล่</span>
            <span className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" size={17} />
              <input
                aria-label="ค้นหาอะไหล่สำหรับรับเข้า"
                className={`${inputClass} pl-10`}
                onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))}
                placeholder="รหัส, Item code, ชื่ออะไหล่"
                value={filters.search} data-form-control
              />
            </span>
          </label>
          <FilterSelect
            label="คลังอะไหล่"
            onChange={(storeId) => setFilters((current) => ({ ...current, storeId }))}
            options={stores.map((store) => ({ label: `${store.code} · ${store.name}`, value: store.id }))}
            value={filters.storeId}
          />
          <FilterSelect label="ประเภท" onChange={(type) => setFilters((current) => ({ ...current, type }))} options={filterOptions.types.map(toFilterOption)} value={filters.type} />
          <FilterSelect label="หมวดหมู่" onChange={(category) => setFilters((current) => ({ ...current, category, materialGroup: "ALL" }))} options={filterOptions.categories.map(toFilterOption)} value={filters.category} />
          <FilterSelect disabled={filters.category === "ALL"} label="กลุ่มอะไหล่/วัสดุ" onChange={(materialGroup) => setFilters((current) => ({ ...current, materialGroup }))} options={filterOptions.materialGroups.map(toFilterOption)} value={filters.materialGroup} />
          <FilterSelect label="หน่วยนับ" onChange={(unit) => setFilters((current) => ({ ...current, unit }))} options={filterOptions.units.map(toFilterOption)} value={filters.unit} />
          <FilterSelect
            label="สถานะสต็อก"
            onChange={(stockStatus) => setFilters((current) => ({ ...current, stockStatus: stockStatus as StockStatus }))}
            options={[
              { label: "เพียงพอ", value: "ENOUGH" },
              { label: "ใกล้หมด", value: "LOW" },
              { label: "หมดสต็อก", value: "OUT" },
            ]}
            value={filters.stockStatus}
          />
          <button className={`${secondaryButtonClass} self-end justify-center sm:col-span-2 xl:col-span-3 xl:justify-self-start`} onClick={() => setFilters(initialFilters)} type="button">
            <FilterX size={17} /> ล้างตัวกรอง
          </button>
        </div>

        <p className="text-xs font-semibold text-[var(--muted)]">
          พบ {filteredSpareParts.length.toLocaleString("th-TH")} จาก {spareParts.length.toLocaleString("th-TH")} รายการ
        </p>

        {lines.map((line, index) => {
          const lineParts = includeSelectedPart(filteredSpareParts, kindParts, line.sparePartId);
          return (
          <div
            key={line.id}
            className="inventory-receive-line"
          >
            <label className={labelClass} data-form-field>
              <span data-field-caption>คลัง</span>
              <select
                className={inputClass}
                name="storeId"
                onChange={(event) => updateLine(line.id, { storeId: event.target.value })}
                required
                value={line.storeId} data-form-control
              >
                <option disabled value="">
                  เลือกคลัง
                </option>
                {filteredStores.map((store) => (
                  <option key={store.id} value={store.id}>
                    {store.code} · {store.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelClass} data-form-field>
              <span data-field-caption>อะไหล่</span>
              <input name="sparePartId" type="hidden" value={line.sparePartId} />
              <span className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" size={17} />
                <input
                  autoComplete="off"
                  className={`${inputClass} pl-10`}
                  list={`receive-parts-${line.id}`}
                  onChange={(event) => {
                    const text = event.target.value;
                    const selected = lineParts.find((part) => receivePartLabel(part) === text);
                    updateLine(line.id, { sparePartSearch: text, sparePartId: selected?.id ?? "" });
                  }}
                  placeholder="พิมพ์รหัส Item code หรือชื่อ"
                  required
                  value={line.sparePartSearch} data-form-control
                />
                <datalist id={`receive-parts-${line.id}`}>
                  {lineParts.map((part) => <option key={part.id} value={receivePartLabel(part)}>{receivePartLabel(part)}</option>)}
                </datalist>
              </span>
              {line.sparePartSearch && !line.sparePartId ? <span className="text-xs text-amber-600">กรุณาเลือกรายการจากคำแนะนำ</span> : null}
            </label>
            <label className={labelClass} data-form-field>
              <span data-field-caption>จำนวน</span>
              <input className={inputClass} min="0.01" name="quantity" onChange={(event) => updateLine(line.id, { quantity: event.target.value })} required step="0.01" type="number" value={line.quantity} data-form-control placeholder=" " />
            </label>
            <label className={labelClass} data-form-field>
              <span data-field-caption>ราคาต่อหน่วย</span>
              <input className={inputClass} min="0" name="unitPrice" onChange={(event) => updateLine(line.id, { unitPrice: event.target.value })} step="0.01" type="number" value={line.unitPrice} data-form-control placeholder=" " />
            </label>
            <p className="self-end text-sm font-bold"><span className="block text-xs text-[var(--muted)]">รวม</span>{baht.format(Number(line.quantity) * Number(line.unitPrice))}</p>
            <button
              aria-label={`ลบรายการที่ ${index + 1}`}
              className="mt-auto flex size-12 items-center justify-center rounded-2xl border border-red-500/30 text-red-600 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-35"
              disabled={lines.length === 1}
              onClick={() => removeLine(line.id)}
              title="ลบรายการ"
              type="button"
            >
              <Minus size={18} />
            </button>
          </div>
          );
        })}
      </div>

      {!canSubmit ? (
        <p className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm font-semibold text-amber-700 dark:text-amber-300">
          กรุณาสร้างคลังและข้อมูลอะไหล่ก่อนรับ Stock
        </p>
      ) : null}

      <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface)]/95 p-3 shadow-md backdrop-blur">
        <p className="text-sm font-semibold" aria-live="polite">{selectedLines.length} รายการ · มูลค่ารวม <strong>{baht.format(totalValue)}</strong></p>
        <button
          className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-[var(--primary)] px-6 font-bold text-white transition hover:-translate-y-0.5 hover:bg-[var(--primary-strong)] disabled:cursor-not-allowed disabled:opacity-45"
          disabled={!canSubmit}
        >
          <PackagePlus size={19} />
          บันทึกรับเข้า Stock
        </button>
      </div>
    </form>
  );
}

function FilterSelect({
  disabled = false,
  label,
  onChange,
  options,
  value,
}: {
  disabled?: boolean;
  label: string;
  onChange: (value: string) => void;
  options: Array<{ label: string; value: string }>;
  value: string;
}) {
  return (
    <label className={labelClass} data-form-field>
      <span data-field-caption>{label}</span>
      <select className={inputClass} disabled={disabled} onChange={(event) => onChange(event.target.value)} value={value} data-form-control>
        <option value="ALL">ทั้งหมด</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}

function matchesReceiveFilters(part: SparePartOption, filters: ReceiveFilters) {
  const search = filters.search.trim().toLocaleLowerCase("th-TH");
  const haystack = [part.code, part.itemCode, part.name, part.typeName, part.categoryName, part.materialGroupName, part.unit]
    .filter(Boolean)
    .join(" ")
    .toLocaleLowerCase("th-TH");
  const relevantStocks = filters.storeId === "ALL"
    ? part.stocks
    : part.stocks.filter((stock) => stock.storeId === filters.storeId);
  const quantity = relevantStocks.reduce((sum, stock) => sum + stock.quantity, 0);
  const status = quantity <= 0 ? "OUT" : quantity <= part.minStock ? "LOW" : "ENOUGH";

  return (
    (!search || haystack.includes(search)) &&
    (filters.storeId === "ALL" || relevantStocks.length > 0) &&
    (filters.type === "ALL" || part.typeName === filters.type) &&
    (filters.category === "ALL" || part.categoryName === filters.category) &&
    (filters.materialGroup === "ALL" || part.materialGroupName === filters.materialGroup) &&
    (filters.unit === "ALL" || part.unit === filters.unit) &&
    (filters.stockStatus === "ALL" || status === filters.stockStatus)
  );
}

function includeSelectedPart(filtered: SparePartOption[], all: SparePartOption[], selectedId: string) {
  if (!selectedId || filtered.some((part) => part.id === selectedId)) return filtered;
  const selected = all.find((part) => part.id === selectedId);
  return selected ? [selected, ...filtered] : filtered;
}

function receivePartLabel(part: SparePartOption) {
  return `${part.code} · ${part.itemCode || "-"} · ${part.name} (${part.unit})`;
}

function toFilterOption(value: string) {
  return { label: value, value };
}

function uniqueSorted(values: string[]) {
  return [...new Set(values.filter(Boolean))].sort((left, right) => left.localeCompare(right, "th"));
}

function toLocalDateTimeInput(date: Date) {
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

const inputClass =
  "min-h-12 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)] outline-none transition focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/15";
const labelClass = "grid gap-1.5 text-sm font-bold";
const secondaryButtonClass =
  "inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-sm font-bold transition hover:border-[var(--primary)] hover:text-[var(--primary)]";
