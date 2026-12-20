import { WorkspaceArtwork } from "../../../components/workspace-artwork";
import type { Prisma } from "@prisma/client";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminScopeHiddenFields } from "../../../components/admin-site-scope-selector";
import { PreserveListPositionLink, RestoreListPosition } from "../../../components/preserve-list-position";
import { StockHeaderReplacementController } from "../../../components/stock-header-replacement-controller";
import { bangkokDayWindow, formatThaiMediumDateTime } from "../../../lib/date-time/bangkok-time";
import { db } from "../../../lib/db";
import { paginationWindow } from "../../../lib/pagination-window";
import { requireUser } from "../../../lib/session";
import { canUseUserPermission, PermissionKey } from "../../../modules/auth/site-admin-permissions";
import { resolveStorePageScope } from "../../../modules/store/store-page-scope";
import { StockMovementType } from "../../../modules/store/store-types";
import { InventoryHeading } from "../inventory-heading";
import { InventoryMovementBadge, InventoryQuantityChange } from "../inventory-movement";
import "../inventory-workspace.css";

type PageQuery = {
  organizationId?: string;
  plantId?: string;
  page?: string;
  q?: string;
  storeId?: string;
  movementType?: string;
  startDate?: string;
  endDate?: string;
};

export default async function StockMovementsPage({ searchParams }: { searchParams: Promise<PageQuery> }) {
  const user = await requireUser();
  if (
    !canUseUserPermission(user, PermissionKey.VIEW_STORE_STOCK) &&
    !canUseUserPermission(user, PermissionKey.VIEW_STORE_REPORTS) &&
    !canUseUserPermission(user, PermissionKey.ADJUST_STOCK)
  ) {
    redirect("/dashboardcm");
  }

  const query = await searchParams;
  const scope = await resolveStorePageScope(user, query);
  const scopeWhere = { organizationId: scope.organization.id, plantId: scope.plant.id };
  const search = query.q?.trim() ?? "";
  const start = dateKey(query.startDate);
  const end = dateKey(query.endDate);
  const movementType = Object.values(StockMovementType).find((type) => type === query.movementType);
  const [matchingIssues, matchingReceipts] = search ? await Promise.all([
    db.sparePartIssue.findMany({
      where: { ...scopeWhere, number: { contains: search } },
      select: { id: true },
    }),
    db.sparePartReceive.findMany({
      where: { ...scopeWhere, OR: [{ number: { contains: search } }, { referenceNo: { contains: search } }] },
      select: { id: true },
    }),
  ]) : [[], []];
  const where: Prisma.StockMovementWhereInput = {
    ...scopeWhere,
    storeId: query.storeId || undefined,
    movementType,
    occurredAt: start || end ? { gte: start ? bangkokDayWindow(start).start : undefined, lt: end ? bangkokDayWindow(end).endExclusive : undefined } : undefined,
    OR: search ? [
      { sparePart: { name: { contains: search } } },
      { sparePart: { code: { contains: search } } },
      { sparePart: { itemCode: { contains: search } } },
      { note: { contains: search } },
      { refType: "SparePartIssue", refId: { in: matchingIssues.map(({ id }) => id) } },
      { refType: "SparePartReceive", refId: { in: matchingReceipts.map(({ id }) => id) } },
    ] : undefined,
  };
  const pageSize = 50;
  const [totalItems, stores] = await Promise.all([
    db.stockMovement.count({ where }),
    db.store.findMany({ where: { plantId: scope.plant.id }, select: { id: true, code: true, name: true }, orderBy: { code: "asc" } }),
  ]);
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const requestedPage = Number.parseInt(query.page ?? "1", 10);
  const currentPage = Number.isFinite(requestedPage) && requestedPage > 0
    ? Math.min(requestedPage, totalPages)
    : 1;
  const movements = await db.stockMovement.findMany({
      where,
      include: {
        actor: { select: { fullName: true } },
        store: { select: { code: true, name: true } },
        sparePart: {
          select: {
            code: true,
            itemCode: true,
            name: true,
            unit: true,
            type: { select: { code: true, name: true } },
          },
        },
      },
      orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
    });
  const issueReferenceIds = [...new Set(
    movements
      .filter((movement) => movement.movementType === StockMovementType.ISSUE && movement.refType === "SparePartIssue" && movement.refId)
      .map((movement) => movement.refId as string),
  )];
  const referencedIssues = issueReferenceIds.length
    ? await db.sparePartIssue.findMany({
        where: { id: { in: issueReferenceIds }, organizationId: scope.organization.id, plantId: scope.plant.id },
        select: { id: true, number: true },
      })
    : [];
  const issueNumberById = new Map(referencedIssues.map((issue) => [issue.id, issue.number]));
  const canTrackIssues = canUseUserPermission(user, PermissionKey.VIEW_STORE_TRACKING);
  const movementListPositionKey = `store-movements:${scope.organization.id}:${scope.plant.id}:${currentPage}`;
  const firstItem = totalItems ? (currentPage - 1) * pageSize + 1 : 0;
  const lastItem = Math.min(currentPage * pageSize, totalItems);
  const movementPageHref = (page: number) => {
    const params = new URLSearchParams({
      organizationId: scope.organization.id,
      plantId: scope.plant.id,
    });
    if (page > 1) params.set("page", String(page));
    for (const [name, value] of Object.entries({ q: search, storeId: query.storeId, movementType, startDate: start, endDate: end })) {
      if (value) params.set(name, value);
    }
    return `/dashboardstore/movements?${params.toString()}#stock-movement-table-region`;
  };

  return (
    <>
      <RestoreListPosition enabled key={currentPage} storageKey={movementListPositionKey} />
      <div className="module-workspace inventory-workspace">
        <InventoryHeading artwork="clock" title="Stock Movement" description="ประวัติรับเข้า เบิกจ่าย และปรับยอด" route="/dashboardstore/movements" scope={scope} />
        <Form action="/dashboardstore/movements" className="dashboard-workspace-panel inventory-toolbar-row" scroll={false}>
          <AdminScopeHiddenFields scope={scope} />
          <label className="inventory-field" data-form-field><span data-field-caption>ตั้งแต่</span><input className="inventory-input" type="date" name="startDate" defaultValue={start} data-form-control /></label>
          <label className="inventory-field" data-form-field><span data-field-caption>ถึง</span><input className="inventory-input" type="date" name="endDate" defaultValue={end} data-form-control /></label>
          <label className="inventory-field" data-form-field><span data-field-caption>ประเภท</span>
            <select className="inventory-input" name="movementType" defaultValue={movementType ?? ""} data-form-control>
              <option value="">ทั้งหมด</option><option value="RECEIVE">รับเข้า</option><option value="ISSUE">เบิกจ่าย</option><option value="ADJUSTMENT">ปรับยอด</option>
            </select>
          </label>
          <label className="inventory-field" data-form-field><span data-field-caption>คลัง</span>
            <select className="inventory-input" name="storeId" defaultValue={query.storeId ?? ""} data-form-control>
              <option value="">ทั้งหมด</option>
              {stores.map((store) => <option key={store.id} value={store.id}>{store.code} · {store.name}</option>)}
            </select>
          </label>
          <label className="module-search" data-form-field><span data-field-caption aria-hidden="true">ค้นหาอะไหล่ เลขอ้างอิง หรือหมายเหตุ</span><Search aria-hidden="true" size={17} /><input aria-label="ค้นหาอะไหล่ เลขอ้างอิง หรือหมายเหตุ" name="q" defaultValue={search} placeholder="ค้นหาอะไหล่ เลขอ้างอิง หรือหมายเหตุ" data-form-control /></label>
          <button className="dashboard-workspace-control dashboard-workspace-control-primary" type="submit">ค้นหา</button>
        </Form>

        <StockHeaderReplacementController regionId="stock-movement-table-region" />
        <section
          className="inventory-data-panel"
          id="stock-movement-table-region"
        >
          <header className="inventory-list-header">
            <h2 className="inventory-section-title"><WorkspaceArtwork name="stock" placement="icon" />ความเคลื่อนไหวของสต็อก</h2>
            <span className="text-sm text-[var(--muted)]">{new Intl.NumberFormat("th-TH").format(totalItems)} รายการ</span>
          </header>
          <div aria-hidden="true" className="stock-replacement-header" data-stock-replacement-header>
            <table className="w-full min-w-[1080px] table-fixed text-left text-sm">
              <MovementTableColGroup />
              <thead className="bg-[var(--soft)] text-xs font-extrabold text-[var(--muted)]">
                <MovementTableHeaderRow />
              </thead>
            </table>
          </div>
          <div className="relative overflow-x-auto rounded-t-3xl bg-[var(--surface)]" data-stock-table-scroll>
            <table className="w-full min-w-[1080px] table-fixed text-left text-sm">
              <MovementTableColGroup />
              <thead
                className="sticky top-0 z-40 bg-[var(--soft)] text-xs font-extrabold text-[var(--muted)] shadow-[0_1px_0_var(--line)]"
                data-stock-table-header
              >
                <MovementTableHeaderRow />
              </thead>
              <tbody>
                {movements.map((movement) => (
                  <tr className="border-t border-[var(--line)] transition hover:bg-[var(--soft)]/60" id={`stock-movement-${movement.id}`} key={movement.id}>
                    <td className="whitespace-nowrap px-4 py-3">{formatThaiMediumDateTime(movement.occurredAt)}</td>
                    <td className="px-4 py-3">
                      <InventoryMovementBadge movementType={movement.movementType} />
                      {movement.sparePart.type?.name ? (
                        <p className="mt-1 text-xs text-[var(--muted)]">{movement.sparePart.type.name}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{movement.sparePart.name}</p>
                      <p className="font-mono text-xs text-[var(--muted)]">{movement.sparePart.code}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-bold">{movement.sparePart.itemCode ?? "-"}</td>
                    <td className="px-4 py-3">
                      {movement.store.code} · {movement.store.name}
                    </td>
                    <td className="px-4 py-3 text-right font-extrabold">
                      <InventoryQuantityChange quantity={Number(movement.quantityChange)} unit={movement.sparePart.unit} />
                    </td>
                    <td className="px-4 py-3 text-right">{formatQuantity(Number(movement.balanceAfter))}</td>
                    <td className="px-4 py-3">
                      {movement.movementType === StockMovementType.ISSUE && movement.refType === "SparePartIssue" && movement.refId && issueNumberById.has(movement.refId) ? (
                        canTrackIssues ? (
                          <PreserveListPositionLink
                            className="inline-flex min-h-9 items-center rounded-xl border border-[var(--primary)]/30 bg-[var(--primary)]/10 px-3 text-xs font-extrabold text-[var(--primary)] transition hover:bg-[var(--primary)] hover:text-white"
                            href={storeTrackingHref(scope.organization.id, scope.plant.id, issueNumberById.get(movement.refId)!)}
                            storageKey={movementListPositionKey}
                            targetId={`stock-movement-${movement.id}`}
                          >
                            {issueNumberById.get(movement.refId)}
                          </PreserveListPositionLink>
                        ) : issueNumberById.get(movement.refId)
                      ) : "-"}
                    </td>
                    <td className="px-4 py-3 text-sm text-[var(--muted)]">
                      {movement.actor?.fullName ?? "-"}{movement.note ? ` · ${movement.note}` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!movements.length ? (
              <div className="p-10 text-center text-sm text-[var(--muted)]">ไม่พบความเคลื่อนไหวตามเงื่อนไขที่เลือก</div>
            ) : null}
          </div>
          <footer className="flex flex-wrap items-center justify-between gap-3 rounded-b-3xl border-t border-[var(--line)] px-4 py-3 text-sm text-[var(--muted)]">
            <span>แสดง {firstItem}-{lastItem} จาก {totalItems} รายการ · หน้า {currentPage}/{totalPages}</span>
            {totalPages > 1 ? (
              <nav aria-label="Stock movement pagination" className="flex items-center gap-1">
                <Link
                  aria-disabled={currentPage === 1}
                  aria-label="หน้าก่อนหน้า"
                  className={paginationArrowClass(currentPage === 1)}
                  href={movementPageHref(Math.max(1, currentPage - 1))}
                  scroll={false}
                >
                  <ChevronLeft size={16} />
                </Link>
                {paginationWindow(currentPage, totalPages).map((pageNumber) => (
                  <Link
                    aria-current={pageNumber === currentPage ? "page" : undefined}
                    className={paginationPageClass(pageNumber === currentPage)}
                    href={movementPageHref(pageNumber)}
                  scroll={false}
                    key={pageNumber}
                  >
                    {pageNumber}
                  </Link>
                ))}
                <Link
                  aria-disabled={currentPage === totalPages}
                  aria-label="หน้าถัดไป"
                  className={paginationArrowClass(currentPage === totalPages)}
                  href={movementPageHref(Math.min(totalPages, currentPage + 1))}
                  scroll={false}
                >
                  <ChevronRight size={16} />
                </Link>
              </nav>
            ) : null}
          </footer>
        </section>
      </div>
    </>
  );
}

function dateKey(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : undefined;
}

function MovementTableColGroup() {
  return (
    <colgroup>
      <col style={{ width: "145px" }} />
      <col style={{ width: "110px" }} />
      <col style={{ width: "205px" }} />
      <col style={{ width: "105px" }} />
      <col style={{ width: "155px" }} />
      <col style={{ width: "115px" }} />
      <col style={{ width: "95px" }} />
      <col style={{ width: "125px" }} />
      <col style={{ width: "235px" }} />
    </colgroup>
  );
}

function MovementTableHeaderRow() {
  return (
    <tr>
      <th className="px-4 py-4">เวลา</th>
      <th className="px-4 py-4">ประเภท</th>
      <th className="px-4 py-4">อะไหล่</th>
      <th className="px-4 py-4">Item code</th>
      <th className="px-4 py-4">Store</th>
      <th className="px-4 py-4 text-right">เปลี่ยนแปลง</th>
      <th className="px-4 py-4 text-right">คงเหลือ</th>
      <th className="px-4 py-4">Tracking</th>
      <th className="px-4 py-4">ดำเนินการ / หมายเหตุ</th>
    </tr>
  );
}

function storeTrackingHref(organizationId: string, plantId: string, number: string) {
  const params = new URLSearchParams({ organizationId, plantId, number });
  return `/dashboardstore/tracking?${params.toString()}`;
}

function paginationPageClass(isActive: boolean) {
  return [
    "inline-flex size-9 items-center justify-center rounded-xl text-sm font-extrabold transition",
    isActive
      ? "bg-[var(--primary)] text-white shadow-sm"
      : "border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--soft)]",
  ].join(" ");
}

function paginationArrowClass(isDisabled: boolean) {
  return [
    "inline-flex size-9 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] transition hover:bg-[var(--soft)]",
    isDisabled ? "pointer-events-none opacity-45" : "",
  ].join(" ");
}

function formatQuantity(value: number) {
  return new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 }).format(value);
}
