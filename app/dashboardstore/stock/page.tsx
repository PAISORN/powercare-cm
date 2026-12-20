import type { WorkspaceArtworkName } from "../../../components/workspace-artwork";
import { DashboardMetricBody } from "../../../components/dashboard-workspace";
import { formatCompactBaht } from "../../../lib/compact-baht";
import { InventoryHeading } from "../inventory-heading";
import "../inventory-workspace.css";
import {
  Download,
  FileSpreadsheet,
  FileText,
  PackagePlus,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RestoreListPosition } from "../../../components/preserve-list-position";
import { requireUser } from "../../../lib/session";
import {
  canUseUserPermission,
  PermissionKey,
} from "../../../modules/auth/site-admin-permissions";
import {
  buildStockExportHref,
  buildStockListHref,
  buildStockListPositionKey,
  countStockListFilters,
  parseStockListQuery,
} from "../../../modules/store/stock-list-query";
import { loadStockPageData } from "../../../modules/store/stock-page-data";
import { buildStockPageModel } from "../../../modules/store/stock-page-model";
import { loadStockMovementHistory } from "../../../modules/store/stock-movement-history";
import { resolveStorePageScope } from "../../../modules/store/store-page-scope";
import { StockDrawers } from "./stock-drawers";
import { StockFilterPanel } from "./stock-filter-panel";
import { StockInventoryTable } from "./stock-inventory-table";
import { StockHistoryModal } from "./stock-history-modal";
import type { StockPageQuery } from "./types";

export default async function StockPage({
  searchParams,
}: {
  searchParams: Promise<StockPageQuery>;
}) {
  const user = await requireUser();
  if (
    !canUseUserPermission(user, PermissionKey.VIEW_STORE_STOCK) &&
    !canUseUserPermission(user, PermissionKey.ADJUST_STOCK)
  )
    redirect("/dashboardcm");

  const query = await searchParams;
  const scope = await resolveStorePageScope(user, query);
  const stockQuery = parseStockListQuery(query);
  const stockListScope = {
    organizationId: scope.organization.id,
    plantId: scope.plant.id,
  };
  const canAdjust = canUseUserPermission(user, PermissionKey.ADJUST_STOCK);
  const canManageParts = canUseUserPermission(
    user,
    PermissionKey.MANAGE_SPARE_PARTS,
  );
  const canReceive = canUseUserPermission(user, PermissionKey.RECEIVE_STOCK);
  const canIssue = canUseUserPermission(user, PermissionKey.CREATE_STORE_ISSUE);
  const canEditValue = canUseUserPermission(
    user,
    PermissionKey.VIEW_STOCK_VALUE,
  );
  const search = stockQuery.search;
  const stockStatus = stockQuery.stockStatus;

  const {
    stores,
    categories,
    materialGroups,
    sparePartTypes,
    issueZones,
    units,
    stocks,
    searchSuggestions,
  } = await loadStockPageData(scope.plant.id, stockQuery);

  const stockModel = buildStockPageModel(stocks, stockQuery.page);
  const {
    currentPage,
    groupedStocks,
    pageEnd,
    pageStart,
    pagedStocks,
    stockRowNumbers,
    summary,
    totalPages,
  } = stockModel;
  const scopedHref = `/dashboardstore/stock?organizationId=${encodeURIComponent(scope.organization.id)}&plantId=${encodeURIComponent(scope.plant.id)}`;
  const canonicalStockQuery = { ...stockQuery, page: currentPage };
  const stockPageHref = (page: number) =>
    buildStockListHref(stockListScope, canonicalStockQuery, page);
  const stockExportHref = (format: "pdf" | "xlsx") =>
    buildStockExportHref(stockListScope, canonicalStockQuery, format);
  const sparePartEditHref = (sparePartId: string) =>
    `${stockPageHref(currentPage)}&editPartId=${encodeURIComponent(sparePartId)}#edit-spare-part`;
  const editPart = query.editPartId
    ? (stocks.find((stock) => stock.sparePart.id === query.editPartId)
        ?.sparePart ?? null)
    : null;
  const selectedStock = query.stockId
    ? stocks.find((stock) => stock.id === query.stockId)
    : null;
  const requestedStockAction = selectedStock ? query.stockAction : undefined;
  const stockAction =
    requestedStockAction === "adjust" && !canAdjust
      ? undefined
      : requestedStockAction;
  const stockListPositionKey = buildStockListPositionKey(
    stockListScope,
    canonicalStockQuery,
  );
  const activeFilterCount = countStockListFilters(canonicalStockQuery);
  const stockHistory = query.historyStockId
    ? await loadStockMovementHistory({
        organizationId: scope.organization.id,
        plantId: scope.plant.id,
        stockId: query.historyStockId,
      })
    : null;

  return (
    <>
      <div className="module-workspace inventory-workspace">
        <RestoreListPosition
          enabled={!editPart && !stockAction && !stockHistory}
          storageKey={stockListPositionKey}
        />
        <InventoryHeading
          artwork="stock"
          title="Stock (คลังอะไหล่)"
          description="ยอดคงเหลือแยกตามคลังอะไหล่"
          route="/dashboardstore/stock"
          scope={scope}
          actions={<>
                {canReceive ? <Link
                  className="dashboard-workspace-control dashboard-workspace-control-primary"
                  href="/dashboardstore/receive"
                >
                  <PackagePlus size={17} />
                  เพิ่มอะไหล่เข้าสต็อก
                </Link> : null}
                {canManageParts ? (
                  <Link
                    className="dashboard-workspace-control"
                    href={`${stockPageHref(currentPage)}&importExcel=1#excel-import-drawer`}
                  >
                    <Download size={17} />
                    นำเข้า Excel
                  </Link>
                ) : null}
                <Link
                  className="dashboard-workspace-control"
                  href={stockExportHref("pdf")}
                  target="_blank"
                >
                  <FileText size={17} />
                  PDF ตาม Filter
                </Link>
                <Link
                  className="dashboard-workspace-control inventory-export"
                  href={stockExportHref("xlsx")}
                >
                  <FileSpreadsheet size={17} />
                  Excel ตาม Filter
                </Link>
          </>}
        />

        {query.saved === "1" ? (
          <p className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-bold text-emerald-700 dark:text-emerald-300">
            ปรับยอดสต็อกและบันทึกประวัติเรียบร้อยแล้ว
          </p>
        ) : null}
        {query.error ? (
          <p
            className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-bold text-red-700 dark:text-red-300"
            role="alert"
          >
            ปรับยอดไม่สำเร็จ: {query.error}
          </p>
        ) : null}
        {query.imported ? (
          <p
            className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-bold text-emerald-700 dark:text-emerald-300"
            role="status"
          >
            นำเข้าอะไหล่จาก Excel สำเร็จ {query.imported} รายการ
            พร้อมสร้างยอดตั้งต้นแล้ว
          </p>
        ) : null}

        <section className="dashboard-workspace-metrics">
          <SummaryCard
            artwork="inventory"
            label="มูลค่าอะไหล่คงเหลือรวม"
            sublabel={canEditValue ? "บาท" : "ไม่มีสิทธิ์ดูมูลค่า"}
            value={canEditValue ? formatCompactBaht(summary.totalValue) : "-"}
          />
          <SummaryCard
            artwork="work-order"
            label="จำนวนรายการอะไหล่"
            sublabel="รายการ"
            value={formatQuantity(summary.itemCount)}
          />
          <SummaryCard
            artwork="checklist"
            label="จำนวนทั้งหมด"
            sublabel="หน่วยนับ"
            value={formatQuantity(summary.totalQuantity)}
          />
          <SummaryCard
            artwork="warning"
            label="ใกล้หมด (ต่ำกว่า Min)"
            sublabel="รายการ"
            value={formatQuantity(summary.nearMinCount)}
          />
          <SummaryCard
            artwork="canceled"
            label="หมดสต็อก"
            sublabel="รายการ"
            value={formatQuantity(summary.outOfStockCount)}
          />
        </section>

        <StockFilterPanel
          key={JSON.stringify(stockQuery)}
          activeFilterCount={activeFilterCount}
          categories={categories}
          materialGroups={materialGroups}
          scopedHref={scopedHref}
          scope={scope}
          search={search}
          searchSuggestions={searchSuggestions}
          sparePartTypes={sparePartTypes}
          stockQuery={stockQuery}
          stockStatus={stockStatus}
          stores={stores}
          units={units}
        />

        <StockInventoryTable
          canAdjust={canAdjust}
          canIssue={canIssue}
          canManageParts={canManageParts}
          canReceive={canReceive}
          canViewValue={canEditValue}
          currentPage={currentPage}
          pageEnd={pageEnd}
          pageStart={pageStart}
          pagedStocks={pagedStocks}
          scope={scope}
          sparePartEditHref={sparePartEditHref}
          stockListPositionKey={stockListPositionKey}
          stockPageHref={stockPageHref}
          stockQuery={stockQuery}
          stockRowNumbers={stockRowNumbers}
          totalItems={groupedStocks.length}
          totalPages={totalPages}
        />

        <StockDrawers
          canEditValue={canEditValue}
          canManageParts={canManageParts}
          categories={categories}
          currentPage={currentPage}
          editPart={editPart}
          issueZones={issueZones}
          materialGroups={materialGroups}
          query={query}
          scope={scope}
          selectedStock={selectedStock}
          sparePartTypes={sparePartTypes}
          stockAction={stockAction}
          stockPageHref={stockPageHref}
          stores={stores}
          user={user}
        />
        {stockHistory ? (
          <StockHistoryModal
            closeHref={`${stockPageHref(currentPage)}#stock-row-${stockHistory.stock.sparePartId}`}
            history={stockHistory}
          />
        ) : null}
      </div>
    </>
  );
}
function SummaryCard({
  artwork,
  label,
  sublabel,
  value,
}: {
  artwork: WorkspaceArtworkName;
  label: string;
  sublabel: string;
  value: string;
}) {
  return <article className="dashboard-workspace-metric">
    <DashboardMetricBody label={label} value={value} detail={sublabel} artwork={artwork} />
  </article>;
}
function formatQuantity(value: number) {
  return new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 }).format(
    value,
  );
}
