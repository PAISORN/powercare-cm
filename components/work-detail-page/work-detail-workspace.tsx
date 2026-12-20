import { WorkspaceArtwork } from "../workspace-artwork";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import {
  assignWorkDetailAction,
  cancelOwnPendingStoreIssueAction as cancelOwnPendingStoreIssueMutation,
  cancelWorkDetailAction,
  claimWorkDetailAction,
  closeWorkDetailAction,
  createWorkStoreIssueAction as createWorkStoreIssueMutation,
  moveWorkToBacklogShutdownAction,
  releaseWorkDetailAction,
  returnWorkDetailAction,
  startWorkDetailAction,
  submitWorkReviewAction,
  updateWorkProgressAction,
} from "../../app/work/[id]/actions";
import { formatThaiDateTime } from "../../lib/date-time/bangkok-time";
import { canClaimWork } from "../../modules/auth/permission";
import {
  buildStoreStockStatus,
  type WorkDetailPageData,
} from "../../modules/cm-work/work-detail-page-data";
import {
  WorkStatus,
  statusLabels,
  urgencyLabels,
  workTypeLabels,
  type Urgency,
  type WorkType,
} from "../../modules/cm-work/cm-work-types";
import { StatusBadge } from "../status-badge";
import { DashboardWorkspacePanel as Panel } from "../dashboard-workspace";
import { IssueRequestForm } from "../store/issue-request-form";
import { UserAvatar } from "../user-avatar";
import { WorkAssignmentForm } from "../work-assignment-form";
import {
  ReviewDetail,
  StoreIssuePanel,
  technicianCompletionTimelineNote,
  WorkMetaItem,
  WorkStatusTimelineRow,
} from "./work-detail-support";

export function WorkDetailWorkspace({ data }: { data: WorkDetailPageData }) {
  const {
    actor,
    canCancel,
    canMoveToBacklogShutdown,
    canRelease,
    canRequestStoreIssue,
    canReview,
    canSubmit,
    issueZones,
    isClaimant,
    mayAssign,
    query,
    shouldUpdateProgress,
    statusActorNameById,
    storeIssues,
    storeStocks,
    technicians,
    user,
    work,
    workOrganizationId,
    workPlantId,
    workspaceTab,
  } = data;
  const claimAction = claimWorkDetailAction.bind(null, work.id);
  const assignAction = assignWorkDetailAction.bind(null, work.id);
  const startAction = startWorkDetailAction.bind(null, work.id);
  const submitReviewAction = submitWorkReviewAction.bind(null, work.id);
  const releaseAction = releaseWorkDetailAction.bind(null, work.id);
  const moveToBacklogShutdownAction = moveWorkToBacklogShutdownAction.bind(null, work.id);
  const returnAction = returnWorkDetailAction.bind(null, work.id);
  const closeAction = closeWorkDetailAction.bind(null, work.id);
  const cancelAction = cancelWorkDetailAction.bind(null, work.id);
  const progressUpdateAction = updateWorkProgressAction.bind(null, work.id);
  const createWorkStoreIssueAction = createWorkStoreIssueMutation.bind(null, work.id);
  const cancelOwnPendingStoreIssueAction = cancelOwnPendingStoreIssueMutation.bind(null, work.id);
  const mayClaim = canClaimWork(actor, work);
  const mayStart = isClaimant && (work.status === WorkStatus.CLAIMED || work.status === WorkStatus.BACKLOG_SHUTDOWN);
  const mayPrint = work.status === WorkStatus.CLOSED;
  const hasQuickActions = mayClaim || mayStart || mayPrint;
  const hasOperations = hasQuickActions || mayAssign || canSubmit || canRelease || canMoveToBacklogShutdown || shouldUpdateProgress || canReview || canCancel;
  const workType = workTypeLabels[work.workType as WorkType];
  const problemDetail = work.problemDetail.trim();
  const hasAdditionalDetails = Boolean(problemDetail && problemDetail !== work.problemTitle.trim());

  return (
    <div className="module-workspace work-detail-workspace">
      <Link className="dashboard-workspace-text-link work-detail-back" href="/work">
        <ChevronLeft aria-hidden="true" size={17} /> รายการงานทั้งหมด
      </Link>
      <header className="dashboard-workspace-panel work-detail-hero">
        <div className="workspace-heading-content">
          <WorkspaceArtwork name="cm" placement="title" />
          <div className="work-detail-heading">
            <h1>{work.problemTitle}</h1>
            <p>{work.number}</p>
          </div>
        </div>
        <StatusBadge status={work.status} />
      </header>

      {work.originatingPmWork ? <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm"><strong>สร้างจากผล PM:</strong> <Link className="font-bold text-emerald-700 underline" href={`/dashboardpm/work/${work.originatingPmWork.id}?organizationId=${work.organizationId}&plantId=${work.plantId}`}>{work.originatingPmWork.number}</Link></div> : null}

      {query.assignmentError === "1" ? (
        <p className="rounded-lg border border-red-500/35 bg-red-500/10 px-4 py-3 font-semibold text-red-700 dark:text-red-300" role="alert">
          ไม่สามารถมอบหมายงานได้ กรุณาตรวจสอบสิทธิ์ สถานะงาน และลองใหม่อีกครั้ง
        </p>
      ) : null}

      {query.storeIssueBlocked === "1" ? (
        <p className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-4 py-3 font-semibold text-amber-700 dark:text-amber-300" role="alert">
          ยังมีใบเบิกอะไหล่ที่รออนุมัติหรือรอจ่ายของอยู่ กรุณาดำเนินการใบเบิกให้จบก่อนส่งรอปิดงาน
        </p>
      ) : null}
      {query.storeIssueCreated ? (
        <p className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 font-semibold text-emerald-700 dark:text-emerald-300" role="status">
          สร้างใบเบิกอะไหล่แล้ว: {query.storeIssueCreated}
        </p>
      ) : null}
      {query.storeIssueError ? (
        <p className="rounded-lg border border-red-500/35 bg-red-500/10 px-4 py-3 font-semibold text-red-700 dark:text-red-300" role="alert">
          ไม่สามารถสร้างใบเบิกอะไหล่ได้: {query.storeIssueError}
        </p>
      ) : null}

      <nav aria-label="เมนูดำเนินงานและใบเบิก" className="dashboard-workspace-panel work-detail-tabs" data-testid="work-workspace-tabs">
        <Link
          aria-current={workspaceTab === "operations" ? "page" : undefined}
          href={`/work/${work.id}?workspaceTab=operations`}
          scroll={false}
        >
          <WorkspaceArtwork name="settings" placement="icon" /> การดำเนินงาน
        </Link>
        <Link
          aria-current={workspaceTab === "issue" ? "page" : undefined}
          href={`/work/${work.id}?workspaceTab=issue`}
          scroll={false}
        >
          <WorkspaceArtwork name="issue" placement="icon" /> สร้างใบเบิก
        </Link>
      </nav>

      <div className="work-detail-grid">
        <Panel title="ข้อมูลใบแจ้งซ่อม" icon="checklist">
          <div className="work-detail-info">
            <div className="work-detail-summary">
              <div className="work-detail-problem">
                <span>ปัญหาที่พบ</span>
                <strong>{work.problemTitle}</strong>
                <p>{work.number}{workType ? ` · ${workType}` : ""}</p>
              </div>
              <div className="work-detail-assignee">
                {work.claimant ? (
                  <UserAvatar
                    fullName={work.claimant.fullName}
                    hasPhoto={Boolean(work.claimant.profilePhoto)}
                    size="lg"
                    userId={work.claimant.id}
                    version={work.claimant.profilePhoto?.updatedAt.getTime()}
                  />
                ) : <WorkspaceArtwork name="team" placement="icon" />}
                <div className="work-detail-assignee-copy">
                  <span>ผู้รับงาน</span>
                  <strong>{work.claimant?.fullName ?? "ยังไม่มอบหมาย"}</strong>
                </div>
              </div>
            </div>
            <dl className="work-meta-strip">
              <WorkMetaItem artwork="settings" label="เครื่องจักร" value={work.machineName} />
              <WorkMetaItem artwork="location" label="พื้นที่" value={work.zone.name} />
              <WorkMetaItem artwork="checklist" label="หมวดงาน" value={work.category.name} />
              <WorkMetaItem artwork="team" label="ผู้แจ้ง" value={work.requesterName} />
              <WorkMetaItem artwork="building" label="หน่วยงาน" value={work.requesterDepartment} />
              <WorkMetaItem artwork="warning" label="ความเร่งด่วน" value={urgencyLabels[work.urgency as Urgency]} />
              {hasAdditionalDetails ? <WorkMetaItem artwork="work-order" label="รายละเอียด" value={problemDetail} wide /> : null}
            </dl>
          </div>
        </Panel>

        <Panel title="ประวัติสถานะ" icon="clock">
          {work.statusHistory.length ? (
            <ol className="work-audit-timeline">
              {work.statusHistory.toReversed().map((event, index) => (
                <WorkStatusTimelineRow
                  active={index === 0}
                  actor={event.changedById
                    ? (statusActorNameById.get(event.changedById) ?? "ผู้ใช้งาน")
                    : event.toStatus === WorkStatus.NEW
                      ? work.requesterName
                      : "ระบบ"}
                  key={event.id}
                  note={event.note ?? technicianCompletionTimelineNote(event.toStatus, work)}
                  time={event.changedAt}
                  title={statusLabels[event.toStatus as WorkStatus] ?? event.toStatus}
                />
              ))}
            </ol>
          ) : <p className="dashboard-workspace-empty">ยังไม่มีประวัติสถานะ</p>}
        </Panel>
      </div>

      <div className="work-operations-grid">
        <div hidden={workspaceTab !== "issue"}>
          {canRequestStoreIssue ? (
            <section className="space-y-5" data-testid="work-store-issue-workspace">
              <IssueRequestForm
                action={createWorkStoreIssueAction}
                organizationId={workOrganizationId}
                plantId={workPlantId}
                issueZones={issueZones.map((item) => ({ ...item.zone, code: item.code }))}
                lockedCmWork={{ id: work.id, number: work.number, label: `${work.machineName} · ${work.problemTitle}` }}
                cmWorks={[{ id: work.id, number: work.number, label: `${work.machineName} · ${work.problemTitle}` }]}
                requesterSummary={{ name: user.fullName, department: user.category?.name }}
                siteSummary={{
                  organizationName: work.organization?.name ?? "-",
                  plantName: work.plant?.name ?? "-",
                  inventoryCode: work.plant?.code,
                }}
                singleCard
                stocks={storeStocks.map((stock) => ({
                  storeId: stock.store.id,
                  sparePartId: stock.sparePart.id,
                  sparePartItemKind: stock.sparePart.itemKind,
                  label: `${stock.sparePart.code} · ${stock.sparePart.name} · ${stock.store.code}`,
                  available: Number(stock.quantity),
                  unit: stock.sparePart.unit,
                  storeCode: stock.store.code,
                  storeName: stock.store.name,
                  storeCategoryName: stock.store.category?.name,
                  sparePartCode: stock.sparePart.code,
                  sparePartName: stock.sparePart.name,
                  sparePartCategoryName: stock.sparePart.category?.name,
                  sparePartMaterialGroupName: stock.sparePart.materialGroup?.name,
                  itemCode: stock.sparePart.itemCode,
                  stockStatus: buildStoreStockStatus(Number(stock.quantity), Number(stock.sparePart.minStock)),
                }))}
              />
            </section>
          ) : (
            <Panel title="สร้างใบเบิก" icon="issue">
              <p className="dashboard-workspace-empty">ผู้รับงานที่มีสิทธิ์เบิกอะไหล่สามารถสร้างใบเบิกได้เมื่อสถานะงานรองรับ</p>
            </Panel>
          )}
        </div>

        <div hidden={workspaceTab !== "operations"}>
          {hasOperations ? (
            <Panel title="การดำเนินงาน" icon="settings">
              <div className="work-operation-content">
                {hasQuickActions ? <div className="work-action-panel flex flex-wrap gap-2">
                  {mayClaim ? (
                    <form action={claimAction}>
                      <button className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--primary)] px-5 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[var(--primary-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:ring-offset-2 focus:ring-offset-[var(--bg)]">
                        <WorkspaceArtwork name="complete" placement="icon" />
                        รับงาน
                      </button>
                    </form>
                  ) : null}
                  {mayStart ? (
                    <form action={startAction}>
                      <button className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--line)] px-4 text-sm font-bold transition hover:-translate-y-0.5 hover:border-[var(--primary)] hover:text-[var(--primary)]">
                        <WorkspaceArtwork name="cm" placement="icon" />
                        เริ่มดำเนินการ
                      </button>
                    </form>
                  ) : null}
                  {mayPrint ? (
                    <Link
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--line)] px-4 text-sm font-bold transition hover:-translate-y-0.5 hover:border-[var(--primary)] hover:text-[var(--primary)]"
                      href={`/work/${work.id}/print`}
                      rel="noreferrer"
                      target="_blank"
                    >
                      <WorkspaceArtwork name="work-order" placement="icon" />
                      พิมพ์เอกสาร
                    </Link>
                  ) : null}
                </div> : null}

                {mayAssign ? (
                  <section className="rounded-2xl border border-[var(--line)] bg-[var(--soft)]/55 p-4">
                    <h3 className="text-lg font-extrabold">มอบหมายงานให้ช่าง</h3>
                    <p className="mt-1 text-sm text-[var(--muted)]">
                      แสดงเฉพาะช่างที่เปิดใช้งานและอยู่ใน Category เดียวกับงานนี้
                    </p>
                    <div className="mt-4">
                      <WorkAssignmentForm action={assignAction} technicians={technicians} />
                    </div>
                  </section>
                ) : null}

                {canSubmit ? (
                  <form action={submitReviewAction} className="grid gap-3 rounded-2xl border border-[var(--line)] bg-[var(--soft)]/60 p-4">
                    <label className="grid gap-2 text-sm font-bold" data-form-field>
                      <span data-field-caption>สาเหตุ</span>
                      <textarea name="rootCause" defaultValue={work.rootCause ?? ""} required placeholder="ระบุสาเหตุของปัญหา" className="min-h-12 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 text-[var(--ink)] outline-none focus:border-[var(--primary)]" data-form-control />
                    </label>
                    <label className="grid gap-2 text-sm font-bold" data-form-field>
                      <span data-field-caption>วิธีการแก้ไข</span>
                      <textarea
                        name="correctiveAction"
                        defaultValue={work.correctiveAction ?? ""}
                        required
                        placeholder="ระบุวิธีการแก้ไข"
                        className="min-h-20 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 text-[var(--ink)] outline-none focus:border-[var(--primary)]" data-form-control
                      />
                    </label>
                    <label className="grid gap-2 text-sm font-bold" data-form-field>
                      <span data-field-caption>หมายเหตุ</span>
                      <textarea name="workNote" defaultValue={work.workNote ?? ""} placeholder="ระบุหมายเหตุเพิ่มเติม" className="min-h-12 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 text-[var(--ink)] outline-none focus:border-[var(--primary)]" data-form-control />
                    </label>
                    <button className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 font-bold text-white transition hover:-translate-y-0.5 hover:bg-[var(--primary-strong)]">
                      <WorkspaceArtwork name="complete" placement="icon" />
                      ส่งปิดงาน
                    </button>
                  </form>
                ) : null}

                {shouldUpdateProgress ? (
                  <form action={progressUpdateAction} className="grid gap-4 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-slate-900 shadow-[var(--shadow)] dark:border-amber-300 dark:bg-amber-50 dark:text-slate-900">
                    <div>
                      <p className="text-sm font-extrabold uppercase tracking-wide text-amber-800">Progress Update</p>
                      <h2 className="mt-1 text-xl font-extrabold text-slate-950">อัปเดตงาน</h2>
                      <p className="mt-2 text-sm font-semibold leading-relaxed text-slate-700">งานนี้ไม่มีการอัปเดตหรือดำเนินการมาแล้ว 7 วัน กรุณาบันทึกความคืบหน้าเพื่อให้ทีมเห็นสถานะล่าสุด</p>
                    </div>
                    <label data-form-field>
                      <span data-field-caption>บันทึกความคืบหน้า เช่น รออะไหล่, ตรวจสอบหน้างานแล้ว, นัดหยุดเครื่องเพื่อซ่อม</span>
                      <textarea name="progressNote" required placeholder="บันทึกความคืบหน้า เช่น รออะไหล่, ตรวจสอบหน้างานแล้ว, นัดหยุดเครื่องเพื่อซ่อม" className="min-h-28 rounded-xl border border-amber-300 bg-white p-3 text-slate-900 outline-none placeholder:text-slate-500 focus:border-amber-600" data-form-control />
                    </label>
                    <button className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-amber-600 px-5 font-bold text-white shadow-sm transition hover:bg-amber-700 sm:w-fit sm:min-w-44">บันทึกอัปเดตงาน</button>
                  </form>
                ) : null}

                {canReview ? (
                  <section className="grid gap-4 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow)]">
                    <div>
                      <p className="text-sm font-semibold text-[var(--primary)]">Technician Work Summary</p>
                      <h2 className="mt-1 text-xl font-bold">รายละเอียดที่ช่างบันทึกก่อนตรวจรับ</h2>
                      <p className="mt-1 text-sm text-[var(--muted)]">
                        ใช้ข้อมูลส่วนนี้ประกอบการตัดสินใจก่อนปิดงานหรือส่งกลับให้แก้ไข
                      </p>
                    </div>
                    <div className="grid gap-3 md:grid-cols-3">
                      <ReviewDetail label="สาเหตุ" value={work.rootCause} />
                      <ReviewDetail label="วิธีการแก้ไข" value={work.correctiveAction} />
                      <ReviewDetail label="หมายเหตุช่าง" value={work.workNote} />
                    </div>
                    <div className="grid gap-3 rounded-2xl bg-[var(--soft)] p-4 text-sm md:grid-cols-2">
                      <p>
                        <strong>ผู้ดำเนินการ:</strong> {work.claimant?.fullName ?? "-"}
                      </p>
                      <p>
                        <strong>วันที่ส่งรอตรวจรับ:</strong> {work.waitingToCloseAt ? formatThaiDateTime(work.waitingToCloseAt) : "-"}
                      </p>
                    </div>
                  </section>
                ) : null}

                {canReview ? (
                  <section className="grid gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-5">
                    <h2 className="text-xl font-semibold">Engineer Review · ตรวจรับวิศวกร</h2>
                    <form action={closeAction} className="grid gap-3">
                      <label data-form-field>
                        <span data-field-caption>หมายเหตุวิศวกร</span>
                        <textarea name="engineerNote" placeholder="หมายเหตุวิศวกร" className="rounded-md border p-3 text-black" data-form-control />
                      </label>
                      <button className="w-fit rounded-md bg-green-700 px-4 py-2 text-white">ปิดงาน</button>
                    </form>
                    <form action={returnAction} className="flex flex-wrap gap-3">
                      <label data-form-field className="min-w-0 flex-1">
                        <span data-field-caption>เหตุผลส่งกลับให้แก้ไข</span>
                        <input name="reason" required placeholder="เหตุผลส่งกลับให้แก้ไข" className="min-w-0 flex-1 rounded-md border p-3 text-black sm:min-w-72" data-form-control />
                      </label>
                      <button className="w-full rounded-md border border-[var(--line)] px-4 py-2 sm:w-auto">ส่งกลับให้แก้ไข</button>
                    </form>
                  </section>
                ) : null}

                {canRelease ? (
                  <form action={releaseAction} className="work-compact-form">
                    <label data-form-field>
                      <span data-field-caption aria-hidden="true">เหตุผลปล่อยคืนคิว</span>
                      <input name="reason" required aria-label="เหตุผลปล่อยคืนคิว" placeholder="เหตุผลปล่อยคืนคิว" data-form-control />
                    </label>
                    <button className="dashboard-workspace-control">ปล่อยงานคืนคิว</button>
                  </form>
                ) : null}
                {canMoveToBacklogShutdown ? (
                  <form action={moveToBacklogShutdownAction} className="work-compact-form">
                    <input name="targetStatus" type="hidden" value="BACKLOG_SHUTDOWN" />
                    <label data-form-field>
                      <span data-field-caption aria-hidden="true">เหตุผลย้ายเข้า Backlog Shutdown</span>
                      <input name="reason" required aria-label="เหตุผลย้ายเข้า Backlog Shutdown" placeholder="เหตุผลย้ายเข้า Backlog Shutdown" data-form-control />
                    </label>
                    <button className="dashboard-workspace-control work-backlog-button">ย้ายเข้า Backlog Shutdown</button>
                  </form>
                ) : null}
                {canCancel ? (
                  <form action={cancelAction} className="work-compact-form">
                    <label data-form-field>
                      <span data-field-caption aria-hidden="true">เหตุผลยกเลิกงาน</span>
                      <input name="reason" required aria-label="เหตุผลยกเลิกงาน" placeholder="เหตุผลยกเลิกงาน" data-form-control />
                    </label>
                    <button className="dashboard-workspace-control work-cancel-button">ยกเลิกงาน</button>
                  </form>
                ) : null}
              </div>
            </Panel>
          ) : null}
          <StoreIssuePanel
            cancelOwnPendingStoreIssueAction={cancelOwnPendingStoreIssueAction}
            currentUserId={user.id}
            storeIssues={storeIssues}
          />
        </div>
      </div>
    </div>
  );
}
