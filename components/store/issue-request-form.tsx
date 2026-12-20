"use client";

import { WorkspaceArtwork } from "../workspace-artwork";
import {
  ArrowRight,
  Beaker,
  ClipboardCheck,
  Droplets,
  Package,
} from "lucide-react";
import {
  IssueLineItemsEditor,
  type IssueZoneOption,
} from "./issue-line-items-editor";
import { IssueReviewModal } from "./issue-review-modal";
import {
  type CmOption,
  IssueRequestContextSection,
} from "./issue-request-context-section";
import { stockForKey, type StockOption } from "./issue-stock-selector";
import { useIssueRequestLines } from "./use-issue-request-lines";
import { useIssueRequestWorkflow } from "./use-issue-request-workflow";
import "./issue-request-form.css";

export function IssueRequestForm({
  action,
  organizationId,
  plantId,
  stocks,
  issueZones,
  cmWorks,
  publicRequester,
  inventoryCode,
  lockedCmWork,
  directOnly = false,
  singleCard = false,
  hideHeader = false,
  inventoryLayout = false,
  initialItemKind = "SPARE_PART",
  requesterSummary,
  siteSummary,
}: {
  action: (formData: FormData) => void | Promise<void>;
  organizationId: string;
  plantId: string;
  stocks: StockOption[];
  issueZones: IssueZoneOption[];
  cmWorks: CmOption[];
  publicRequester?: { contactRequired?: boolean };
  inventoryCode?: string;
  lockedCmWork?: CmOption;
  directOnly?: boolean;
  singleCard?: boolean;
  hideHeader?: boolean;
  inventoryLayout?: boolean;
  initialItemKind?: "SPARE_PART" | "CHEMICAL" | "OIL";
  requesterSummary?: { name: string; department?: string | null };
  siteSummary?: { organizationName: string; plantName: string; inventoryCode?: string };
}) {
  const {
    activeStoreNames,
    addLine,
    changeItemKind,
    filters,
    itemKind,
    kindNoun,
    kindStocks,
    lines,
    removeLine,
    requestedTotal,
    resetLines,
    selectedLineCount,
    selectScannedStock,
    setFilters,
    updateLine,
  } = useIssueRequestLines({ initialItemKind, stocks });
  const {
    closeReview,
    formError,
    formRef,
    handleSubmit,
    isSubmitting,
    issueType,
    openReview,
    resetFormView,
    reviewMode,
    setIssueType,
    submissionKey,
  } = useIssueRequestWorkflow({
    directOnly,
    lines,
    onResetLines: resetLines,
    stocks,
  });
  const KindIcon = itemKind === "CHEMICAL" ? Beaker : itemKind === "OIL" ? Droplets : Package;
  const selectedStocks = inventoryLayout ? lines.flatMap((line) => {
    const stock = stockForKey(stocks, line.stockKey);
    return stock ? [{ id: line.id, stock, qty: line.requestedQty }] : [];
  }) : [];

  return (
    <form
      action={action}
      className={inventoryLayout ? "issue-request-workspace issue-form-fields" : singleCard ? "issue-form-fields space-y-6 md:-mx-5 md:-mb-5" : "issue-form-fields space-y-6"}
      data-testid="issue-request-form"
      onSubmit={handleSubmit}
      ref={formRef}
    >
      <input name="organizationId" type="hidden" value={organizationId} />
      <input name="plantId" type="hidden" value={plantId} />
      <input name="submissionKey" type="hidden" value={submissionKey} />
      <input name="itemKind" type="hidden" value={itemKind} />
      {inventoryCode ? <input name="inventoryCode" type="hidden" value={inventoryCode} /> : null}
      {!hideHeader ? <header className={`px-1 py-2 ${singleCard ? "text-white" : "text-[var(--ink)]"}`}>
        <div className="flex items-start gap-4">
          <span className={`mt-1 grid size-20 shrink-0 place-items-center rounded-2xl border ${singleCard ? "border-white/25 bg-white/10 text-white" : "border-[var(--line)] bg-[var(--soft)] text-[var(--primary)]"}`}>
            <KindIcon aria-hidden="true" size={38} strokeWidth={1.7} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl font-black leading-tight sm:text-3xl">สร้างใบเบิก</h2>
            <p className={`mt-1 text-sm font-bold ${singleCard ? "text-white/80" : "text-[var(--primary)]"}`}>PowerCare Store · {kindNoun}</p>
            <div className="mt-3 flex flex-wrap items-center gap-1 text-[11px] font-bold sm:gap-2 sm:text-xs">
              {siteSummary ? (
                <span className={`whitespace-nowrap rounded-full px-2 py-1.5 sm:px-2.5 ${singleCard ? "bg-white/10 text-white/90" : "bg-[var(--soft)] text-[var(--ink)]"}`}>
                  {siteSummary.inventoryCode ?? siteSummary.plantName}
                </span>
              ) : null}
              <span className={`whitespace-nowrap rounded-full px-2 py-1.5 sm:px-2.5 ${singleCard ? "bg-white/10 text-white/80" : "bg-[var(--soft)] text-[var(--muted)]"}`}>
                {activeStoreNames[0] ?? `คลัง${kindNoun}`} · {kindStocks.length.toLocaleString("th-TH")} รายการ
              </span>
              <span className={`inline-flex whitespace-nowrap items-center gap-1 rounded-full px-2 py-1.5 sm:gap-1.5 sm:px-2.5 ${singleCard ? "bg-emerald-400/15 text-emerald-300" : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"}`}>
                <span className="size-2 rounded-full bg-emerald-400" /> เปิดให้บริการ
              </span>
            </div>
          </div>
        </div>
      </header> : null}

      <div className={inventoryLayout ? "inventory-two-columns" : "space-y-6"}>
      <div className={inventoryLayout ? "inventory-issue-line-stack" : "space-y-6"}>
      <IssueRequestContextSection
        cmWorks={cmWorks}
        directOnly={directOnly}
        issueType={issueType}
        itemKind={itemKind}
        lockedCmWork={lockedCmWork}
        onIssueTypeChange={setIssueType}
        inventoryLayout={inventoryLayout}
        publicRequester={publicRequester}
        requesterSummary={requesterSummary}
      />

      <IssueLineItemsEditor
        filters={filters}
        itemKind={itemKind}
        issueZones={issueZones}
        kindNoun={kindNoun}
        kindStocks={kindStocks}
        lines={lines}
        onAddLine={addLine}
        onFiltersChange={setFilters}
        onItemKindChange={changeItemKind}
        onLineChange={updateLine}
        onRemoveLine={removeLine}
        onScannedStock={selectScannedStock}
        inventoryLayout={inventoryLayout}
        publicRequester={Boolean(publicRequester)}
        stocks={stocks}
      />
      {formError ? (
        <p className={`${singleCard ? "mx-4 mt-4 sm:mx-5" : ""} rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-bold text-red-600`} role="alert">
          {formError}
        </p>
      ) : null}

      {!stocks.length ? (
        <p className={`${singleCard ? "mx-4 mt-4 sm:mx-5" : ""} rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm font-bold text-amber-700 dark:text-amber-300`}>
          ยังไม่มี Stock ที่พร้อมให้เบิกใน Site นี้
        </p>
      ) : null}
      </div>

      <div className={inventoryLayout ? "dashboard-workspace-panel inventory-issue-summary" : "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"}>
        {inventoryLayout ? <>
          <h2 className="inventory-section-title"><WorkspaceArtwork name="checklist" placement="icon" />สรุปใบเบิก</h2>
          {selectedStocks.length ? <ul>
            {selectedStocks.map(({ id, stock, qty }) => (
              <li key={id}>
                <span><strong className="block text-sm">{stock.sparePartName ?? stock.label}</strong><span className="text-xs text-[var(--muted)]">{[stock.sparePartCode, stock.storeName].filter(Boolean).join(" · ")}</span></span>
                <strong className="shrink-0 text-sm">{qty || "—"} {stock.unit}</strong>
              </li>
            ))}
          </ul> : <div className="issue-summary-empty">
            <WorkspaceArtwork name="work-order" placement="title" />
            <p className="text-sm text-[var(--muted)]">เลือก{kindNoun}เพื่อดูรายการก่อนส่งใบเบิก</p>
          </div>}
        </> : null}
        {!inventoryLayout ? (
        <button className={`${secondaryButtonClass} max-sm:hidden`} onClick={resetFormView} type="button">
          ยกเลิก
        </button>
        ) : null}
        <div className={inventoryLayout ? "issue-summary-totals" : "min-w-0 sm:mr-auto"} aria-live={inventoryLayout ? "polite" : undefined}>
          <p className="text-sm font-extrabold">รวม {selectedLineCount} รายการ</p>
          <p className="text-xs text-[var(--muted)]">จำนวนรวม {requestedTotal.toLocaleString("th-TH")} หน่วย</p>
        </div>
        <button className={`${primaryButtonClass} justify-center ${inventoryLayout ? "min-h-12 w-full" : "min-h-14 max-sm:w-full sm:min-w-72"}`} disabled={!kindStocks.length} onClick={openReview} type="button">
          <ClipboardCheck size={19} /> {inventoryLayout ? "ตรวจสอบก่อนส่งใบเบิก" : "ตรวจสอบและเสร็จสิ้น"} <ArrowRight size={18} />
        </button>
        {inventoryLayout ? <button className={secondaryButtonClass} onClick={resetFormView} type="button">ล้างแบบฟอร์ม</button> : null}
      </div>
      </div>

      {reviewMode ? (
        <IssueReviewModal
          isSubmitting={isSubmitting}
          issueZones={issueZones}
          lines={lines}
          onBack={closeReview}
          inventoryLayout={inventoryLayout}
          stocks={stocks}
        />
      ) : null}
    </form>
  );
}

const secondaryButtonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-sm font-bold hover:border-[var(--primary)] hover:text-[var(--primary)]";
const primaryButtonClass =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-6 font-bold text-white hover:-translate-y-0.5 hover:bg-[var(--primary-strong)] disabled:cursor-not-allowed disabled:opacity-45";
