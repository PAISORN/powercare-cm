import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatThaiDateTime } from "../../lib/date-time/bangkok-time";
import { paginationWindow } from "../../lib/pagination-window";
import {
  activityBoardRedirect,
  activityBoardType,
  activityItemSubject,
  activitySelectionHref,
  activityStatusLabel,
  storeRequestQuantitySummary,
} from "../../modules/activities/activity-page-model";
import type { ActivityBoardFilter, ActivityFeedItem, ActivityScope, ActivityView } from "../../modules/activities/activity-types";
import { WorkspaceArtwork } from "../workspace-artwork";
import { ActivityFilterForm } from "./activity-filter-form";
import { ActivityIdentifier, ActivityStatus } from "./activity-primitives";

const viewOptions = [
  { label: "รายการ", value: "current" },
  { label: "การ์ด", value: "visual" },
] as const;

const activityTabs = [
  { label: "ทั้งหมด", value: "all" },
  { label: "CM", value: "cm" },
  { label: "Store", value: "store" },
  { label: "ตรวจรับ", value: "review" },
] as const;

export function ActivityViewToggle({ activeView, filters, scope }: {
  activeView: ActivityView;
  filters: ActivityBoardFilter;
  scope: ActivityScope;
}) {
  return (
    <div aria-label="รูปแบบการแสดงกิจกรรม" className="my-activities-view-toggle" role="group">
      {viewOptions.map(({ label, value }) => (
        <Link
          aria-current={activeView === value ? "true" : undefined}
          href={activityBoardRedirect(scope, { ...filters, page: activeView === value ? filters.page : 1 }, value)}
          key={value}
          scroll={false}
        >{label}</Link>
      ))}
    </div>
  );
}

export function ActivityBoardView({ allItems, filters, items, scope, selectedKey, view }: {
  allItems: ActivityFeedItem[];
  filters: ActivityBoardFilter;
  items: ActivityFeedItem[];
  scope: ActivityScope;
  selectedKey?: string;
  view: ActivityView;
}) {
  const pageSize = view === "visual" ? 9 : Math.max(items.length, 1);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(filters.page, totalPages);
  const start = (currentPage - 1) * pageSize;
  const end = Math.min(currentPage * pageSize, items.length);
  const hasFilters = filters.type !== "all" || filters.search !== "" || filters.status !== "all" || filters.sort !== "latest";
  const counts = { all: allItems.length, cm: 0, store: 0, review: 0 };
  for (const item of allItems) counts[activityBoardType(item)]++;
  const statuses = [...new Set([filters.status, ...allItems.map(({ status }) => status)])].filter((status) => status !== "all").map((status) => ({
    status,
    label: activityStatusLabel(status),
  }));
  const filterKey = JSON.stringify([filters.type, filters.search, filters.status, filters.sort, view]);

  return (
    <>
      <nav className="my-activities-tabs" aria-label="ประเภทกิจกรรม">
        {activityTabs.map(({ label, value }) => (
          <Link
            aria-current={filters.type === value ? "true" : undefined}
            href={activityBoardRedirect(scope, { ...filters, page: 1, type: value }, view)}
            key={value}
            scroll={false}
          >{label} <span>{counts[value]}</span></Link>
        ))}
      </nav>

      <ActivityFilterForm
        filters={filters}
        key={filterKey}
        organizationId={scope.organization.id}
        plantId={scope.plant.id}
        statuses={statuses}
        view={view}
      />

      {items.length ? (
        <ul className="my-activities-feed" data-view={view} aria-label="กิจกรรมที่ต้องดำเนินการ">
          {items.slice(start, end).map((item) => (
            <li key={item.key}>
              <ActivityFeedRow
                item={item}
                selected={selectedKey === item.key}
                selectionHref={activitySelectionHref(scope, { ...filters, page: currentPage }, item.key, view)}
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className="my-activities-empty">
          <WorkspaceArtwork name={allItems.length ? "search" : "checklist"} placement="title" />
          <p>{allItems.length ? "ไม่พบกิจกรรมตามเงื่อนไขที่เลือก" : "ยังไม่มีกิจกรรมที่ต้องดำเนินการ"}</p>
          {hasFilters ? (
            <Link className="dashboard-workspace-control" href={activityBoardRedirect(scope, { page: 1, search: "", status: "all", sort: "latest", type: "all" }, view)} scroll={false}>
              ล้างตัวกรอง
            </Link>
          ) : null}
        </div>
      )}

      {items.length ? (
        <footer className="my-activities-footer">
          <p>แสดง {start + 1}–{end} จาก {items.length} งาน</p>
          {totalPages > 1 ? (
            <nav className="my-activities-pagination" aria-label="หน้าผลลัพธ์กิจกรรม">
              {currentPage > 1 ? (
                <Link aria-label="หน้าก่อนหน้า" href={activityBoardRedirect(scope, { ...filters, page: currentPage - 1 }, view)} scroll={false}>
                  <ChevronLeft size={17} aria-hidden="true" />
                </Link>
              ) : <span aria-hidden="true"><ChevronLeft size={17} /></span>}
              {paginationWindow(currentPage, totalPages).map((page) => (
                <Link aria-current={page === currentPage ? "page" : undefined} key={page} href={activityBoardRedirect(scope, { ...filters, page }, view)} scroll={false}>{page}</Link>
              ))}
              {currentPage < totalPages ? (
                <Link aria-label="หน้าถัดไป" href={activityBoardRedirect(scope, { ...filters, page: currentPage + 1 }, view)} scroll={false}>
                  <ChevronRight size={17} aria-hidden="true" />
                </Link>
              ) : <span aria-hidden="true"><ChevronRight size={17} /></span>}
            </nav>
          ) : null}
        </footer>
      ) : null}
    </>
  );
}

function ActivityFeedRow({ item, selected, selectionHref }: {
  item: ActivityFeedItem;
  selected: boolean;
  selectionHref: string;
}) {
  const detail = item.kind === "work"
    ? `${item.work.category.name} · ${item.work.zone.name}`
    : `ผู้ขอ ${item.issue.requesterName}`;
  const requestedQuantity = item.kind === "store" ? storeRequestQuantitySummary(item.issue.items) : "";

  return (
    <Link aria-current={selected ? "true" : undefined} aria-haspopup="dialog" className="my-activity-entry" href={selectionHref} scroll={false}>
      <ActivityIdentifier item={item} />
      <div className="my-activity-badges">
        <ActivityStatus item={item} />
        {item.kind === "work" && item.highlight ? <span className="my-activity-status activity-tone-amber">ควรอัปเดต</span> : null}
      </div>
      <div className="my-activity-subject">
        <h3>{activityItemSubject(item)}</h3>
        <p>{detail}</p>
        {requestedQuantity ? <p><strong>ขอเบิก {requestedQuantity}</strong></p> : null}
      </div>
      <time className="my-activity-date" dateTime={item.occurredAt.toISOString()}>{formatThaiDateTime(item.occurredAt)}</time>
      <ChevronRight aria-hidden="true" className="my-activity-chevron" size={18} />
    </Link>
  );
}
