import Link from "next/link";
import { DashboardIcon } from "../dashboard-workspace";
import { WorkspaceArtwork } from "../workspace-artwork";
import {
  claimFromListAction,
  openWorkAction,
} from "../../app/work/actions";
import { canClaimWork } from "../../modules/auth/permission";
import type { WorkListPageData } from "../../modules/cm-work/work-list-page-data";
import {
  buildPageHref,
  buildWorkEditHref,
  workPageWindow,
  type WorkSearchParams,
} from "../../modules/cm-work/work-list-query";
import { formatThaiDateTime } from "../../lib/date-time/bangkok-time";
import { PreserveListPositionForm, PreserveListPositionLink } from "../preserve-list-position";
import { StatusBadge } from "../status-badge";
import { UserAvatar } from "../user-avatar";
import { workTypeLabels, type WorkType } from "../../modules/cm-work/cm-work-types";

type WorkResultsProps = Pick<
  WorkListPageData,
  | "actor"
  | "canEditWorkRequest"
  | "currentPage"
  | "filters"
  | "returnTo"
  | "total"
  | "totalPages"
  | "unreadWorkIds"
  | "workListPositionKey"
  | "works"
>;

export function WorkResults(props: WorkResultsProps) {
  const {
    actor,
    canEditWorkRequest,
    currentPage,
    filters,
    returnTo,
    total,
    totalPages,
    unreadWorkIds,
    workListPositionKey,
    works,
  } = props;
  const showActions = canEditWorkRequest || works.some((work) => canClaimWork(actor, work));

  return (
    <section className="dashboard-workspace-panel work-results" aria-labelledby="work-list-results">
      <header className="dashboard-workspace-panel-heading">
        <h2 id="work-list-results"><DashboardIcon artwork="checklist" />ผลการค้นหางาน</h2>
        <span className="dashboard-workspace-panel-aside">{total.toLocaleString("th-TH")} รายการ · หน้า {currentPage}/{totalPages}</span>
      </header>
      {works.length ? (
        <table className="work-results-table">
          <caption className="sr-only">ผลการค้นหางาน</caption>
          <thead>
            <tr>
              <th scope="col">งาน / เครื่องจักร</th>
              <th className="work-results-secondary" scope="col">พื้นที่</th>
              <th className="work-results-assignee" scope="col">ผู้รับงาน</th>
              <th scope="col">สถานะ</th>
              {showActions ? <th className="work-results-action-heading" scope="col"><span className="sr-only">คำสั่ง</span></th> : null}
            </tr>
          </thead>
          <tbody>
            {works.map((work) => {
              const { listDate } = work;
              const claimant = work.claimant?.fullName ?? "ยังไม่มอบหมาย";
              const machine = work.machineName.trim();
              const problem = work.problemTitle.trim();
              const subject = problem || (machine === "-" ? "" : machine);
              const showMachine = Boolean(machine && machine !== "-" && machine.toLowerCase() !== subject.toLowerCase());
              return (
                <tr id={`work-row-${work.id}`} key={work.id}>
                  <td className="work-results-work">
                    <form action={openWorkAction}>
                      <input name="workId" type="hidden" value={work.id} />
                      <button className="dashboard-workspace-record work-results-open" type="submit">
                        <WorkspaceArtwork name="cm" placement="icon" />
                        <span className="work-results-title">
                          <strong className="dashboard-workspace-record-name">
                            {showMachine ? <><span>{machine}</span>{" · "}</> : null}
                            {subject ? <><span>{subject}</span>{" · "}</> : null}
                            <span className="work-results-category">{work.category.name}</span>
                          </strong>
                          {unreadWorkIds.has(work.id) ? <span aria-label="Unread work update" className="work-results-unread" /> : null}
                        </span>
                        <span className="dashboard-workspace-record-meta">
                          <span>{work.number}</span>{" · "}{workTypeLabels[work.workType as WorkType]} · <time dateTime={listDate.toISOString()}>{formatThaiDateTime(listDate)}</time>
                          <span className="work-results-compact-meta">{" · "}{work.zone.name}</span>
                        </span>
                      </button>
                    </form>
                  </td>
                  <td className="work-results-secondary">{work.zone.name}</td>
                  <td className="work-results-assignee">
                    <span className="work-results-person">
                      {work.claimant ? (
                        <UserAvatar
                          fullName={work.claimant.fullName}
                          hasPhoto={Boolean(work.claimant.profilePhoto)}
                          size="sm"
                          userId={work.claimant.id}
                          version={work.claimant.profilePhoto?.updatedAt.getTime()}
                        />
                      ) : null}
                      <span>{claimant}</span>
                    </span>
                  </td>
                  <td className="work-results-status" data-reveal-section><StatusBadge status={work.status} /></td>
                  {showActions ? (
                    <td className="work-results-actions" data-reveal-section>
                      <div>
                        {canClaimWork(actor, work) ? (
                          <PreserveListPositionForm action={claimFromListAction} storageKey={workListPositionKey} targetId={`work-row-${work.id}`}>
                            <input name="workId" type="hidden" value={work.id} />
                            <input name="returnTo" type="hidden" value={returnTo} />
                            <button className="dashboard-workspace-control dashboard-workspace-control-primary" type="submit">รับงาน</button>
                          </PreserveListPositionForm>
                        ) : null}
                        {canEditWorkRequest ? (
                          <PreserveListPositionLink
                            className="dashboard-workspace-control"
                            href={buildWorkEditHref(filters, work.id)}
                            storageKey={workListPositionKey}
                            targetId={`work-row-${work.id}`}
                          >
                            แก้ไข
                          </PreserveListPositionLink>
                        ) : null}
                      </div>
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : <p className="dashboard-workspace-empty">ไม่พบรายการงานตามเงื่อนไขที่เลือก</p>}
      {totalPages > 1 ? (
        <WorkPagination
          currentPage={currentPage}
          filters={filters}
          totalPages={totalPages}
        />
      ) : null}
    </section>
  );
}

function WorkPagination({
  filters,
  currentPage,
  totalPages,
}: {
  filters: WorkSearchParams;
  currentPage: number;
  totalPages: number;
}) {
  return (
    <nav
      aria-label="Work results pagination"
      className="mt-5 flex flex-wrap items-center justify-end gap-2"
    >
      <PageLink
        currentPage={currentPage}
        disabled={currentPage === 1}
        filters={filters}
        label="ก่อนหน้า"
        page={Math.max(1, currentPage - 1)}
      />
      {workPageWindow(currentPage, totalPages).map((page) => (
        <PageLink
          active={page === currentPage}
          currentPage={currentPage}
          filters={filters}
          key={page}
          label={String(page)}
          page={page}
        />
      ))}
      <PageLink
        currentPage={currentPage}
        disabled={currentPage === totalPages}
        filters={filters}
        label="ถัดไป"
        page={Math.min(totalPages, currentPage + 1)}
      />
    </nav>
  );
}

function PageLink({
  filters,
  page,
  label,
  active = false,
  disabled = false,
}: {
  filters: WorkSearchParams;
  page: number;
  label: string;
  currentPage: number;
  active?: boolean;
  disabled?: boolean;
}) {
  const className = active
    ? "rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-bold text-white shadow-sm"
    : disabled
      ? "pointer-events-none rounded-full border border-[var(--line)] px-4 py-2 text-sm font-semibold text-[var(--muted)] opacity-50"
      : "rounded-full border border-[var(--line)] px-4 py-2 text-sm font-semibold hover:bg-[var(--soft)]";
  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={className}
      href={disabled ? "#" : buildPageHref(filters, page)}
    >
      {label}
    </Link>
  );
}
