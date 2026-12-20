import { WorkspaceArtwork, type WorkspaceArtworkName } from "../../components/workspace-artwork";
import Link from "next/link";
import { AppShell } from "../../components/app-shell";
import { DashboardHeading, DashboardIcon, DashboardMetricBody, DashboardPanelLink as PanelLink, DashboardScopeControl, DashboardWorkspacePanel as Panel } from "../../components/dashboard-workspace";
import { AdminSiteScopeSelector } from "../../components/admin-site-scope-selector";
import { StoreDashboardFilter } from "../../components/store-dashboard-filter";
import { StoreCategoryDonut, StoreIssueTrend, type StoreCategoryRow, type StoreTrendRow, type StoreTrendSeries } from "../../components/store-dashboard-charts";
import { formatCompactBaht } from "../../lib/compact-baht";
import { db } from "../../lib/db";
import { bangkokDayWindow, getBangkokDateString } from "../../lib/date-time/bangkok-time";
import { requireUser } from "../../lib/session";
import { canUseUserPermission, PermissionKey } from "../../modules/auth/site-admin-permissions";
import { describeDashboardMetricComparison, previousDashboardWindow, type DashboardMetricComparison } from "../../modules/dashboard/dashboard-metric-comparison";
import { hasExplicitCmDateFilter, parseCmDateFilter, type CmDateFilterInput } from "../../modules/filters/cm-date-filter";
import { resolveStorePageScope } from "../../modules/store/store-page-scope";
import { estimateRecordedStockValue, previousYearStockCutoff } from "../../modules/store/stock-valuation-history";
import { StockMovementType, StoreIssueStatus } from "../../modules/store/store-types";

type DashboardSearch = CmDateFilterInput & { organizationId?: string; plantId?: string };

const urgentStatuses = [StoreIssueStatus.WAITING_STORE_ISSUE, StoreIssueStatus.PARTIALLY_ISSUED, StoreIssueStatus.NOT_ENOUGH_STOCK];
const issueStatusLabel: Record<string, string> = {
  [StoreIssueStatus.WAITING_STORE_ISSUE]: "รอ Store จ่ายของ",
  [StoreIssueStatus.PARTIALLY_ISSUED]: "จ่ายบางส่วน",
  [StoreIssueStatus.NOT_ENOUGH_STOCK]: "ของไม่เพียงพอ",
};
const categoryColors = ["#2563eb", "#10b981", "#f97316", "#8b5cf6", "#94a3b8"];

export default async function StoreDashboardPage({ searchParams }: { searchParams: Promise<DashboardSearch> }) {
  const user = await requireUser();

  const params = await searchParams;
  const scope = await resolveStorePageScope(user, params);
  const canViewValue = true;
  const canViewStock = canUseUserPermission(user, PermissionKey.VIEW_STORE_STOCK);
  const canTrack = canUseUserPermission(user, PermissionKey.VIEW_STORE_TRACKING);
  const canReceive = canUseUserPermission(user, PermissionKey.RECEIVE_STOCK);
  const canViewMovements = canViewStock || canUseUserPermission(user, PermissionKey.VIEW_STORE_REPORTS) || canUseUserPermission(user, PermissionKey.ADJUST_STOCK);
  const now = new Date();
  const stockValuationCutoff = previousYearStockCutoff(now);
  const activeDateFilter: CmDateFilterInput = hasExplicitCmDateFilter(params) ? params : currentYearDateFilter(now);
  const dateFilter = parseCmDateFilter(activeDateFilter);
  const movementDateWhere = dateFilter.start && dateFilter.endExclusive ? { gte: dateFilter.start, lt: dateFilter.endExclusive } : undefined;
  const previousWindow = movementDateWhere ? previousDashboardWindow(
    { start: movementDateWhere.gte, endExclusive: movementDateWhere.lt },
    dateFilter.mode,
  ) : null;
  const issueDateWhere = previousWindow && movementDateWhere
    ? { gte: previousWindow.start, lt: movementDateWhere.lt }
    : movementDateWhere;
  const chartAnchor = clampChartAnchor(now, dateFilter.start, dateFilter.endExclusive);
  const chartPeriods = buildChartPeriods(chartAnchor);
  const chartDateWhere = { gte: chartPeriods.year.previous.start, lt: chartPeriods.year.current.endExclusive };

  const [activeStores, stocks, historicalStockBalances, recentMovements, urgentIssues, comparisonIssues, chartIssues, receivesInPeriod, receivesInPreviousPeriod] = await Promise.all([
    db.store.findMany({
      where: { plantId: scope.plant.id, active: true },
      orderBy: { code: "asc" },
      select: { id: true, code: true, name: true },
    }),
    db.storeStock.findMany({
      where: { plantId: scope.plant.id, store: { active: true }, sparePart: { active: true } },
      select: {
        id: true,
        quantity: true,
        store: { select: { id: true, code: true, name: true, createdAt: true } },
        sparePart: { select: { id: true, createdAt: true, code: true, name: true, unit: true, minStock: true, latestUnitPrice: true, itemKind: true, category: { select: { name: true } } } },
      },
    }),
    canViewValue ? db.stockMovement.findMany({
      where: {
        plantId: scope.plant.id,
        createdAt: { lt: stockValuationCutoff },
        occurredAt: { lt: stockValuationCutoff },
        store: { active: true },
        sparePart: { active: true },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { storeId: true, sparePartId: true, balanceAfter: true, unitPrice: true },
    }) : [],
    db.stockMovement.findMany({
      where: { plantId: scope.plant.id },
      orderBy: { occurredAt: "desc" },
      take: 5,
      select: { id: true, movementType: true, quantityChange: true, occurredAt: true, store: { select: { name: true } }, sparePart: { select: { name: true, unit: true } } },
    }),
    db.sparePartIssue.findMany({
      where: { plantId: scope.plant.id, status: { in: urgentStatuses } },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: { id: true, number: true, requesterName: true, status: true, updatedAt: true, items: { select: { sparePart: { select: { name: true } } }, take: 1 } },
    }),
    db.sparePartIssue.findMany({
      where: { plantId: scope.plant.id, ...(issueDateWhere ? { requestedAt: issueDateWhere } : {}) },
      select: { id: true, requestedAt: true, issuedAt: true, items: { select: { issuedQty: true, unitPrice: true, sparePart: { select: { latestUnitPrice: true } } } } },
    }),
    db.sparePartIssue.findMany({
      where: {
        plantId: scope.plant.id,
        OR: [
          { issuedAt: chartDateWhere },
          { issuedAt: null, requestedAt: chartDateWhere },
        ],
      },
      select: { id: true, requestedAt: true, issuedAt: true, items: { select: { issuedQty: true, unitPrice: true, sparePart: { select: { latestUnitPrice: true } } } } },
    }),
    db.sparePartReceive.count({ where: { plantId: scope.plant.id, ...(movementDateWhere ? { receivedAt: movementDateWhere } : {}) } }),
    previousWindow ? db.sparePartReceive.count({
      where: { plantId: scope.plant.id, receivedAt: { gte: previousWindow.start, lt: previousWindow.endExclusive } },
    }) : 0,
  ]);

  const issuesInPeriod = previousWindow
    ? comparisonIssues.filter((issue) => issue.requestedAt >= previousWindow.endExclusive)
    : comparisonIssues;
  const issuesInPreviousPeriod = previousWindow
    ? comparisonIssues.filter((issue) => issue.requestedAt < previousWindow.endExclusive)
    : [];
  const compare = (current: number, previous: number, currency?: "THB"): DashboardMetricComparison | undefined =>
    previousWindow ? { current, previous, label: previousWindow.label, currency } : undefined;

  const totalValue = stocks.reduce((sum, stock) => sum + Number(stock.quantity) * Number(stock.sparePart.latestUnitPrice ?? 0), 0);
  const priorYearStockValue = estimateRecordedStockValue(stocks, historicalStockBalances, stockValuationCutoff);
  const stockValueComparison: DashboardMetricComparison | undefined = priorYearStockValue === null ? undefined : {
    current: totalValue,
    previous: priorYearStockValue,
    label: "เทียบวันเดียวกันปีก่อน (ประมาณการ)",
    currency: "THB",
    display: "amount",
  };
  const atRiskStocks = stocks
    .filter((stock) => Number(stock.quantity) <= Number(stock.sparePart.minStock))
    .sort((a, b) => Number(a.quantity) - Number(b.quantity));
  const lowStockRows = atRiskStocks.slice(0, 5);
  const issueValue = sumDashboardIssueValue(issuesInPeriod);
  const categoryRows = buildCategoryRows(stocks, canViewValue);
  const categoryTotal = categoryRows.reduce((sum, row) => sum + row.value, 0);
  const trendSeries = buildIssueTrendSeries(chartIssues, chartPeriods, canViewValue, now);
  const warehouseRows = buildWarehouseRows(activeStores, stocks, canViewValue);
  const periodLabel = formatPeriod(dateFilter.start, dateFilter.endExclusive);

  return (
    <AppShell>
      <div className="powercare-dashboard">
        <DashboardHeading
          artwork="inventory"
          title="ภาพรวมคลังอะไหล่"
          detail={scope.plant.name + " · " + periodLabel}
          scopeControl={scope.canSelectOrganization || scope.canSelectPlant ? (
            <DashboardScopeControl artwork="assets">
              <AdminSiteScopeSelector action="/dashboardstore" scope={scope} title="ขอบเขตคลังสินค้า" description="เลือก Organization และ Site ที่ต้องการดู Dashboard" unframed />
            </DashboardScopeControl>
          ) : undefined}
          actions={
            <>
              <StoreDashboardFilter activeDateFilter={activeDateFilter} organizationId={scope.organization.id} plantId={scope.plant.id} />
              {canViewStock ? <Link className="dashboard-workspace-control" href="/dashboardstore/stock"><WorkspaceArtwork name="stock" placement="icon" /> ดูคลังอะไหล่</Link> : null}
            </>
          }
        />

        <section aria-label="สรุปข้อมูลคลังสินค้า" className="dashboard-workspace-metrics">
          <MetricCard
            detail={canViewValue && !stockValueComparison ? "ยังไม่มีข้อมูลพอเทียบปีก่อน" : undefined}
            comparison={stockValueComparison}
            href={canViewStock ? "/dashboardstore/stock" : undefined}
            artwork="inventory"
            label={canViewValue ? "มูลค่าสินค้าคงคลัง" : "รายการสินค้าคงคลัง"}
            value={canViewValue ? formatCompactBaht(totalValue) : formatNumber(stocks.length)}
            exactValue={canViewValue ? formatMoney(totalValue) : undefined}
          />
          <MetricCard comparison={compare(receivesInPeriod, receivesInPreviousPeriod)} href={canReceive ? "/dashboardstore/receive" : undefined} artwork="complete" label="รายการรับเข้า" value={formatNumber(receivesInPeriod)} />
          <MetricCard comparison={compare(issuesInPeriod.length, issuesInPreviousPeriod.length)} href={canTrack ? "/dashboardstore/tracking" : undefined} artwork="checklist" label="รายการเบิกจ่าย" value={formatNumber(issuesInPeriod.length)} />
          <MetricCard detail={formatNumber(atRiskStocks.filter((stock) => Number(stock.quantity) <= 0).length) + " รายการหมด Stock"} href={canViewStock ? "/dashboardstore/stock?stockStatus=nearMin" : undefined} artwork="warning" label="สินค้าใกล้หมด Stock" value={formatNumber(atRiskStocks.length)} />
          <MetricCard
            comparison={canViewValue ? compare(issueValue, sumDashboardIssueValue(issuesInPreviousPeriod), "THB") : undefined}
            href={canTrack ? "/dashboardstore/tracking" : undefined}
            artwork="work-order"
            label={canViewValue ? "มูลค่าการเบิกจ่าย" : "ใบเบิกเร่งด่วน"}
            value={canViewValue ? formatCompactBaht(issueValue) : formatNumber(urgentIssues.length)}
            exactValue={canViewValue ? formatMoney(issueValue) : undefined}
          />
        </section>

        <div className="dashboard-workspace-board">
          <div className="dashboard-workspace-column">
            <StoreIssueTrend initialBucket="threeMonths" series={trendSeries} showValue={canViewValue} />

            <Panel aside={canViewMovements ? <PanelLink href="/dashboardstore/movements">ดูทั้งหมด</PanelLink> : undefined} icon="clock" title="ความเคลื่อนไหวล่าสุด">
              {recentMovements.length ? (
                <ul className="dashboard-workspace-record-list">
                  {recentMovements.map((movement) => <li key={movement.id}><MovementRow canNavigate={canViewMovements} movement={movement} /></li>)}
                </ul>
              ) : <p className="dashboard-workspace-empty">ยังไม่มีความเคลื่อนไหวในคลัง</p>}
            </Panel>

            <Panel aside={canViewStock ? <PanelLink href="/dashboardstore/stock">ดูรายงาน Stock</PanelLink> : undefined} icon="inventory" title="สรุปตามคลังสินค้า">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[30rem] text-left text-sm">
                  <thead><tr className="border-b border-[var(--line)] bg-[var(--soft)] text-xs text-[var(--muted)]"><th className="rounded-l-lg px-4 py-3">คลังสินค้า</th><th className="px-4 py-3 text-right">{canViewValue ? "มูลค่าคงคลัง" : "จำนวนคงเหลือ"}</th><th className="px-4 py-3 text-right">รายการสินค้า</th><th className="rounded-r-lg px-4 py-3 text-center">สถานะ</th></tr></thead>
                  <tbody>{warehouseRows.map((row) => <tr className="border-b border-[var(--line)] last:border-0" key={row.id}><td className="px-4 py-3"><b>{row.code}</b><span className="ml-2 text-[var(--muted)]">{row.name}</span></td><td className="px-4 py-3 text-right font-semibold">{canViewValue ? formatMoney(row.measure) : formatNumber(row.measure)}</td><td className="px-4 py-3 text-right">{formatNumber(row.items)}</td><td className="px-4 py-3 text-center"><span className={row.alerts ? "text-amber-700" : "text-emerald-700"}>{row.alerts ? "ตรวจสอบ " + row.alerts : "ปกติ"}</span></td></tr>)}</tbody>
                </table>
              </div>
              <div className="mt-4 flex flex-wrap gap-5">
                <SummaryStat icon="inventory" label="คลังสินค้าที่ใช้งาน" value={formatNumber(warehouseRows.length) + " คลัง"} />
                <SummaryStat icon="stock" label="รายการสินค้าทั้งหมด" value={formatNumber(stocks.length) + " รายการ"} />
              </div>
            </Panel>
          </div>

          <div className="dashboard-workspace-column">
            <Panel aside={canViewStock ? <PanelLink href="/dashboardstore/stock?stockStatus=nearMin">ดูทั้งหมด</PanelLink> : undefined} icon="warning" title="สินค้าใกล้หมด Stock" priority>
              {lowStockRows.length ? (
                <ul className="dashboard-workspace-record-list">
                  {lowStockRows.map((stock) => <li key={stock.id}><LowStockRow stock={stock} /></li>)}
                </ul>
              ) : <p className="dashboard-workspace-empty">Stock ทุกประเภทอยู่ในระดับปกติ</p>}
            </Panel>

            <Panel aside={canTrack ? <PanelLink href="/dashboardstore/tracking">ดูใบเบิก</PanelLink> : undefined} icon="checklist" title="ใบเบิกที่ต้องติดตาม">
              {urgentIssues.length ? (
                <ul className="dashboard-workspace-record-list">
                  {urgentIssues.map((issue) => {
                    const content = (
                      <>
                        <DashboardIcon artwork="clock" />
                        <span className="min-w-0 flex-1">
                          <strong className="dashboard-workspace-record-name">{issue.number}</strong>
                          <span className="dashboard-workspace-record-meta">{issue.items[0]?.sparePart.name ?? issue.requesterName}</span>
                        </span>
                        <span className="max-w-[38%] text-right text-xs">
                          <strong>{issueStatusLabel[issue.status] ?? issue.status}</strong>
                          <small className="dashboard-workspace-record-meta">{formatDateTime(issue.updatedAt)}</small>
                        </span>
                      </>
                    );
                    return (
                      <li key={issue.id}>
                        {canTrack ? <Link className="dashboard-workspace-record" href="/dashboardstore/tracking">{content}</Link> : <div className="dashboard-workspace-record">{content}</div>}
                      </li>
                    );
                  })}
                </ul>
              ) : <p className="dashboard-workspace-empty">ไม่มีใบเบิกค้างดำเนินการ</p>}
            </Panel>

            <Panel title={canViewValue ? "มูลค่าคงคลังแยกตามประเภท" : "จำนวนคงเหลือแยกตามประเภท"} icon="chart">
              <StoreCategoryDonut rows={categoryRows} showValue={canViewValue} total={categoryTotal} />
            </Panel>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function MetricCard({ detail, href, artwork, label, value, exactValue, comparison }: { detail?: string; href?: string; artwork: WorkspaceArtworkName; label: string; value: string; exactValue?: string; comparison?: DashboardMetricComparison }) {
  const content = <DashboardMetricBody label={label} value={value} detail={detail} artwork={artwork} comparison={comparison} />;
  return href ? (
    <Link
      aria-description={describeDashboardMetricComparison(comparison) ?? detail}
      aria-label={label + " " + (exactValue ?? value)}
      className="dashboard-workspace-metric"
      href={href}
      title={exactValue}
    >
      {content}
    </Link>
  ) : <article className="dashboard-workspace-metric" title={exactValue}>{content}</article>;
}

function LowStockRow({ stock }: { stock: { id: string; quantity: { toString(): string }; store: { name: string }; sparePart: { code: string; name: string; unit: string; minStock: { toString(): string } } } }) {
  const quantity = Number(stock.quantity);
  const empty = quantity <= 0;
  return (
    <div className="dashboard-workspace-record">
      <DashboardIcon artwork={empty ? "canceled" : "warning"} />
      <span className="min-w-0 flex-1">
        <strong className="dashboard-workspace-record-name">{stock.sparePart.name}</strong>
        <small className="dashboard-workspace-record-meta">{stock.sparePart.code} · {stock.store.name}</small>
      </span>
      <span className="max-w-[38%] text-right text-xs">
        <b className={empty ? "text-red-700" : "text-amber-800"}>{formatNumber(quantity)} {stock.sparePart.unit}</b>
        <small className="dashboard-workspace-record-meta">จุดสั่งซื้อ {formatNumber(Number(stock.sparePart.minStock))}</small>
      </span>
    </div>
  );
}

function MovementRow({ canNavigate, movement }: { canNavigate: boolean; movement: { id: string; movementType: string; quantityChange: { toString(): string; gt(value: number): boolean }; occurredAt: Date; store: { name: string }; sparePart: { name: string; unit: string } } }) {
  const incoming = movement.quantityChange.gt(0);
  const content = (
    <>
      <DashboardIcon artwork={incoming ? "receive" : "issue"} />
      <span className="min-w-0 flex-1">
        <strong className="dashboard-workspace-record-name">{movement.sparePart.name}</strong>
        <small className="dashboard-workspace-record-meta">{movement.store.name} · {movementLabel(movement.movementType)}</small>
      </span>
      <span className="max-w-[38%] text-right text-xs">
        <b>{incoming ? "+" : ""}{formatNumber(Number(movement.quantityChange))} {movement.sparePart.unit}</b>
        <small className="dashboard-workspace-record-meta">{formatDateTime(movement.occurredAt)}</small>
      </span>
    </>
  );
  return canNavigate ? <Link className="dashboard-workspace-record" href="/dashboardstore/movements">{content}</Link> : <div className="dashboard-workspace-record">{content}</div>;
}

function SummaryStat({ icon, label, value }: { icon: WorkspaceArtworkName; label: string; value: string }) {
  return <div className="dashboard-workspace-record"><DashboardIcon artwork={icon} /><span><small className="dashboard-workspace-record-meta">{label}</small><b>{value}</b></span></div>;
}


function buildCategoryRows(stocks: Array<{ quantity: { toString(): string }; sparePart: { latestUnitPrice: { toString(): string } | null; itemKind: string; category: { name: string } | null } }>, showValue: boolean): StoreCategoryRow[] {
  const grouped = new Map<string, number>();
  for (const stock of stocks) {
    const label = stock.sparePart.category?.name ?? itemKindLabel(stock.sparePart.itemKind);
    const quantity = Math.max(0, Number(stock.quantity));
    const value = showValue ? quantity * Number(stock.sparePart.latestUnitPrice ?? 0) : quantity;
    grouped.set(label, (grouped.get(label) ?? 0) + value);
  }
  const sorted = [...grouped.entries()].sort((a, b) => b[1] - a[1]);
  const primary = sorted.slice(0, 4);
  const otherValue = sorted.slice(4).reduce((sum, [, value]) => sum + value, 0);
  const rows = otherValue > 0 ? [...primary, ["อื่น ๆ", otherValue] as [string, number]] : primary;
  return rows.filter(([, value]) => value > 0).map(([label, value], index) => ({ label, value, detail: showValue ? formatMoney(value) : `${formatNumber(value)} หน่วย`, color: categoryColors[index] }));
}

type TrendMode = "threeMonths" | "day" | "week" | "month" | "year";
type TrendRange = { start: Date; endExclusive: Date };
type TrendPeriods = Record<TrendMode, { current: TrendRange; previous: TrendRange }>;
type TrendIssue = {
  requestedAt: Date;
  issuedAt: Date | null;
  items: Array<{
    issuedQty: { toString(): string } | null;
    unitPrice: { toString(): string } | null;
    sparePart: { latestUnitPrice: { toString(): string } | null };
  }>;
};

function sumDashboardIssueValue(issues: TrendIssue[]) {
  return issues.reduce((sum, issue) => sum + issue.items.reduce(
    (itemSum, item) => itemSum + Number(item.issuedQty ?? 0) * Number(item.unitPrice ?? 0), 0,
  ), 0);
}

function buildIssueTrendSeries(issues: TrendIssue[], periods: TrendPeriods, showValue: boolean, now: Date): StoreTrendSeries {
  return {
    threeMonths: buildIssueTrendRows(issues, periods.threeMonths, "threeMonths", showValue, now),
    day: buildIssueTrendRows(issues, periods.day, "day", showValue, now),
    week: buildIssueTrendRows(issues, periods.week, "week", showValue, now),
    month: buildIssueTrendRows(issues, periods.month, "month", showValue, now),
    year: buildIssueTrendRows(issues, periods.year, "year", showValue, now),
  };
}

function buildIssueTrendRows(issues: TrendIssue[], periods: { current: TrendRange; previous: TrendRange }, mode: TrendMode, showValue: boolean, now: Date): StoreTrendRow[] {
  const currentBuckets = splitTrendRange(periods.current, mode);
  const previousBuckets = splitTrendRange(periods.previous, mode, currentBuckets.length);
  return currentBuckets.map((range, index) => {
    const current = summarizeIssueMeasure(issues, range, showValue);
    const previous = summarizeIssueMeasure(issues, previousBuckets[index], showValue);
    return {
      label: formatTrendAxisLabel(range, mode),
      tooltipLabel: formatTrendTooltipLabel(range, mode),
      issued: current.value,
      previous: previous.value,
      quantity: current.count,
      estimated: current.estimated || previous.estimated,
      pending: range.start > now && current.count === 0,
    };
  });
}

function summarizeIssueMeasure(issues: TrendIssue[], range: TrendRange, showValue: boolean) {
  let value = 0;
  let count = 0;
  let estimated = false;
  for (const issue of issues) {
    const occurredAt = issue.issuedAt ?? issue.requestedAt;
    if (occurredAt < range.start || occurredAt >= range.endExclusive) continue;
    let issued = false;
    for (const item of issue.items) {
      const quantity = Number(item.issuedQty ?? 0);
      const price = Number(item.unitPrice ?? item.sparePart.latestUnitPrice ?? 0);
      value += showValue ? quantity * price : quantity;
      issued ||= quantity > 0;
      estimated ||= showValue && quantity !== 0 && item.unitPrice === null && price !== 0;
    }
    if (issued) count++;
  }
  return { value, count, estimated };
}

function buildChartPeriods(anchor: Date): TrendPeriods {
  const anchorIso = getBangkokDateString(anchor);
  const [year, month] = anchorIso.split("-").map(Number);
  const weekday = new Date(`${anchorIso}T00:00:00.000Z`).getUTCDay();
  const weekStartIso = addIsoDays(anchorIso, -((weekday + 6) % 7));
  const monthStartIso = isoDate(year, month, 1);
  const nextMonthStartIso = month === 12 ? isoDate(year + 1, 1, 1) : isoDate(year, month + 1, 1);
  const previousMonthStartIso = month === 1 ? isoDate(year - 1, 12, 1) : isoDate(year, month - 1, 1);
  const threeMonthEndIso = addIsoDays(anchorIso, 1);
  const threeMonthStartIso = addIsoMonths(threeMonthEndIso, -3);
  return {
    threeMonths: { current: calendarRange(threeMonthStartIso, threeMonthEndIso), previous: calendarRange(addIsoMonths(threeMonthStartIso, -3), threeMonthStartIso) },
    day: { current: calendarRange(anchorIso, addIsoDays(anchorIso, 1)), previous: calendarRange(addIsoDays(anchorIso, -1), anchorIso) },
    week: { current: calendarRange(weekStartIso, addIsoDays(weekStartIso, 7)), previous: calendarRange(addIsoDays(weekStartIso, -7), weekStartIso) },
    month: { current: calendarRange(monthStartIso, nextMonthStartIso), previous: calendarRange(previousMonthStartIso, monthStartIso) },
    year: { current: calendarRange(isoDate(year, 1, 1), isoDate(year + 1, 1, 1)), previous: calendarRange(isoDate(year - 1, 1, 1), isoDate(year, 1, 1)) },
  };
}

function splitTrendRange(range: TrendRange, mode: TrendMode, requestedBucketCount?: number): TrendRange[] {
  if (mode === "day") {
    const duration = range.endExclusive.getTime() - range.start.getTime();
    const bucketCount = requestedBucketCount ?? 24;
    return Array.from({ length: bucketCount }, (_, index) => ({
      start: new Date(range.start.getTime() + Math.floor((duration * index) / bucketCount)),
      endExclusive: new Date(range.start.getTime() + Math.floor((duration * (index + 1)) / bucketCount)),
    }));
  }
  const startIso = getBangkokDateString(range.start);
  const endIso = getBangkokDateString(range.endExclusive);
  const dayCount = Math.round((Date.parse(`${endIso}T00:00:00.000Z`) - Date.parse(`${startIso}T00:00:00.000Z`)) / 86_400_000);
  const bucketCount = requestedBucketCount ?? (mode === "week" ? 7 : mode === "year" ? 52 : dayCount);
  return Array.from({ length: bucketCount }, (_, index) => calendarRange(
    addIsoDays(startIso, Math.floor((dayCount * index) / bucketCount)),
    addIsoDays(startIso, Math.floor((dayCount * (index + 1)) / bucketCount)),
  ));
}

function formatTrendAxisLabel(range: TrendRange, mode: TrendMode) {
  if (mode === "day") return formatTrendTime(range.start);
  if (mode === "week") return new Intl.DateTimeFormat("th-TH-u-nu-latn", { timeZone: "Asia/Bangkok", weekday: "short" }).format(range.start);
  const end = new Date(range.endExclusive.getTime() - 1);
  if (getBangkokDateString(range.start) === getBangkokDateString(end)) return formatTrendShortDate(range.start);
  if (mode === "month") return `${formatTrendDay(range.start)}–${formatTrendDay(end)}`;
  return `${formatTrendShortDate(range.start)}–${formatTrendShortDate(end)}`;
}

function formatTrendTooltipLabel(range: TrendRange, mode: TrendMode) {
  if (mode === "day") return `${formatTrendTime(range.start)}–${formatTrendTime(range.endExclusive)}`;
  const end = new Date(range.endExclusive.getTime() - 1);
  const formatter = new Intl.DateTimeFormat("th-TH-u-ca-buddhist-nu-latn", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: mode === "year" || mode === "threeMonths" ? "numeric" : undefined });
  if (getBangkokDateString(range.start) === getBangkokDateString(end)) return formatter.format(range.start);
  return `${formatter.format(range.start)}–${formatter.format(end)}`;
}

function calendarRange(startIso: string, endIso: string): TrendRange {
  return { start: bangkokDayWindow(startIso).start, endExclusive: bangkokDayWindow(endIso).start };
}
function addIsoDays(value: string, days: number) { const date = new Date(`${value}T00:00:00.000Z`); date.setUTCDate(date.getUTCDate() + days); return date.toISOString().slice(0, 10); }
function addIsoMonths(value: string, months: number) {
  const [year, month, day] = value.split("-").map(Number);
  const targetMonthIndex = year * 12 + month - 1 + months;
  const targetYear = Math.floor(targetMonthIndex / 12);
  const targetMonth = ((targetMonthIndex % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  return isoDate(targetYear, targetMonth + 1, Math.min(day, lastDay));
}
function isoDate(year: number, month: number, day: number) { return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`; }
function formatTrendTime(value: Date) { return new Intl.DateTimeFormat("th-TH-u-nu-latn", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit", hour12: false }).format(value); }
function formatTrendDay(value: Date) { return new Intl.DateTimeFormat("th-TH-u-nu-latn", { timeZone: "Asia/Bangkok", day: "numeric" }).format(value); }
function formatTrendShortDate(value: Date) { return new Intl.DateTimeFormat("th-TH-u-ca-buddhist-nu-latn", { timeZone: "Asia/Bangkok", day: "numeric", month: "short" }).format(value); }

function buildWarehouseRows(stores: Array<{ id: string; code: string; name: string }>, stocks: Array<{ quantity: { toString(): string }; store: { id: string; code: string; name: string }; sparePart: { minStock: { toString(): string }; latestUnitPrice: { toString(): string } | null } }>, showValue: boolean) {
  const rows = new Map(stores.map((store) => [store.id, { ...store, measure: 0, items: 0, alerts: 0 }]));
  for (const stock of stocks) {
    const row = rows.get(stock.store.id) ?? { id: stock.store.id, code: stock.store.code, name: stock.store.name, measure: 0, items: 0, alerts: 0 };
    const quantity = Number(stock.quantity);
    row.measure += showValue ? quantity * Number(stock.sparePart.latestUnitPrice ?? 0) : quantity;
    row.items += 1;
    if (quantity <= Number(stock.sparePart.minStock)) row.alerts += 1;
    rows.set(row.id, row);
  }
  return [...rows.values()].sort((a, b) => b.measure - a.measure);
}

function movementLabel(value: string) { return value === StockMovementType.RECEIVE ? "รับสินค้าเข้า" : value === StockMovementType.ISSUE ? "เบิกจ่าย" : "ปรับยอด Stock"; }
function itemKindLabel(value: string) { return value === "CHEMICAL" ? "สารเคมี" : value === "OIL" ? "น้ำมัน" : value === "FUEL" ? "เชื้อเพลิง" : "อะไหล่ทั่วไป"; }
function currentYearDateFilter(now = new Date()): CmDateFilterInput {
  const year = new Intl.DateTimeFormat("en", { timeZone: "Asia/Bangkok", year: "numeric" }).format(now);
  return { mode: "year", year };
}
function clampChartAnchor(now: Date, start?: Date, endExclusive?: Date) {
  if (!start || !endExclusive) return now;
  if (now < start) return start;
  if (now >= endExclusive) return new Date(endExclusive.getTime() - 1);
  return now;
}
function formatPeriod(start?: Date, endExclusive?: Date) { if (!start || !endExclusive) return "ข้อมูลทั้งหมด"; const end = new Date(endExclusive.getTime() - 1); const formatter = new Intl.DateTimeFormat("th-TH-u-ca-buddhist-nu-latn", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "numeric" }); return `${formatter.format(start)} - ${formatter.format(end)}`; }
function formatDateTime(value: Date) { return new Intl.DateTimeFormat("th-TH-u-ca-buddhist-nu-latn", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(value); }
function formatNumber(value: number) { return new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 }).format(value); }
function formatMoney(value: number) { return `฿${new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 }).format(value)}`; }
