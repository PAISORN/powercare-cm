import Link from "next/link";
import { DashboardHeading } from "../dashboard-workspace";
import { markStatusReadAction } from "../../app/work/actions";
import type { WorkListPageData } from "../../modules/cm-work/work-list-page-data";
import { buildStatusFilterHref, IN_PROCESS_GROUP } from "../../modules/cm-work/work-list-query";
import { FilterBar } from "../filter-bar";
import { RestoreListPosition } from "../preserve-list-position";
import { StatusKpiStrip } from "../status-kpi-strip";
import { WorkEditDrawer } from "./work-edit-drawer";
import { WorkResults } from "./work-results";

export function WorkListWorkspace(data: WorkListPageData) {
  return (
    <div className="module-workspace work-list-workspace">
      <RestoreListPosition enabled={!data.editWork} storageKey={data.workListPositionKey} />
      <DashboardHeading
        artwork="cm"
        title="รายการงานทั้งหมด"
        detail="งานซ่อมบำรุง CM"
        actions={(
          <div className="work-list-header-tools">
            <FilterBar
              key={data.returnTo}
              values={data.filters}
              categories={data.categories}
              zones={data.zones}
              claimants={data.claimants.map((user) => ({ id: user.id, name: user.fullName }))}
              initiallyUnset={!data.hasExplicitDateFilter}
            />
          </div>
        )}
      />
      <StatusKpiStrip
        statusCountByKey={data.statusCountByKey}
        previousStatusCountByKey={data.previousStatusCountByKey}
        activeStatus={data.filters.status}
        getHref={(status) => buildStatusFilterHref(data.filters, status)}
        unreadCountByStatus={data.unreadSummary.byStatus}
        readAction={markStatusReadAction}
      />
      {data.filters.statusGroup === IN_PROCESS_GROUP ? (
        <section className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 shadow-[var(--shadow)]">
          <span className="rounded-full bg-[var(--soft)] px-3 py-1 text-sm font-semibold">In Process</span>
          <span className="text-sm text-[var(--muted)]">รอรับงาน + รับเรื่องแล้ว + กำลังดำเนินการ + รอปิดงาน + ส่งกลับให้แก้ไข</span>
          <Link className="ml-auto rounded-full border border-[var(--line)] px-3 py-1 text-sm font-semibold" href="/work" scroll={false}>ล้างตัวกรอง</Link>
        </section>
      ) : null}
      <WorkResults {...data} />
      <WorkEditDrawer {...data} />
    </div>
  );
}
