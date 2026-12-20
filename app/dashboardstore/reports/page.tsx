import { ChevronDown, Download, FileSpreadsheet, FileText } from "lucide-react";
import Form from "next/form";
import { redirect } from "next/navigation";
import { AdminScopeHiddenFields } from "../../../components/admin-site-scope-selector";
import { DashboardMetricBody } from "../../../components/dashboard-workspace";
import { StoreReportItemPicker } from "../../../components/store/store-report-item-picker";
import { WorkspaceArtwork, type WorkspaceArtworkName } from "../../../components/workspace-artwork";
import { bangkokDayWindow, formatThaiMediumDateTime, getBangkokDateString } from "../../../lib/date-time/bangkok-time";
import { requireUser } from "../../../lib/session";
import { canUseUserPermission, PermissionKey } from "../../../modules/auth/site-admin-permissions";
import { resolveStorePageScope } from "../../../modules/store/store-page-scope";
import { loadStoreReportPageData } from "../../../modules/store/store-report-page-data";
import { StockMovementType } from "../../../modules/store/store-types";
import { InventoryHeading } from "../inventory-heading";
import { InventoryMovementBadge, InventoryQuantityChange } from "../inventory-movement";
import "../inventory-workspace.css";

const reportRoute = "/dashboardstore/reports";
const exportFormId = "inventory-report-export";
const quantity = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 });
const baht = new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" });

type PageQuery = {
  organizationId?: string;
  plantId?: string;
  startDate?: string;
  endDate?: string;
  storeId?: string;
  movementType?: string;
};

export default async function StoreReportsPage({ searchParams }: { searchParams: Promise<PageQuery> }) {
  const user = await requireUser();
  if (!canUseUserPermission(user, PermissionKey.VIEW_STORE_REPORTS)) redirect("/dashboardcm");

  const query = await searchParams;
  const scope = await resolveStorePageScope(user, query);
  const range = resolveDateRange(query);
  const canViewStockValue = canUseUserPermission(user, PermissionKey.VIEW_STOCK_VALUE);
  const storeId = query.storeId || undefined;
  const movementType = Object.values(StockMovementType).find((type) => type === query.movementType);
  const { categories, exportItems, issueSummary, materialGroups, movements, movementSummary, sparePartTypes, stockSummary, stores, units } =
    await loadStoreReportPageData(scope.plant.id, range, canViewStockValue, { storeId, movementType });
  const filterKey = [scope.plant.id, range.startInput, range.endInput, storeId, movementType].join("/");

  return (
    <div className="module-workspace inventory-workspace">
      <InventoryHeading
        artwork="chart"
        title="Store Reports"
        description="สรุปยอดคงคลัง การรับ–จ่าย และสถานะใบเบิก"
        route={reportRoute}
        scope={scope}
        actions={
          <>
            <button className="dashboard-workspace-control inventory-export" form={exportFormId} name="format" value="xlsx">
              <FileSpreadsheet size={16} /> Export Excel
            </button>
            <button className="dashboard-workspace-control" form={exportFormId} name="format" value="pdf">
              <FileText size={16} /> Export PDF
            </button>
          </>
        }
      />

      <section className="inventory-data-panel p-4" aria-label="ตัวกรองรายงาน">
        <Form action={reportRoute} className="inventory-toolbar-row" key={filterKey} scroll={false}>
          <AdminScopeHiddenFields scope={scope} />
          <ReportDateFields start={range.startInput} end={range.endInput} />
          <label className="inventory-field" data-form-field>
            <span data-field-caption>คลังสินค้า</span>
            <select className="inventory-input" name="storeId" defaultValue={storeId ?? ""} data-form-control>
              <option value="">ทุกคลัง</option>
              {stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}
            </select>
          </label>
          <MovementField value={movementType} />
          <button className="dashboard-workspace-control dashboard-workspace-control-primary">ดูรายงาน</button>
        </Form>

        <details className="mt-3">
          <summary className="dashboard-workspace-control w-fit cursor-pointer">
            <Download size={15} /> ตัวเลือกการส่งออก <ChevronDown size={14} />
          </summary>
          <form
            action="/dashboardstore/reports/export"
            className="grid gap-3 pt-3 sm:grid-cols-2 xl:grid-cols-4"
            id={exportFormId}
            key={filterKey}
            method="get"
            target="_blank"
          >
            <AdminScopeHiddenFields scope={scope} />
            <StoreReportItemPicker
              categories={categories}
              defaultStoreId={storeId}
              items={exportItems}
              materialGroups={materialGroups}
              stores={stores}
              types={sparePartTypes}
              units={units.map((item) => item.unit)}
            />
            <ReportDateFields start={range.startInput} end={range.endInput} />
            <MovementField value={movementType} />
            <label className="inventory-field" data-form-field>
              <span data-field-caption>สถานะใบเบิก</span>
              <select className="inventory-input" defaultValue="ALL" name="issueStatus" data-form-control>
                <option value="ALL">ทั้งหมด</option>
                <option value="WAITING_ENGINEER_APPROVAL">รออนุมัติ</option>
                <option value="RETURNED_FOR_EDIT">ส่งกลับแก้ไข</option>
                <option value="WAITING_STORE_ISSUE">รอจ่าย Stock</option>
                <option value="NOT_ENOUGH_STOCK">Stock ไม่เพียงพอ</option>
                <option value="PARTIALLY_ISSUED">จ่ายบางส่วน</option>
                <option value="ISSUED">จ่ายครบแล้ว</option>
                <option value="ENGINEER_REJECTED">Engineer ปฏิเสธ</option>
                <option value="STORE_REJECTED">Store ปฏิเสธ</option>
                <option value="CANCELED">ยกเลิก</option>
              </select>
            </label>
          </form>
        </details>
      </section>

      <section aria-label="สรุปรายงาน Store" className="dashboard-workspace-metrics lg:grid-cols-4">
        <ReportCard artwork="inventory" label="Stock Balance" value={quantity.format(stockSummary.totalItems)} detail="รายการในสต็อก" />
        <ReportCard artwork="warning" label="Low Stock" value={quantity.format(stockSummary.lowStockItems.length)} detail="รายการที่ถึงหรือต่ำกว่าขั้นต่ำ" />
        <ReportCard artwork="complete" label="Receive" value={quantity.format(movementSummary.receivedQuantity)} detail="จำนวนรับเข้าในช่วงวันที่" />
        <ReportCard artwork="checklist" label="Issue" value={quantity.format(movementSummary.issuedQuantity)} detail="จำนวนจ่ายออกในช่วงวันที่" />
      </section>

      <div className="inventory-two-columns">
        <section className="inventory-data-panel">
          <PanelTitle artwork="chart" title="การรับเข้าและเบิกจ่าย" />
          {movements.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[32rem] text-left text-sm">
                <thead>
                  <tr>
                    <th scope="col" className="px-3 py-2">วันที่</th>
                    <th scope="col" className="px-3 py-2">ประเภท</th>
                    <th scope="col" className="px-3 py-2">อะไหล่ / คลัง</th>
                    <th scope="col" className="px-3 py-2 text-right">จำนวน</th>
                  </tr>
                </thead>
                <tbody>
                  {movements.slice(0, 15).map((movement) => (
                    <tr key={movement.id} className="border-t border-[var(--line)]">
                      <td className="px-3 py-2">{formatThaiMediumDateTime(movement.occurredAt)}</td>
                      <td className="px-3 py-2"><InventoryMovementBadge movementType={movement.movementType} /></td>
                      <td className="px-3 py-2">
                        <strong>{movement.sparePart.name}</strong>
                        <p className="text-xs text-[var(--muted)]">{movement.sparePart.code} · {movement.store.code}</p>
                      </td>
                      <td className="px-3 py-2 text-right">
                        <InventoryQuantityChange quantity={Number(movement.quantityChange)} unit={movement.sparePart.unit} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <EmptyText text="ไม่มีรายการเคลื่อนไหวตามตัวกรอง" />}
        </section>

        <section className="inventory-data-panel">
          <PanelTitle artwork="warning" title="สินค้าใกล้หมด" />
          {stockSummary.lowStockItems.length ? (
            <ul className="divide-y divide-[var(--line)] px-4 pb-2 text-sm">
              {stockSummary.lowStockItems.slice(0, 10).map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <p className="font-bold">{item.sparePartName}</p>
                    <p className="text-xs text-[var(--muted)]">{item.sparePartCode} · {item.storeName}</p>
                  </div>
                  <span className="inventory-pill" data-tone={item.quantity <= 0 ? "red" : "amber"}>
                    {quantity.format(item.quantity)} / {quantity.format(item.minStock)} {item.unit}
                  </span>
                </li>
              ))}
            </ul>
          ) : <EmptyText text="ไม่มีรายการถึงหรือต่ำกว่าขั้นต่ำ" />}
        </section>
      </div>

      <div className="inventory-two-columns">
        <section className="inventory-data-panel">
          <PanelTitle artwork="checklist" title="สถานะใบเบิก" />
          <dl className="grid grid-cols-2 gap-3 px-4 pb-3 sm:grid-cols-4">
            <MiniMetric label="ทั้งหมด" value={issueSummary.total} />
            <MiniMetric label="รอ Engineer" value={issueSummary.waitingEngineerApproval} />
            <MiniMetric label="รอ Store จ่าย" value={issueSummary.waitingStoreIssue} />
            <MiniMetric label="จ่ายแล้ว" value={issueSummary.issued} />
          </dl>
          {issueSummary.byCategory.length ? (
            <ul className="divide-y divide-[var(--line)] px-4 pb-3 text-sm">
              {issueSummary.byCategory.map((category) => (
                <li key={category.categoryName} className="flex justify-between gap-2 py-2">
                  <span>{category.categoryName}</span><strong>{quantity.format(category.total)} ใบ</strong>
                </li>
              ))}
            </ul>
          ) : <EmptyText text="ไม่มีใบเบิกในช่วงวันที่นี้" />}
        </section>

        <section className="inventory-data-panel">
          <PanelTitle artwork="inventory" title={canViewStockValue ? "มูลค่าสต็อกตามหมวด" : "สต็อกตามหมวด"} />
          {stockSummary.byCategory.length ? (
            <ul className="divide-y divide-[var(--line)] px-4 pb-3 text-sm">
              {stockSummary.byCategory.map((category) => (
                <li key={category.categoryName} className="flex flex-wrap items-start justify-between gap-2 py-2">
                  <div>
                    <p className="font-bold">{category.categoryName}</p>
                    <p className="text-xs text-[var(--muted)]">{quantity.format(category.totalItems)} รายการ · {quantity.format(category.totalQuantity)} หน่วย</p>
                  </div>
                  {canViewStockValue ? <strong>{baht.format(category.totalValue)}</strong> : null}
                </li>
              ))}
            </ul>
          ) : <EmptyText text="ไม่มีสต็อกตามตัวกรอง" />}
        </section>
      </div>
    </div>
  );
}

function ReportDateFields({ start, end }: { start: string; end: string }) {
  return (
    <>
      <label className="inventory-field" data-form-field>
        <span data-field-caption>วันที่เริ่มต้น</span>
        <input className="inventory-input" defaultValue={start} name="startDate" type="date" data-form-control />
      </label>
      <label className="inventory-field" data-form-field>
        <span data-field-caption>วันที่สิ้นสุด</span>
        <input className="inventory-input" defaultValue={end} name="endDate" type="date" data-form-control />
      </label>
    </>
  );
}

function MovementField({ value }: { value?: StockMovementType }) {
  return (
    <label className="inventory-field" data-form-field>
      <span data-field-caption>ประเภทการเคลื่อนไหว</span>
      <select className="inventory-input" defaultValue={value ?? "ALL"} name="movementType" data-form-control>
        <option value="ALL">ทั้งหมด</option>
        <option value={StockMovementType.RECEIVE}>รับเข้า</option>
        <option value={StockMovementType.ISSUE}>เบิกจ่าย</option>
        <option value={StockMovementType.ADJUSTMENT}>ปรับยอด</option>
      </select>
    </label>
  );
}

function PanelTitle({ artwork, title }: { artwork: WorkspaceArtworkName; title: string }) {
  return <h2 className="inventory-section-title px-4 py-3"><WorkspaceArtwork name={artwork} placement="icon" />{title}</h2>;
}

function ReportCard({ artwork, label, value, detail }: { artwork: WorkspaceArtworkName; label: string; value: string; detail: string }) {
  return (
    <article className="dashboard-workspace-metric">
      <DashboardMetricBody artwork={artwork} label={label} value={value} detail={detail} />
    </article>
  );
}

function MiniMetric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-[var(--soft)] px-3 py-2.5">
      <dt className="text-xs text-[var(--muted)]">{label}</dt>
      <dd className="mt-1 text-xl font-extrabold">{quantity.format(value)}</dd>
    </div>
  );
}

function EmptyText({ text }: { text: string }) {
  return <p className="px-4 pb-4 text-sm text-[var(--muted)]">{text}</p>;
}

function resolveDateRange(query: PageQuery) {
  const today = getBangkokDateString();
  const startInput = validDateInput(query.startDate) ?? today.slice(0, 4) + "-01-01";
  const endInput = validDateInput(query.endDate) ?? today;

  return {
    startInput,
    endInput,
    start: bangkokDayWindow(startInput).start,
    end: new Date(bangkokDayWindow(endInput).endExclusive.getTime() - 1),
  };
}

function validDateInput(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : null;
}
