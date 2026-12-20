import { WorkspaceArtwork, type WorkspaceArtworkName } from "../../components/workspace-artwork";
import { CalendarDays, Download, FileSpreadsheet, Printer } from "lucide-react";
import Link from "next/link";
import { AutoSubmitSelect } from "../../components/auto-submit-select";
import { CmDateFilterBar } from "../../components/cm-date-filter-bar";
import { CopyDailyReportButton } from "../../components/copy-daily-report-button";
import { ReportFilterForm } from "../../components/report-filter-form";
import { DashboardHeading } from "../../components/dashboard-workspace";
import { StatusBadge } from "../../components/status-badge";
import { UserAvatar } from "../../components/user-avatar";
import { bangkokDayWindow, formatThaiDate, formatThaiDateTime } from "../../lib/date-time/bangkok-time";
import { urgencyLabels, type Urgency } from "../../modules/cm-work/cm-work-types";
import type { DailyReport } from "../../modules/reports/daily-report";
import { serializeReportFilter, type ReportFilter } from "../../modules/reports/report-filter";
import type { ReportWorkRow } from "../../modules/reports/report-query";

type Option = { id: string; name: string };
type ClaimantOption = { id: string; fullName: string };

export function ReportAccessDenied() {
  return (
    <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-8 text-center shadow-[var(--shadow)]">
      <FileSpreadsheet className="mx-auto text-[var(--primary)]" size={42} />
      <h1 className="mt-4 text-2xl font-extrabold"><WorkspaceArtwork name="work-order" placement="title" />Reports</h1>
      <p className="mt-2 text-[var(--muted)]">บัญชีนี้ไม่มีสิทธิ์ดูหรือส่งออกรายงานภาพรวม</p>
    </section>
  );
}

export function DailyReportSection({ categories, report }: { categories: Option[]; report: DailyReport }) {
  const copyText = buildDailyReportCopyText(report);

  return (
    <section className="mb-6 rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-4 py-5 shadow-[var(--shadow)] sm:px-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-[var(--soft)] px-3 py-1.5 text-sm font-bold text-[var(--primary)]">
            <CalendarDays aria-hidden="true" size={17} />
            Daily Report
          </p>
          <h2 className="mt-3 text-2xl font-extrabold">รายงานตามช่วงวันที่</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">ดูจำนวนงานแจ้งใหม่และงานปิดตามช่วงวันที่และ Category เพื่อคัดลอกไปทำรายงานได้ทันที</p>
        </div>
      </div>

      <form action="/reports/daily" className="mt-5 grid gap-3 lg:grid-cols-[minmax(0,1.7fr)_minmax(220px,0.7fr)_auto_auto] lg:items-end" method="get">
        <CmDateFilterBar
          defaultEndDate={report.endDate}
          defaultMode="range"
          defaultStartDate={report.startDate}
          fieldNames={{ mode: "dailyMode", startDate: "dailyStartDate", endDate: "dailyEndDate" }}
        />
        <label className="grid gap-1 text-sm font-semibold" data-form-field>
          <span className="text-[var(--muted)]" data-field-caption>Category</span>
          <AutoSubmitSelect
            aria-label="Daily report category"
            className="min-h-[52px] rounded-2xl border border-[var(--line)] bg-[var(--soft)] px-3 py-3 outline-none"
            defaultValue={report.categoryId ?? ""}
            name="dailyCategoryId" data-form-control
          >
            <option value="">All Category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </AutoSubmitSelect>
        </label>
        <button className="min-h-[52px] rounded-2xl bg-[var(--primary)] px-5 py-3 font-bold text-white shadow-sm transition hover:bg-[var(--primary-strong)]" type="submit">
          ดูรายงาน
        </button>
        <Link className="flex min-h-[52px] items-center justify-center rounded-2xl border border-[var(--line)] px-5 py-3 text-center font-semibold hover:bg-[var(--soft)]" href="/reports/daily">
          Clear filters
        </Link>
      </form>

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <DailyMetricCard label="แจ้งใหม่" note="งานที่ถูกสร้างในช่วงวันที่เลือก" value={report.newCount} />
        <DailyMetricCard label="ปิดงาน" note="งานที่ปิดสำเร็จในช่วงวันที่เลือก" value={report.closedCount} />
      </div>

      <div className="mt-5 flex justify-end">
        <CopyDailyReportButton text={copyText} />
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        <DailyWorkList emptyText="ไม่มีรายการแจ้งใหม่ในช่วงวันที่เลือก" rows={report.newWorks} title="รายการแจ้งใหม่" timeField="createdAt" />
        <DailyWorkList emptyText="ไม่มีรายการปิดงานในช่วงวันที่เลือก" rows={report.closedWorks} title="รายการปิดงาน" timeField="closedAt" />
      </div>
    </section>
  );
}

function DailyMetricCard({ artwork, label, note, value }: { artwork?: WorkspaceArtworkName; label: string; note: string; value: number }) {
  return (
    <div className={artwork ? "dashboard-workspace-panel cm-report-metric" : "rounded-2xl border border-[var(--line)] bg-[var(--soft)] p-5"}>
      <div>
        <p className="text-sm font-bold text-[var(--muted)]">{label}</p>
        <strong className="cm-report-metric-value mt-2 block text-4xl font-extrabold">{value.toLocaleString("en-US")}</strong>
        <p className="mt-2 text-sm text-[var(--muted)]">{note}</p>
      </div>
      {artwork ? <WorkspaceArtwork name={artwork} placement="metric" /> : null}
    </div>
  );
}

function DailyWorkList({
  emptyText,
  rows,
  timeField,
  title,
}: {
  emptyText: string;
  rows: DailyReport["newWorks"];
  timeField: "createdAt" | "closedAt";
  title: string;
}) {
  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--soft)] p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-extrabold">{title}</h3>
        <span className="rounded-full bg-[var(--surface)] px-3 py-1 text-xs font-bold text-[var(--muted)]">{rows.length} รายการ</span>
      </div>
      {rows.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-[var(--line)] bg-[var(--surface)] p-4 text-center text-sm text-[var(--muted)]">{emptyText}</p>
      ) : (
        <div className="mt-4 grid gap-3">
          {rows.map((work) => {
            const dateValue = timeField === "closedAt" ? work.closedAt : work.createdAt;
            return (
              <article className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4" key={`${title}-${work.id}`}>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <strong className="block">{work.number}</strong>
                    <p className="mt-1 text-sm font-semibold">{work.problemTitle}</p>
                    <p className="mt-1 text-sm text-[var(--muted)]">{work.machineName}</p>
                  </div>
                  <StatusBadge status={work.status} />
                </div>
                <p className="mt-3 text-sm text-[var(--muted)]">
                  {work.category.name} · {work.zone.name}
                </p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {dateValue ? formatThaiDateTime(dateValue) : "-"}
                  {work.claimant ? ` · ${work.claimant.fullName}` : ""}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function buildDailyReportCopyText(report: DailyReport) {
  const lines = [
    `PowerCare.CM Report (${report.startDate} - ${report.endDate})`,
    `แจ้งใหม่: ${report.newCount} งาน`,
    `ปิดงาน: ${report.closedCount} งาน`,
    "",
    "รายการแจ้งใหม่",
    ...formatDailyCopyRows(report.newWorks, "createdAt"),
    "",
    "รายการปิดงาน",
    ...formatDailyCopyRows(report.closedWorks, "closedAt"),
  ];

  return lines.join("\n");
}

function formatDailyCopyRows(rows: DailyReport["newWorks"], timeField: "createdAt" | "closedAt") {
  if (rows.length === 0) return ["- ไม่มีรายการ"];

  return rows.map((work, index) => {
    const dateValue = timeField === "closedAt" ? work.closedAt : work.createdAt;
    return `${index + 1}. ${work.number} | ${work.problemTitle} | ${work.machineName} | ${work.category.name} | ${work.zone.name} | ${dateValue ? formatThaiDateTime(dateValue) : "-"}`;
  });
}

export function CmReportSection({
  canExport,
  categories,
  claimants,
  dailyReport,
  filter,
  rows,
  total,
  zones,
}: {
  canExport: boolean;
  categories: Option[];
  claimants: ClaimantOption[];
  dailyReport?: DailyReport;
  filter: ReportFilter;
  rows: ReportWorkRow[];
  total: number;
  zones: Option[];
}) {
  const query = serializeReportFilter(filter);

  return (
    <div className="module-workspace cm-report-workspace">
      <DashboardHeading
        artwork="work-order"
        title="รายงาน Corrective Maintenance"
        detail={canExport ? "ตรวจสอบและส่งออกข้อมูลงานซ่อม" : "ตรวจสอบข้อมูลงานซ่อม"}
        actions={canExport ? (
          <>
            <a className="dashboard-workspace-control cm-report-export" href={`/reports/export?${query}`}>
              <Download aria-hidden="true" size={17} />
              Excel
            </a>
            <Link className="dashboard-workspace-control" href={`/reports/print?${query}`} prefetch={false} target="_blank">
              <Printer aria-hidden="true" size={17} />
              Print / PDF
            </Link>
          </>
        ) : null}
      />
      <ReportFilterForm
        key={query}
        categories={categories}
        claimants={claimants.map((claimant) => ({ id: claimant.id, name: claimant.fullName }))}
        filter={filter}
        zones={zones}
      />

      {dailyReport ? <CmReportDailySummary report={dailyReport} /> : null}

      <section className="dashboard-workspace-panel cm-report-results" aria-labelledby="cm-report-results-heading">
        <div className="cm-report-results-header">
          <div className="cm-report-results-title">
            <WorkspaceArtwork name="checklist" placement="icon" />
            <div>
              <h2 id="cm-report-results-heading">ผลการค้นหา</h2>
              <p>แสดงสูงสุด 50 รายการในตัวอย่าง</p>
            </div>
          </div>
          <p className="cm-report-result-count" aria-live="polite">{total.toLocaleString("en-US")} รายการ</p>
        </div>

        <ReportPreview rows={rows} />
        {canExport && rows.length > 0 ? <p className="cm-report-results-footer">ไฟล์ส่งออกแสดงครบทุกผลลัพธ์</p> : null}
      </section>
    </div>
  );
}

function CmReportDailySummary({ report }: { report: DailyReport }) {
  const startDate = formatThaiDate(bangkokDayWindow(report.startDate).start);
  const endDate = formatThaiDate(bangkokDayWindow(report.endDate).start);

  return (
    <section aria-labelledby="cm-report-summary-heading">
      <div className="cm-report-summary-header">
        <h2 id="cm-report-summary-heading">สรุปตามช่วงวันที่</h2>
        <p>{report.startDate === report.endDate ? startDate : `${startDate} – ${endDate}`}{report.categoryId ? " · ตามหมวดงานที่เลือก" : ""}</p>
      </div>
      <div className="cm-report-summary-grid">
        <DailyMetricCard artwork="work-order" label="แจ้งซ่อมใหม่" note="งานที่สร้างในช่วงวันที่เลือก" value={report.newCount} />
        <DailyMetricCard artwork="complete" label="ปิดงานแล้ว" note="งานที่ปิดในช่วงวันที่เลือก" value={report.closedCount} />
      </div>
    </section>
  );
}

function ReportPreview({ rows }: { rows: ReportWorkRow[] }) {
  if (rows.length === 0) {
    return <p className="p-10 text-center text-[var(--muted)]">ไม่พบงานที่ตรงกับตัวกรอง</p>;
  }

  return (
    <>
      <div className="cm-report-result-cards">
        {rows.map((work) => (
          <article className="rounded-2xl border border-[var(--line)] bg-[var(--soft)] p-4" key={work.id}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <strong className="block wrap-anywhere">{work.number}</strong>
                <p className="mt-1 text-xs text-[var(--muted)]">{formatThaiDateTime(work.createdAt)}</p>
              </div>
              <StatusBadge status={work.status} />
            </div>
            <p className="mt-3 font-semibold">{work.machineName}</p>
            <p className="mt-1 text-sm text-[var(--muted)]">{work.problemTitle}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--line)] pt-3 text-sm">
              <Detail label="Category / Zone" value={`${work.category.name} / ${work.zone.name}`} />
              <Detail label="Urgency" value={urgencyLabels[work.urgency as Urgency] ?? work.urgency} />
              <Detail label="Requester / Department" value={[work.requesterName, work.requesterDepartment].filter(Boolean).join(" / ")} />
              <div className="min-w-0">
                <p className="text-xs text-[var(--muted)]">Claimant</p>
                <div className="mt-1"><ReportClaimant claimant={work.claimant} /></div>
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="cm-report-result-table">
        <table aria-labelledby="cm-report-results-heading">
          <thead className="bg-[var(--soft)] text-[var(--muted)]">
            <tr>
              {[
                "CM Number / Date",
                "Machine / Problem",
                "Category / Zone",
                "Status / Urgency",
                "Requester / Department",
                "Claimant",
              ].map((heading) => (
                <th key={heading} scope="col">{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {rows.map((work) => (
              <tr className="hover:bg-[var(--soft)]" key={work.id}>
                <td>
                  <strong>{work.number}</strong>
                  <p className="mt-1 text-xs text-[var(--muted)]">{formatThaiDateTime(work.createdAt)}</p>
                </td>
                <td>
                  <strong className="block">{work.machineName}</strong>
                  <p className="mt-1 text-[var(--muted)]">{work.problemTitle}</p>
                </td>
                <td>
                  <strong>{work.category.name}</strong>
                  <p className="mt-1 text-[var(--muted)]">{work.zone.name}</p>
                </td>
                <td>
                  <StatusBadge status={work.status} />
                  <p className="mt-2 text-[var(--muted)]">{urgencyLabels[work.urgency as Urgency] ?? work.urgency}</p>
                </td>
                <td>
                  <strong>{work.requesterName}</strong>
                  <p className="mt-1 text-[var(--muted)]">{work.requesterDepartment}</p>
                </td>
                <td>
                  <ReportClaimant claimant={work.claimant} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function ReportClaimant({ claimant }: { claimant: ReportWorkRow["claimant"] }) {
  if (!claimant) return "-";

  return (
    <span className="flex items-center gap-2">
      <UserAvatar
        fullName={claimant.fullName}
        hasPhoto={Boolean(claimant.profilePhoto)}
        size="sm"
        userId={claimant.id}
        version={claimant.profilePhoto?.updatedAt.getTime()}
      />
      <span className="min-w-0 wrap-anywhere font-semibold">{claimant.fullName}</span>
    </span>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-[var(--muted)]">{label}</p>
      <p className="mt-1 wrap-anywhere font-semibold">{value}</p>
    </div>
  );
}

