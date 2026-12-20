import { ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { AdminScopeHiddenFields } from "../../../components/admin-site-scope-selector";
import { AutoSubmitSelect } from "../../../components/auto-submit-select";
import { SparePartClassificationFields } from "../../../components/store/spare-part-classification-fields";
import type { AdminSiteScope } from "../../../modules/admin/admin-site-scope";
import type { StockListQuery } from "../../../modules/store/stock-list-query";
import type { StockPageData } from "../../../modules/store/stock-page-data";

export function StockFilterPanel({
  activeFilterCount,
  categories,
  materialGroups,
  scopedHref,
  scope,
  search,
  searchSuggestions,
  sparePartTypes,
  stockQuery,
  stockStatus,
  stores,
  units,
}: {
  activeFilterCount: number;
  categories: StockPageData["categories"];
  materialGroups: StockPageData["materialGroups"];
  scopedHref: string;
  scope: AdminSiteScope;
  search: string;
  searchSuggestions: StockPageData["searchSuggestions"];
  sparePartTypes: StockPageData["sparePartTypes"];
  stockQuery: StockListQuery;
  stockStatus: StockListQuery["stockStatus"];
  stores: StockPageData["stores"];
  units: StockPageData["units"];
}) {
  return (
    <Form action="/dashboardstore/stock" className="dashboard-workspace-panel inventory-toolbar" scroll={false}>
      <AdminScopeHiddenFields scope={scope} />
      <div className="inventory-toolbar-row">
        <label className="module-search min-w-[min(100%,15rem)] flex-1" data-form-field><span data-field-caption aria-hidden="true">ค้นหาอะไหล่</span>
            <Search
              aria-hidden="true"
              size={17}
            />
            <input
              autoComplete="off"
              aria-label="ค้นหาอะไหล่"
              defaultValue={search}
              list="stock-search-suggestions"
              name="search"
              placeholder="ค้นหา รหัสอะไหล่, รายการอะไหล่, Part No." data-form-control
            />
            <datalist id="stock-search-suggestions">
              {searchSuggestions.map((item) => (
                <option key={item.id} value={item.code}>
                  {item.itemCode ? `${item.itemCode} · ` : ""}
                  {item.name}
                </option>
              ))}
            </datalist>
        </label>
          <label className={labelClass} data-form-field>
            <span data-field-caption>คลังอะไหล่</span>
            <AutoSubmitSelect
              className={inputClass}
              defaultValue={stockQuery.storeId}
              name="storeId" data-form-control
            >
              <option value="">ทั้งหมด</option>
              {stores.map((store) => (
                <option key={store.id} value={store.id}>
                  {store.name}
                </option>
              ))}
            </AutoSubmitSelect>
          </label>
          <label className={labelClass} data-form-field>
            <span data-field-caption>สถานะสต็อก</span>
            <AutoSubmitSelect
              className={inputClass}
              defaultValue={stockStatus}
              name="stockStatus" data-form-control
            >
              <option value="all">ทั้งหมด</option>
              <option value="available">เพียงพอ</option>
              <option value="nearMin">ใกล้หมด</option>
              <option value="outOfStock">หมดสต็อก</option>
            </AutoSubmitSelect>
          </label>
        <button className="dashboard-workspace-control dashboard-workspace-control-primary" type="submit">ค้นหา</button>
        <Link className="dashboard-workspace-control" href={scopedHref} scroll={false}>ล้างตัวกรอง</Link>
      </div>
      <details className="group" data-testid="stock-filter-bar">
        <summary aria-label="ตัวกรอง" className="dashboard-workspace-control cursor-pointer list-none">
          <SlidersHorizontal aria-hidden="true" size={17} /> ตัวกรองเพิ่มเติม
          {activeFilterCount ? <span className="text-[var(--primary)]">{activeFilterCount}</span> : null}
          <ChevronDown aria-hidden="true" className="transition-transform group-open:rotate-180" size={15} />
        </summary>
        <div className="inventory-advanced">
          <label className={labelClass} data-form-field>
            <span data-field-caption>ชนิดรายการ</span>
            <AutoSubmitSelect
              className={inputClass}
              defaultValue={stockQuery.itemKind ?? ""}
              name="itemKind" data-form-control
            >
              <option value="">ทั้งหมด</option>
              <option value="SPARE_PART">อะไหล่</option>
              <option value="CHEMICAL">สารเคมี</option>
              <option value="OIL">น้ำมัน</option>
            </AutoSubmitSelect>
          </label>
          <label className={labelClass} data-form-field>
            <span data-field-caption>ประเภท</span>
            <AutoSubmitSelect
              className={inputClass}
              defaultValue={stockQuery.typeId}
              name="typeId" data-form-control
            >
              <option value="">ทั้งหมด</option>
              {sparePartTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </AutoSubmitSelect>
          </label>
          <SparePartClassificationFields
            categories={categories}
            className={inputClass}
            defaultCategoryId={stockQuery.categoryId}
            defaultMaterialGroupId={stockQuery.materialGroupId}
            filter
            groups={materialGroups}
          />
          <label className={labelClass} data-form-field>
            <span data-field-caption>หน่วยนับ</span>
            <AutoSubmitSelect
              className={inputClass}
              defaultValue={stockQuery.unit}
              name="unit" data-form-control
            >
              <option value="">ทั้งหมด</option>
              {units.map((item) => (
                <option key={item.unit} value={item.unit}>
                  {item.unit}
                </option>
              ))}
            </AutoSubmitSelect>
          </label>
          <button className="dashboard-workspace-control dashboard-workspace-control-primary self-end justify-self-start" type="submit">
            ใช้ตัวกรอง
          </button>
        </div>
      </details>
    </Form>
  );
}

const inputClass =
  "min-h-12 w-full rounded-xl border border-[var(--line)] bg-[var(--soft)] px-3 text-[var(--ink)] outline-none transition focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/15";
const labelClass = "inventory-field";
